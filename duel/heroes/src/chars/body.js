// A body turns the state of a fight into a picture. Every character shares this; only the picture list (`look`) differs.
// look: name -> { n: frame, tilt, lift, flip, pivot }. A body that lacks a picture points the name at its nearest one.
import { secs } from '../core/const.js';
const SET = {
  D: { stand: ['windup', 'punch', 'low'], low: ['crouch', 'lowPunch', 'crouch'], air: ['tuck', 'airPunch', 'airPunch'] },
  F2: ['turn', 'heel', 'heel'], D2: ['tuck', 'drop', 'drop'],     // the second one of a string in the air
  F: { stand: ['knee', 'front', 'knee'], low: ['crouch', 'sweep', 'crouch'], air: ['tuck', 'airKick', 'airKick'] },
};
export function makeBody({ id, frames, scale, look, art, face, tumble, fidget, show }) {
  const cache = {}, p = (name, extra) => ({ ...look[name], ...extra });
  return {
    id, frames, scale, art, face, show, look: p,
    // Head, body and legs as measured from each picture, so a stretched arm or leg can be hit too.
    hurt: q => frames[q.box ?? q.n].hurt,
    // Where a standing body begins at a given height. Ranges are quoted against this.
    front: (lo, hi) => cache[lo + '-' + hi] ||= Math.max(...frames[look.idle.n].hurt.filter(b => b[1] < hi && b[3] > lo).map(b => b[2])),
    pose(f, sim) {
      const def = sim.def(f), a = f.act;
      if (f.down) return f.down < secs(0.18) && f.hp > 0 ? p('getup') : p('down');
      if (f.knock) { const u = 1 - f.knock.t / f.knock.full; return tumble(u, p); }
      if (f.bounce) { const u = 1 - f.bounce.t / f.bounce.full; return p('down', { lift: 60 * Math.min(1, 6 * u * (1 - u)), tilt: -0.16 }); }
      if (f.block) return p(f.crouch ? 'lowGuard' : 'guard');
      // The head snaps back, the belly folds, the legs buckle; harder blows bend it further, then it straightens.
      if (f.stun || (f.flinch && f.y > 0)) {
        const s = f.sore; if (!s) return p('hurt');
        const u = Math.min(1.5, s.hard / 11) * (0.35 + 0.65 * f.flinch / 10), base = look.hurt.tilt || 0;
        return s.at > 185 ? p('hurt', { tilt: base - 0.2 * u, lunge: -8 * u }) : s.at > 100 ? p('hurt', { tilt: base + 0.38 * u, lunge: -26 * u, sy: 1 - 0.06 * u }) : p('hurt', { tilt: base + 0.2 * u, sy: 1 - 0.12 * u });
      }
      if (a) {
        if (a.k === 'roll') { const u = Math.min(1, a.t / secs(def.moves.roll.seconds)); return u < 1 ? p('roll', { tilt: a.dir * f.face * u * 6.283 }) : p('crouch'); }
        if (a.k === 'grab') return p(!a.caught || a.t - a.caught < 11 ? 'clinch' : 'knee');
        if (a.k === 'hop') return p('hop');
        if (a.k === 'dive') return a.rest ? p('crouch') : a.back ? p('tuck') : a.t < secs(def.moves.dive.startup) ? p('tuck') : p('dive');
        if (a.k === 'chase') return p('rise');
        const d = def.arts?.[a.m];
        if (d && a.falling) return p(f.y > 0 ? 'tuck' : 'low');
        if (d) { const s = secs(d.startup), e = s + secs(d.active); return a.t > e + 8 && f.y <= 0 ? p('low') : p(d.look[a.t >= s ? 1 : 0]); }
        const own = def.pose?.(f, a, p, sim);
        if (own) return own;
        const m = sim.strike(f), s = secs(m.startup), e = s + secs(m.active) + 3, set = a.again ? SET[a.k + 2] : SET[a.k][a.stance];
        return a.t < s ? p(set[0]) : a.t < e ? p(set[1], { lunge: 14 }) : p(set[2]);
      }
      if (sim.phase === 'end' || sim.phase === 'over') { if (sim.winner === f.i && sim.phaseT > secs(0.7)) return p(sim.decided ? 'win' : 'taunt'); }
      if (sim.phase === 'intro') return p('ready', { breathe: 1 });
      if (f.y > 0) return p('tuck');
      if (f.crouch) return p('crouch');
      if (f.wary) return p('guard');
      if (f.skid) return p('low', { tilt: -0.1 });
      if (f.run) return p(['dash', 'run'][Math.floor(Math.abs(f.walk) / 105) % 2]);
      if (f.walk) return p(['step', 'idle', 'step2', 'idle'][Math.floor(Math.abs(f.walk) / 62) % 4]);
      // Left alone for a while, the signature stance comes up now and then. The body that can be hit stays the same.
      if (fidget && f.still > 110) { const n = (f.still - 110) % 190; if (n < 46) return p(n < 5 || n > 40 ? 'low' : fidget, { box: look.idle.n, breathe: 1 }); }
      return p('idle', { breathe: 1 });
    },
  };
}
