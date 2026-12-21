// Reading battle: a free 1v1 (or solo) match played from the landing page, no account needed.
// Each round flashes one sentence word by word at a rising pace, then both players type it back.
// All round timing is derived from started_at and the submissions, so there is no shared clock to race on.
import crypto from 'node:crypto';
import { query, one, dialect } from './db.mjs';
import { lockDownTables } from './database.mjs';

export const SENTENCES = [
  'Every chapter you finish makes the next one a little easier to start.',
  'The quiet hour before work is the best time to read something hard.',
  'Good notes are short, honest, and written the same day you read.',
  'A clear goal turns a pile of pages into a plan you can follow.',
  'Most people read faster once they stop saying each word in their head.',
  'Your eyes rest when the words come to them instead of the other way.',
  'Speed means nothing if you cannot remember what the author just said.',
  'Ten focused minutes beat an hour of scrolling with a book open.',
  'The best readers know when to slow down and when to skim.',
  'A long report feels shorter once you can see the end of it.',
  'Pick one idea from today and try to use it before dinner.',
  'Reading on a train works best when you start with a short chapter.',
  'Small daily sessions add up to more books than rare long weekends.',
  'Curious readers ask questions of a page before they turn it.',
  'The second read of a good paragraph often teaches more than the first.',
  'Fast reading is a skill you train, like running or typing.',
  'Close the other tabs and give one document your full attention.',
  'A steady pace you can hold is better than a sprint you cannot.',
  'Write down the one sentence you would quote to a friend.',
  'Every expert in the room started by reading something they found difficult.',
  'Most books reward the reader who shows up for a few pages each day.',
  "Your best ideas often arrive halfway through someone else's chapter.",
  'Reading the summary first helps the details find a place to land.',
  'Keep a book close enough that you never need an excuse to start.'
];

export const ROUND_WPMS = [300, 400, 500, 650, 800];
const COUNTDOWN_MS = 3000;
const TYPE_WINDOW_MS = 25000;
const GAP_MS = 3500;
const TAIL_MS = 350;
const MAX_TEXT = 300;
const DAY = 24 * 60 * 60 * 1000;

const schema = [
  `CREATE TABLE IF NOT EXISTS battles (
    id TEXT PRIMARY KEY, created_at BIGINT NOT NULL, status TEXT NOT NULL DEFAULT 'waiting', solo INTEGER NOT NULL DEFAULT 0,
    passage TEXT NOT NULL, host_token TEXT NOT NULL, host_name TEXT NOT NULL, guest_token TEXT, guest_name TEXT,
    started_at BIGINT, host_subs TEXT NOT NULL DEFAULT '[]', guest_subs TEXT NOT NULL DEFAULT '[]', next_id TEXT
  )`,
  'CREATE INDEX IF NOT EXISTS battles_created_at ON battles(created_at)',
  // One row per account: their best verified battle result, kept for the weekly board.
  `CREATE TABLE IF NOT EXISTS speed_scores (
    user_id TEXT PRIMARY KEY, name TEXT NOT NULL, best_wpm INTEGER NOT NULL, points INTEGER NOT NULL,
    mode TEXT NOT NULL DEFAULT 'type', battle_id TEXT, updated_at BIGINT NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS speed_scores_week ON speed_scores(updated_at)'
];
const WEEK = 7 * 24 * 60 * 60 * 1000;
let ready;
const ensureBattleSchema = () => {
  ready ||= (async () => {
    for (const statement of schema) await query(statement);
    if (dialect === 'postgres') await lockDownTables(['battles', 'speed_scores']);
  })().catch((error) => { ready = null; throw error; });
  return ready;
};

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newId = () => Array.from(crypto.randomBytes(6), (byte) => ALPHABET[byte % ALPHABET.length]).join('');
const newToken = () => crypto.randomBytes(24).toString('base64url');
const cleanName = (value, fallback) => String(value || '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 20) || fallback;
const safeEqual = (a, b) => Boolean(a && b) && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const parseSubs = (value) => { try { const subs = JSON.parse(value || '[]'); return Array.isArray(subs) ? subs : []; } catch { return []; } };

const pickPassage = () => {
  const pool = SENTENCES.map((_, index) => index);
  for (let i = pool.length - 1; i > 0; i -= 1) { const j = crypto.randomInt(i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, ROUND_WPMS.length);
};

export const wordsOf = (sentence) => sentence.split(/\s+/).filter(Boolean);
const normalize = (text) => String(text || '').toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();

function levenshtein(a, b) {
  if (a === b) return 0;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    previous = current;
  }
  return previous[b.length];
}

// Accuracy is character-level similarity of the normalised texts, so a typo costs a little and a missing clause costs a lot.
export function accuracyOf(target, typed) {
  const a = normalize(target);
  const b = normalize(typed);
  if (!b) return 0;
  return Math.max(0, 1 - levenshtein(a, b) / Math.max(a.length, b.length));
}

export function pointsFor(round, accuracy, typeMs) {
  const base = Math.round(accuracy * 100);
  const speed = accuracy >= 0.8 ? Math.round(30 * Math.max(0, 1 - typeMs / TYPE_WINDOW_MS)) : 0;
  return Math.round((base + speed) * (1 + round * 0.25));
}

// Work out every round's timing from the stored row. Rounds end when all players have typed or the window closes.
function derive(row, now) {
  const solo = Boolean(Number(row.solo));
  const roles = solo ? ['host'] : ['host', 'guest'];
  const subs = { host: parseSubs(row.host_subs), guest: parseSubs(row.guest_subs) };
  const passage = JSON.parse(row.passage);
  const rounds = [];
  let current = null;
  let phase = row.status === 'waiting' ? 'waiting' : 'done';
  if (row.status !== 'waiting') {
    let start = Number(row.started_at);
    for (let r = 0; r < ROUND_WPMS.length; r += 1) {
      const sentence = SENTENCES[passage[r]];
      const count = wordsOf(sentence).length;
      const flashStart = start + COUNTDOWN_MS;
      const flashEnd = flashStart + Math.round((count * 60000) / ROUND_WPMS[r]) + TAIL_MS;
      const deadline = flashEnd + TYPE_WINDOW_MS;
      const times = roles.map((role) => subs[role][r]?.at);
      const end = times.every(Boolean) ? Math.min(deadline, Math.max(...times)) : deadline;
      const ended = now >= end;
      rounds.push({ index: r, wpm: ROUND_WPMS[r], start, flashStart, flashEnd, deadline, end, ended, sentence: now >= start ? sentence : null });
      if (!ended) {
        current = r;
        phase = now < flashStart ? 'countdown' : now < flashEnd ? 'flash' : 'typing';
        break;
      }
      start = end + GAP_MS;
      if (r < ROUND_WPMS.length - 1 && now < start) { current = r + 1; phase = 'between'; rounds.push({ index: r + 1, wpm: ROUND_WPMS[r + 1], start, ended: false, sentence: null }); break; }
    }
  }
  return { solo, roles, subs, rounds, current, phase };
}

function totals(subs) {
  return subs.reduce((sum, sub) => ({ points: sum.points + (sub?.pts || 0), ms: sum.ms + (sub?.t ?? TYPE_WINDOW_MS) }), { points: 0, ms: 0 });
}

function bestWpm(subs) {
  return subs.reduce((best, sub, index) => (sub && sub.acc >= 0.8 ? Math.max(best, ROUND_WPMS[index]) : best), 0);
}

function publicState(row, now, you) {
  const view = derive(row, now);
  const player = (role) => {
    const name = role === 'host' ? row.host_name : row.guest_name;
    if (!name) return null;
    const subs = view.subs[role];
    const rounds = ROUND_WPMS.map((_, r) => {
      const sub = subs[r];
      const roundView = view.rounds[r];
      if (!sub) return roundView?.ended ? { missed: true } : null;
      // An opponent's score for the current round stays hidden until the round closes.
      if (role !== you && !roundView?.ended) return { submitted: true };
      return { submitted: true, acc: sub.acc, pts: sub.pts, t: sub.t, mode: sub.m === 'v' ? 'voice' : 'type' };
    });
    const visible = rounds.map((round) => (round?.pts !== undefined ? round : null));
    return { name, rounds, ...totals(visible), bestWpm: bestWpm(visible) };
  };
  const host = player('host');
  const guest = player('guest');
  let winner = null;
  if (view.phase === 'done' && !view.solo && host && guest) {
    if (host.points !== guest.points) winner = host.points > guest.points ? 'host' : 'guest';
    else if (host.ms !== guest.ms) winner = host.ms < guest.ms ? 'host' : 'guest';
    else winner = 'draw';
  }
  return {
    id: row.id, now, you, solo: view.solo, status: view.phase === 'waiting' ? 'waiting' : view.phase === 'done' ? 'done' : 'playing',
    phase: view.phase, current: view.current, roundCount: ROUND_WPMS.length, typeWindowMs: TYPE_WINDOW_MS,
    rounds: view.rounds.map(({ index, wpm, start, flashStart, flashEnd, deadline, ended, sentence }) => ({ index, wpm, start, flashStart, flashEnd, deadline, ended, words: sentence ? wordsOf(sentence) : null })),
    players: { host, guest }, winner, nextId: row.next_id || null
  };
}

const roleFor = (row, token) => (safeEqual(row.host_token, token) ? 'host' : safeEqual(row.guest_token || '', token) ? 'guest' : null);
const getRow = (id) => one('SELECT * FROM battles WHERE id = $1', [String(id || '').toUpperCase().slice(0, 12)]);

async function createBattle({ name, solo }) {
  const now = Date.now();
  await query('DELETE FROM battles WHERE created_at < $1', [now - 2 * DAY]);
  const id = newId();
  const token = newToken();
  await query(
    'INSERT INTO battles (id, created_at, status, solo, passage, host_token, host_name, started_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    [id, now, solo ? 'playing' : 'waiting', solo ? 1 : 0, JSON.stringify(pickPassage()), token, cleanName(name, 'Player 1'), solo ? now + 1500 : null]
  );
  return { id, token };
}

async function joinBattle(row, name) {
  const token = newToken();
  const rows = await query(
    "UPDATE battles SET guest_token = $1, guest_name = $2, status = 'playing', started_at = $3 WHERE id = $4 AND guest_token IS NULL AND status = 'waiting' AND solo = 0 RETURNING id",
    [token, cleanName(name, 'Player 2'), Date.now() + 3000, row.id]
  );
  return rows.length ? token : null;
}

async function rankOf(mine, since) {
  const row = await one('SELECT COUNT(*) AS n FROM speed_scores WHERE updated_at > $1 AND (best_wpm > $2 OR (best_wpm = $2 AND points > $3))', [since, Number(mine.best_wpm), Number(mine.points)]);
  return Number(row?.n || 0) + 1;
}

// Routes under /api/battle. Returns true when it handled the request.
export async function handleBattle({ req, res, method, pathname, url, send, fail, readJson, getUser = async () => null }) {
  if (!pathname.startsWith('/api/battle')) return false;
  await ensureBattleSchema();
  const parts = pathname.split('/').filter(Boolean).slice(2); // after 'api', 'battle'

  if (method === 'GET' && parts[0] === 'stats') {
    const row = await one("SELECT COUNT(*) AS n FROM battles WHERE created_at > $1 AND status = 'playing'", [Date.now() - DAY]);
    send(res, 200, { battlesToday: Number(row?.n || 0) });
    return true;
  }

  if (method === 'GET' && parts[0] === 'leaderboard') {
    const since = Date.now() - WEEK;
    const rows = await query('SELECT user_id, name, best_wpm, points, mode FROM speed_scores WHERE updated_at > $1 ORDER BY best_wpm DESC, points DESC, updated_at ASC LIMIT 10', [since]);
    const user = await getUser().catch(() => null);
    let you = null;
    if (user) {
      const mine = await one('SELECT best_wpm, points FROM speed_scores WHERE user_id = $1 AND updated_at > $2', [user.id, since]);
      if (mine) you = { bestWpm: Number(mine.best_wpm), rank: await rankOf(mine, since) };
    }
    const countRow = await one('SELECT COUNT(*) AS n FROM speed_scores WHERE updated_at > $1', [since]);
    send(res, 200, { entries: rows.map((row) => ({ name: row.name, bestWpm: Number(row.best_wpm), points: Number(row.points), mode: row.mode, you: Boolean(user && row.user_id === user.id) })), total: Number(countRow?.n || 0), you });
    return true;
  }

  if (method === 'POST' && parts.length === 0) {
    const body = await readJson(req);
    const { id, token } = await createBattle({ name: body.name, solo: Boolean(body.solo) });
    const row = await getRow(id);
    send(res, 200, { token, state: publicState(row, Date.now(), 'host') });
    return true;
  }

  const row = parts[0] ? await getRow(parts[0]) : null;
  if (!row) { fail(res, 404, 'BATTLE_NOT_FOUND', 'That battle has ended or the link is wrong.'); return true; }
  const action = parts[1] || '';

  if (method === 'GET' && !action) {
    const you = roleFor(row, url.searchParams.get('token') || req.headers['x-battle-token']);
    send(res, 200, { state: publicState(row, Date.now(), you) });
    return true;
  }

  const body = method === 'POST' ? await readJson(req) : {};

  if (method === 'POST' && action === 'join') {
    const existing = roleFor(row, body.token);
    if (existing) { send(res, 200, { token: body.token, state: publicState(row, Date.now(), existing) }); return true; }
    const token = await joinBattle(row, body.name);
    if (!token) { fail(res, 409, 'BATTLE_FULL', 'This battle already has two players.'); return true; }
    send(res, 200, { token, state: publicState(await getRow(row.id), Date.now(), 'guest') });
    return true;
  }

  const you = roleFor(row, body.token);
  if (!you) { fail(res, 403, 'NOT_A_PLAYER', 'You are not playing in this battle.'); return true; }

  if (method === 'POST' && action === 'submit') {
    const now = Date.now();
    const view = derive(row, now);
    const round = Number(body.round);
    const current = view.rounds[round];
    if (view.current !== round || !current || view.phase === 'between' || now < current.flashEnd - 500 || now > current.deadline + 1500) {
      fail(res, 409, 'ROUND_CLOSED', 'That round has closed.');
      return true;
    }
    const subs = view.subs[you];
    if (!subs[round]) {
      const passage = JSON.parse(row.passage);
      const acc = accuracyOf(SENTENCES[passage[round]], String(body.text || '').slice(0, MAX_TEXT));
      const t = Math.min(TYPE_WINDOW_MS, Math.max(0, now - current.flashEnd));
      subs[round] = { acc: Math.round(acc * 1000) / 1000, t, pts: pointsFor(round, acc, t), at: now, m: body.mode === 'voice' ? 'v' : 't' };
      await query(`UPDATE battles SET ${you}_subs = $1 WHERE id = $2`, [JSON.stringify(subs), row.id]);
    }
    send(res, 200, { state: publicState(await getRow(row.id), Date.now(), you) });
    return true;
  }

  // Put a finished battle's result on the weekly board. The score comes from the stored battle, never the client.
  if (method === 'POST' && action === 'claim') {
    const user = await getUser().catch(() => null);
    if (!user) { fail(res, 401, 'UNAUTHENTICATED', 'Sign in to save your score.'); return true; }
    const state = publicState(row, Date.now(), you);
    if (state.status !== 'done') { fail(res, 409, 'NOT_FINISHED', 'Finish the battle first.'); return true; }
    const me = state.players[you];
    if (!me?.bestWpm) { send(res, 200, { saved: false }); return true; }
    const voiceRounds = me.rounds.filter((round) => round?.mode === 'voice').length;
    const mode = voiceRounds > me.rounds.length / 2 ? 'voice' : 'type';
    const now = Date.now();
    const since = now - WEEK;
    const existing = await one('SELECT best_wpm, points, updated_at FROM speed_scores WHERE user_id = $1', [user.id]);
    const better = !existing || Number(existing.updated_at) <= since || me.bestWpm > Number(existing.best_wpm) || (me.bestWpm === Number(existing.best_wpm) && me.points > Number(existing.points));
    const name = cleanName(body.name || me.name, 'Reader');
    if (better) {
      await query(
        'INSERT INTO speed_scores (user_id, name, best_wpm, points, mode, battle_id, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (user_id) DO UPDATE SET name = excluded.name, best_wpm = excluded.best_wpm, points = excluded.points, mode = excluded.mode, battle_id = excluded.battle_id, updated_at = excluded.updated_at',
        [user.id, name, me.bestWpm, me.points, mode, row.id, now]
      );
    }
    const mine = await one('SELECT best_wpm, points FROM speed_scores WHERE user_id = $1', [user.id]);
    send(res, 200, { saved: true, improved: better, bestWpm: Number(mine.best_wpm), rank: await rankOf(mine, since) });
    return true;
  }

  if (method === 'POST' && action === 'rematch') {
    if (row.next_id) { send(res, 200, { nextId: row.next_id }); return true; }
    const name = you === 'host' ? row.host_name : row.guest_name;
    const created = await createBattle({ name, solo: Boolean(Number(row.solo)) });
    const claimed = await query('UPDATE battles SET next_id = $1 WHERE id = $2 AND next_id IS NULL RETURNING id', [created.id, row.id]);
    if (!claimed.length) {
      await query('DELETE FROM battles WHERE id = $1', [created.id]);
      send(res, 200, { nextId: (await getRow(row.id))?.next_id || null });
      return true;
    }
    send(res, 200, { nextId: created.id, token: created.token });
    return true;
  }

  fail(res, 404, 'NOT_FOUND', 'Route not found.');
  return true;
}
