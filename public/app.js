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

// Format-aware sample pages make the public demo useful before sign-in.
function localPreview(prompt, type) {
  const safe = s => String(s).replace(/[&<>\"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));
  const variants = {
    landing:['Northstar','A clearer way forward','Make your next<br>big thing happen.','#f05b43','#f9eee8','Get started',['A simple start','Room to grow','Built for you'],'marketing'],
    portfolio:['Mira Studio','Independent designer','Selected work,<br>made with intent.','#c5ff4a','#181a17','Explore work',['Identity / 2025','Digital / 2024','Campaign / 2024'],'portfolio'],
    business:['Goodwell','Thoughtful service, close to home','Good work.<br>Good people.','#276759','#eaf1ec','Talk to us',['What we do','Our approach','Meet the team'],'business'],
    showcase:['FORM / 01','Objects for everyday rituals','Useful things,<br>beautifully made.','#b95739','#f1e6d7','View collection',['The everyday cup','The weekend bag','The reading lamp'],'showcase'],
    interactive:['Signal','Your ideas, in motion','Make something<br>move people.','#b5a1ff','#17142b','Open canvas',['Explore the canvas','Shape your flow','Share your signal'],'interactive'],
    blog:['The Field Notes','Ideas worth staying for','A little more<br>room to think.','#a24f3d','#f1e7dc','Read the latest',['On making things','The art of noticing','A slower internet'],'editorial'],
    documentation:['Northstar Docs','GUIDES  /  API  /  EXAMPLES','Everything you need<br>to get building.','#66d5b1','#142635','Read the guide',['Quickstart guide','API reference','Examples'],'docs'],
    booking:['Stillroom','A little time, just for you','Make time<br>for feeling good.','#235647','#e3eee7','Book a session',['Choose a service','Pick a time','You’re all set'],'booking'],
    community:['Common Ground','Better, together','Find your people.<br>Make a difference.','#7056a8','#eee9f7','Join the circle',['This week together','Share what you know','Help close by'],'community']
  };
  const d = variants[type] || variants.landing;
  const dark = ['portfolio','interactive','docs'].includes(d[7]);
  const ink = dark ? '#f4f5f2' : '#20231f'; const muted = dark ? '#c4c8bb' : '#656e68';
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet"><style>
  *{box-sizing:border-box}body{margin:0;font-family:"DM Sans",sans-serif;color:${ink};background:${d[4]};min-height:100vh}.top{height:62px;padding:0 7%;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid ${ink}20;font-size:.76rem;letter-spacing:.04em}.brand{font-weight:700;font-size:1rem;letter-spacing:-.03em}.badge{padding:6px 10px;border:1px solid ${ink}30;border-radius:999px;font-size:.65rem}.page{max-width:820px;margin:auto;padding:56px 7% 72px}.kicker{font-size:.67rem;text-transform:uppercase;letter-spacing:.16em;color:${d[3]};font-weight:700}.hero{padding:25px 0 35px}h1{font-family:"Playfair Display",serif;font-size:clamp(2.6rem,7vw,4.5rem);line-height:.99;letter-spacing:-.055em;margin:10px 0 20px}p{font-size:.94rem;color:${muted};line-height:1.7;max-width:520px}.cta{display:inline-block;margin-top:9px;padding:13px 20px;background:${d[3]};color:${dark?'#151915':'#fff'};border-radius:${d[7]==='docs'?'8px':'999px'};font-weight:700;font-size:.76rem}.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:11px;margin-top:36px}.card{min-height:110px;padding:16px;border:1px solid ${ink}22;border-radius:${d[7]==='docs'?'8px':'14px'};background:${ink}08;display:flex;flex-direction:column;justify-content:space-between}.card span{font-size:.58rem;color:${d[3]};font-weight:700;letter-spacing:.11em}.card strong{font-size:.77rem}.prompt{margin-top:25px;padding-top:13px;border-top:1px solid ${ink}22;font-size:.67rem;color:${muted}}@media(max-width:560px){.page{padding-top:38px}.cards{grid-template-columns:1fr}.card{min-height:76px;flex-direction:row;align-items:center}.top{padding:0 6%}}</style></head><body><nav class="top"><span class="brand">${safe(d[0])}</span><span class="badge">${safe(d[7].toUpperCase())} PREVIEW</span></nav><main class="page"><div class="kicker">${safe(d[1])}</div><section class="hero"><h1>${d[2]}</h1><p>${safe(prompt).slice(0,180)}</p><a class="cta" href="#">${safe(d[5])} &nbsp; ↗</a></section><section class="cards" aria-label="Website sections">${d[6].map((item,i)=>`<article class="card"><span>0${i+1} / ${safe(type.toUpperCase())}</span><strong>${safe(item)} &nbsp; ↗</strong></article>`).join('')}</section><div class="prompt">A live format preview · Choose another format above to explore a different layout.</div></main></body></html>`;
}

function setupDemo() {
  const frame = $('#demoFrame');
  const promptEl = $('#demoPrompt');
  const typeEl = $('#demoType');
  const btn = $('#demoGenerate');
  const note = $('#demoNote');

  // initial local preview
  frame.srcdoc = localPreview(promptEl.value, typeEl.value);
  typeEl.addEventListener('change', () => {
    frame.srcdoc = localPreview(promptEl.value || 'A thoughtful website made for real people.', typeEl.value);
    if (!currentUser) note.textContent = `${typeEl.options[typeEl.selectedIndex].text} preview — change the format to see another design.`;
  });

  btn.addEventListener('click', async () => {
    const prompt = promptEl.value.trim();
    const type = typeEl.value;
    if (!prompt) { note.textContent = 'Please describe your website first.'; return; }
    if (!currentUser) {
      // Public visitors can explore the format previews without creating an account.
      frame.srcdoc = localPreview(prompt, type);
      note.textContent = `Previewing ${typeEl.options[typeEl.selectedIndex].text}. Sign in with Google to generate, save, and edit a complete website.`;
      note.style.color = '';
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

