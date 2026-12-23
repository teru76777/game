// Kit 1. Every number here is a unit, a second or a point, and can be edited live in the practice room.
import { jiu } from './jiu.js';
import { tang } from './tang.js';
import { DT, secs, inside } from '../core/const.js';

export const lee = {
  id: 'lee', name: '小九', model: jiu,
  stats: { hp: 1500, walk: 400, jump: 1500 },
  // level: mid = any guard, low = crouch guard only, high = standing guard only. block = seconds the guard is held.
  normals: {
    D: { label: '拳 D', range: 180, damage: 28, startup: 0.08, active: 0.05, recovery: 0.17, stun: 0.36, block: 0.15, push: 20, freeze: 8, level: 'mid', height: [192, 222] },
    F: { label: '腳 F', range: 230, damage: 42, startup: 0.15, active: 0.07, recovery: 0.26, stun: 0.46, block: 0.22, push: 30, freeze: 11, level: 'mid', height: [130, 182] },
    cD: { label: '蹲拳', range: 180, damage: 24, startup: 0.08, active: 0.05, recovery: 0.16, stun: 0.36, block: 0.15, push: 20, freeze: 8, level: 'mid', height: [104, 140] },
    cF: { label: '掃腿', range: 235, damage: 45, startup: 0.17, active: 0.08, recovery: 0.34, stun: 0.3, block: 0.2, push: 30, trip: 90, freeze: 10, level: 'low', height: [4, 60] },
    jD: { label: '跳拳', range: 175, damage: 35, startup: 0.07, active: 0.2, recovery: 0.5, stun: 0.42, block: 0.24, push: 14, freeze: 9, level: 'high', height: [60, 165] },
    jF: { label: '跳腳', range: 225, damage: 50, startup: 0.1, active: 0.22, recovery: 0.5, stun: 0.5, block: 0.28, push: 18, freeze: 12, level: 'high', height: [20, 150] },
  },
  moves: {
    run: { label: '跑步', speed: 680 },
    hop: { label: '後跳', range: 230, seconds: 0.35, height: 60, safe: 0.15, relock: 0.25 },
    roll: { label: '翻滾 D＋F', range: 290, seconds: 0.4, recovery: 0.1, safe: 0.36, relock: 0.5 },
    grab: { label: '摔 前或後＋D', range: 135, damage: 110, startup: 0.05, hold: 0.34, recovery: 0.32, escape: 0.16, distance: 220 },
    dive: { label: '俯衝踢 空中蹲＋F', damage: 65, startup: 0.1, speed: 1450, recovery: 0.24, stun: 0.55, block: 0.3, bounce: 0.6 },
    chase: { label: '追上去 挑空後按上', seconds: 0.26 },
  },
  // Motion moves, free of charge. look = [getting ready, striking] pictures, trail = [x, y, size, turn] of the light behind the blow. How they run: core/arts.js
  arts: {
    '236P': { label: '踏步肘擊', range: 185, step: 230, damage: 75, startup: 0.17, active: 0.08, recovery: 0.32, hitRecovery: 0.12, stun: 0.52, block: 0.25, chip: 0.2, push: 30, freeze: 12, level: 'mid', height: [130, 236], look: ['hook', 'elbow'], trail: [118, 206, 300, 0.55] },
    '623P': { label: '升龍肘', range: 180, step: 70, damage: 110, startup: 0.07, active: 0.26, recovery: 0.34, rise: 210, takeoff: 0.07, airtime: 0.55, safe: 0.17, block: 0.3, chip: 0.2, push: 60, freeze: 14, fling: 280, flingTime: 0.65, lift: 150, level: 'mid', height: [70, 330], look: ['crouch', 'rise'], trail: [62, 290, 380, -0.75] },
    '214P': { label: '三連 第一下', range: 185, step: 120, damage: 40, startup: 0.12, active: 0.06, recovery: 0.3, hitRecovery: 0.2, stun: 0.68, block: 0.26, chip: 0.2, push: 20, freeze: 8, level: 'mid', height: [130, 236], look: ['windup', 'punch'], next: '214P2', nextK: '214X' },
    '214P2': { label: '三連 第二下', range: 190, step: 110, damage: 45, startup: 0.13, active: 0.06, recovery: 0.32, hitRecovery: 0.2, stun: 0.68, block: 0.26, chip: 0.2, push: 20, freeze: 9, level: 'mid', height: [120, 236], look: ['hook', 'elbow'], trail: [118, 206, 280, 0.55], next: '214P3', nextK: '214X' },
    '214P3': { label: '三連 第三下', range: 195, step: 120, damage: 75, startup: 0.16, active: 0.08, recovery: 0.4, hitRecovery: 0.2, block: 0.3, chip: 0.2, push: 40, freeze: 14, fling: 70, flingTime: 0.85, lift: 130, level: 'mid', height: [100, 290], look: ['crouch', 'upper'], trail: [92, 292, 360, -0.55] },
    '214X': { label: '挑空踢 三連途中按 F', range: 200, step: 110, damage: 55, startup: 0.15, active: 0.08, recovery: 0.42, hitRecovery: 0.26, block: 0.28, chip: 0.2, push: 30, freeze: 14, fling: 50, flingTime: 1.35, lift: 300, level: 'mid', height: [110, 320], look: ['turn', 'high'], trail: [150, 250, 400, -0.5], chase: true },
    '214K': { label: '躍起下劈', range: 215, step: 300, damage: 80, startup: 0.32, active: 0.14, recovery: 0.16, hitRecovery: 0.04, rise: 120, takeoff: 0.08, airtime: 0.46, stun: 0.6, block: 0.28, chip: 0.2, push: 22, freeze: 13, level: 'high', height: [20, 170], look: ['tuck', 'airKick'], trail: [172, 34, 330, 1.15] },
    // Three kicks climbing into the sky. Still in the air afterwards, so punch, kick or dive can follow.
    '236K': { label: '騰空三連踢 第一腳', range: 175, step: 250, damage: 40, startup: 0.2, active: 0.1, recovery: 0.24, to: 70, block: 0.35, chip: 0.2, push: 14, freeze: 9, fling: 26, flingTime: 1, lift: 250, level: 'mid', height: [60, 220], look: ['low', 'flyKnee'], trail: [98, 172, 300, -0.35], auto: '236K2', gap: 0.07, air: true, hitRecovery: 0.3 },
    '236K2': { label: '騰空三連踢 第二腳', range: 215, step: 40, damage: 40, startup: 0.12, active: 0.08, recovery: 0.24, to: 165, block: 0.24, chip: 0.2, push: 14, freeze: 10, fling: 26, flingTime: 0.85, lift: 130, level: 'mid', height: [20, 260], look: ['turn', 'flyKick'], trail: [150, 130, 380, -0.3], auto: '236K3', gap: 0.07, air: true, hitRecovery: 0.3 },
    '236K3': { label: '騰空三連踢 第三腳', range: 220, step: 40, damage: 55, startup: 0.15, active: 0.08, recovery: 0.24, to: 255, block: 0.24, chip: 0.2, push: 14, freeze: 14, fling: 40, flingTime: 1.05, lift: 150, level: 'mid', height: [20, 300], look: ['turn', 'high'], trail: [160, 230, 430, -0.45], air: true, hitRecovery: 0.05 },
  },
  data: {
    Q: { label: 'Q 氣波', cost: 1, range: 780, speed: 1300, startup: 0.25, damage: 70, stun: 0.3, chip: 0.5, mark: 3, height: 150 },
    Q2: { label: 'Q2 追擊', range: 870, speed: 1400, damage: 70, chip: 0.5, missingBonus: 1 },
    W: { label: 'W 位移', cost: 1, range: 420, speed: 1300, relock: 0.8, shield: 100, shieldTime: 2, lifesteal: 0.25, lifestealTime: 5 },
    E: { label: 'E 拍地', cost: 1, range: 320, relock: 1.2, startup: 0.25, recovery: 0.25, hitRecovery: 0.05, damage: 80, stun: 0.5, chip: 0.5, slow: 0.6, slowTime: 4, reveal: 4 },
    R: { label: 'R 踢飛', cost: 2, range: 280, relock: 1.2, startup: 0.25, damage: 160, distance: 560, seconds: 0.8, bounce: 0.35, wallBack: 180, wallTime: 0.65, wallLift: 130 },
    A: { label: '必殺', cost: 5, range: 400, speed: 1800, startup: 0.12, damage: 60, chip: 0.5, blows: 6, blowDamage: 28, lastDamage: 172, distance: 620, recovery: 0.45 },
  },
  skills: {
    Q: {
      cost: (f, sim) => sim.foe(f).status.mark?.by === f.i ? 0 : lee.data.Q.cost,
      ready(f, sim) {
        const t = sim.foe(f);
        if (t.status.mark?.by !== f.i) return sim.shots.some(s => s.i === f.i && !s.gone) ? 'flying' : '';   // one wave at a time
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
          if (a.t >= secs(d.startup)) { sim.shoot(f, { kind: 'wave', dir: f.face, x: f.x + f.face * 40, y: f.y + d.height, speed: d.speed, left: d.range - 40 - 35 - sim.def(t).model.front(d.height - 22, d.height + 22), size: [70, 44] }); sim.emit('shoot', { i: f.i }); f.after = { k: 'Q', t: 13 }; sim.end(f); }
          return;
        }
        // Chase the target wherever it goes; arriving means touching its body.
        const step = lee.data.Q2.speed * DT, dx = t.x - f.x, dy = t.y - f.y, dist = Math.sqrt(dx * dx + dy * dy), stop = 150;
        a.left -= step;
        if (dx) f.face = Math.sign(dx);
        const go = Math.min(step, Math.max(0, dist - stop));
        if (dist > 0) sim.dash(f, dx / dist * go, dy / dist * go);
        if (dist - go <= stop + 1) {
          // Locked on: a target that is lying down or just getting up is hit all the same.
          if (sim.phase === 'play') {
            const miss = 1 - t.hp / sim.def(t).stats.hp;
            sim.hit(f, t, { kind: 'Q2', dmg: lee.data.Q2.damage * (1 + lee.data.Q2.missingBonus * miss), chip: lee.data.Q2.chip, stun: 0.4, push: 16, freeze: 12, y: t.down ? 50 : t.y + 170 });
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
      reach: 340,
      cost: () => lee.data.E.cost,
      ready: f => f.y > 0 ? 'wait' : '',
      start(f) { f.vx = 0; f.relock.E = secs(lee.data.E.relock); },
      tick(f, sim, a) {
        const d = lee.data.E, t = sim.foe(f), s = secs(d.startup);
        if (a.t === s) {
          sim.emit('slam', { i: f.i, x: f.x, r: d.range });
          // The wave runs along the ground, so a jump clears it.
          if (sim.hittable(t) && t.y < 60 && sim.gap(f) <= d.range) {
            sim.hit(f, t, { kind: 'E', dmg: d.damage, chip: d.chip, stun: d.stun, push: 0, freeze: 11, y: 60 }) === 'hit' && (a.hit = true);
            sim.mark(t, 'slow', d.slowTime, { power: d.slow }); sim.mark(t, 'reveal', d.reveal);
          }
        }
        if (a.t >= s + secs(a.hit ? d.hitRecovery : d.recovery)) sim.end(f);
      },
    },
    R: {
      cost: () => lee.data.R.cost,
      ready(f, sim) {
        if (f.y > 0) return 'wait';
        const t = sim.foe(f);
        return !sim.hittable(t, true) || t.y > 200 ? 'target' : sim.gap(f) > lee.data.R.range ? 'far' : '';
      },
      start(f, sim, a) {
        // Direction and distance are fixed at the key press; where the target drifts no longer matters.
        const t = sim.foe(f); f.vx = 0; a.fixed = true; f.relock.R = secs(lee.data.R.relock);
        a.kick = t.x === f.x ? f.face : Math.sign(t.x - f.x); f.face = a.kick; a.distance = lee.data.R.distance;
      },
      tick(f, sim, a) {
        const d = lee.data.R, t = sim.foe(f), s = secs(d.startup);
        // Step in while winding up so the foot really meets the body.
        const want = t.x - a.kick * 130, left = Math.max(1, s - a.t + 1);
        if ((want - f.x) * a.kick > 0) sim.dash(f, (want - f.x) / left);
        if (a.t >= s) {
          if (sim.hittable(t, true)) sim.hit(f, t, { kind: 'R', dmg: d.damage, level: 'none', freeze: 16, dir: a.kick, y: t.y + 190, knock: { distance: a.distance, seconds: d.seconds, bounce: d.bounce, wall: { distance: d.wallBack, seconds: d.wallTime, lift: d.wallLift } } });
          f.after = { k: 'R', t: 14 }; sim.end(f);
        }
      },
    },
    // Full bar: rush in, and if the first blow is not guarded the rest follows by itself.
    A: {
      reach: 520,
      cost: () => lee.data.A.cost,
      ready: f => f.y > 0 ? 'wait' : '',
      start(f, sim, a) {
        const d = lee.data.A; f.vx = 0; a.fixed = true; a.dir = f.face; a.safe = secs(d.startup) + 3; a.left = d.range; a.step = 'rush'; a.n = 0;
        sim.freeze = Math.max(sim.freeze, 26); sim.emit('super', { i: f.i });
      },
      tick(f, sim, a) {
        const d = lee.data.A, t = sim.foe(f), dist = (t.x - f.x) * a.dir;
        if (a.step === 'rest') { if (a.t >= a.until) sim.end(f); return; }
        if (sim.phase !== 'play') { sim.end(f); return; }
        if (a.step === 'rush') {
          if (a.t < secs(d.startup)) return;
          if (dist > -40 && dist <= 125 && t.y < 150 && sim.hittable(t)) {
            const r = sim.hit(f, t, { kind: 'A', dmg: d.damage, chip: d.chip, stun: 0.6, block: 0.3, push: 0, freeze: 11, dir: a.dir, y: t.y + 180 });
            a.scale = f.scale; a.step = r === 'hit' ? 'blows' : 'rest'; a.from = a.t; a.until = a.t + secs(d.recovery); return;
          }
          const go = Math.min(a.left, d.speed * DT, dist > 100 ? dist - 100 : Infinity); a.left -= go; sim.dash(f, a.dir * go);
          if (a.left <= 0) { a.step = 'rest'; a.until = a.t + secs(d.recovery); }
          return;
        }
        // Stay glued to the target while the blows land.
        t.y = 0; t.vy = 0; t.x = inside(t.x); sim.dash(f, t.x - a.dir * 112 - f.x);
        const n = a.t - a.from;
        if (a.n < d.blows) {
          if (n >= (a.n + 1) * 7) { a.n++; sim.hit(f, t, { kind: 'A', dmg: d.blowDamage, scale: a.scale, level: 'none', stun: 0.6, push: 0, freeze: 4, dir: a.dir, y: 130 + (a.n % 3) * 45 }); }
        } else if (n >= (d.blows + 1) * 7 + 9) {
          sim.hit(f, t, { kind: 'A2', dmg: d.lastDamage, scale: a.scale, level: 'none', freeze: 20, dir: a.dir, y: 190, knock: { distance: d.distance, seconds: 0.8 } });
          f.after = { k: 'R', t: 20 }; sim.end(f);
        }
      },
    },
  },
  shots: {
    wave: {
      hit(f, t, sim, s) {
        const d = lee.data.Q;
        sim.hit(f, t, { kind: 'Q', dmg: d.damage, chip: d.chip, dir: s.dir, stun: d.stun, push: 10, freeze: 8, y: t.y + 160 });
        sim.mark(t, 'mark', d.mark, { by: f.i }); sim.mark(t, 'reveal', d.mark);
      },
    },
  },
  // Shown after an attack that has no recovery. Only a picture: the player can already act.
  afterPose: { Q: 'palm', R: 'high', Q2: 'flyKick', Q2low: 'sweep', G: 'palm' },
  pose(f, a, p) {
    const d = lee.data;
    if (a.k === 'Q') return a.second ? p('flyKick') : p('charge');
    if (a.k === 'W') return p('leap');
    if (a.k === 'E') return p(a.t < secs(d.E.startup) - 2 ? 'raise' : 'slam');
    if (a.k === 'R') { const u = a.t / secs(d.R.startup); return p(u < 0.3 ? 'knee' : u < 0.8 ? 'turn' : 'high'); }
    if (a.k === 'A') {
      if (a.step === 'rush') return p(a.t < secs(d.A.startup) ? 'charge' : 'dash');
      if (a.step === 'rest') return p('palm');
      return a.n >= d.A.blows ? p('turn') : p(['punch', 'elbow', 'flyKnee', 'upper', 'punch', 'front'][a.n % 6], { lunge: a.n % 2 ? 14 : 0 });
    }
    return null;
  },
};
// Until 汎 is ready, 堂堂 may borrow this kit. It shares the same numbers, so tuning one tunes both.
export const tangLee = { ...lee, id: 'tang-lee', name: '堂堂', model: tang };
