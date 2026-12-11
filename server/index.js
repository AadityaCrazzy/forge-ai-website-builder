import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { db, uid, now } from './db.js';
import { planList, getPlan } from './plans.js';
import { createSession, getSessionUser, destroySession, upsertGoogleUser, setUserPlan, reconcileSubscriptions, activeSubscriptionFor } from './auth.js';
import { getUsageSummary, assertCanGenerate, recordGeneration } from './quota.js';
import { createCheckout, confirmMockPaymentSync, confirmRazorpaySubscription, processRazorpayWebhook, cancelUserSubscription, listTransactions, getSubscription, billingProvider } from './billing.js';
import { generateSite, refineSite } from './generator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Minimal .env loader (no dependency). Reads ../.env so keys survive restarts.
(function loadDotEnv() {
  try {
    const envPath = path.join(__dirname, '..', '.env');
    if (!fs.existsSync(envPath)) return;
    for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq < 1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
      if (process.env[key] === undefined) process.env[key] = val;
    }
  } catch { /* ignore malformed .env */ }
})();

// Read vault-backed secrets by path; values stay outside this project and .env.
for (const name of ['RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET', 'OPENAI_API_KEY']) {
  const secretPath = process.env[`${name}_FILE`];
  if (!process.env[name] && secretPath) {
    try { process.env[name] = fs.readFileSync(secretPath, 'utf8').trim(); }
    catch { console.error(`Could not read configured ${name}_FILE.`); }
  }
}
const PORT = process.env.PORT || 3000;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || ''; // set in env for real Google Sign-In
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

function json(res, status, body, headers = {}) {
  const payload = JSON.stringify(body);
  const sec = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client https://checkout.razorpay.com/v1/checkout.js https://fonts.googleapis.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://oauth2.googleapis.com https://api.razorpay.com/v1 https://api.openai.com/v1;"
  };
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(payload), ...sec, ...headers });
  res.end(payload);
}

function notFound(res) { json(res, 404, { error: 'Not found' }); }

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => { data += chunk; if (data.length > 2_000_000) { reject(new Error('Body too large')); req.destroy(); } });
    req.on('end', () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch { reject(new Error('Invalid JSON')); }
    });
  });
}

function readRawBody(req, limit = 1_000_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) { reject(new Error('Webhook body too large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  header.split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i > -1) out[part.slice(0,i).trim()] = decodeURIComponent(part.slice(i+1).trim());
  });
  return out;
}

function setSessionCookie(res, token) {
  const secure = BASE_URL.startsWith('https') ? '; Secure' : '';
  res.setHeader('Set-Cookie', `forge_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60*60*24*30}${secure}`);
}
function clearSessionCookie(res) {
  const secure = BASE_URL.startsWith('https') ? '; Secure' : '';
  res.setHeader('Set-Cookie', `forge_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`);
}

function authRequired(req, res) {
  const cookies = parseCookies(req);
  const auth = getSessionUser(cookies.forge_session);
  if (!auth) { json(res, 401, { error: 'Sign in required', code: 'AUTH_REQUIRED' }); return null; }
  return auth;
}

async function verifyGoogleCredential(credential) {
  // Verify by calling Google's tokeninfo endpoint (server-side). This validates
  // signature/expiry/audience. STRICT: only Google accepted.
  const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error('Invalid Google token');
  const payload = await r.json();
  if (GOOGLE_CLIENT_ID && payload.aud !== GOOGLE_CLIENT_ID) {
    throw new Error('Google token audience mismatch');
  }
  if (payload.email_verified !== 'true' && payload.email_verified !== true) {
    throw new Error('Google email not verified');
  }
  if (!payload.sub || !payload.email) throw new Error('Invalid Google profile');
  return {
    sub: payload.sub,
    email: payload.email,
    name: payload.name || payload.email.split('@')[0],
    picture: payload.picture || '',
    email_verified: true
  };
}

function serveStatic(req, res, urlPath) {
  let rel = urlPath === '/' ? '/index.html' : urlPath;
  // prevent path traversal
  const safe = path.normalize(rel).replace(/^([.][.][/\\])+/, '');
  let filePath = path.join(PUBLIC_DIR, safe);
  if (!filePath.startsWith(PUBLIC_DIR)) { notFound(res); return; }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, 'index.html');
  if (!fs.existsSync(filePath)) { notFound(res); return; }
  const ext = path.extname(filePath).toLowerCase();
  const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'application/javascript; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.ico':'image/x-icon' };
  const buf = fs.readFileSync(filePath);
  res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Content-Length': buf.length, 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600' });
  res.end(buf);
}

function summarizeProject(p) {
  return { id: p.id, name: p.name, type: p.type, prompt: p.prompt, createdAt: p.createdAt, updatedAt: p.updatedAt };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, BASE_URL);
  const method = req.method.toUpperCase();
  const p = url.pathname;

  try {
    // ---- Config (public) ----
    if (method === 'GET' && p === '/api/config') {
      return json(res, 200, {
        googleClientId: GOOGLE_CLIENT_ID,
        googleAuthEnabled: !!GOOGLE_CLIENT_ID,
        plans: planList(),
        billingProvider: billingProvider(),
        currency: 'INR'
      });
    }

    // SEO: robots.txt
    if (method === 'GET' && p === '/robots.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end(`User-agent: *\nAllow: /\nSitemap: ${BASE_URL}/sitemap.xml\n`);
    }

    // SEO: sitemap.xml - list only public pages, never private user projects
    if (method === 'GET' && p === '/sitemap.xml') {
      const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${BASE_URL}/</loc></url></urlset>`;
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
      return res.end(xml);
    }

    // ---- Auth: Google only ----
    if (method === 'POST' && p === '/api/auth/google') {
      const body = await parseBody(req);
      const credential = body.credential;
      if (!credential) return json(res, 400, { error: 'Missing Google credential' });
      if (!GOOGLE_CLIENT_ID) {
        // Dev fallback: ONLY allowed when GOOGLE_CLIENT_ID not configured, for local testing.
        // This still enforces "Google-only" as the sole auth method in the product.
        const dev = body.devProfile;
        if (!dev || !dev.email) return json(res, 400, { error: 'GOOGLE_CLIENT_ID is not configured on the server. Set it to enable real Google sign-in.', code: 'GOOGLE_NOT_CONFIGURED' });
        const profile = { sub: 'dev_' + crypto.createHash('sha256').update(dev.email).digest('hex').slice(0,16), email: dev.email, name: dev.name || dev.email.split('@')[0], picture: '', email_verified: true };
        const user = upsertGoogleUser(profile);
        const { token } = createSession(user.id);
        setSessionCookie(res, token);
        return json(res, 200, { user, devMode: true });
      }
      const profile = await verifyGoogleCredential(credential);
      const user = upsertGoogleUser(profile);
      const { token } = createSession(user.id);
      setSessionCookie(res, token);
      return json(res, 200, { user });
    }

    // Explicitly block any non-Google auth attempts
    if (p.startsWith('/api/auth/') && p !== '/api/auth/google' && p !== '/api/auth/logout' && p !== '/api/auth/me') {
      return json(res, 403, { error: 'Only Google sign-in is supported.' });
    }

    if (method === 'POST' && p === '/api/auth/logout') {
      const cookies = parseCookies(req);
      destroySession(cookies.forge_session);
      clearSessionCookie(res);
      return json(res, 200, { ok: true });
    }

    if (method === 'GET' && p === '/api/auth/me') {
      const cookies = parseCookies(req);
      const auth = getSessionUser(cookies.forge_session);
      if (!auth) return json(res, 200, { user: null });
      const usage = getUsageSummary(auth.user.id);
      const sub = getSubscription(auth.user.id);
      return json(res, 200, { user: auth.user, usage, subscription: sub });
    }

    // ---- Plans ----
    if (method === 'GET' && p === '/api/plans') {
      return json(res, 200, { plans: planList() });
    }

    // ---- Billing ----
    if (method === 'POST' && p === '/api/billing/razorpay/webhook') {
      const rawBody = await readRawBody(req);
      if (!req.headers['x-razorpay-event-id']) return json(res, 400, { error: 'Missing Razorpay event ID' });
      try {
        const result = processRazorpayWebhook({ rawBody, signature: req.headers['x-razorpay-signature'], eventId: req.headers['x-razorpay-event-id'] });
        return json(res, 200, result);
      } catch (e) {
        return json(res, 400, { error: e.message || 'Invalid webhook' });
      }
    }

    if (method === 'POST' && p === '/api/billing/checkout') {
      const auth = authRequired(req, res); if (!auth) return;
      if (billingProvider() === 'unconfigured') return json(res, 503, { error: 'Paid checkout is not configured yet.' });
      const body = await parseBody(req);
      const planId = body.planId;
      if (!['plus','pro'].includes(planId)) return json(res, 400, { error: 'Choose Plus or Pro plan' });
      const out = await createCheckout({ userId: auth.user.id, planId, origin: url.origin, customer: { email: auth.user.email, name: auth.user.name } });
      return json(res, 200, out);
    }

    // Mock checkout confirmation (simulates provider redirect/webhook)
    if (method === 'GET' && p === '/api/billing/mock-checkout') {
      if (billingProvider() !== 'mock') return json(res, 404, { error: 'Mock checkout is disabled.' });
      const txnId = url.searchParams.get('txn');
      if (!txnId) return json(res, 400, { error: 'Missing txn' });
      const result = confirmMockPaymentSync(txnId, 'succeeded');
      res.writeHead(302, { Location: `/dashboard.html?payment=success&plan=${encodeURIComponent(result.tx.plan)}` });
      return res.end();
    }

    if (method === 'POST' && p === '/api/billing/mock-confirm') {
      if (billingProvider() !== 'mock') return json(res, 404, { error: 'Mock checkout is disabled.' });
      const auth = authRequired(req, res); if (!auth) return;
      const body = await parseBody(req);
      const result = confirmMockPaymentSync(body.txnId, body.outcome || 'succeeded');
      return json(res, 200, result);
    }

    // Razorpay payment verification (client-side handler posts this after checkout)
    if (method === 'POST' && p === '/api/billing/razorpay/verify') {
      const auth = authRequired(req, res); if (!auth) return;
      const body = await parseBody(req);
      const { txnId, razorpay_subscription_id, razorpay_payment_id, razorpay_signature } = body;
      if (!txnId || !razorpay_subscription_id || !razorpay_payment_id || !razorpay_signature) {
        return json(res, 400, { error: 'Missing Razorpay subscription fields' });
      }
      const result = await confirmRazorpaySubscription({ txnId, userId: auth.user.id, subscriptionId: razorpay_subscription_id, paymentId: razorpay_payment_id, signature: razorpay_signature });
      return json(res, 200, { ok: true, ...result });
    }

    if (method === 'GET' && p === '/api/billing/transactions') {
      const auth = authRequired(req, res); if (!auth) return;
      return json(res, 200, { transactions: listTransactions(auth.user.id) });
    }

    if (method === 'POST' && p === '/api/billing/cancel') {
      const auth = authRequired(req, res); if (!auth) return;
      const sub = await cancelUserSubscription(auth.user.id);
      return json(res, 200, { ok: true, subscription: sub });
    }

    // ---- Usage ----
    if (method === 'GET' && p === '/api/usage') {
      const auth = authRequired(req, res); if (!auth) return;
      return json(res, 200, { usage: getUsageSummary(auth.user.id) });
    }

    // ---- Projects / generation ----
    if (method === 'GET' && p === '/api/projects') {
      const auth = authRequired(req, res); if (!auth) return;
      const data = db().read();
      const projects = data.projects.filter(pr => pr.userId === auth.user.id).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).map(summarizeProject);
      return json(res, 200, { projects });
    }

    if (method === 'POST' && p === '/api/projects/generate') {
      const auth = authRequired(req, res); if (!auth) return;
      const body = await parseBody(req);
      const prompt = String(body.prompt || '').trim();
      const type = String(body.type || 'landing');
      if (!prompt) return json(res, 400, { error: 'Please describe the website you want to build.' });
      // enforce quota
      let usage;
      try { usage = assertCanGenerate(auth.user.id); }
      catch (e) { return json(res, 403, { error: e.message, code: e.code, usage: e.summary }); }
      const sub = getSubscription(auth.user.id);
      const plan = (sub?.plan || auth.user.plan || 'free');
      const generated = await generateSite({ prompt, type, plan });
      const project = {
        id: uid('prj'),
        userId: auth.user.id,
        name: body.name || generated.name,
        type,
        prompt,
        html: generated.html,
        css: generated.css,
        js: generated.js,
        design: generated.design || null,
        createdAt: now(),
        updatedAt: now()
      };
      db().tx(d => { d.projects.push(project); });
      recordGeneration(auth.user.id, project.id);
      const newUsage = getUsageSummary(auth.user.id);
      return json(res, 200, { project, usage: newUsage });
    }

    // project by id
    const projMatch = p.match(/^\/api\/projects\/([a-zA-Z0-9_]+)$/);
    if (projMatch) {
      const auth = authRequired(req, res); if (!auth) return;
      const id = projMatch[1];
      const data = db().read();
      const project = data.projects.find(pr => pr.id === id && pr.userId === auth.user.id);
      if (!project) return json(res, 404, { error: 'Project not found' });
      if (method === 'GET') return json(res, 200, { project });
      if (method === 'PUT') {
        const body = await parseBody(req);
        const updated = db().tx(d => {
          const pr = d.projects.find(x => x.id === id && x.userId === auth.user.id);
          if (!pr) return null;
          if (typeof body.name === 'string') pr.name = body.name.slice(0,80);
          if (typeof body.html === 'string' && body.html.length <= 500_000) pr.html = body.html;
          if (typeof body.css === 'string' && body.css.length <= 300_000) pr.css = body.css;
          if (typeof body.js === 'string' && body.js.length <= 300_000) pr.js = body.js;
          if (typeof body.prompt === 'string') pr.prompt = body.prompt.slice(0, 2000);
          if (body.design && typeof body.design === 'object') pr.design = body.design;
          pr.updatedAt = now();
          return pr;
        });
        if (!updated) return json(res, 404, { error: 'Project not found' });
        return json(res, 200, { project: updated });
      }
      if (method === 'DELETE') {
        db().tx(d => { d.projects = d.projects.filter(x => !(x.id === id && x.userId === auth.user.id)); });
        return json(res, 200, { ok: true });
      }
    }

    // Refine a project: LLM-based when configured, deterministic rules as fallback.
    const refineMatch = p.match(/^\/api\/projects\/([a-zA-Z0-9_]+)\/refine$/);
    if (refineMatch && method === 'POST') {
      const auth = authRequired(req, res); if (!auth) return;
      const id = refineMatch[1];
      const body = await parseBody(req);
      const instruction = String(body.instruction || '').trim();
      if (!instruction) return json(res, 400, { error: 'Give a refinement instruction.' });
      const data = db().read();
      const pr = data.projects.find(x => x.id === id && x.userId === auth.user.id);
      if (!pr) return json(res, 404, { error: 'Project not found' });

      let refined = null;
      let note = '';
      try {
        const llm = await refineSite({ html: pr.html, css: pr.css, js: pr.js, instruction, plan: pr.plan || 'free', type: pr.type });
        if (llm) {
          refined = llm;
          note = 'Refined with AI.';
        }
      } catch (e) {
        console.error('LLM refine failed:', e.message);
      }

      if (!refined) {
        // Deterministic fallback rules.
        const lower = instruction.toLowerCase();
        const notes = [];
        const setVar = (css, name, value) => {
          const re = new RegExp('--' + name + ':\\s*[^;]+;');
          return re.test(css) ? css.replace(re, `--${name}: ${value};`) : css.replace(':root {', `:root {\n  --${name}: ${value};`);
        };
        let css = pr.css;
        let html = pr.html;

        if (lower.includes('dark') && !lower.includes('light')) {
          css = setVar(css, 'bg', '#0e1118');
          css = setVar(css, 'surface', '#161b25');
          css = setVar(css, 'ink', '#eef2fa');
          css = setVar(css, 'muted', '#a3adc0');
          html = html.replace(/class="([^"]*)"/, (m, cls) => `class="${cls.includes('theme-dark') ? cls : cls + ' theme-dark'}"`);
          notes.push('dark palette');
        }
        if (lower.includes('light') && !lower.includes('dark')) {
          css = setVar(css, 'bg', '#fbf9f6');
          css = setVar(css, 'surface', '#ffffff');
          css = setVar(css, 'ink', '#1c2230');
          css = setVar(css, 'muted', '#5f6b7a');
          html = html.replace(/class="([^"]*)"/, (m, cls) => `class="${cls.replace(/\s*theme-dark/g, '')}"`);
          notes.push('light palette');
        }
        const colourRules = [
          [/\b(blue|ocean|trust)\b/, ['#1f5bd6', '#38bdd8'], 'blue'],
          [/\b(green|eco|organic|forest)\b/, ['#26724a', '#8cc152'], 'green'],
          [/\b(red|coral|warm)\b/, ['#b8432b', '#e39a3b'], 'warm red'],
          [/\b(purple|violet|indigo)\b/, ['#5b3fd6', '#7fd6c2'], 'violet'],
          [/\b(gold|luxury|premium|elegant)\b/, ['#8a6a3f', '#c7a76a'], 'gold'],
          [/\b(pink|rose|beauty)\b/, ['#b23a5b', '#e08a9b'], 'rose'],
          [/\b(orange|amber|sunset)\b/, ['#d6541f', '#f0b429'], 'orange'],
          [/\b(teal|mint|fresh)\b/, ['#28657f', '#63b3c4'], 'teal']
        ];
        for (const [re, [brand, brand2], label] of colourRules) {
          if (re.test(lower)) { css = setVar(css, 'brand', brand); css = setVar(css, 'brand-2', brand2); notes.push(label + ' brand colour'); break; }
        }
        if (/\b(sharp|square|angular)\b/.test(lower)) {
          css = setVar(css, 'radius', '2px'); css = setVar(css, 'radius-sm', '2px'); css = setVar(css, 'radius-lg', '4px');
          notes.push('sharp corners');
        }
        if (/\b(rounded|round|soft|friendly)\b/.test(lower)) {
          css = setVar(css, 'radius', '24px'); css = setVar(css, 'radius-sm', '12px'); css = setVar(css, 'radius-lg', '38px');
          notes.push('softer corners');
        }
        if (/\b(serif|editorial|classic)\b/.test(lower)) {
          css = setVar(css, 'font-head', '"Fraunces", Georgia, serif');
          notes.push('serif headings');
        }
        if (/\b(modern|clean|minimal|sans)\b/.test(lower)) {
          css = setVar(css, 'font-head', '"Space Grotesk", system-ui, sans-serif');
          notes.push('modern sans headings');
        }
        if (/\b(short|shorter|compact)\b/.test(lower) && /hero/.test(lower)) {
          css += '\n.hero { min-height: auto; padding-top: 40px; }\n';
          notes.push('shorter hero');
        }
        if (lower.includes('animate') || lower.includes('motion') || lower.includes('alive')) {
          css += '\n.motion-calm .js .reveal { transform: translateY(26px); transition-duration: .8s; }\n';
          notes.push('livelier motion');
        }
        refined = { html, css, js: pr.js };
        note = notes.length ? `Applied: ${notes.join(', ')}.` : 'No matching design rule. Try colours, dark or light, corners, typography.';
      }

      const updated = db().tx(d => {
        const project = d.projects.find(x => x.id === id && x.userId === auth.user.id);
        if (!project) return null;
        project.html = refined.html;
        project.css = refined.css;
        project.js = refined.js;
        project.updatedAt = now();
        return project;
      });
      if (!updated) return json(res, 404, { error: 'Project not found' });
      return json(res, 200, { project: updated, note });
    }

    // export
    const exportMatch = p.match(/^\/api\/projects\/([a-zA-Z0-9_]+)\/export$/);
    if (exportMatch && method === 'GET') {
      const auth = authRequired(req, res); if (!auth) return;
      const id = exportMatch[1];
      const data = db().read();
      const pr = data.projects.find(x => x.id === id && x.userId === auth.user.id);
      if (!pr) return json(res, 404, { error: 'Project not found' });
      return json(res, 200, { name: pr.name, files: { 'index.html': pr.html, 'styles.css': pr.css, 'script.js': pr.js } });
    }

    // ---- static ----
    if (method === 'GET') return serveStatic(req, res, p);
    return notFound(res);
  } catch (err) {
    console.error(err);
    return json(res, 500, { error: err.message || 'Server error' });
  }
});

server.listen(PORT, () => {
  console.log(`Forge AI Web Builder running at ${BASE_URL}`);
  console.log(`Google auth: ${GOOGLE_CLIENT_ID ? 'enabled' : 'NOT configured (set GOOGLE_CLIENT_ID env var)'} `);
  console.log(`Billing provider: ${billingProvider()}`);
});

