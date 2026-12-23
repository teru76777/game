// Computer player. It only sees the same state a person sees, a few ticks late, and answers with key presses.
import { noInput } from '../core/sim.js';
import { secs, MAP } from '../core/const.js';
const LEVEL = [
  { name: '新手', react: 30, think: 26, dodge: 0.15, skill: 0.35, combo: 0.15 },
  { name: '標準', react: 20, think: 15, dodge: 0.42, skill: 0.6, combo: 0.55 },
  { name: '高手', react: 13, think: 8, dodge: 0.72, skill: 0.85, combo: 0.9 },
];
export const levels = LEVEL.map(l => l.name);
export class Cpu {
  constructor(i, level = 1, seed = 11) { this.i = i; this.L = LEVEL[level]; this.s = seed; this.out = noInput(); this.wait = 0; this.queue = []; this.seen = {}; this.move = 0; this.low = 0; this.habit = { D: 0, F: 0, Q: 0 }; }
  rnd() { return (this.s = this.s * 16807 % 2147483647) / 2147483647; }
  chance(p) { return this.rnd() < p; }
  tap(k, dir = 0, after = 0) { this.queue.push({ k, dir, t: after }); }
  think(sim) {
    const f = sim.f[this.i], t = sim.foe(f), o = noInput(), L = this.L, kit = sim.def(f), d = kit.data;
    const gap = sim.gap(f), to = t.x > f.x ? 1 : -1, marked = t.status.mark?.by === f.i;
    // Things worth reacting to, noticed after a human-sized delay.
    const shot = sim.shots.find(s => s.i !== f.i), foeAct = t.act;
    for (const [k, on] of [['shot', !!shot], ['slam', foeAct?.k === 'E'], ['punch', foeAct?.k === 'D' && gap < 270]]) this.seen[k] = on ? (this.seen[k] || 0) + 1 : 0;
    if (foeAct && foeAct !== this.lastAct && foeAct.k in this.habit) this.habit[foeAct.k] = Math.min(6, this.habit[foeAct.k] + 1);
    this.lastAct = foeAct;
    if (sim.tick % 90 === 0) for (const k in this.habit) this.habit[k] *= 0.8;
    // The more often a trick is repeated, the better the computer gets at answering it.
    const ready = (k, h) => this.seen[k] === Math.max(6, L.react - Math.round(h * 2));
    if (ready('shot', this.habit.Q) && this.chance(L.dodge + this.habit.Q * 0.08) && Math.abs(shot.x - f.x) < 900) o.u = 1;
    if (ready('slam', 0) && gap < 470 && this.chance(L.dodge)) o.u = 1;
    if (ready('punch', this.habit.D) && this.chance(L.dodge * 0.6 + this.habit.D * 0.07)) this.low = 20;
    if (this.low) { this.low--; o.d = 1; }

    if (--this.wait <= 0 && !this.queue.length && sim.phase === 'play') {
      this.wait = L.think + Math.floor(this.rnd() * L.think); this.move = 0;
      const skill = d?.Q && this.chance(L.skill), e = f.energy;
      if (marked && d?.Q2 && gap <= d.Q2.range) {
        if (gap < 520 && e >= 3 && this.chance(L.combo) && !f.relock.W) { this.tap('W', to); this.tap('R', 0, 6); this.tap('Q', 0, 34); }
        else if (t.status.mark.t < 70 || this.chance(0.5)) { this.tap('Q'); if (e >= 1) this.tap('E', 0, 12); this.tap('D', 0, 40); }
      } else if (d?.W && skill && e >= 3 && !f.relock.W && gap > 290 && gap < 750 && !t.down && this.chance(0.4)) { this.tap('W', to); if (this.chance(L.combo)) this.tap('R', 0, 4); }
      else if (skill && e >= 2 && gap > 350 && gap < d.Q.range * 0.85 && !t.down) this.tap('Q');
      else if (skill && e >= d.R.cost && gap < d.R.range && (t.hp < d.R.damage * 1.2 || this.chance(0.3)) && !t.down) this.tap('R');
      else if (skill && e >= 2 && gap < d.E.range * 0.8 && t.y < 40 && !t.status.slow) this.tap('E');
      else if (gap < 180 && f.hp < t.hp && e >= 2 && skill && this.chance(0.12) && !f.relock.W) this.tap('W', -to);
      else if (gap < kit.normals.D.range - 8 && !t.down) this.tap(t.crouch || this.chance(0.45) ? 'F' : 'D');
      else if (gap < kit.normals.F.range - 8 && !t.down) this.tap('F');
            else this.move = gap > kit.normals.F.range - 6 ? to : this.chance(0.4) ? -to : to;
      if (t.down && gap < 310) this.move = -to;
      if ((f.x < 160 || f.x > MAP - 160) && gap < 290 && this.chance(0.3)) { o.u = 1; this.move = to; }
    }
    if (this.move > 0) o.r = 1; else if (this.move < 0) o.l = 1;
    const q = this.queue[0];
    if (q && (q.t-- <= 0)) { o[q.k] = 1; if (q.dir) { o.l = q.dir < 0 ? 1 : 0; o.r = q.dir > 0 ? 1 : 0; } this.queue.shift(); }
    if (f.stun || f.knock) this.queue.length = 0;
    return o;
  }
}
// Practice partners that do one thing over and over.
export const drills = {
  stand: { name: '站著', go: () => noInput() },
  crouch: { name: '蹲著', go: () => ({ ...noInput(), d: 1 }) },
  jump: { name: '一直跳', go: sim => ({ ...noInput(), u: sim.tick % 70 < 3 ? 1 : 0 }) },
  walk: { name: '左右走', go: sim => ({ ...noInput(), [sim.tick % 240 < 120 ? 'l' : 'r']: 1 }) },
  punch: { name: '一直出拳', go: sim => ({ ...noInput(), D: sim.tick % 40 < 2 ? 1 : 0 }) },
};
