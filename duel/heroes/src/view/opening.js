// The opening of the full-bar super. The camera, the street, the other fighter and the bars all stay as they are; the fighter acts it out where he stands:
// both palms high, a snap into fist and knee that shakes his whole body, hair blown up, an eye burning through the cloth, and he stays charged (surge.js) until the last blow.
// The rules only stand still for `open` ticks. Everything here is worked out from the frozen tick count, so pausing and stepping frame by frame work.
import { clamp } from '../core/const.js';
import { matter } from './matter.js';
const TAU = Math.PI * 2, FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
export const SNAP = 0.33, IGNITE = 0.47;                      // shares of the opening: the change of pose, the eye
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const dice = seed => { let s = (Math.imul(seed + 7, 48271) ^ 0x5bd1e995) & 0x7fffffff || 1; return () => (s = Math.imul(s, 48271) % 2147483647 & 0x7fffffff || 1) / 2147483647; };
const pool = (c, x, y, r, stops, sx = 1, sy = 1, rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); for (const [o, col] of stops) g.addColorStop(o, col); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };

// Who is on, and how far along (0 to 1).
export function opening(sim) {
  for (const f of sim.f) { const a = f.act; if (a?.k === 'B' && a.step === 'rush' && a.t <= 0 && sim.freeze > 0) { const n = sim.def(f).data.B.open; return { f, n, u: clamp(1 - sim.freeze / n, 0, 1), d: f.face, tick: n - sim.freeze }; } }
  return null;
}
// ---- layers, back to front ----
// Behind him: light on the street, warm air, the tall bolts.
export function behind(v, o, show, p) {
  const c = v.c, z = v.cam.z, X = v.sx(p.x), Y = v.sy(p.y), t = o.tick, s = Math.round(o.n * SNAP), up = o.u < SNAP ? ease(o.u / SNAP) * 0.4 : 1, end = 1 - 0.35 * ease((o.u - 0.9) / 0.1), hit = Math.max(0, 1 - (t - s) / 9) * (t >= s ? 1 : 0);
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round';
  pool(c, X, Y + 6, 330 * z, [[0, `rgba(255,164,52,${0.55 * up})`], [0.45, `rgba(214,84,18,${0.26 * up})`], [1, 'rgba(0,0,0,0)']], 1 + 0.4 * hit, 0.17);
  pool(c, X + o.d * 14 * z, Y - 165 * z, 270 * z, [[0, `rgba(255,150,46,${0.3 * up + 0.4 * hit})`], [0.5, `rgba(190,62,14,${0.15 * up})`], [1, 'rgba(0,0,0,0)']], 0.86, 1.15);
  // pieces of the street lift off
  c.globalCompositeOperation = 'source-over'; if (t >= s) for (let i = 0; i < 18; i++) { const q = dice(i * 7 + 3), a = (q() - 0.5) * 360, w = 40 + 130 * q(), h = Math.min(190, (t - s) * (1.2 + 3 * q())), g = (2 + 5 * q()) * z; c.globalAlpha = end * (0.5 + 0.5 * q()); c.save(); c.translate(X + (a + a / Math.abs(a || 1) * w * 0.2) * z, Y - (6 + h) * z); c.rotate(t * 0.05 * (q() - 0.5) + q() * 3); c.drawImage(matter.chips[i % 6], -g, -g, 2 * g, 2 * g); c.restore(); }
  c.restore();
}
// The fighter. He has large pictures, or falls back to his ordinary ones.
export function actor(v, o, show, p) {
  const c = v.c, t = o.tick, s = Math.round(o.n * SNAP), after = t - s, late = after >= 0, z = v.cam.z;
  const shake = late && !v.calm ? 15 * Math.exp(-after / 4.2) * Math.cos(after * 2.5) : 0, give = late ? 0.09 * Math.exp(-after / 3) * Math.cos(after * 1.7) : 0, reach = late ? 0 : -0.07 * (1 - ease(t / 7));
  const put = (name, dx, a, sy) => {
    const big = show[name], im = big.r && v.img[show.art]; if (!im) { v.sprite({ ...v.sim.def(o.f).model.look(big), sy, sx: 2 - sy }, p.x + dx, p.y, o.d, o.f.i, a); return; }
    const list = Array.isArray(big.r[0]) ? big.r : [big.r], [x, y, w, h] = list[late && list.length > 1 ? 1 + Math.floor(after / 3) % (list.length - 1) : 0], k = z / big.s;
    c.save(); c.globalAlpha = a; c.translate(v.sx(p.x + dx), v.sy(p.y)); c.scale(k * o.d * (2 - sy), k * sy); c.drawImage(im, x, y, w, h, -big.o[0], -big.o[1], w, h); c.restore();
  };
  // torn between the two poses for a moment: the old one still hanging in the air, the new one doubled left and right
  if (late && after < 6 && !v.calm) { const a = 1 - after / 6; put('raise', -6 - after * 5, 0.5 * a, 1); for (const side of [-1, 1]) put('stance', side * (30 - after * 4), 0.34 * a, 1); }
  put(late ? 'stance' : 'raise', shake, 1, 1 + give + reach);
  o.shake = shake;
}
// The large picture he is shown with right now, or null when he has none.
export function large(v, o, show, p) {
  const t = o.tick - Math.round(o.n * SNAP), late = t >= 0, big = show[late ? 'stance' : 'raise'], im = big.r && v.img[show.art]; if (!im) return null;
  const list = Array.isArray(big.r[0]) ? big.r : [big.r], r = list[late && list.length > 1 ? 1 + Math.floor(t / 3) % (list.length - 1) : 0], k = o.d / big.s;
  return { im, r: [...r], o: big.o, scale: big.s, put: (c, z) => { c.scale(z * k, z / big.s); c.drawImage(im, r[0], r[1], r[2], r[3], -big.o[0], -big.o[1], r[2], r[3]); }, spot: ([x, y]) => [p.x + x * o.d, p.y + y] };
}
// In front: palms, the flash, the eye, small bolts on the body.
export function front(v, o, show, p) {
  const c = v.c, z = v.cam.z, t = o.tick, s = Math.round(o.n * SNAP), g = Math.round(o.n * IGNITE), at = ([x, y]) => [v.sx(p.x + o.d * x + (o.shake || 0)), v.sy(p.y + y)], fade = 1 - ease((o.u - 0.93) / 0.07);
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = c.lineJoin = 'round';
  if (t < s) { const a = ease(o.u / SNAP); for (const q of show.palms) { const [x, y] = at(q); pool(c, x, y, (20 + 34 * a) * z, [[0, `rgba(255,236,170,${0.75 * a})`], [0.3, `rgba(255,160,44,${0.4 * a})`], [1, 'rgba(0,0,0,0)']]); }
    if (!v.calm) { for (let i = 0; i < 26; i++) { const q = dice(i * 5 + 2), x = (q() - 0.5) * 190, h = (q() * 290 + t * (5 + 6 * q())) % 300, [X, Y] = at([x * (1 - h / 420), h]); c.globalAlpha = a * (0.3 + 0.6 * q()); c.fillStyle = i % 3 ? '#ffb43c' : '#fff0c0'; c.fillRect(X, Y, 2 * z, (3 + 9 * q()) * z); } } }
  if (t >= s && t < s + 10) { const a = 1 - (t - s) / 10, [x, y] = at([10, 150]); pool(c, x, y, 330 * z, [[0, `rgba(255,236,190,${0.42 * a * a})`], [0.35, `rgba(255,160,50,${0.22 * a})`], [1, 'rgba(0,0,0,0)']]); c.globalAlpha = a; c.strokeStyle = '#ffe2a0'; c.lineWidth = 7 * a * z; c.beginPath(); c.ellipse(v.sx(p.x), v.sy(p.y), (60 + 300 * (1 - a)) * z, (9 + 34 * (1 - a)) * z, 0, 0, TAU); c.stroke(); }
  if (t >= g) {
    const on = Math.min(1, (t - g) / 4) * fade, flare = 1 + 1.6 * Math.max(0, 1 - (t - g) / 8);
    show.eyes.forEach((q, i) => {
      const [x, y] = at(q), tilt = (show.tilt ?? 0.16) * o.d, w = (show.wide?.[i] ?? 5) * z;
      pool(c, x, y, 25 * z * (0.7 + 0.3 * flare), [[0, `rgba(255,176,64,${0.8 * on})`], [0.35, `rgba(255,104,16,${0.34 * on})`], [1, 'rgba(0,0,0,0)']]);
      // the burning trail the eye leaves, back over the temple and up behind the head
      if (!i) for (const [k, size] of [[0, 1], [1.7, 0.62]]) { const N = 22, L = [], R = []; for (let j = 0; j <= N; j++) { const f = j / N, X = x - o.d * f * (104 + 14 * k) * z, Y = y - (f * f * 40 + Math.sin(f * 6.5 - t * 0.42 + k) * 9 * f - 5 * f * (1 - f) * k) * z, W = (3.6 * (1 - f) ** 0.8 * Math.min(1, f * 5 + 0.2)) * size * z * on * (0.85 + 0.15 * Math.sin(t * 1.3 + j)); L.push([X, Y - W]); R.push([X, Y + W * 0.7]); } const h = c.createLinearGradient(x, y, x - o.d * 112 * z, y); h.addColorStop(0, 'rgba(255,244,206,.98)'); h.addColorStop(0.25, 'rgba(255,190,66,.9)'); h.addColorStop(0.65, 'rgba(255,112,18,.55)'); h.addColorStop(1, 'rgba(255,70,0,0)'); c.globalAlpha = 1; c.fillStyle = h; c.beginPath(); L.concat(R.reverse()).forEach((m, j) => j ? c.lineTo(m[0], m[1]) : c.moveTo(m[0], m[1])); c.closePath(); c.fill(); }
      pool(c, x, y, 46 * z * flare, [[0, `rgba(255,236,180,${0.8 * on})`], [0.3, `rgba(255,160,50,${0.3 * on})`], [1, 'rgba(0,0,0,0)']], 1, 0.045, tilt); pool(c, x, y, 17 * z * flare, [[0, `rgba(255,236,180,${0.7 * on})`], [1, 'rgba(0,0,0,0)']], 0.07, 1, tilt);
      c.save(); c.translate(x, y); c.rotate(tilt); c.scale(o.d, 1); c.globalCompositeOperation = 'source-over'; for (const [k, col] of [[1.35, '#ffb436'], [1, '#fffdf2']]) { const a = w * k * Math.min(1.25, flare), b = a * 0.42; c.globalAlpha = on; c.fillStyle = col; c.beginPath(); c.moveTo(-a, -b * 0.5); c.quadraticCurveTo(0, -b * 1.1, a, b * 0.25); c.quadraticCurveTo(a * 0.1, b * 1.5, -a, -b * 0.5); c.closePath(); c.fill(); } c.restore();
    });
  }
  c.restore();
}
// Name of the move, beside him, on the side he is looking at.
export function title(o, c, who, name, count) {
  const q = (o.tick - o.n * SNAP) / 5, a = ease(q) * (1 - ease((o.u - 0.93) / 0.07)); if (a <= 0) return;
  const warm = !o.f.i, hot = warm ? '#ff9a2e' : '#4fc3ff', pale = warm ? '#ffe9b4' : '#dff5ff', pop = 1 + 0.6 * Math.max(0, 1 - q) ** 2;
  c.save(); c.globalAlpha = a; c.translate(640 + o.d * 300, 172); c.scale(pop * 0.9, pop * 0.9); c.textAlign = 'center'; c.lineJoin = 'round';
  const g = c.createLinearGradient(-300, 0, 300, 0); g.addColorStop(0, 'rgba(12,7,4,0)'); g.addColorStop(0.2, 'rgba(24,12,5,.86)'); g.addColorStop(0.8, 'rgba(24,12,5,.86)'); g.addColorStop(1, 'rgba(12,7,4,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-268, -78); c.lineTo(300, -78); c.lineTo(268, 72); c.lineTo(-300, 72); c.closePath(); c.fill();
  c.strokeStyle = hot; c.lineWidth = 2; for (const y of [-78, 72]) { c.beginPath(); const x = y < 0 ? 16 : -16; c.moveTo(-210 + x, y); c.lineTo(-90 + x, y); c.lineTo(-78 + x, y + (y < 0 ? 9 : -9)); c.lineTo(78 + x, y + (y < 0 ? 9 : -9)); c.lineTo(90 + x, y); c.lineTo(210 + x, y); c.stroke(); }
  const word = (s, y, size, fill, edge) => { c.font = 'italic 900 ' + size + 'px ' + FONT; c.lineWidth = edge; c.strokeStyle = '#0a0610'; c.strokeText(s, 0, y); c.fillStyle = fill; c.fillText(s, 0, y); }, gold = c.createLinearGradient(0, -44, 0, 26); gold.addColorStop(0, '#fffdf0'); gold.addColorStop(0.5, pale); gold.addColorStop(1, hot);
  word(who + '　究極必殺', -42, 21, pale, 5); word(name, 28, 74, gold, 13); word(count + ' 連擊', 57, 21, '#fff', 5); c.restore();
}
