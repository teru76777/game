// Motion moves (搓招). One routine runs them all; a character only lists numbers in `arts`.
//   step: how far it carries you   rise / airtime / takeoff: a leap   safe: seconds nothing but lock-on attacks can touch you
//   hitRecovery: the shorter rest after it connected, which is what makes a follow-up possible
//   fling / flingTime / lift: knocks the target away   next: another press continues   auto: continues by itself
import { secs } from './const.js';
import { touchAny } from './boxes.js';
export const art = {
  cost: () => 0,
  ready: f => f.y > 0 ? 'wait' : '',
  start(f, sim, a) { a.art = true; a.fixed = true; a.m = a.k; f.vx = 0; art.begin(f, sim, a); },
  begin(f, sim, a) {
    const d = sim.def(f).arts[a.m];
    a.t = -1; a.met = false; a.hit = false; a.at = 0; a.safe = secs(d.safe || 0);
    sim.emit('art', { i: f.i, m: a.m, label: d.label, rise: d.rise || 0 });
  },
  tick(f, sim, a) {
    const d = sim.def(f).arts[a.m], t = sim.foe(f), s = secs(d.startup), e = s + secs(d.active);
    if (d.step && a.t < e) {
      const ahead = (t.x - f.x) * f.face;
      let go = d.step / e; if (ahead > 0 && !t.down && t.y - f.y < 200) go = Math.min(go, Math.max(0, ahead - 92));
      sim.dash(f, f.face * go);
    }
    if (d.rise) { const u = (a.t + 1 - secs(d.takeoff || 0)) / secs(d.airtime); f.y = u > 0 && u < 1 ? 4 * d.rise * u * (1 - u) : 0; }
    if (a.t >= s && a.t < e && !a.met && sim.hittable(t)) {
      const box = sim.normalBox(f);
      if (touchAny(box, sim.hurtboxes(t))) {
        a.met = true; a.at = a.t;
        a.hit = sim.hit(f, t, {
          kind: 'S', move: a.m, dmg: d.damage, chip: d.chip, stun: d.stun, block: d.block, level: d.level, push: d.push, freeze: d.freeze, wall: true, dir: f.face,
          y: Math.min(box[3] - 20, Math.max(box[1] + 20, t.y + 170)), knock: d.fling ? { distance: d.fling, seconds: d.flingTime, lift: d.lift } : null,
        }) === 'hit';
      }
    }
    if (d.auto && a.met && a.t >= a.at + secs(d.gap)) { a.m = d.auto; art.begin(f, sim, a); return; }
    if (d.next && a.t >= s + 3 && f.want && (f.want.k === 'D' || f.want.k === a.k)) { f.want = null; a.m = d.next; art.begin(f, sim, a); return; }
    if (a.t >= Math.max(e, d.rise ? secs(d.takeoff || 0) + secs(d.airtime) : 0) + secs(a.hit ? d.hitRecovery ?? d.recovery : d.recovery)) { f.y = 0; sim.end(f); }
  },
};
