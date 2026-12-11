// Single source of truth for what the landing page and upgrade prompts show.
// The server enforces the book limit; keep FREE_BOOK_LIMIT in sync with server/database.mjs.
export const FREE_BOOK_LIMIT = 1;

export const PLANS = {
  free: {
    name: 'Free',
    price: '$0',
    cadence: 'forever',
    description: 'Try the reader on a real book.',
    features: ['RSVP reader with ORP focus', 'Up to 900 WPM', 'Chapter detection and progress', 'One book at a time']
  },
  pro: {
    name: 'Pro Lifetime',
    price: import.meta.env.VITE_PRO_PRICE_LABEL || '$19',
    cadence: 'one-time',
    badge: import.meta.env.VITE_PRO_BADGE || 'Launch price',
    description: 'Pay once. Read everything.',
    features: ['Everything in Free', 'Unlimited books in your library', 'Every future Pro feature included', 'Supports an independent builder']
  }
};

export const isPro = (user) => Boolean(user?.isPaid);
export const isServerAccount = (user) => Boolean(user && !user.isLocal);
