// Someone charged up: a glow that licks upward off the outline of the body, and electricity that will not hold still.
// It lasts from the opening of the big super to its last blow and dies away after it. Pictures only; the rules know nothing about it.
import { clamp } from '../core/const.js';
const rnd = n => Math.random() * n, spread = n => (Math.random() - 0.5) * n, pickOne = l => l[Math.floor(Math.random() * l.length)];
const BW = 230, BH = 280, K = 0.44, FEET = 34;                       // the small canvas the glow lives on: size, pixels per unit, room under the feet
const sheet = (w, h) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
// ---- where the body ends ----
// Points along the outline of a picture, in units from the feet, facing right. Read once per picture.
const outline = new Map(); let probe;
function edges(im, [x, y, w, h], o, scale) {
  const key = im.src + x + ',' + y; if (outline.has(key)) return outline.get(key);
  const k = 96 / h, W = Math.max(1, Math.round(w * k)), H = 96; probe ||= sheet(1, 1); probe.width = W; probe.height = H; const g = probe.getContext('2d', { willReadFrequently: true }); g.drawImage(im, x, y, w, h, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, list = [], solid = (i, j) => i >= 0 && j >= 0 && i < W && j < H && d[(j * W + i) * 4 + 3] > 130;
  for (let j = 1; j < H - 1; j += 3) { let was = false; for (let i = 0; i <= W; i++) { const on = solid(i, j); if (on !== was) { list.push([(i / k - o[0]) / scale, (o[1] - j / k) / scale]); was = on; } } }
  for (let i = 2; i < W; i += 5) for (let j = 0; j < H; j++) if (solid(i, j)) { list.push([(i / k - o[0]) / scale, (o[1] - j / k) / scale]); break; }
  outline.set(key, list); return list;
}
// ---- one arc ----
// Halved again and again, each middle pushed aside: long bends made of short, hard corners. Then a few forks that lead nowhere.
function crack(ax, ay, bx, by, bow, deep, rough) {
  let p = [[ax, ay], [(ax + bx) / 2 - (by - ay) * bow, (ay + by) / 2 + (bx - ax) * bow], [bx, by]];
  for (let n = 0; n < deep; n++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const [x, y] = p[i - 1], [X, Y] = p[i], t = 0.35 + rnd(0.3), s = spread(rough); q.push([x + (X - x) * t - (Y - y) * s, y + (Y - y) * t + (X - x) * s], p[i]); } p = q; }
  return p;
}
function shape(a) {
  const main = crack(...a.from, ...a.to, a.bow * (0.8 + rnd(0.4)), 4, 0.85), d = Math.hypot(a.to[0] - a.from[0], a.to[1] - a.from[1]); a.lines = [main];
  for (let n = Math.floor(rnd(a.big ? 4 : 2.6)); n > 0; n--) { const i = 3 + Math.floor(rnd(main.length - 6)), [x, y] = main[i], [X, Y] = main[i + 2], t = Math.atan2(Y - y, X - x) + (Math.random() < 0.5 ? -1 : 1) * (0.5 + rnd(0.9)), l = d * (0.14 + rnd(0.3)); a.lines.push(crack(x, y, x + Math.cos(t) * l, y + Math.sin(t) * l, spread(0.3), 3, 0.9)); }
}
const FLICKER = [1, 0.75, 1, 0.35, 0.8, 0.25, 0.55, 0.15, 0.3];
export class Surge {
  constructor() { this.a = sheet(BW, BH); this.b = sheet(BW, BH); this.c = sheet(BW, BH); this.arcs = []; this.wait = 0; this.power = 0; this.lit = 0; this.clock = 0; this.at = null; }
  get on() { return this.power > 0.02 || this.arcs.length > 0; }
  // An arc between two places in the world.
  arc(from, to, { bow = spread(0.7), life = 6 + rnd(4), w = 1, front = true, big = false } = {}) { if (this.arcs.length > 26) return; const a = { from, to, bow, life, w, front, big, age: 0 }; shape(a); this.arcs.push(a); }
  // body: { im, r, o, scale } the picture, put: (ctx) => transform that draws it at K, spot: picture point -> world.
  step(dt, want, body, x, y, calm) {
    if (!dt) return; const ticks = dt * 60; this.clock += dt; this.power += (want - this.power) * (1 - Math.exp(-dt * (want > this.power ? 26 : 5))); this.lit = Math.max(0, this.lit - dt * 14);
    for (const a of this.arcs) { const was = Math.floor(a.age / 2); a.age += ticks; if (Math.floor(a.age / 2) !== was) { a.from = [a.from[0] + spread(9), a.from[1] + spread(9)]; a.to = [a.to[0] + spread(16), a.to[1] + spread(16)]; shape(a); } }
    this.arcs = this.arcs.filter(a => a.age < a.life);
    // The glow: what was there a moment ago, a little higher and thinner, with the body stamped into it again.
    const g = this.b.getContext('2d'), moved = this.at ? [(x - this.at[0]) * K, (y - this.at[1]) * K] : [0, 0], far = Math.hypot(...moved) > 60; this.at = [x, y]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, BW, BH);
    if (!far) { g.globalAlpha = Math.pow(0.86, ticks) * (1 - Math.min(0.55, Math.hypot(...moved) / 36)); this.climb = (this.climb || 0) + 3.2 * ticks - moved[1]; const up = Math.round(this.climb), N = 28, h = BH / N, thin = BW * 0.013 * ticks; this.climb -= up; for (let i = 0; i < N; i++) { const sway = Math.sin(i * 0.55 + this.clock * 14) * 1.5 + Math.sin(i * 1.3 - this.clock * 22) * 0.9, q = thin * (1 - i / N); g.drawImage(this.a, 0, i * h, BW, h, sway * ticks - moved[0] + q / 2, i * h - up, BW - q, h); } }
    if (body && this.power > 0.02) { const m = this.c.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, BW, BH); m.save(); m.translate(BW / 2, BH - FEET); body.put(m, K); m.restore(); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = '#fff'; m.fillRect(0, 0, BW, BH); g.globalAlpha = 0.5 * Math.min(1, this.power) * (0.8 + rnd(0.35)); g.drawImage(this.c, 0, 0); g.globalAlpha *= 0.5; g.drawImage(this.c, -2, -3, BW + 4, BH + 3); }
    g.globalAlpha = 1; [this.a, this.b] = [this.b, this.a];
    // Sparks come in fits: two or three at once, then nothing for a few ticks.
    this.wait -= ticks; if (!body || calm || this.power < 0.12 || this.wait > 0) return; this.wait = 1.5 + rnd(6.5) / (0.4 + this.power);
    const list = edges(body.im, body.r, body.o, body.scale); if (list.length < 4) return; const n = 1 + Math.floor(rnd(1.2 + 1.7 * this.power)); let fired = 0;
    for (let i = 0; i < n * 3 && fired < n; i++) {
      const p = pickOne(list), q = pickOne(list), d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < 34 || d > 170) continue;
      const A = body.spot(p), B = body.spot(q), mid = [(A[0] + B[0]) / 2 - x, (A[1] + B[1]) / 2 - y - 130], out = Math.sign(-(B[1] - A[1]) * mid[0] + (B[0] - A[0]) * mid[1]) || 1;      // bends away from the middle of the body
      this.arc(A, B, { bow: out * (0.12 + rnd(0.42)), life: 5 + rnd(5), w: 0.75 + rnd(0.75), front: Math.random() < 0.72 }); fired++;
    }
    if (fired) { this.lit = Math.max(this.lit, 0.5 + rnd(0.5)); this.crackle = true; }
  }
  glow(v, x, y) {
    if (this.power < 0.02 && !this.a) return; const m = this.c.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'copy'; m.drawImage(this.a, 0, 0); m.globalCompositeOperation = 'source-in'; const g = m.createLinearGradient(0, 0, 0, BH); g.addColorStop(0, '#ff8a1c'); g.addColorStop(0.35, '#ffb733'); g.addColorStop(0.75, '#ffdf7d'); g.addColorStop(1, '#ffc24a'); m.fillStyle = g; m.fillRect(0, 0, BW, BH); m.globalCompositeOperation = 'source-over';
    const c = v.c, k = v.cam.z / K; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1; c.translate(v.sx(x), v.sy(y)); c.scale(k, k); c.drawImage(this.c, -BW / 2, -BH + FEET); c.restore();
  }
  bolts(v, front) {
    const c = v.c, z = v.cam.z; let any = false;
    for (const a of this.arcs) {
      if (a.front !== front) continue; if (!any) { any = true; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; } const f = FLICKER[Math.min(FLICKER.length - 1, Math.floor(a.age))] * (0.75 + 0.25 * (1 - a.age / a.life)), w = a.w * z;
      a.lines.forEach((p, n) => {
        const thin = n ? 0.55 : 1; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(v.sx(x), v.sy(y)) : c.moveTo(v.sx(x), v.sy(y))); c.lineJoin = 'round';
        for (const [k, col, o] of [[17, '#1d5cff', 0.07], [8, '#2f83ff', 0.15], [3.6, '#79bcff', 0.42]]) { c.globalAlpha = o * f; c.strokeStyle = col; c.lineWidth = w * k * thin; c.stroke(); }
        c.lineJoin = 'miter'; c.strokeStyle = '#f6fbff'; c.globalAlpha = Math.min(1, f * 1.15); const N = p.length - 1, S = n ? 3 : 5; for (let j = 0; j < S; j++) { const s = (j + 0.5) / S, from = Math.round(N * j / S), to = Math.round(N * (j + 1) / S); c.lineWidth = Math.max(0.6, w * thin * (n ? 1.5 * (1 - s) + 0.3 : 0.7 + 1.5 * Math.sin(s * Math.PI))); c.beginPath(); for (let i = from; i <= to; i++) { const X = v.sx(p[i][0]), Y = v.sy(p[i][1]); if (i === from) c.moveTo(X, Y); else c.lineTo(X, Y); } c.stroke(); }
      });
      // where it touches down
      for (const [x, y] of [a.from, a.to]) { const r = 15 * w * f, X = v.sx(x), Y = v.sy(y), g = c.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, 'rgba(235,247,255,.9)'); g.addColorStop(0.3, 'rgba(110,180,255,.45)'); g.addColorStop(1, 'rgba(30,90,255,0)'); c.globalAlpha = f; c.fillStyle = g; c.fillRect(X - r, Y - r, 2 * r, 2 * r); }
    }
    if (any) c.restore();
  }
}
