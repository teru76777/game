// Shared gauntlet leaderboard for Night Circuit.
//   GET  /scores  the ten best runs
//   POST /scores  add a run, or rename it when the same id and key come back
// Results are reported by the player's browser. The checks below reject
// impossible runs, but they cannot prove that a plausible one was played.
const FACTOR = [1, 1.5, 2], STAGES = 3, ROUND = 60;
const RANK = 'ORDER BY score DESC, time ASC, at ASC';
let ready;

const setup = db => ready ??= db.batch([
  db.prepare(`CREATE TABLE IF NOT EXISTS scores (
    id TEXT PRIMARY KEY, key TEXT NOT NULL, name TEXT NOT NULL,
    hero INTEGER NOT NULL, level INTEGER NOT NULL,
    score INTEGER NOT NULL, time REAL NOT NULL, at INTEGER NOT NULL)`),
  db.prepare('CREATE INDEX IF NOT EXISTS scores_rank ON scores (score DESC, time ASC, at ASC)')
]).catch(error => { ready = undefined; throw error; });

const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;

export function readRun(body) {
  if (!body || typeof body !== 'object') return null;
  const { id, key, hero, level, score, time } = body;
  if (typeof id !== 'string' || !/^[a-z0-9]{8,32}$/.test(id)) return null;
  if (typeof key !== 'string' || !/^[a-f0-9]{32}$/.test(key)) return null;
  if (!whole(hero, 3) || !whole(level, 2) || !whole(score, 20000)) return null;
  if (!Number.isFinite(time) || time < 3 || time > STAGES * ROUND) return null;
  // Win bonus, then up to 100 health per stage, then the seconds left over.
  // Each stage rounds its seconds up, and the score rounds once per stage.
  const factor = FACTOR[level], left = STAGES * ROUND - time;
  const low = factor * (STAGES * 1000 + left * 10) - STAGES - 2;
  const high = factor * (STAGES * 2000 + (left + STAGES) * 10) + STAGES + 2;
  if (score < low || score > high) return null;
  const name = [...String(body.name ?? '').replace(/[\p{C}\p{Z}]+/gu, ' ').trim()].slice(0, 8).join('') || '玩家';
  return { id, key, name, hero, level, score, time: Math.round(time * 10) / 10 };
}

async function handle(request, env, origin) {
  const url = new URL(request.url);
  if (url.pathname !== '/scores') return [404, { error: 'not found' }];
  if (request.method === 'GET') {
    await setup(env.DB);
    const { results } = await env.DB.prepare(`SELECT id, name, hero, level, score, time FROM scores ${RANK} LIMIT 10`).all();
    return [200, { rows: results }];
  }
  if (request.method !== 'POST') return [405, { error: 'method' }];
  if (!origin) return [403, { error: 'origin' }];
  const { success } = await env.LIMITER.limit({ key: request.headers.get('CF-Connecting-IP') || 'local' });
  if (!success) return [429, { error: 'slow down' }];
  const text = await request.text();
  let run = null;
  if (text.length <= 1000) try { run = readRun(JSON.parse(text)); } catch {}
  if (!run) return [400, { error: 'invalid run' }];
  await setup(env.DB);
  // A repeat may only change the name, and only with the original key.
  await env.DB.prepare(`INSERT INTO scores (id, key, name, hero, level, score, time, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET name = excluded.name WHERE scores.key = excluded.key`)
    .bind(run.id, run.key, run.name, run.hero, run.level, run.score, run.time, Date.now()).run();
  const row = await env.DB.prepare(`SELECT 1 + (SELECT COUNT(*) FROM scores b WHERE b.score > a.score
    OR (b.score = a.score AND (b.time < a.time OR (b.time = a.time AND b.at < a.at)))) AS place
    FROM scores a WHERE a.id = ? AND a.key = ?`).bind(run.id, run.key).first();
  return row ? [200, { place: row.place }] : [409, { error: 'taken' }];
}

export default {
  async fetch(request, env) {
    const from = request.headers.get('Origin'), origin = env.ALLOWED_ORIGINS.split(',').includes(from) ? from : null;
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (origin) Object.assign(headers, {
      'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST',
      'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400'
    });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    let status, body;
    try { [status, body] = await handle(request, env, origin); }
    catch (error) { console.error(error); [status, body] = [500, { error: 'server' }]; }
    return new Response(JSON.stringify(body), { status, headers });
  }
};
