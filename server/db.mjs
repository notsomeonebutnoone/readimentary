// Tiny async query layer: Postgres (Neon over HTTP, or any Postgres over TCP) in production, SQLite for local dev.
// SQL is written once with $1-style placeholders and Postgres-compatible syntax.
import path from 'node:path';
import fs from 'node:fs';

const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
export const dialect = databaseUrl ? 'postgres' : 'sqlite';

let runner;
async function getRunner() {
  if (runner) return runner;
  if (dialect === 'postgres' && /\.neon\.tech/i.test(databaseUrl)) {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(databaseUrl);
    runner = async (text, params) => sql.query(text, params);
  } else if (dialect === 'postgres') {
    // Any other Postgres (Supabase, RDS, local): plain TCP via node-postgres.
    const { default: pg } = await import('pg');
    const url = new URL(databaseUrl);
    const local = /^(localhost|127\.0\.0\.1)$/.test(url.hostname);
    url.searchParams.delete('sslmode');
    url.searchParams.delete('supa');
    const pool = new pg.Pool({ connectionString: url.toString(), max: 3, ssl: local ? false : { rejectUnauthorized: false } });
    runner = async (text, params) => (await pool.query(text, params)).rows;
  } else {
    const { DatabaseSync } = await import('node:sqlite');
    const dataDir = process.env.DATA_DIR || path.resolve('data');
    fs.mkdirSync(dataDir, { recursive: true });
    const db = new DatabaseSync(path.join(dataDir, 'readimentary.db'));
    db.exec('PRAGMA journal_mode = WAL');
    runner = async (text, params) => {
      const statement = db.prepare(text.replace(/\$(\d+)/g, '?$1'));
      return /^\s*(select|with|pragma)|returning/i.test(text) ? statement.all(...params) : (statement.run(...params), []);
    };
  }
  return runner;
}

export async function query(text, params = []) {
  const run = await getRunner();
  return run(text, params);
}

export async function one(text, params = []) {
  const rows = await query(text, params);
  return rows[0] || null;
}
