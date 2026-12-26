// Opponents that play the way people do: a favourite habit, reactions 15 to 20 ticks late, and combos that sometimes drop.
//   node tools/humans.mjs 20          : the strongest computer against each of them, 20 matches each
//   node tools/humans.mjs 20 跳進來,全能 : only these
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const root = process.env.HEROES || new URL('..', import.meta.url).pathname, of = p => import(root + '/src/' + p);
const { Match, noInput } = await of('core/sim.js'), { lee, tangLee } = await of('chars/leesin.js'), { Brain } = await of('ai/brain.js'), { perform, keys } = await of('ai/hands.js'), { style } = await of('ai/styles.js'), { player } = await of('ai/cpu.js');
// how far it likes to stand, how often it guards when something comes, and what it does from there: [weight, move, least gap, greatest gap]
export const STYLES = {
  '防守反擊': { space: 230, guard: 0.95, calm: 0.75, does: [[3, 'cF', 0, 230], [2, 'D', 0, 170], [1, '22P', 0, 280], [1, '236P', 220, 390]] },
  '跳進來': { space: 260, guard: 0.6, calm: 0.05, does: [[5, 'jump', 150, 420], [3, 'dive', 260, 560], [1, 'D', 0, 170], [1, 'throw', 0, 125]] },
  '丟氣波': { space: 620, guard: 0.7, calm: 0.15, does: [[7, 'Q', 330, 760], [2, 'E', 0, 290], [2, 'R', 0, 260], [2, 'backoff', 0, 380], [1, 'F', 0, 230]] },
  '摔人': { space: 110, guard: 0.6, calm: 0.1, does: [[5, 'throw', 0, 130], [2, 'toss', 0, 130], [2, 'D', 0, 170], [1, 'cF', 0, 230], [2, 'hop', 130, 330]] },
  '全能': { space: 240, guard: 0.8, calm: 0.25, does: [[2, 'D', 0, 170], [2, 'F', 0, 230], [2, 'cF', 0, 230], [1, 'throw', 0, 125], [1, '22P', 0, 280], [2, '236P', 180, 390], [1, '214K', 220, 440], [1, 'jump', 180, 420], [1, 'dive', 280, 560], [1, 'Q', 330, 700], [1, 'E', 0, 290], [1, 'R', 0, 260]] },
  // the same for 汎
  '拉扯': { space: 380, guard: 0.75, calm: 0.1, does: [[7, 'D', 250, 430], [2, '236P', 340, 780], [2, '22P', 200, 540], [2, '214P', 150, 420], [2, 'Qb', 0, 260], [2, 'E', 0, 300], [1, 'F', 0, 230], [1, 'backoff', 0, 300], [1, 'R', 420, 900]] },
  '貼身汎': { space: 230, guard: 0.7, calm: 0.15, does: [[3, 'D', 0, 170], [2, 'F', 0, 230], [2, 'cF', 0, 230], [2, '214K', 0, 200], [2, '236K', 180, 480], [1, 'throw', 0, 125], [1, 'E', 0, 300], [2, 'D', 250, 430], [1, 'jump', 180, 420], [1, 'Qf', 150, 350]] },
  '狂俯衝': { space: 400, guard: 0.6, calm: 0, does: [[1, 'dive', 0, 620]] },
};
export class Human {
  constructor(i, style, seed) { this.i = i; this.S = STYLES[style]; this.s = seed; this.job = null; this.wait = 20; this.late = 15 + seed % 6; this.past = []; this.step = 'f'; }
  rnd() { return (this.s = this.s * 16807 % 2147483647) / 2147483647; }
  // Jumping in: up and forward, then a kick or the dive on the way down.
  *leap(sim, dive) {
    const f = sim.f[this.i], t = sim.f[1 - this.i], d = t.x > f.x ? 1 : -1; for (let n = 0; n < 4; n++) yield keys('fu', d);
    const at = dive ? 14 + this.rnd() * 14 : 0; for (let n = 0; f.y > 0 && n < 90; n++) { if (dive ? n > at : f.vy < 60 && f.y < 210 && Math.abs(t.x - f.x) < 250) break; yield keys('f', d); }
    if (f.y > 0 && !f.stun) { const ok = yield* perform(sim, this.i, dive ? 'v' : this.rnd() < 0.5 ? 'F' : 'D'); if (ok) yield* this.follow(sim, dive ? 'v' : 'D'); }
  }
  // A combo it has practised, which now and then falls apart.
  *follow(sim, act) {
    const f = sim.f[this.i], t = sim.f[1 - this.i]; if (!t.stun && !t.knock && !t.bounce) return;
    const e = Math.max(0, Math.min(5, Math.floor(f.energy + 0.05))), list = style(sim.chars[this.i]).routes[act]?.[e]; if (!list?.length) return;
    for (const s of list[Math.floor(this.rnd() * Math.min(5, list.length))][1].split(' ')) { if (this.rnd() < 0.13) return; const [k, d] = s.split(':'); if (!(yield* perform(sim, this.i, k, +d || 0))) return; }
  }
  *move(sim, act) {
    const d = () => sim.f[1 - this.i].x > sim.f[this.i].x ? 1 : -1;
    if (act === 'jump' || act === 'dive') return yield* this.leap(sim, act === 'dive');
    if (act === 'hop' || act === 'backoff') { const w = act === 'hop' ? 'f' : 'b'; for (const k of [w, w, '', '', w, w]) yield keys(k, d()); for (let n = 0; n < 16; n++) yield keys(w, d()); return; }
    const ok = yield* perform(sim, this.i, act, 0, 2); if (ok && act !== 'throw' && act !== 'toss') yield* this.follow(sim, act);
  }
  think(sim) {
    const f = sim.f[this.i], t = sim.f[1 - this.i], S = this.S, none = noInput(), d = t.x > f.x ? 1 : -1, gap = Math.abs(t.x - f.x);
    if (sim.phase !== 'play') { this.job = null; this.past.length = 0; return none; }
    // what it knows of the other one is this many ticks old
    this.past.push({ act: t.act?.k, art: !!t.act && !t.act.safe, y: t.y, low: t.act?.stance === 'low' || t.act?.trip, open: !!t.stun || !!t.knock, shot: sim.shots.some(s => s.i !== f.i && !s.gone) }); if (this.past.length > this.late) this.past.shift(); const old = this.past[0];
    if (t.act?.k === 'grab' && t.act.caught) return { ...none, D: old.act === 'grab' && !f.prev.D && this.rnd() < 0.3 ? 1 : 0 };
    if (f.stun || f.knock || f.bounce || f.down) { this.job = null; this.wait = 4 + this.rnd() * 10; if (t.combo >= 4 && !sim.freeze && !f.prev.D && sim.canBurst(f) && this.rnd() < 0.03) return { ...none, D: 1, F: 1 }; return keys(this.rnd() < 0.5 ? 'b' : 'bd', d); }
    if (this.job) { const q = this.job.next(); if (!q.done) return q.value; this.job = null; this.wait = 6 + this.rnd() * 16; }
    if (sim.freeze || f.act || f.y > 0) return none;
    const go = act => { this.job = this.move(sim, act); const q = this.job.next(); if (q.done) { this.job = null; return none; } return q.value; };
    // guarded something: hit back if it is still hanging there
    if (this.met && !f.block) { this.met = false; if (t.act && !t.act.safe && gap < 235 && t.y < 140 && this.rnd() < 0.55 + S.calm * 0.4) return go(gap < 170 ? 'D' : 'F'); if (gap < 130 && S.does[0][1] === 'throw') return go('throw'); }
    if (f.block) { this.met = true; return this.held = keys(this.rnd() < 0.08 ? 'b' : this.low ? 'bd' : 'b', d); }
    // something is coming, seen late
    if (old.y > 40 && !old.open && gap < 260 && t.y > 30 && this.rnd() < 0.12) return go(this.rnd() < 0.5 ? '623P' : 'D');
    if ((old.act && old.art && gap < 470 || old.shot) && this.rnd() < S.guard) { if (this.guards !== old.act) { this.guards = old.act; this.low = old.low || this.rnd() < 0.45; } return keys(this.low ? 'bd' : 'b', d); }
    this.guards = null;
    if (--this.wait > 0 || t.down) { if (this.rnd() < 0.07) this.step = this.rnd() < S.calm ? (this.rnd() < 0.5 ? 'b' : 'bd') : gap > S.space + 40 ? 'f' : gap < S.space - 60 ? 'b' : this.rnd() < 0.5 ? 'f' : 'b'; return keys(this.step, d); }
    this.wait = 8 + this.rnd() * 20;
    if (this.rnd() < S.calm) return none;
    const can = S.does.filter(([, k, a, b]) => gap >= a && gap <= b && !f.relock[k] && !(k === 'R' && f.status.hunt) && !(k[0] === 'Q' && f.relock.Q) && f.energy + 1e-6 >= (k === 'Q' && t.status.mark?.by === f.i ? 0 : style(sim.chars[this.i]).need[k] || 0)); let r = this.rnd() * can.reduce((s, x) => s + x[0], 0);
    for (const x of can) if ((r -= x[0]) < 0) return go(x[1]);
    this.step = gap > S.space ? 'f' : 'b'; return keys(this.step, d);
  }
}
const seedOf = g => 101 + g * 7919;
// what the brain was doing when it got hit
const doing = (f, was) => was.y > 40 ? '空中' : was.act ? (was.t < 8 ? '剛出手 ' : '出手中 ') + was.act : was.down ? '起身' : was.combo ? '連段中' : '站著';
function play(style, g, P) {
  const s = g % 2, k = g % 4 < 2 ? lee : tangLee, m = new Match([k, k]), b = P.level === undefined ? new Brain(s, seedOf(g), P) : player(s, P.level, seedOf(g)), h = new Human(1 - s, style, seedOf(g) + 13), r = { win: 0, lose: 0, out: 0, in: 0, by: {} }; let was = {}, open = null;
  while (m.phase !== 'over' && m.tick < 40000) {
    const f = m.f[s], t = m.f[1 - s]; was = { y: f.y, act: f.act?.m || f.act?.k, t: f.act?.t, down: f.down || f.safe > 0, stun: f.stun || f.knock || f.bounce }; const q = []; q[s] = b.think(m); q[1 - s] = h.think(m); m.step(q);
    for (const e of m.events) if (e.type === 'hit') { if (e.i === s) r.out += e.dmg; else { r.in += e.dmg; if (!was.stun) open = (t.act?.m || t.act?.k || '氣波') + ' ← ' + doing(f, was); const o = r.by[open] ||= [0, 0]; if (!was.stun) o[0]++; o[1] += e.dmg; } } m.events = [];
  }
  r.win = m.wins[s]; r.lose = m.wins[1 - s]; return r;
}
if (!isMainThread) { if (workerData?.humans) parentPort.postMessage(workerData.games.map(g => play(workerData.style, g, workerData.P))); }
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const N = +process.argv[2] || 20, only = process.argv[3] && process.argv[3] !== '-' ? process.argv[3].split(',') : Object.keys(STYLES), P = Object.fromEntries((process.argv[4] || '').split(',').filter(Boolean).map(x => x.split('=')).map(([k, v]) => [k, +v])); let all = [0, 0, 0, 0];
  for (const style of only) {
    const got = (await Promise.all([0, 1].map(w => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { humans: 1, style, P, games: Array.from({ length: N }, (_, g) => g).filter(g => (g >> 1) % 2 === w) } }).on('message', ok).on('error', no))))).flat();
    const sum = k => got.reduce((s, r) => s + r[k], 0), by = {}; for (const r of got) for (const k in r.by) { const o = by[k] ||= [0, 0]; o[0] += r.by[k][0]; o[1] += r.by[k][1]; } const n = sum('win') + sum('lose'); all[0] += sum('win'); all[1] += sum('lose'); all[2] += sum('out'); all[3] += sum('in');
    console.log(`${style.padEnd(5, '　')} 回合 ${sum('win')}:${sum('lose')}　${(sum('win') / n * 100).toFixed(0)}%　每回合被扣 ${(sum('in') / n).toFixed(0)}　｜ ` + Object.entries(by).sort((a, b) => b[1][1] - a[1][1]).slice(0, 5).map(([k, v]) => `${k} ×${v[0]} 共${v[1] | 0}`).join('、'));
  }
  console.log(`全部 ${all[0]}:${all[1]}　每回合被扣 ${(all[3] / (all[0] + all[1])).toFixed(0)}`);
}
