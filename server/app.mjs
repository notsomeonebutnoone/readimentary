import crypto from 'node:crypto';
import { URL, URLSearchParams } from 'node:url';
import {
  ensureSchema, publicUser, getUserById, getUserByEmail, createEmailUser, findOrCreateOAuthUser,
  FREE_BOOK_LIMIT, PRO_BOOK_LIMIT, isProActive, endYearlyPlan, listBooks, reserveBook, updateBook, deleteBook, markUserPaid, recordWebhookEvent
} from './database.mjs';
import { dialect, query } from './db.mjs';
import { hashPassword, signJwt, verifyJwt, verifyPassword, verifyStripeSignature } from './security.mjs';
import { billingEnabled, billingProvider, billingMode, availablePlans, createCheckout, verifyStandardWebhook, isProPayment, fetchDodoPayment, isProSubscription, subscriptionPaidUntil, fetchDodoSubscription, isProRazorpayLink, fetchRazorpayLink, verifyRazorpayWebhook } from './billing.mjs';
import { authorizeUrl, exchangeGoogleCode, googleEnabled } from './oauth.mjs';
import { handleBattle } from './battle.mjs';

const secureCookie = process.env.NODE_ENV === 'production' ? '; Secure' : '';
const cookie = (token, maxAge = 2592000) => `readimentary_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secureCookie}`;

// The public origin the browser sees. Env wins; otherwise derive it from the request, which
// lets every Vercel preview serve its own app and API from one origin.
const requestOrigin = (req) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:8787';
  const proto = req.headers['x-forwarded-proto'] || (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto.split(',')[0]}://${host.split(',')[0]}`;
};

const send = (res, status, payload, headers = {}) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers }); res.end(JSON.stringify(payload)); };
const redirect = (res, location, headers = {}) => { res.writeHead(302, { Location: location, ...headers }); res.end(); };
const readBody = async (req) => { const parts = []; for await (const part of req) parts.push(part); return Buffer.concat(parts).toString(); };
const readJson = async (req) => { try { return JSON.parse((await readBody(req)) || '{}'); } catch { return {}; } };
const parseCookies = (req) => Object.fromEntries((req.headers.cookie || '').split(';').filter(Boolean).map((v) => { const i = v.indexOf('='); return [v.slice(0, i).trim(), v.slice(i + 1).trim()]; }));
const fail = (res, status, code, message) => send(res, status, { error: { code, message } });

async function currentUser(req) {
  const token = parseCookies(req).readimentary_session || req.headers.authorization?.replace(/^Bearer /, '');
  const claims = verifyJwt(token);
  if (!claims?.sub) return null;
  const user = await getUserById(claims.sub);
  // A session from before the account's last ownership check (see findOrCreateOAuthUser) is void.
  if (user?.session_epoch && (Number(claims.iat) || 0) < Math.floor(Number(user.session_epoch) / 1000)) return null;
  return user;
}
async function requireUser(req, res) { const user = await currentUser(req); if (!user) fail(res, 401, 'UNAUTHENTICATED', 'Sign in to continue.'); return user; }
const issueSession = (res, user) => send(res, 200, { user: publicUser(user) }, { 'Set-Cookie': cookie(signJwt({ sub: user.id })) });

export async function handle(req, res) {
  const origin = requestOrigin(req);
  const appUrl = process.env.APP_URL || origin;
  const apiUrl = process.env.API_URL || origin;
  const url = new URL(req.url, apiUrl);
  // Vercel rewrite /api/:path* -> /api/index?path=:path* (see vercel.json).
  if (url.pathname === '/api/index' || url.pathname === '/api') {
    const rewritten = url.searchParams.get('path');
    if (rewritten !== null) { url.pathname = `/api/${rewritten}`; url.searchParams.delete('path'); }
  }
  const { pathname } = url;
  const method = req.method;

  if (process.env.APP_URL && process.env.APP_URL !== origin) {
    res.setHeader('Access-Control-Allow-Origin', process.env.APP_URL);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
  }
  if (method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS' }); return res.end(); }

  try {
    if (method === 'GET' && pathname === '/api/health') return send(res, 200, { ok: true, database: dialect });
    // Daily cron (vercel.json): one tiny query, so a free Supabase project never sits idle long
    // enough to be paused.
    if (method === 'GET' && pathname === '/api/cron/keepalive') {
      if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) return fail(res, 401, 'UNAUTHORIZED', 'Not allowed.');
      await ensureSchema();
      await query('SELECT 1');
      return send(res, 200, { ok: true });
    }
    // A Vercel deploy without DATABASE_URL has nowhere to keep accounts: report that plainly so
    // the app falls back to its local preview instead of failing.
    if (process.env.VERCEL && dialect === 'sqlite') return fail(res, 503, 'ACCOUNTS_NOT_CONFIGURED', 'Accounts are not set up on this deployment yet.');
    if (method === 'GET' && pathname === '/api/auth/providers') return send(res, 200, { providers: { email: true, google: googleEnabled() } });
    await ensureSchema();
    if (await handleBattle({ req, res, method, pathname, url, send, fail, readJson, getUser: () => currentUser(req) })) return;

    if (method === 'GET' && pathname === '/api/auth/me') { const user = await currentUser(req); return user ? send(res, 200, { user: publicUser(user) }) : fail(res, 401, 'UNAUTHENTICATED', 'No active session.'); }
    if (method === 'POST' && (pathname === '/api/auth/register' || pathname === '/api/auth/login')) {
      const { email, password } = await readJson(req);
      if (!email || !/^\S+@\S+\.\S+$/.test(email) || !password || password.length < 8) return fail(res, 400, 'INVALID_CREDENTIALS', 'Use a valid email and a password of at least 8 characters.');
      let user = await getUserByEmail(email);
      if (pathname.endsWith('register')) {
        if (user) return fail(res, 409, 'EMAIL_EXISTS', 'An account already exists for this email.');
        user = await createEmailUser(email, hashPassword(password));
      } else if (!user || !verifyPassword(password, user.password_hash)) {
        return fail(res, 401, 'INVALID_CREDENTIALS', user && !user.password_hash ? 'This email signs in with Google.' : 'Email or password is incorrect.');
      }
      return issueSession(res, user);
    }
    if (method === 'POST' && pathname === '/api/auth/logout') return send(res, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) });

    if (method === 'GET' && (pathname === '/api/auth/oauth/google' || pathname === '/api/auth/google')) {
      if (!googleEnabled()) return fail(res, 503, 'PROVIDER_NOT_CONFIGURED', 'Google sign-in is not configured.');
      const state = signJwt({ purpose: 'oauth-state', provider: 'google', appUrl }, 600);
      return redirect(res, authorizeUrl({ redirectUri: `${apiUrl}/api/auth/callback/google`, state }));
    }
    if (method === 'GET' && pathname === '/api/auth/callback/google') {
      const provider = 'google';
      const params = url.searchParams;
      const saved = verifyJwt(params.get('state'));
      const returnTo = saved?.appUrl || appUrl;
      if (!saved || saved.purpose !== 'oauth-state' || saved.provider !== provider) return redirect(res, `${returnTo}/?auth=error`);
      if (params.get('error') || !params.get('code')) return redirect(res, `${returnTo}/?auth=cancelled`);
      try {
        const identity = await exchangeGoogleCode({ code: params.get('code'), redirectUri: `${apiUrl}/api/auth/callback/google` });
        const user = await findOrCreateOAuthUser({ email: identity.email, provider, providerId: identity.providerId });
        res.writeHead(302, { Location: `${returnTo}/?auth=success`, 'Set-Cookie': cookie(signJwt({ sub: user.id })) });
        return res.end();
      } catch (error) {
        console.error('Google sign-in failed:', error.message);
        return redirect(res, `${returnTo}/?auth=error`);
      }
    }

    if (method === 'GET' && pathname === '/api/books') { const user = await requireUser(req, res); if (!user) return; return send(res, 200, { books: await listBooks(user.id) }); }
    if (method === 'POST' && pathname === '/api/books') {
      const user = await requireUser(req, res); if (!user) return;
      const body = await readJson(req);
      const id = body.id || crypto.randomUUID();
      if (!(await reserveBook(user.id, { id, title: body.title, totalPages: body.totalPages }))) {
        if (isProActive(user)) return fail(res, 409, 'BOOK_LIMIT', `Pro holds up to ${PRO_BOOK_LIMIT.toLocaleString('en-US')} books. Remove a book to add another.`);
        return fail(res, 402, 'PAYMENT_REQUIRED', 'The free plan holds one book at a time. Upgrade to Pro for up to 1,000 books.');
      }
      return send(res, 201, { book: { id, title: body.title, status: 'processing' } });
    }
    if (method === 'PATCH' && pathname.startsWith('/api/books/')) { const user = await requireUser(req, res); if (!user) return; await updateBook(user.id, pathname.split('/').pop(), await readJson(req)); return send(res, 200, { ok: true }); }
    if (method === 'DELETE' && pathname.startsWith('/api/books/')) { const user = await requireUser(req, res); if (!user) return; await deleteBook(user.id, pathname.split('/').pop()); return send(res, 200, { ok: true }); }

    if (method === 'GET' && pathname === '/api/billing/config') return send(res, 200, { provider: billingProvider(), enabled: billingEnabled(), mode: billingMode(), plans: availablePlans(), freeBookLimit: FREE_BOOK_LIMIT });
    if (method === 'POST' && pathname === '/api/billing/verify') {
      const user = await requireUser(req, res); if (!user) return;
      const body = await readJson(req);
      // A lifetime member is done. A yearly member may be confirming a renewal or a move to lifetime.
      if (isProActive(user) && user.pro_plan !== 'yearly') return send(res, 200, { isPaid: true });
      if (!billingEnabled()) return send(res, 200, { isPaid: false });
      if (billingProvider() === 'razorpay') {
        const link = await fetchRazorpayLink(body.paymentLinkId).catch(() => null);
        if (!link || link.notes?.user_id !== user.id || !isProRazorpayLink(link)) return send(res, 200, { isPaid: false, status: link?.status || null });
        await markUserPaid({ userId: user.id, email: user.email, provider: 'razorpay', reference: link.id });
        return send(res, 200, { isPaid: true });
      }
      if (billingProvider() !== 'dodo') return send(res, 200, { isPaid: false });
      if (body.subscriptionId) {
        const subscription = await fetchDodoSubscription(body.subscriptionId).catch(() => null);
        const owner = subscription?.metadata?.user_id;
        const ownsIt = owner ? owner === user.id : subscription?.customer?.email?.toLowerCase() === String(user.email || '').toLowerCase();
        if (!subscription || !ownsIt || !isProSubscription(subscription)) return send(res, 200, { isPaid: false, status: subscription?.status || null });
        await markUserPaid({ userId: user.id, email: user.email, provider: 'dodo', reference: subscription.subscription_id || body.subscriptionId, plan: 'yearly', until: subscriptionPaidUntil(subscription), subscriptionId: subscription.subscription_id || body.subscriptionId });
        return send(res, 200, { isPaid: true });
      }
      const payment = await fetchDodoPayment(body.paymentId).catch(() => null);
      const owner = payment?.metadata?.user_id;
      const ownsIt = owner ? owner === user.id : payment?.customer?.email?.toLowerCase() === String(user.email || '').toLowerCase();
      if (!payment || !ownsIt || !isProPayment(payment)) return send(res, 200, { isPaid: false, status: payment?.status || null });
      await markUserPaid({ userId: user.id, email: user.email, provider: 'dodo', reference: payment.payment_id || body.paymentId });
      return send(res, 200, { isPaid: true });
    }
    if (method === 'POST' && pathname === '/api/billing/checkout') {
      const user = await requireUser(req, res); if (!user) return;
      const { plan = 'lifetime' } = await readJson(req);
      if (!['yearly', 'lifetime'].includes(plan)) return fail(res, 400, 'INVALID_PLAN', 'Pick the yearly or the lifetime plan.');
      // Lifetime is the top plan. A yearly member may still move up to lifetime.
      if (isProActive(user) && (user.pro_plan !== 'yearly' || plan === 'yearly')) return fail(res, 409, 'ALREADY_PAID', 'Pro is already active on this account.');
      try { return send(res, 200, { url: await createCheckout(user, appUrl, plan) }); }
      catch (error) { if (error.code) return fail(res, error.status || 400, error.code, error.message); throw error; }
    }
    if (method === 'POST' && pathname === '/api/webhooks/dodo') {
      const raw = await readBody(req);
      if (!verifyStandardWebhook(raw, req.headers, process.env.DODO_PAYMENTS_WEBHOOK_KEY)) return fail(res, 400, 'INVALID_SIGNATURE', 'Invalid webhook signature.');
      const event = JSON.parse(raw);
      if (!(await recordWebhookEvent(req.headers['webhook-id'], 'dodo', event.type))) return send(res, 200, { received: true, duplicate: true });
      const data = event.data || {};
      if (event.type === 'payment.succeeded' && isProPayment({ status: 'succeeded', ...data })) {
        const paid = await markUserPaid({ userId: data.metadata?.user_id, email: data.customer?.email, provider: 'dodo', reference: data.payment_id });
        if (!paid) console.warn('Dodo payment.succeeded did not match a user', data.payment_id);
      }
      // Yearly plan: active (trial included) and renewed extend Pro to the next billing date.
      // Cancelled keeps Pro until the paid time ends; expired and failed end it now.
      if (['subscription.active', 'subscription.renewed', 'subscription.updated'].includes(event.type) && isProSubscription({ status: 'active', ...data })) {
        const paid = await markUserPaid({ userId: data.metadata?.user_id, email: data.customer?.email, provider: 'dodo', reference: data.subscription_id, plan: 'yearly', until: subscriptionPaidUntil(data), subscriptionId: data.subscription_id });
        if (!paid) console.warn('Dodo subscription event did not match a user', data.subscription_id);
      }
      if (['subscription.expired', 'subscription.failed'].includes(event.type)) await endYearlyPlan(data.subscription_id);
      return send(res, 200, { received: true });
    }
    if (method === 'POST' && pathname === '/api/webhooks/razorpay') {
      const raw = await readBody(req);
      if (!verifyRazorpayWebhook(raw, req.headers['x-razorpay-signature'], process.env.RAZORPAY_WEBHOOK_SECRET)) return fail(res, 400, 'INVALID_SIGNATURE', 'Invalid webhook signature.');
      const event = JSON.parse(raw);
      if (!(await recordWebhookEvent(req.headers['x-razorpay-event-id'], 'razorpay', event.event))) return send(res, 200, { received: true, duplicate: true });
      const link = event.payload?.payment_link?.entity;
      if (event.event === 'payment_link.paid' && isProRazorpayLink(link)) {
        const paid = await markUserPaid({ userId: link.notes?.user_id, provider: 'razorpay', reference: link.id });
        if (!paid) console.warn('Razorpay payment_link.paid did not match a user', link.id);
      }
      return send(res, 200, { received: true });
    }
    if (method === 'POST' && (pathname === '/api/webhooks/stripe' || pathname === '/api/stripe/webhook')) {
      const raw = await readBody(req);
      if (!verifyStripeSignature(raw, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET)) return fail(res, 400, 'INVALID_SIGNATURE', 'Invalid Stripe signature.');
      const event = JSON.parse(raw);
      if (!(await recordWebhookEvent(event.id, 'stripe', event.type))) return send(res, 200, { received: true, duplicate: true });
      if (['checkout.session.completed', 'invoice.paid'].includes(event.type)) {
        const object = event.data.object;
        await markUserPaid({ userId: object.client_reference_id || object.metadata?.user_id, email: object.customer_details?.email || object.customer_email, provider: 'stripe', reference: object.id, customerId: object.customer || null });
      }
      return send(res, 200, { received: true });
    }
    return fail(res, 404, 'NOT_FOUND', 'Route not found.');
  } catch (error) {
    console.error(error);
    return fail(res, 500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
  }
}
