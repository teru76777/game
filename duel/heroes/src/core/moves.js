// Moves every fighter has. Their distances and times come from the fighter's own file (`moves`).
import { DT, secs, inside } from './const.js';
import { place, touchAny } from './boxes.js';
export const common = {
  // In the air, down and kick: a steep dive. Slams a floating target into the floor, where it bounces once.
  dive: {
    reach: 240,
    cost: () => 0,
    ready: f => f.y > 0 ? '' : 'wait',
    start(f, sim, a) { a.fixed = true; f.vx = f.vy = 0; const t = sim.foe(f); if (t.x !== f.x) f.face = Math.sign(t.x - f.x); sim.emit('dash', { i: f.i, k: 'dive' }); },
    tick(f, sim, a) {
      const d = sim.def(f).moves.dive, t = sim.foe(f);
      if (a.rest) { if (!--a.rest) sim.end(f); return; }
      if (a.back) { if (f.y <= 0) { f.vx = 0; sim.end(f); } return; }      // falls off the target; what you press now comes out on landing
      if (a.t < secs(d.startup)) return;
      sim.dash(f, f.face * d.speed * 0.64 * DT, -d.speed * 0.77 * DT);
      if (sim.hittable(t) && touchAny(place([-10, -15, 135, 130], f.x, f.y, f.face), sim.hurtboxes(t))) {
        const up = !!(t.knock || t.bounce);
        const r = sim.hit(f, t, { kind: 'V', dmg: d.damage, stun: d.stun, block: d.block, chip: 0.2, level: 'high', push: 16, freeze: 13, dir: f.face, y: Math.max(40, f.y + 50), knock: up ? { distance: 70, seconds: 0.2, lift: 0, bounce: d.bounce, spike: true } : null });
        a.back = true; a.hit = r === 'hit'; a.fixed = false; f.vy = a.hit ? 170 : 420; f.vx = -f.face * (a.hit ? 60 : 260); return;
      }
      if (f.y <= 0) { a.rest = secs(d.recovery); sim.emit('land', { i: f.i }); }
    },
  },
  // Jump after someone you just kicked up.
  chase: {
    cost: () => 0,
    ready: () => '',
    start(f, sim, a) {
      a.fixed = true; f.vx = f.vy = 0; sim.emit('dash', { i: f.i, k: 'chase' });
      const t = sim.foe(f), k = t.knock; if (k) { k.launch = false; if (k.t < 36) t.knock = { ...k, t: 42, full: 42, y0: t.y, lift: 90 }; }     // caught late: it stays up long enough to be hit
    },
    tick(f, sim, a) {
      const t = sim.foe(f), left = Math.max(1, secs(sim.def(f).moves.chase.seconds) - a.t);
      sim.dash(f, (t.x - a.dir * 100 - f.x) / left, (Math.max(60, t.y - 5) - f.y) / left);
      if (left <= 1) { f.vy = 380; sim.end(f); }
    },
  },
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
      t.x = inside(f.x + f.face * 82);
      if (n >= secs(d.hold)) {
        if (a.dir !== f.face) { t.x = inside(f.x - f.face * 60); f.face = a.dir; }
        sim.hit(f, t, { kind: 'G', dmg: d.damage, scale: 1, level: 'none', freeze: 12, dir: a.dir, y: 160, knock: { distance: d.distance, seconds: 0.5, lift: 120 } });
        t.spent = true; f.after = { k: 'G', t: 16 }; f.block = secs(0.15); sim.end(f);
      }
    },
  },
};
