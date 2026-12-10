import { spawnSync } from 'child_process';
import { uid } from './db.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function esc(s='') { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_BASE_URL = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

export async function generateSite({ prompt, type, plan }) {
  const p = (prompt || '').trim();
  const name = inferName(p, type);
  let site;
  if (OPENAI_API_KEY) {
    try {
      site = await generateWithLLM({ prompt: p, type, plan, name });
    } catch (e) {
      console.error('LLM generation failed, falling back to template:', e.message);
    }
  }
  if (!site) site = generateDeterministic({ prompt: p, type, plan, name });
  return enhanceWithPython(site);
}

function enhanceWithPython(site) {
  try {
    const script = path.join(__dirname, 'enhance.py');
    const input = JSON.stringify(site);
    // try python, then py
    let r = spawnSync('python', [script], { input, encoding: 'utf8', timeout: 15000, maxBuffer: 5 * 1024 * 1024 });
    if (r.error || r.status !== 0) {
      r = spawnSync('py', ['-3', script], { input, encoding: 'utf8', timeout: 15000, maxBuffer: 5 * 1024 * 1024 });
    }
    if (!r.error && r.status === 0 && r.stdout) {
      const out = JSON.parse(r.stdout);
      if (out && out.html && out.css && out.js) return out;
    } else {
      console.error('Python enhancer skipped:', r.error?.message || r.stderr || 'nonzero exit');
    }
  } catch (e) {
    console.error('Python enhancer error:', e.message);
  }
  return site; // safe fallback
}

async function generateWithLLM({ prompt, type, plan, name }) {
  const tier = plan === 'pro' ? 'ultra-professional' : plan === 'plus' ? 'professional' : 'clean starter';
  const system = `You are a senior web designer and front-end engineer. Generate a complete, production-quality ${type} website.
Return ONLY valid JSON with keys: name, html, css, js.
Rules:
- html: full standalone HTML5 document with <!doctype html>, meta viewport, linked fonts (Google Fonts), and references to styles.css and script.js (use <link rel="stylesheet" href="styles.css"> and <script src="script.js"></script>).
- css: modern responsive CSS (mobile-first), CSS variables, smooth scroll, rich animations (scroll reveals, hover lifts, gradient motion, animated buttons with shine), prefers-reduced-motion fallback. No external CSS frameworks.
- js: vanilla JS for mobile nav, scroll reveal (IntersectionObserver), animated counters, button ripple, smooth anchor scrolling, and subtle interactive touches (e.g. parallax/tilt on hero). No external libraries.
- Design: distinctive, ${tier}, high-converting, clear hierarchy, strong CTA, accessible contrast, premium feel.
- Features: include hero, features, about, proof/testimonials, contact/CTA, footer. Add a marquee/strip or extra interactive section when it fits.
- Animations: smooth entrance transitions, micro-interactions, hover states, animated gradient accents. Keep performant.
- Content: use the user's prompt to shape copy/sections; no lorem ipsum; keep copy realistic.
- No markdown fences, no explanation, JSON only.`;
  const user = `Website type: ${type}\nBusiness/name hint: ${name}\nUser prompt: ${prompt}\nPlan tier: ${plan}`;
  const r = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      temperature: 0.8,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }]
    })
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.message || 'LLM request failed');
  const content = data.choices?.[0]?.message?.content || '';
  const parsed = JSON.parse(content);
  if (!parsed.html || !parsed.css || !parsed.js) throw new Error('LLM response missing fields');
  return { name: (parsed.name || name).slice(0, 60), type, html: String(parsed.html), css: String(parsed.css), js: String(parsed.js) };
}

function generateDeterministic({ prompt, type, plan, name }) {
  const p = (prompt || '').trim();
  const palette = pickPalette(p);
  const copy = buildCopy(p, type);
  const tier = plan === 'pro' ? 'ultra' : plan === 'plus' ? 'pro' : 'basic';
  const html = buildHtml({ name, type, palette, copy, tier, prompt: p });
  const css = buildCss({ palette, tier, type });
  const js = buildJs({ tier, type });
  return { name, type, html, css, js };
}

function inferName(prompt, type) {
  const m = prompt.match(/(?:for|called|named)\s+([A-Za-z0-9][A-Za-z0-9 &'\-]{2,40})/i);
  if (m) return m[1].trim();
  const words = prompt.split(/\s+/).filter(Boolean).slice(0, 3);
  if (words.length) return words.map(w=>w[0]?.toUpperCase()+w.slice(1)).join(' ').slice(0,32);
  const map = { landing:'LaunchPad', portfolio:'My Portfolio', business:'BrightWorks', showcase:'Showcase', interactive:'Playground' };
  return map[type] || 'My Website';
}

function pickPalette(prompt) {
  const p = prompt.toLowerCase();
  if (p.includes('dark') || p.includes('neon')) return { bg:'#0b0f17', surface:'#131a27', ink:'#eef3ff', muted:'#9aa7c2', brand:'#7c5cff', brand2:'#2ee9a6', accent:'#ff7ab6' };
  if (p.includes('green') || p.includes('eco')) return { bg:'#f6fbf7', surface:'#ffffff', ink:'#163022', muted:'#567566', brand:'#1f8f5f', brand2:'#9ad36a', accent:'#f2c14e' };
  if (p.includes('blue') || p.includes('saas') || p.includes('tech')) return { bg:'#f7f9fc', surface:'#ffffff', ink:'#142033', muted:'#5d6b82', brand:'#2f6bff', brand2:'#6ad6ff', accent:'#ffb454' };
  if (p.includes('lux') || p.includes('gold') || p.includes('premium')) return { bg:'#fbf8f3', surface:'#ffffff', ink:'#221b12', muted:'#6d6358', brand:'#b07a2a', brand2:'#e3c27a', accent:'#2f2a24' };
  return { bg:'#fbfaf7', surface:'#ffffff', ink:'#1d2430', muted:'#5f6b7a', brand:'#e85d4a', brand2:'#f2b36d', accent:'#2a7b9b' };
}

function buildCopy(prompt, type) {
  const subject = prompt || `a modern ${type} website`;
  return {
    eyebrow: type === 'portfolio' ? 'Selected work & story' : type === 'business' ? 'Built for trust & growth' : 'Built to make an impression',
    headline: headlineFor(prompt, type),
    sub: `A clean, responsive ${type} experience crafted around "${subject.slice(0, 90)}${subject.length>90?'…':''}". Designed to load fast, feel smooth, and convert visitors.`,
    cta: type === 'portfolio' ? 'See my work' : type === 'business' ? 'Get in touch' : 'Get started',
    features: [
      { t:'Responsive by default', d:'Looks sharp on phones, tablets, and desktops with a flexible grid.' },
      { t:'Smooth interactions', d:'Subtle motion and hover states that feel alive without slowing things down.' },
      { t:'Easy to customize', d:'Clean HTML, CSS, and JS you can edit and export anytime.' }
    ],
    about: `This section tells your story with clarity. Swap the text to match your brand, product, or portfolio. The layout is built to keep attention and guide visitors toward action.`,
    testimonials: [
      { q:'It felt polished from the first scroll.', a:'Happy visitor' },
      { q:'Exactly the kind of clean, modern presence we needed.', a:'Early customer' }
    ]
  };
}

function headlineFor(prompt, type) {
  const p = (prompt||'').toLowerCase();
  if (type === 'portfolio') return 'Work that speaks, simply.';
  if (type === 'business') return 'A professional presence that earns trust.';
  if (type === 'showcase') return 'Show it beautifully. Scroll to feel it.';
  if (type === 'interactive') return 'Make every visit feel alive.';
  if (p.includes('app')) return 'Launch something people remember.';
  if (p.includes('cafe') || p.includes('restaurant')) return 'Good taste, beautifully served.';
  return 'Make your idea impossible to ignore.';
}

function buildHtml({ name, type, palette, copy, tier, prompt }) {
  const safeName = esc(name);
  const safePrompt = esc(prompt);
  const features = copy.features.map((f,i)=>`
        <article class="card reveal" style="--d:${i*0.08}s">
          <div class="icon">${['✦','◈','➜'][i]||'✦'}</div>
          <h3>${esc(f.t)}</h3>
          <p>${esc(f.d)}</p>
        </article>`).join('');
  const testimonials = copy.testimonials.map((t,i)=>`
        <figure class="quote reveal" style="--d:${i*0.08}s">
          <blockquote>“${esc(t.q)}”</blockquote>
          <figcaption>${esc(t.a)}</figcaption>
        </figure>`).join('');

  const extra = tier === 'ultra' ? `
    <section id="work" class="section section-alt">
      <div class="wrap">
        <p class="eyebrow">Highlights</p>
        <h2 class="section-title">Crafted for impact.</h2>
        <div class="gallery">
          <div class="tile reveal"><span>01</span><h3>Bold hero</h3><p>Clear message above the fold.</p></div>
          <div class="tile reveal" style="--d:.06s"><span>02</span><h3>Rich sections</h3><p>Story, proof, and action in flow.</p></div>
          <div class="tile reveal" style="--d:.12s"><span>03</span><h3>Polished motion</h3><p>Micro-interactions that guide.</p></div>
        </div>
      </div>
    </section>` : '';

  const interactive = (type === 'interactive' || tier !== 'basic') ? `
        <div class="stats reveal">
          <div><strong class="counter" data-target="98">0</strong><span>Performance feel</span></div>
          <div><strong class="counter" data-target="12">0</strong><span>Sections ready</span></div>
          <div><strong class="counter" data-target="100">0</strong><span>Responsive</span></div>
        </div>` : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeName}</title>
  <meta name="description" content="${esc(copy.sub)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <!-- Generated from prompt: ${safePrompt} -->
  <a class="skip" href="#main">Skip to content</a>
  <header class="site-header" id="top">
    <nav class="nav wrap">
      <a class="brand" href="#top"><span class="brand-mark"></span>${safeName}</a>
      <button class="menu-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="nav-links">☰</button>
      <div class="nav-links" id="nav-links">
        <a href="#features">Features</a>
        <a href="#about">About</a>
        <a href="#contact" class="pill">Contact</a>
      </div>
    </nav>
  </header>

  <main id="main">
    <section class="hero wrap">
      <div class="hero-copy">
        <p class="eyebrow reveal">${esc(copy.eyebrow)}</p>
        <h1 class="reveal" style="--d:.05s"><span class="gradient-text">${esc(copy.headline)}</span></h1>
        <p class="lead reveal" style="--d:.1s">${esc(copy.sub)}</p>
        <div class="actions reveal" style="--d:.15s">
          <a class="btn btn-primary" href="#contact">${esc(copy.cta)}</a>
          <a class="btn btn-ghost" href="#features">See features</a>
        </div>
        ${interactive}
      </div>
      <div class="hero-visual reveal" style="--d:.12s">
        <div class="orb orb-a"></div>
        <div class="orb orb-b"></div>
        <div class="glass">
          <div class="glass-top"><span></span><span></span><span></span></div>
          <div class="glass-body">
            <div class="bar w80"></div>
            <div class="bar w55"></div>
            <div class="grid-mini">
              <div></div><div></div><div></div><div></div>
            </div>
            <div class="bar w65"></div>
          </div>
        </div>
      </div>
    </section>

    <div class="marquee" aria-hidden="true">
      <div class="marquee-track">
        <span>Fast</span><span>Responsive</span><span>Animated</span><span>Modern</span><span>Customizable</span><span>Smooth</span><span>Built for you</span><span>Fast</span><span>Responsive</span><span>Animated</span><span>Modern</span><span>Customizable</span><span>Smooth</span><span>Built for you</span>
      </div>
    </div>

    <section id="features" class="section">
      <div class="wrap">
        <p class="eyebrow reveal">What you get</p>
        <h2 class="section-title reveal">Built to feel good and work hard.</h2>
        <div class="cards">
          ${features}
        </div>
      </div>
    </section>
${extra}
    <section id="about" class="section">
      <div class="wrap about">
        <div class="about-visual reveal">
          <div class="about-shape"></div>
          <div class="about-card">
            <p class="big">Made for your next move.</p>
            <p>Simple structure. Strong first impression.</p>
          </div>
        </div>
        <div class="about-copy reveal" style="--d:.08s">
          <p class="eyebrow">About</p>
          <h2 class="section-title">A story worth scrolling.</h2>
          <p>${esc(copy.about)}</p>
          <ul class="checklist">
            <li>Clear message and call to action</li>
            <li>Fast, mobile-friendly layout</li>
            <li>Animations that respect reduced motion</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="wrap">
        <p class="eyebrow reveal">Kind words</p>
        <h2 class="section-title reveal">Trusted by people who care about craft.</h2>
        <div class="quotes">
          ${testimonials}
        </div>
      </div>
    </section>

    <section id="contact" class="section contact">
      <div class="wrap contact-inner reveal">
        <div>
          <p class="eyebrow">Ready when you are</p>
          <h2 class="section-title">Let’s build something great.</h2>
          <p>Drop a message and this button will open your email app.</p>
        </div>
        <form class="contact-form" id="contactForm">
          <label><span>Your name</span><input type="text" name="name" placeholder="Alex" required /></label>
          <label><span>Email</span><input type="email" name="email" placeholder="you@example.com" required /></label>
          <label><span>Message</span><textarea name="message" rows="4" placeholder="Tell me about your project..." required></textarea></label>
          <button class="btn btn-primary" type="submit">Send message</button>
          <p class="form-note" id="formNote" role="status" aria-live="polite"></p>
        </form>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="wrap footer-inner">
      <p>© <span id="year"></span> ${safeName}. Built with care.</p>
      <a href="#top" class="back-top">Back to top ↑</a>
    </div>
  </footer>
  <script src="script.js"></script>
</body>
</html>`;
}

function buildCss({ palette, tier }) {
  return `/* ====== Theme ====== */
:root {
  --bg: ${palette.bg};
  --surface: ${palette.surface};
  --ink: ${palette.ink};
  --muted: ${palette.muted};
  --brand: ${palette.brand};
  --brand2: ${palette.brand2};
  --accent: ${palette.accent};
  --radius: 18px;
  --shadow: 0 10px 30px rgba(0,0,0,.08);
}
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  font-family: "DM Sans", system-ui, -apple-system, sans-serif;
  color: var(--ink);
  background: var(--bg);
  line-height: 1.6;
  overflow-x: hidden;
}
img { max-width: 100%; display: block; }
a { color: inherit; text-decoration: none; }
p { margin: 0 0 1rem; }
h1,h2,h3 { line-height: 1.1; margin: 0 0 1rem; letter-spacing: -0.02em; }
h1 { font-family: "Playfair Display", Georgia, serif; font-size: clamp(2.2rem, 6vw, 4.2rem); }
h2 { font-family: "Playfair Display", Georgia, serif; font-size: clamp(1.8rem, 4vw, 3rem); }
.wrap { width: min(1120px, calc(100% - 48px)); margin: 0 auto; }
.skip { position: absolute; left: -9999px; top: 0; background: var(--brand); color: #fff; padding: 8px 14px; border-radius: 8px; }
.skip:focus { left: 12px; top: 12px; z-index: 1000; }

/* Header */
.site-header { position: sticky; top: 0; z-index: 50; backdrop-filter: saturate(140%) blur(14px); background: color-mix(in srgb, var(--bg) 82%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); }
.nav { display: flex; align-items: center; justify-content: space-between; padding: 16px 0; gap: 16px; }
.brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; font-size: 1.1rem; }
.brand-mark { width: 14px; height: 14px; border-radius: 4px; background: linear-gradient(135deg, var(--brand), var(--brand2)); transform: rotate(12deg); }
.nav-links { display: flex; align-items: center; gap: 22px; }
.nav-links a { color: var(--muted); font-weight: 500; transition: color .2s; position: relative; }
.nav-links a:not(.pill)::after { content:""; position:absolute; left:0; bottom:-4px; height:2px; width:100%; background: var(--brand); transform: scaleX(0); transform-origin:left; transition: transform .25s ease; }
.nav-links a:not(.pill):hover::after { transform: scaleX(1); }
.nav-links a:hover { color: var(--ink); }
.pill { padding: 10px 18px; background: color-mix(in srgb, var(--brand) 10%, transparent); color: var(--brand) !important; border-radius: 999px; }
.menu-toggle { display: none; background: none; border: 1px solid color-mix(in srgb, var(--ink) 15%, transparent); color: var(--ink); padding: 8px 12px; border-radius: 10px; font-size: 1.1rem; }

/* Hero */
.hero { display: grid; grid-template-columns: 1.1fr .9fr; gap: 32px; align-items: center; padding: 72px 0 40px; min-height: calc(90vh - 80px); }
.eyebrow { display: inline-block; font-size: .82rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--brand); margin-bottom: 14px; }
.lead { font-size: 1.15rem; color: var(--muted); max-width: 600px; margin-bottom: 28px; }
.actions { display: flex; gap: 14px; flex-wrap: wrap; margin-bottom: 28px; }
.btn { display: inline-flex; align-items: center; justify-content: center; padding: 14px 26px; border-radius: 999px; font-weight: 700; font-size: .95rem; border: 1px solid transparent; cursor: pointer; transition: transform .2s, box-shadow .2s, background .2s; font-family: inherit; }
.btn:hover { transform: translateY(-3px) scale(1.01); }
.btn:active { transform: translateY(0) scale(.98); }
.btn-primary { background: linear-gradient(135deg, var(--brand), var(--brand2)); background-size: 160% 160%; color: #fff; box-shadow: 0 8px 24px color-mix(in srgb, var(--brand) 30%, transparent); position: relative; overflow: hidden; }
.btn-primary:hover { box-shadow: 0 14px 34px color-mix(in srgb, var(--brand) 38%, transparent); filter: saturate(1.05); }
.btn-primary::after { content:""; position:absolute; top:-50%; left:-60%; width:40%; height:200%; background: linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent); transform: skewX(-20deg); transition: left .6s ease; pointer-events:none; }
.btn-primary:hover::after { left: 130%; }
.ripple { position:absolute; border-radius:50%; transform:scale(0); background: rgba(255,255,255,.45); animation: ripple .6s linear; pointer-events:none; }
@keyframes ripple { to { transform: scale(4); opacity: 0; } }
.btn-ghost { border-color: color-mix(in srgb, var(--ink) 18%, transparent); color: var(--ink); background: transparent; }
.stats { display: flex; gap: 28px; flex-wrap: wrap; padding-top: 10px; border-top: 1px solid color-mix(in srgb, var(--ink) 10%, transparent); max-width: 480px; }
.stats div { min-width: 90px; }
.stats strong { display: block; font-size: 1.6rem; font-family: "Playfair Display", Georgia, serif; color: var(--ink); }
.stats strong::after { content: '+'; color: var(--brand); }
.stats span { font-size: .85rem; color: var(--muted); }

/* Hero visual */
.hero-visual { position: relative; min-height: 420px; display: flex; align-items: center; justify-content: center; }
.orb { position: absolute; border-radius: 50%; filter: blur(2px); }
.orb-a { width: 280px; height: 280px; background: radial-gradient(circle at 30% 30%, var(--brand2), var(--brand)); top: 0; right: 10%; opacity: .85; animation: float 8s ease-in-out infinite; }
.orb-b { width: 160px; height: 160px; background: radial-gradient(circle at 30% 30%, var(--accent), var(--brand)); bottom: 20px; left: 5%; opacity: .7; animation: float 10s ease-in-out infinite reverse; }
.glass { position: relative; width: min(420px, 100%); background: color-mix(in srgb, var(--surface) 72%, transparent); border: 1px solid color-mix(in srgb, var(--ink) 10%, transparent); border-radius: 24px; box-shadow: var(--shadow); backdrop-filter: blur(10px); overflow: hidden; transform: rotate(-2deg); }
.glass-top { display: flex; gap: 8px; padding: 14px 18px; border-bottom: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); }
.glass-top span { width: 10px; height: 10px; border-radius: 50%; background: color-mix(in srgb, var(--ink) 18%, transparent); }
.glass-body { padding: 28px; }
.bar { height: 12px; border-radius: 999px; background: color-mix(in srgb, var(--ink) 10%, transparent); margin-bottom: 14px; }
.bar.w80 { width: 80%; background: color-mix(in srgb, var(--brand) 25%, transparent); }
.bar.w55 { width: 55%; }
.bar.w65 { width: 65%; }
.grid-mini { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 20px 0; }
.grid-mini div { height: 70px; border-radius: 14px; background: linear-gradient(135deg, color-mix(in srgb, var(--brand) 18%, transparent), color-mix(in srgb, var(--brand2) 18%, transparent)); }
@keyframes float { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-18px); } }

/* Sections */
.section { padding: 88px 0; }
.section-alt { background: color-mix(in srgb, var(--ink) 3%, var(--bg)); }
.section-title { max-width: 680px; margin-bottom: 36px; }
.cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
.card { background: var(--surface); padding: 32px; border-radius: var(--radius); border: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); box-shadow: 0 4px 14px rgba(0,0,0,.03); transition: transform .25s, box-shadow .25s; }
.card:hover { transform: translateY(-8px); box-shadow: 0 20px 50px rgba(0,0,0,.10); border-color: color-mix(in srgb, var(--brand) 25%, transparent); }
.icon { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 12px; background: color-mix(in srgb, var(--brand) 12%, transparent); color: var(--brand); font-size: 1.2rem; margin-bottom: 18px; }
.card h3 { font-size: 1.2rem; margin-bottom: 8px; font-family: "DM Sans", sans-serif; }
.card p { color: var(--muted); margin: 0; }

/* Gallery */
.gallery { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
.tile { padding: 32px; border-radius: var(--radius); background: var(--surface); border: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); min-height: 200px; display: flex; flex-direction: column; justify-content: flex-end; }
.tile span { font-size: .8rem; font-weight: 700; color: var(--brand); margin-bottom: auto; }
.tile h3 { margin: 0 0 6px; font-family: "DM Sans", sans-serif; }
.tile p { margin: 0; color: var(--muted); }

/* About */
.about { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: center; }
.about-visual { position: relative; min-height: 340px; }
.about-shape { position: absolute; inset: 10% 15% 10% 0; border-radius: 30px; background: linear-gradient(135deg, color-mix(in srgb, var(--brand) 22%, transparent), color-mix(in srgb, var(--brand2) 30%, transparent)); }
.about-card { position: absolute; right: 0; bottom: 10%; left: 15%; background: var(--surface); padding: 32px; border-radius: 22px; box-shadow: var(--shadow); border: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); }
.about-card .big { font-family: "Playfair Display", Georgia, serif; font-size: 1.8rem; line-height: 1.2; color: var(--ink); margin-bottom: 8px; }
.about-card p:last-child { color: var(--muted); margin: 0; }
.checklist { list-style: none; padding: 0; margin: 20px 0 0; }
.checklist li { padding-left: 28px; position: relative; margin-bottom: 10px; color: var(--muted); }
.checklist li::before { content: "✓"; position: absolute; left: 0; color: var(--brand); font-weight: 700; }

/* Quotes */
.quotes { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; }
.quote { margin: 0; padding: 32px; background: var(--surface); border-radius: var(--radius); border: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); }
.quote blockquote { margin: 0 0 16px; font-size: 1.15rem; line-height: 1.6; }
.quote figcaption { color: var(--muted); font-weight: 500; }

/* Contact */
.contact-inner { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items: start; background: linear-gradient(135deg, color-mix(in srgb, var(--brand) 10%, var(--surface)), var(--surface)); padding: 48px; border-radius: 28px; border: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); }
.contact-form { display: grid; gap: 16px; }
.contact-form label span { display: block; font-size: .85rem; font-weight: 700; margin-bottom: 6px; }
.contact-form input, .contact-form textarea { width: 100%; padding: 14px 16px; border-radius: 12px; border: 1px solid color-mix(in srgb, var(--ink) 16%, transparent); background: var(--bg); color: var(--ink); font: inherit; }
.contact-form input:focus, .contact-form textarea:focus { outline: 2px solid color-mix(in srgb, var(--brand) 35%, transparent); border-color: var(--brand); }
.form-note { min-height: 1.2em; font-size: .9rem; color: var(--muted); margin: 0; }

/* Footer */
.footer { padding: 32px 0 48px; color: var(--muted); }
.footer-inner { display: flex; justify-content: space-between; gap: 16px; align-items: center; border-top: 1px solid color-mix(in srgb, var(--ink) 10%, transparent); padding-top: 28px; }
.back-top { font-weight: 600; color: var(--brand); }

/* Marquee */
.marquee { overflow: hidden; padding: 18px 0; border-top: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); background: color-mix(in srgb, var(--surface) 70%, transparent); }
.marquee-track { display: flex; gap: 40px; width: max-content; animation: marquee 28s linear infinite; }
.marquee:hover .marquee-track { animation-play-state: paused; }
.marquee span { font-weight: 700; font-size: .9rem; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); white-space: nowrap; display: inline-flex; align-items: center; gap: 12px; }
.marquee span::before { content:""; width:6px; height:6px; border-radius:50%; background: var(--brand); display:inline-block; }
@keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }

.gradient-text { background: linear-gradient(135deg, var(--brand), var(--brand2), var(--accent)); -webkit-background-clip: text; background-clip: text; color: transparent; background-size: 200% 200%; animation: gradientShift 6s ease infinite; }
@keyframes gradientShift { 0%{background-position:0% 50%} 50%{background-position:100% 50%} 100%{background-position:0% 50%} }

/* Accessible focus and progressive reveal */
:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
.js .reveal { opacity: 0; transform: translateY(22px) scale(.98); transition: opacity .7s ease, transform .7s ease; transition-delay: var(--d, 0s); }
.js .reveal.visible { opacity: 1; transform: translateY(0) scale(1); }

/* Responsive */
@media (max-width: 900px) {
  .hero, .about, .contact-inner { grid-template-columns: 1fr; }
  .hero { min-height: auto; padding-top: 40px; }
  .hero-visual { min-height: 320px; order: -1; }
  .cards, .gallery { grid-template-columns: 1fr; }
  .quotes { grid-template-columns: 1fr; }
}
@media (max-width: 700px) {
  .menu-toggle { display: inline-block; }
  .nav-links { display: none; position: absolute; top: calc(100% + 10px); right: 24px; left: 24px; flex-direction: column; background: var(--surface); padding: 20px; border-radius: 16px; box-shadow: var(--shadow); border: 1px solid color-mix(in srgb, var(--ink) 8%, transparent); align-items: stretch; }
  .nav-links.open { display: flex; }
  .stats { gap: 18px; }
  .contact-inner { padding: 28px; }
  .footer-inner { flex-direction: column; align-items: flex-start; }
}
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .reveal { opacity: 1; transform: none; transition: none; }
  .orb, .marquee-track, .gradient-text { animation: none !important; }
  .btn, .card { transition: none; }
  .btn-primary::after { display:none; }
}
`;
}

function buildJs({ tier }) {
  return `// Progressive enhancement keeps content visible if JavaScript is unavailable.
document.documentElement.classList.add('js');
// Smooth reveal on scroll
const revealEls = document.querySelectorAll('.reveal');
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReduced && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  revealEls.forEach(el => io.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('visible'));
}

// Animated counters
function animateCounters() {
  document.querySelectorAll('.counter').forEach(el => {
    const target = Number(el.dataset.target || 0);
    if (prefersReduced) { el.textContent = target; return; }
    let current = 0;
    const step = Math.max(1, Math.ceil(target / 40));
    const tick = () => {
      current = Math.min(target, current + step);
      el.textContent = current;
      if (current < target) requestAnimationFrame(tick);
    };
    tick();
  });
}
let countersDone = false;
const stats = document.querySelector('.stats');
if (stats && 'IntersectionObserver' in window) {
  const io2 = new IntersectionObserver((entries) => {
    if (entries.some(e => e.isIntersecting) && !countersDone) { countersDone = true; animateCounters(); io2.disconnect(); }
  }, { threshold: 0.3 });
  io2.observe(stats);
} else {
  animateCounters();
}

// Mobile menu
const toggle = document.querySelector('.menu-toggle');
const links = document.querySelector('.nav-links');
if (toggle && links) {
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }));
}

// Contact form (demo: opens mail client)
const form = document.getElementById('contactForm');
const note = document.getElementById('formNote');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = encodeURIComponent(data.get('name') || '');
    const email = encodeURIComponent(data.get('email') || '');
    const message = encodeURIComponent(data.get('message') || '');
    const subject = encodeURIComponent('Website inquiry from ' + (data.get('name') || 'visitor'));
    const body = encodeURIComponent('Name: ' + (data.get('name')||'') + '\\nEmail: ' + (data.get('email')||'') + '\\n\\n' + (data.get('message')||''));
    window.location.href = 'mailto:hello@example.com?subject=' + subject + '&body=' + body;
    if (note) note.textContent = 'Opening your email app...';
    form.reset();
  });
}

// Footer year
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();
`;
}
