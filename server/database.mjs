import path from 'node:path';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';

const dataDir = process.env.DATA_DIR || path.resolve('data');
fs.mkdirSync(dataDir, { recursive: true });
export const db = new DatabaseSync(path.join(dataDir, 'readimentary.db'));
db.exec('PRAGMA journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT,
    provider TEXT NOT NULL DEFAULT 'email', provider_id TEXT,
    is_paid INTEGER NOT NULL DEFAULT 0, stripe_customer_id TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS books (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'processing', total_words INTEGER NOT NULL DEFAULT 0,
    parsed_pages INTEGER NOT NULL DEFAULT 0, total_pages INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL, FOREIGN KEY(user_id) REFERENCES users(id)
  );
  CREATE INDEX IF NOT EXISTS books_user_id ON books(user_id);
  CREATE TABLE IF NOT EXISTS webhook_events (
    id TEXT PRIMARY KEY, provider TEXT NOT NULL, type TEXT, received_at INTEGER NOT NULL
  );
`);

// Additive migrations for databases created before billing columns existed.
const userColumns = new Set(db.prepare('PRAGMA table_info(users)').all().map((column) => column.name));
for (const [name, type] of [['paid_at', 'INTEGER'], ['payment_provider', 'TEXT'], ['payment_ref', 'TEXT']]) {
  if (!userColumns.has(name)) db.exec(`ALTER TABLE users ADD COLUMN ${name} ${type}`);
}

export const FREE_BOOK_LIMIT = 1;

export function markUserPaid({ userId, email, provider, reference, customerId = null }) {
  const user = (userId && db.prepare('SELECT * FROM users WHERE id = ?').get(userId))
    || (email && db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).toLowerCase()));
  if (!user) return null;
  db.prepare(`UPDATE users SET is_paid = 1, paid_at = COALESCE(paid_at, ?), payment_provider = ?,
    payment_ref = COALESCE(?, payment_ref), stripe_customer_id = COALESCE(?, stripe_customer_id) WHERE id = ?`)
    .run(Date.now(), provider, reference || null, customerId, user.id);
  return user.id;
}

// Returns false when this webhook delivery was already processed.
export function recordWebhookEvent(id, provider, type) {
  if (!id) return true;
  try {
    db.prepare('INSERT INTO webhook_events (id, provider, type, received_at) VALUES (?,?,?,?)').run(`${provider}:${id}`, provider, type || null, Date.now());
    return true;
  } catch {
    return false;
  }
}

export const publicUser = (user) => user && ({
  id: user.id, email: user.email, provider: user.provider,
  isPaid: Boolean(user.is_paid), tier: user.is_paid ? 'pro' : 'free',
  bookLimit: user.is_paid ? null : FREE_BOOK_LIMIT
});

export function findOrCreateOAuthUser({ email, provider, providerId }) {
  let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (!user) {
    const id = crypto.randomUUID();
    db.prepare('INSERT INTO users (id,email,provider,provider_id,created_at) VALUES (?,?,?,?,?)')
      .run(id, email.toLowerCase(), provider, providerId, Date.now());
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  }
  return user;
}
