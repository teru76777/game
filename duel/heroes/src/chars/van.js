// Kit 2, 汎: a hunter who keeps his distance. Close up D is a punch, further off the same key is the crossbow on his wrist.
// Every number is a unit, a second or a point. What he shares with kit 1 (walking, kicks, throws, rolls) comes from the same routines.
import { hunter } from './hunter.js';
import { DT, secs, inside } from '../core/const.js';
const at = (list, n) => list[Math.min(n, list.length - 1)];
// The small super: three tumbles past the target, three bolts each. Ticks a tumble takes, and when in it the bolts go off.
export const PASS = { beat: [36, 31, 27], shots: [0.52, 0.7, 0.88], roll: 0.44, wide: 225, last: 24 };
// The big one: ticks until the next bolt, and how long the street holds its breath for each. It takes three shots to get going.
export const STORM = { beat: [9, 7, 6, 5, 4, 4, 3], stop: [6, 4, 3, 2, 2, 1], room: 350, last: 22, laugh: 72, line: '嘿嘿，又C了小偉一把' };
// A bolt leaves the wrist. `up` is the angle: 0 straight ahead, 1 = 45 degrees.
const loose = (f, sim, kind, o = {}) => {
  const [hx, hy] = o.from || [92, 196]; sim.shoot(f, { kind, dir: f.face, x: f.x + f.face * hx, y: f.y + hy, px: f.x + f.face * hx, py: f.y + hy, speed: o.speed, vy: (o.up || 0) * o.speed, left: o.range, size: o.size || [64, 12], hard: f.status.hunt ? van.data.R.power : 1, ...o.more });
  sim.emit('shoot', { i: f.i, k: kind, x: f.x + f.face * hx, y: f.y + hy, up: o.up || 0 });
};
// What a bolt does when it arrives.
const strike = (f, t, sim, s, d, h) => { const sharp = s.sharp ? van.data.Q.sharp : 1; return sim.hit(f, t, { dmg: d.damage * s.hard * sharp, chip: d.chip, dir: s.dir, stun: d.stun, block: d.block, push: d.push, freeze: d.freeze + (s.sharp ? 5 : 0), level: d.level, y: Math.max(t.y + 40, Math.min(t.y + 230, s.y)), ...h }); };
export const van = {
  id: 'van', name: '堂堂', model: hunter, title: '汎',
  stats: { hp: 1500, walk: 400, jump: 1500 },
  normals: {
    D: { label: '拳 D', range: 180, damage: 26, startup: 0.08, active: 0.05, recovery: 0.17, stun: 0.36, block: 0.15, push: 20, freeze: 8, level: 'mid', height: [192, 222] },
    F: { label: '腳 F', range: 230, damage: 38, startup: 0.15, active: 0.07, recovery: 0.26, stun: 0.46, block: 0.24, push: 44, freeze: 11, level: 'mid', height: [130, 182] },
    cD: { label: '蹲拳', range: 180, damage: 24, startup: 0.08, active: 0.05, recovery: 0.16, stun: 0.36, block: 0.15, push: 20, freeze: 8, level: 'mid', height: [104, 140] },
    cF: { label: '掃腿', range: 235, damage: 40, startup: 0.17, active: 0.08, recovery: 0.34, stun: 0.3, block: 0.2, push: 34, trip: 110, freeze: 10, level: 'low', height: [4, 60] },
    jD: { label: '跳拳', range: 175, damage: 30, startup: 0.07, active: 0.2, recovery: 0.5, stun: 0.42, block: 0.24, push: 14, freeze: 9, level: 'high', height: [60, 165] },
    jF: { label: '跳腳', range: 225, damage: 42, startup: 0.1, active: 0.22, recovery: 0.5, stun: 0.5, block: 0.28, push: 18, freeze: 12, level: 'high', height: [20, 150] },
  },
  moves: {
    run: { label: '跑步', speed: 680 },
    hop: { label: '後跳', range: 230, seconds: 0.35, height: 60, safe: 0.15, relock: 0.25 },
    roll: { label: '翻滾 D＋F', range: 290, seconds: 0.4, recovery: 0.1, safe: 0.36, relock: 0.5 },
    grab: { label: '摔 前或後＋D', range: 135, damage: 110, startup: 0.05, recovery: 0.32, escape: 0.16, distance: 130 },
    dive: { startup: 0.1 },
    chase: { label: '追上去 挑空後按上', seconds: 0.26 },
  },
  // Only the kicks are ordinary motion moves; the punches of the same motions are shots, see skills.
  arts: {
    '214K': { label: '後空翻踢', range: 195, step: 40, damage: 50, heft: 2, startup: 0.14, active: 0.12, recovery: 0.2, hitRecovery: 0.04, rise: 170, takeoff: 0.09, airtime: 0.52, back: 250, block: 0.26, chip: 0.2, push: 30, freeze: 13, fling: 40, flingTime: 1.35, lift: 300, level: 'mid', height: [70, 330], look: ['tuck', 'flipKick'], trail: [92, 250, 380, -0.9], chase: true },
    '236K': { label: '滑鏟', quick: true, range: 215, step: 330, damage: 50, heft: 2, startup: 0.12, active: 0.24, recovery: 0.3, hitRecovery: 0.16, block: 0.24, chip: 0.2, push: 30, freeze: 11, fling: 120, flingTime: 0.46, lift: 70, level: 'low', height: [0, 70], look: ['crouch', 'slide'], trail: [150, 26, 300, 1.35] },
  },
  easy: { '': '236P', f: '236K', b: '214P', d: '22P', fd: '623P', bd: '214K' },
  data: {
    bolt: { label: '弩箭 D', startup: 0.1, recovery: 0.2, every: 0.36, damage: 22, speed: 1380, range: 270, stun: 0.3, block: 0.14, chip: 0.2, push: 14, freeze: 4, level: 'mid', mag: 3, reload: 0.7 },
    dive: { label: '空中斜射', startup: 0.1, recovery: 0.12, damage: 48, speed: 1500, range: 400, stun: 0.42, block: 0.24, chip: 0.2, push: 16, freeze: 9, level: 'mid' },
    '236P': { label: '重弩', startup: 0.32, recovery: 0.36, damage: 78, speed: 1500, range: 860, stun: 0.55, block: 0.32, chip: 0.25, push: 46, freeze: 13, level: 'mid' },
    '623P': { label: '對空仰射', startup: 0.1, recovery: 0.36, damage: 78, speed: 900, range: 420, block: 0.24, chip: 0.2, push: 30, freeze: 13, level: 'mid', up: 1.05 },
    '214P': { label: '退射三連', startup: 0.12, recovery: 0.38, step: 85, damage: 26, speed: 1650, range: 400, stun: 0.52, block: 0.2, chip: 0.2, push: 10, freeze: 5, level: 'mid' },
    '22P': { label: '貼地箭', startup: 0.16, recovery: 0.36, damage: 45, speed: 1350, range: 440, block: 0.22, chip: 0.2, push: 24, freeze: 9, level: 'low' },
    Q: { label: 'Q 翻滾', cost: 0.5, range: 250, seconds: 0.24, safe: 0.15, relock: 0.7, sharp: 1.6, sharpTime: 3, hide: 0.8 },
    W: { label: '三環 被動', rings: 3, seconds: 3, share: 0.06 },
    E: { label: 'E 推開', cost: 1, range: 380, relock: 2.5, startup: 0.2, recovery: 0.3, damage: 60, distance: 430, seconds: 0.4, pin: 1.2, block: 0.35, guardPush: 1750 },
    R: { label: 'R 狩獵時間', cost: 2, seconds: 8, startup: 0.34, power: 1.3, pace: 1.25 },
    A: { label: '必殺 ↓↘→↓↘→', title: '九哥看我', cost: 2.5, range: 700, speed: 2600, startup: 0.12, damage: 30, chip: 0.6, blows: 9, blowDamage: 10, ringDamage: 16, lastDamage: 72, distance: 470, seconds: 0.7, lift: 170, recovery: 0.45 },
    B: { label: '究極必殺 ↓↘→↓↙←', title: '又C了一把', cost: 5, open: 160, range: 760, speed: 3000, startup: 0.1, damage: 50, chip: 0.4, blows: 30, blowDamage: 6, ringDamage: 10, lastDamage: 190, recovery: 0.5 },
  },
  // D reaches as far as a fist does; beyond that it is the crossbow. In the air it shoots down at whoever is not right there.
  shift(f, sim, k) {
    if (k !== 'D') return ''; const t = sim.foe(f), gap = sim.gap(f);
    if (f.y > 0) return gap > 215 || f.y - t.y > 190 ? 'dive' : '';
    return gap > 176 ? 'bolt' : '';
  },
  // Third blow in a row on the same target: the silver ring closes. Counts every blow that lands, none that is guarded.
  extra(f, t, sim, h) {
    if (h.kind === 'A' || h.kind === 'B' || h.kind === 'A2' || h.kind === 'B2') return 0; const d = van.data.W, r = t.status.ring, n = r?.by === f.i ? r.n + 1 : 1;
    if (n < d.rings) { sim.mark(t, 'ring', d.seconds, { by: f.i, n }); return 0; }
    delete t.status.ring; sim.emit('ring', { i: f.i, t: t.i, x: t.x, y: t.y + 140 }); return sim.def(t).stats.hp * d.share;
  },
  skills: {
    // The ordinary shot. Three to a magazine; once the bolt is away, stepping back, hopping, jumping or tumbling cuts the rest short.
    bolt: {
      reach: 440, cost: () => 0,
      ready: f => f.y > 0 ? 'wait' : f.reload > 0 ? (f.reload < 16 ? 'wait' : 'reload') : '',
      start(f, sim, a) { f.vx = 0; a.low = !!f.in?.d; f.crouch = a.low; f.relock.bolt = secs(van.data.bolt.every); },
      tick(f, sim, a) {
        const d = van.data.bolt, s = secs(d.startup); f.crouch = a.low;
        if (a.t === s) { const sharp = !!f.status.sharp; delete f.status.sharp; loose(f, sim, 'bolt', { from: a.low ? [96, 118] : [100, 196], speed: d.speed, range: d.range, more: { sharp } }); van.spend(f, sim); a.soft = true; }
        if (a.t >= s + 2) a.loose = true;
        if (a.t >= s + secs(d.recovery)) sim.end(f);
      },
    },
    // From the air, down at them. The recoil lifts him a little and carries him back.
    dive: {
      reach: 520, cost: () => 0, ready: f => f.y > 0 ? (f.relock.dive ? 'wait' : '') : 'wait',
      start(f, sim, a) { a.fixed = true; f.vx = f.vy = 0; f.relock.dive = secs(0.5); const t = sim.foe(f); if (t.x !== f.x) f.face = Math.sign(t.x - f.x); const drop = f.y + 170 - (t.y + 120), far = Math.max(60, Math.abs(t.x - f.x) - 90); a.up = -Math.max(0.12, Math.min(1.7, drop / far)); },
      tick(f, sim, a) {
        const d = van.data.dive, s = secs(d.startup);
        if (a.t === s) { const sharp = !!f.status.sharp; delete f.status.sharp; const v = a.up < -1 ? d.speed / 1.5 : a.up < -0.5 ? d.speed / 1.2 : d.speed; loose(f, sim, 'dart', { from: [70, 170], speed: v, up: a.up, range: d.range, size: [50, 26], more: { sharp } }); a.fixed = false; f.vy = 330; f.vx = -f.face * 190; f.pace = 260; }
        if (a.t >= s + secs(d.recovery)) sim.end(f);
      },
    },
    // One heavy bolt from the big crossbow: slow to raise, goes through waves and right across the street.
    '236P': {
      reach: 760, cost: () => 0, ready: f => f.y > 0 ? 'wait' : '', start(f) { f.vx = 0; },
      tick(f, sim, a) { const d = van.data['236P'], s = secs(d.startup); if (a.t === s) { loose(f, sim, 'heavy', { from: [118, 200], speed: d.speed, range: d.range, size: [110, 26], more: { breaks: 1 } }); f.slide = -f.face * 420; a.soft = true; } if (a.t >= s + 6) a.loose = true; if (a.t >= s + secs(d.recovery)) sim.end(f); },
    },
    // Up over the head at whoever is jumping in.
    '623P': {
      reach: 260, cost: () => 0, ready: f => f.y > 0 ? 'wait' : '', start(f) { f.vx = 0; },
      tick(f, sim, a) { const d = van.data['623P'], s = secs(d.startup); if (a.t === s) for (const [n, up] of [[0, d.up], [1, d.up * 1.9], [2, d.up * 0.56]]) loose(f, sim, 'sky', { from: [44, 262], speed: d.speed / (0.72 + 0.4 * up), up, range: d.range / (0.72 + 0.4 * up), size: [54, 54], more: { set: sim.tick, n } }); if (a.t >= s + 10) a.soft = true; if (a.t >= s + secs(d.recovery)) sim.end(f); },
    },
    // Shoots while giving ground, up to three times: keep pressing D.
    '214P': {
      reach: 520, cost: () => 0, ready: f => f.y > 0 ? 'wait' : '', start(f, sim, a) { f.vx = 0; a.n = 1; a.from = 0; a.fixed = true; },
      tick(f, sim, a) {
        const d = van.data['214P'], s = secs(d.startup), n = a.t - a.from; if (n < s + 3) sim.dash(f, -f.face * d.step / (s + 3) * (a.n > 1 ? 1 : 0.6));
        if (n === s) { const sharp = !!f.status.sharp; delete f.status.sharp; loose(f, sim, 'bolt', { from: [100, 196], speed: d.speed, range: d.range, more: { sharp, trio: a.n } }); a.soft = a.n > 2; }
        if (a.n < 3 && n >= s + 4 && f.want?.k === 'D') { f.want = null; a.n++; a.from = a.t; a.soft = false; sim.emit('dash', { i: f.i, k: 'hop' }); return; }
        if (n >= s + secs(d.recovery)) { a.soft = true; sim.end(f); }
      },
    },
    // Along the ground: guard it crouching, or jump.
    '22P': {
      reach: 560, cost: () => 0, ready: f => f.y > 0 ? 'wait' : '', start(f, sim, a) { f.vx = 0; a.low = true; f.crouch = true; },
      tick(f, sim, a) { const d = van.data['22P'], s = secs(d.startup); f.crouch = true; if (a.t === s) { loose(f, sim, 'low', { from: [96, 34], speed: d.speed, range: d.range, size: [64, 20] }); a.soft = true; } if (a.t >= s + 6) a.loose = true; if (a.t >= s + secs(d.recovery)) sim.end(f); },
    },
    // A quick tumble either way, through whoever is there. Fills the magazine and sharpens the next bolt.
    Q: {
      cost: () => van.data.Q.cost, ready: f => f.y > 0 ? 'wait' : '',
      start(f, sim, a) {
        const d = van.data.Q; a.dir = f.want0 || (f.in ? (f.in.r ? 1 : 0) - (f.in.l ? 1 : 0) : 0) || -f.face; a.fixed = true; a.safe = secs(d.safe); f.vx = 0; f.relock.Q = secs(d.relock); f.reload = 0; f.mag = van.data.bolt.mag; delete f.relock.bolt; a.x0 = f.x;
        sim.mark(f, 'sharp', d.sharpTime); if (f.status.hunt && !f.status.reveal) { sim.mark(f, 'hide', d.hide); sim.emit('hide', { i: f.i, x: f.x }); } sim.emit('dash', { i: f.i, k: 'tumble' });
      },
      tick(f, sim, a) {
        const d = van.data.Q, n = secs(d.seconds), u = Math.min(1, (a.t + 1) / n), w = Math.min(1, a.t / n), e = u * (2 - u) - w * (2 - w); if (a.t < n) sim.dash(f, a.dir * d.range * e);
        if (a.t >= n - 1) { const t = sim.foe(f); if (t.x !== f.x) f.face = Math.sign(t.x - f.x); sim.end(f); f.after = { k: 'Q', t: 7 }; }
      },
    },
    // Shoves them away, guarded or not. Into a wall it nails them there.
    E: {
      reach: 400, cost: () => van.data.E.cost, ready: f => f.y > 0 ? 'wait' : '',
      start(f) { f.vx = 0; f.relock.E = secs(van.data.E.relock); },
      tick(f, sim, a) {
        const d = van.data.E, t = sim.foe(f), s = secs(d.startup);
        if (a.t === s) {
          sim.emit('shoot', { i: f.i, k: 'shove', x: f.x + f.face * 110, y: f.y + 196, up: 0 }); f.slide = -f.face * 620; const ahead = (t.x - f.x) * f.face;
          if (sim.hittable(t) && ahead > -30 && ahead <= d.range && t.y < 260) { const r = sim.hit(f, t, { kind: 'E', dmg: d.damage * (f.status.hunt ? van.data.R.power : 1), chip: 0.3, block: d.block, push: 0, freeze: 14, dir: f.face, y: t.y + 170, knock: { distance: d.distance, seconds: d.seconds, lift: 46, pin: d.pin } }); a.hit = r === 'hit'; if (r === 'guard') t.slide = f.face * d.guardPush; }
        }
        if (a.t >= s + 4) a.soft = true; if (a.t >= s + 8) a.loose = true; if (a.t >= s + secs(d.recovery)) sim.end(f);
      },
    },
    // Night falls for him: harder bolts, quicker towards the prey, and every tumble makes him vanish for a moment.
    R: {
      cost: () => van.data.R.cost, ready: f => f.y > 0 ? 'wait' : f.status.hunt ? 'on' : '',
      start(f, sim) { f.vx = 0; sim.emit('hunt', { i: f.i, x: f.x }); },
      tick(f, sim, a) { const d = van.data.R; if (a.t === 6) sim.mark(f, 'hunt', d.seconds); if (a.t >= secs(d.startup)) sim.end(f); },
    },
    // 九哥看我: one bolt nails them where they stand, then three tumbles past them with three bolts each, and a kick to send them off.
    A: {
      reach: 720, cost: () => van.data.A.cost, ready: f => f.y > 0 ? 'wait' : '',
      start(f, sim, a) { const d = van.data.A; f.vx = 0; a.fixed = true; a.dir = f.face; a.safe = secs(d.startup) + 3; a.step = 'rush'; a.n = 0; sim.freeze = Math.max(sim.freeze, 28); sim.emit('super', { i: f.i, small: d.title, count: d.blows + 2 }); },
      tick(f, sim, a) {
        const d = van.data.A, t = sim.foe(f);
        if (a.step === 'rest') { if (f.y <= 0 && a.t >= a.until) sim.end(f); return; }
        const rest = () => { a.step = 'rest'; a.fixed = false; a.until = a.t + secs(d.recovery); };
        if (sim.phase !== 'play') { t.held = 0; a.fixed = false; a.step = 'rest'; a.until = a.t + 10; return; }
        if (a.step === 'rush') { if (a.t === secs(d.startup)) loose(f, sim, 'nailA', { from: [104, 196], speed: d.speed, range: d.range, size: [120, 120] }); if (a.t > secs(d.startup) && !sim.shots.some(s => s.i === f.i && s.kind === 'nailA' && !s.gone)) rest(); return; }
        // Held where the first bolt caught them, a little higher with every pass.
        const n = a.t - a.from, u = Math.min(1, n / a.beat); t.held = 3; t.knock = t.bounce = null; t.stun = 40; t.vx = t.vy = 0; t.y = a.y0 + (a.y1 - a.y0) * u; f.pass = 2;
        if (a.step === 'pass') {
          const w = Math.min(1, u / PASS.roll), e = w * w * (3 - 2 * w); f.x = inside(a.x0 + (a.x1 - a.x0) * e); f.y = 0; if (u >= PASS.roll * 0.9) f.face = t.x === f.x ? f.face : Math.sign(t.x - f.x);
          while (a.shot < 3 && u >= PASS.shots[a.shot]) { a.shot++; a.n++; const ring = a.shot === 3; sim.emit('volley', { i: f.i, x: f.x, y: 120, tx: t.x, ty: t.y + 150 }); sim.hit(f, t, { kind: 'A', dmg: d.blowDamage + (ring ? d.ringDamage : 0), scale: a.scale, level: 'none', stun: 0.8, push: 0, freeze: ring ? 7 : 3, dir: Math.sign(t.x - f.x) || 1, y: t.y + 130 + 25 * a.shot }); if (ring) sim.emit('ring', { i: f.i, t: t.i, x: t.x, y: t.y + 140, big: 1 }); }
          if (u < 1) return; a.pass++;
          if (a.pass < PASS.beat.length) van.skills.A.next(f, sim, a, t); else Object.assign(a, { step: 'last', from: a.t, beat: PASS.last, x0: f.x, x1: inside(t.x + (Math.sign(f.x - t.x) || -a.dir) * 118), y0: t.y, y1: t.y });
          return;
        }
        // In close, one foot against the chest, and both fly apart.
        f.x = a.x0 + (a.x1 - a.x0) * Math.min(1, u * 1.7); f.face = Math.sign(t.x - f.x) || f.face;
        if (u < 1) return; t.held = 0; const dir = f.face;
        sim.hit(f, t, { kind: 'A2', dmg: d.lastDamage, scale: a.scale, level: 'none', freeze: 20, dir, y: t.y + 160, knock: { distance: d.distance, seconds: d.seconds, lift: d.lift, pin: 0.9 } }); f.chain = a.chain; if (a.last) t.spent = true;
        a.step = 'rest'; a.fixed = false; a.flip = a.t; a.until = a.t + 26; f.vy = 860; f.vx = -dir * 420; f.y = 1;
      },
      next(f, sim, a, t) { const side = Math.sign(f.x - t.x) || -a.dir, to = inside(t.x - side * PASS.wide); Object.assign(a, { step: 'pass', from: a.t, shot: 0, beat: PASS.beat[a.pass], way: f.face, x0: f.x, x1: to, y0: t.y, y1: [26, 52, 80][a.pass] }); sim.emit('dash', { i: f.i, k: 'tumble' }); },
    },
    // 又C了一把: a card, four cards, and then he simply stands there and does not stop shooting.
    B: {
      reach: 780, cost: () => van.data.B.cost, ready: f => f.y > 0 ? 'wait' : '',
      start(f, sim, a) { const d = van.data.B; f.vx = 0; a.fixed = true; a.dir = f.face; a.safe = secs(d.startup) + 4; a.step = 'rush'; a.n = 0; sim.freeze = Math.max(sim.freeze, d.open); sim.emit('super', { i: f.i, big: d.title, count: d.blows + 2 }); },
      tick(f, sim, a) {
        const d = van.data.B, t = sim.foe(f), n = a.t - a.from;
        if (a.step === 'rest') { if (a.won && a.t === a.won + 14) sim.emit('line', { i: f.i, s: STORM.line }); if (a.t >= a.until) sim.end(f); return; }
        if (a.step === 'rush') {
          if (sim.phase !== 'play') { a.fixed = false; a.step = 'rest'; a.until = a.t + 10; return; }
          if (a.t === secs(d.startup)) loose(f, sim, 'nailB', { from: [120, 150], speed: d.speed, range: d.range, size: [120, 150] });
          if (a.t > secs(d.startup) && !sim.shots.some(s => s.i === f.i && s.kind === 'nailB' && !s.gone)) { a.fixed = false; a.step = 'rest'; a.until = a.t + secs(d.recovery); } return;
        }
        // Held upright by the bolts themselves, with some street between the two.
        const u = Math.min(1, (a.t - a.t0) / 16), e = u * (2 - u); t.held = 3; t.knock = t.bounce = null; t.stun = 60; t.vx = t.vy = 0; t.y = a.y0 * (1 - e); t.x = a.x0 + (a.x1 - a.x0) * e; f.x = a.fx0 + (a.fx1 - a.fx0) * e; f.face = a.dir; t.face = -a.dir;
        if (a.step === 'storm') {
          if (n < at(STORM.beat, a.n)) return; a.n++; a.from = a.t; const ring = a.n % 3 === 0, y = t.y + 88 + a.n * 53 % 120;
          sim.emit('volley', { i: f.i, rapid: a.n, x: f.x, y: 118, tx: t.x, ty: y });
          sim.hit(f, t, { kind: 'B', dmg: d.blowDamage + (ring ? d.ringDamage : 0), scale: a.scale, level: 'none', stun: 1, push: 0, freeze: at(STORM.stop, a.n - 1), dir: f.face, y, spare: true });
          if (ring) sim.emit('ring', { i: f.i, t: t.i, x: t.x, y: t.y + 140 });
          if (a.n >= d.blows) Object.assign(a, { step: 'aim', from: a.t }); return;
        }
        // One breath, then the big one.
        if (n < STORM.last) return; t.held = 0; sim.emit('shoot', { i: f.i, k: 'stake', x: f.x + f.face * 125, y: 118, up: 0 });
        sim.hit(f, t, { kind: 'B2', dmg: d.lastDamage, scale: a.scale, level: 'none', freeze: 24, dir: f.face, y: t.y + 150, knock: { distance: 520, seconds: 0.72, lift: 170 } }); if (t.hp > 0) t.spent = true;
        a.step = 'rest'; a.fixed = false; a.won = a.t; a.until = a.t + STORM.laugh;
      },
    },
  },
  spend(f, sim) { f.mag = (f.mag ?? van.data.bolt.mag) - 1; if (f.mag <= 0) { f.mag = 0; f.reload = secs(van.data.bolt.reload); sim.emit('reload', { i: f.i }); } },
  // Runs once per tick of the clock, also while he is hit: the magazine fills by itself.
  clock(f, sim) { f.mag ??= van.data.bolt.mag; if (f.reload > 0 && !--f.reload) { f.mag = van.data.bolt.mag; sim.emit('loaded', { i: f.i }); } if (f.mag < van.data.bolt.mag && !(f.reload > 0) && !f.act) { f.rest = (f.rest || 0) + 1; if (f.rest > 70) { f.mag = van.data.bolt.mag; f.rest = 0; sim.emit('loaded', { i: f.i }); } } else f.rest = 0; },
  // In the air every bolt uses up two or three blows' worth of the fall: his strength is the distance, not the long combo.
  shots: {
    bolt: { hit(f, t, sim, s) { const d = van.data[s.trio ? '214P' : 'bolt']; strike(f, t, sim, s, d, { kind: 'bolt', heft: 2, move: s.trio ? 'trio' + s.trio : 'bolt' }); } },
    dart: { hit(f, t, sim, s) { const up = !!(t.knock || t.bounce); strike(f, t, sim, s, van.data.dive, { kind: 'bolt', heft: 2, move: 'dart', knock: up ? { distance: 60, seconds: 0.24, lift: 0, bounce: 0.6, spike: true } : null }); } },
    heavy: { hit(f, t, sim, s) { const up = !!(t.knock || t.bounce); strike(f, t, sim, s, van.data['236P'], { kind: 'heavy', heft: 3, move: '236P', knock: up ? { distance: 340, seconds: 0.58, lift: 60 } : null }); } },
    // Three in a fan, but only one of them counts.
    sky: { hit(f, t, sim, s) { for (const o of sim.shots) if (o.set === s.set && o !== s) o.gone ||= 1; strike(f, t, sim, s, van.data['623P'], { kind: 'heavy', heft: 2, move: '623P', knock: { distance: 330, seconds: 0.62, lift: 130 } }); } },
    low: { hit(f, t, sim, s) { strike(f, t, sim, s, van.data['22P'], { kind: 'bolt', heft: 2, move: '22P*', knock: { distance: 80, seconds: 0.4, lift: 60 } }); } },
    nailA: { hit(f, t, sim, s) { van.nail(f, t, sim, s, 'A'); } }, nailB: { hit(f, t, sim, s) { van.nail(f, t, sim, s, 'B'); } },
  },
  // The first bolt of a super. If it goes in, the rest follows from wherever they stand.
  nail(f, t, sim, s, k) {
    const d = van.data[k], a = f.act?.k === k && f.act.step === 'rush' ? f.act : null, r = sim.hit(f, t, { kind: k, dmg: d.damage, chip: d.chip, stun: 1, block: 0.35, push: 0, freeze: k === 'B' ? 22 : 13, dir: s.dir, y: t.y + 170, spare: k === 'B' });
    if (!a) return; if (r !== 'hit') { a.step = 'rest'; a.fixed = false; a.until = a.t + secs(d.recovery); return; }
    f.seen.supers = (f.seen.supers || 0) + 1; Object.assign(a, { scale: f.scale, safe: 1e9, chain: f.chain + 3, last: f.seen.supers > 1 || t.spent, pass: 0, from: a.t, y0: t.y });
    if (k === 'A') van.skills.A.next(f, sim, a, t); else { const x1 = inside(f.x + f.face * Math.max(STORM.room, Math.abs(t.x - f.x))); Object.assign(a, { step: 'storm', t0: a.t, dir: f.face, x0: t.x, x1, y0: t.y, fx0: f.x, fx1: inside(x1 - f.face * Math.max(STORM.room, Math.abs(t.x - f.x))) }); }
  },
  afterPose: { Q: 'low', G: 'slam', bolt: 'aim' },
  // Over backwards, the foot leading; the turn ends as the feet come down.
  early(f, a, p) {
    if (a.k !== '214K' || a.falling) return null; const d = van.arts['214K'], s = secs(d.startup), n = a.t - s, all = secs(d.takeoff) + secs(d.airtime) - s;
    return n < -2 ? p('crouch', { sy: 0.94 }) : n < 7 ? p('flipKick', { tilt: 0.1 - 0.1 * n, lunge: 10 }) : n < all ? p('roll', { box: 13, tilt: -0.6 - 5.6 * Math.min(1, (n - 7) / Math.max(1, all - 9)) }) : p('low');
  },
  pose(f, a, p, sim) {
    const d = van.data, s = secs(d[a.k]?.startup || 0), kick = n => Math.max(0, 1 - Math.max(0, n) / 7);
    if (a.k === 'bolt' || a.k === '214P') { const n = a.t - (a.from || 0) - s, name = a.low ? 'lowAim' : 'aim'; return p(name, { tilt: (n >= 0 ? -0.05 * kick(n) : -0.01) + (a.k === '214P' ? -0.05 : 0), lunge: n >= 0 ? -13 * kick(n) : 4 * Math.min(1, a.t / Math.max(1, s)), lift: a.k === '214P' && n < 3 ? 7 * Math.sin(Math.PI * Math.max(0, Math.min(1, (a.t - (a.from || 0)) / (s + 3)))) : 0 }); }
    if (a.k === 'dive') { const n = a.t - s; return p('airAim', { tilt: 0.2 + 0.32 * Math.min(1, -(a.up || 0)) - (n >= 0 ? 0.16 * kick(n) : 0), lunge: n >= 0 ? -8 * kick(n) : 0 }); }
    if (a.k === '236P') { const n = a.t - s; return n < 0 ? p(a.t < 5 ? 'windup' : 'heavyAim', { lunge: -6 * Math.min(1, a.t / s), tilt: -0.02 }) : p('heavyAim', { lunge: -26 * kick(n / 1.6), tilt: -0.1 * kick(n / 1.6) }); }
    if (a.k === '623P') { const n = a.t - s; return n < 0 ? p('low') : p('skyAim', { sy: 1 + 0.03 * kick(n), lunge: -6 * kick(n) }); }
    if (a.k === '22P') { const n = a.t - s; return n < 0 && a.t < 4 ? p('low') : p('kneel', { lunge: n >= 0 ? -10 * kick(n) : 0 }); }
    if (a.k === 'Q') { const u = Math.min(1, (a.t + 1) / secs(d.Q.seconds)), way = a.dir * f.face; return u > 0.86 ? p('low', { tilt: 0.06 * way }) : p('roll', { tilt: way * u * 6.6, lift: 10 * Math.sin(Math.PI * u) }); }
    if (a.k === 'E') { const n = a.t - s; return n < 0 ? p('heavyAim', { lunge: 8 * Math.min(1, a.t / s), tilt: 0.04 }) : p('heavyAim', { lunge: -34 * kick(n / 1.8), tilt: -0.15 * kick(n / 1.8) }); }
    if (a.k === 'R') return p('glasses', { sy: 1 + 0.02 * Math.min(1, a.t / 6) });
    if (a.k === 'A') {
      if (a.step === 'rush') return a.t < secs(d.A.startup) ? p('heavyAim', { lunge: 6 }) : p('heavyAim', { lunge: -26 * kick((a.t - secs(d.A.startup)) / 1.5), tilt: -0.1 * kick((a.t - secs(d.A.startup)) / 1.5) });
      if (a.step === 'rest') return a.flip && a.t - a.flip < 5 ? p('front', { lunge: 16, tilt: -0.05 }) : a.flip && f.y > 0 ? p('roll', { tilt: -6.283 * Math.min(1, (a.t - a.flip) / 24), lift: 0 }) : p('low');
      const n = a.t - a.from, u = Math.min(1, n / a.beat); if (a.step === 'last') return u < 0.45 ? p('dash') : u < 0.8 ? p('knee') : p('front', { lunge: 10 });
      // Over the shoulder, up on one knee, shoot; the next tumble starts from there.
      const r = u / PASS.roll, last = a.shot ? (u - PASS.shots[a.shot - 1]) * a.beat : 9; return r < 0.9 ? p('roll', { tilt: Math.sign((a.x1 - a.x0) * (a.way || f.face)) * r / 0.9 * 6.283, lift: 12 * Math.sin(Math.PI * r / 0.9) }) : r < 1 ? p('crouch') : p('kneel', { lunge: -12 * kick(last * 1.6), tilt: -0.05 * kick(last * 1.6) });
    }
    if (a.k === 'B') {
      const n = a.t - (a.from || 0); if (a.step === 'rush') return p('spray', { lunge: a.t < s ? 8 : -20 * kick(a.t - s) }); if (a.step === 'aim') return n < STORM.last - 2 ? p('spray', { lunge: 10 * Math.min(1, n / 12), tilt: 0.03 }) : p('recoil');
      // The first shots throw him back, then he leans into it and only shakes.
      if (a.step === 'storm') return a.n && a.n < 4 && n < 4 ? p('recoil', { lunge: -10 + 2 * n }) : p('spray', { lunge: a.n ? -9 + 4 * (n % 3) : 0, tilt: 0.015 * (a.n % 2 ? 1 : -1) });
      if (a.won === undefined) { const w = a.t - (a.until - secs(van.data.B.recovery)); return w >= 0 && w < 13 ? p('recoil', { lunge: -26 * kick(w / 1.6) }) : p('low'); } const w = a.t - a.won; return w < 9 ? p('recoil', { lunge: -30 * kick(w / 1.4) }) : w < 42 ? p('laugh', { lift: 5 * Math.abs(Math.sin(w * 0.38)), pivot: 1, tilt: 0.02 * Math.sin(w * 0.76) }) : p('point', { lift: 3 * Math.abs(Math.sin(w * 0.38)) });
    }
    return null;
  },
};
