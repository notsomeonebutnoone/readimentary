import crypto from 'node:crypto';

// One-time "Pro Lifetime" purchase. Two providers work for a seller based in India:
// - Dodo Payments (default): merchant of record, so it charges buyers worldwide in their own
//   currency and handles sales tax and GST itself, then pays out to an Indian bank account.
// - Razorpay: Indian gateway with UPI, cards and netbanking. Best for Indian buyers; the seller
//   handles GST, and taking foreign cards needs Razorpay's international payments switched on.
// Set BILLING_PROVIDER to pick one when keys for both exist. Stripe stays as a fallback.
export const billingProvider = () => {
  const explicit = (process.env.BILLING_PROVIDER || '').toLowerCase();
  if (explicit) return explicit;
  if (process.env.DODO_PAYMENTS_API_KEY) return 'dodo';
  if (process.env.RAZORPAY_KEY_ID) return 'razorpay';
  if (process.env.STRIPE_SECRET_KEY) return 'stripe';
  return 'none';
};

// Dodo products: a one-time $99 lifetime product and a $49 yearly subscription product.
// DODO_PRODUCT_ID is the older name for the lifetime product and still works.
const lifetimeProductId = () => process.env.DODO_PRODUCT_ID_LIFETIME || process.env.DODO_PRODUCT_ID || '';
const yearlyProductId = () => process.env.DODO_PRODUCT_ID_YEARLY || '';
const trialDays = () => { const days = Number(process.env.DODO_TRIAL_DAYS ?? 7); return Number.isInteger(days) && days >= 0 ? days : 7; };

// Which plans can be bought right now. Yearly needs Dodo; Razorpay and Stripe sell lifetime only.
export const availablePlans = () => {
  if (!billingEnabled()) return [];
  if (billingProvider() === 'dodo') return [yearlyProductId() && 'yearly', lifetimeProductId() && 'lifetime'].filter(Boolean);
  return ['lifetime'];
};

export const billingEnabled = () => {
  const provider = billingProvider();
  if (provider === 'dodo') return Boolean(process.env.DODO_PAYMENTS_API_KEY && (lifetimeProductId() || yearlyProductId()));
  if (provider === 'razorpay') return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && razorpayAmount());
  if (provider === 'stripe') return Boolean(process.env.STRIPE_SECRET_KEY);
  return false;
};

export const billingMode = () => {
  const provider = billingProvider();
  if (provider === 'dodo') return dodoMode();
  if (provider === 'razorpay') return String(process.env.RAZORPAY_KEY_ID || '').startsWith('rzp_live_') ? 'live' : 'test';
  return null;
};

// ---- Razorpay (Payment Links: a hosted page, so the app ships no payment script) ----
// RAZORPAY_AMOUNT is the price in the smallest unit of RAZORPAY_CURRENCY (paise for INR, cents for USD).
const razorpayAmount = () => { const value = Number(process.env.RAZORPAY_AMOUNT); return Number.isInteger(value) && value > 0 ? value : 0; };
const razorpayCurrency = () => (process.env.RAZORPAY_CURRENCY || 'INR').toUpperCase();
const razorpayBase = () => (process.env.RAZORPAY_API_BASE || 'https://api.razorpay.com').replace(/\/$/, '');
const razorpayHeaders = () => ({
  Authorization: `Basic ${Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64')}`,
  'Content-Type': 'application/json'
});

async function razorpayCheckout(user, appUrl) {
  const base = String(appUrl).replace(/\/$/, '');
  const response = await fetch(`${razorpayBase()}/v1/payment_links`, {
    method: 'POST',
    headers: razorpayHeaders(),
    body: JSON.stringify({
      amount: razorpayAmount(),
      currency: razorpayCurrency(),
      accept_partial: false,
      description: 'Readimentary Pro Lifetime',
      customer: { email: user.email },
      notify: { sms: false, email: false },
      reminder_enable: false,
      notes: { user_id: user.id, app: 'readimentary', plan: 'pro_lifetime' },
      // Razorpay adds razorpay_payment_link_id and the rest to this address on the way back.
      callback_url: `${base}/`,
      callback_method: 'get'
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.short_url) throw new Error(data.error?.description || 'Razorpay checkout could not be created.');
  return data.short_url;
}

// A Razorpay payment link unlocks Pro only when it is paid in full, at the configured price,
// and was created by this app for Pro.
export function isProRazorpayLink(link) {
  if (!link || link.status !== 'paid') return false;
  if (link.notes?.app !== 'readimentary' || link.notes?.plan !== 'pro_lifetime') return false;
  const paid = Number(link.amount_paid ?? link.amount);
  return paid >= razorpayAmount() && String(link.currency || '').toUpperCase() === razorpayCurrency();
}

// Looks the link up with the secret key, so the browser's word for it is never trusted.
export async function fetchRazorpayLink(linkId) {
  if (!/^plink_[A-Za-z0-9]{6,40}$/.test(String(linkId || ''))) return null;
  const response = await fetch(`${razorpayBase()}/v1/payment_links/${encodeURIComponent(linkId)}`, { headers: razorpayHeaders() });
  if (response.status === 400 || response.status === 404) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error('Razorpay lookup failed.');
  return data;
}

// Razorpay signs the raw webhook body with HMAC-SHA256 (hex) using the webhook secret.
export function verifyRazorpayWebhook(rawBody, signature, secret) {
  if (!signature || !secret) return false;
  const expected = Buffer.from(crypto.createHmac('sha256', secret).update(rawBody).digest('hex'));
  const actual = Buffer.from(String(signature));
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

// Test mode unless DODO_PAYMENTS_ENVIRONMENT=live_mode. DODO_API_BASE overrides both (used by local tests).
export const dodoMode = () => (String(process.env.DODO_PAYMENTS_ENVIRONMENT || '').toLowerCase().startsWith('live') ? 'live' : 'test');
const dodoBase = () => (process.env.DODO_API_BASE || `https://${dodoMode()}.dodopayments.com`).replace(/\/$/, '');
const dodoHeaders = () => ({ Authorization: `Bearer ${process.env.DODO_PAYMENTS_API_KEY}`, 'Content-Type': 'application/json' });

async function dodoCheckout(user, appUrl, plan) {
  const base = String(appUrl).replace(/\/$/, '');
  const yearly = plan === 'yearly';
  const body = {
    product_cart: [{ product_id: yearly ? yearlyProductId() : lifetimeProductId(), quantity: 1 }],
    customer: { email: user.email },
    return_url: `${base}/?checkout=success`,
    cancel_url: `${base}/?checkout=cancelled`,
    metadata: { user_id: user.id, app: 'readimentary', plan: yearly ? 'pro_yearly' : 'pro_lifetime' }
  };
  if (yearly && trialDays() > 0) body.subscription_data = { trial_period_days: trialDays() };
  const response = await fetch(`${dodoBase()}/checkouts`, {
    method: 'POST',
    headers: dodoHeaders(),
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.checkout_url) throw new Error(data.message || 'Dodo Payments checkout could not be created.');
  return data.checkout_url;
}

async function stripeCheckout(user, appUrl) {
  const lineItem = process.env.STRIPE_PRICE_ID
    ? { 'line_items[0][price]': process.env.STRIPE_PRICE_ID }
    : {
        'line_items[0][price_data][currency]': 'usd',
        'line_items[0][price_data][unit_amount]': String(Number(process.env.PRO_PRICE_CENTS || 1900)),
        'line_items[0][price_data][product_data][name]': 'Readimentary Pro Lifetime'
      };
  const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      mode: 'payment', ...lineItem, 'line_items[0][quantity]': '1',
      success_url: `${appUrl}?checkout=success`, cancel_url: `${appUrl}?checkout=cancelled`,
      client_reference_id: user.id, customer_email: user.email, 'metadata[user_id]': user.id
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Stripe request failed.');
  return data.url;
}

// A Dodo payment unlocks Pro only when it succeeded and bought the Pro product. Other products
// sold from the same Dodo account must never unlock Pro.
export function isProPayment(payment) {
  if (!payment || payment.status !== 'succeeded') return false;
  // Payments for the yearly subscription are handled by the subscription events instead.
  if (payment.subscription_id) return false;
  const productId = lifetimeProductId();
  const cart = Array.isArray(payment.product_cart) ? payment.product_cart : null;
  if (cart && productId) return cart.some((item) => item?.product_id === productId);
  return payment.metadata?.app === 'readimentary';
}

// A Dodo subscription gives yearly Pro while it is active (trial included) and it is for the
// yearly product made by this app.
export function isProSubscription(subscription) {
  if (!subscription || !['active', 'trialing'].includes(String(subscription.status || '').toLowerCase())) return false;
  const productId = yearlyProductId();
  if (productId && subscription.product_id) return subscription.product_id === productId;
  return subscription.metadata?.app === 'readimentary' && subscription.metadata?.plan === 'pro_yearly';
}

// When a yearly plan's paid time ends, with a day of grace so a renewal a few hours late never
// switches Pro off.
export const subscriptionPaidUntil = (subscription) => {
  const next = Date.parse(subscription?.next_billing_date || '');
  return Number.isFinite(next) ? next + 24 * 60 * 60 * 1000 : Date.now() + 366 * 24 * 60 * 60 * 1000;
};

export async function fetchDodoSubscription(subscriptionId) {
  if (!/^[A-Za-z0-9_-]{4,80}$/.test(String(subscriptionId || ''))) return null;
  const response = await fetch(`${dodoBase()}/subscriptions/${encodeURIComponent(subscriptionId)}`, { headers: dodoHeaders() });
  if (response.status === 404) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error('Dodo Payments lookup failed.');
  return data;
}

// Fallback for when the webhook is late or not set up: look the payment up with the API key.
export async function fetchDodoPayment(paymentId) {
  if (!/^[A-Za-z0-9_-]{4,80}$/.test(String(paymentId || ''))) return null;
  const response = await fetch(`${dodoBase()}/payments/${encodeURIComponent(paymentId)}`, { headers: dodoHeaders() });
  if (response.status === 404) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error('Dodo Payments lookup failed.');
  return data;
}

export async function createCheckout(user, appUrl, plan = 'lifetime') {
  const provider = billingProvider();
  if (!billingEnabled() || !availablePlans().includes(plan)) throw Object.assign(new Error('That plan is not available yet.'), { code: 'BILLING_NOT_CONFIGURED', status: 503 });
  if (provider === 'dodo') return dodoCheckout(user, appUrl, plan);
  if (provider === 'razorpay') return razorpayCheckout(user, appUrl);
  return stripeCheckout(user, appUrl);
}

// Standard Webhooks verification (used by Dodo Payments): sign `${id}.${timestamp}.${body}`
// with HMAC-SHA256 using the base64 secret after the `whsec_` prefix.
export function verifyStandardWebhook(rawBody, headers, secret, toleranceSeconds = 300) {
  const id = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'];
  const signatureHeader = headers['webhook-signature'];
  if (!id || !timestamp || !signatureHeader || !secret) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > toleranceSeconds) return false;
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = crypto.createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest();
  return signatureHeader.split(' ').some((entry) => {
    const [version, signature] = entry.split(',');
    if (version !== 'v1' || !signature) return false;
    const actual = Buffer.from(signature, 'base64');
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  });
}
