// How 汎 looks: the cloak, the silver bolts, the rings at the feet, vanishing, and the storm of his big super (its opening is cards.js).
// Only pictures. Nothing here is read by the rules.
import { clamp, secs } from '../core/const.js';
import { spot } from './fire.js';
import { play } from './sfx.js';
import { talk } from './cards.js';
const TAU = Math.PI * 2, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, rnd = n => Math.random() * n, spread = n => (Math.random() - 0.5) * n;
const seed = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const BOLT = [2, 4, 560, 71], STAKE = [2, 84, 620, 102], PALE = '#e9efff', LILAC = '#b9a2ff', DEEP = '#5b3bd6';
export const isHunter = (sim, f) => sim.def(f).id === 'van';
const pool = (c, x, y, r, stops, sx = 1, sy = 1, rot = 0) => { if (r < 1) return; c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); for (const [o, col] of stops) g.addColorStop(o, col); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };

// ---- the cloak: two hanging threads, from the collar and from the shoulder, with cloth between them ----
const N = 9, LONG = [150, 158];
export class Cloak {
  constructor() { this.p = null; this.t = 0; }
  // Every point follows the place where it would hang, the lower ones later, so the cloth trails whatever he does. The threads keep their length.
  step(dt, a, b, x, face, calm) {
    const tops = [a, b], hang = (k, i) => { const u = i / (N - 1), w = calm ? 0 : Math.sin(this.t * 1.9 - i * 0.6 + k * 0.5) * 7 * u * u; return [tops[k][0] - face * ((k ? 8 : 3) * u + (k ? 44 : 15) * u * u) + w, Math.max(3 + 2 * k, tops[k][1] - LONG[k] * u)]; };
    if (!this.p || Math.abs(this.p[0][0].x - a[0]) > 230 || Math.abs(this.p[0][0].y - a[1]) > 230) this.p = tops.map((_, k) => Array.from({ length: N }, (_, i) => { const [X, Y] = hang(k, i); return { x: X, y: Y, vx: 0, vy: 0 }; }));
    this.t += dt; const n = clamp(Math.ceil(dt * 120), 0, 12), h = n ? Math.min(dt, 0.1) / n : 0;
    for (let s = 0; s < n; s++) this.p.forEach((q, k) => q.forEach((o, i) => {
      if (!i) { o.x += (tops[k][0] - o.x) / (n - s); o.y += (tops[k][1] - o.y) / (n - s); return; }
      const u = i / (N - 1), [X, Y] = hang(k, i), stiff = 420 * (1 - u) ** 1.5 + 62, damp = 2 * 0.62 * Math.sqrt(stiff); o.vx += ((X - o.x) * stiff - o.vx * damp) * h; o.vy += ((Y - o.y) * stiff - o.vy * damp) * h; o.x += o.vx * h; o.y += o.vy * h;
      const m = q[i - 1], dx = o.x - m.x, dy = o.y - m.y, d = Math.sqrt(dx * dx + dy * dy) || 1, L = LONG[k] / (N - 1) * 1.04; if (d > L) { o.x = m.x + dx / d * L; o.y = m.y + dy / d * L; } if (o.y < 3) { o.y = 3; o.vy = 0; }
    }));
  }
  draw(v, dark, alpha = 1) {
    if (!this.p || alpha <= 0.02) return; const c = v.c, [q, r] = this.p, M = 7, z = v.cam.z, at = (i, k) => {
      const u = k / M, i0 = Math.max(0, i - 1), dx = q[i].x + r[i].x - q[i0].x - r[i0].x, dy = q[i].y + r[i].y - q[i0].y - r[i0].y, d = Math.hypot(dx, dy) || 1, f = Math.sin(u * 9.2 + i * 0.22 + this.t * 0.9) * (0.6 + i * 0.62) * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.08));
      return [v.sx(q[i].x + (r[i].x - q[i].x) * u - dy / d * f), v.sy(q[i].y + (r[i].y - q[i].y) * u + dx / d * f)];
    };
    c.save(); c.globalAlpha = alpha; c.lineJoin = 'round'; const g = []; for (let i = 0; i < N; i++) { g.push([]); for (let k = 0; k <= M; k++) g[i].push(at(i, k)); }
    for (let i = 0; i < N - 1; i++) for (let k = 0; k < M; k++) {
      const u = (k + 0.5) / M, lit = 0.5 + 0.5 * Math.cos(u * 9.2 + i * 0.22 + this.t * 0.9), low = i / N, inside = u < 0.3, A = inside ? dark ? [34, 30, 60] : [92, 10, 26] : dark ? [46, 8, 20] : [13, 14, 25], B = inside ? dark ? [92, 84, 150] : [196, 40, 58] : dark ? [122, 26, 46] : [58, 62, 92], m = lit * (1 - low * 0.35);
      const col = `rgb(${A.map((w, j) => Math.round(w + (B[j] - w) * m)).join()})`; c.fillStyle = c.strokeStyle = col; c.lineWidth = 0.8; c.beginPath(); c.moveTo(...g[i][k]); c.lineTo(...g[i][k + 1]); c.lineTo(...g[i + 1][k + 1]); c.lineTo(...g[i + 1][k]); c.closePath(); c.fill(); c.stroke();
    }
    c.lineWidth = 1.6 * z; c.strokeStyle = 'rgba(176,196,255,.4)'; c.beginPath(); g.forEach((row, i) => i ? c.lineTo(...row[M]) : c.moveTo(...row[M])); c.stroke(); c.strokeStyle = 'rgba(214,170,96,.62)'; c.lineWidth = 1.8 * z; c.beginPath(); g[N - 1].forEach((o, i) => i ? c.lineTo(...o) : c.moveTo(...o)); c.stroke(); c.restore();
  }
}

// ---- silver ----
// One bolt with the light it leaves behind. ang: 0 = to the right, up is positive.
export function bolt(v, x, y, ang, { size = 78, tail = 150, big = false, hot = 0, alpha = 1 } = {}) {
  const c = v.c, z = v.cam.z, im = v.img['van-fx'], r = big ? STAKE : BOLT, k = size * z / r[2]; c.save(); c.translate(v.sx(x), v.sy(y)); c.rotate(-ang); c.globalCompositeOperation = 'lighter';
  if (tail > 0) { const T = tail * z, w = (big ? 15 : 8) * z, g = c.createLinearGradient(-T, 0, 30 * z, 0); g.addColorStop(0, 'rgba(60,40,190,0)'); g.addColorStop(0.55, hot ? 'rgba(214,40,86,.34)' : 'rgba(128,104,255,.3)'); g.addColorStop(0.9, hot ? 'rgba(255,170,170,.85)' : 'rgba(226,232,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = alpha; c.fillStyle = g; c.beginPath(); c.moveTo(-T, 0); c.quadraticCurveTo(-T * 0.2, -w, 30 * z, -1); c.lineTo(30 * z, 1); c.quadraticCurveTo(-T * 0.2, w, -T, 0); c.fill(); }
  pool(c, size * 0.42 * z, 0, (big ? 52 : 30) * z, [[0, hot ? 'rgba(255,190,190,.75)' : 'rgba(222,226,255,.7)'], [0.35, hot ? 'rgba(255,50,90,.28)' : 'rgba(130,110,255,.25)'], [1, 'rgba(0,0,0,0)']]);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = alpha; if (im) c.drawImage(im, r[0], r[1], r[2], r[3], -r[2] * k * 0.5, -r[3] * k / 2, r[2] * k, r[3] * k); c.restore();
}
// Every shot in the air that is his.
export function shot(v, s, x, y) {
  const vy = s.vy || 0, vx = s.speed * s.dir, ang = Math.atan2(vy, vx), nail = s.kind[0] === 'n';
  const fade = Math.min(1, 0.25 + (s.left ?? 200) / 90);      // out of breath at the end of its reach
  bolt(v, x, y, ang, { alpha: fade, size: nail ? 150 : s.kind === 'heavy' ? 138 : s.kind === 'low' ? 74 : 84, big: nail || s.kind === 'heavy', tail: nail ? 420 : s.kind === 'heavy' ? 300 : 190, hot: s.sharp ? 1 : 0 });
  if (s.kind === 'low') { const c = v.c; c.save(); c.globalCompositeOperation = 'lighter'; pool(c, v.sx(x), v.sy(3), 120 * v.cam.z, [[0, 'rgba(170,150,255,.45)'], [1, 'rgba(0,0,0,0)']], 1, 0.12); c.restore(); }
}
// A band of moonlight around a body, drawn in two halves so that it goes behind and in front. The bright end leads, the rest thins out after it.
export function moonRing(v, x, y, rx, flat, lean, turn, dir, back, alpha, hot = 0, long = 4.6) {
  if (alpha <= 0.01) return; const c = v.c, z = v.cam.z, n = 30; c.save(); c.translate(v.sx(x), v.sy(y)); c.rotate(-lean); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  const at = (a, r) => [Math.cos(a) * r * z, Math.sin(a) * r * flat * z];
  for (let i = 0; i < n; i++) {
    const f = i / n, a = turn - dir * long * (1 - f), b = turn - dir * long * (1 - (i + 1.3) / n); if (Math.sin((a + b) / 2) > 0 === back) continue; const w = Math.sin(Math.PI * Math.min(1, f * 0.62 + 0.02)) * f;
    for (const [r, lw, col, al] of [[rx, 17, hot ? '#c01245' : DEEP, 0.32], [rx + 2, 7, hot ? '#ff5a7c' : LILAC, 0.55], [rx + 3, 2.6, '#ffffff', 0.95]]) { c.globalAlpha = alpha * al * (0.12 + 0.88 * w) * (back ? 0.8 : 1); c.strokeStyle = col; c.lineWidth = lw * z * (0.25 + 0.75 * w); c.beginPath(); c.moveTo(...at(a, r)); c.lineTo(...at(b, r)); c.stroke(); }
  }
  c.restore();
}
// The rings a target carries lie on the ground around the feet: one, then two. They settle and stay still.
const lie = (v, x, r, w, alpha, back) => {
  if (alpha <= 0.01) return; const c = v.c, z = v.cam.z, X = v.sx(x), Y = v.sy(5); c.save(); c.globalCompositeOperation = 'lighter';
  for (const [lw, col, al] of [[6, DEEP, 0.3], [1.7, '#dcd6ff', 0.62]]) { c.globalAlpha = alpha * al; c.strokeStyle = col; c.lineWidth = lw * w * z; c.beginPath(); c.ellipse(X, Y, r * z, r * 0.2 * z, 0, back ? Math.PI : 0, back ? TAU : Math.PI); c.stroke(); } c.restore();
};
export function rings(v, sim, t, p, back) {
  const s = t.status.ring; if (!s) return; const fade = Math.min(1, s.t / 30), born = ease((s.full - s.t) / 9);
  for (let i = 0; i < s.n; i++) { const last = i === s.n - 1; lie(v, p.x, [62, 86][i] * (last ? 0.7 + 0.3 * born : 1), 1, fade * (last ? born : 1), back); }
}
// The third blow: both rings run outwards over the ground and are gone.
function burst(v, e) {
  const k = e.big || 1; play(k > 1 ? 'ringBig' : 'ring'); v.kick(k > 1 ? 14 : 5); if (k > 1) v.punch(e.x, e.y, 0.05);
  v.add({ k: 'moon', x: e.x, y: 5, r: 74, far: k > 1 ? 250 : 165, life: k > 1 ? 0.42 : 0.3 }); if (k > 1) v.glow('lightV', e.x, e.y, 420, 0.26, { rot: rnd(TAU), back: 1 });
  for (let i = 0, n = v.calm ? 4 : k > 1 ? 18 : 7; i < n; i++) { const a = rnd(TAU); v.add({ k: 'shard', x: e.x + Math.cos(a) * 66, y: 8, vx: Math.cos(a) * (90 + rnd(160)), vy: 150 + rnd(k > 1 ? 420 : 230), a, s: 2.5 + rnd(k > 1 ? 6 : 3.5), life: 0.2 + rnd(0.2) }); }
}
// Pieces only he throws off. Called from the general effect loop.
export function particle(v, p, u, X, Y) {
  const c = v.c, z = v.cam.z;
  if (p.k === 'moon' && p.far) { const g = 1 - (1 - u) ** 3; for (const back of [true, false]) for (const q of [1, 0.72]) lie(v, p.x, p.r + (p.far - p.r) * g * q, 1.5 - g * 0.6, 1.5 * (1 - u) ** 1.3 * q, back); }
  else if (p.k === 'moon') { const g = 1 - (1 - u) ** 3; for (const back of [true, false]) moonRing(v, p.x, p.y, p.r * (0.55 + 0.95 * g), 0.26, p.lean, p.turn + u * 5, 1, back, (1 - u) ** 1.2, 0, 6.1); }
  else if (p.k === 'shard') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - u) ** 0.7; c.translate(X, Y); c.rotate(-Math.atan2(p.vy, p.vx)); const l = p.s * z * (1.6 + 2.2 * (1 - u)), w = p.s * z * 0.24; c.fillStyle = p.s > 9 ? '#ffffff' : p.s > 6 ? '#d8d2ff' : '#a78cff'; c.beginPath(); c.moveTo(l, 0); c.lineTo(0, w); c.lineTo(-l * 1.4, 0); c.lineTo(0, -w); c.fill(); }
  else if (p.k === 'flown') { const a = Math.atan2(p.ty - p.y0, p.tx - p.x0), q = Math.min(1, u * 1.6), x = p.x0 + (p.tx - p.x0) * q, y = p.y0 + (p.ty - p.y0) * q; c.restore(); if (q < 1) bolt(v, x, y, a, { size: p.size || 80, tail: 210, hot: p.hot }); else { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 * (1 - u) / 0.38; c.strokeStyle = LILAC; c.lineWidth = 2 * z; c.beginPath(); c.moveTo(v.sx(p.x0), v.sy(p.y0)); c.lineTo(v.sx(p.tx), v.sy(p.ty)); c.stroke(); c.restore(); } c.save(); }
}
// ---- what the rules report ----
export function heard(v, sim, e, f) {
  if (e.type === 'ring') { burst(v, e); return true; }
  if (!f || !isHunter(sim, f)) return false;
  if (e.type === 'shoot') {
    const h = e.k === 'heavy' || e.k[0] === 'n', st = e.k === 'stake' || e.k === 'shove'; play(st ? 'stake' : h ? 'heavyShot' : 'twang'); v.kick(st ? 13 : h ? 7 : 1.5); const d = f.face, a = -Math.atan(e.up || 0) * d;
    v.glow('lightV', e.x, e.y, st ? 330 : h ? 270 : 150, 0.11, { rot: rnd(TAU), alpha: 0.8 }); if (st || h) { v.glow('blastV', e.x + d * (st ? 190 : 90), e.y, st ? 430 : 330, st ? 0.22 : 0.18, { dir: d, back: 1, alpha: 0.5 }); v.add({ k: 'moon', x: e.x + d * 20, y: e.y, r: st ? 96 : 56, lean: Math.PI / 2 - 0.12, turn: rnd(TAU), life: 0.26 }); v.dust(f.x - d * 40, 5); }
    for (let i = 0; i < (st ? 12 : h ? 7 : 3); i++) v.add({ k: 'shard', x: e.x, y: e.y, vx: Math.cos(a) * d * (260 + rnd(700)), vy: spread(260) + (e.up || 0) * 500, a: 0, s: 3 + rnd(st ? 9 : 5), life: 0.12 + rnd(0.16) }); if (e.k === 'shove') v.add({ k: 'flown', x: 0, x0: e.x, y0: e.y, tx: e.x + d * 430, ty: e.y, size: 150, life: 0.2 }); return true;
  }
  if (e.type === 'line') { talk(v, e.i, e.s); return true; }
  // The storm: what hits, and one that flies past, so the air stays full.
  if (e.type === 'volley' && e.rapid) { play('rattle', 1 + e.rapid % 3); v.kick(e.rapid < 4 ? 5 : 2.2); const d = Math.sign(e.tx - e.x), y = e.y + spread(14); v.add({ k: 'flown', x: 0, x0: e.x + d * 128, y0: y, tx: e.tx - d * 14, ty: e.ty, life: 0.13, hot: e.rapid % 3 === 0 }); if (!v.calm) v.add({ k: 'flown', x: 0, x0: e.x + d * 128, y0: y + spread(20), tx: e.tx + d * 330, ty: 40 + rnd(250), life: 0.17 }); v.add({ k: 'shard', x: e.x + d * 40, y: e.y + 14, vx: -d * (120 + rnd(220)), vy: 260 + rnd(240), a: 0, s: 2 + rnd(3), life: 0.3 }); return true; }
  if (e.type === 'volley') { play('twang'); v.add({ k: 'flown', x: 0, x0: e.x + Math.sign(e.tx - e.x) * 80, y0: e.y, tx: e.tx, ty: e.ty, life: 0.16 }); return true; }
  if (e.type === 'dash' && e.k === 'tumble') { play('swing'); play('tumble'); v.dust(f.x, 4); v.spun = { ...v.spun, [f.i]: { t: v.t, d: f.act?.dir || f.face } }; return true; }
  if (e.type === 'hide') { play('hide'); for (let i = 0; i < 14; i++) v.add({ k: 'shard', x: f.x + spread(80), y: 40 + rnd(220), vx: spread(120), vy: 60 + rnd(260), a: 0, s: 3 + rnd(6), life: 0.3 + rnd(0.3) }); return true; }
  if (e.type === 'hunt') { play('hunt'); v.kick(6); v.hush = { t: v.t, k: 0.62 }; v.add({ k: 'ring', x: f.x, y: 200, r: 300, col: '#ff3b57', life: 0.45 }); v.add({ k: 'moon', x: f.x, y: 30, r: 150, lean: 0, turn: 0, life: 0.5 }); return true; }
  if (e.type === 'reload') { play('reload'); return true; }
  if (e.type === 'loaded') { play('loaded'); return true; }
  return false;
}
export function hitLook(v, sim, e) {
  const n = { D: ['lightV', 200, 0.12], F: ['heavyV', 220, 0.15], S: ['heavyV', 250, 0.17], V: ['blastV', 330, 0.22] }[e.kind]; if (n) { v.burst(n[0], e.x, e.y, n[1], n[2], { rot: rnd(TAU) }); for (let i = 0; i < 3; i++) { const a = spread(1.2) + (e.dir > 0 ? 0 : Math.PI), s = 260 + rnd(420); v.add({ k: 'shard', x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 80, a, s: 3 + rnd(4), life: 0.14 + rnd(0.12) }); } return; }
  const turn = { rot: rnd(TAU) }, big = e.kind === 'heavy' || e.kind === 'A2' || e.kind === 'B2' || e.kind === 'E';
  if (e.kind === 'B2') { v.burst('lightV', e.x, e.y, 470, 0.32, turn); v.glow('blastV', e.x + e.dir * 170, e.y, 620, 0.34, { dir: e.dir, back: 1, alpha: 0.7 }); return; }
  if (e.kind === 'B') { v.glow('lightV', e.x, e.y, 135, 0.09, { ...turn, back: 1 }); for (let i = 0; i < 2; i++) { const a = spread(1.6) + (e.dir > 0 ? 0 : Math.PI), s = 260 + rnd(420); v.add({ k: 'shard', x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 60, a, s: 2.5 + rnd(3), life: 0.13 + rnd(0.1) }); } return; }
  v.burst(big ? 'heavyV' : 'lightV', e.x, e.y, big ? 250 : e.kind === 'bolt' ? 180 : 200, big ? 0.17 : 0.12, turn);
  for (let i = 0; i < (big ? 9 : 4); i++) { const a = spread(1.5) + (e.dir > 0 ? 0 : Math.PI), s = 260 + rnd(620); v.add({ k: 'shard', x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 80, a, s: 3 + rnd(7), life: 0.16 + rnd(0.18) }); }
  if (e.kind === 'A2') { v.glow('blastV', e.x + e.dir * 150, e.y, 640, 0.34, { dir: e.dir, back: 1, alpha: 0.75 }); for (const h of [-60, 40]) v.add({ k: 'moon', x: e.x, y: e.y + h, r: 120, lean: Math.PI / 2 - 0.3, turn: rnd(TAU), life: 0.4 }); }
}
// ---- around the fighter ----
const mine = (v, f) => v.me === f.i || v.me < 0 || v.sim.opt.training;
// How much of him can be seen: all, a trace for the one who plays him, nothing for the other.
export const seen = (v, f) => { const h = f.status.hide; if (!h) return 1; const u = h.full - h.t, fade = Math.min(1, u / 7), end = Math.min(1, h.t / 6); return mine(v, f) ? 1 - 0.68 * fade * end : Math.max(0, 1 - fade * end * 1.02); };
export function under(v, sim, f, p, pose, dt) {
  const m = sim.def(f).model, k = m.frames[pose.n].neck, a = f.act, s = seen(v, f), cl = (v.cloak ||= [])[f.i] ||= new Cloak(), [ax, ay] = spot(p, f, pose, [k[0], k[1]]), [bx, by] = spot(p, f, pose, [k[2], k[3]]);
  cl.step(dt, [ax, ay], [bx, by], p.x, f.face * (pose.flip ? -1 : 1), v.calm); const dark = !!(f.i && sim.def(sim.f[0]).model === m), flat = !!m.frames[pose.n].flat; cl.draw(v, dark, s * (flat ? 0.0 : 1));
  if (f.status.hunt && s > 0.5) { const c = v.c, u = Math.min(1, f.status.hunt.t / 40); c.save(); c.globalCompositeOperation = 'lighter'; pool(c, v.sx(p.x), v.sy(4), 150 * v.cam.z, [[0, `rgba(190,20,60,${0.4 * u})`], [0.5, `rgba(90,30,170,${0.2 * u})`], [1, 'rgba(0,0,0,0)']], 1, 0.16); c.restore(); }
  tumble(v, sim, f, p, true);
}
// The band he draws around himself while he tumbles.
function tumble(v, sim, f, p, back) {
  const a = f.act, s = v.spun?.[f.i], age = s ? v.t - s.t : 9, on = a?.k === 'Q' || a?.k === 'A' && a.step === 'pass' && (a.t - a.from) / a.beat < 0.46; if (!s || age > 0.34 || !on && age > 0.3) return;
  const u = age / 0.34, al = Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.12)) * seen(v, f); moonRing(v, p.x, p.y + 92, 118 + 16 * u, 0.34, 0.24 * s.d, age * 24 * s.d, s.d, back, al, f.status.hunt ? 1 : 0, 4.9);
}
export function over(v, sim, f, p, pose) {
  const m = sim.def(f).model, c = v.c, z = v.cam.z, a = f.act, s = seen(v, f); tumble(v, sim, f, p, false); if (s < 0.05) return;
  const [lx, ly] = spot(p, f, pose, m.frames[pose.n].lens), X = v.sx(lx), Y = v.sy(ly), d = f.face * (pose.flip ? -1 : 1), hot = f.status.hunt ? 1 : a?.k === 'R' ? Math.min(1, a.t / 8) : 0;
  c.save(); c.globalCompositeOperation = 'lighter'; pool(c, X, Y, 17 * z, [[0, `rgba(255,30,60,${(0.07 + 0.55 * hot) * s})`], [1, 'rgba(0,0,0,0)']]);
  if (hot) pool(c, X, Y, 34 * z, [[0, `rgba(255,90,110,${0.5 * hot * s})`], [1, 'rgba(0,0,0,0)']], 1, 0.1);
  if (f.status.sharp && !a) { const hold = [100, 190], [hx, hy] = spot(p, f, pose, [78, 172]); pool(c, v.sx(hx), v.sy(hy), (24 + 4 * Math.sin(v.t * 16)) * z, [[0, 'rgba(255,190,200,.6)'], [0.4, 'rgba(255,40,80,.25)'], [1, 'rgba(0,0,0,0)']]); void hold; }
  if (a?.k === '236P' && a.t < 20 || a?.k === 'E' && a.t < 12) { const u = Math.min(1, a.t / (a.k === 'E' ? 12 : 19)), [hx, hy] = spot(p, f, pose, [150, 206]); for (let i = 0; i < 9; i++) { const q = (seed(i) + v.t * 2.2) % 1, w = i * 2.4 + v.t; c.globalAlpha = u * q; c.fillStyle = i % 2 ? '#ffffff' : LILAC; const r = (1 - q) * 74; c.beginPath(); c.arc(v.sx(hx + Math.cos(w) * r * d), v.sy(hy + Math.sin(w) * r), 2.4 * z, 0, TAU); c.fill(); } c.globalAlpha = 1; pool(c, v.sx(hx), v.sy(hy), 46 * u * z, [[0, `rgba(225,215,255,${0.75 * u})`], [1, 'rgba(0,0,0,0)']]); }
  c.restore();
}
// Nailed to the wall: the bolt through the clothes, cracks behind it.
export function pinned(v, sim, t, p, back) {
  const q = t.status.pin; if (!q) return; const dir = q.dir, c = v.c, z = v.cam.z, wx = p.x + dir * 58, wy = p.y + 168;
  if (!back) return; { c.save(); c.strokeStyle = 'rgba(216,206,255,.55)'; c.lineWidth = 1.6 * z; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3; c.beginPath(); let x = v.sx(wx), y = v.sy(wy); c.moveTo(x, y); for (let j = 1; j < 4; j++) { x += Math.cos(a + (seed(i * 9 + j) - 0.5) * 1.1) * 24 * z * (0.6 + seed(i + j)) * 0.7; y += Math.sin(a + (seed(i * 5 + j) - 0.5) * 1.1) * 30 * z * (0.6 + seed(i + j * 3)); c.lineTo(x, y); } c.stroke(); } c.restore(); bolt(v, p.x + dir * 8, wy + 16, dir > 0 ? 0 : Math.PI, { size: 168, big: true, tail: 0 }); }
}

// ---- standing there and shooting ----
// Fire at the mouth of the big crossbow; the bolts themselves are thrown by what the rules report (volley).
export function storm(v, sim) {
  const f = sim.f.find(f => f.act?.k === 'B' && isHunter(sim, f) && ['storm', 'aim'].includes(f.act.step)); if (!f) return; const a = f.act, n = a.t - a.from, c = v.c, z = v.cam.z, X = v.sx(f.x + f.face * 126), Y = v.sy(f.y + 118), on = a.step === 'storm' ? a.n ? Math.max(0, 1 - n / 3) : 0 : Math.min(1, n / 20);
  c.save(); c.globalCompositeOperation = 'lighter'; pool(c, X, Y, (a.step === 'storm' ? 58 : 70) * z, [[0, `rgba(255,246,226,${0.8 * on})`], [0.35, `rgba(150,120,255,${0.36 * on})`], [1, 'rgba(0,0,0,0)']], 1.5, 0.7); pool(c, X, v.sy(4), 190 * z, [[0, `rgba(150,130,255,${0.22 * on})`], [1, 'rgba(0,0,0,0)']], 1, 0.13); c.restore();
}
// ---- the magazine, under the bar the energy is on ----
export function magazine(v, sim, f, x, y, right) {
  const c = v.c, d = sim.def(f).data.bolt, n = f.mag ?? d.mag, full = secs(d.reload), wait = f.reload > 0 ? 1 - f.reload / full : 0; c.save();
  for (let i = 0; i < d.mag; i++) {
    const w = 38, X = right ? x - w - i * (w + 7) : x + i * (w + 7), on = i < n, hot = on && f.status.sharp && i === n - 1, Y = y - 2; c.globalAlpha = on ? 1 : 0.28; c.lineCap = 'butt';
    for (const [lw, col] of [[7, '#05070fd9'], [2.6, on ? hot ? '#ff5a78' : '#e6ebff' : '#8b93ad']]) { c.strokeStyle = c.fillStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(X + 3, Y); c.lineTo(X + w - 9, Y); c.stroke(); const g = lw > 5 ? 2.4 : 0; c.beginPath(); c.moveTo(X + w - 11 - g, Y - 4 - g); c.lineTo(X + w + g, Y); c.lineTo(X + w - 11 - g, Y + 4 + g); c.fill(); c.beginPath(); c.moveTo(X - g, Y - 4.5 - g); c.lineTo(X + 9 + g, Y); c.lineTo(X - g, Y + 4.5 + g); c.fill(); }
    if (hot) { c.globalCompositeOperation = 'lighter'; pool(c, X + w - 6, Y, 16, [[0, 'rgba(255,60,96,.8)'], [1, 'rgba(0,0,0,0)']]); c.globalCompositeOperation = 'source-over'; } c.globalAlpha = 1;
  }
  if (wait) { const all = d.mag * 45 - 7, X = right ? x - all : x; c.fillStyle = '#05070fcc'; c.fillRect(X, y + 6, all, 4); c.fillStyle = '#b9a2ff'; c.fillRect(X, y + 6, all * wait, 4); } c.restore();
}
