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
};
