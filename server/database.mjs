import crypto from 'node:crypto';
import { query, one, dialect } from './db.mjs';
import { useStoredSessionSecret } from './security.mjs';

export const FREE_BOOK_LIMIT = 1;
// Pro fair-use cap, shown in the terms. Keep in sync with src/lib/plans.js.
export const PRO_BOOK_LIMIT = 1000;

const schema = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT,
    provider TEXT NOT NULL DEFAULT 'email', provider_id TEXT,
    is_paid INTEGER NOT NULL DEFAULT 0, stripe_customer_id TEXT,
    paid_at BIGINT, payment_provider TEXT, payment_ref TEXT,
    created_at BIGINT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS books (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'processing', total_words INTEGER NOT NULL DEFAULT 0,
    parsed_pages INTEGER NOT NULL DEFAULT 0, total_pages INTEGER NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS books_user_id ON books(user_id)',
  `CREATE TABLE IF NOT EXISTS webhook_events (
    id TEXT PRIMARY KEY, provider TEXT NOT NULL, type TEXT, received_at BIGINT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY, value TEXT NOT NULL, created_at BIGINT NOT NULL
  )`
];

// On Supabase every table in the public schema is also reachable through its REST API with the
// public anon key. Row level security with no policies closes that door. The app's own server
// connects as the table owner, which RLS does not apply to, so the app keeps working.
export async function lockDownTables(tables) {
  for (const table of tables) await query(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`);
}

let ready;
export function ensureSchema() {
  ready ||= (async () => {
    for (const statement of schema) await query(statement);
    if (dialect === 'postgres') await lockDownTables(['users', 'books', 'webhook_events', 'app_settings']);
    if (dialect === 'sqlite') {
      // Databases created before billing columns existed.
      const columns = new Set((await query('PRAGMA table_info(users)')).map((column) => column.name));
      for (const [name, type] of [['paid_at', 'INTEGER'], ['payment_provider', 'TEXT'], ['payment_ref', 'TEXT']]) {
        if (!columns.has(name)) await query(`ALTER TABLE users ADD COLUMN ${name} ${type}`);
      }
    }
    if (!process.env.JWT_SECRET) {
      await query('INSERT INTO app_settings (key,value,created_at) VALUES ($1,$2,$3) ON CONFLICT (key) DO NOTHING', ['session_secret', crypto.randomBytes(48).toString('base64url'), Date.now()]);
      const row = await one('SELECT value FROM app_settings WHERE key = $1', ['session_secret']);
      useStoredSessionSecret(row?.value);
    }
  })().catch((error) => { ready = null; throw error; });
  return ready;
}

export const publicUser = (user) => user && ({
  id: user.id, email: user.email, provider: user.provider,
  isPaid: Boolean(Number(user.is_paid)), tier: Number(user.is_paid) ? 'pro' : 'free',
  bookLimit: Number(user.is_paid) ? null : FREE_BOOK_LIMIT
});

export const getUserById = (id) => one('SELECT * FROM users WHERE id = $1', [id]);
export const getUserByEmail = (email) => one('SELECT * FROM users WHERE email = $1', [String(email).toLowerCase()]);

export async function createEmailUser(email, passwordHash) {
  const id = crypto.randomUUID();
  await query('INSERT INTO users (id,email,password_hash,provider,created_at) VALUES ($1,$2,$3,$4,$5)', [id, email.toLowerCase(), passwordHash, 'email', Date.now()]);
  return getUserById(id);
}

export async function findOrCreateOAuthUser({ email, provider, providerId }) {
  const existing = await getUserByEmail(email);
  if (existing) return existing;
  const id = crypto.randomUUID();
  await query('INSERT INTO users (id,email,provider,provider_id,created_at) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (email) DO NOTHING', [id, email.toLowerCase(), provider, providerId, Date.now()]);
  return getUserByEmail(email);
}

export const listBooks = (userId) => query('SELECT * FROM books WHERE user_id = $1 ORDER BY created_at DESC', [userId]);

// Atomic: inserts only while the account is Pro or under the free limit.
export async function reserveBook(userId, { id, title, totalPages }) {
  const rows = await query(
    `INSERT INTO books (id,user_id,title,status,total_pages,created_at)
     SELECT $1,$2,$3,'processing',$4,$5
     WHERE (SELECT COUNT(*) FROM books WHERE user_id = $2)
         < CASE WHEN (SELECT is_paid FROM users WHERE id = $2) = 1 THEN $7 ELSE $6 END
     ON CONFLICT (id) DO NOTHING
     RETURNING id`,
    [id, userId, title || 'Untitled', totalPages || 0, Date.now(), FREE_BOOK_LIMIT, PRO_BOOK_LIMIT]
  );
  return rows.length > 0;
}

export const updateBook = (userId, id, b) => query(
  'UPDATE books SET status=$1,total_words=$2,parsed_pages=$3,total_pages=$4 WHERE id=$5 AND user_id=$6',
  [b.status || 'processing', b.totalWords || 0, b.parsedPages || 0, b.totalPages || 0, id, userId]
);

export const deleteBook = (userId, id) => query('DELETE FROM books WHERE id=$1 AND user_id=$2', [id, userId]);

export async function markUserPaid({ userId, email, provider, reference, customerId = null }) {
  const user = (userId && await getUserById(userId)) || (email && await getUserByEmail(email));
  if (!user) return null;
  await query(
    `UPDATE users SET is_paid = 1, paid_at = COALESCE(paid_at, $1), payment_provider = $2,
     payment_ref = COALESCE($3, payment_ref), stripe_customer_id = COALESCE($4, stripe_customer_id) WHERE id = $5`,
    [Date.now(), provider, reference || null, customerId, user.id]
  );
  return user.id;
}

// Returns false when this webhook delivery was already processed.
export async function recordWebhookEvent(id, provider, type) {
  if (!id) return true;
  const rows = await query(
    'INSERT INTO webhook_events (id, provider, type, received_at) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING RETURNING id',
    [`${provider}:${id}`, provider, type || null, Date.now()]
  );
  return rows.length > 0;
}
