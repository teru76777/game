// Motion moves (搓招). One routine runs them all; a character only lists numbers in `arts`.
//   step: how far it carries you   rise / airtime / takeoff: a leap   safe: seconds nothing but lock-on attacks can touch you
//   to: height it climbs to by the time it strikes   air: ends in mid-air, free to act if it hit
//   back: carries you away again from the moment it strikes until the feet are down
//   nextK: the same for a kick   chase: pressing up after it hit jumps after the target
//   hitRecovery: the shorter rest after it connected, which is what makes a follow-up possible
//   quick: once it connects it is over after hitRecovery, however early that was, so the follow-up is the same from every distance
//   fling / flingTime / lift: knocks the target away   next: another press continues   auto: continues by itself
import { secs } from './const.js';
import { touchAny } from './boxes.js';
import { common } from './moves.js';
export const art = {
  cost: () => 0,
  ready: f => f.y > 0 ? 'wait' : '',
  start(f, sim, a) { a.art = true; a.fixed = true; a.m = a.k; f.vx = 0; art.begin(f, sim, a); },
  begin(f, sim, a) {
    const d = sim.def(f).arts[a.m];
    a.t = -1; a.met = false; a.hit = false; a.at = 0; a.falling = 0; a.up = !!d.chase && sim.tick - f.upAt < 30; a.safe = secs(d.safe || 0);
    sim.emit('art', { i: f.i, m: a.m, label: d.label, rise: d.rise || 0 });
  },
  tick(f, sim, a) {
    const d = sim.def(f).arts[a.m], t = sim.foe(f), s = secs(d.startup), e = s + secs(d.active);
    if (a.falling) { if (f.y <= 0 && !--a.falling) sim.end(f); return; }
    if (d.to) f.y += (d.to - f.y) / Math.max(1, s + 1 - a.t);
    if (d.quick && a.hit && a.t >= a.at + secs(d.hitRecovery)) { sim.end(f); return; }
    if (d.step && a.t < (d.quick && a.hit ? a.at + secs(d.hitRecovery) : e)) {
      const ahead = (t.x - f.x) * f.face;
      let go = d.step / e; if (ahead > 0 && !t.down && t.y - f.y < 200) go = Math.min(go, Math.max(0, ahead - 92));
      sim.dash(f, f.face * go);
    }
    if (d.back && a.t >= s && f.y > 0) sim.dash(f, -f.face * d.back / Math.max(1, secs(d.takeoff || 0) + secs(d.airtime) - s));
    if (d.rise) { const u = (a.t + 1 - secs(d.takeoff || 0)) / secs(d.airtime); f.y = u > 0 && u < 1 ? 4 * d.rise * u * (1 - u) : 0; }
    if (a.t >= s && a.t < e && !a.met && sim.hittable(t)) {
      const box = sim.normalBox(f);
      if (touchAny(box, sim.hurtboxes(t))) {
        a.met = true; a.at = a.t;
        a.hit = sim.hit(f, t, {
          kind: 'S', move: a.m, dmg: d.damage, chip: d.chip, stun: d.stun, block: d.block, level: d.level, push: d.push, freeze: d.freeze, heft: d.heft, wall: true, dir: f.face,
          y: Math.min(box[3] - 20, Math.max(box[1] + 20, t.y + 170)), knock: d.fling ? { distance: d.fling, seconds: d.flingTime, lift: d.lift, launch: d.chase } : null,
        }) === 'hit';
      }
    }
    if (d.auto && (d.air ? a.hit : a.met) && a.t >= a.at + secs(d.gap)) { a.m = d.auto; art.begin(f, sim, a); return; }
    if (d.next && a.t >= s + 3 && f.want && (f.want.k === 'D' || f.want.k === a.k)) { f.want = null; a.m = d.next; art.begin(f, sim, a); return; }
    if (d.nextK && a.t >= s + 3 && f.want?.k === 'F') { f.want = null; a.m = d.nextK; art.begin(f, sim, a); return; }
    if (d.chase && (f.jump || f.in.u)) a.up = true;           // pressed early or held: remembered
    if (d.chase && a.hit && a.up && sim.chasable(t)) { f.jump = 0; f.act = null; sim.cast(f, 'chase', common.chase, f.face); return; }
    if (d.air && a.t >= e + secs(a.hit ? d.hitRecovery : 0)) {
      if (a.hit) { f.vy = 420; f.vx = 0; sim.end(f); } else { a.fixed = false; a.falling = secs(d.recovery); f.vx = 0; f.vy = 0; }
      return;
    }
    if (a.t >= Math.max(e, d.rise ? secs(d.takeoff || 0) + secs(d.airtime) : 0) + secs(a.hit ? d.hitRecovery ?? d.recovery : d.recovery)) { f.y = 0; if (a.hit && (d.next || d.nextK)) f.follow = { D: d.next, F: d.nextK, t: secs(0.5) }; sim.end(f); }
  },
};
