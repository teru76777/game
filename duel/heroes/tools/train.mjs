// The strongest computer practises against itself.
//   node tools/train.mjs weights 8   : 8 minutes of trying other weights (src/ai/tuned.js); one is kept only if it wins clearly
//   node tools/train.mjs climb 9 f.json : 9 minutes of trying one number at a time, a few matches first and more only if it looks good; goes on from f.json next time
//   KIT=van in front of any of them  : the same for 汎, who practises against kit 1 instead of himself; FOE=van alone: kit 1 practises against 汎
//   node tools/train.mjs combos 8    : 8 minutes of fights; every opening is searched deeply, and better combos go into src/ai/routes.js
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import fs from 'node:fs'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const { Match, noInput } = await import('../src/core/sim.js'), { lee, tangLee } = await import('../src/chars/leesin.js'), { Brain } = await import('../src/ai/brain.js'), { perform } = await import('../src/ai/hands.js'), { van } = await import('../src/chars/van.js'), { style } = await import('../src/ai/styles.js');
const VAN = process.env.KIT === 'van', kit = VAN ? van : lee, OTHER = VAN ? lee : process.env.FOE === 'van' ? van : null, { routes: ROUTES, need: NEED0, lock: LOCK } = style(kit), TUNED = { ...style(kit).tuned, ...(OTHER && style(kit).versus?.[OTHER.id]) };
const here = p => fileURLToPath(new URL(p, import.meta.url)), STATE = ['f', 'shots', 'freeze', 'phase', 'phaseT', 'time', 'winner', 'wins', 'round', 'tick'];
const copy = o => { if (o === null || typeof o !== 'object') return o; if (Array.isArray(o)) return o.map(copy); const r = {}; for (const k in o) r[k] = copy(o[k]); return r; };
const NEED = NEED0, ACT = VAN ? ['D', 'F', 'cD', 'cF', 'v', 'u', 'E', 'Qf', 'Qb', 'R', '236P', '623P', '214P', '22P', '214K', '236K', 'A', 'B'] : ['D', 'F', 'cD', 'cF', 'v', 'u', 'E', 'Q', 'R', 'W', '236P', '623P', '214P', '22P', '214K', '236K', 'A', 'B'];
const kits = g => VAN ? (g % 2 ? [van, lee] : [lee, van]) : g % 4 < 2 ? [lee, tangLee] : [tangLee, lee], seed = () => 1 + Math.floor(Math.random() * 1e6);
// One match between two sets of weights. Both use the same character and they swap sides, so nothing but the weights can make the difference.
function match(P, Q, g) { if (OTHER) { const r = [0, 0, 0, 0]; [P, Q].forEach((X, n) => { const s = g % 2, k = s ? [OTHER, kit] : [kit, OTHER], m = new Match(k), c = []; c[s] = new Brain(s, 7 + g * 31, X); c[1 - s] = new Brain(1 - s, 11 + g * 17); while (m.phase !== 'over' && m.tick < 30000) { m.step([c[0].think(m), c[1].think(m)]); for (const e of m.events) if (e.type === 'hit') r[2 + (e.i === s ? n : 1 - n)] += e.dmg; m.events = []; } r[n] += m.wins[s]; r[1 - n] += m.wins[1 - s]; }); return r; }
  const s = g % 2, k = g % 4 < 2 ? lee : tangLee, m = new Match([k, k]), c = []; c[s] = new Brain(s, seed(), P); c[1 - s] = new Brain(1 - s, seed(), Q); let d = [0, 0]; while (m.phase !== 'over' && m.tick < 30000) { m.step([c[0].think(m), c[1].think(m)]); for (const e of m.events) if (e.type === 'hit') d[e.i === s ? 0 : 1] += e.dmg; m.events = []; } return [m.wins[s], m.wins[1 - s], ...d]; }
// Width-limited search for the most painful combo from exactly this moment on.
function search(from, me, chars, wide, deep) {
  const m = new Match(chars, {}), put = s => { for (const k of STATE) m[k] = copy(s[k]); m.events = []; }, take = () => Object.fromEntries(STATE.map(k => [k, copy(m[k])])), foe = 1 - me;
  const go = (act, d) => { const g = perform(m, me, act, d); let dmg = 0, hits = 0, pc = m.f[me].chain, n = 0; for (;;) { const q = g.next(); if (q.done) return { ok: q.value, dmg, hits, n }; const k = []; k[me] = q.value; k[foe] = noInput(); m.step(k); n++; let ev = m.events; m.events = []; for (const x of ev) if (x.type === 'hit' && x.i === me) { dmg += x.dmg; hits++; if (hits === 1 && m.f[me].chain <= pc) return null; } const b = m.f[foe]; if (b.hp <= 0) return { ok: true, dmg, hits, n, kill: 1 }; if (!hits && !m.freeze && !b.stun && !b.knock && !b.bounce && !b.held) return null; if (!hits && b.down) return null; } };
  put(from); let guard = 0; while (guard++ < 260 && (m.freeze || m.f[me].act && 'AB'.includes(m.f[me].act.k) && m.f[me].act.step !== 'rest')) { m.step([noInput(), noInput()]); m.events = []; }
  let front = [{ s: take(), dmg: 0, path: [] }], best = { dmg: 0, path: [] };
  for (let d = 0; d < deep && front.length; d++) {
    const next = new Map(); for (const n of front) for (const act of ACT) for (const w of [0, 8]) {
      const f = n.s.f[me], t = n.s.f[foe]; if (f.relock[LOCK[act] || act] || (act === 'Q' && !VAN ? f.energy < 1 && t.status.mark?.by !== me : f.energy + 1e-6 < (NEED[act] || 0))) continue; if (/^\d/.test(act) && act !== '22P' && f.seen[act]) continue; if (f.y > 0 && (/^\d/.test(act) || act === 'A' || act === 'B' || act[0] === 'c')) continue; if (act === 'v' && f.y <= 0 || (act === 'D' || act === 'F') && f.y > 0 && (f.string[act] || 0) > 1 || act === 'u' && n.path.at(-1)?.startsWith('u')) continue;
      put(n.s); const r = go(act, w); if (!r?.ok) continue; const a = m.f[me], b = m.f[foe], q = { dmg: n.dmg + r.dmg, path: [...n.path, act + (w ? ':' + w : '')] }; if (r.hits && q.dmg > best.dmg) best = q; if (r.kill || b.down || b.spent) continue;
      const key = [act, a.chain, b.juggle, Math.round(a.energy * 2), a.y > 0, Math.round(b.y / 60)].join(), score = q.dmg + a.energy * 22, o = next.get(key); if (!o || score > o.score) { q.s = take(); q.score = score; next.set(key, q); }
    }
    front = [...next.values()].sort((x, y) => y.score - x.score).slice(0, wide);
  }
  return best;
}
const cell = f => Math.max(0, Math.min(5, Math.floor(f.energy + 0.05)));

if (!isMainThread) {
  parentPort.on('message', job => {
    if (job.kind === 'match') { const r = [0, 0, 0, 0]; for (const g of job.games) match(job.P, job.Q, g).forEach((v, i) => { r[i] += v; }); parentPort.postMessage(r); }
    else if (job.kind === 'mine') {
      const end = Date.now() + job.ms, out = [];
      for (let g = seed(); Date.now() < end; g++) {
        const chars = kits(g), m = new Match(chars), c = [new Brain(0, seed()), new Brain(1, seed())], from = [null, null];
        while (m.phase !== 'over' && m.tick < 30000 && Date.now() < end) {
          m.step([c[0].think(m), c[1].think(m)]); m.events = [];
          for (const i of [0, 1]) { const f = m.f[i], t = m.f[1 - i], mark = f.chain + '|' + f.began; if (m.freeze > 2 && f.chain === 1 && mark !== from[i] && (t.stun || t.knock) && c[i].act && chars[i] !== (VAN ? lee : 0) && (VAN || ROUTES[c[i].act]) && Math.random() < 0.5) { const s = Object.fromEntries(STATE.map(k => [k, copy(m[k])])); const b = search(s, i, chars, 46, 11); if (b.path.length) out.push({ act: c[i].act, e: cell(f), s, i, k: VAN ? i : chars[0] === lee ? 0 : 1, line: b.path.join(' '), dmg: b.dmg }); } from[i] = mark; }
        }
      }
      parentPort.postMessage(out);
    } else if (job.kind === 'rate') {        // how much each line gets out of each remembered opening
      const res = job.items.map(({ s, i, k, lines }) => { const m = new Match(VAN ? (k ? [lee, van] : [van, lee]) : k ? [tangLee, lee] : [lee, tangLee], {}); for (const x of STATE) m[x] = copy(s[x]); const b = new Brain(i); b.know(m); b.spent = 0; return lines.map(l => b.try(m, l).dmg); }); parentPort.postMessage(res);
    }
  });
} else {
  const N = Math.max(1, os.cpus().length), pool = Array.from({ length: N }, () => new Worker(new URL(import.meta.url))), ask = (w, job) => new Promise((ok, no) => { const bad = e => no(e); w.once('error', bad); w.once('message', r => { w.off('error', bad); ok(r); }); w.postMessage(job); });
  const kind = process.argv[2], end = Date.now() + (+process.argv[3] || 5) * 60000, log = s => console.log(new Date().toTimeString().slice(0, 8), s);
  const play = async (P, Q, n, from) => { const r = [0, 0, 0, 0], got = await Promise.all(pool.map((w, i) => ask(w, { kind: 'match', P, Q, games: Array.from({ length: n }, (_, g) => from + g).filter(g => g % N === i || N === 2 && (g >> 1) % 2 === i) }))); for (const g of got) g.forEach((v, i) => { r[i] += v; }); return r; };
  if (kind === 'climb') {
    const file = process.argv[4], st = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : { P: { ...TUNED }, queue: [], kept: [], cur: null }, save = () => fs.writeFileSync(file, JSON.stringify(st)); if (process.argv[5]) st.queue.push(...process.argv.slice(5));
    const left = () => end - Date.now(); let per = 4000;
    while (left() > 0 && (st.cur || st.queue.length)) {
      st.cur ||= { set: st.queue.shift(), r: [0, 0, 0, 0], n: 0 }; const c = st.cur, P = { ...st.P }; for (const x of c.set.split(',')) { const [k, v] = x.split('='); P[k] = +v; }
      if (per * 12 > left()) break; const t0 = Date.now(), r = await play(P, st.P, 12, seed() * 4); per = (Date.now() - t0) / 12; r.forEach((v, i) => { c.r[i] += v; }); c.n += 12;
      const w = c.r[0] / (c.r[0] + c.r[1]), d = c.r[2] / (c.r[2] + c.r[3]), bad = c.n < 24 ? w < 0.5 || w + d < 1.03 : c.n < 48 ? w + d < 1.06 : w < 0.54, good = c.n >= 72 && w >= 0.55 || c.n >= 48 && w >= 0.61;
      if (good) { st.P = P; st.kept.push(`${c.set} ${c.r[0]}:${c.r[1]}`); } if (good || bad || c.n >= 96) { log(`${good ? '留' : '－'} ${c.set.padEnd(14)} ${c.r[0]}:${c.r[1]} ${(w * 100).toFixed(0)}%`); st.cur = null; } save();
    }
    save(); log(`還有 ${st.queue.length + (st.cur ? 1 : 0)} 項　留下：${st.kept.join('、') || '無'}`); process.exit(0);
  }
  if (kind === 'try') {                    // node tools/train.mjs try burst=3 sight=38,looks=6 60 : each set of changes against the present self
    const n = +process.argv.at(-1); for (const set of process.argv.slice(3, -1)) { const P = { ...TUNED }; for (const s of set.split(',')) { const [k, v] = s.split('='); P[k] = +v; } const r = await play(P, TUNED, n, 0); log(`${set}　回合 ${r[0]}:${r[1]}　${(r[0] / (r[0] + r[1]) * 100).toFixed(0)}%　傷害 ${r[2]}:${r[3]}`); }
  } else if (kind === 'weights') {
    let best = { ...TUNED }, tried = 0, kept = 0; const first = { ...TUNED }, gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random());
    while (Date.now() < end) {
      const P = { ...best }, keys = Object.keys(P).sort(() => Math.random() - 0.5).slice(0, 2 + Math.floor(Math.random() * 4)); for (const k of keys) P[k] = +(P[k] * Math.exp(0.38 * gauss())).toPrecision(3); for (const k of ['poke', 'caution', 'sure', 'sky']) P[k] = Math.min(0.95, P[k]); P.chase = Math.min(1, P.chase); P.bad = Math.min(1, P.bad); P.looks = Math.max(2, Math.min(9, Math.round(P.looks))); tried++;
      const sum = [0, 0, 0, 0]; let ok = true, from = 0; for (const [n, least] of [[12, 0.54], [20, 0.55], [32, 0.56]]) { const r = await play(P, best, n, from); from += n; r.forEach((v, i) => { sum[i] += v; }); if (sum[0] / (sum[0] + sum[1]) < least) { ok = false; break; } }
      if (ok) { kept++; best = P; fs.writeFileSync(here('../src/ai/tuned.js'), fs.readFileSync(here('../src/ai/tuned.js'), 'utf8').replace(/export const TUNED = .*/, 'export const TUNED = ' + JSON.stringify(best).replace(/"/g, '').replace(/:/g, ': ').replace(/,/g, ', ').replace('{', '{ ').replace('}', ' }') + ';')); }
      log(`${ok ? '留下' : '丟掉'} ${sum[0]}:${sum[1]}　${keys.map(k => k + '=' + P[k]).join(' ')}`);
    }
    const r = await play(best, first, 40, 0); log(`試了 ${tried} 組，留下 ${kept} 組。練完對練前 ${r[0]}:${r[1]}　傷害 ${r[2]}:${r[3]}`);
  } else {
    const mined = (await Promise.all(pool.map(w => ask(w, { kind: 'mine', ms: end - Date.now() })))).flat(); log(`看了 ${mined.length} 次開場`);
    const cells = {}; for (const x of mined) (cells[x.act + ' ' + x.e] ||= []).push(x); let before = 0, after = 0, ideal = 0, n = 0, added = 0;
    for (const [name, list] of Object.entries(cells)) {
      const [act, e] = name.split(' '), had0 = ROUTES[act] ||= [[], [], [], [], [], []], old = (had0[e] || []).map(r => r[1]), lower = (ROUTES[act][e - 1] || []).map(r => r[1]), pick = list.slice(0, 60), lines = [...new Set([...old, ...pick.map(x => x.line)])].slice(0, 70);
      const parts = pool.map((_, i) => pick.filter((_, j) => j % N === i)), got = await Promise.all(parts.map((p, i) => ask(pool[i], { kind: 'rate', items: p.map(x => ({ s: x.s, i: x.i, k: x.k, lines: [...lines, ...lower] })) }))), score = got.flat(), items = parts.flat();
      const val = set => score.reduce((s, r) => s + Math.max(0, ...set.map(j => r[j])), 0), low = lower.map((_, j) => lines.length + j), had = old.map((_, j) => j); let use = []; const all = lines.map((_, j) => j);
      while (use.length < 10) { let top = null, v0 = val(use.length ? use : [-1].filter(() => false)); for (const j of all) if (!use.includes(j)) { const v = val([...use, j]); if (!top || v > top[1]) top = [j, v]; } if (!top || use.length > 2 && top[1] - v0 < items.length * 1.5) break; use.push(top[0]); }
      if (items.length < 4) use = [...new Set([...had, ...use])].slice(0, 12);
      before += val([...had, ...low]); after += val(use); ideal += items.reduce((s, x) => s + x.dmg, 0); n += items.length; added += use.filter(j => j >= old.length).length;
      ROUTES[act][e] = use.map(j => [Math.round(score.reduce((s, r) => s + r[j], 0) / score.length) + Math.round(items[0].s.f[1 - items[0].i] ? 30 : 0), lines[j]]).sort((a, b) => b[0] - a[0]);
    }
    fs.writeFileSync(here(VAN ? '../src/ai/routes-van.js' : '../src/ai/routes.js'), '// Made by a search over the rules (tools/find-combos.mjs, tools/train.mjs), not written by hand. first hit -> full energy cells -> [damage, moves; ":8" = wait 8 ticks first].\nexport const ROUTES' + (VAN ? '_VAN' : '') + ' = {\n' + Object.entries(ROUTES).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`).join('\n') + '\n};\n');
    log(`每次開場的後續傷害：原本 ${(before / n).toFixed(0)} → 現在 ${(after / n).toFixed(0)}（深搜上限 ${(ideal / n).toFixed(0)}），新增 ${added} 條連段`);
  }
  for (const w of pool) w.terminate();
}
