// The strongest computer. Before every key it plays the next second forward on a copy of the match and keeps what came out best.
// It reads what you are doing the moment you do it, never fumbles a motion, and after a clean hit it follows combos found by search (routes.js).
// Like everyone else it only presses keys: no extra damage, no extra energy, the same rules.
import { Match, noInput } from '../core/sim.js';
import { right } from '../core/const.js';
import { perform, keys } from './hands.js';
import { style } from './styles.js';
import { TUNED } from './tuned.js';
const STATE = ['f', 'shots', 'freeze', 'phase', 'phaseT', 'time', 'winner', 'wins', 'round', 'tick'];
const copy = o => { if (o === null || typeof o !== 'object') return o; if (Array.isArray(o)) { const r = new Array(o.length); for (let i = 0; i < o.length; i++) r[i] = copy(o[i]); return r; } const r = {}; for (const k in o) r[k] = copy(o[k]); return r; };
// How many ticks may be played ahead per tick, so that it fits into about 6 ms on this machine. Shared, so two of them facing each other think equally hard.
let pace = 0.007; const room = () => Math.max(260, Math.min(1100, 6 / pace));
const clock = () => typeof performance === 'undefined' ? 0 : performance.now();
export class Brain {
  constructor(i, seed = 7, P = null) { this.i = i; this.given = P; this.P = { ...TUNED, ...P }; this.K = this.T = null; this.blind = null; this.s = seed; this.job = null; this.hold = noInput(); this.wall = 0.5; this.duck = 0.5; this.seen = null; this.route = null; this.luck = {}; this.lately = []; this.diver = 0; this.leapt = false; this.quiet = 0; this.killer = ''; this.stir = 0; }
  rnd() { return (this.s = this.s * 16807 % 2147483647) / 2147483647; }
  // Who am I, and who is that over there.
  know(sim) { const K = style(sim.chars[this.i]), T = style(sim.chars[1 - this.i]); if (this.K === K && this.T === T) return; this.K = K; this.T = T; this.P = { ...K.tuned, ...K.versus?.[T.id], ...this.given }; this.diver = this.P.wary; this.route = null; }
  need(k, t) { return k === 'Q' && t.status.mark?.by === this.i ? 0 : this.K.need[k] || 0; }
  locked(f, k) { return f.relock[this.K.lock[k] || k]; }
  // How good a place this is: some like room in front of them, nobody likes the wall behind.
  place(f, t) { const P = this.P; return (P.far ? P.far * Math.max(0, Math.min(1, (Math.abs(t.x - f.x) - 200) / 260)) : 0) - (P.corner && (t.x > f.x ? f.x < 230 : f.x > right() - 230) ? P.corner : 0); }
  // ---- the copy ------------------------------------------------------------
  start(sim) { const m = this.m ||= new Match(sim.chars, sim.opt); m.chars = sim.chars; m.opt = sim.opt; for (const k of STATE) m[k] = copy(sim[k]); m.events = []; return m; }
  tick(m, mine, theirs, log) {
    const both = []; both[this.i] = mine; both[1 - this.i] = theirs; m.step(both); this.spent++;
    for (const e of m.events) { if (e.type === 'hit') { if (e.i === this.i) { log.out += e.dmg; log.hits++; log.last = m.tick; } else { log.in += e.dmg; log.hurt ||= log.n + 1; } } else if (e.type === 'guard') { if (e.i === this.i) log.met = 1; else { log.in += e.dmg; log.held = 1; } } }
    m.events = []; log.n++;
  }
  // What the other one might do meanwhile: just go on as now (0), guard well and strike back at anything left hanging (1), or hit back at once (2).
  other(m, solid, low, n) {
    if (solid === 3) { const t = m.f[1 - this.i], d = m.f[this.i].x > t.x ? 1 : -1; if (n < this.late || t.act) return noInput(); return n < this.late + 3 ? this.bold ? keys(['f', 'd', 'fdD'][n - this.late], d) : keys('fDF', d) : keys('b', d); }
    const t = m.f[1 - this.i], f = m.f[this.i]; if (solid === 2) { if (n >= this.late && n < this.late + 3 && !t.act) { const d = f.x > t.x ? 1 : -1, g = Math.abs(f.x - t.x); return f.y > 40 && g < 260 ? keys(['f', 'd', 'fdD'][n - this.late], d) : n > this.late ? keys('b', d) : keys(g < 172 ? 'D' : 'F', d); } if (n < this.late) return noInput(); }
    if (!solid) return { ...noInput(), l: t.in?.l, r: t.in?.r, d: t.in?.d };
    const gap = Math.abs(f.x - t.x), open = f.act && !f.act.safe && !t.act && !t.block && (f.act.hit || f.act.met || f.act.t > 14) && f.y < 120;
    if (open && gap < 225) return keys(gap < 170 ? 'D' : 'F', t.f);
    return keys(low ? 'bd' : 'b', f.x > t.x ? 1 : -1);
  }
  // Plays one idea forward and puts a number on it.
  value(sim, act, solid, low, span = 72) {
    const m = this.start(sim), log = { out: 0, in: 0, hits: 0, n: 0 }, stay = act === 'high' || act === 'low' || act === 'none', g = stay ? null : perform(m, this.i, act); let back = typeof solid === 'string' ? perform(m, 1 - this.i, solid.split(':')[0], +solid.split(':')[1] || Math.round(this.P.lag)) : null;
    let done = false, rest = 0;
    while (log.n < span) {
      const f = m.f[this.i], away = m.f[1 - this.i].x > f.x ? -1 : 1; let k;
      if (g && !done) { const q = g.next(); if (q.done) { done = true; if (q.value) break; } else k = q.value; }
      k ||= act === 'none' ? noInput() : keys(act === 'low' ? 'fd' : 'f', away);
      let re; if (back) { const q = back.next(); if (q.done) back = null; else re = q.value; }
      this.tick(m, k, re || this.other(m, typeof solid === 'string' ? 1 : solid, low, log.n), log);
      if (log.hurt) break; if (log.hits && !g) break;
      if ((done || stay) && !f.act && ++rest > (stay ? 40 : 10)) break;
      if (m.phase !== 'play') break;
    }
    if (m.phase === 'end') return m.winner === this.i ? 5000 : -5000;
    const P = this.P; let v = log.out - log.in * P.hurt; const f = m.f[this.i], t = m.f[1 - this.i], e = Math.max(0, Math.min(5, Math.floor(f.energy + 0.05)));
    if (log.hits && !log.hurt && act !== 'throw' && act !== 'toss') v += (this.worth(act, e) || 0) * (t.spent ? 0 : P.worth); else if (log.hits) v += 45;
    if (log.hurt) v -= P.fear; if (log.met && !log.hits) v -= P.met;
    if (P.far || P.corner) v += this.place(f, t) - this.place(sim.f[this.i], sim.f[1 - this.i]);
    return v - (this.K.need[act] || 0) * P.cost;
  }
  // The other one sees it coming and gives the answer that hurts most.
  worst(sim, act, low, best, top = -1e9, c = 1) {
    const f = sim.f[this.i], t = sim.f[1 - this.i], gap = Math.abs(f.x - t.x); let v = best; const lost = () => this.P.cut && best * (1 - c) + v * c <= top;      // no need to think on once it cannot be the best any more
    const sky = this.P.sky * this.diver; if (t.y > 40 && sky > 0.15 && !t.act) { for (const r of ['v:2', 'v:9', 'F:4', 'D:4']) { if (gap > (r[0] === 'v' ? 420 : 260) || this.spent > this.room * 1.5) continue; v = Math.min(v, this.value(sim, act, r, low, Math.round(this.P.span))); } return best * (1 - sky) + v * sky; }      // someone coming down can dive or kick at any moment
    // The answer that spoiled the last idea is tried first: it often spoils this one too, and then the rest need not be looked at.
    const T = this.T, list = T.quick.slice(0, Math.round(this.P.snap)).concat(T.replies.slice(0, Math.round(this.P.replies))); if (this.killer) list.unshift(this.killer);
    for (let j = 0; j < list.length; j++) {
      const r = list[j], k = r.split(':')[0]; if (j && r === this.killer) continue; if (lost() || this.spent > this.room * 1.5) break;
      if (k === 'R' ? t.energy < 2 || t.relock.R || gap > 330 : gap > T.reach[k] + 60 || (k === 'A' ? 2.5 : 0) > t.energy) continue;
      const x = this.value(sim, act, r, low, Math.round(this.P.span)); if (x < v) { v = x; this.killer = r; }
    }
    return v;
  }
  // Getting out of the way is only half of it: what waits where I come out, once the other one can move again?
  after(sim, act, best) { const f = sim.f[this.i], t = sim.f[1 - this.i], gap = Math.abs(f.x - t.x); let v = best; for (const r of act === 'u' ? ['623P:14', 'R:10', 'F:16'] : ['236P:14', '22P:14', 'D:20', 'R:12', '236P:20']) { if (this.spent > this.room * 1.5) break; if (r[0] === 'R' && (t.energy < 2 || t.relock.R)) continue; if (gap > 520) continue; v = Math.min(v, this.value(sim, act, r, false, 60)); } return v; }
  shun(line) { return !!this.P.x623P && line.includes('623P'); }
  worth(act, e) { const r = this.K.routes[act]?.[e]; return r?.length ? r[0][0] : 0; }
  // ---- after a clean hit ---------------------------------------------------
  // One combo per tick of the pause is tried out on the copy, from exactly here; the best that really works is kept.
  try(sim, line) {
    const m = this.start(sim), log = { out: 0, in: 0, hits: 0, n: 0 }, hp = m.f[1 - this.i].hp; let n = 0;
    while (n++ < 260) { const f = m.f[this.i], big = f.act && 'AB'.includes(f.act.k) && f.act.step !== 'rest'; if (!m.freeze && !big) break; this.tick(m, noInput(), noInput(), log); }
    let done = 0;
    for (const s of line.split(' ')) {
      const [act, d] = s.split(':'), g = perform(m, this.i, act, +d || 0), before = log.hits; let ok = false, free = false;
      if (m.f[this.i].energy + 1e-6 < this.need(act, m.f[1 - this.i])) break;
      for (;;) { const q = g.next(); if (q.done) { ok = q.value; break; } this.tick(m, q.value, noInput(), log); const t = m.f[1 - this.i]; if (log.hits === before && !m.freeze && !t.stun && !t.knock && !t.bounce && !t.held && !t.down) { free = true; break; } if (m.phase !== 'play') { ok = true; break; } if (log.n > 1500) break; }
      if (!ok || free) break; done++; if (m.phase !== 'play') break;
    }
    return { dmg: log.out, steps: line.split(' ').slice(0, done), kill: log.out >= hp, used: sim.f[this.i].energy - m.f[this.i].energy };
  }
  pick(sim, act) {
    if (this.route?.act !== act) {
      const e = Math.max(0, Math.min(5, Math.floor(sim.f[this.i].energy + 0.05))), list = []; for (let n = e; n >= Math.max(0, e - 1); n--) for (const r of this.K.routes[act]?.[n] || []) if (!this.shun(r[1])) list.push(r[1]);
      this.route = { act, list, best: null };
    }
    const r = this.route, line = r.list.shift(); if (!line) return;
    const got = this.try(sim, line); if (!got.steps.length) return;
    const score = got.kill ? 1e4 - got.used * 100 - got.steps.length : got.dmg - got.used * this.P.thrift; if (!r.best || score > r.best.score) r.best = { score, steps: got.steps };
  }
  // The other one is still reeling or in the air and nothing is planned: whatever reaches from here, and the best that follows it.
  extend(sim) {
    const f = sim.f[this.i], t = sim.f[1 - this.i], e = Math.max(0, Math.min(5, Math.floor(f.energy + 0.05))), list = [];
    for (const k of f.y > 0 ? this.K.air : this.K.acts) {
      if (this.spent > this.room && list.length) break; if (this.P['x' + k]) continue;
      if (this.locked(f, k) || f.energy + 1e-6 < this.need(k, t) || /^\d/.test(k) && k !== '22P' && f.seen[k] || k === 'u' && !sim.chasable(t)) continue;
      const got = this.try(sim, k); if (got.steps.length) list.push({ k, got, v: got.kill ? 1e4 : got.dmg + (k === 'u' ? this.P.lift : this.P.next * this.worth(k, e)) - got.used * 14 });
    }
    if (!list.length) return null; list.sort((a, b) => b.v - a.v); let best = null;
    for (const { k, got } of list.slice(0, 4)) {
      if (best && this.spent > this.room * 1.6) break;
      const tries = [got]; for (const r of (this.K.routes[k]?.[e] || []).slice(0, 3)) if (!this.shun(r[1])) tries.push(this.try(sim, k + ' ' + r[1])); if (k === 'u') for (const s of this.K.ends) tries.push(this.try(sim, s));
      for (const g of tries.filter(g => g.steps.length)) { const v = g.kill ? 1e4 - g.used * 100 : g.dmg - g.used * 14; if (!best || v > best.v) best = { v, steps: g.steps }; }
    }
    return best.steps;
  }
  *walk(sim, steps) { for (const s of steps) { const [k, d] = s.split(':'), t = sim.f[1 - this.i]; if (!t.stun && !t.knock && !t.bounce) return; if (!(yield* perform(sim, this.i, k, +d || 0))) return; } }
  *plan(sim, act) {
    this.route = null; let ok = yield* perform(sim, this.i, act, 0, 1, true); if (!ok) return;
    let n = 0; while (!this.route?.best && this.route?.list.length !== 0 && n++ < 6) this.pick(sim, act);
    const steps = this.route?.best?.steps || []; this.route = null;
    yield* this.walk(sim, steps);
  }
  go(sim, act) { this.job = this.plan(sim, act); this.act = this.trial = act; this.from = this.mark(sim); const q = this.job.next(); if (q.done) { this.job = null; return noInput(); } return q.value; }
  // Whatever keeps failing against this opponent is trusted less, and nothing is done over and over.
  learn(good) { const k = this.trial; if (!k) return; this.luck[k] = Math.max(0.3, Math.min(1.25, (this.luck[k] ?? 1) * (good ? this.P.good : this.P.bad))); this.lately.push(k); if (this.lately.length > 5) this.lately.shift(); this.trial = null; }
  trust(v, k) { return v > 0 ? v * (this.luck[k] ?? 1) - this.P.repeat * this.lately.filter(x => x === k).length : v; }
  mark(sim) { const f = sim.f[this.i]; return f.chain + '|' + f.began; }
  // ---- every tick ----------------------------------------------------------
  think(sim) {
    const f = sim.f[this.i], t = sim.f[1 - this.i], none = noInput(), toward = t.x > f.x ? 1 : -1, gap = Math.abs(t.x - f.x);
    if (sim.phase !== 'play') { this.job = null; this.stir = sim.tick; this.from0 = sim.tick + Math.floor(this.rnd() * 14); return none; }
    if (sim.tick < this.from0 && !t.act) return none;                  // both would otherwise open on the very same tick
    this.know(sim); const began = clock(), P = this.P; this.spent = 0; this.room = room(); try { return this.decide(sim, f, t, none, toward, gap, P); } finally { const ms = clock() - began; if (this.spent > 150 && ms > 0.3) pace += (Math.min(0.05, ms / this.spent) - pace) * 0.05; }
  }
  decide(sim, f, t, none, toward, gap, P) {
    // Does this one like to come from above? Every jump that ends in a kick or a dive says yes, every empty one says no.
    if (t.y > 40 && !t.knock && !t.bounce && !t.stun && t.combo === 0 && f.stun === 0 && !f.knock) { if (!this.leapt) { this.leapt = 'empty'; } if (this.leapt === 'empty' && t.act && (t.act.k === 'dive' || t.act.stance === 'air')) { this.leapt = 'hit'; this.diver += (1 - this.diver) * 0.5; } } else if (t.y <= 0) { if (this.leapt === 'empty') this.diver *= 0.85; this.leapt = false; }
    if (f.stun || f.knock || t.stun || t.knock || f.down || t.down) this.stir = sim.tick;
    if (t.act?.k === 'grab' && t.act.caught) { this.job = null; return { ...none, D: f.prev.D ? 0 : 1 }; }
    if (this.job && this.mark(sim) !== this.from) this.learn(true);
    if (sim.tick % 240 === 0) for (const k in this.luck) this.luck[k] += (1 - this.luck[k]) * 0.2;
    if (f.stun || f.knock || f.bounce || f.down) {
      if (this.job) this.learn(false); this.job = null; this.hold = none;
      return !sim.freeze && t.combo >= this.P.burst && sim.canBurst(f) && !f.prev.D ? { ...none, D: 1, F: 1 } : keys('b', toward);
    }
    if (this.job) {
      if (sim.freeze && !this.route?.done && this.mark(sim) !== this.from && !(this.route && !this.route.list.length) && (t.stun || t.knock || t.bounce) && (this.K.routes[this.act] || this.act in this.K.reach) && !this.busy) this.pick(sim, this.act);
      const loose = this.K.shots.includes(this.act) && !f.act && !f.want && !t.stun && !t.knock && !t.bounce && this.mark(sim) === this.from && sim.shots.some(s => s.i === f.i && !s.gone);      // the wave is on its way: no need to watch it fly
      const q = loose ? { done: true } : this.job.next(); if (!q.done) return q.value; this.job = null; if (!loose) { this.learn(false); this.quiet = sim.tick + Math.round(P.after); }
    }
    if (sim.freeze || f.act) return this.hold;
    if ((t.stun || t.knock || t.bounce) && !t.spent && !t.down && t.hp > 0) {
      const steps = this.extend(sim); if (steps) { this.job = this.walk(sim, steps); this.trial = null; const q = this.job.next(); if (!q.done) return q.value; this.job = null; }
    }
    // In the air there is no guard. If something is coming, get out of its way or hit first.
    if (f.y > 0 && P.wings && t.act && this.gone !== t.act) {
      const stay = this.value(sim, 'none', false, false, 34); if (stay < 0) { this.gone = t.act; let best = null, top = stay + 20; for (const k of this.K.wings) { if (f.energy + 1e-6 < (this.K.need[k] || 0) || f.relock[k] || 'DF'.includes(k) && (f.string[k] || 0) > 1) continue; const v = this.value(sim, k, false, false, 50); if (v > top) { top = v; best = k; } } if (best) return this.go(sim, best); }
    }
    if (f.y > 0) { if (f.vy < 260 && gap < 235 && t.y < 150 && !t.down && this.air !== f.landAt) { this.air = f.landAt; return this.go(sim, 'F'); } return none; }
    // The habits of this opponent: does what I throw out get guarded, and guarded low?
    if (t.block && !this.was) { this.wall += (1 - this.wall) * 0.12; this.duck += ((t.crouch ? 1 : 0) - this.duck) * 0.2; } if (t.stun && !this.was) this.wall *= 0.93; this.was = t.block || t.stun;
    const can = k => f.energy + 1e-6 >= this.need(k, t) && !this.locked(f, k);
    // Someone who cannot be seen: guess. Hold the guard, get away, or swing at where they might be.
    if (t.status.hide) { this.unseen = sim.tick + 9; }
    if (sim.tick < (this.unseen || 0)) { const B = this.blind; if (!B || sim.tick >= B.until) { const r = this.rnd(); this.blind = { until: sim.tick + 12 + Math.floor(this.rnd() * 16), k: r < 0.45 ? 'b' : r < 0.72 ? 'bd' : r < 0.86 ? 'hit' : 'fu' }; if (this.blind.k === 'hit') { this.blind.k = 'b'; const go = ['22P', 'cF', '623P'].filter(can); if (go.length) return this.go(sim, go[Math.floor(this.rnd() * go.length)]); } } return this.hold = keys(this.blind.k, f.face); } this.blind = null;
    // ---- is something about to land?
    const danger = this.value(sim, 'none', false, false, Math.round(P.sight));
    if (danger < 0) {
      let best = 'high', top = this.value(sim, 'high', false, false, 46); const low = this.value(sim, 'low', false, false, 46); if (low > top) { best = 'low'; top = low; }
      if (this.seen !== t.act) { this.seen = t.act; for (const k of this.K.dodge) { if (!can(k) || this.spent > this.room) continue; let v = this.value(sim, k, false, false, 56); if (P.flee && (k === 'roll' || k === 'u' || k === 'back' || k === 'Qf' || k === 'Qb') && v > top + P.parry) v = v * (1 - P.flee) + this.after(sim, k, v) * P.flee; v = v - (k === 'u' && t.energy >= 2 && !t.relock.R ? P.fall : 0) + (P['!' + k] || 0); if (v > top + P.parry) { top = v; best = k; } } }
      if (best === 'high' || best === 'low') return this.hold = keys(best === 'low' ? 'bd' : 'b', toward);
      return this.go(sim, best);
    }
    this.seen = null;
    // ---- is there something to take?
    // Nobody has landed anything for a while: take more risks, all the more when behind. Two of them would otherwise wait for each other for ever.
    const bold = P.bore ? Math.max(0, Math.min(1, (sim.tick - this.stir - 60) / P.bore)) * (f.hp < t.hp ? 1 : 0.7) * P.dare : 0;
    const lying = t.down > 0 || t.safe > P.rise, busy = t.act || t.y > 0; let best = null, top = busy ? P.busy : (P.eager * (1 - bold)) + P.vary * this.rnd() - (t.energy < 2 || t.relock.burst ? P.press : 0);
    if (!lying && (busy || sim.tick >= this.quiet)) {
      const all = !busy && P.every > 1 && (sim.tick + this.i) % Math.round(P.every) ? [] : Object.keys(this.K.reach).filter(k => can(k) && gap < this.K.reach[k] + (t.y > 0 ? 60 : 0) && (k !== 'A' && k !== 'B' || busy)), n = busy ? 9 : P.looks, low = this.rnd() < this.duck;
      for (let j = 0; j < n && all.length && this.spent < this.room; j++) {
        const k = all.splice(Math.floor(this.rnd() * all.length), 1)[0], a = this.value(sim, k, 0, low), b = this.value(sim, k, 1, low), x = busy || (this.late = Math.round(P.late + this.rnd() * P.lateVary)) && (this.bold = this.rnd() < 0.5, this.value(sim, k, this.rnd() < P.wild ? 3 : 2, low)), v = busy ? a * 0.2 + b * 0.8 : (a * (1 - this.wall) + b * this.wall) * (1 - P.poke) + x * P.poke; let w = this.trust(v, k) + (P['+' + k] || 0); { const c = busy ? P.sure : P.caution * (1 - bold); if (w > top && c) w = w * (1 - c) + this.worst(sim, k, low, w, top, c) * c; } if (w > top) { top = w; best = k; }
      }
    }
    if (best) return this.go(sim, best);
    // The hunt pays off later than it can look ahead, so it is a habit: when there is room for it and energy left over.
    if (P.hunt && !busy && can('R') && !f.status.hunt && f.energy >= 2.5 && (lying || gap > 430) && this.rnd() < P.hunt * 0.05) return this.go(sim, 'R');
    if (P.hunt && f.status.hunt && !busy && can('Qf') && !lying && gap > 200 && this.rnd() < P.hunt * 0.03) return this.go(sim, this.rnd() < 0.65 ? 'Qf' : 'Qb');
    if (P.hunt && !busy && f.reload > 20 && can('Qb') && f.energy >= 1.5 && gap < 420 && this.rnd() < 0.08) return this.go(sim, 'Qb');
    // A bolt that is guarded still holds them where they are. It is let go whenever nothing bad can come of it.
    if (P.shoot && !busy && !lying && gap > 270 && gap < 680 && this.rnd() < P.shoot) { const r = this.rnd(), k = !f.reload && gap < 430 && r < 0.85 ? 'D' : gap > 430 && r < 0.3 ? '236P' : ''; if (k && this.worst(sim, k, false, 40) > -30) return this.go(sim, k); }
    // Too close for a hunter: out backwards, or through them when the wall is near.
    if (P.keep && !busy && !lying && gap < 330 && (t.energy < 2 || t.relock.R) && this.rnd() < P.keep) { const wall = toward > 0 ? f.x < 330 : f.x > right() - 330, k = wall ? (can('Qf') && f.energy >= 1 ? 'Qf' : 'roll') : gap > 200 || !can('Qb') ? 'back' : 'Qb'; if (can(k === 'back' ? 'roll' : k) && this.worst(sim, k, false, 40) > -30 && this.after(sim, k, 40) > -30) return this.go(sim, k); }
    // ---- nothing yet: stand where the other one cannot reach and I nearly can
    if (sim.tick % 9 === 0 || !this.step) { const r = this.rnd(), want = lying ? P.meaty : P.space; this.step = gap > this.K.run ? 'run' : gap > want + 40 ? (r < P.chase ? 'run' : 'f') : gap < want - 50 && !lying ? (r < P.back ? 'b' : 'f') : r < 0.45 ? 'f' : r < 0.8 ? 'b' : 'bd'; if (gap > 330 && r > 0.9 && !lying && (P.hop || t.energy < 2)) this.step = 'fu'; }
    if (this.step === 'run') { const c = sim.tick % 60; if (f.run) return this.hold = keys('f', toward); return this.hold = c % 6 < 2 || c % 6 > 3 ? keys('f', toward) : none; }
    const s = this.step; if (s === 'fu') this.step = ''; return this.hold = keys(s, toward);
  }
}
