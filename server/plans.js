export const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    priceInr: 0,
    interval: 'month',
    // Free: 2 websites allowed per month.
    quota: { type: 'monthly', limit: 2 },
    features: [
      '2 websites per month',
      'Core prompt-to-website generation',
      'Live preview and basic editing',
      'Export clean HTML, CSS, JS',
      'Google sign-in'
    ],
    cta: 'Start free',
    highlight: false
  },
  plus: {
    id: 'plus',
    name: 'Plus',
    priceInr: 49,
    interval: 'month',
    quota: { type: 'monthly', limit: 5 },
    features: [
      'Up to 5 professional websites per month',
      'Responsive layouts & smooth animations',
      'Custom styling controls',
      'Iterative refinement prompts',
      'Priority generation queue'
    ],
    cta: 'Go Plus',
    highlight: true
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceInr: 249,
    interval: 'month',
    quota: { type: 'monthly', limit: 20 },
    features: [
      '20+ professional / ultra-professional websites per month',
      'Advanced visual polish & interactive components',
      'High-craft multi-section layouts',
      'Priority generation quality',
      'Full export & versioned edits'
    ],
    cta: 'Go Pro',
    highlight: false
  }
};

export function getPlan(planId) {
  return PLANS[planId] || PLANS.free;
}

export function planList() {
  return [PLANS.free, PLANS.plus, PLANS.pro];
}
