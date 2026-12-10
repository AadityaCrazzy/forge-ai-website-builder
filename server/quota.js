import { db, periodKey, now, uid } from './db.js';
import { getPlan } from './plans.js';
import { activeSubscriptionFor, reconcileSubscriptions } from './auth.js';

export function getUsageSummary(userId) {
  const data = db().read();
  reconcileSubscriptions(data);
  const user = data.users.find(u => u.id === userId);
  if (!user) throw new Error('User not found');
  const sub = activeSubscriptionFor(data, userId);
  const plan = getPlan(sub?.plan || user.plan || 'free');
  const projects = data.projects.filter(p => p.userId === userId);
  const key = periodKey();

  let used = 0;
  let remaining = 0;
  let limit = plan.quota.limit;
  let resetAt = null;

  if (plan.quota.type === 'lifetime') {
    used = projects.length; // total sites ever created on account (counts toward free minimum/allowance)
    remaining = Math.max(0, limit - used);
  } else {
    const rec = data.usage.find(u => u.userId === userId && u.periodKey === key && u.plan === plan.id);
    used = rec ? rec.countedProjectIds.length : 0;
    remaining = Math.max(0, limit - used);
    // reset at end of current period (subscription end) or next month boundary
    resetAt = sub?.currentPeriodEnd || nextMonthBoundaryIso();
  }

  return {
    plan: plan.id,
    planName: plan.name,
    quotaType: plan.quota.type,
    limit,
    used,
    remaining,
    periodKey: plan.quota.type === 'monthly' ? key : 'lifetime',
    resetAt,
    totalProjects: projects.length
  };
}

function nextMonthBoundaryIso() {
  const d = new Date();
  const n = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 0, 0, 0));
  return n.toISOString();
}

export function assertCanGenerate(userId) {
  const summary = getUsageSummary(userId);
  if (summary.remaining <= 0) {
    const msg = summary.quotaType === 'lifetime'
      ? `Free plan limit reached (${summary.used}/${summary.limit} websites). Upgrade to Plus or Pro to create more.`
      : `Monthly limit reached (${summary.used}/${summary.limit} websites for ${summary.planName}). Your quota resets ${summary.resetAt ? 'on ' + summary.resetAt.slice(0,10) : 'next month'} or you can upgrade.`;
    const err = new Error(msg);
    err.code = 'QUOTA_EXCEEDED';
    err.summary = summary;
    throw err;
  }
  return summary;
}

export function recordGeneration(userId, projectId) {
  return db().tx(d => {
    reconcileSubscriptions(d);
    const user = d.users.find(u => u.id === userId);
    if (!user) throw new Error('User not found');
    const sub = activeSubscriptionFor(d, userId);
    const plan = getPlan(sub?.plan || user.plan || 'free');
    if (plan.quota.type === 'lifetime') {
      // lifetime is measured by actual project count; nothing extra to record
      return { counted: true, periodKey: 'lifetime' };
    }
    const key = periodKey();
    let rec = d.usage.find(u => u.userId === userId && u.periodKey === key && u.plan === plan.id);
    if (!rec) {
      rec = { id: uid('usage'), userId, plan: plan.id, periodKey: key, countedProjectIds: [] };
      d.usage.push(rec);
    }
    if (!rec.countedProjectIds.includes(projectId)) rec.countedProjectIds.push(projectId);
    return { counted: true, periodKey: key };
  });
}
