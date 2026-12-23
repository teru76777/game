// Kit 1. Every number here is a unit, a second or a point, and can be edited live in the practice room.
import { tang } from './tang.js';
import { DT, secs } from '../core/const.js';

export const lee = {
  id: 'lee', name: '李星組', model: tang,
  stats: { hp: 1500, walk: 400, jump: 1500 },
  normals: {
    D: { label: '拳', range: 180, damage: 40, startup: 0.08, active: 0.05, recovery: 0.17, stun: 0.24, push: 34, freeze: 4, height: { stand: [203, 236], low: [104, 140], air: [100, 175] } },
    F: { label: '腳', range: 230, damage: 60, startup: 0.15, active: 0.07, recovery: 0.24, stun: 0.3, push: 62, freeze: 6, height: { stand: [130, 182], low: [4, 60], air: [60, 182] } },
  },
  data: {
    Q: { label: 'Q 氣波', cost: 1, range: 1200, speed: 1800, startup: 0.25, damage: 70, mark: 3, height: 150 },
    Q2: { label: 'Q2 追擊', range: 1250, speed: 1700, damage: 70, missingBonus: 1 },
    W: { label: 'W 位移', cost: 1, range: 600, speed: 1700, relock: 0.8, shield: 100, shieldTime: 2, lifesteal: 0.25, lifestealTime: 5 },
    E: { label: 'E 拍地', cost: 1, range: 450, startup: 0.25, recovery: 0.25, damage: 80, slow: 0.6, slowTime: 4, reveal: 4 },
    R: { label: 'R 踢飛', cost: 2, range: 375, startup: 0.25, damage: 160, distance: 800, seconds: 0.8 },
  },
  skills: {
    Q: {
      cost: (f, sim) => sim.foe(f).status.mark?.by === f.i ? 0 : lee.data.Q.cost,
      ready(f, sim) {
        const t = sim.foe(f);
        if (t.status.mark?.by !== f.i) return '';
        return sim.gap(f) > lee.data.Q2.range ? 'far' : '';
      },
      start(f, sim, a) {
        const t = sim.foe(f);
        if (t.status.mark?.by === f.i) { delete t.status.mark; a.second = true; a.fixed = true; a.left = 5000; f.face = t.x >= f.x ? 1 : -1; sim.emit('dash', { i: f.i, k: 'Q2' }); }
        else f.vx = 0;
      },
      tick(f, sim, a) {
        const d = lee.data.Q, t = sim.foe(f);
        if (!a.second) {
          if (a.t >= secs(d.startup)) { sim.shoot(f, { kind: 'wave', dir: f.face, x: f.x + f.face * 40, y: f.y + d.height, speed: d.speed, left: d.range - 40 - 35 - sim.radius(t), size: [70, 44] }); sim.emit('shoot', { i: f.i }); sim.end(f); }
          return;
        }
        // Chase the target wherever it goes; arriving means touching its body.
        const step = lee.data.Q2.speed * DT, dx = t.x - f.x, dy = t.y - f.y, dist = Math.hypot(dx, dy), stop = 150;
        a.left -= step;
        if (dx) f.face = Math.sign(dx);
        const go = Math.min(step, Math.max(0, dist - stop));
        if (dist > 0) sim.dash(f, dx / dist * go, dy / dist * go);
        if (dist - go <= stop + 1) {
          // Locked on: a target that is lying down or just getting up is hit all the same.
          if (sim.phase === 'play') {
            const miss = 1 - t.hp / sim.def(t).stats.hp;
            sim.hit(f, t, { kind: 'Q2', dmg: lee.data.Q2.damage * (1 + lee.data.Q2.missingBonus * miss), stun: 0.3, push: 26, freeze: 8, y: t.down ? 50 : t.y + 170 });
            f.after = { k: t.down ? 'Q2low' : 'Q2', t: 13 };
          }
          sim.end(f);
        } else if (a.left <= 0) sim.end(f);
      },
    },
    W: {
      cost: () => lee.data.W.cost,
      start(f, sim, a) {
        const d = lee.data.W;
        a.fixed = true; a.left = d.range; f.face = a.dir; f.relock.W = secs(d.relock);
        sim.mark(f, 'shield', d.shieldTime, { hp: d.shield, max: d.shield }); sim.mark(f, 'lifesteal', d.lifestealTime, { power: d.lifesteal });
        sim.emit('dash', { i: f.i, k: 'W' });
      },
      tick(f, sim, a) {
        const step = Math.min(a.left, lee.data.W.speed * DT), x = f.x;
        sim.dash(f, a.dir * step); a.left -= step;
        if (a.left <= 0.01 || f.x === x) { sim.end(f); f.vx = 0; }
      },
    },
    E: {
      cost: () => lee.data.E.cost,
      ready: f => f.y > 0 ? 'wait' : '',
      start(f) { f.vx = 0; },
      tick(f, sim, a) {
        const d = lee.data.E, t = sim.foe(f), s = secs(d.startup);
        if (a.t === s) {
          sim.emit('slam', { i: f.i, x: f.x, r: d.range });
          // The wave runs along the ground, so a jump clears it.
          if (sim.hittable(t) && t.y < 60 && sim.gap(f) <= d.range) {
            sim.hit(f, t, { kind: 'E', dmg: d.damage, stun: 0.2, push: 0, freeze: 7, y: 60 });
            sim.mark(t, 'slow', d.slowTime, { power: d.slow }); sim.mark(t, 'reveal', d.reveal);
          }
        }
        if (a.t >= s + secs(d.recovery)) sim.end(f);
      },
    },
    R: {
      cost: () => lee.data.R.cost,
      ready(f, sim) {
        if (f.y > 0) return 'wait';
        const t = sim.foe(f);
        return !sim.hittable(t) || t.y > 200 ? 'target' : sim.gap(f) > lee.data.R.range ? 'far' : '';
      },
      start(f, sim, a) {
        // Direction and distance are fixed at the key press; where the target drifts no longer matters.
        const t = sim.foe(f); f.vx = 0; a.fixed = true;
        a.kick = t.x === f.x ? f.face : Math.sign(t.x - f.x); f.face = a.kick; a.distance = lee.data.R.distance;
      },
      tick(f, sim, a) {
        const d = lee.data.R, t = sim.foe(f), s = secs(d.startup);
        // Step in while winding up so the foot really meets the body.
        const want = t.x - a.kick * 130, left = Math.max(1, s - a.t + 1);
        if ((want - f.x) * a.kick > 0) sim.dash(f, (want - f.x) / left);
        if (a.t >= s) {
          if (sim.hittable(t)) sim.hit(f, t, { kind: 'R', dmg: d.damage, freeze: 12, dir: a.kick, y: t.y + 190, knock: { distance: a.distance, seconds: d.seconds } });
          f.after = { k: 'R', t: 14 }; sim.end(f);
        }
      },
    },
  },
  shots: {
    wave: {
      hit(f, t, sim) {
        const d = lee.data.Q;
        sim.hit(f, t, { kind: 'Q', dmg: d.damage, stun: 0.14, push: 10, freeze: 4, y: t.y + 160 });
        sim.mark(t, 'mark', d.mark, { by: f.i }); sim.mark(t, 'reveal', d.mark);
      },
    },
  },
  // Shown after an attack that has no recovery. Only a picture: the player can already act.
  afterPose: { R: { n: 10 }, Q2: { n: 10, tilt: 0.18 }, Q2low: { n: 16 } },
  pose(f, a, p, P) {
    if (a.k === 'Q') return a.second ? p(P.high, { tilt: 0.3, lift: 30 }) : a.t < 9 ? p(P.charge) : p(P.palm);
    if (a.k === 'W') return p(P.run, { tilt: 0.1 });
    if (a.k === 'E') return a.t < secs(lee.data.E.startup) - 3 ? p(P.upper) : p(P.lowPunch, { tilt: 0.42 });
    if (a.k === 'R') { const u = a.t / secs(lee.data.R.startup); return u < 0.34 ? p(P.knee) : u < 0.72 ? p(P.knee, { flip: true, tilt: 0.12 }) : p(P.high); }
    return null;
  },
};
