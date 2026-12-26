// Practice: shows a combo by playing it with real key presses, then ticks off your own attempt step by step.
import { noInput } from '../core/sim.js';
import { STAGE } from '../core/const.js';
import { perform, press, keys } from '../ai/hands.js';
import { wants } from './lessons.js';
export function place(sim, gap, wall = false) {
  const [a, b] = sim.f, mid = STAGE.width / 2 + (wall ? 480 : 0); a.x = mid - gap / 2; b.x = mid + gap / 2; a.face = 1; b.face = -1; a.y = b.y = 0;
  for (const f of sim.f) { Object.assign(f, { act: null, knock: null, bounce: null, stun: 0, down: 0, safe: 0, block: 0, run: 0, held: 0, spent: false, vx: 0, vy: 0, px: f.x, py: 0, want: null, follow: null, relock: {}, status: {}, after: null, comboT: 0, combo: 0, jump: 0, hist: [], chain: 0, mag: undefined, reload: 0 }); f.hp = sim.def(f).stats.hp; } sim.shots = []; sim.freeze = 0;
}
// The high jump that ends in a dive.
function* leap(m, i) {
  const face = m.f[i].face; for (let n = 0; n < 5; n++) yield keys('d', face); yield noInput(); for (let n = 0; n < 3; n++) yield keys('fu', face);
  let n = 0; while ((m.f[i].vy > 0 || m.f[i].y <= 0) && n++ < 90) yield noInput();
  while (n++ < 140 && m.f[i].y > 0 && Math.abs(m.f[i].x - m.f[1 - i].x) > m.f[i].y * 0.83 + 95) yield keys('f', face);
  return yield* perform(m, i, 'v', 0);
}
export function* show(m, i, lesson, each = 3, wait = 9) {
  for (let n = 0; n < 24; n++) yield noInput();
  const list = lesson.steps || [lesson.act]; let first = true;
  for (const act of list) {
    if (act === 'jump' || act === 'dive') { if (!(yield* leap(m, i))) return false; } else if (act === 'W') { for (const k of press('W', m.f[i].face)) yield k; for (let n = 0; n < 30; n++) yield noInput(); return true; }
    else if (act === 'R' && m.def(m.f[i]).data.R.pace) { yield keys('R', 1); for (let n = 0; n < 40; n++) yield noInput(); return true; }      // nothing to hit, only to put on
    else if (!(yield* perform(m, i, act, first ? 0 : wait, each))) return false;
    if (act === '236K' && m.def(m.f[i]).arts['236K'].auto) { let n = 0; while (n++ < 90 && (m.freeze || ['236K', '236K2'].includes(m.f[i].act?.m))) yield noInput(); }      // three kicks, one press
    first = false;
  }
  return true;
}
export class Coach {
  constructor() { this.lesson = null; this.at = 0; this.say = ''; this.t = 0; this.demo = null; this.done = 0; this.loose = false; }
  pick(lesson) { this.lesson = lesson; this.at = 0; this.done = 0; this.say = ''; this.demo = null; }
  play(sim) { if (!this.lesson) return; place(sim, this.lesson.gap || 200, this.lesson.wall); sim.f[0].energy = 5; sim.f[1].energy = 0; this.at = 0; this.say = ''; this.demo = show(sim, 0, this.lesson); }
  // The keys of a demonstration, or null when the player has the hands.
  keys() { if (!this.demo) return null; const q = this.demo.next(); if (!q.done) return q.value; this.demo = null; this.t = 0; return null; }
  get steps() { const l = this.lesson; return !l ? [] : l.steps || [l.act]; }
  // Called once per tick with what just happened.
  watch(sim, events) {
    const l = this.lesson; if (!l) return; this.t++;
    const b = sim.f[1], kit = sim.def(sim.f[0]), tell = s => { this.say = s; this.t = 0; };
    if (this.say && this.t > 80) { this.say = ''; if (this.at >= this.steps.length) this.at = 0; }
    for (const e of events) {
      if (e.i !== 0 || this.at >= this.steps.length) continue;
      const act = this.steps[this.at], hit = e.type === 'hit' && e.move;
      const ok = act === 'u' ? e.type === 'dash' && e.k === 'chase' : act === 'W' ? e.type === 'dash' && e.k === 'W' : act === 'dive' ? e.type === 'dash' && e.k === 'dive' || hit === 'dart' : act === 'Qf' || act === 'Qb' ? e.type === 'dash' && e.k === 'tumble' : act === 'R' && e.type === 'hunt' ? true : hit && (wants(act, kit).includes(hit) || this.loose && 'DF'.includes(act) && [...wants('D'), ...wants('F')].includes(hit));
      if (ok) { this.at++; if (this.at === this.steps.length) { if (!this.demo) this.done++; tell(this.demo ? '示範完成，換你' : '成功！'); } }
      else if (hit && this.at && !this.steps.some(s => wants(s, kit).includes(hit)) && !['A', 'B', '236K', '236K2'].includes(hit)) { this.at = 0; if (!this.demo) tell('順序不對，重來'); }
    }
    if (this.at && this.at < this.steps.length && !sim.freeze && !b.stun && !b.knock && !b.bounce && !b.held && this.steps.length > 1) { this.at = 0; if (!this.demo) tell('斷了，再快一點'); }
  }
}
