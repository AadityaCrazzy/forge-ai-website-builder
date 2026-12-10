// Forge landing page JS
document.documentElement.classList.add('js');
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

let config = { googleClientId: '', googleAuthEnabled: false, plans: [] };
let currentUser = null;

async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json', ...(opts.headers||{}) }, credentials: 'same-origin', ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const err = new Error(data.error || 'Request failed'); err.data = data; err.status = res.status; throw err; }
  return data;
}

function esc(s='') { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function setUser(user) {
  currentUser = user;
  const area = $('#authArea');
  const dashLink = $('#navDashboard');
  if (user) {
    dashLink.style.display = '';
    const avatar = user.picture
      ? `<img src="${esc(user.picture)}" alt="" referrerpolicy="no-referrer" />`
      : `<span class="avatar-fallback">${esc((user.name||user.email||'U')[0].toUpperCase())}</span>`;
    area.innerHTML = `<a class="user-chip" href="/dashboard.html" title="Go to dashboard">${avatar}<span>${esc((user.name||'').split(' ')[0] || 'Account')}</span></a><button class="btn-link" id="logoutBtn">Sign out</button>`;
    $('#logoutBtn').addEventListener('click', logout);
    // update CTAs
    const hero = $('#heroCta'); if (hero) { hero.textContent = 'Open builder'; hero.onclick = () => location.href = '/dashboard.html'; }
    const demo = $('#demoCta'); if (demo) { demo.textContent = 'Open builder'; demo.onclick = () => location.href = '/dashboard.html'; }
    const fin = $('#finalCta'); if (fin) { fin.textContent = 'Go to your dashboard'; fin.onclick = () => location.href = '/dashboard.html'; }
    $('#demoNote').textContent = 'You are signed in. Generate a preview here, or open the dashboard to save projects.';
  } else {
    dashLink.style.display = 'none';
    area.innerHTML = `<button class="btn btn-primary btn-small" id="openAuthBtn">Sign in with Google</button>`;
    $('#openAuthBtn').addEventListener('click', openAuth);
  }
}

async function logout() {
  await api('/api/auth/logout', { method: 'POST' });
  setUser(null);
}

function openAuth() {
  $('#authModal').classList.add('open');
  $('#authModal').setAttribute('aria-hidden','false');
}
function closeAuth() {
  $('#authModal').classList.remove('open');
  $('#authModal').setAttribute('aria-hidden','true');
}

async function loadConfig() {
  try { config = await api('/api/config'); } catch { config = { googleClientId:'', googleAuthEnabled:false, plans:[] }; }
}
async function loadMe() {
  try { const d = await api('/api/auth/me'); setUser(d.user); } catch { setUser(null); }
}

function renderPricing() {
  const grid = $('#pricingGrid');
  const plans = config.plans || [];
  grid.innerHTML = plans.map(p => {
    const featured = p.id === 'plus';
    const price = p.priceInr === 0 ? '₹0' : `₹${p.priceInr}`;
    const period = p.priceInr === 0 ? '/ forever' : '/ month';
    const limitLabel = p.quota.type === 'lifetime'
      ? `<strong>${p.quota.limit} websites</strong> total`
      : `<strong>${p.quota.limit} websites</strong> per month`;
    const features = [limitLabel, ...p.features.filter(f => !/websites/i.test(f) || !f.includes(String(p.quota.limit))).slice(0,4)]
      .map(f => `<li>${f}</li>`).join('');
    const btnAction = p.id === 'free' ? 'data-plan="free"' : `data-plan="${p.id}"`;
    const btnLabel = p.id === 'free' ? 'Start free' : (p.id === 'plus' ? 'Choose Plus — ₹49/mo' : 'Choose Pro — ₹249/mo');
    const btnClass = featured ? 'btn btn-primary btn-block' : 'btn btn-ghost btn-block';
    return `
      <article class="price-card ${featured ? 'featured' : ''}">
        ${featured ? '<div class="plan-badge">Most popular</div>' : ''}
        <div class="plan-name">${esc(p.name)}</div>
        <div class="plan-price"><span class="amount">${price}</span><span class="period">${period}</span></div>
        <p class="plan-desc">${p.id==='free'?'Try the builder and see if it fits.':p.id==='plus'?'For creators building regularly.':'For serious output and premium polish.'}</p>
        <ul class="plan-features">${features}</ul>
        <button class="${btnClass}" ${btnAction}>${btnLabel}</button>
      </article>`;
  }).join('');

  grid.querySelectorAll('[data-plan]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const plan = btn.getAttribute('data-plan');
      if (!currentUser) { openAuth(); return; }
      if (plan === 'free') { location.href = '/dashboard.html'; return; }
      btn.disabled = true; btn.textContent = 'Redirecting to checkout...';
      try {
        const r = await api('/api/billing/checkout', { method:'POST', body: JSON.stringify({ planId: plan }) });
        if (r.provider === 'razorpay' && r.checkout) { await openRazorpayCheckout(r.checkout, r.transaction); return; }
        window.location.href = r.checkoutUrl;
      } catch (e) {
        alert(e.message || 'Could not start checkout');
        btn.disabled = false; btn.textContent = plan === 'plus' ? 'Choose Plus — ₹49/mo' : 'Choose Pro — ₹249/mo';
      }
    });
  });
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
      amount: checkout.amount,
      currency: checkout.currency || 'INR',
      name: checkout.name || 'Forge',
      description: checkout.description || 'Plan',
      order_id: checkout.orderId,
      prefill: checkout.prefill || {},
      notes: { ...(checkout.notes||{}), forge_txn: tx.id },
      theme: { color: '#e85d4a' },
      handler: async function (response) {
        try {
          await api('/api/billing/razorpay/verify', { method:'POST', body: JSON.stringify({
            txnId: tx.id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature
          })});
          window.location.href = '/dashboard.html?payment=success&plan=' + encodeURIComponent(tx.plan);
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

function setupGoogle() {
  const note = $('#googleConfigNote');
  const dev = $('#devSignIn');
  if (!config.googleAuthEnabled) {
    note.style.display = 'block';
    dev.style.display = 'block';
    $('#devSignInBtn').addEventListener('click', async () => {
      const email = $('#devEmail').value.trim();
      if (!email) return;
      try {
        const r = await api('/api/auth/google', { method:'POST', body: JSON.stringify({ devProfile: { email, name: email.split('@')[0] } }) });
        setUser(r.user);
        closeAuth();
      } catch (e) { alert(e.message); }
    });
    return;
  }
  if (!window.google || !google.accounts || !google.accounts.id) {
    // script may still be loading
    let tries = 0;
    const t = setInterval(() => {
      tries++;
      if (window.google && google.accounts && google.accounts.id) { clearInterval(t); initGis(); }
      else if (tries > 20) { clearInterval(t); note.style.display='block'; note.textContent = 'Google sign-in could not load. Check your connection.'; }
    }, 300);
    return;
  }
  initGis();
}

function initGis() {
  google.accounts.id.initialize({
    client_id: config.googleClientId,
    callback: async (response) => {
      try {
        const r = await api('/api/auth/google', { method:'POST', body: JSON.stringify({ credential: response.credential }) });
        setUser(r.user);
        closeAuth();
      } catch (e) {
        alert(e.message || 'Google sign-in failed');
      }
    }
  });
  const container = $('#googleSignInBtn');
  if (container) {
    google.accounts.id.renderButton(container, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: 320 });
  }
}

// Demo preview (client-side, no save)
function localPreview(prompt, type) {
  // lightweight local preview using the same generator logic mirrored minimally
  // For the real saved generation we call the API.
  const name = 'Preview';
  const headline = type === 'portfolio' ? 'Work that speaks, simply.' : type === 'business' ? 'A professional presence that earns trust.' : 'Make your idea impossible to ignore.';
  const safe = (s) => String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;700&family=Playfair+Display:wght@700&display=swap" rel="stylesheet">
  <style>
    body{margin:0;font-family:"DM Sans",sans-serif;color:#1f2430;background:#fbf8f4}
    .wrap{max-width:900px;margin:0 auto;padding:0 28px}
    nav{display:flex;justify-content:space-between;padding:20px 28px;border-bottom:1px solid #e8e2da;align-items:center}
    .brand{font-weight:700;display:flex;gap:10px;align-items:center}.mark{width:12px;height:12px;background:#e85d4a;transform:rotate(12deg);border-radius:3px}
    .hero{padding:70px 28px;max-width:900px;margin:0 auto}
    .eyebrow{color:#e85d4a;font-weight:700;font-size:.75rem;letter-spacing:.14em;text-transform:uppercase}
    h1{font-family:"Playfair Display",serif;font-size:clamp(2rem,5vw,3.6rem);line-height:1.05;margin:14px 0}
    p{color:#5f6b7b;font-size:1.1rem;max-width:560px;line-height:1.7}
    .btn{display:inline-block;margin-top:18px;background:#e85d4a;color:#fff;padding:14px 28px;border-radius:999px;text-decoration:none;font-weight:700}
    .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;padding:20px 28px 60px;max-width:900px;margin:0 auto}
    .card{background:#fff;border:1px solid #e8e2da;border-radius:16px;padding:24px}
    .card h3{margin:0 0 6px;font-size:1rem}.card p{font-size:.9rem;margin:0}
    @media(max-width:700px){.cards{grid-template-columns:1fr}}
  </style></head><body>
  <nav><div class="brand"><span class="mark"></span>${safe(name)}</div><div style="color:#777;font-size:.9rem">Preview</div></nav>
  <div class="hero">
    <div class="eyebrow">Generated preview</div>
    <h1>${safe(headline)}</h1>
    <p>${safe(prompt).slice(0,140)}</p>
    <a class="btn" href="#">Get started</a>
  </div>
  <div class="cards">
    <div class="card"><h3>Responsive</h3><p>Looks great on every screen.</p></div>
    <div class="card"><h3>Smooth motion</h3><p>Animations that feel polished.</p></div>
    <div class="card"><h3>Clean code</h3><p>Export HTML, CSS, and JS.</p></div>
  </div>
</body></html>`;
}

function setupDemo() {
  const frame = $('#demoFrame');
  const promptEl = $('#demoPrompt');
  const typeEl = $('#demoType');
  const btn = $('#demoGenerate');
  const note = $('#demoNote');

  // initial local preview
  frame.srcdoc = localPreview(promptEl.value, typeEl.value);

  btn.addEventListener('click', async () => {
    const prompt = promptEl.value.trim();
    const type = typeEl.value;
    if (!prompt) { note.textContent = 'Please describe your website first.'; return; }
    if (!currentUser) {
      // show local preview + nudge sign in
      frame.srcdoc = localPreview(prompt, type);
      note.textContent = 'This is a local preview. Sign in with Google to generate, save, and edit your real site.';
      openAuth();
      return;
    }
    btn.disabled = true; btn.textContent = 'Generating...';
    note.textContent = 'Generating your website...';
    try {
      const r = await api('/api/projects/generate', { method:'POST', body: JSON.stringify({ prompt, type }) });
      const p = r.project;
      frame.srcdoc = p.html.replace('</head>', `<style>${p.css}</style>`).replace('</body>', `<script>${p.js}<\/script>`);
      note.textContent = `Saved! "${p.name}" is in your dashboard. Remaining: ${r.usage.remaining}/${r.usage.limit}.`;
      note.style.color = '#2e8b5e';
    } catch (e) {
      note.textContent = e.message || 'Could not generate.';
      note.style.color = '#c0392b';
    } finally {
      btn.disabled = false; btn.textContent = 'Generate preview';
    }
  });
}

function setupReveal() {
  const els = $$('.reveal');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach(el=>el.classList.add('visible')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  els.forEach(el => io.observe(el));
}

function setupNav() {
  const toggle = $('#menuToggle');
  const links = $('#navLinks');
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { links.classList.remove('open'); toggle.setAttribute('aria-expanded','false'); }));
  $('#heroCta').addEventListener('click', () => { if (currentUser) location.href='/dashboard.html'; else openAuth(); });
  $('#demoCta').addEventListener('click', () => { if (currentUser) location.href='/dashboard.html'; else openAuth(); });
  $('#finalCta').addEventListener('click', () => { if (currentUser) location.href='/dashboard.html'; else openAuth(); });
  $('#authBackdrop').addEventListener('click', closeAuth);
  $('#authClose').addEventListener('click', closeAuth);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAuth(); });
}

async function init() {
  $('#year').textContent = new Date().getFullYear();
  setupNav();
  setupReveal();
  await loadConfig();
  renderPricing();
  await loadMe();
  setupGoogle();
  setupDemo();
}

init();

