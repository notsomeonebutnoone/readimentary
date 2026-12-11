import crypto from 'node:crypto';

// One-time "Pro Lifetime" purchase. Dodo Payments is the default provider because it is a
// merchant of record that onboards Indian sellers; Stripe stays available as a fallback.
export const billingProvider = () => {
  const explicit = (process.env.BILLING_PROVIDER || '').toLowerCase();
  if (explicit) return explicit;
  if (process.env.DODO_PAYMENTS_API_KEY) return 'dodo';
  if (process.env.STRIPE_SECRET_KEY) return 'stripe';
  return 'none';
};

export const billingEnabled = () => {
  const provider = billingProvider();
  if (provider === 'dodo') return Boolean(process.env.DODO_PAYMENTS_API_KEY && process.env.DODO_PRODUCT_ID);
  if (provider === 'stripe') return Boolean(process.env.STRIPE_SECRET_KEY);
  return false;
};

const dodoBase = () => (process.env.DODO_API_BASE || 'https://test.dodopayments.com').replace(/\/$/, '');

async function dodoCheckout(user, appUrl) {
  const response = await fetch(`${dodoBase()}/checkouts`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.DODO_PAYMENTS_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      product_cart: [{ product_id: process.env.DODO_PRODUCT_ID, quantity: 1 }],
      customer: { email: user.email },
      return_url: `${appUrl}?checkout=success`,
      metadata: { user_id: user.id }
    })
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

export async function createCheckout(user, appUrl) {
  const provider = billingProvider();
  if (!billingEnabled()) throw Object.assign(new Error('Checkout is not configured yet.'), { code: 'BILLING_NOT_CONFIGURED', status: 503 });
  return provider === 'dodo' ? dodoCheckout(user, appUrl) : stripeCheckout(user, appUrl);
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
