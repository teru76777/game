// A body turns the state of a fight into a picture. Every character shares this; only the picture list (`look`) differs.
// look: name -> { n: frame, tilt, lift, flip, pivot }. A body that lacks a picture points the name at its nearest one.
import { secs } from '../core/const.js';
import { THROW, along } from '../core/moves.js';
const SET = {
  D: { stand: ['windup', 'punch', 'low'], low: ['crouch', 'lowPunch', 'crouch'], air: ['tuck', 'airPunch', 'airPunch'] },
  F2: ['turn', 'heel', 'heel'], D2: ['tuck', 'drop', 'drop'],     // the second one of a string in the air
  F: { stand: ['knee', 'front', 'knee'], low: ['crouch', 'sweep', 'crouch'], air: ['tuck', 'airKick', 'airKick'] },
};
// Pictures of being hit. Those in the air are held by their middle, so `lift` is the height of the middle; the others stand on the ground.
const soft = x => x * x * (3 - 2 * x), TURNS = ['hitHead', 'hitBelly', 'hitShoulder', 'hitBelly'];
export function makeBody({ id, frames, scale, look, art, face, tumble, fidget, show, hold, feet = {}, feet2 = {} }) {
  const cache = {}, p = (name, extra) => ({ ...look[name], ...extra, k: name }), base = name => look[name].tilt || 0;
  return {
    id, frames, scale, art, face, show, feet, feet2, hold, look: p,
    // Head, body and legs as measured from each picture, so a stretched arm or leg can be hit too.
    hurt: q => frames[q.box ?? q.n].hurt,
    // Where a standing body begins at a given height. Ranges are quoted against this.
    front: (lo, hi) => cache[lo + '-' + hi] ||= Math.max(...frames[look.idle.n].hurt.filter(b => b[1] < hi && b[3] > lo).map(b => b[2])),
    // What a blow does to the body, by where it landed and how it sends them off. Only for the eye: what can be hit stays as pose() says.
    react(f, sim, q) {
      if (!look.hitHead) return q;
      const by = sim.foe(f).act; if (by?.k === 'grab' && by.caught) return q;
      const s = f.sore || { at: 160, hard: 8 }, fl = f.flinch / 10, hard = Math.min(1.4, (s.hard || 0) / 11), mid = (name, h, tilt = 0, more) => p(name, { lift: h, tilt, pivot: 1, ...more });
      if (f.down) return f.hp > 0 && f.down < secs(0.32) ? f.down > secs(0.17) ? p('getup') : p('rising', { sy: 1.02 }) : p(s.spike ? 'prone' : 'down');
      if (f.status.pin) return p('pinned', { tilt: 0.04 * Math.sin(f.status.pin.t * 0.2) - 0.1 * fl, pivot: 190 });
      if (f.knock) {
        const k = f.knock, u = 1 - k.t / k.full, from = k.y0 > 30 ? 88 : 116, h = from + (66 - from) * soft(u);
        if (u > 0.5 && f.y < 30 && !k.pin) return p(k.spike ? 'prone' : 'impact', { lift: k.spike ? 0 : 4 * (1 - u), tilt: k.spike ? 0 : 0.16 * (1 - u) });      // the back meets the street first
        if (k.spike) return mid('falling', h, 0.2 - 0.7 * u);
        if (k.splat) return p('hitBelly', { tilt: 0.12 + 0.75 * u, lift: 14 * (1 - u) });                                                                  // thrown back off a wall, on the face
        if (k.v > 430) return mid('blown', h, 0.1 - 0.34 * u, { sx: 1 + 0.05 * fl });
        if (s.at < 92 && !k.launch && k.y0 <= 30) return mid('swept', h - 14, 0.22 - 0.5 * u);
        if (u < (k.launch ? 0.56 : 0.44)) return s.at > 172 || k.launch || s.n % 2 ? mid('launched', h, 0.34 - 0.5 * u) : mid('blown', h, 0.3 - 0.5 * u);
        return mid('falling', h, 0.42 - 0.75 * u);
      }
      if (f.bounce) { const u = 1 - f.bounce.t / f.bounce.full; return f.bounce.v ? u < 0.55 ? p('impact', { lift: 4, tilt: 0.12 * (1 - u) }) : p('down') : f.y < 26 ? p(s.spike ? 'prone' : 'impact') : mid(s.spike ? 'swept' : 'launched', 70, -0.2 * u); }
      if (by?.k === 'B' && f.held && by.step === 'fly') return mid('blown', 90, -0.1);                                                                    // carried into the wall by the last bolt, and hung there
      if (by?.k === 'B' && f.held && by.step === 'pose') return p('pinned', { tilt: 0.03 * Math.sin(by.t * 0.12), pivot: 190 });
      if (f.stun || f.flinch && f.y > 0) {
        if (f.y > 90 || f.y > 0 && !f.held) return mid(s.n % 2 ? 'blown' : 'launched', 100, 0.14 * fl);
        if (!f.held && f.stun < 7 && !f.flinch) return p('low', { tilt: -0.05 });
        const shot = s.k === 'bolt' || s.k === 'heavy', name = s.duck ? 'hitLow' : f.held ? TURNS[(by?.k === 'B' ? Math.floor(s.n / 3) : s.n) % 4] : shot && s.at > 120 ? 'hitShoulder' : s.at > 180 ? 'hitHead' : 'hitBelly';
        return p(name, { lunge: -15 * fl * hard, tilt: (name === 'hitBelly' ? 0.06 : -0.08) * fl * hard, pivot: 12, sy: 1 - 0.04 * fl });
      }
      return q;
    },
    pose(f, sim) {
      const def = sim.def(f), a = f.act;
      // In someone's hands: the picture turns with the throw. Upright it hinges on the feet, lying it turns about the middle.
      const by = sim.foe(f).act; if (by?.k === 'grab' && by.caught) {
        const n = by.t - by.caught, rows = by.back ? THROW.over : THROW.push, deg = along(rows, n, 3), mid = along(rows, n, 2), rad = Math.PI / 180;
        if (by.back ? deg < 60 : deg > -48) return p('hurt', { tilt: (deg + 9) * rad, pivot: by.back ? 125 : 12, lunge: by.back ? 0 : -110 * Math.sin(deg * rad) });
        const flat = by.back ? deg > 238 : deg < -80, base = flat || !look.flung ? 90 : 75, name = flat || !look.flung ? 'down' : 'flung', pivot = name === 'down' ? 26 : 77;
        return p(name, { tilt: (deg + base - (deg > 180 ? 360 : 0)) * rad, pivot, lift: Math.max(name === 'down' ? 0 : -20, mid - pivot - f.y) });
      }
      if (f.down) return f.down < secs(0.18) && f.hp > 0 ? p('getup') : p('down');
      if (f.knock) { const u = 1 - f.knock.t / f.knock.full; return tumble(u, p); }
      if (f.bounce) { const u = 1 - f.bounce.t / f.bounce.full; return p('down', { lift: f.bounce.v ? 0 : 60 * Math.min(1, 6 * u * (1 - u)), tilt: f.bounce.v ? -0.1 * (1 - u) : -0.16 }); }
      if (f.block) return p(f.crouch ? 'lowGuard' : 'guard');
      // The head snaps back, the belly folds, the legs buckle; harder blows bend it further, then it straightens.
      if (f.stun || (f.flinch && f.y > 0)) {
        const s = f.sore; if (!s) return p('hurt');
        const u = Math.min(1.5, s.hard / 11) * (0.35 + 0.65 * f.flinch / 10), lean = base('hurt');
        return s.at > 185 ? p('hurt', { tilt: lean - 0.2 * u, lunge: -8 * u }) : s.at > 100 ? p('hurt', { tilt: lean + 0.38 * u, lunge: -26 * u, sy: 1 - 0.06 * u }) : p('hurt', { tilt: lean + 0.2 * u, sy: 1 - 0.12 * u });
      }
      if (a) {
        if (a.k === 'roll') { const u = Math.min(1, a.t / secs(def.moves.roll.seconds)); return u < 1 ? p('roll', { tilt: a.dir * f.face * u * 6.283 }) : p('crouch'); }
        if (a.k === 'grab') {
          const n = a.t - a.caught; if (!a.caught || n < THROW.turn) return p('clinch', { lunge: a.caught ? 14 * Math.max(0, 1 - n / 5) : 6, tilt: a.caught ? -0.05 * Math.min(1, n / 6) : 0 });
          if (a.back) return n < 15 ? p('low', { tilt: 0.16 }) : n < 21 ? p('raise') : n < 25 ? p('raise', { tilt: 0.34 }) : p('slam');
          return n < 18 ? p('clinch', { tilt: -0.13, lunge: -10 }) : n < 24 ? p('push', { tilt: 0.05 * (n - 18) / 6, lunge: 8 }) : p('slam');
        }
        if (a.k === 'hop') return p('hop');
        if (a.k === 'dive') return a.rest ? p('crouch') : a.back ? p(a.t - a.back < 4 ? 'dive' : 'tuck') : a.t < secs(def.moves.dive.startup) ? p('tuck') : p('dive');
        if (a.k === 'chase') return p('rise');
        const early = def.early?.(f, a, p, sim); if (early) return early;
        const d = def.arts?.[a.m];
        if (d && a.falling) return p(f.y > 0 ? 'tuck' : 'low');
        if (d) {
          const s = secs(d.startup), e = s + secs(d.active), n = a.t - s, one = d.look[n >= 0 ? 1 : 0];
          if (a.t > e + 8 && f.y <= 0) return p('low', { lunge: 10 * Math.max(0, 1 - (a.t - e - 8) / 6) });
          return n < 0 ? p(one, { tilt: base(one) - 0.07 * Math.min(1, a.t / Math.max(1, s)), lunge: -8 * Math.min(1, a.t / Math.max(1, s)) }) : p(one, { tilt: base(one) + 0.05 * Math.max(0, 1 - n / 5), lunge: 18 * Math.max(0, 1 - n / 6), sx: 1 + 0.06 * Math.max(0, 1 - n / 3) });
        }
        const own = def.pose?.(f, a, p, sim);
        if (own) return own;
        const m = sim.strike(f), s = secs(m.startup), e = s + secs(m.active) + 3, set = a.again ? SET[a.k + 2] : SET[a.k][a.stance];
        // Drawn back, thrown past the mark, pulled in again: the picture is one, the body behind it is never quite still.
        if (a.t < s) { const u = (a.t + 1) / s; return p(set[0], { lunge: -10 * u, tilt: base(set[0]) - 0.05 * u }); }
        if (a.t < e) { const k = Math.max(0, 1 - (a.t - s) / 4); return p(set[1], { lunge: 14 + 16 * k, tilt: base(set[1]) + 0.04 * k, sx: 1 + 0.07 * k }); }
        { const r = Math.min(1, (a.t - e) / Math.max(1, secs(m.recovery) - 3)); return p(set[2], { lunge: 14 * (1 - r) * (1 - r), tilt: base(set[2]) - 0.04 * (1 - r) }); }
      }
      if (sim.phase === 'end' || sim.phase === 'over') { if (sim.winner === f.i && sim.phaseT > secs(0.7)) return p(sim.decided ? 'win' : 'taunt'); }
      if (sim.phase === 'intro') return p('ready', { breathe: 1 });
      // Up: stretched and leaning into the jump. Down: the legs reach for the ground. What can be hit stays the tucked body all the way.
      if (f.y > 0) { const lean = 0.14 * Math.max(-1, Math.min(1, f.vx * f.face / 400)), top = def.stats.jump; return f.vy > top * 0.5 ? p('tuck', { tilt: lean, sy: 1.08, sx: 0.94 }) : f.vy < -top * 0.55 ? p('low', { box: look.tuck.n, tilt: lean * 0.4, sy: 1.05, sx: 0.97 }) : p('tuck', { tilt: lean * (0.4 + 0.6 * f.vy / top) }); }
      // Knees give on landing and on getting up; ducking and rising pass through a half crouch.
      const down = sim.tick - f.landAt, duck = sim.tick - f.duckAt;
      if (f.crouch) return duck < 3 ? p('low', { box: look.crouch.n, sy: 0.9 }) : p('crouch', { sy: 1 - 0.05 * Math.max(0, 1 - (duck - 3) / 5) });
      if (down < 3 || down < 6 && !f.vx) return p('crouch', { box: look.idle.n }); if (down < 10 && !f.vx || duck < 3) return p('low', { box: look.idle.n });
      if (f.wary) return p('guard');
      if (f.skid) return p('low', { tilt: -0.1 });
      if (f.run) { const w = Math.abs(f.walk) / 105; return p(['dash', 'run'][Math.floor(w) % 2], { lift: 9 * Math.sin((w % 1) * Math.PI) }); }
      if (f.walk) { const w = Math.abs(f.walk) / 62, on = f.walk > 0 ? 1 : -1; return p(['step', 'idle', 'step2', 'idle'][Math.floor(w) % 4], { lift: 6 * Math.sin((w % 1) * Math.PI), tilt: 0.035 * on }); }
      // Left alone for a while, the signature stance comes up now and then. The body that can be hit stays the same.
      if (fidget && f.still > 110) { const n = (f.still - 110) % 190; if (n < 46) return p(n < 5 || n > 40 ? 'low' : fidget, { box: look.idle.n, breathe: 1 }); }
      return p('idle', { breathe: 1 });
    },
  };
}
