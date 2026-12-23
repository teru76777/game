// Moves every fighter has. Their distances and times come from the fighter's own file (`moves`).
import { secs } from './const.js';
export const common = {
  // Punch and kick together. Goes through the opponent; only locked-on attacks catch it.
  roll: {
    cost: () => 0,
    ready: f => f.y > 0 ? 'wait' : '',
    start(f, sim, a) {
      const d = sim.def(f).moves.roll;
      a.fixed = true; a.safe = secs(d.safe); f.vx = 0; f.relock.roll = secs(d.seconds + d.recovery + d.relock);
      sim.emit('dash', { i: f.i, k: 'roll' });
    },
    tick(f, sim, a) {
      const d = sim.def(f).moves.roll, n = secs(d.seconds);
      if (a.t < n) sim.dash(f, a.dir * d.range / n);
      if (a.t >= n + secs(d.recovery)) sim.end(f);
    },
  },
  // Away, away. A low hop that cannot be hit at the very start.
  hop: {
    cost: () => 0,
    ready: f => f.y > 0 ? 'wait' : '',
    start(f, sim, a) {
      const d = sim.def(f).moves.hop;
      a.fixed = true; a.safe = secs(d.safe); a.dir = -f.face; f.relock.hop = secs(d.seconds + d.relock);
      sim.emit('dash', { i: f.i, k: 'hop' });
    },
    tick(f, sim, a) {
      const d = sim.def(f).moves.hop, n = secs(d.seconds), u = Math.min(1, (a.t + 1) / n);
      sim.dash(f, a.dir * d.range / n, 4 * d.height * u * (1 - u) - f.y);
      if (u >= 1) { f.y = 0; sim.end(f); sim.emit('land', { i: f.i }); }
    },
  },
  // Close, holding forward or back, punch. Nothing to guard against; the other side can only break it by punching back at once.
  grab: {
    cost: () => 0,
    ready: f => f.y > 0 ? 'wait' : '',
    start(f, sim, a) { a.fixed = true; f.vx = 0; a.caught = 0; },
    tick(f, sim, a) {
      const d = sim.def(f).moves.grab, t = sim.foe(f), s = secs(d.startup);
      if (!a.caught) {
        if (a.t === s && sim.gap(f) <= d.range + 20 && sim.grabbable(t)) {
          a.caught = a.t; t.act = null; t.run = 0; t.y = 0; t.vx = t.vy = 0; t.crouch = false; t.stun = secs(d.hold) + 6; sim.emit('grab', { i: f.i, x: (f.x + t.x) / 2 });
        }
        if (a.t >= s + secs(d.recovery)) sim.end(f);
        return;
      }
      const n = a.t - a.caught;
      if (n <= secs(d.escape) && t.want?.k === 'D') {
        t.want = null; t.stun = 0; sim.end(f); f.block = t.block = secs(0.25); t.slide = f.face * 900; f.slide = -f.face * 900; sim.emit('escape', { i: t.i, x: (f.x + t.x) / 2 });
        return;
      }
      t.x = Math.max(60, Math.min(2440, f.x + f.face * 82));
      if (n >= secs(d.hold)) {
        if (a.dir !== f.face) { t.x = Math.max(60, Math.min(2440, f.x - f.face * 60)); f.face = a.dir; }
        sim.hit(f, t, { kind: 'G', dmg: d.damage, scale: 1, level: 'none', freeze: 9, dir: a.dir, y: 160, knock: { distance: d.distance, seconds: 0.55, lift: 120 } });
        f.after = { k: 'G', t: 16 }; f.block = secs(0.15); sim.end(f);
      }
    },
  },
};
