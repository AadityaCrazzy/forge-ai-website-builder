// Forge dashboard JS
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

let me = null;
let usage = null;
let subscription = null;
let projects = [];
let currentProject = null;
let config = { plans: [] };

async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json', ...(opts.headers||{}) }, credentials: 'same-origin', ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const err = new Error(data.error || 'Request failed'); err.data = data; err.status = res.status; throw err; }
  return data;
}
function esc(s='') { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function setAuthArea() {
  const area = $('#authArea');
  if (!me) {
    area.innerHTML = `<a class="btn btn-primary btn-small" href="/">Sign in</a>`;
    return;
  }
  const avatar = me.picture
    ? `<img src="${esc(me.picture)}" alt="" referrerpolicy="no-referrer" />`
    : `<span class="avatar-fallback">${esc((me.name||me.email||'U')[0].toUpperCase())}</span>`;
  area.innerHTML = `<span class="user-chip">${avatar}<span>${esc((me.name||'').split(' ')[0]||'Account')}</span></span><button class="btn-link" id="logoutBtn">Sign out</button>`;
  $('#logoutBtn').addEventListener('click', async () => { await api('/api/auth/logout',{method:'POST'}); location.href='/'; });
}

function renderUsage() {
  if (!usage) return;
  $('#quotaUsed').textContent = usage.used;
  $('#quotaOf').textContent = `of ${usage.limit} used`;
  $('#quotaPlan').textContent = `Plan: ${usage.planName}`;
  $('#quotaRemaining').textContent = `${usage.remaining} remaining`;
  $('#quotaReset').textContent = usage.quotaType === 'monthly'
    ? (usage.resetAt ? `Resets: ${new Date(usage.resetAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}` : 'Resets every month')
    : 'Lifetime limit';
  const pct = usage.limit > 0 ? Math.min(100, (usage.used / usage.limit) * 100) : 0;
  $('#quotaFill').style.width = pct + '%';
  const warn = $('#quotaWarn');
  if (usage.remaining <= 0) {
    warn.style.display = 'block';
    warn.innerHTML = `You've used all ${usage.limit} website${usage.limit===1?'':'s'} on the ${usage.planName} plan. <a href="/#pricing" style="text-decoration:underline;font-weight:700;">Upgrade your plan</a> to keep building.`;
  } else if (usage.remaining === 1) {
    warn.style.display = 'block';
    warn.textContent = `You have 1 website left on this plan.`;
  } else {
    warn.style.display = 'none';
  }
  $('#welcomeTitle').textContent = me ? `Let's build, ${(me.name||'').split(' ')[0] || 'friend'}.` : 'Build something new.';
  const badge = $('#planBadgeArea');
  badge.innerHTML = `<span class="user-chip" style="padding:10px 16px;"><strong>${esc(usage.planName)}</strong>&nbsp;plan</span>`;
}

function renderProjects() {
  const grid = $('#projectsGrid');
  if (!projects.length) {
    grid.innerHTML = `<div class="empty-projects">No websites yet. Your first one is a prompt away.</div>`;
    return;
  }
  grid.innerHTML = projects.map(p => `
    <article class="project-card ${currentProject && currentProject.id === p.id ? 'active' : ''}" data-id="${esc(p.id)}">
      <div class="project-type">${esc(p.type)}</div>
      <h3>${esc(p.name || 'Untitled')}</h3>
      <p>${esc(p.prompt || '')}</p>
      <div class="project-meta"><span>${new Date(p.updatedAt).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</span><span>Open →</span></div>
    </article>`).join('');
  grid.querySelectorAll('[data-id]').forEach(el => el.addEventListener('click', () => openProject(el.getAttribute('data-id'))));
}

function renderPreviewFrame(project) {
  const frame = $('#previewFrame');
  const empty = $('#emptyPreview');
  if (!project) {
    frame.style.display = 'none'; empty.style.display = 'flex'; frame.srcdoc = '';
    return;
  }
  const doc = project.html
    .replace('</head>', `<style>${project.css}</style>`)
    .replace('</body>', `<script>${project.js}<\/script>`);
  frame.srcdoc = doc;
  frame.style.display = 'block';
  empty.style.display = 'none';
}

function showPreview(project) {
  if (!project || !currentProject || currentProject.id !== project.id) {
    themeUndo = [];
    themeRedo = [];
  }
  currentProject = project;
  $('#previewTitle').textContent = project ? project.name : 'No site selected';
  renderPreviewFrame(project);
  syncThemeUI();
  renderProjects();
}

function setPreviewWidth(width, button) {
  const frame = $('#previewFrame');
  frame.style.width = width;
  $$('.device-size').forEach((item) => {
    const active = item === button;
    item.classList.toggle('active', active);
    item.setAttribute('aria-pressed', String(active));
  });
}

async function openProject(id) {
  try {
    const d = await api(`/api/projects/${encodeURIComponent(id)}`);
    showPreview(d.project);
  } catch (e) { alert(e.message); }
}

async function loadProjects() {
  const d = await api('/api/projects');
  projects = d.projects || [];
  renderProjects();
}

async function loadMe() {
  const d = await api('/api/auth/me');
  me = d.user;
  usage = d.usage;
  subscription = d.subscription;
  if (!me) { location.href = '/?signin=1'; return; }
  setAuthArea();
  renderUsage();
}

async function loadConfig() { try { config = await api('/api/config'); } catch { config = { plans: [] }; } }

async function loadBilling() {
  try {
    const [txRes] = await Promise.all([api('/api/billing/transactions')]);
    const txs = txRes.transactions || [];
    const list = $('#txList');
    if (!txs.length) { list.innerHTML = '<li class="muted">No transactions yet.</li>'; }
    else {
      list.innerHTML = txs.slice(0,6).map(t => `
        <li>
          <span><strong>${esc(t.plan.toUpperCase())}</strong> · ₹${t.amountInr} <span class="muted">· ${new Date(t.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</span></span>
          <span class="tx-status ${esc(t.status)}">${esc(t.status)}</span>
        </li>`).join('');
    }
  } catch { $('#txList').innerHTML = '<li class="muted">Could not load transactions.</li>'; }

  // plan info
  const plan = config.plans.find(p => p.id === (usage?.plan || 'free')) || { name: 'Free', priceInr: 0 };
  $('#currentPlanInfo').innerHTML = `
    <p style="margin:0 0 6px;"><strong style="color:var(--ink);font-size:1.1rem;">${esc(plan.name)}</strong> ${plan.priceInr ? `<span class="muted">— ₹${plan.priceInr}/month</span>` : '<span class="muted">— ₹0</span>'}</p>
    <p style="margin:0;" class="muted">${usage.quotaType === 'monthly' ? `${usage.limit} websites per month` : `${usage.limit} websites total (lifetime)`}. ${usage.remaining} remaining.</p>
    ${subscription?.cancelAtPeriodEnd ? '<p class="muted" style="margin:8px 0 0;">Plan ends at the current billing period. No more renewals are scheduled.</p>' : ''}`;
  const actions = $('#planActions');
  const planId = usage?.plan || 'free';
  let html = '';
  if (planId !== 'plus') html += `<button class="btn btn-primary btn-small" id="upgradePlus">Upgrade to Plus (₹49/mo)</button>`;
  if (planId !== 'pro') html += `<button class="btn btn-ghost btn-small" id="upgradePro">Upgrade to Pro (₹249/mo)</button>`;
  if (planId !== 'free' && !subscription?.cancelAtPeriodEnd) html += `<button class="btn btn-ghost btn-small" id="cancelPlan" style="color:#c0392b;">Cancel renewal</button>`;
  actions.innerHTML = html;
  $('#upgradePlus')?.addEventListener('click', () => startCheckout('plus'));
  $('#upgradePro')?.addEventListener('click', () => startCheckout('pro'));
  $('#cancelPlan')?.addEventListener('click', cancelPlan);
}

async function startCheckout(planId) {
  try {
    const r = await api('/api/billing/checkout', { method:'POST', body: JSON.stringify({ planId }) });
    if (r.provider === 'razorpay' && r.checkout) {
      await openRazorpayCheckout(r.checkout, r.transaction);
      return;
    }
    window.location.href = r.checkoutUrl;
  } catch (e) { alert(e.message); }
}

function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = resolve; s.onerror = () => reject(new Error('Could not load Razorpay checkout'));
    document.body.appendChild(s);
  });
}

async function openRazorpayCheckout(checkout, tx) {
  await loadRazorpay();
  return new Promise((resolve, reject) => {
    const options = {
      key: checkout.keyId,
      name: checkout.name || 'Forge',
      description: checkout.description || 'Plan',
      subscription_id: checkout.subscriptionId,
      prefill: checkout.prefill || {},
      notes: { ...(checkout.notes||{}), forge_txn: tx.id },
      theme: { color: '#e85d4a' },
      handler: async function (response) {
        try {
          const result = await api('/api/billing/razorpay/verify', { method:'POST', body: JSON.stringify({
            txnId: tx.id,
            razorpay_subscription_id: response.razorpay_subscription_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature
          })});
          window.location.href = '/dashboard.html?payment=' + (result.pending ? 'pending' : 'success') + '&plan=' + encodeURIComponent(tx.plan);
          resolve();
        } catch (e) { alert('Payment captured but verification failed: ' + e.message); reject(e); }
      },
      modal: { ondismiss: function(){ resolve(null); } }
    };
    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', function (resp){ alert('Payment failed: ' + (resp.error && resp.error.description || 'Please try again.')); });
    rzp.open();
  });
}

async function cancelPlan() {
  if (!confirm('Cancel the next renewal? Your current plan stays active until the end of this billing period.')) return;
  try {
    await api('/api/billing/cancel', { method:'POST' });
    await loadMe(); await loadBilling();
  } catch (e) { alert(e.message); }
}

async function generate() {
  const prompt = $('#sitePrompt').value.trim();
  const type = $('#siteType').value;
  const name = $('#siteName').value.trim();
  const note = $('#genNote');
  const btn = $('#generateBtn');
  if (!prompt) { note.textContent = 'Please describe the website you want to build.'; note.className='gen-note error'; return; }
  btn.disabled = true; btn.textContent = 'Generating...';
  note.textContent = 'Building your website...'; note.className='gen-note';
  try {
    const r = await api('/api/projects/generate', { method:'POST', body: JSON.stringify({ prompt, type, name: name || undefined }) });
    usage = r.usage;
    renderUsage();
    await loadProjects();
    showPreview(r.project);
    note.textContent = `Created "${r.project.name}". ${usage.remaining} of ${usage.limit} left.`; note.className='gen-note success';
    $('#sitePrompt').value = '';
    $('#siteName').value = '';
  } catch (e) {
    note.textContent = e.message || 'Could not generate.'; note.className='gen-note error';
    if (e.data && e.data.usage) { usage = e.data.usage; renderUsage(); }
  } finally {
    btn.disabled = false; btn.textContent = 'Generate website';
  }
}

async function refine() {
  const instruction = $('#refineInput').value.trim();
  const note = $('#refineNote');
  const btn = $('#refineBtn');
  if (!currentProject) { note.textContent = 'Open a project first.'; note.className='gen-note error'; return; }
  if (!instruction) { note.textContent = 'Write a refinement instruction.'; note.className='gen-note error'; return; }
  btn.disabled = true; btn.textContent = 'Applying...';
  note.textContent = 'Applying refinement...'; note.className='gen-note';
  try {
    const r = await api(`/api/projects/${encodeURIComponent(currentProject.id)}/refine`, { method:'POST', body: JSON.stringify({ instruction }) });
    showPreview(r.project);
    // update in list
    const idx = projects.findIndex(p => p.id === r.project.id);
    if (idx >= 0) projects[idx] = { ...projects[idx], name: r.project.name, updatedAt: r.project.updatedAt };
    renderProjects();
    note.textContent = r.note || 'Refinement applied.'; note.className='gen-note success';
    $('#refineInput').value = '';
  } catch (e) {
    note.textContent = e.message || 'Could not refine.'; note.className='gen-note error';
  } finally {
    btn.disabled = false; btn.textContent = 'Apply refinement';
  }
}

// ---- Theme studio ----
const FONT_OPTIONS = {
  editorial: { label: 'Fraunces + Inter', heading: '"Fraunces", Georgia, serif', body: '"Inter", system-ui, sans-serif', google: 'Fraunces:opsz,wght@9..144,500;600;700&family=Inter:wght@400;500;600' },
  modern:    { label: 'Space Grotesk + Inter', heading: '"Space Grotesk", system-ui, sans-serif', body: '"Inter", system-ui, sans-serif', google: 'Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600' },
  classic:   { label: 'Libre Baskerville + Source Sans', heading: '"Libre Baskerville", Georgia, serif', body: '"Source Sans 3", system-ui, sans-serif', google: 'Libre+Baskerville:wght@400;700&family=Source+Sans+3:wght@400;500;600' },
  display:   { label: 'Syne + Manrope', heading: '"Syne", system-ui, sans-serif', body: '"Manrope", system-ui, sans-serif', google: 'Syne:wght@600;700;800&family=Manrope:wght@400;500;600' },
  grotesk:   { label: 'Bricolage + Inter', heading: '"Bricolage Grotesque", system-ui, sans-serif', body: '"Inter", system-ui, sans-serif', google: 'Bricolage+Grotesque:opsz,wght@12..96,500;600;700&family=Inter:wght@400;500;600' },
  warm:      { label: 'Instrument Serif + Work Sans', heading: '"Instrument Serif", Georgia, serif', body: '"Work Sans", system-ui, sans-serif', google: 'Instrument+Serif:ital@0;1&family=Work+Sans:wght@400;500;600' }
};

const THEME_PRESETS = [
  { id: 'ember', name: 'Ember',
    light: { bg: '#fbf7f2', surface: '#ffffff', ink: '#241a15', muted: '#6f625a', brand: '#b8432b', brand2: '#e39a3b', accent: '#2f7d5c' },
    dark:  { bg: '#141110', surface: '#1d1917', ink: '#f6efe7', muted: '#b3a69a', brand: '#e0653f', brand2: '#e9b45c', accent: '#6fae8d' } },
  { id: 'harbor', name: 'Harbor',
    light: { bg: '#f5f8fc', surface: '#ffffff', ink: '#101d2e', muted: '#5c6c82', brand: '#1f5bd6', brand2: '#38bdd8', accent: '#f0a02a' },
    dark:  { bg: '#0b1220', surface: '#121b2b', ink: '#eaf1ff', muted: '#9fb0c9', brand: '#4d8bff', brand2: '#58cfe4', accent: '#f0b04a' } },
  { id: 'grove', name: 'Grove',
    light: { bg: '#f6faf5', surface: '#ffffff', ink: '#17271b', muted: '#5a7261', brand: '#26724a', brand2: '#8cc152', accent: '#d98324' },
    dark:  { bg: '#0d1511', surface: '#15201a', ink: '#eaf5ec', muted: '#a2b8a8', brand: '#4faa78', brand2: '#a5d06a', accent: '#e0a052' } },
  { id: 'violet', name: 'Violet',
    light: { bg: '#f7f6ff', surface: '#ffffff', ink: '#171425', muted: '#665f80', brand: '#5b3fd6', brand2: '#7fd6c2', accent: '#e06a9a' },
    dark:  { bg: '#0c0a16', surface: '#151223', ink: '#f0edff', muted: '#a49bc4', brand: '#8b6bff', brand2: '#57e0c0', accent: '#ff87b7' } },
  { id: 'bloom', name: 'Bloom',
    light: { bg: '#fdf6f6', surface: '#ffffff', ink: '#2a1a20', muted: '#7a6168', brand: '#b23a5b', brand2: '#e08a9b', accent: '#4f6b8a' },
    dark:  { bg: '#170f12', surface: '#21161a', ink: '#fbeef1', muted: '#c2a3ab', brand: '#e06a87', brand2: '#f0a7b6', accent: '#8fa9c9' } },
  { id: 'sand', name: 'Sand',
    light: { bg: '#faf7f1', surface: '#ffffff', ink: '#26221b', muted: '#6f6a5e', brand: '#8a6a3f', brand2: '#c7a76a', accent: '#3f5f52' },
    dark:  { bg: '#15120d', surface: '#1f1a14', ink: '#f6efe2', muted: '#c4b6a2', brand: '#d3a86f', brand2: '#e6cc95', accent: '#87a596' } }
];

let themeUndo = [];
let themeRedo = [];
let themeSaveTimer = null;

function cssVar(css, name) {
  const m = String(css).match(new RegExp('--' + name + ':\\s*([^;]+);'));
  return m ? m[1].trim() : '';
}
function setVar(css, name, value) {
  const re = new RegExp('--' + name + ':\\s*[^;]+;');
  if (re.test(css)) return css.replace(re, `--${name}: ${value};`);
  if (css.includes(':root {')) return css.replace(':root {', `:root {\n  --${name}: ${value};`);
  return css;
}
function currentDark(project) {
  return /<html[^>]*class="[^"]*theme-dark/.test(project.html);
}
function setStatus(text, kind) {
  const el = $('#themeStatus');
  if (!el) return;
  el.textContent = text;
  el.className = 'gen-note' + (kind ? ' ' + kind : '');
}
function updateThemeButtons() {
  const undo = $('#undoTheme');
  const redo = $('#redoTheme');
  if (undo) undo.disabled = !themeUndo.length;
  if (redo) redo.disabled = !themeRedo.length;
}
function renderSwatches() {
  const wrap = $('#paletteSwatches');
  if (!wrap) return;
  wrap.innerHTML = THEME_PRESETS.map(p => `
    <button class="swatch" type="button" data-preset="${p.id}" title="${esc(p.name)} palette" aria-label="${esc(p.name)} palette"
      style="--s1:${p.light.brand};--s2:${p.light.brand2}"></button>`).join('');
  wrap.querySelectorAll('[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const preset = THEME_PRESETS.find(p => p.id === btn.getAttribute('data-preset'));
      if (!preset || !currentProject) return;
      applyTheme(project => {
        const tokens = currentDark(project) ? preset.dark : preset.light;
        applyTokens(project, tokens);
      }, preset.id);
    });
  });
}
function renderFontOptions() {
  const select = $('#fontSelect');
  if (!select) return;
  select.innerHTML = Object.entries(FONT_OPTIONS).map(([id, f]) => `<option value="${id}">${esc(f.label)}</option>`).join('');
}
function applyTokens(project, tokens) {
  const map = { bg: 'bg', surface: 'surface', ink: 'ink', muted: 'muted', brand: 'brand', brand2: 'brand-2', accent: 'accent' };
  for (const [key, cssName] of Object.entries(map)) {
    if (tokens[key]) project.css = setVar(project.css, cssName, tokens[key]);
  }
  project.html = project.html.replace(/<meta name="theme-color" content="[^"]*"/, `<meta name="theme-color" content="${tokens.brand || '#1f5bd6'}"`);
}
function setDarkClass(project, dark) {
  project.html = project.html.replace(/<html([^>]*)>/i, (match, attrs) => {
    let out = attrs.replace(/\btheme-(dark|light)\b/g, '').replace(/\s+/g, ' ').trim();
    if (/class="/.test(out)) out = out.replace(/class="([^"]*)"/, (m, cls) => `class="${(cls.trim() + ' theme-' + (dark ? 'dark' : 'light')).trim()}"`);
    else out = (out ? out + ' ' : '') + `class="theme-${dark ? 'dark' : 'light'}"`;
    return `<html ${out.replace(/^\s+|\s+$/g, '')}>`;
  });
}
function applyTheme(mutator, presetId) {
  if (!currentProject) return;
  themeUndo.push({ html: currentProject.html, css: currentProject.css });
  if (themeUndo.length > 40) themeUndo.shift();
  themeRedo = [];
  mutator(currentProject);
  currentProject.updatedAt = new Date().toISOString();
  renderPreviewFrame(currentProject);
  syncThemeUI(presetId);
  updateThemeButtons();
  setStatus('Saving...');
  clearTimeout(themeSaveTimer);
  themeSaveTimer = setTimeout(saveTheme, 900);
}
async function saveTheme() {
  if (!currentProject) return;
  const id = currentProject.id;
  try {
    await api(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({ html: currentProject.html, css: currentProject.css })
    });
    setStatus('Saved', 'success');
    const idx = projects.findIndex(p => p.id === id);
    if (idx >= 0) { projects[idx] = { ...projects[idx], updatedAt: currentProject.updatedAt }; renderProjects(); }
  } catch (e) {
    setStatus('Could not save: ' + e.message, 'error');
  }
}
function undoTheme() {
  if (!currentProject || !themeUndo.length) return;
  const prev = themeUndo.pop();
  themeRedo.push({ html: currentProject.html, css: currentProject.css });
  currentProject.html = prev.html;
  currentProject.css = prev.css;
  renderPreviewFrame(currentProject);
  syncThemeUI();
  updateThemeButtons();
  setStatus('Saving...');
  clearTimeout(themeSaveTimer);
  themeSaveTimer = setTimeout(saveTheme, 900);
}
function redoTheme() {
  if (!currentProject || !themeRedo.length) return;
  const next = themeRedo.pop();
  themeUndo.push({ html: currentProject.html, css: currentProject.css });
  currentProject.html = next.html;
  currentProject.css = next.css;
  renderPreviewFrame(currentProject);
  syncThemeUI();
  updateThemeButtons();
  setStatus('Saving...');
  clearTimeout(themeSaveTimer);
  themeSaveTimer = setTimeout(saveTheme, 900);
}
function syncThemeUI(presetId) {
  const studio = $('#themeStudio');
  const hasProject = !!currentProject;
  if (studio) studio.setAttribute('aria-disabled', hasProject ? 'false' : 'true');
  const hint = $('#themeHint');
  if (hint) hint.textContent = hasProject
    ? 'Changes apply to this website and save automatically. Undo is free.'
    : 'Open a website to restyle it. Changes save automatically.';
  if (!hasProject) { setStatus(''); updateThemeButtons(); return; }

  const brand = cssVar(currentProject.css, 'brand');
  const dark = currentDark(currentProject);
  const preset = THEME_PRESETS.find(p => {
    const t = dark ? p.dark : p.light;
    return (t.brand || '').toLowerCase() === brand.toLowerCase();
  });
  const activeId = presetId || (preset ? preset.id : '');
  $$('#paletteSwatches .swatch').forEach(btn => btn.classList.toggle('active', btn.getAttribute('data-preset') === activeId));

  const heading = cssVar(currentProject.css, 'font-head');
  const fontSelect = $('#fontSelect');
  if (fontSelect) {
    const found = Object.entries(FONT_OPTIONS).find(([, f]) => f.heading === heading);
    fontSelect.value = found ? found[0] : '';
  }
  const radius = parseInt(cssVar(currentProject.css, 'radius'), 10);
  const range = $('#radiusRange');
  if (range && !Number.isNaN(radius)) { range.value = String(Math.min(28, Math.max(0, radius))); }
  const radiusValue = $('#radiusValue');
  if (radiusValue && !Number.isNaN(radius)) radiusValue.textContent = radius + 'px';

  const darkToggle = $('#darkToggle');
  if (darkToggle) darkToggle.checked = dark;
  const brandColor = $('#brandColor');
  if (brandColor && /^#[0-9a-f]{6}$/i.test(brand)) brandColor.value = brand;
  updateThemeButtons();
}
function initThemeStudio() {
  renderSwatches();
  renderFontOptions();

  $('#fontSelect')?.addEventListener('change', (e) => {
    const font = FONT_OPTIONS[e.target.value];
    if (!font || !currentProject) return;
    applyTheme(project => {
      project.css = setVar(project.css, 'font-head', font.heading);
      project.css = setVar(project.css, 'font-body', font.body);
      project.html = project.html.replace(/fonts\.googleapis\.com\/css2\?family=[^"']+/, `fonts.googleapis.com/css2?family=${font.google}&display=swap`);
    });
  });

  $('#radiusRange')?.addEventListener('input', (e) => {
    const label = $('#radiusValue');
    if (label) label.textContent = (parseInt(e.target.value, 10) || 0) + 'px';
  });
  $('#radiusRange')?.addEventListener('change', (e) => {
    const r = parseInt(e.target.value, 10) || 0;
    if (!currentProject) return;
    applyTheme(project => {
      project.css = setVar(project.css, 'radius', r + 'px');
      project.css = setVar(project.css, 'radius-sm', Math.max(2, Math.round(r * 0.55)) + 'px');
      project.css = setVar(project.css, 'radius-lg', Math.round(r * 1.6) + 'px');
    });
  });

  $('#darkToggle')?.addEventListener('change', (e) => {
    if (!currentProject) return;
    const brand = cssVar(currentProject.css, 'brand').toLowerCase();
    const preset = THEME_PRESETS.find(p => (p.light.brand || '').toLowerCase() === brand || (p.dark.brand || '').toLowerCase() === brand) || THEME_PRESETS[1];
    applyTheme(project => {
      const wantsDark = e.target.checked;
      setDarkClass(project, wantsDark);
      applyTokens(project, wantsDark ? preset.dark : preset.light);
    }, preset.id);
  });

  $('#brandColor')?.addEventListener('change', (e) => {
    if (!currentProject) return;
    const value = e.target.value;
    applyTheme(project => {
      project.css = setVar(project.css, 'brand', value);
      project.html = project.html.replace(/<meta name="theme-color" content="[^"]*"/, `<meta name="theme-color" content="${value}"`);
      project.html = project.html.replace(/fill='%23[0-9a-fA-F]{6}'/g, `fill='${encodeURIComponent(value)}'`);
    });
  });

  $('#undoTheme')?.addEventListener('click', undoTheme);
  $('#redoTheme')?.addEventListener('click', redoTheme);
  syncThemeUI();
}

function openCode() {
  if (!currentProject) return alert('Open a project first.');
  $('#codeModal').classList.add('open');
  $('#codeTitle').textContent = currentProject.name;
  showCodeTab('html');
}
function closeCode() { $('#codeModal').classList.remove('open'); }
function showCodeTab(tab) {
  $$('.code-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  const map = { html: currentProject?.html || '', css: currentProject?.css || '', js: currentProject?.js || '' };
  $('#codeBlock').textContent = map[tab] || '';
  $('#copyCodeBtn').onclick = async () => {
    try { await navigator.clipboard.writeText(map[tab] || ''); $('#copyCodeBtn').textContent = 'Copied!'; setTimeout(()=>$('#copyCodeBtn').textContent='Copy', 1200); }
    catch { alert('Could not copy.'); }
  };
}

async function exportProject() {
  if (!currentProject) return alert('Open a project first.');
  const r = await api(`/api/projects/${encodeURIComponent(currentProject.id)}/export`);
  const files = r.files;
  // download each file
  for (const [name, content] of Object.entries(files)) {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(a.href);
  }
}

async function deleteProject() {
  if (!currentProject) return alert('Open a project first.');
  if (!confirm(`Delete "${currentProject.name}"? This cannot be undone.`)) return;
  try {
    await api(`/api/projects/${encodeURIComponent(currentProject.id)}`, { method:'DELETE' });
    currentProject = null;
    showPreview(null);
    await loadProjects();
  } catch (e) { alert(e.message); }
}

function handlePaymentBanner() {
  const params = new URLSearchParams(location.search);
  if (['success', 'pending'].includes(params.get('payment'))) {
    const plan = params.get('plan') || 'your';
    const b = $('#paymentBanner');
    b.style.display = 'block';
    b.textContent = params.get('payment') === 'success'
      ? `Subscription confirmed — your ${plan.toUpperCase()} plan is active and renews monthly until canceled.`
      : `Payment authorization received. Your ${plan.toUpperCase()} plan will appear after Razorpay confirms activation.`;
    history.replaceState({}, '', '/dashboard.html');
  }
}

async function init() {
  handlePaymentBanner();
  $('#generateBtn').addEventListener('click', generate);
  $('#refineBtn').addEventListener('click', refine);
  $('#refreshProjects').addEventListener('click', loadProjects);
  $('#openCodeBtn').addEventListener('click', openCode);
  $('#exportBtn').addEventListener('click', exportProject);
  $('#deleteBtn').addEventListener('click', deleteProject);
  $$('.device-size').forEach((button) => button.addEventListener('click', () => setPreviewWidth(button.dataset.width, button)));
  $('#codeClose').addEventListener('click', closeCode);
  $('#codeBackdrop').addEventListener('click', closeCode);
  $$('.code-tab').forEach(b => b.addEventListener('click', () => showCodeTab(b.dataset.tab)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCode(); });
  initThemeStudio();

  await loadConfig();
  await loadMe();
  await Promise.all([loadProjects(), loadBilling()]);
}

init().catch(e => {
  console.error(e);
  alert('Dashboard failed to load: ' + e.message);
});

