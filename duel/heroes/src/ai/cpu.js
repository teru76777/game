// Computer player. It only sees the same state a person sees, a few ticks late, and answers with key presses.
import { noInput } from '../core/sim.js';
import { secs, right } from '../core/const.js';
import { Brain } from './brain.js';
const LEVEL = [
  { name: '初階', react: 38, think: 46, guard: 0.1, dodge: 0.08, skill: 0.3, combo: 0.06 },
  { name: '中階', react: 19, think: 16, guard: 0.42, dodge: 0.42, skill: 0.62, combo: 0.52 },
  { name: '高階', react: 11, think: 6, guard: 0.78, dodge: 0.8, skill: 0.9, combo: 0.95 },
];
export const levels = [...LEVEL.map(l => l.name), '究極'];
// Whoever plays this side: the last level is another kind of player altogether.
export const player = (i, level, seed) => level >= LEVEL.length ? new Brain(i, seed) : new Cpu(i, level, seed);
const SHORT = { '236P': ['236', 'D'], '236K': ['236', 'F'], '214P': ['214', 'D'], '214K': ['214', 'F'], '623P': ['623', 'D'], '22P': ['252', 'D'], A: ['236236', 'D'], B: ['236214', 'D'] };
export class Cpu {
  constructor(i, level = 1, seed = 11) { this.i = i; this.L = LEVEL[level]; this.rest = [0.7, 0.9, 2.6][level]; this.s = seed; this.wait = 0; this.queue = []; this.seen = {}; this.plan = null; this.habit = { D: 0, F: 0, Q: 0, '236P': 0, '236K': 0, '214P': 0, '214K': 0, '22P': 0, dive: 0, bolt: 0 }; this.turtle = 0; this.last = ''; }
  rnd() { return (this.s = this.s * 16807 % 2147483647) / 2147483647; }
  chance(p) { return this.rnd() < p; }
  tap(k, dir = 0, after = 0, low = 0) { this.queue.push({ k, dir, t: after, low }); }
  // A plan is something held over time: walk, run, hop, guard, jump in.
  start(kind, dir, t, low = 0) { this.plan = { kind, dir, t, n: 0, low }; }
  // It rolls the real motion, two ticks per direction, just like a hand would.
  roll(name, dir) { const [seq, k] = SHORT[name]; this.queue.length = 0; this.plan = { kind: 'motion', dir, seq, k, t: seq.length * 2, n: 0 }; }
  // 汎, after something landed: what goes on from there.
  follow(sim, f, t, gap, m, full, big) {
    const L = this.L, e = f.energy, near = gap < 200, up = !!(t.knock || t.bounce); this.queue.length = 0; if (!this.chance(L.combo)) return;
    if (m === '214K') this.tap('u', 0, 4);
    else if (f.y > 0) { if (f.act?.k === 'dive') return; this.tap(m === 'jD' || (f.string.D || 0) > 1 ? 'F' : 'D', 0, 5); }
    else if (m === '214P') this.tap('D', 0, 4);
    else if (t.status.pin || m === 'E') { if (t.status.pin && full && this.chance(0.5)) this.roll(big(), f.face); else if (t.x < 330 || t.x > right() - 330) this.roll('236K', f.face); }
    else if (m === '236K') this.tap('D', 0, 4);
    else if (near && (m === 'D' || m === 'cD')) this.tap('F', 0, 3);
    else if (near && m === 'F') { const r = this.rnd(); if (full && r < 0.4) this.roll(big(), f.face); else if (e >= 1 && !f.relock.E && r < 0.6) this.tap('E', 0, 2); else this.roll('214K', f.face); }
    else if (m === 'bolt' || m === '22P' || m === '236P') { if (f.reload > 14 && e >= 0.5 && !f.relock.Q && this.chance(0.5)) this.tap('Q', -Math.sign(t.x - f.x), 2); else if (!up && gap > 200 && gap < 480 && this.chance(0.3)) this.roll('236K', f.face); else this.tap('D', 0, 3); }
  }
  // 汎, with nothing going on: keep them at the end of the arrows, and get out when they are close.
  hunt(sim, f, t, gap, to, full, big) {
    const L = this.L, N = sim.def(f).normals, e = f.energy, skill = this.chance(L.skill), r = this.rnd(), roll = e >= 0.5 && !f.relock.Q, wall = to > 0 ? f.x < 220 : f.x > right() - 220; this.wait = Math.round(L.think * this.rest * (0.6 + this.rnd()));      // shooting is easier than getting in, so the quick one takes its time and the slow one does not
    if (t.down) { if (skill && e >= 3 && !f.status.hunt && this.chance(0.5)) this.tap('R'); else if (gap < 330) this.start(this.chance(0.5) ? 'hop' : 'walk', -to, 18); else if (gap > 560) this.start('walk', to, 14); return; }
    if (full && gap < 660 && t.y < 40 && (t.act && !t.act.safe || this.chance(0.1)) && this.chance(0.5)) return this.roll(big(), to);
    if (skill && f.status.hunt && roll && gap > 170 && r < 0.3) return this.tap('Q', this.chance(0.6) ? to : -to);
    if (gap < 210) {
      if (skill && e >= 1 && !f.relock.E && r < 0.17) this.tap('E'); else if (skill && roll && r < 0.32) this.tap('Q', wall ? to : -to); else if (gap < 125 && r < 0.38) this.tap('D', this.chance(0.7) ? to : -to);
      else if (r < 0.46) this.roll('214K', to); else if (r < 0.6 && gap < N.D.range - 6) this.tap('D'); else if (r < 0.7) this.tap('F', 0, 0, this.chance(0.4) ? 1 : 0); else if (r < 0.78 && wall) this.tap('DF', to); else if (r < 0.9) this.start('hop', -to, 8); else this.start('guard', -to, 14 + this.rnd() * 18, this.chance(0.6) ? 1 : 0);
    } else if (gap < 690) {
      if (skill && e >= 3 && !f.status.hunt && gap > 400 && r < 0.12) this.tap('R'); else if (t.y > 60 && gap < 330 && this.chance(L.dodge)) this.roll('623P', to);
      else if (f.reload > 8) { if (skill && roll && r < 0.4) this.tap('Q', wall || gap > 520 ? to : -to); else this.start('walk', wall ? to : -to, 14); }
      else if (r < 0.52 && gap < 430) this.tap('D', 0, 0, this.chance(0.15) ? 1 : 0); else if (gap > 430 && r < 0.4) this.start('walk', to, 12); else if (r < 0.62 && gap > 300) this.roll('236P', to); else if (r < 0.71 && gap < 540) this.roll('22P', to); else if (r < 0.77 && gap < 460) this.roll('214P', to); else if (r < 0.83 && gap < 470) this.roll('236K', to);
      else if (r < 0.9) this.start('jump', this.chance(0.5) ? -to : to, 44); else this.start('walk', gap < 320 && !wall ? -to : to, 14);
    } else this.start('walk', to, 16);
  }
  think(sim) {
    const f = sim.f[this.i], t = sim.foe(f), o = noInput(), L = this.L, kit = sim.def(f), d = kit.data, N = kit.normals;
    if (sim.phase !== 'play') { this.queue.length = 0; this.plan = null; return o; }
    const his = kit.id === 'van', lost = !!t.status.hide, gap = sim.gap(f), to = lost ? f.face : t.x > f.x ? 1 : -1, e = f.energy, marked = d.Q2 && t.status.mark?.by === f.i, open = t.stun || t.knock || t.bounce, act = t.act;
    const hold = dir => { if (dir > 0) o.r = 1; else if (dir < 0) o.l = 1; };
    // ---- noticing things, a human-sized delay late
    const shot = sim.shots.find(s => s.i !== f.i && !s.gone), near = shot && Math.abs(shot.x - f.x);
    for (const [k, on] of [['shot', !!shot || act?.k === 'bolt'], ['slam', act?.k === 'E' && gap < 350], ['air', t.y > 30 && gap < 380 + Math.min(3, this.habit.dive) * 45 && !t.knock && !t.bounce], ['poke', !!act?.soft && gap < 260], ['over', act?.k === '214K' && gap < 430], ['super', act?.k === 'A' || act?.k === 'B'], ['roll', act?.k === 'roll']]) this.seen[k] = on ? (this.seen[k] || 0) + 1 : 0;
    if (act && act !== this.lastAct && act.k in this.habit) this.habit[act.k] = Math.min(6, this.habit[act.k] + 1);
    this.lastAct = act;
    if (t.block === 1) this.turtle = Math.min(1, this.turtle + 0.12);
    if (sim.tick % 540 === 1) this.save = d.A && this.chance(0.4);        // sometimes it holds back for the full bar
    if (sim.tick % 90 === 0) { for (const k in this.habit) this.habit[k] *= 0.8; this.turtle *= 0.85; }
    // The more a trick is repeated, the better the computer gets at answering it.
    const ready = (k, h = 0) => this.seen[k] === Math.max(6, L.react - Math.round(h * 2)), free = !f.act && !f.stun && f.y <= 0;
    const guard = (n, low = 0) => { this.queue.length = 0; this.start('guard', -to, n, low); };
    // It cannot see through the dark either: it holds its guard, or gets away from where it last saw him.
    if (lost && free) { if (!this.plan && --this.wait <= 0) { this.wait = 10 + L.react * 0.5; if (this.chance(0.25 + L.guard * 0.6)) this.start('guard', -to, 18 + this.rnd() * 20, this.chance(0.45) ? 1 : 0); else if (this.chance(0.4)) this.tap('F', 0, 0, this.chance(0.5) ? 1 : 0); else this.start(this.chance(0.5) ? 'jump' : 'hop', -to, 40); } }
    else if (free) {
      const many = Math.max(this.habit.Q, this.habit.bolt * 0.6); if (ready('shot', many) && (near < 800 || !shot) && this.chance(L.dodge + many * 0.08)) { const r = this.rnd(); if (r < 0.4 || !shot || shot.kind === 'bolt' && r < 0.7) guard(Math.min(50, (near || gap) / 26 + 12)); else if (r < 0.75 && near < 420) this.tap('DF', to); else { this.plan = null; this.queue.length = 0; o.u = 1; hold(to); } }
      else if (ready('slam') && this.chance(L.dodge)) { if (this.chance(0.5)) o.u = 1; else guard(16); }
      else if (ready('super') && this.chance(L.guard + 0.25)) guard(44);
      else if (ready('over', this.habit['214K'] || 0) && this.chance(L.guard + 0.2)) guard(20);
      else if (ready('air', this.habit.dive * 2) && this.chance(L.guard + 0.15 + this.habit.dive * 0.12)) { if ((gap < 250 || this.habit.dive > 1.2) && this.chance(L.dodge + this.habit.dive * 0.06)) this.roll('623P', to); else if (this.chance(0.3) && gap > 120) this.tap('F'); else guard(26); }
      else if (this.seen.poke === 4 && this.chance(L.guard + this.habit.F * 0.04)) guard(16 + this.rnd() * 14, this.chance(0.55) ? 1 : 0);
      else if (ready('roll') && gap < 420) this.tap(!his && d.R && e >= d.R.cost && this.chance(L.skill) ? 'R' : 'F', 0, 6);
    }
    // Something was guarded and the other side is still pulling the arm back: hit it.
    if (this.wasBlock && !f.block && free && act && !act.safe && gap < N.F.range + 6 && t.y < 150 && this.chance(L.guard + 0.12)) { this.queue.length = 0; this.plan = null; this.tap(gap < N.D.range - 14 && this.chance(0.6) ? 'D' : 'F'); }
    this.wasBlock = f.block;
    if (f.block && !this.plan) this.start('guard', -to, 10 + this.rnd() * 14, this.chance(0.6) ? 1 : 0);

    // ---- turning a hit into a combo
    const full = d.A && e >= d.A.cost, grand = d.B && e >= d.B.cost, big = () => grand && this.chance(0.75) ? 'B' : 'A';
    const hitNow = f.act && (f.act.soft || f.act.k === 'E' || f.act.k === 'dive' ? f.act.hit : f.act.art && f.act.met);
    if (his) { const mark = f.chain + '|' + f.began; if (mark !== this.mark && f.chain && (open || t.down)) this.follow(sim, f, t, gap, f.act?.m || f.act?.k || 'bolt', full, big); this.mark = mark; }
    else if (hitNow && (f.act !== this.doneAct || f.act.m !== this.doneM)) {
      this.doneAct = f.act; this.doneM = f.act.m; this.queue.length = 0;
      const m = f.act.m || f.act.k, up = !!t.knock, spend = d.Q ? e : 0;
      if (this.chance(L.combo)) {
        if (m === '214P' || m === '214P2') { if (open && this.chance(0.4)) { this.tap('F', 0, 6); } else this.tap('D', 0, 6); }
        else if (m === '236K' || m === '236K2') { /* the rest follows by itself */ }
        else if ((m === '214X' || m === '22P') && open) this.tap('u', 0, 5);
        else if (up && f.y > 0) { const s = f.string; if (m === '236K3' && this.chance(0.55)) this.tap('F', 0, 8); else if (f.act.soft && (s.F || 0) < 2 && this.chance(0.62)) this.tap(m === 'jD' || (s.D || 0) > 1 ? 'F' : 'D', 0, 5); else if (spend >= 1 && !f.relock.E && this.chance(0.4)) this.tap('E', 0, 6); else this.tap('F', 0, 7, 1); }
        else if (!open) { if (f.act.stance !== 'air' && this.chance(0.5)) this.start('hop', -to, 8); }
        else if (f.act.stance === 'air') { if (this.chance(0.5)) this.tap(this.chance(0.6) ? 'D' : 'F', 0, 6); else this.roll('214P', f.face); }
        else if (full && !up && this.chance(grand || !this.save ? 0.6 : 0)) this.roll(big(), f.face);
        else if (m === '214P3') { if (spend >= d.R?.cost && this.chance(0.3)) { this.tap('R', 0, 6); this.tap('Q', 0, 18); } else this.tap(gap < 190 && this.chance(0.5) ? 'D' : 'F', 0, 10); }
        else if (m === '236P' || m === '214K' || m === 'E') { if (gap < N.F.range + 10) this.tap(gap < N.D.range - 20 && this.chance(0.5) ? 'D' : 'F', 0, 6); else if (gap < 400) this.roll(this.chance(0.5) ? '236P' : '236K', f.face); else if (spend >= 1) this.tap('Q', 0, 4); }
        else if (m === 'dive') this.tap('F', 0, 4);
        else if (m === 'D' || m === 'cD') this.tap('F', 0, 3);
        else if (f.act.soft && up) { if (spend >= 1 && this.chance(0.35)) this.tap('Q', 0, 3); else this.roll(this.chance(0.6) ? '623P' : '236P', f.face); }
        else if (f.act.soft && m !== 'cF') {
          const r = this.rnd();
          if (r < 0.17) this.roll('22P', f.face); else if (r < 0.32) this.roll('214P', f.face); else if (r < 0.5) this.roll('236P', f.face); else if (r < 0.68) this.roll('236K', f.face);
          else if (spend >= 3 && r < 0.85) { this.tap('R', 0, 2); this.tap('Q', 0, 18); }
          else if (spend >= 1) this.tap(this.chance(0.5) ? 'E' : 'Q', 0, 2);
          else this.roll('623P', f.face);
        } else if (spend >= 1) this.tap('Q', 0, 2);
      }
    }
    if (f.act?.k === 'chase' && this.seenChase !== f.act) { this.seenChase = f.act; if (this.chance(0.4 + L.combo * 0.6)) this.tap('D', 0, 14); }
    // ---- choosing what to do next
    if (his) { if (free && !lost && --this.wait <= 0 && !this.queue.length && !this.plan) this.hunt(sim, f, t, gap, to, full && (grand || !this.save), big); }
    else if (!lost && --this.wait <= 0 && !this.queue.length && !this.plan && free) {
      this.wait = Math.round(L.think * (0.6 + this.rnd()));
      const skill = d.Q && this.chance(L.skill) && (!this.save || grand), pokeF = gap < N.F.range - 8, down = t.down;
      // Someone who keeps doing the same trick gets waited for.
      const trick = Math.max(...['236P', '236K', '214P', '214K', '22P', 'dive'].map(k => this.habit[k]));
      // Against a crossbow standing off is losing: go in, over the bolts or through them.
      const shy = sim.def(t).id === 'van' && !down && !open && gap > 230 && gap < 720 && this.chance(0.25 + L.dodge * 0.5), way = this.rnd();
      if (shy) { if (way < 0.34) this.start('run', to, 40); else if (way < 0.6) this.start('jump', to, 44); else if (way < 0.74 && gap < 460) this.tap('DF', to); else if (way < 0.88 && gap < 430) this.roll(this.chance(0.5) ? '236K' : '214K', to); else if (skill && e >= 1 && gap < d.Q.range * 0.9) this.tap('Q'); else this.start('run', to, 30); }
      else if (t.y > 30 && !open && gap < 520 && this.habit.dive > 1 && this.chance(L.guard * Math.min(1.1, this.habit.dive * 0.5))) this.start('guard', -to, 16);      // no swinging at someone who keeps coming from above
      else if (trick > 2.2 && gap < 440 && !down && this.chance((trick - 2) * (0.1 + L.guard * 0.3))) this.start('guard', -to, 18 + this.rnd() * 16);
      else if (marked && gap <= d.Q2.range && !f.act) {
        if (gap > 180 && gap < 430 && e >= 3 && this.chance(L.combo * 0.6) && !f.relock.W) { this.tap('W', to); this.tap('R', 0, 6); this.tap('Q', 0, 40); }
        else { this.tap('Q'); if (e >= 1) this.tap('E', 0, 14); }
      } else if (down) { if (gap < 260) this.start(this.chance(0.4) ? 'hop' : 'walk', -to, 14); else if (this.chance(0.5)) this.start('walk', to, 18); }
      else if (full && gap < 420 && t.y < 40 && (act && !act.safe || this.chance(0.12)) && (grand || !this.save) && this.chance(0.5)) this.roll(big(), to);
      else if (gap < N.F.range + 10) {
        const r = this.rnd() - this.turtle * 0.25;
        if (skill && e >= d.R.cost && (t.hp < d.R.damage || r < 0.08)) { this.tap('R'); if (e >= 3) this.tap('Q', 0, 30); }
        else if (skill && e >= 2 && r < 0.17 && !t.status.slow && !f.relock.E) this.tap('E');
        else if (gap < kit.moves.grab.range && (r < 0.27 || t.in?.d && r < 0.33)) this.tap('D', this.chance(0.7) ? to : -to);
        else if (r < 0.33 && pokeF) this.tap('F', 0, 0, 1);
        else if (r < 0.36) this.roll('214P', to);
        else if (r < 0.39) this.roll('22P', to);
        else if (r < 0.43) this.roll('236K', to);
        else if (r < 0.5 && gap < N.D.range - 6) this.tap('D');
        else if (r < 0.6 && pokeF) this.tap('F');
        else if (r < 0.7) this.start('hop', -to, 8);
        else if (r < 0.77) this.tap('DF', to);
        else if (r < 0.9) this.start('guard', -to, 14 + this.rnd() * 20, this.chance(0.6) ? 1 : 0);
        else this.start('jump', to, 40);
      } else if (gap < 520) {
        const r = this.rnd();
        if (skill && d.W && e >= 3 && !f.relock.W && gap > 260 && r < 0.2) { this.tap('W', to); if (this.chance(L.combo)) this.tap('R', 0, 4); }
        else if (skill && e >= 2 && gap < d.E.range * 0.9 && !f.relock.E && r < 0.34 && t.y < 40) this.tap('E');
        else if (skill && e >= 2 && gap > 280 && r < 0.5) this.tap('Q');
        else if (gap < 430 && r < 0.6) this.roll(this.chance(0.4) ? '236P' : this.chance(0.5) ? '214K' : '236K', to);
        else if (r < 0.7 && gap > 260) this.start('jump', to, 44);
        else if (r < 0.86) this.start('run', to, 34);
        else if (r < 0.94) this.start('walk', this.chance(0.5) ? to : -to, 14);
        else this.tap('DF', to);
      } else if (skill && e >= 2 && gap < d.Q.range * 0.9) this.tap('Q');
      else this.start(this.chance(0.75) ? 'run' : 'walk', to, 40);
      if ((f.x < 170 || f.x > right() - 110) && gap < 300 && this.chance(0.35)) { this.queue.length = 0; if (this.chance(0.5)) this.tap('DF', to); else this.start('jump', to, 40); }
    }
    // ---- moving the hands
    const p = this.plan;
    if (p) {
      const n = p.n++;
      if (p.kind === 'walk') hold(p.dir);
      else if (p.kind === 'guard') { hold(-to); if (p.low && !(t.y > 40 && L.guard > 0.3)) o.d = 1; }      // what comes from above has to be guarded standing
      else if (p.kind === 'motion') { const x = +p.seq[Math.min(p.seq.length - 1, n >> 1)]; o.d = x < 4 ? 1 : 0; hold(((x - 1) % 3 - 1) * p.dir); if (n >= p.seq.length * 2 - 1) o[p.k] = 1; }
      else if (p.kind === 'hop' || p.kind === 'run') { if (n < 2 || n > 3) hold(p.dir); }
      else if (p.kind === 'jump') { hold(p.dir); if (n < 2) o.u = 1; if (f.y > 0 && f.vy < 150 && gap < N.jF.range - 10 && !p.hit) { p.hit = 1; this.tap(this.chance(0.7) ? 'F' : 'D'); } if (f.y > 0 && f.vy < 250 && gap > 130 && gap < 270 && f.y > 160 && !p.hit) { p.hit = 1; if (this.chance(0.45)) this.tap('F', 0, 0, 1); } if (his && f.y > 120 && f.vy < 260 && gap > 240 && !p.hit) { p.hit = 1; this.tap('D'); } if (n > 6 && f.y <= 0) p.t = 0; }
      if (p.n >= p.t || (p.kind === 'run' && gap < N.F.range - 15)) { if (p.kind === 'run') this.wait = 0; this.plan = null; }
    }
    if (f.stun || f.knock || f.bounce) { this.queue.length = 0; this.plan = null; }
    const q = this.queue[0];
    if (q && q.t-- <= 0) { if (q.k === 'DF') o.D = o.F = 1; else o[q.k] = 1; if (q.dir) { o.l = q.dir < 0 ? 1 : 0; o.r = q.dir > 0 ? 1 : 0; } if (q.low) { o.d = 1; o.l = o.r = 0; } this.queue.shift(); if (p?.kind !== 'jump') this.plan = null; }
    // Breaking a throw, or rolling out of a long guard.
    if (act?.k === 'grab' && act.caught && act.t - act.caught === 5 && this.chance(L.guard * 0.7)) o.D = 1;
    // Breaking out of a combo, sometimes.
    if (t.combo >= 3 && t.combo !== this.sawCombo && sim.canBurst(f) && this.chance((L.guard - 0.15) * 0.13)) o.D = o.F = 1; this.sawCombo = t.combo;
    if (f.block === 6 && e >= 2 && this.chance(L.guard * 0.12)) o.D = o.F = 1;
    return o;
  }
}
// Practice partners that do one thing over and over.
export const drills = {
  stand: { name: '站著', go: () => noInput() },
  crouch: { name: '蹲著', go: () => ({ ...noInput(), d: 1 }) },
  jump: { name: '一直跳', go: sim => ({ ...noInput(), u: sim.tick % 70 < 3 ? 1 : 0 }) },
  walk: { name: '左右走', go: sim => ({ ...noInput(), [sim.tick % 240 < 120 ? 'l' : 'r']: 1 }) },
  guard: { name: '站著防禦', go: sim => ({ ...noInput(), [sim.f[0].x < sim.f[1].x ? 'r' : 'l']: sim.f[0].act || sim.shots.length || sim.f[1].block ? 1 : 0 }) },
  low: { name: '蹲著防禦', go: sim => ({ ...noInput(), d: 1, [sim.f[0].x < sim.f[1].x ? 'r' : 'l']: 1 }) },
  punch: { name: '一直出拳', go: sim => ({ ...noInput(), D: sim.tick % 40 < 2 ? 1 : 0 }) },
  toss: { name: '走過來摔', go: sim => { const [a, b] = sim.f, to = a.x > b.x ? 'r' : 'l', g = Math.abs(a.x - b.x); return { ...noInput(), [to]: 1, D: g < 125 && sim.tick % 30 < 2 ? 1 : 0 }; } },
  kick: { name: '一直出腳', go: sim => ({ ...noInput(), F: sim.tick % 50 < 2 ? 1 : 0 }) },
};
