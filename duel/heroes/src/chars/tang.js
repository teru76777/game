// 堂堂 body: which picture belongs to which situation, plus the matching measured hurtboxes.
import { FRAMES, SCALE } from './tang-frames.js';
import { secs } from '../core/const.js';
export const P = { idle: 3, step: 4, crouch: 6, punch: 7, cross: 8, knee: 9, high: 10, hurt: 11, run: 12, tuck: 13, upper: 14, lowPunch: 15, sweep: 16, charge: 17, palm: 18, down: 19, win: 20, ready: 21, recover: 22, step2: 23, coil: 24, jab: 25, front: 27, roll: 28, getup: 29 };
const cache = {};
export const tang = {
  frames: FRAMES, scale: SCALE,
  // Half the width of the body for every hit check. Fixed, so a reach never depends on the pose.
  radius: 45,
  // Height follows the picture (crouching ducks a punch), width does not.
  hurt(p) { const h = FRAMES[p.n].hurt; return cache[p.n] ||= [[-this.radius, Math.min(...h.map(b => b[1])), this.radius, Math.max(...h.map(b => b[3]))]]; },
  pose(f, sim) {
    const p = (n, extra) => ({ n, ...extra });
    if (f.down) return f.down < secs(0.18) && f.hp > 0 ? p(P.getup) : p(P.down);
    if (f.knock) { const u = 1 - f.knock.t / f.knock.full; return u < 0.55 ? p(P.hurt, { tilt: -0.35 - u * 0.9 }) : p(P.down, { lift: 1 }); }
    if (f.stun || (f.flinch && f.y > 0)) return p(P.hurt);
    const a = f.act;
    if (a) {
      const own = sim.def(f).pose?.(f, a, p, P, sim);
      if (own) return own;
      const m = sim.def(f).normals[a.k], s = secs(m.startup), e = s + secs(m.active), hot = a.t >= s && a.t < e + 3;
      const set = { D: { stand: [P.recover, P.punch], low: [P.crouch, P.lowPunch], air: [P.tuck, P.lowPunch] }, F: { stand: [P.knee, P.front], low: [P.crouch, P.sweep], air: [P.tuck, P.front] } }[a.k][a.stance];
      return p(set[hot ? 1 : 0], hot ? { lunge: 16 } : null);
    }
    if (sim.phase === 'end' || sim.phase === 'over') { if (sim.winner === f.i && sim.phaseT > secs(0.7)) return p(P.win); }
    if (sim.phase === 'intro') return p(P.ready);
    if (f.y > 0) return p(P.tuck);
    if (f.crouch) return p(P.crouch);
    if (f.walk) return p([P.step, P.idle, P.step2, P.idle][Math.floor(Math.abs(f.walk) / 62) % 4]);
    return p(P.idle);
  },
};
