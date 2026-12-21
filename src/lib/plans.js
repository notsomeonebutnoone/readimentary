// Single source of truth for what the landing page and upgrade prompts show.
// The server enforces the book limit; keep FREE_BOOK_LIMIT in sync with server/database.mjs.
export const FREE_BOOK_LIMIT = 1;

// Account limits. Shown on the pricing page, in the sign-up window and in the terms, and
// enforced by the app. Keep PRO_BOOK_LIMIT in sync with server/database.mjs.
// Why these numbers: an average text PDF is about 5 MB, so 1,000 books is about 5 GB, which is
// the storage cap; 1,000 books is also more than ten years of reading at 100 books a year.
export const TRIAL_DAYS = Number(import.meta.env.VITE_PRO_TRIAL_DAYS || 7);

export const LIMITS = {
  maxFileMb: 100,
  proBookLimit: 1000,
  proStorageGb: 5,
  maxDevices: 5
};
export const LIMITS_SUMMARY = `Free: ${FREE_BOOK_LIMIT} book at a time. Pro: up to ${LIMITS.proBookLimit.toLocaleString('en-US')} books and ${LIMITS.proStorageGb} GB of storage. Each PDF can be up to ${LIMITS.maxFileMb} MB, and an account can be signed in on up to ${LIMITS.maxDevices} devices.`;

export const PLANS = {
  free: {
    name: 'Free',
    price: '$0',
    cadence: 'forever',
    description: 'Try the reader on a real book.',
    features: ['RSVP reader with ORP focus', 'Up to 900 WPM', 'Chapter detection and progress', 'One book at a time, up to 100 MB']
  },
  yearly: {
    name: 'Pro Yearly',
    price: import.meta.env.VITE_PRO_YEARLY_PRICE_LABEL || '$49',
    cadence: 'a year',
    badge: `${TRIAL_DAYS}-day free trial`,
    description: 'Everything in Pro, renewed each year.',
    features: ['Everything in Free', 'Up to 1,000 books and 5 GB of storage', 'Use it on up to 5 devices', 'Every new Pro feature as it ships']
  },
  lifetime: {
    name: 'Pro Lifetime',
    price: import.meta.env.VITE_PRO_LIFETIME_PRICE_LABEL || '$99',
    cadence: 'one-time',
    description: 'Pay once. Keep Pro for good.',
    features: ['Everything in Pro Yearly', 'No renewals, ever', 'Every future Pro feature included']
  }
};
// Older imports read PLANS.pro; it points at the lifetime plan.
PLANS.pro = PLANS.lifetime;

export const isPro = (user) => Boolean(user?.isPaid);
export const isServerAccount = (user) => Boolean(user && !user.isLocal);
