import crypto from 'crypto';
import { db, uid, now, addMonths, periodKey } from './db.js';
import { getPlan } from './plans.js';

const SESSION_DAYS = 30;

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const session = {
    id: uid('sess'),
    userId,
    tokenHash: hashToken(token),
    createdAt: now(),
    expiresAt: addMonths(new Date(), 1).toISOString() // ~30 days
  };
  // tighten to 30 days
  const exp = new Date(); exp.setDate(exp.getDate() + SESSION_DAYS);
  session.expiresAt = exp.toISOString();
  db().tx(d => { d.sessions.push(session); });
  return { token, session };
}

export function getSessionUser(token) {
  if (!token) return null;
  const tokenHash = hashToken(token);
  const data = db().read();
  const session = data.sessions.find(s => s.tokenHash === tokenHash && new Date(s.expiresAt) > new Date());
  if (!session) return null;
  const user = data.users.find(u => u.id === session.userId);
  if (!user) return null;
  const sub = activeSubscriptionFor(data, user.id);
  return { user: publicUser(user, sub), session };
}

export function destroySession(token) {
  if (!token) return;
  const tokenHash = hashToken(token);
  db().tx(d => { d.sessions = d.sessions.filter(s => s.tokenHash !== tokenHash); });
}

export function publicUser(user, sub) {
  const plan = sub?.plan || user.plan || 'free';
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    picture: user.picture,
    plan,
    createdAt: user.createdAt
  };
}

export function upsertGoogleUser(profile) {
  // profile: { sub, email, name, picture, email_verified }
  return db().tx(d => {
    let user = d.users.find(u => u.googleSub === profile.sub);
    if (!user) {
      user = d.users.find(u => u.email && u.email.toLowerCase() === profile.email.toLowerCase());
    }
    if (!user) {
      user = {
        id: uid('usr'),
        googleSub: profile.sub,
        email: profile.email,
        name: profile.name || profile.email.split('@')[0],
        picture: profile.picture || '',
        plan: 'free',
        createdAt: now()
      };
      d.users.push(user);
      // create initial free subscription record
      d.subscriptions.push({
        id: uid('sub'),
        userId: user.id,
        plan: 'free',
        status: 'active',
        currentPeriodStart: now(),
        currentPeriodEnd: null,
        provider: 'system',
        providerRef: 'free_default',
        updatedAt: now()
      });
    } else {
      user.googleSub = profile.sub;
      user.email = profile.email;
      user.name = profile.name || user.name;
      user.picture = profile.picture || user.picture;
    }
    const sub = activeSubscriptionFor(d, user.id);
    return publicUser(user, sub);
  });
}

export function activeSubscriptionFor(data, userId) {
  // latest active/trialing; expire ended paid subs
  const subs = data.subscriptions
    .filter(s => s.userId === userId)
    .sort((a,b) => (b.updatedAt || b.currentPeriodStart || '').localeCompare(a.updatedAt || a.currentPeriodStart || ''));
  for (const s of subs) {
    if (s.status === 'active' || s.status === 'trialing') {
      if (s.currentPeriodEnd && new Date(s.currentPeriodEnd) < new Date() && s.plan !== 'free') {
        // expired - will be handled by reconcile
        continue;
      }
      return s;
    }
  }
  return subs.find(s => s.plan === 'free') || null;
}

export function reconcileSubscriptions(data) {
  const changed = [];
  for (const s of data.subscriptions) {
    if (s.plan !== 'free' && s.status === 'active' && s.currentPeriodEnd && new Date(s.currentPeriodEnd) < new Date()) {
      s.status = 'expired';
      s.updatedAt = now();
      changed.push(s.userId);
      // ensure user falls back to free
      const user = data.users.find(u => u.id === s.userId);
      if (user) user.plan = 'free';
      const hasFree = data.subscriptions.find(x => x.userId === s.userId && x.plan === 'free' && x.status === 'active');
      if (!hasFree) {
        data.subscriptions.push({
          id: uid('sub'), userId: s.userId, plan: 'free', status: 'active',
          currentPeriodStart: now(), currentPeriodEnd: null, provider: 'system', providerRef: 'downgrade_auto', updatedAt: now()
        });
      }
    }
  }
  return changed;
}

export function setUserPlan(userId, planId, meta = {}) {
  const plan = getPlan(planId);
  return db().tx(d => {
    reconcileSubscriptions(d);
    const user = d.users.find(u => u.id === userId);
    if (!user) throw new Error('User not found');
    // deactivate current paid active sub
    for (const s of d.subscriptions.filter(s => s.userId === userId && s.status === 'active')) {
      if (s.plan !== planId) { s.status = planId === 'free' ? 'canceled' : 'replaced'; s.updatedAt = now(); }
    }
    const start = new Date();
    const end = plan.interval === 'month' ? addMonths(start, 1) : null;
    const sub = {
      id: uid('sub'),
      userId,
      plan: plan.id,
      status: 'active',
      currentPeriodStart: start.toISOString(),
      currentPeriodEnd: end ? end.toISOString() : null,
      provider: meta.provider || 'manual',
      providerRef: meta.providerRef || '',
      updatedAt: now()
    };
    d.subscriptions.push(sub);
    user.plan = plan.id;
    return sub;
  });
}
