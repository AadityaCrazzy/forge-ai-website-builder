import { getPlan } from './plans.js';
import { db, uid, now } from './db.js';
import crypto from 'crypto';
import { setUserPlan, activeSubscriptionFor } from './auth.js';

/**
 * Billing adapter.
 * - If all Razorpay live settings are set: creates a verified recurring INR subscription.
 * - Else: mock checkout that activates plan on confirm (for local/dev).
 * Swap/extend for Stripe as needed.
 */

function razorpayConfig() {
  return {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
    planIds: { plus: process.env.RAZORPAY_PLAN_PLUS_ID || '', pro: process.env.RAZORPAY_PLAN_PRO_ID || '' }
  };
}

function constantTimeEqual(a, b) {
  const left = Buffer.from(String(a || ''), 'utf8');
  const right = Buffer.from(String(b || ''), 'utf8');
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

async function razorpayRequest(endpoint, { method = 'GET', body } = {}) {
  const config = razorpayConfig();
  const auth = Buffer.from(`${config.keyId}:${config.keySecret}`).toString('base64');
  const response = await fetch(`https://api.razorpay.com/v1${endpoint}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error?.description || 'Razorpay request failed');
  return data;
}

export function billingProvider() {
  const config = razorpayConfig();
  const credentials = [config.keyId, config.keySecret, config.webhookSecret, config.planIds.plus, config.planIds.pro];
  if (credentials.every(Boolean)) return 'razorpay';
  if (credentials.some(Boolean) || process.env.NODE_ENV === 'production') return 'unconfigured';
  return 'mock';
}

export async function createCheckout({ userId, planId, origin, customer }) {
  const plan = getPlan(planId);
  if (plan.id === 'free') throw new Error('Free plan does not require checkout');

  const tx = {
    id: uid('txn'),
    userId,
    plan: plan.id,
    amountInr: plan.priceInr,
    currency: 'INR',
    status: 'pending', // pending -> succeeded | failed | refunded
    provider: billingProvider(),
    providerRef: '',
    createdAt: now(),
    updatedAt: now(),
    note: ''
  };

  if (tx.provider === 'razorpay') {
    const config = razorpayConfig();
    const planIdOnGateway = config.planIds[plan.id];
    if (!planIdOnGateway) throw new Error(`Set RAZORPAY_PLAN_${plan.id.toUpperCase()}_ID to the matching monthly Razorpay plan ID.`);
    const gatewayPlan = await razorpayRequest(`/plans/${encodeURIComponent(planIdOnGateway)}`);
    if (gatewayPlan.period !== 'monthly' || gatewayPlan.interval !== 1 || gatewayPlan.item?.currency !== 'INR' || gatewayPlan.item?.amount !== Math.round(plan.priceInr * 100)) {
      throw new Error(`The Razorpay ${plan.name} plan must be exactly ₹${plan.priceInr} per month in INR.`);
    }
    const data = await razorpayRequest('/subscriptions', {
      method: 'POST',
      body: {
        plan_id: planIdOnGateway,
        total_count: 1200,
        quantity: 1,
        customer_notify: 1,
        notes: { userId, planId: plan.id, forge_txn: tx.id }
      }
    });
    tx.providerRef = data.id;
    tx.note = 'Razorpay monthly subscription created';
    db().tx(d => { d.transactions.push(tx); });
    return {
      transaction: tx,
      provider: 'razorpay',
      checkout: {
        keyId: config.keyId,
        subscriptionId: data.id,
        name: 'Forge',
        description: `${plan.name} plan — ₹${plan.priceInr}/month`,
        prefill: { email: customer?.email || '', name: customer?.name || '' },
        notes: { forge_txn: tx.id, planId: plan.id }
      }
    };
  }

  if (tx.provider === 'unconfigured') throw new Error('Razorpay billing setup is incomplete. Paid checkout is disabled until all live settings are configured.');

  // Mock checkout
  tx.provider = 'mock';
  tx.providerRef = `mock_${Date.now()}`;
  tx.note = 'Mock checkout. Replace with Razorpay/Stripe in production.';
  db().tx(d => { d.transactions.push(tx); });
  const checkoutUrl = `${origin}/api/billing/mock-checkout?txn=${encodeURIComponent(tx.id)}`;
  return { transaction: tx, provider: 'mock', checkoutUrl };
}

export function confirmMockPaymentSync(txnId, outcome = 'succeeded') {
  let result;
  db().tx(d => {
    const tx = d.transactions.find(t => t.id === txnId);
    if (!tx) throw new Error('Transaction not found');
    if (tx.status === 'succeeded') { result = { tx, already: true }; return; }
    tx.status = outcome;
    tx.updatedAt = now();
    result = { tx, already: false };
  });
  if (result && result.tx.status === 'succeeded' && !result.already) {
    const tx = result.tx;
    const sub = setUserPlan(tx.userId, tx.plan, { provider: tx.provider, providerRef: tx.providerRef });
    result.subscription = sub;
  } else if (result && result.tx.status === 'succeeded' && result.already) {
    const data = db().read();
    result.subscription = activeSubscriptionFor(data, result.tx.userId);
  }
  return result;
}

export function verifyRazorpaySignature({ subscriptionId, paymentId, signature }) {
  const config = razorpayConfig();
  if (!config.keySecret || !subscriptionId || !paymentId || !signature) return false;
  const expected = crypto.createHmac('sha256', config.keySecret).update(`${paymentId}|${subscriptionId}`).digest('hex');
  return constantTimeEqual(expected, signature);
}

export function verifyRazorpayWebhook(rawBody, signature) {
  const config = razorpayConfig();
  if (!config.webhookSecret) return false;
  const expected = crypto.createHmac('sha256', config.webhookSecret).update(rawBody).digest('hex');
  return constantTimeEqual(expected, signature);
}

function periodDate(value, fallback) {
  if (!value) return fallback;
  const date = new Date(Number(value) * 1000);
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString();
}

function activateSubscriptionForTransaction(txnId, userId, subscription) {
  return db().tx(d => {
    const tx = d.transactions.find(t => t.id === txnId && t.userId === userId && t.provider === 'razorpay');
    if (!tx || tx.providerRef !== subscription.id) throw new Error('Subscription does not match this checkout');
    const gatewayPlanId = razorpayConfig().planIds[tx.plan];
    if (!gatewayPlanId || subscription.plan_id !== gatewayPlanId) throw new Error('Razorpay plan does not match the selected plan');
    if (!['active', 'authenticated'].includes(subscription.status)) {
      tx.note = `Subscription awaiting activation (${subscription.status || 'unknown'})`;
      tx.updatedAt = now();
      return { tx, pending: true };
    }
    const user = d.users.find(u => u.id === tx.userId);
    if (!user) throw new Error('User not found');
    const start = periodDate(subscription.current_start, now());
    const fallbackEnd = new Date(start);
    fallbackEnd.setMonth(fallbackEnd.getMonth() + 1);
    const end = periodDate(subscription.current_end, fallbackEnd.toISOString());
    let local = d.subscriptions.find(s => s.provider === 'razorpay' && s.providerRef === subscription.id);
    for (const s of d.subscriptions.filter(s => s.userId === user.id && s.status === 'active' && s.providerRef !== subscription.id)) {
      s.status = 'replaced'; s.updatedAt = now();
    }
    if (local) {
      local.plan = tx.plan; local.status = 'active'; local.currentPeriodStart = start; local.currentPeriodEnd = end; local.updatedAt = now();
    } else {
      local = { id: uid('sub'), userId: user.id, plan: tx.plan, status: 'active', currentPeriodStart: start, currentPeriodEnd: end, provider: 'razorpay', providerRef: subscription.id, updatedAt: now() };
      d.subscriptions.push(local);
    }
    tx.status = 'succeeded';
    tx.note = 'Razorpay subscription activated';
    tx.updatedAt = now();
    user.plan = tx.plan;
    return { tx, subscription: local, pending: false };
  });
}

export async function confirmRazorpaySubscription({ txnId, userId, subscriptionId, paymentId, signature }) {
  if (!verifyRazorpaySignature({ subscriptionId, paymentId, signature })) {
    throw new Error('Invalid Razorpay signature');
  }
  const data = db().read();
  const tx = data.transactions.find(t => t.id === txnId && t.userId === userId && t.provider === 'razorpay');
  if (!tx || tx.providerRef !== subscriptionId) throw new Error('Subscription does not match this checkout');
  const subscription = await razorpayRequest(`/subscriptions/${encodeURIComponent(subscriptionId)}`);
  if (subscription.id !== subscriptionId) throw new Error('Razorpay returned an unexpected subscription');
  const result = activateSubscriptionForTransaction(txnId, userId, subscription);
  db().tx(d => {
    const stored = d.transactions.find(t => t.id === txnId && t.userId === userId);
    if (stored) { stored.paymentId = paymentId; stored.updatedAt = now(); }
  });
  return result;
}

export function processRazorpayWebhook({ rawBody, signature, eventId }) {
  if (!verifyRazorpayWebhook(rawBody, signature)) throw new Error('Invalid Razorpay webhook signature');
  const event = JSON.parse(rawBody.toString('utf8'));
  const subscription = event.payload?.subscription?.entity;
  const payment = event.payload?.payment?.entity;
  return db().tx(d => {
    d.webhookEvents ||= [];
    if (eventId && d.webhookEvents.some(e => e.id === eventId)) return { duplicate: true };
    if (eventId) {
      d.webhookEvents.push({ id: eventId, event: event.event, receivedAt: now() });
      if (d.webhookEvents.length > 1000) d.webhookEvents.splice(0, d.webhookEvents.length - 1000);
    }
    if (!subscription?.id) return { accepted: true, ignored: true };
    const local = d.subscriptions.find(s => s.provider === 'razorpay' && s.providerRef === subscription.id);
    const tx = d.transactions.find(t => t.provider === 'razorpay' && t.providerRef === subscription.id);
    if (!local && !tx) return { accepted: true, ignored: true };
    const userId = local?.userId || tx.userId;
    const user = d.users.find(u => u.id === userId);
    const start = periodDate(subscription.current_start, local?.currentPeriodStart || now());
    const fallbackEnd = new Date(start); fallbackEnd.setMonth(fallbackEnd.getMonth() + 1);
    const end = periodDate(subscription.current_end, local?.currentPeriodEnd || fallbackEnd.toISOString());
    if (['subscription.authenticated', 'subscription.activated', 'subscription.charged', 'subscription.updated'].includes(event.event)) {
      if (tx && razorpayConfig().planIds[tx.plan] && subscription.plan_id === razorpayConfig().planIds[tx.plan]) {
        let active = local;
        if (!active) {
          active = { id: uid('sub'), userId, plan: tx.plan, status: 'active', currentPeriodStart: start, currentPeriodEnd: end, provider: 'razorpay', providerRef: subscription.id, updatedAt: now() };
          d.subscriptions.push(active);
        } else {
          active.status = 'active'; active.currentPeriodStart = start; active.currentPeriodEnd = end; active.updatedAt = now();
        }
        if (user) user.plan = tx.plan;
        tx.status = 'succeeded'; tx.note = 'Razorpay subscription event confirmed'; tx.updatedAt = now();
      }
      if (event.event === 'subscription.charged' && payment?.id && !d.transactions.some(t => t.provider === 'razorpay' && t.paymentId === payment.id)) {
        d.transactions.push({ id: uid('txn'), userId, plan: local?.plan || tx?.plan, amountInr: Number(payment.amount || 0) / 100, currency: payment.currency || 'INR', status: payment.status === 'captured' ? 'succeeded' : payment.status || 'pending', provider: 'razorpay', providerRef: subscription.id, paymentId: payment.id, createdAt: now(), updatedAt: now(), note: 'Razorpay recurring charge' });
      }
    } else if (['subscription.halted', 'subscription.cancelled', 'subscription.completed'].includes(event.event)) {
      if (local) { local.status = event.event.split('.')[1]; local.updatedAt = now(); }
      if (user) user.plan = 'free';
      if (user && !d.subscriptions.some(s => s.userId === userId && s.plan === 'free' && s.status === 'active')) {
        d.subscriptions.push({ id: uid('sub'), userId, plan: 'free', status: 'active', currentPeriodStart: now(), currentPeriodEnd: null, provider: 'system', providerRef: `razorpay_${event.event}`, updatedAt: now() });
      }
    }
    return { accepted: true, event: event.event };
  });
}

export async function cancelUserSubscription(userId) {
  const current = db().read().subscriptions
    .filter(s => s.userId === userId && s.status === 'active' && s.plan !== 'free')
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0];
  if (!current) return setUserPlan(userId, 'free', { provider: 'user', providerRef: 'cancel' });
  if (current.provider === 'razorpay' && current.providerRef) {
    await razorpayRequest(`/subscriptions/${encodeURIComponent(current.providerRef)}/cancel`, {
      method: 'POST', body: { cancel_at_cycle_end: 1 }
    });
    return db().tx(d => {
      const sub = d.subscriptions.find(s => s.id === current.id);
      if (!sub) throw new Error('Subscription not found');
      sub.cancelAtPeriodEnd = true;
      sub.updatedAt = now();
      return sub;
    });
  }
  return setUserPlan(userId, 'free', { provider: 'user', providerRef: 'cancel' });
}

export function listTransactions(userId) {
  const data = db().read();
  return data.transactions.filter(t => t.userId === userId).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
}

export function getSubscription(userId) {
  const data = db().read();
  const sub = activeSubscriptionFor(data, userId);
  return sub;
}
