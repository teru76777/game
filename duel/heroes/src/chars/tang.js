// 堂堂 body: which picture belongs to which situation, plus the matching measured hurtboxes.
import { FRAMES, SCALE } from './tang-frames.js';
import { secs } from '../core/const.js';
export const P = { idle: 3, step: 4, crouch: 6, punch: 7, cross: 8, knee: 9, high: 10, hurt: 11, run: 12, tuck: 13, upper: 14, lowPunch: 15, sweep: 16, charge: 17, palm: 18, down: 19, win: 20, ready: 21, recover: 22, step2: 23, coil: 24, jab: 25, front: 27, roll: 28, getup: 29 };
const cache = {};
export const tang = {
  frames: FRAMES, scale: SCALE,
  // Head, body and legs as measured from each picture, so a stretched arm or leg can be hit too.
  hurt: p => FRAMES[p.n].hurt,
  // Where a standing body begins at a given height. Ranges are quoted against this.
  front: (lo, hi) => cache[lo + '-' + hi] ||= Math.max(...FRAMES[P.idle].hurt.filter(b => b[1] < hi && b[3] > lo).map(b => b[2])),
  pose(f, sim) {
    const p = (n, extra) => ({ n, ...extra });
    if (f.down) return f.down < secs(0.18) && f.hp > 0 ? p(P.getup) : p(P.down);
    if (f.knock) { const u = 1 - f.knock.t / f.knock.full; return u < 0.55 ? p(P.hurt, { tilt: -0.35 - u * 0.9 }) : p(P.down, { lift: 60 * Math.min(1, 5 * (1 - u)) }); }
    if (f.bounce) { const u = 1 - f.bounce.t / f.bounce.full; return p(P.down, { lift: 60 * Math.min(1, 6 * u * (1 - u)), tilt: -0.16 }); }
    if (f.block) return f.crouch ? p(P.crouch) : p(P.recover, { tilt: -0.09 });
    if (f.stun || (f.flinch && f.y > 0)) return p(P.hurt);
    const a = f.act;
    if (a) {
      if (a.k === 'roll') { const d = sim.def(f).moves.roll, u = Math.min(1, a.t / secs(d.seconds)); return u < 1 ? p(P.roll, { tilt: a.dir * f.face * u * 6.283, pivot: 70 }) : p(P.crouch); }
      if (a.k === 'grab') return a.caught ? (a.t - a.caught < 11 ? p(P.palm) : p(P.charge)) : p(P.palm);
      if (a.k === 'hop') return p(P.tuck, { tilt: -0.22 });
      const d = sim.def(f).arts?.[a.m];
      if (d) { const s = secs(d.startup), e = s + secs(d.active), [n, tilt] = d.look[a.t >= s ? 1 : 0]; return a.t > e + 8 && f.y <= 0 ? p(P.recover) : p(P[n], { tilt: tilt || 0 }); }
      const own = sim.def(f).pose?.(f, a, p, P, sim);
      if (own) return own;
      const m = sim.strike(f), s = secs(m.startup), e = s + secs(m.active), hot = a.t >= s && a.t < e + 3;
      const set = { D: { stand: [P.recover, P.punch], low: [P.crouch, P.lowPunch], air: [P.tuck, P.lowPunch] }, F: { stand: [P.knee, P.front], low: [P.crouch, P.sweep], air: [P.tuck, P.front] } }[a.k][a.stance];
      return p(set[hot ? 1 : 0], hot ? { lunge: 16 } : null);
    }
    if (sim.phase === 'end' || sim.phase === 'over') { if (sim.winner === f.i && sim.phaseT > secs(0.7)) return p(P.win); }
    if (sim.phase === 'intro') return p(P.ready);
    if (f.y > 0) return p(P.tuck);
    if (f.crouch) return p(P.crouch);
    if (f.wary) return p(P.recover, { tilt: -0.06 });
    if (f.run) return p([P.run, P.step2][Math.floor(Math.abs(f.walk) / 105) % 2], { tilt: 0.08 });
    if (f.walk) return p([P.step, P.idle, P.step2, P.idle][Math.floor(Math.abs(f.walk) / 62) % 4]);
    return p(P.idle);
  },
};
