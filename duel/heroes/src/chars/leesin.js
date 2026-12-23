// Kit 1. Every number here is a unit, a second or a point, and can be edited live in the practice room.
import { jiu } from './jiu.js';
import { tang } from './tang.js';
import { DT, GRAVITY, WALL, RULES, secs, inside } from '../core/const.js';
// The rhythm of the climbing super, kick by kick: ticks until the next one, how far the body flies, how high (share of `top`), how long both stand still. The last entry repeats.
const TEMPO = {
  beat: [34, 26, 21, 17, 14, 11, 9, 7, 6, 5, 5, 4, 4, 4, 3], far: [420, 360, 300, 250, 200, 160, 130, 105, 85, 70, 60],
  high: [0.15, 0.29, 0.41, 0.51, 0.59, 0.66, 0.72, 0.77, 0.81, 0.85, 0.88, 0.9, 0.92, 0.94, 0.95, 0.96, 0.97, 0.98, 0.99, 1], stop: [12, 10, 9, 8, 7, 6, 5, 4, 3, 3, 2, 2, 2, 1],
};
// The small super: which kick and how far it is leaned back, how high the target is by then, ticks since the kick before.
// One leg, then the other: `front`, `flat` and `heel` are the left, `flyKick` and `airKick` the right. From `spin` on he whirls in a column of fire.
const BLIND = {
  look: [['front', 0], ['flyKick', 0.05], ['flat', -0.05], ['flyKick', -0.14], ['heel', 0.3], ['airKick', -0.62], ['flat', -0.24], ['flyKick', -0.34], ['heel', 0.12], ['airKick', -0.86]],
  high: [0, 0, 0, 10, 30, 56, 84, 112, 140, 166, 192, 214], beat: [10, 8, 8, 7, 7, 6, 6, 6, 6, 6, 11, 9], spin: 10, end: 11,
};
const at = (list, n) => list[Math.min(n, list.length - 1)], STOMP = 165;      // how far above the body he is with the foot driven into its belly

const KICKS = ['high', 'flat', 'heel', 'flyKick', 'flip', 'front'];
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
    grab: { label: '摔 前或後＋D', range: 135, damage: 110, startup: 0.05, recovery: 0.32, escape: 0.16, distance: 130 },
    dive: { label: '俯衝踢 空中蹲＋F', damage: 65, startup: 0.1, speed: 1450, recovery: 0.24, stun: 0.55, block: 0.3, bounce: 0.6 },
    chase: { label: '追上去 挑空後按上', seconds: 0.26 },
  },
  // Motion moves, free of charge. look = [getting ready, striking] pictures, trail = [x, y, size, turn] of the light behind the blow. How they run: core/arts.js
  arts: {
    '236P': { label: '踏步肘擊', range: 185, step: 230, damage: 75, startup: 0.2, active: 0.08, recovery: 0.4, hitRecovery: 0.12, stun: 0.52, block: 0.25, chip: 0.2, push: 30, freeze: 12, level: 'mid', height: [130, 236], look: ['hook', 'elbow'], trail: [118, 206, 300, 0.55] },
    '623P': { label: '升龍肘', range: 180, step: 70, damage: 110, startup: 0.07, active: 0.26, recovery: 0.34, rise: 210, takeoff: 0.07, airtime: 0.55, safe: 0.17, block: 0.3, chip: 0.2, push: 60, freeze: 14, fling: 280, flingTime: 0.65, lift: 150, level: 'mid', height: [70, 330], look: ['crouch', 'rise'], trail: [62, 290, 380, -0.75] },
    '214P': { label: '三連 第一下', range: 185, step: 120, damage: 40, startup: 0.12, active: 0.06, recovery: 0.3, hitRecovery: 0.2, stun: 0.68, block: 0.26, chip: 0.2, push: 20, freeze: 8, level: 'mid', height: [130, 236], look: ['windup', 'punch'], next: '214P2', nextK: '214X' },
    '214P2': { label: '三連 第二下', range: 190, step: 110, damage: 45, startup: 0.13, active: 0.06, recovery: 0.32, hitRecovery: 0.2, stun: 0.68, block: 0.26, chip: 0.2, push: 20, freeze: 9, level: 'mid', height: [120, 236], look: ['hook', 'elbow'], trail: [118, 206, 280, 0.55], next: '214P3', nextK: '214X' },
    '214P3': { label: '三連 第三下', range: 195, step: 120, damage: 75, startup: 0.16, active: 0.08, recovery: 0.4, hitRecovery: 0.2, block: 0.3, chip: 0.2, push: 40, freeze: 14, fling: 70, flingTime: 0.85, lift: 130, level: 'mid', height: [100, 290], look: ['crouch', 'upper'], trail: [92, 292, 360, -0.55] },
    '22P': { label: '跪步推掌', range: 205, step: 130, damage: 60, startup: 0.14, active: 0.08, recovery: 0.5, hitRecovery: 0.26, block: 0.28, chip: 0.2, push: 18, freeze: 14, fling: 90, flingTime: 1.35, lift: 300, level: 'mid', height: [90, 230], look: ['charge', 'push'], blast: true, chase: true },
    '214X': { label: '挑空踢 三連途中按 F', range: 200, step: 110, damage: 55, startup: 0.15, active: 0.08, recovery: 0.42, hitRecovery: 0.26, block: 0.28, chip: 0.2, push: 30, freeze: 14, fling: 50, flingTime: 1.35, lift: 300, level: 'mid', height: [110, 320], look: ['turn', 'high'], trail: [150, 250, 400, -0.5], chase: true },
    '214K': { label: '躍起下劈', range: 215, step: 270, damage: 80, startup: 0.36, active: 0.12, recovery: 0.3, hitRecovery: 0.15, rise: 120, takeoff: 0.08, airtime: 0.46, stun: 0.6, block: 0.28, chip: 0.2, push: 22, freeze: 13, level: 'high', height: [20, 170], look: ['tuck', 'airKick'], trail: [172, 34, 330, 1.15] },
    // Three kicks climbing into the sky. Still in the air afterwards, so punch, kick or dive can follow.
    '236K': { label: '騰空三連踢 第一腳', range: 175, step: 250, damage: 40, startup: 0.2, active: 0.1, recovery: 0.36, to: 70, block: 0.35, chip: 0.2, push: 14, freeze: 9, fling: 26, flingTime: 1, lift: 250, level: 'mid', height: [60, 220], look: ['low', 'flyKnee'], trail: [98, 172, 300, -0.35], auto: '236K2', gap: 0.07, air: true, hitRecovery: 0.3 },
    '236K2': { label: '騰空三連踢 第二腳', range: 215, step: 40, damage: 40, startup: 0.12, active: 0.08, recovery: 0.24, to: 165, block: 0.24, chip: 0.2, push: 14, freeze: 10, fling: 26, flingTime: 0.85, lift: 130, level: 'mid', height: [20, 260], look: ['turn', 'flat'], trail: [150, 130, 380, -0.3], auto: '236K3', gap: 0.07, air: true, hitRecovery: 0.3 },
    '236K3': { label: '騰空三連踢 第三腳', range: 220, step: 40, damage: 55, startup: 0.15, active: 0.08, recovery: 0.24, to: 255, block: 0.24, chip: 0.2, push: 14, freeze: 14, fling: 40, flingTime: 1.05, lift: 150, level: 'mid', height: [20, 300], look: ['turn', 'heel'], trail: [160, 230, 430, -0.45], air: true, hitRecovery: 0.05 },
  },
  // One-button specials on touch screens: f forward, b back, d down.
  easy: { '': '236P', f: '236K', b: '214P', d: '22P', fd: '623P', bd: '214K' },
  data: {
    Q: { label: 'Q 氣波', cost: 1, range: 780, speed: 1300, startup: 0.25, damage: 70, stun: 0.3, chip: 0.5, mark: 3, height: 150 },
    Q2: { label: 'Q2 追擊', range: 870, speed: 1400, damage: 70, chip: 0.5, missingBonus: 1 },
    W: { label: 'W 位移', cost: 1, range: 420, speed: 1300, relock: 0.8, shield: 100, shieldTime: 2, lifesteal: 0.25, lifestealTime: 5 },
    E: { label: 'E 拍地 按住蓄力', cost: 1, charge: 1, range: 320, fullRange: 540, relock: 1.2, fall: 2100, startup: 0.25, recovery: 0.25, hitRecovery: 0.05, damage: 80, fullDamage: 180, stun: 0.5, chip: 0.5, slow: 0.6, slowTime: 4, reveal: 4 },
    R: { label: 'R 踢飛', cost: 2, range: 280, relock: 1.2, startup: 0.25, damage: 160, distance: 560, seconds: 0.8, bounce: 0.35, wallBack: 180, wallTime: 0.65, wallLift: 130 },
    A: { label: '必殺 ↓↘→↓↘→', title: '眼盲心不盲', cost: 2.5, range: 400, speed: 1800, startup: 0.12, damage: 40, chip: 0.5, blows: 12, blowDamage: 9, lastDamage: 92, distance: 130, seconds: 0.7, wallTime: 0.17, lift: 215, recovery: 0.45 },
    B: { label: '究極必殺 ↓↘→↓↙←', title: '絕境老李', cost: 5, open: 84, range: 460, speed: 2300, startup: 0.1, damage: 50, chip: 0.4, pause: 24, blows: 22, blowDamage: 12, lastDamage: 206, top: 600, recovery: 0.55 },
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
    // On the ground a wave along the floor, wider and stronger the longer E is held; from the air a drop that takes a floating target down with it.
    E: {
      reach: (f, a) => 340 + (lee.data.E.fullRange - lee.data.E.range) * lee.skills.E.power(a),
      power: a => Math.min(1, (a.power || 0) / Math.max(1, secs(lee.data.E.charge))),
      cost: () => lee.data.E.cost,
      ready: () => '',
      start(f, sim, a) { f.vx = 0; f.relock.E = secs(lee.data.E.relock); if (f.y > 0) { a.drop = true; a.fixed = true; f.vy = 0; } },
      wave(f, sim, a) {
        const d = lee.data.E, t = sim.foe(f), q = lee.skills.E.power(a), r = d.range + (d.fullRange - d.range) * q;
        sim.emit('slam', { i: f.i, x: f.x, r, q });
        // The wave runs along the ground, so a jump clears it. A full one throws them up, high enough to be chased.
        if (!a.hit && sim.hittable(t) && t.y < 60 && sim.gap(f) <= r && !t.knock) a.hit = sim.hit(f, t, { kind: 'E', move: q >= 1 ? 'E3' : 'E', dmg: d.damage + (d.fullDamage - d.damage) * q, chip: d.chip * (1 - 0.5 * q), stun: d.stun + 0.25 * q, block: 0.25 + 0.15 * q, push: 0, freeze: 11 + Math.round(7 * q), y: 60, knock: q >= 1 ? { distance: 40, seconds: 1.25, lift: 260, launch: true } : null }) === 'hit';
        if (sim.gap(f) <= r && (a.hit || t.block)) { sim.mark(t, 'slow', d.slowTime, { power: d.slow }); sim.mark(t, 'reveal', d.reveal); }
      },
      tick(f, sim, a) {
        const d = lee.data.E, t = sim.foe(f), s = secs(d.startup);
        if (a.drop) {
          if (a.landed) { if (a.t >= a.landed + secs(a.hit ? 0.12 : d.recovery)) sim.end(f); return; }
          if (a.t < 7) return;
          sim.dash(f, 0, -d.fall * DT);
          if (!a.hit && sim.hittable(t) && (t.y > 40 || t.knock) && sim.gap(f) < 150 && t.y < f.y + 150 && t.y + 200 > f.y) a.hit = sim.hit(f, t, { kind: 'E', move: 'jE', dmg: d.damage, level: 'none', freeze: 12, dir: f.face, y: f.y + 40, knock: { distance: 50, seconds: Math.max(0.1, t.y / 2200), lift: 0, bounce: 0.6, spike: true } }) === 'hit';
          if (f.y <= 0) { a.landed = a.t; lee.skills.E.wave(f, sim, a); }
          return;
        }
        // Held: the arms stay up. Let go, or full, and it comes down.
        if (a.t === s && !a.down) {
          if (f.in?.E && lee.skills.E.power(a) < 1) { a.power = (a.power || 0) + 1; a.t--; if (a.power % Math.max(1, Math.round(secs(d.charge) / 3)) === 0) sim.emit('charge', { i: f.i, q: lee.skills.E.power(a) }); return; }
          a.down = true; lee.skills.E.wave(f, sim, a);
        }
        if (f.jump || f.in?.u) a.up = true;        // up pressed during the stop is remembered
        if (a.t >= s + secs(a.hit ? d.hitRecovery : d.recovery + 0.12 * lee.skills.E.power(a))) { sim.end(f); if (a.up && a.hit && sim.chasable(t)) f.jump = 8; }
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
    // Leg up, one full turn on the spot of the other foot, and from there kick after kick, carrying the target off the ground.
    A: {
      reach: 520,
      cost: () => lee.data.A.cost,
      ready: f => f.y > 0 ? 'wait' : '',
      start(f, sim, a) {
        const d = lee.data.A; f.vx = 0; a.fixed = true; a.dir = f.face; a.safe = secs(d.startup) + 3; a.left = d.range; a.step = 'rush'; a.n = 0;
        sim.freeze = Math.max(sim.freeze, 28); sim.emit('super', { i: f.i, small: d.title, count: d.blows + 2 });
      },
      tick(f, sim, a) {
        const d = lee.data.A, t = sim.foe(f), dist = (t.x - f.x) * a.dir;
        if (a.step === 'rest') { if (f.y <= 0 && a.t >= a.until) sim.end(f); return; }
        if (sim.phase !== 'play') { a.fixed = false; a.step = 'rest'; a.until = a.t + 10; return; }
        const rest = () => { a.step = 'rest'; a.fixed = false; a.until = a.t + secs(d.recovery); };
        if (a.step === 'rush') {
          if (a.t < secs(d.startup)) return;
          const up = t.knock || t.bounce ? Math.max(0, t.y - 20) : 0;              // someone still in the air is met in the air
          if (dist > -40 && dist <= 125 && Math.abs(t.y - f.y) < 150 && sim.hittable(t)) {
            const r = sim.hit(f, t, { kind: 'A', dmg: d.damage, chip: d.chip, stun: 0.8, block: 0.3, push: 0, freeze: 13, dir: a.dir, y: t.y + 190 });
            if (r !== 'hit') { rest(); return; }
            // Counts as a few hits, not fourteen, towards the length of a combo. The second one in the same combo is shorter and is its end.
            f.seen.supers = (f.seen.supers || 0) + 1; Object.assign(a, { scale: f.scale, step: 'blows', safe: 1e9, chain: f.chain + 3, last: f.seen.supers > 1 || t.spent }); if (f.seen.supers > 1) a.n = d.blows / 2; lee.skills.A.next(f, sim, a, t); return;
          }
          const go = Math.min(a.left, d.speed * DT, dist > 100 ? dist - 100 : Infinity), rise = Math.max(-30, Math.min(30, up - f.y)); a.left -= Math.max(go, 6); sim.dash(f, a.dir * go, rise);
          if (a.left <= 0) rest();
          return;
        }
        // Each kick drives the body a little further and higher; he goes with it.
        const n = a.t - a.from, u = Math.min(1, n / a.beat), e = u * u * (3 - 2 * u);
        t.held = 3; t.knock = t.bounce = null; t.stun = 40; t.vx = t.vy = 0; t.x = a.x0 + (a.x1 - a.x0) * e; t.y = a.y0 + (a.y1 - a.y0) * e;
        f.pass = 2; f.x = inside(t.x - a.dir * (a.n < BLIND.spin ? 118 : 100)); f.y = Math.max(0, t.y - 12);
        if (n < a.beat) return;
        if (a.n < d.blows) {
          sim.hit(f, t, { kind: 'A', dmg: d.blowDamage, scale: a.scale, level: 'none', stun: 0.8, push: 0, freeze: a.n < 4 ? 6 : 4, dir: a.dir, y: t.y + (a.n >= BLIND.spin ? 150 : a.n % 2 ? 130 : 165) });
          a.n++; if (a.n === BLIND.spin) { a.spin = a.t; sim.emit('flare', { i: f.i }); }
          lee.skills.A.next(f, sim, a, t);
        } else {
          // Against the wall it hangs a little longer: the second one is meant to be easier there.
          const stop = t.x + a.dir * d.distance; t.held = 0;
          sim.hit(f, t, { kind: 'A2', dmg: d.lastDamage, scale: a.scale, level: 'none', freeze: 22, dir: a.dir, y: t.y + 150, knock: { distance: d.distance, seconds: d.seconds + (inside(stop) === stop ? 0 : d.wallTime), lift: d.lift } });
          f.chain = a.chain; if (a.last) t.spent = true; f.after = { k: 'A', t: 9 }; f.vy = -420; f.vx = 0; sim.end(f);
        }
      },
      next(f, sim, a, t) { const n = a.n, end = n >= lee.data.A.blows; Object.assign(a, { from: a.t, beat: end ? BLIND.end : at(BLIND.beat, n), x0: t.x, y0: t.y, x1: inside(t.x + a.dir * (end ? 6 : 15)), y1: end ? t.y : Math.max(at(BLIND.high, n), t.y * 0.86) }); },
    },
    // The big one. The first kick lands and everything stops; the body sails far off, he appears where it is going and kicks it back.
    // Each flight is shorter and quicker than the last, until it is a blur. Then up above it, and one foot through the belly, all the way down.
    B: {
      reach: 560,
      cost: () => lee.data.B.cost,
      ready: f => f.y > 0 ? 'wait' : '',
      start(f, sim, a) {
        const d = lee.data.B; f.vx = 0; a.fixed = true; a.dir = f.face; a.safe = secs(d.startup) + 4; a.left = d.range; a.step = 'rush'; a.n = 0;
        sim.freeze = Math.max(sim.freeze, d.open); sim.emit('super', { i: f.i, big: d.title, count: d.blows + 2 });
      },
      // Send the target off towards side p. One flight = he watches it go, vanishes, and is there first.
      fly(f, sim, a, t) {
        const d = lee.data.B, n = a.n, up = d.top * at(TEMPO.high, n), to = Math.max(WALL + 130, Math.min(sim.width - WALL - 130, t.x + a.p * at(TEMPO.far, n))), far = Math.abs(to - t.x) / at(TEMPO.far, n);
        Object.assign(a, { from: a.t, x0: t.x, y0: t.y, x1: to, y1: Math.max(up, t.y), hx: f.x, hy: f.y, beat: Math.max(3, Math.round(at(TEMPO.beat, n) * (0.4 + 0.6 * Math.min(1, far)))) });
      },
      tick(f, sim, a) {
        const d = lee.data.B, t = sim.foe(f), dist = (t.x - f.x) * a.dir, n = a.t - a.from, u = Math.min(1, n / a.beat);
        if (a.step === 'rest') { if (a.flip && f.y > 0) f.vy += GRAVITY * 0.36 * DT; if (f.y <= 0 && a.t >= a.until) sim.end(f); return; }
        if (a.step === 'ride') {                  // standing on it, down to the ground; a knockout does not interrupt this
          t.held = 3; t.x = a.x1; t.y = a.y1 * (1 - u * u); f.x = t.x; f.y = t.y + STOMP; f.pass = 2; if (t.knock) t.knock.t = 30;
          if (u < 1) return;
          t.held = 0; t.y = 0; t.spent = true; t.knock = t.bounce = null; t.stun = 0; t.down = t.hp > 0 ? secs(RULES.down) + 34 : 1e9;
          // Never stands there: the foot that went in is the one he leaves with, one slow turn backwards.
          sim.freeze = Math.max(sim.freeze, 4); sim.emit('crash', { i: f.i, x: t.x }); sim.emit('spring', { i: f.i, x: t.x });
          a.step = 'rest'; a.fixed = false; a.flip = a.t; a.until = a.t + 30; f.vy = 800; f.vx = -f.face * 330;
          return;
        }
        if (sim.phase !== 'play') { a.gone = false; a.fixed = false; a.step = 'rest'; a.until = a.t + 20; return; }
        if (a.step === 'rush') {
          if (a.t < secs(d.startup)) return;
          if (dist > -40 && dist <= 125 && t.y < 230 && sim.hittable(t)) {
            const r = sim.hit(f, t, { kind: 'B', dmg: d.damage, chip: d.chip, stun: 1.2, block: 0.35, push: 0, freeze: d.pause, dir: a.dir, y: t.y + 170, spare: true });
            if (r !== 'hit') { a.step = 'rest'; a.until = a.t + secs(d.recovery); return; }
            a.scale = f.scale; a.step = 'dance'; a.safe = 1e9; a.p = a.dir; lee.skills.B.fly(f, sim, a, t);
            return;
          }
          const go = Math.min(a.left, d.speed * DT, dist > 100 ? dist - 100 : Infinity); a.left -= go; sim.dash(f, a.dir * go);
          if (a.left <= 0) { a.step = 'rest'; a.until = a.t + secs(d.recovery); }
          return;
        }
        // The body flies fast at first and hangs towards the end, where the next kick is waiting.
        const e = 1 - (1 - u) * (1 - u) * (a.beat > 9 ? 1 - u : 1), last = a.step === 'above';
        t.held = 3; t.vx = t.vy = 0; t.x = a.x0 + (a.x1 - a.x0) * e; t.y = a.y0 + (a.y1 - a.y0) * e; t.face = a.p;
        if (a.beat > 7) { t.stun = 0; t.knock = { dir: a.p, v: 0, t: Math.round(60 * (0.9 - 0.4 * u)), full: 60, y0: t.y, lift: 0, bounce: 0, wall: null, splat: true }; } else { t.knock = null; t.stun = 20; }
        f.pass = 2;
        const stay = Math.floor(a.beat * (last ? 0.25 : 0.5)), back = stay + Math.max(1, Math.floor(a.beat * 0.22));
        a.gone = n >= stay && n < back;
        if (n < stay) { f.x = a.hx; f.y = a.hy; }
        else if (!last) { f.x = inside(a.x1 + a.p * 112); f.y = a.y1; f.face = -a.p; }
        else { const v = Math.max(0, n - a.beat + 6) / 6; f.x = a.x1; f.y = a.y1 + STOMP + 230 * (1 - v * v); }
        if (n < a.beat) return;
        if (!last) {
          a.n++;
          sim.hit(f, t, { kind: 'B', dmg: d.blowDamage, scale: a.scale, level: 'none', stun: 1, push: 0, freeze: at(TEMPO.stop, a.n - 1), dir: -a.p, y: t.y + 150, spare: true });
          a.p = -a.p;
          if (a.n < d.blows) lee.skills.B.fly(f, sim, a, t);
          else Object.assign(a, { step: 'above', from: a.t, x0: t.x, y0: t.y, x1: t.x, y1: t.y + 170, hx: f.x, hy: f.y, beat: 34 });
        } else {
          sim.hit(f, t, { kind: 'B2', dmg: d.lastDamage, scale: a.scale, level: 'none', freeze: 26, dir: f.face, y: t.y + 100, knock: { distance: 0, seconds: 1, lift: 0 } });
          t.held = 3; Object.assign(a, { step: 'ride', from: a.t, y1: t.y, x1: t.x, beat: 13 });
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
  afterPose: { A: 'heel', Q: 'palm', R: 'high', Q2: 'flat', Q2low: 'sweep', G: 'slam' },
  pose(f, a, p, sim) {
    const d = lee.data;
    if (a.k === 'Q') return a.second ? p('flat') : p('charge');
    if (a.k === 'W') return p('leap');
    if (a.k === 'E' && a.drop) return p(a.landed ? 'slam' : 'drop');
    if (a.k === 'E') { const pw = lee.skills.E.power(a); return a.down || !pw && a.t >= secs(d.E.startup) - 2 ? p('slam') : p('raise', { sy: 1 + 0.05 * pw }); }
    if (a.k === 'R') { const u = a.t / secs(d.R.startup); return p(u < 0.3 ? 'knee' : u < 0.8 ? 'turn' : 'high'); }
    if (a.k === 'B') {
      if (a.step === 'rush') return p(a.t <= 0 && sim.freeze ? sim.freeze > d.B.open * 0.67 ? 'raise' : 'knee' : a.t < 3 ? 'knee' : 'dash');
      if (a.step === 'rest') { const u = a.flip ? Math.min(1, (a.t - a.flip) / 40) : 1; return f.y > 0 ? u < 1 || f.y > 60 ? p('tuck', { tilt: -6.283 * (u * 1.25 - 0.25 * u * u * u * u * u), pivot: 105 }) : p('low', { sy: 1.05 }) : p(a.until - a.t > 0 ? 'crouch' : 'low'); }
      if (a.step === 'ride') return p('stomp');
      const n = a.t - a.from, kick = KICKS[a.n % KICKS.length];
      if (n < Math.floor(a.beat * (a.step === 'above' ? 0.25 : 0.5))) return p(kick);
      return a.step === 'above' ? p(n < a.beat - 6 ? 'drop' : 'stomp') : p(n < a.beat - 1 && a.beat > 6 ? 'turn' : KICKS[(a.n + 1) % KICKS.length]);
    }
    if (a.k === 'A') {
      if (a.step === 'rush') { const n = a.t - secs(d.A.startup); return n < 0 ? p('ready') : p(['turn', 'turn', 'high', 'high'][Math.floor(n / 3) % 4], { flip: Math.floor(n / 3) % 4 === 1 || Math.floor(n / 3) % 4 === 2 && n % 12 < 7 }); }
      if (a.step === 'rest') return p(f.y > 0 ? 'tuck' : 'low');
      const n = a.t - a.from; if (!a.n) return n < a.beat - 3 ? p('high', { lunge: 10 }) : p('flyKnee');
      if (a.n >= BLIND.spin) { const s = Math.floor((a.t - a.spin) / 2.5) % 4; return a.n >= d.A.blows && n > a.beat - 3 ? p('heel') : p(s % 2 ? 'high' : 'turn', { flip: s > 1 }); }
      // The leg that kicked comes back while the other knee comes up.
      if (n > a.beat - 3 && a.beat > 5) return p(a.n % 2 ? 'flyKnee' : 'turn', { tilt: -0.1 });
      const [name, tilt] = at(BLIND.look, a.n - 1); return p(name, { tilt, lunge: 16 * Math.max(0, 1 - n / 3) });
    }
    return null;
  },
};
// Until 汎 is ready, 堂堂 may borrow this kit. It shares the same numbers, so tuning one tunes both.
export const tangLee = { ...lee, id: 'tang-lee', name: '堂堂', model: tang };
