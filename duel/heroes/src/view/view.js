// Everything on the canvas. Reads the match, never changes it.
import { STAGE, RULES, secs, clamp } from '../core/const.js';
import { play, call } from './sfx.js';
import { duck, hurry } from './music.js';
import { arrows, digit } from '../core/motion.js';
import { matter, makeMatter } from './matter.js';
import { spot, makeSweep, ringFire, footFire, spinFire, caption } from './fire.js';
import { opening, behind, actor, front, title, large, SNAP, IGNITE } from './opening.js';
import { Surge } from './surge.js';
import { isHunter, heard, hitLook, shot, rings, under, over, seen, pinned, night, storm, nightBehind, nightActor, nightFront, magazine, particle } from './hunter.js';
export const W = 1280, H = 720, GY = 622;
const TEAM = ['#5fd4ff', '#ff7d6b'], SKILL = { D: '#f4f1e8', F: '#ffc46b', Q: '#64e3ff', Q2: '#2fa8ff', W: '#9dff9a', E: '#c79bff', R: '#ff6d5a', A: '#ffe066', A2: '#ffe066', B: '#ffe066', B2: '#ffe066', S: '#ff9d4a', V: '#ffd257', G: '#ffd9b0', bolt: '#d9d2ff', heavy: '#b9a2ff' };
export const skillColor = SKILL;
const FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif', TAU = Math.PI * 2;
const lerp = (a, b, u) => a + (b - a) * u, rnd = n => Math.random() * n, spread = n => (Math.random() - 0.5) * n;

// Painted effects. Each is one 512 px cell on black, added as light: sheet, column, row, and the point that is pinned to the world.
const CELL = {
  wave: [1, 0, 0, 430, 250], mark: [1, 1, 0, 257, 250], rush: [1, 2, 0, 470, 245], shield: [1, 0, 1, 270, 243], slam: [1, 1, 1, 256, 300], blast: [1, 2, 1, 426, 243],
  light: [2, 0, 0, 263, 257], heavy: [2, 1, 0, 294, 250], guard: [2, 2, 0, 362, 248], arc: [2, 0, 1, 440, 188], aura: [2, 1, 1, 255, 368], dust: [2, 2, 1, 251, 333],
};
const TINT = { rushW: ['rush', '#7dff9a'], rushA: ['rush', '#ffcf4a'], lightV: ['light', '#a892ff'], heavyV: ['heavy', '#a48cff'], blastV: ['blast', '#9d84ff'], arcV: ['arc', '#b7a4ff'] };

export class View {
  constructor(canvas) {
    this.cv = canvas; this.c = canvas.getContext('2d'); this.cam = { x: STAGE.width / 2, z: 0.8, y: 0 }; this.zap = null; this.me = 0; this.act1 = 0; this.touch = false; this.bars = 0; this.hush = null; this.blink = [0, 0]; this.motes = Array.from({ length: 14 }, () => ({ x: rnd(W), y: rnd(H), s: 1 + rnd(2.4), v: 6 + rnd(20), w: rnd(TAU), c: Math.random() < 0.6 ? '#ffb469' : '#7fd8ff' })); this.hitAt = [-9, -9]; this.spring = [null, null]; this.fx = []; this.ghosts = []; this.shake = 0; this.t = 0; this.last = [null, null]; this.hpLag = [1, 1]; this.say = null; this.denyT = {}; this.img = {};
    this.show = {}; this.surge = [new Surge(), new Surge()]; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  async load(models) {
    const get = (k, src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { this.img[k] = i; ok(); }; i.onerror = () => no(new Error(src)); i.src = src; });
    await Promise.all([...new Set(models.flatMap(m => [...m.art, ...m.show?.art ? [m.show.art] : []])), 'night', 'fx-1', 'fx-2', 'fx-3', 'van-fx'].map(k => get(k, 'assets/' + k + '.webp')));
    makeMatter(); makeSweep(this.img['fx-3']); this.cell = {};
    const canvas = (w, h) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
    for (const [k, [s, x, y, ox, oy]] of Object.entries(CELL)) { const v = canvas(512, 512); v.getContext('2d').drawImage(this.img['fx-' + s], x * 512, y * 512, 512, 512, 0, 0, 512, 512); this.cell[k] = { v, ox, oy }; }
    for (const [k, [from, col]] of Object.entries(TINT)) { const { v, ox, oy } = this.cell[from], t = canvas(512, 512), g = t.getContext('2d'); g.drawImage(v, 0, 0); g.globalCompositeOperation = 'color'; g.fillStyle = col; g.fillRect(0, 0, 512, 512); this.cell[k] = { v: t, ox, oy }; }
    this.sil = {};
    for (const m of models) ['g', 'w'].forEach((id, i) => { const im = this.img[m.art[0]], v = canvas(im.width / 2, im.height / 2), g = v.getContext('2d'); g.drawImage(im, 0, 0, v.width, v.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = i ? '#fff' : '#ffc65a'; g.fillRect(0, 0, v.width, v.height); this.sil[m.id + id] = v; });
  }
  // The same pictures with a thin edge of warm lamp light along the back, so dark clothes do not sink into a dark street. Painted in once, so it costs nothing while fighting.
  lit(art, i) {
    const key = art + i; if (this.litBy?.[key]) return this.litBy[key]; const im = this.img[art], w = im.width, h = im.height, make = () => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; }, out = make(), rim = make(), c = out.getContext('2d'), r = rim.getContext('2d');
    c.drawImage(im, 0, 0); c.globalCompositeOperation = 'lighter';
    for (const [d, a] of [[2, 0.2], [4, 0.1]]) { r.globalCompositeOperation = 'source-over'; r.clearRect(0, 0, w, h); r.drawImage(im, 0, 0); r.globalCompositeOperation = 'source-in'; r.fillStyle = '#ffdcae'; r.fillRect(0, 0, w, h); r.globalCompositeOperation = 'destination-out'; r.drawImage(im, d, d * 0.6); c.globalAlpha = a; c.drawImage(rim, 0, 0); }
    rim.width = 1; return (this.litBy ||= {})[key] = out;
  }
  // Which pictures these two need. The others are let go, they are large.
  dress(sim) {
    const two = sim.f.map(f => sim.def(f).model), need = [two[0].art[0] + 0, (two[0] === two[1] ? two[1].art[1] : two[1].art[0]) + 1];
    for (const k in this.litBy || {}) if (!need.includes(k)) { this.litBy[k].width = 1; delete this.litBy[k]; }
    need.forEach((k, i) => this.lit(k.slice(0, -1), i));
  }
  // One painted effect. size = world units the 512 px cell covers.
  light(name, x, y, size, { dir = 1, rot = 0, alpha = 1, sy = 1 } = {}) {
    const c = this.c, { v, ox, oy } = this.cell[name], k = size / 512 * this.cam.z; if (alpha <= 0.01) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, alpha); c.translate(this.sx(x), this.sy(y)); c.scale(k * dir, k * sy); c.rotate(rot); c.drawImage(v, -ox, -oy); c.restore();
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), w = Math.max(640, Math.min(1920, Math.round(r.width * d)));
    if (this.cv.width !== w) { this.cv.width = w; this.cv.height = Math.round(w * H / W); }
    this.k = this.cv.width / W; this.c.imageSmoothingQuality = 'high';
  }
  sx(x) { return W / 2 + (x - this.cam.x) * this.cam.z; }
  sy(y) { return GY + this.cam.y - y * this.cam.z; }

  // ---- reactions to what happened in the rules ------------------------------
  events(sim, list) {
    for (const e of list) {
      const f = sim.f[e.i]; if (heard(this, sim, e, f)) continue;
      switch (e.type) {
        case 'swing': play('swing'); break;
        case 'flare': play('flare'); this.dust(f.x, 6); break;
        case 'jump': play('jump'); this.spring[e.i] = { t: this.t, k: e.big ? 0.13 : 0.09, d: 0.16 }; this.dust(f.x, e.big ? 14 : 5); if (e.big) { play('dash'); this.glow('dust', f.x, 0, 420, 0.5, { alpha: 0.7, grow: 0.4 }); } break;
        case 'land': if (!e.hard) this.spring[e.i] = { t: this.t, k: -0.13, d: 0.14 }; play(e.spike ? 'crash' : e.hard ? 'thud' : 'land'); if (e.spike && this.t - (this.quake ?? -9) > 0.4) { this.kick(15); this.punch(f.x, 40, 0.05); this.glow('blast', f.x, 60, 520, 0.4, { rot: -Math.PI / 2, back: 1, alpha: 0.7 }); this.burst('heavy', f.x, 30, 360, 0.26); for (let i = 0; i < 14; i++) this.add({ k: 'rock', x: f.x + spread(120), y: 4, vx: spread(620), vy: 200 + rnd(480), s: 3 + rnd(6), life: 0.5 + rnd(0.4) }); } this.dust(f.x, e.hard ? 5 : 2); if (e.hard) { this.glow('dust', f.x, 0, 360, 0.45, { alpha: 0.5, grow: 0.35 }); this.kick(6); } break;
        case 'cast': if (e.k === 'Q' && !f.act?.second) play('charge'); if (e.k === 'W') play('shield'); break;
        case 'dash': play(e.k === 'roll' || e.k === 'hop' ? 'swing' : 'dash'); this.dust(f.x, 3); break;
        case 'art': if (e.m === '22P') this.burst22 = e.i; play(e.rise > 100 ? 'jump' : 'swing'); play('swing'); this.dust(f.x, 2); if (e.i === this.me) this.moveSay = { s: e.label, t: this.t }; break;
        // The end of the climbing super: the body and the foot on it meet the street.
        case 'crash': if (!this.calm) for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1; this.surge[e.i].arc([e.x + spread(40), 4], [e.x + s * (120 + rnd(280)), 3 + rnd(24)], { bow: spread(0.14), life: 7 + rnd(7), w: 1 + rnd(0.8), big: true, front: i < 5 }); } play('zap'); play('wall'); play('ko'); duck(0.9, 0.2); this.kick(30); this.punch(e.x, 40, 0.12); this.hush = { t: this.t, k: 0.5 }; this.quake = this.t; this.glow('aura', e.x, 0, 760, 0.5, { back: 1, alpha: 0.35 }); this.add({ k: 'slam', x: e.x, r: 480, life: 0.7, back: 1, soft: 0.5 }); this.glow('dust', e.x, 0, 900, 0.8, { alpha: 0.6, grow: 0.5, back: 1 }); for (let i = 0; i < 18; i++) this.add({ k: 'rock', x: e.x + spread(260), y: 4, vx: spread(1100), vy: 260 + rnd(820), s: 3 + rnd(9), life: 0.7 + rnd(0.6) }); break;
        case 'grab': play('grip'); this.kick(3); break;
        case 'escape': if (e.roll === 2) { play('counter'); play('shield'); this.kick(12); this.hush = { t: this.t, k: 0.45 }; this.glow('aura', f.x, f.y, 700, 0.55, { back: 1 }); this.burst('light', f.x, f.y + 150, 620, 0.3, {}); for (const r of [200, 340]) this.add({ k: 'ring', x: f.x, y: f.y + 150, r, col: '#bfe9ff', life: 0.36 }); this.add({ k: 'num', x: f.x, y: f.y + 340, s: '脫身！', big: 1, life: 0.9 }); break; } play(e.roll ? 'shield' : 'guardBig'); this.kick(4); this.add({ k: 'ring', x: e.x, y: 160, r: 150, col: '#cfe6ff', life: 0.28 }); this.add({ k: 'num', x: e.x, y: 330, s: e.roll ? '翻滾脫身' : '拆摔', big: 0.3, life: 0.8 }); break;
        case 'guard': play(e.dmg ? 'guardBig' : 'guard'); this.kick(e.dmg ? 3 : 1.5); this.glow('guard', e.x, e.y, e.dmg ? 280 : 230, 0.2, { dir: -e.dir, grow: 0.12, alpha: 0.7 }); for (let n = 0; n < 3; n++) this.add({ k: 'spark', x: e.x, y: e.y, vx: -e.dir * (150 + rnd(350)), vy: spread(500), col: '#cfe6ff', life: 0.12 + rnd(0.12) }); if (e.dmg) this.add({ k: 'num', x: e.x, y: e.y + 120, s: String(e.dmg), big: 0.4, soak: 1, life: 0.7 }); break;
        case 'super': play('super'); duck(e.big ? 1.6 : 0.8, 0.2); if (e.big) { this.big = e; this.act1 = 0; break; } if (e.small) { this.small = { i: e.i, d: f.face, name: e.small, count: e.count, t: this.t }; this.kick(6); this.dust(f.x, 6); break; } this.kick(5); this.dim = 1; this.glow('aura', f.x, f.y, 760, 0.8, { grow: 0.35, back: 1 }); this.glow('light', f.x, f.y + 130, 620, 0.4, { grow: 0.6, back: 1 }); break;
        case 'shoot': play('shoot'); break;
        case 'charge': play(e.q >= 1 ? 'ignite' : 'charge'); this.kick(2 + 6 * e.q); this.add({ k: 'ring', x: f.x, y: 20, r: 120 + 160 * e.q, col: e.q >= 1 ? '#ffe08a' : SKILL.E, life: 0.3 }); break;
        case 'spring': play('jump'); this.jolt = { i: 1 - e.i, t: this.t }; break;
        case 'slam': play('slam'); if (e.q >= 1) { play('wall'); this.punch(e.x, 20, 0.05); this.hush = { t: this.t, k: 0.4 }; } this.kick(9 + 12 * (e.q || 0)); this.add({ k: 'slam', x: e.x, r: e.r, life: 0.6 }); for (let i = 0; i < 16; i++) this.add({ k: 'rock', x: e.x + spread(e.r * 1.9), y: 2, vx: spread(260), vy: 180 + rnd(430), s: 2 + rnd(5), life: 0.5 + rnd(0.35) }); break;
        case 'fizzle': this.add({ k: 'ring', x: e.x, y: e.y, r: 60, col: SKILL.Q, life: 0.22 }); break;
        case 'shieldBreak': this.add({ k: 'ring', x: f.x, y: f.y + 140, r: 190, col: SKILL.W, life: 0.3 }); break;
        case 'deny': play('deny'); this.denyT[e.i + e.k] = { t: this.t, why: e.why }; if (e.i === this.me) this.note = { t: this.t, s: { energy: '能量不足', far: '距離不夠', target: '對手現在打不到', flying: '上一發還在飛', passive: '這是被動，打中三下會自己發動' }[e.why] || '' }; break;
        case 'hit': this.onHit(sim, e); break;
        // Slammed into the edge of the stage.
        case 'wall': play('wall'); this.kick(15); this.punch(e.x, e.y, 0.05); { const n = isHunter(sim, sim.foe(f)); this.glow(n ? 'blastV' : 'blast', e.x - e.dir * 30, e.y, n ? 420 : 540, 0.4, { dir: -e.dir, back: 1, alpha: 0.62 }); this.burst(n ? 'heavyV' : 'heavy', e.x - e.dir * 24, e.y, n ? 270 : 380, 0.3, { rot: rnd(TAU) }); } this.dust(e.x - e.dir * 40, 10); for (let i = 0; i < 14; i++) this.add({ k: 'rock', x: e.x - e.dir * 10, y: e.y + spread(200), vx: -e.dir * (80 + rnd(420)), vy: 60 + rnd(420), s: 3 + rnd(6), life: 0.5 + rnd(0.4) }); break;
        case 'round': hurry(false); if (!sim.opt.training) call('ROUND ' + e.n); this.say = { s: sim.opt.training ? '' : 'ROUND ' + e.n, t: this.t, d: 1.2 }; this.ghosts = []; this.fx = []; this.last = [null, null]; this.hpLag = [1, 1]; this.surge = [new Surge(), new Surge()]; break;
        case 'go': this.say = { s: '開打', t: this.t, d: 0.7 }; play('go'); call('GO'); break;
        case 'end': this.say = { s: e.winner < 0 ? '平手' : e.how === 'time' ? '時間到' : 'K.O.', t: this.t, d: 2.3 }; hurry(false); if (e.how === 'ko') { play('ko'); call('KO'); duck(1.6, 0.15); this.kick(16); } break;
      }
    }
  }
  kick(n) { if (!this.calm) this.shake = Math.max(this.shake, n); }
  // The picture jumps a little closer to where a heavy blow landed, then settles.
  punch(x, y, k, a = 0) { if (!this.calm) this.zap = { x, y, k, a, t: this.t }; }
  add(p) { if (this.fx.length < 260) this.fx.push({ age: 0, ...p }); }
  glow(name, x, y, size, life, o = {}) { this.add({ k: 'glow', name, x, y, size, life, dir: 1, rot: 0, alpha: 1, grow: 0.25, sy: 1, ...o }); }
  // A blow's fire. The bright part burns behind both bodies; in front there is only a small, short, see-through spark.
  burst(name, x, y, size, life, o = {}) { this.glow(name, x, y, size * 1.12, life, { ...o, back: 1, alpha: 0.9 }); this.glow(name, x, y, size * 0.5, life * 0.6, { ...o, back: 0, alpha: 0.42 }); }
  dust(x, n) { for (let i = 0; i < n; i++) this.add({ k: 'dust', x: x + spread(60), y: 4, vx: spread(220), vy: 20 + rnd(70), s: 8 + rnd(16), life: 0.35 + rnd(0.3) }); }
  onHit(sim, e) {
    const heavy = { D: 0.6, F: 0.85, Q: 0.8, Q2: 1.25, E: 1, R: 1.9, A: 0.8, A2: 2.3, B: 1.1, B2: 2.6, S: 1.1, V: 1.6, G: 1.2 }[e.kind] || 1, col = isHunter(sim, sim.f[e.i]) ? '#b9a5ff' : SKILL[e.kind];
    play({ A: 'F', B: 'S', B2: 'R', A2: 'inferno', S: 'S', G: 'slam' }[e.kind] || e.kind, e.combo); this.hitAt[e.t] = this.t; this.kick({ D: 3, F: 6, Q: 4, Q2: 10, E: 5, R: 16, A: 4, A2: 20, B: 2 + e.freeze * 0.8, B2: 24, S: 8, V: 13, G: 16, bolt: 2.5, heavy: 9 }[e.kind] || 3); const his = isHunter(sim, sim.f[e.i]);
    if (e.freeze >= 16) duck(0.25);
    if (!sim.opt.training && sim.phase === 'play' && sim.f[e.t].hp < sim.def(sim.f[e.t]).stats.hp * 0.25) hurry(true);
    if (e.freeze >= 11) this.punch(e.x, e.y, e.freeze >= 16 ? 0.08 : 0.04, e.dir * (e.freeze >= 16 ? 0.012 : 0));
    if (e.freeze >= 16 || e.counter) { this.hush = { t: this.t, k: e.freeze >= 16 ? 0.5 : 0.36 }; for (let i = 0; i < (e.freeze >= 16 ? 7 : 0); i++) this.add({ k: 'streak', x: e.x + spread(500), y: e.y + spread(260), len: 120 + rnd(260), a: Math.atan2(-(sim.f[e.t].knock?.lift > 200 ? 1 : 0.15), e.dir), life: 0.16 + rnd(0.16), col: i % 3 ? '#ffffff' : col }); }
    if (sim.f[e.t].knock?.lift > 200) for (let i = 0; i < 4; i++) this.add({ k: 'rock', x: e.x + spread(130), y: 6, vx: spread(320), vy: 340 + rnd(520), s: 3 + rnd(5), life: 0.6 + rnd(0.4) });
    if (e.counter) { play('counter'); this.kick(9); this.punch(e.x, e.y, 0.07); this.add({ k: 'ring', x: e.x, y: e.y, r: 190, col: '#ff5a4d', life: 0.26 }); this.shout = { i: e.i, t: this.t }; }
    if ('DFS'.includes(e.kind)) e = { ...e, x: e.x + e.dir * 26 };           // on the body, not on the forearm
    if (!his && (e.kind === 'B' || e.kind === 'B2')) { const T = this.surge[e.t], t = sim.f[e.t], n = this.calm ? 0 : e.kind === 'B2' ? 7 : e.freeze > 5 ? 3 : e.combo % 2 ? 1 : 0; for (let i = 0; i < n; i++) { const a = rnd(TAU), r = 50 + rnd(70); T.arc([e.x + spread(30), e.y + spread(30)], [t.x + Math.cos(a) * r, t.y + 130 + Math.sin(a) * r * 1.2], { life: 5 + rnd(5), w: 0.8 + rnd(0.7), big: e.freeze > 8, front: true }); } }
    const turn = { rot: rnd(TAU) }, d = { dir: e.dir };
    if (his) hitLook(this, sim, e); else ({
      D: () => this.burst('light', e.x, e.y, 220, 0.13, turn), F: () => this.burst('heavy', e.x, e.y, 230, 0.16, turn), Q: () => this.burst('light', e.x, e.y, 320, 0.2, turn), E: () => this.burst('light', e.x, e.y, 240, 0.16, turn),
      Q2: () => this.burst('blast', e.x + e.dir * 40, e.y, 360, 0.24, d),
      R: () => { this.glow('blast', e.x + e.dir * 150, e.y + 10, 560, 0.32, { ...d, back: 1, alpha: 0.7 }); this.burst('heavy', e.x, e.y, 340, 0.22, turn); },
      A: () => { this.burst('light', e.x, e.y, 190, 0.12, turn); }, S: () => this.burst('heavy', e.x, e.y, 270, 0.18, turn), G: () => { this.glow('dust', e.x, 0, 560, 0.55, { alpha: 0.75, grow: 0.5 }); this.dust(e.x, 9); for (let i = 0; i < 8; i++) this.add({ k: 'rock', x: e.x + spread(120), y: 4, vx: spread(520), vy: 160 + rnd(320), s: 2 + rnd(5), life: 0.4 + rnd(0.3) }); }, V: () => this.burst('blast', e.x + e.dir * 30, e.y - 20, 360, 0.24, { ...d, rot: 0.8 }),
      B: () => { const w = Math.min(1, e.freeze / 12); if (w > 0.3) this.burst('heavy', e.x, e.y, 230 + 210 * w, 0.14 + 0.14 * w, turn); else this.glow('light', e.x, e.y, 230, 0.12, { ...turn, back: 1, alpha: 0.8 }); if (w > 0.3 || e.combo % 2) this.glow('arc', e.x - e.dir * 30, e.y + 20, 380 + 180 * w, 0.12 + 0.14 * w, { ...d, rot: -0.35 - rnd(0.5), back: 1 }); if (w > 0.5) { this.glow('blast', e.x + e.dir * 120, e.y, 420 + 260 * w, 0.3, { ...d, back: 1, alpha: 0.7 }); } },
      B2: () => { this.glow('blast', e.x, e.y - 190, 1000, 0.6, { rot: Math.PI / 2, back: 1 }); this.burst('light', e.x, e.y, 760, 0.4, turn); for (let i = 0; i < 12; i++) this.add({ k: 'streak', x: e.x + spread(700), y: e.y + spread(500), len: 260 + rnd(420), a: Math.PI / 2, life: 0.25 + rnd(0.3), col: i % 3 ? '#ffffff' : '#ffcf6a' }); },
      A2: () => { this.burst('heavy', e.x, e.y, 380, 0.24, turn); for (const back of [1, 0]) for (const h of [-150, 0, 150]) this.add({ k: 'sweep', x: e.x - e.dir * 40, y: e.y + h, r: 200 + 30 * h / 150, q: h / 60, d: e.dir, back, life: 0.42 }); },
    })[e.kind]?.();
    for (let i = 0; i < 4 * heavy * (e.kind === 'B' ? 0.3 + e.freeze / 17 : 1); i++) { const a = spread(1.7) + (e.dir > 0 ? 0 : Math.PI), v = 300 + rnd(900) * heavy; this.add({ k: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 + 90, col: i % 3 ? '#fff3d0' : col, life: 0.16 + rnd(0.22) }); }
    if (e.heal) this.add({ k: 'num', x: sim.f[e.i].x, y: 330, s: '+' + e.heal, heal: true, big: 0.7, life: 0.8 });
    this.comboSay = { i: e.i, n: e.combo, d: sim.f[e.i].comboDmg, t: this.t };
  }

  // ---- frame ----------------------------------------------------------------
  draw(sim, u, dt, opt = {}) {
    const c = this.c; this.resize(); this.t += dt; this.sim = sim;
    const pos = sim.f.map(f => ({ x: lerp(f.px, f.x, u), y: lerp(f.py, f.y, u) }));
    const far = Math.abs(pos[0].x - pos[1].x), side = opt.side || 0, top = Math.max(...sim.f.map((f, i) => { const h = f.knock ? 265 : f.act?.k === 'dive' ? 250 : Math.max(...sim.hurtboxes(f).map(b => b[3] - f.y)); return pos[i].y + h; })), low = Math.min(pos[0].y, pos[1].y), wantZ = clamp(Math.min((W - side) / (far + 200), (sim.f.some(f => f.act?.k === 'B' && f.act.step !== 'rush') ? 540 : 604) / (top - low)), 0.6, STAGE.zoom), z0 = this.cam.z;
    const ease = 1 - Math.exp(-dt * 7);
    if (!sim.f.some(f => f.act?.k === 'B' && isHunter(sim, f) && !['rush', 'rest'].includes(f.act.step))) this.cam.z += (wantZ - z0) * ease;
    const show = sim.f.findIndex(f => f.act?.k === 'B' && f.act.step !== 'rush' && f.act.step !== 'rest'), blur = show >= 0 && (sim.f[show].act.beat < 12 || sim.f[show].act.step !== 'dance');
    const prey = show >= 0 && isHunter(sim, sim.f[show]) ? 1 - show : -1, alone = prey >= 0 && ['dark', 'behind'].includes(sim.f[show].act.step); if (prey >= 0) this.cam.z += ((alone ? 1.22 : clamp(W / (far + 430), 0.9, 1.22)) - this.cam.z) * ease;      // in his night the eye stays on the prey; at the end both are in the picture
    const half = (W / 2) / this.cam.z, mid = alone ? pos[prey].x : prey >= 0 ? (pos[0].x + pos[1].x) / 2 : (blur ? pos[1 - show].x : (pos[0].x + pos[1].x) / 2) + side / 2 / this.cam.z;
    const lim = STAGE.width + 110 + side / this.cam.z, lo = half - 110, hi = lim - half;
    this.cam.x += ((lo < hi ? clamp(mid, lo, hi) : (lo + hi) / 2) - this.cam.x) * ease;
    this.cam.y += (Math.max(0, Math.min(top * this.cam.z - GY + (show >= 0 ? 150 : 80), 62 + low * this.cam.z)) - this.cam.y) * (1 - Math.exp(-dt * 20));
    if (opt.quiet) { this.cam.z = 1.5; this.cam.x = (pos[0].x + pos[1].x) / 2; this.cam.y = -72; }
    this.shake *= Math.exp(-dt * 11);
    // The opening of the big super is played on the stage, without touching the camera.
    const o = opening(sim), cast = o && sim.def(o.f).model.show;
    if (cast) { const n = o.u >= IGNITE ? 2 : o.u >= SNAP ? 1 : 0; if (n > this.act1 && dt) { play(n > 1 ? 'ignite' : 'stance'); this.kick(n > 1 ? 7 : 17); if (n === 1) { this.strike(o.f); this.dust(o.f.x, 10); this.glow('dust', o.f.x, 0, 620, 0.6, { alpha: 0.6, grow: 0.5 }); } } this.act1 = Math.max(n, dt ? this.act1 : 0); }
    c.setTransform(this.k, 0, 0, this.k, 0, 0); c.fillStyle = '#080a14'; c.fillRect(0, 0, W, H);
    c.save(); if (this.shake > 0.3) c.translate(spread(this.shake * 1.6), spread(this.shake));
    const p = this.zap, near = p ? 1 + p.k * Math.max(0, 1 - (this.t - p.t) / 0.22) : 1; if (near > 1.001) { const X = this.sx(p.x), Y = this.sy(p.y); c.translate(X, Y); c.scale(near, near); if (p.a) c.rotate(p.a * Math.max(0, 1 - (this.t - p.t) / 0.22)); c.translate(-X, -Y); }
    this.stage();
    const busy = sim.f.some(f => 'AB'.includes(f.act?.k ?? '-') && f.act.step !== 'rest'), grand = !o && sim.f.some(f => f.act?.k === 'B' && f.act.step !== 'rest'); this.deep = (this.deep ?? 0.72) + ((o ? 0.46 : sim.f.some(f => f.act?.k === 'B') ? 0.72 : 0.42) - (this.deep ?? 0.72)) * (1 - Math.exp(-dt * 9)); this.bars += ((grand ? 1 : 0) - this.bars) * (1 - Math.exp(-dt * 10)); this.dim = busy ? Math.min(1, (this.dim || 0) + dt * 6) : Math.max(0, (this.dim || 0) - dt * 4);
    if (this.dim > 0.01) { c.fillStyle = `rgba(4,5,14,${this.deep * this.dim})`; c.fillRect(-40, -40, W + 80, H + 80); }
    const h = this.hush, dark = h ? h.k * Math.max(0, 1 - (this.t - h.t) / 0.3) : 0; if (dark > 0.01) { c.fillStyle = `rgba(5,4,16,${dark})`; c.fillRect(-60, -60, W + 120, H + 120); }
    if (cast?.style !== 'night') night(this, sim, dt); sim.f.forEach((f, i) => pinned(this, sim, f, pos[i], true));
    const back = sim.f[1].act && !sim.f[0].act ? [0, 1] : [1, 0];
    for (const g of this.ghosts) { g.age += dt; this.sprite(g.p, g.x, g.y, g.face, g.i, 0.34 * (1 - g.age / 0.24), true); } this.ghosts = this.ghosts.filter(g => g.age < 0.24);
    this.effects(dt, true); sim.f.forEach((f, i) => this.trails(sim, f, pos[i], 0.5));
    if (cast?.style === 'night') { const p = pos[o.f.i]; nightBehind(this, o, p); this.fighter(sim, sim.f[1 - o.f.i], pos[1 - o.f.i], dt); nightActor(this, sim, o, p, dt); nightFront(this, sim, o, p); }
    else if (cast) { const p = pos[o.f.i]; this.fighter(sim, sim.f[1 - o.f.i], pos[1 - o.f.i], dt); behind(this, o, cast, p); const S = this.surge[o.f.i], big = large(this, o, cast, p);
      if (big) { S.step(dt, o.u < SNAP ? 0.32 + 0.3 * o.u / SNAP : 1.15, big, p.x, p.y, this.calm); this.zap2(S); S.glow(this, p.x, p.y); S.bolts(this, false); } else this.fighter(sim, o.f, p, dt, o);
      actor(this, o, cast, p); if (big && S.lit > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4 * S.lit; c.translate(this.sx(p.x), this.sy(p.y)); big.put(c, this.cam.z); c.restore(); }
      S.bolts(this, true); front(this, o, cast, p); }
    else for (const i of back) this.fighter(sim, sim.f[i], pos[i], dt);
    for (const s of sim.shots) if (!s.gone) { if (s.kind === 'wave') this.wave(lerp(s.px, s.x, u), s.y, s.dir); else shot(this, s, lerp(s.px, s.x, u), lerp(s.py ?? s.y, s.y, u)); }
    sim.f.forEach((f, i) => pinned(this, sim, f, pos[i], false)); storm(this, sim, dt, pos);
    this.effects(dt);
    if (this.me >= 0) this.hint(sim, pos);
    c.restore();
    if (this.bars > 0.01) { c.fillStyle = '#04050c'; c.fillRect(0, H - 54 * this.bars, W, 54); }
    if (!opt.quiet) this.hud(sim, dt, opt);
    const m2 = this.small; if (m2 && this.t - m2.t < 1.15) caption(c, m2, this.t - m2.t, sim.def(sim.f[m2.i]).name); else this.small = null;
    if (cast) title(o, c, sim.def(o.f).name, sim.def(o.f).data.B.title, sim.def(o.f).data.B.blows + 2);
  }
  // The moment the charge breaks out: bolts across the wet street both ways, and up past the head.
  strike(f) {
    if (this.calm || isHunter(this.sim, f)) return; const S = this.surge[f.i]; S.lit = 1; play('zap');
    for (let i = 0; i < 7; i++) { const side = i % 2 ? 1 : -1, x = f.x + side * (10 + rnd(30)); S.arc([x, 3], [x + side * (130 + rnd(260)), 2 + rnd(16)], { bow: spread(0.12), life: 7 + rnd(6), w: 1 + rnd(0.8), big: true, front: i < 4 }); }
    for (let i = 0; i < 4; i++) { const x = f.x + spread(150); S.arc([x, 4], [x + spread(170), 250 + rnd(190)], { bow: spread(0.3), life: 6 + rnd(6), w: 1.1 + rnd(0.8), big: true, front: i === 0 }); }
  }
  zap2(S) { if (S.crackle) { S.crackle = false; if (Math.random() < 0.45) play('spark'); } }
  // While a kicked-up target can still be chased, say so.
  hint(sim, pos) {
    const f = sim.f[this.me], t = sim.foe(f);
    if (t.combo >= 3 && t.comboT && sim.canBurst(f)) { const c = this.c, x = clamp(this.sx(pos[this.me].x), 130, W - 130), y = Math.max(130, this.sy(pos[this.me].y + 330)), s = this.touch ? '閃　脫身' : 'D＋F　脫身'; c.save(); c.textAlign = 'center'; c.font = '900 24px ' + FONT; c.lineWidth = 7; c.strokeStyle = '#0a0d1a'; c.strokeText(s, x, y); c.fillStyle = '#9fe3ff'; c.fillText(s, x, y); c.restore(); }
    if (sim.phase !== 'play' || f.y > 0 || f.stun || f.knock || !sim.chasable(t)) return;
    const c = this.c, x = this.sx(pos[this.me].x), y = this.sy(pos[this.me].y + 330) + 6 * Math.sin(this.t * 14); c.save(); c.textAlign = 'center'; c.font = 'italic 900 34px ' + FONT; c.lineWidth = 8; c.strokeStyle = '#0a0d1a'; c.strokeText(this.touch ? '按招式 追上去' : '↑ 追上去', x, y); c.fillStyle = '#ffd257'; c.fillText(this.touch ? '按招式 追上去' : '↑ 追上去', x, y); c.restore();
  }
  stage() {
    const c = this.c, im = this.img.night, s = 1.1 + (this.cam.z - 0.9) * 0.24, h = 955 * s, w = h * im.width / im.height, spare = w - W, p = clamp(this.cam.x / STAGE.width, 0, 1);
    c.drawImage(im, -spare * (0.12 + p * 0.76), Math.min(0, GY + this.cam.y * 0.5 - h * 0.82), w, h);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060a1ad8'); g.addColorStop(0.3, '#0a102866'); g.addColorStop(0.7, '#0a102850'); g.addColorStop(1, '#05070fee'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!this.calm) { c.save(); c.globalCompositeOperation = 'lighter'; for (const q of this.motes) { const X = ((q.x - this.cam.x * 0.35 * q.s / 2 + Math.sin(this.t * 0.5 + q.w) * 30) % (W + 60) + W + 60) % (W + 60) - 30, Y = ((q.y - this.t * q.v + this.cam.y * 0.6) % (H + 40) + H + 40) % (H + 40) - 20; c.globalAlpha = 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(this.t * 1.7 + q.w)); c.fillStyle = q.c; c.beginPath(); c.arc(X, Y, q.s, 0, TAU); c.fill(); } c.restore(); }
    // The street does not stop at a line: it sinks into the dark.
    for (const x of [0, STAGE.width]) { const X = this.sx(x), dir = x ? 1 : -1, deep = 190 * this.cam.z, A = X - dir * deep, B = X + dir * 60 * this.cam.z; if (dir > 0 ? A > W + 40 : A < -40) continue; const g2 = c.createLinearGradient(A, 0, B, 0); g2.addColorStop(0, 'rgba(3,5,13,0)'); g2.addColorStop(0.55, 'rgba(3,5,13,.42)'); g2.addColorStop(1, 'rgba(3,5,13,.93)'); c.fillStyle = g2; c.fillRect(Math.min(A, B), -60, Math.abs(B - A), H + 120); c.fillStyle = 'rgba(3,5,13,.93)'; c.fillRect(dir > 0 ? B - 0.5 : B - 900, -60, 900.5, H + 120); }
  }
  sprite(p, x, y, face, i, alpha = 1, sil = false) {
    const c = this.c, m = this.sim.def(this.sim.f[i]).model, twin = i && this.sim.def(this.sim.f[0]).model === m ? 1 : 0, fr = m.frames[p.n], z = this.cam.z / m.scale, im = sil ? this.sil[m.id + (sil === 'w' ? 'w' : 'g')] : this.lit(m.art[twin], i), q = sil ? 0.5 : 1, pivot = p.tilt ? (p.pivot || 125) * m.scale : 0;
    c.save(); c.globalAlpha = clamp(alpha, 0, 1); c.translate(this.sx(x + (p.lunge || 0) * face), this.sy(y + (p.lift || 0))); c.scale(z * face * (p.flip ? -1 : 1) * (p.sx || 1), z * (p.sy || 1) * (p.breathe && !this.calm ? 1 + 0.009 * Math.sin(this.t * 2.7 + i) : 1));
    if (p.tilt) { c.translate(0, -pivot); c.rotate(p.tilt * (p.flip ? -1 : 1)); c.translate(0, pivot); }
    const [ax, ay, w, h] = fr.r;
    // Folded: drawn in slices, the middle where the foot is stays put, both ends are thrown up. Used for the body under the last kick.
    if (p.fold) { const N = 30, mid = fr.o[0] + (p.at || 0) * m.scale, L = w * 0.52, up = X => p.fold * m.scale * Math.min(1.15, Math.abs(X - mid) / L) ** 1.45, W2 = w / N; for (let j = 0; j < N; j++) { const X = W2 * j, a = up(X), k = (up(X + W2) - a) / W2; c.save(); c.translate(-fr.o[0] + X, -fr.o[1] - a); c.transform(1, -k, 0, 1, 0, 0); c.drawImage(im, (ax + X) * q, ay * q, (W2 + 0.9) * q, h * q, 0, 0, W2 + 0.9, h); c.restore(); } c.restore(); return; }
    c.drawImage(im, ax * q, ay * q, w * q, h * q, -fr.o[0], -fr.o[1], w, h); c.restore();
  }
  // One picture with its lean and stretch, into any canvas already standing on the feet.
  pose(c, k, m, p, face, im) {
    const fr = m.frames[p.n], pivot = p.tilt ? (p.pivot || 125) * m.scale : 0; c.translate(((p.lunge || 0) * face) * k * m.scale, -(p.lift || 0) * k * m.scale); c.scale(k * face * (p.flip ? -1 : 1) * (p.sx || 1), k * (p.sy || 1));
    if (p.tilt) { c.translate(0, -pivot); c.rotate(p.tilt * (p.flip ? -1 : 1)); c.translate(0, pivot); } c.drawImage(im, ...fr.r, -fr.o[0], -fr.o[1], fr.r[2], fr.r[3]);
  }
  fighter(sim, f, p, dt, only) {
    const c = this.c, X = this.sx(p.x), Y0 = this.sy(0), z = this.cam.z, st = f.status, S = this.surge[f.i], act = f.act, his = isHunter(sim, f), vis = his ? seen(this, f) : 1;
    if (his && act?.gone || vis < 0.03) { this.last[f.i] = null; return; }
    if (f.act?.gone) {                          // between two places at once: only a streak is left
      if (!this.blink[f.i]) { this.blink[f.i] = 1; const L = this.last[f.i]; if (L) this.ghosts.push({ p: L.p, x: this.seenAt?.[f.i]?.x ?? p.x, y: this.seenAt?.[f.i]?.y ?? p.y, face: L.face, i: f.i, age: 0 }); const o = this.seenAt?.[f.i] || p; const quick = f.act.beat < 9; if (!this.calm) for (let i = quick ? 1 : 2; i > 0; i--) S.arc([o.x + spread(30), o.y + 90 + rnd(120)], [p.x + spread(30), p.y + 90 + rnd(120)], { bow: spread(0.35), life: quick ? 5 : 9, w: quick ? 1 : 1.5, big: true, front: false }); if (!quick) play('dash'); }
      S.step(dt, 1, null, p.x, p.y, this.calm); S.bolts(this, false); S.bolts(this, true); return;
    }
    this.blink[f.i] = 0; (this.seenAt ||= [])[f.i] = p;
    let pose = sim.pose(f); pose = sim.def(f).model.react(f, sim, pose);
    if (f.after && !f.act && !f.stun && !f.knock && !f.vx) pose = sim.def(f).model.look(sim.def(f).afterPose[f.after.k]);
    // Under the foot of the big super: bent double on the way down, flattened on the street, jolted when he springs off.
    const top = sim.foe(f).act; if (top?.k === 'B' && (top.step === 'ride')) {
      if (!this.foldAt || this.t - this.foldAt > 2) this.foldAt = this.t; const u = Math.min(1, (this.t - this.foldAt) / 0.09), shake = this.calm ? 0 : 5 * Math.sin(this.t * 95) * (sim.freeze ? 1 : 0.4); pose = sim.def(f).model.look('down', { lift: 34, fold: (92 + shake) * u });
    } else if (this.jolt?.i === f.i && this.t - this.jolt.t < 0.4 && f.down) { const u = (this.t - this.jolt.t) / 0.4; this.foldAt = 0; pose = { ...pose, fold: 64 * (1 - u) ** 2, sy: 0.84 + 0.16 * u }; }
    if (top?.k === 'B' && top.step === 'dark' && isHunter(sim, sim.foe(f))) { const n = top.t - top.from, k = Math.exp(-n / 5) * (top.n ? 1 : 0), way = sim.foe(f).face; pose = { ...pose, tilt: (pose.tilt || 0) - 0.2 * k * way * f.face + 0.05 * Math.sin(this.t * 2.2) }; }
    const q = this.spring[f.i], w = q && !this.calm ? q.k * Math.max(0, 1 - (this.t - q.t) / q.d) : 0;      // stretches on the way up, gives in the knees on landing
    if (w && !f.knock && !f.down) pose = { ...pose, sy: (pose.sy || 1) * (1 + w), sx: 1 - w * 0.6 };
    if (f.skid && Math.abs(f.skid) === 8 && !sim.freeze) this.dust(p.x + f.face * 40, 2);
    const wild = !his && act?.k === 'B' && act.step !== 'rest' ? only ? only.u < SNAP ? 0.45 : 1.15 : act.step === 'rush' ? 0.8 : 1 : 0;
    if (wild || S.on) {
      const m = sim.def(f).model, twin = f.i && sim.def(sim.f[0]).model === m ? 1 : 0, fr = m.frames[pose.n], im = this.img[m.art[twin]];
      S.step(dt, wild, wild ? { im, r: fr.r, o: fr.o, scale: m.scale, put: (g, k) => this.pose(g, k / m.scale, m, pose, f.face, im), spot: q => { const [x, y] = spot(p, f, pose, q); return [x, y]; } } : null, p.x, p.y, this.calm);
      this.zap2(S); S.glow(this, p.x, p.y); S.bolts(this, false); if (only) return;
    }
    // glow behind the body keeps dark clothes readable on a dark street
    const g = c.createRadialGradient(X, this.sy(p.y + 150), 10, X, this.sy(p.y + 150), 210 * z); rings(this, sim, f, p, true); g.addColorStop(0, TEAM[f.i] + '22'); g.addColorStop(1, TEAM[f.i] + '00'); c.fillStyle = g; c.fillRect(X - 220 * z, this.sy(p.y + 370), 440 * z, 440 * z);
    { const w = 104 * z * (1 - Math.min(0.5, p.y / 700)), h = 17 * z; c.globalAlpha = (1 - Math.min(0.55, p.y / 620)) * vis; c.drawImage(matter.shade, X - w, Y0 + 3 - h, 2 * w, 2 * h); c.globalAlpha = 1; }
    if (st.slow) { const u = st.slow.t / st.slow.full; c.save(); c.globalAlpha = 0.25 + 0.6 * u; c.strokeStyle = '#a9d8ff'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(X, Y0 + 2, (46 + i * 22) * z, (9 + i * 4) * z, 0, this.t * (2 + i) % TAU, this.t * (2 + i) % TAU + 3.6 * u + 0.4); c.stroke(); } c.restore(); }
    const L = this.last[f.i]; if (!L || L.p.n !== pose.n) this.last[f.i] = { p: pose, was: L?.p, face: f.face, t: this.t };
    const N = this.last[f.i], age = (this.t - N.t) / 0.07;
    // Wet street: a faint, squashed copy below the ground line.
    if (p.y < 380) { c.save(); c.beginPath(); c.rect(-60, Y0 + 2, W + 120, H); c.clip(); c.translate(0, Y0); c.scale(1, -0.62); c.translate(0, -Y0); this.sprite(pose, p.x, p.y, f.face, f.i, 0.2 * vis * (1 - p.y / 380)); c.restore(); }
    if (his) under(this, sim, f, p, pose, dt);
    if (N.was && age < 1 && !this.calm && !pose.fold) this.sprite(N.was, p.x, p.y, f.face, f.i, 0.2 * (1 - age));
    const a = f.act, go = a && !his && (a.k === 'dive' && a.t >= 6 && !a.rest && !a.back ? 'dive' : a.second ? 'rush' : a.k === 'W' ? 'rushW' : a.k === 'B' && a.step === 'rush' && a.t >= 7 ? 'rushA' : a.k === 'E' && a.drop && !a.landed && a.t > 7 ? 'fall' : '');
    if (go === 'dive') this.light('rushA', p.x + f.face * 95, p.y + 40, 440, { dir: f.face, rot: 0.88, alpha: 0.5 });
    else if (go === 'fall') this.light('rush', p.x, p.y + 170, 480, { rot: Math.PI / 2, alpha: 0.6, sy: 0.9 });
    else if (go) this.light(go, p.x + f.face * 150, p.y + (a.second ? 118 : 130), go === 'rushA' ? 600 : 460, { dir: f.face, alpha: go === 'rushA' ? 0.8 : 0.55, sy: go === 'rush' ? 0.75 : 1 });
    if (!his) spinFire(this, sim, f, p, true);
    const jitter = f.flinch > 4 && sim.freeze ? spread(6 + sim.freeze) : f.act?.k === 'E' && f.act.power ? spread(1 + 4 * sim.def(f).skills.E.power(f.act)) : 0, flash = 1 - (this.t - this.hitAt[f.i]) / 0.06;
    this.sprite(pose, p.x + jitter, p.y, f.face, f.i, vis); if (his) over(this, sim, f, p, pose); if (wild && S.lit > 0) { c.save(); c.globalCompositeOperation = 'lighter'; this.sprite(pose, p.x + jitter, p.y, f.face, f.i, 0.42 * S.lit); c.restore(); }
    if (flash > 0) this.sprite(pose, p.x + jitter, p.y, f.face, f.i, 0.6 * flash, 'w');
    const art = a?.art && sim.def(f).arts[a.m], n = art ? a.t - secs(art.startup) : 0; 
    if (art?.blast && n === 0 && this.burst22 === f.i) { this.burst22 = -1; this.glow('blast', p.x + f.face * 180, p.y + 175, 380, 0.24, { dir: f.face, rot: -0.35, back: 1, alpha: 0.6 }); play('dash'); }
    if (!his && f.act?.k === 'Q' && !f.act.second) { const u = clamp(f.act.t / 14, 0, 1); this.orb(this.sx(p.x + f.face * 74), this.sy(p.y + 150), 26 * u * z, SKILL.Q); }
    if (!his && f.act?.k === 'E' && !f.act.drop) {
      const u = clamp(f.act.t / 15, 0, 1), k = sim.def(f), pw = k.skills.E.power?.(f.act) || 0; if (!f.act.down && f.act.t <= 15) {
        const gold = pw >= 0.99, col = gold ? '#ffd76a' : SKILL.E, r = (k.data.E.range + (k.data.E.fullRange - k.data.E.range) * pw) * z; const hand = k.model.hold || [66, 270]; this.orb(this.sx(p.x + f.face * hand[0]), this.sy(hand[1]), (20 + 24 * pw) * u * z, col);
        if (pw > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col; c.lineWidth = 2 + 3 * pw; c.globalAlpha = 0.45 + 0.35 * Math.sin(this.t * 22); c.beginPath(); c.ellipse(X, Y0 + 2, r, r * 0.085, 0, 0, TAU); c.stroke(); c.globalAlpha = 0.18 + 0.2 * pw; const g3 = c.createRadialGradient(X, Y0, 0, X, Y0, r); g3.addColorStop(0, col); g3.addColorStop(1, col + '00'); c.fillStyle = g3; c.save(); c.translate(X, Y0); c.scale(1, 0.085); c.translate(-X, -Y0); c.fillRect(X - r, Y0 - r, 2 * r, 2 * r); c.restore();
          for (let i = 0; i < 10; i++) { const h = (this.t * (0.9 + (i % 4) * 0.25) + i * 0.137) % 1, a = i * 2.4; c.globalAlpha = (1 - h) * 0.9 * pw; c.fillStyle = col; c.fillRect(X + Math.cos(a) * (150 - 70 * h) * z * (0.5 + pw), this.sy(h * 230), 3 * z, 9 * z); } c.restore(); }
      }
    }
    if (!his) { spinFire(this, sim, f, p, false); footFire(this, sim, f, p, pose); } rings(this, sim, f, p, false); if (S.arcs.length) S.bolts(this, true);
    if (st.shield) { const u = st.shield.hp / st.shield.max; this.light('shield', p.x, p.y + 140, 425 + 8 * Math.sin(this.t * 6), { alpha: 0.45 + 0.55 * u }); }
    if (st.lifesteal) for (let i = 0; i < 2; i++) { const a = this.t * 3.4 + i * Math.PI; c.fillStyle = '#ff7d8a'; c.globalAlpha = 0.75; c.beginPath(); c.arc(X + Math.cos(a) * 62 * z, this.sy(p.y + 60 + (this.t * 90 + i * 110) % 220), 4 * z, 0, TAU); c.fill(); c.globalAlpha = 1; }
    if (st.mark) { this.light('mark', p.x, p.y + 160, 250 + 8 * Math.sin(this.t * 14), { rot: this.t * 0.9 }); this.markOn(X, this.sy(p.y + 160), st.mark, z); }
    this.badges(f, X, Math.max(118, this.sy(p.y + 318)));
  }
  // The curve of light a fist or foot leaves. Strong behind the bodies, faint in front, so nobody disappears in it.
  trails(sim, f, p, power) {
    const a = f.act, art = a?.art && sim.def(f).arts[a.m], n = art ? a.t - secs(art.startup) : 0; if (!a) return;
    if (art?.trail && n >= 0 && n < 13) { const [x, y, size, rot] = art.trail; this.light(isHunter(sim, f) ? 'arcV' : 'arc', p.x + f.face * (x + n * 2), p.y + y, size * (0.9 + n * 0.02), { dir: f.face, rot, alpha: power * (1 - n / 13) }); }
  }
  badges(f, X, Y) {
    const c = this.c, st = f.status, list = []; if (st.mark) list.push(['標記', st.mark, SKILL.Q]); if (st.slow) list.push(['緩速', st.slow, '#a9d8ff']); if (st.reveal && !st.mark) list.push(['顯形', st.reveal, '#ffe9a0']); if (st.shield) list.push(['護盾 ' + st.shield.hp, st.shield, SKILL.W]); if (st.lifesteal) list.push(['吸血', st.lifesteal, '#ff9aa4']); if (st.pin) list.push(['釘住', st.pin, '#d9d2ff']); if (st.hunt) list.push(['狩獵', st.hunt, '#ff6a80']); if (st.hide) list.push(['隱形', st.hide, '#b9a2ff']);
    c.font = '700 13px ' + FONT; c.textAlign = 'left'; const w = list.map(l => c.measureText(l[0]).width + 14), sum = w.reduce((a, b) => a + b + 4, -4); let x = clamp(X - sum / 2, 8, W - sum - 8);
    list.forEach(([s, o, col], i) => { c.fillStyle = '#070b18cc'; c.fillRect(x, Y - 20, w[i], 20); c.fillStyle = col; c.fillRect(x, Y - 3, w[i] * o.t / o.full, 3); c.fillText(s, x + 7, Y - 6); x += w[i] + 4; });
  }
  // Time left on the mark, as a thin ring inside the painted one.
  markOn(X, Y, m, z) { const c = this.c; c.save(); c.strokeStyle = '#e8fbff'; c.lineWidth = 3; c.beginPath(); c.arc(X, Y, 56 * z, -Math.PI / 2, -Math.PI / 2 + TAU * m.t / m.full); c.stroke(); c.restore(); }
  orb(X, Y, r, col) { if (r < 1) return; const c = this.c, g = c.createRadialGradient(X, Y, 0, X, Y, r * 2.4); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, col); g.addColorStop(1, col + '00'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(X, Y, r * 2.4, 0, TAU); c.fill(); c.restore(); }
  wave(x, y, dir) { this.light('wave', x + dir * 26, y, 430, { dir, sy: 1 + 0.06 * Math.sin(this.t * 40) }); this.light('light', x, y, 150, { rot: this.t * 9, alpha: 0.7 }); }
  effects(dt, back = false) {
    const c = this.c, z = this.cam.z;
    for (const p of this.fx) {
      if (!!p.back !== back) continue;
      p.age += dt; const u = p.age / p.life; if (u >= 1) continue; const X = this.sx(p.x), Y = this.sy(p.y || 0); c.save();
      if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.k !== 'spark') p.vy -= 900 * dt; }
      if (p.k === 'glow') this.light(p.name, p.x, p.y, p.size * (1 - p.grow + p.grow * (1 - (1 - u) ** 3) * 1.25), { dir: p.dir, rot: p.rot, sy: p.sy, alpha: p.alpha * (1 - u ** 2.2) });
      else if (p.k === 'spark') { c.globalCompositeOperation = 'lighter'; c.strokeStyle = p.col; c.globalAlpha = 1 - u; c.lineWidth = 3.2 * z * (1 - u * 0.6); c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - p.vx * 0.035 * z, Y + p.vy * 0.035 * z); c.stroke(); }
      else if (p.k === 'streak') { c.globalCompositeOperation = 'lighter'; const q = 1 - (1 - u) ** 2, dx = Math.cos(p.a) * p.len * z, dy = Math.sin(p.a) * p.len * z; c.globalAlpha = 0.5 * (1 - u); c.strokeStyle = p.col; c.lineWidth = 2.4 * (1 - u) + 0.6; c.beginPath(); c.moveTo(X + dx * q, Y + dy * q); c.lineTo(X + dx * (q + 0.5), Y + dy * (q + 0.5)); c.stroke(); }
      else if (p.k === 'moon' || p.k === 'shard' || p.k === 'flown') particle(this, p, u, X, Y);
      else if (p.k === 'ring') { c.strokeStyle = p.col; c.globalAlpha = 1 - u; c.lineWidth = 6 * (1 - u); c.beginPath(); c.arc(X, Y, p.r * z * (0.4 + u * 0.8), 0, TAU); c.stroke(); }
      else if (p.k === 'slam') { const g = 1 - (1 - Math.min(1, u * 3)) ** 3, r = p.r * z * g; this.light('slam', p.x, 0, p.r * 2.06 * (0.3 + 0.7 * g), { alpha: (p.soft || 1) * (1 - u ** 2), sy: 0.72 }); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - u) * 0.8; c.strokeStyle = SKILL.E; c.lineWidth = 4 * (1 - u) + 1; c.beginPath(); c.ellipse(X, this.sy(0) + 2, r, r * 0.09, 0, 0, TAU); c.stroke(); }
      else if (p.k === 'dust') { const q = p.s * z * (2.1 + 2.6 * u), v = matter.puffs[(p.s * 7 | 0) % 3]; c.globalAlpha = 0.75 * (1 - u) ** 1.4; c.translate(X, Math.min(Y, this.sy(4))); c.rotate(p.s + p.age * (p.vx > 0 ? 0.8 : -0.8)); c.drawImage(v, -q, -q * 0.8, 2 * q, 1.6 * q); }
      else if (p.k === 'sweep') { c.globalCompositeOperation = 'lighter'; ringFire(this, X, Y - 60 * u * z, p.r * (1 + 1.1 * (1 - (1 - u) ** 2)) * z, p.q + p.age * 26, p.d, !!p.back, (p.back ? 0.95 : 0.5) * (1 - u) ** 1.3); }
      else if (p.k === 'rock') { const q = p.s * z * 1.15; c.globalAlpha = 1 - u ** 3; c.translate(X, Math.min(Y, this.sy(3))); c.rotate(p.s * 3 + p.age * (p.vx || 1) * 0.02); c.drawImage(matter.chips[(p.s * 11 | 0) % 6], -q, -q, 2 * q, 2 * q); }
      else if (p.k === 'num') { const s = p.age < 0.07 ? 1.7 - 10 * p.age : 1, size = Math.round(24 + 14 * p.big); c.globalAlpha = u > 0.65 ? (1 - u) / 0.35 : 1; c.translate(clamp(X, 40, W - 40), Math.max(168, Y) - 40 * (1 - (1 - u) ** 2)); c.scale(s, s); c.font = 'italic 900 ' + size + 'px ' + FONT; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = '#0a0d1ae6'; c.strokeText(p.s, 0, 0); const g = c.createLinearGradient(0, -size * 0.8, 0, 4), [a1, b1] = p.heal ? ['#e6ffe9', '#5fe07c'] : p.soak ? ['#ffffff', '#a9d6b4'] : p.big > 1.1 ? ['#fff6cf', '#ff9d2e'] : ['#ffffff', '#c9d4ee']; g.addColorStop(0.25, a1); g.addColorStop(1, b1); c.fillStyle = g; c.fillText(p.s, 0, 0); }
      c.restore();
    }
    this.fx = this.fx.filter(p => p.age < p.life);
  }
  // ---- interface on the canvas ----------------------------------------------
  hud(sim, dt, opt) {
    const c = this.c;
    sim.f.forEach((f, i) => {
      const max = sim.def(f).stats.hp, hp = f.hp / max, w = 432, x = i ? W - 104 - w : 104, y = 34, sk = 12, low = hp < 0.25, L = low ? ['#ffd0a0', '#ff5a3c', '#a01a1a'] : i ? ['#ffc3b0', '#ff6a55', '#b5322f'] : ['#c2f3ff', '#46bdf6', '#1a74b8'];
      // Both bars run towards the middle; the slanted end is the one that moves.
      const shape = (u, h, dy) => { const ww = w * u, X = i ? x : x + w - ww; c.beginPath(); c.moveTo(X + (i ? 0 : sk), y + dy); c.lineTo(X + ww - (i ? sk : 0), y + dy); c.lineTo(X + ww, y + dy + h); c.lineTo(X, y + dy + h); c.closePath(); }, fill = (u, col, h = 24, dy = 0) => { if (u <= 0.002) return; shape(u, h, dy); c.fillStyle = col; c.fill(); };
      this.hpLag[i] += (hp - this.hpLag[i]) * (hp > this.hpLag[i] ? 1 : f.stun || f.knock ? 0 : 1 - Math.exp(-dt * 5));
      this.portrait(sim, f, i ? W - 98 : 34, 26);
      const g = c.createLinearGradient(0, y, 0, y + 24); g.addColorStop(0, L[0]); g.addColorStop(0.22, L[1]); g.addColorStop(0.7, L[1]); g.addColorStop(1, L[2]);
      shape(1, 24, 0); c.lineWidth = 7; c.strokeStyle = '#05070fd9'; c.lineJoin = 'miter'; c.stroke(); fill(1, '#141a2ee6'); fill(this.hpLag[i], '#fff0cf'); fill(hp, g); fill(hp, '#ffffff2e', 8, 2); if (low && f.hp > 0) { c.globalAlpha = 0.25 + 0.25 * Math.sin(this.t * 7); fill(hp, '#fff'); c.globalAlpha = 1; } if (f.status.shield) fill(Math.min(1, f.status.shield.hp / max), '#eaffdf', 6); shape(1, 24, 0); c.lineWidth = 1.5; c.strokeStyle = i ? '#ffb8a8b0' : '#a8e6ffb0'; c.stroke();
      const word = (s, X, size, al) => { c.font = '800 ' + size + 'px ' + FONT; c.textAlign = al; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#05070fcc'; c.strokeText(s, X, y - 10); c.fillStyle = '#fff'; c.fillText(s, X, y - 10); }; word(sim.def(f).name + '　' + (opt.names?.[i] || ''), i ? x + w : x, 19, i ? 'right' : 'left'); word(f.hp + ' / ' + max, i ? x + 4 : x + w - 4, 15, i ? 'left' : 'right');
      // Energy: slanted cells. When all are full a light runs along them instead of the whole row flashing.
      const full = f.energy >= RULES.energyMax - 1e-6, ge = c.createLinearGradient(0, y + 34, 0, y + 46); ge.addColorStop(0, '#fff1bd'); ge.addColorStop(0.45, '#ffcb45'); ge.addColorStop(1, '#d98613');
      for (let n = 0; n < RULES.energyMax; n++) { const ew = 62, ex = i ? x + w - (n + 1) * (ew + 5) + 5 : x + n * (ew + 5), v = clamp(f.energy - n, 0, 1), k = i ? 5 : -5, cell = u => { const a = i ? ex + ew * (1 - u) : ex, b = i ? ex + ew : ex + ew * u; c.beginPath(); c.moveTo(a - k * 0.5, y + 34); c.lineTo(b - k * 0.5, y + 34); c.lineTo(b + k * 0.5, y + 45); c.lineTo(a + k * 0.5, y + 45); c.closePath(); }; cell(1); c.lineWidth = 4; c.strokeStyle = '#05070fd9'; c.stroke(); c.fillStyle = '#1b2238e6'; c.fill(); if (v > 0.01) { cell(v); c.globalAlpha = v >= 1 ? 1 : 0.5; c.fillStyle = ge; c.fill(); if (full) { const q = (this.t * 1.1 - n * 0.13) % 1.6; c.globalAlpha = 0.75 * Math.max(0, 1 - Math.abs(q - 0.3) / 0.22); c.fillStyle = '#fffdf0'; c.fill(); } c.globalAlpha = 1; } }
      if (!sim.opt.training) for (let n = 0; n < RULES.winsNeeded; n++) { c.fillStyle = n < sim.wins[i] ? '#ffd257' : '#ffffff2e'; c.beginPath(); c.arc(i ? x + 12 + n * 22 : x + w - 12 - n * 22, y + 40, 7, 0, TAU); c.fill(); }
    });
    sim.f.forEach((f, i) => { if (isHunter(sim, f)) magazine(this, sim, f, i ? W - 104 - 128 : 104 + 128, 98, !!i); });
    // Which of the two supers is ready, under the bar it is paid from.
    sim.f.forEach((f, i) => { const d = sim.def(f).data; [['必殺', d.A?.cost], ['究極', d.B?.cost]].forEach(([n, cost], j) => { if (!cost) return; const on = f.energy + 1e-6 >= cost, X = i ? W - 104 - j * 58 : 104 + j * 58; c.textAlign = i ? 'right' : 'left'; c.font = 'italic 900 19px ' + FONT; c.lineWidth = 5; c.lineJoin = 'round'; c.globalAlpha = on ? 1 : 0.32; c.strokeStyle = '#05070fd9'; c.strokeText(n, X, 103); c.fillStyle = on ? j ? '#ff9d4a' : '#ffd257' : '#c9d2ea'; c.fillText(n, X, 103); c.globalAlpha = 1; }); });
    c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '900 40px ' + FONT; if (!sim.opt.training) c.fillText(Math.ceil(sim.time / 60), W / 2, 62);
    if (opt.lesson?.lesson) this.lesson(opt.lesson); if (this.bars < 0.5 && !this.touch && sim.opt.training) this.trail(sim);
    const k = this.comboSay; if (k && k.n > 1 && this.t - k.t < 1.4) { c.textAlign = k.i ? 'right' : 'left'; const x = k.i ? W - 40 : 40, a = clamp((1.4 - (this.t - k.t)) * 4, 0, 1), big = Math.round((46 + Math.min(k.n, 10) * 3) * (1 + 0.45 * Math.max(0, 1 - (this.t - k.t) / 0.13))); c.globalAlpha = a; c.font = 'italic 900 ' + big + 'px ' + FONT; c.lineWidth = 7; c.strokeStyle = '#0a0d1a'; const y = opt.lesson ? 262 : 186; c.strokeText(k.n + ' 連擊', x, y); c.fillStyle = '#ffd257'; c.fillText(k.n + ' 連擊', x, y); c.font = '800 20px ' + FONT; c.strokeText('共 ' + k.d, x, y + 26); c.fillStyle = '#fff'; c.fillText('共 ' + k.d, x, y + 26); c.globalAlpha = 1; }
    const v = this.shout; if (v && this.t - v.t < 0.9) { const u = (this.t - v.t) / 0.9, x = v.i ? W - 40 : 40, z = 1 + Math.max(0, 0.14 - u) * 6; c.save(); c.translate(x, opt.lesson ? 336 : 262); c.scale(z, z); c.globalAlpha = u > 0.75 ? (1 - u) * 4 : 1; c.textAlign = v.i ? 'right' : 'left'; c.font = 'italic 900 44px ' + FONT; c.lineWidth = 9; c.strokeStyle = '#0a0d1a'; c.strokeText('破招！', 0, 0); c.fillStyle = '#ff6a55'; c.fillText('破招！', 0, 0); c.restore(); }
    if (this.note && this.t - this.note.t < 0.8) { c.textAlign = 'left'; c.globalAlpha = 1 - (this.t - this.note.t) / 0.8; c.fillStyle = '#ff9c8c'; c.font = '800 18px ' + FONT; c.fillText(this.note.s, 36, H - 74); c.globalAlpha = 1; }
    if (opt.wait) { c.textAlign = 'center'; c.font = '800 24px ' + FONT; const w = c.measureText(opt.wait).width + 40; c.fillStyle = '#070b18e6'; c.fillRect(W / 2 - w / 2, 96, w, 44); c.fillStyle = '#ffd257'; c.fillText(opt.wait, W / 2, 126); }
    const s = this.say; if (s && s.s && this.t - s.t < s.d) { const u = (this.t - s.t) / s.d, z = 1 + Math.max(0, 0.12 - u) * 8; c.save(); c.translate(W / 2, 300); c.scale(z, z); c.globalAlpha = u > 0.8 ? (1 - u) * 5 : 1; c.textAlign = 'center'; c.font = 'italic 900 96px ' + FONT; c.lineWidth = 14; c.strokeStyle = '#0a0d1a'; c.strokeText(s.s, 0, 0); c.fillStyle = '#ffd257'; c.fillText(s.s, 0, 0); c.restore(); }
  }
  portrait(sim, f, x, y) {
    const c = this.c, m = sim.def(f).model, [n, fx, fy, s] = m.face, r = m.frames[n].r, twin = f.i && sim.def(sim.f[0]).model === m ? 1 : 0;
    c.save(); c.fillStyle = '#131b33'; c.fillRect(x, y, 64, 64); c.beginPath(); c.rect(x, y, 64, 64); c.clip(); if (f.i) { c.translate(2 * x + 64, 0); c.scale(-1, 1); }
    c.drawImage(this.img[m.art[twin]], r[0] + fx, r[1] + fy, s, s, x, y + 3, 64, 64); if (f.flinch > 3) { c.fillStyle = '#ff3b3066'; c.fillRect(x, y, 64, 64); } c.restore();
    c.strokeStyle = TEAM[f.i]; c.lineWidth = 2; c.strokeRect(x, y, 64, 64);
  }
  // Practice: the combo being learned, one box per key; the ones that landed are gold, the next one is lit.
  lesson(l) {
    const c = this.c, list = this.touch ? this.pads?.(l.lesson) || l.lesson.pad : l.lesson.key, keys = Array.isArray(list) ? list : [list], one = !Array.isArray(list); c.save(); c.textAlign = 'center'; c.lineJoin = 'round'; c.textBaseline = 'middle';
    let size = 21, w; const pad = 11, gap = 7; do { c.font = '800 ' + size + 'px ' + FONT; w = keys.map(k => c.measureText(k).width + pad * 2); } while (w.reduce((a, b) => a + b + gap, -gap) > W - 90 && --size > 11);
    let x = W / 2 - w.reduce((a, b) => a + b + gap, -gap) / 2; const y = 150;
    c.font = '800 17px ' + FONT; c.lineWidth = 5; c.strokeStyle = '#05070fd9'; const head = l.lesson.name + (l.demo ? '　示範中' : l.done ? '　成功 ' + l.done + ' 次' : ''); c.strokeText(head, W / 2, y - 32); c.fillStyle = l.demo ? '#9fe3ff' : '#fff'; c.fillText(head, W / 2, y - 32); c.font = '800 ' + size + 'px ' + FONT;
    keys.forEach((k, i) => { const did = i < l.at, next = i === l.at, h = size + 17; c.fillStyle = did ? '#ffd257' : '#0b1122e6'; c.fillRect(x, y - h / 2, w[i], h); c.strokeStyle = did ? '#ffd257' : next ? '#fff' : '#7386b8a0'; c.lineWidth = next ? 2.5 : 1.5; c.strokeRect(x, y - h / 2, w[i], h); c.fillStyle = did ? '#1a1405' : next ? '#fff' : '#aab6d6'; c.fillText(k, x + w[i] / 2, y + 1); x += w[i] + gap; });
    if (l.say) { const good = l.say[0] === '成', z = 1 + 0.4 * Math.max(0, 1 - l.t / 8); c.translate(W / 2, y + 46); c.scale(z, z); c.font = 'italic 900 26px ' + FONT; c.lineWidth = 7; c.strokeStyle = '#05070fd9'; c.strokeText(l.say, 0, 0); c.fillStyle = good ? '#ffd257' : l.say[0] === '示' ? '#9fe3ff' : '#ff9c8c'; c.fillText(l.say, 0, 0); }
    c.restore();
  }
  // Practice only: the directions just pressed, and the name of the move they became.
  trail(sim) {
    const c = this.c, f = sim.f[0], now = sim.tick, list = f.hist.filter(e => (e.x || e.y) && Math.min(e.end, now) > now - 70).slice(-9); let x = 34; const y = H - 34;
    c.textAlign = 'left'; c.font = '900 26px ' + FONT;
    for (const e of list) { c.globalAlpha = clamp((Math.min(e.end, now) - now + 70) / 30, 0, 1); c.fillStyle = '#fff'; c.fillText(arrows[digit(e.x, e.y)], x, y); x += 30; }
    c.globalAlpha = 1; const m = this.moveSay; if (m && this.t - m.t < 1.1) { c.globalAlpha = clamp((1.1 - this.t + m.t) * 4, 0, 1); c.fillStyle = SKILL.S; c.font = '900 24px ' + FONT; c.fillText(m.s, x + 8, y); c.globalAlpha = 1; }
  }
}
