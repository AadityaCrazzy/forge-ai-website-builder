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

function showPreview(project) {
  currentProject = project;
  $('#previewTitle').textContent = project ? project.name : 'No site selected';
  const frame = $('#previewFrame');
  const empty = $('#emptyPreview');
  if (!project) {
    frame.style.display = 'none'; empty.style.display = 'flex'; frame.srcdoc = '';
    renderProjects();
    return;
  }
  const doc = project.html
    .replace('</head>', `<style>${project.css}</style>`)
    .replace('</body>', `<script>${project.js}<\/script>`);
  frame.srcdoc = doc;
  frame.style.display = 'block';
  empty.style.display = 'none';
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

  await loadConfig();
  await loadMe();
  await Promise.all([loadProjects(), loadBilling()]);
}

init().catch(e => {
  console.error(e);
  alert('Dashboard failed to load: ' + e.message);
});

