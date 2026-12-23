// The opening of the full-bar super, played by the fighter himself on the stage: hands up, then fists and knee, then his eyes catch fire.
// The rules only stand still for `open` ticks; everything here is picture. It reads the frozen tick count, so pausing and stepping work.
import { clamp } from '../core/const.js';
const TAU = Math.PI * 2, FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
export const SNAP = 0.27, IGNITE = 0.5;                       // shares of the opening: fists up, eyes alight
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, out = x => 1 - (1 - clamp(x, 0, 1)) ** 3, lerp = (a, b, u) => a + (b - a) * u;
const dice = seed => { let s = (Math.imul(seed + 7, 48271) ^ 0x5bd1e995) & 0x7fffffff || 1; return () => (s = Math.imul(s, 48271) % 2147483647 & 0x7fffffff || 1) / 2147483647; };

// Who is on, and how far along (0 to 1).
export function opening(sim) {
  for (const f of sim.f) { const a = f.act; if (a?.k === 'B' && a.step === 'rush' && a.t <= 0 && sim.freeze > 0) { const n = sim.def(f).data.B.open; return { f, n, u: clamp(1 - sim.freeze / n, 0, 1), d: f.face }; } }
  return null;
}
// Camera of the opening, and how strongly it counts.
export function lens(o, show, W, GY) {
  const t = o.u * o.n / 60, w = ease(t / 0.13) * (1 - ease((o.u - 0.945) / 0.055)), h = out((o.u - IGNITE + 0.02) / 0.09), snap = Math.max(0, 1 - Math.abs(o.u - SNAP - 0.02) / 0.06) * 0.14;
  const z1 = 1.86 + 0.2 * o.u + snap, z2 = (show.near || 4.2) + 0.25 * (o.u - IGNITE), z = lerp(z1, z2, h), head = show.head;
  const fx = o.f.x + o.d * lerp(26, head[0], h), fy = o.f.y + lerp(168, head[1], h), X = W / 2 - o.d * lerp(200, 205, h), Y = lerp(395, 292, h);
  return { w, h, x: fx - (X - W / 2) / z, y: Y - GY + fy * z, z };
}
// Molten light running out of an eye. It is not a zigzag: it flows, bends sharply once or twice, thickens towards the viewer and throws off drops.
// The whole shape is replaced a few times a second, the way hand-drawn effects are.
function vein(c, x, y, dir, seed, reach, size) {
  const r = dice(seed), pts = [[x, y]]; let px = x, py = y, up = r() < 0.55 ? -1 : 1;
  px += dir * (12 + 14 * r()) * size; py += (r() - 0.6) * 22 * size; pts.push([px, py]);
  if (r() < 0.45) { px -= dir * (2 + 14 * r()) * size; py += (34 + 40 * r()) * size; pts.push([px, py]); up = -1; }        // the one hard corner
  for (let i = 0; i < 6; i++) { px += dir * (46 + 44 * r()) * (1 + i * 0.26) * size; py += up * (18 + 74 * r()) * size; if (r() < 0.6) up = -up; pts.push([px, py]); }
  const p = i => pts[clamp(i, 0, pts.length - 1)], line = [], N = 14;
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < N; k++) { const u = k / N, [a, b, d, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)], q = j => 0.5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u * u * u); line.push([q(0), q(1)]); }
  let jx = 0, jy = 0; line.forEach((q, i) => { const s = i / line.length; jx = jx * 0.7 + (r() - 0.5) * 5 * s * size; jy = jy * 0.7 + (r() - 0.5) * 9 * s * size; if (i > 5) { q[0] += jx; q[1] += jy; } });
  const end = Math.max(4, Math.floor(line.length * reach)), wide = []; let wob = 0.6;
  for (let i = 0; i < end; i++) { wob = clamp(wob + (r() - 0.5) * 0.62, 0.22, 1.35); const s = i / line.length, tip = Math.min(1, (end - i) / 9); wide.push((1 + 15 * s ** 1.35) * wob * tip * size); }
  const stroke = (w, col, a, from = 0, to = end) => { c.globalAlpha = a; c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (let i = from; i < to; i++) i > from ? c.lineTo(line[i][0], line[i][1]) : c.moveTo(line[i][0], line[i][1]); c.stroke(); };
  c.lineCap = c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter'; for (const [w, a] of [[58, 0.03], [44, 0.04], [32, 0.05], [22, 0.07], [13, 0.12]]) stroke(w * size, '#ff7412', a);
  // the body: a ribbon with torn edges, a brighter one inside it, and drops around
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; const dab = (X, Y, R) => { c.moveTo(X + R, Y); c.arc(X, Y, R, 0, TAU); };
  const ribbon = (k, rough, shift) => {
    const L = [], R = []; for (let i = 0; i < end; i++) { const [ax, ay] = line[Math.max(0, i - 1)], [bx, by] = line[Math.min(end - 1, i + 1)], d = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / d, ny = (bx - ax) / d, w = Math.max(0.6, wide[i] * k), [X, Y] = line[i], m = shift * wide[i]; L.push([X + nx * (w * (1 + (r() - 0.45) * rough) + m), Y + ny * (w * (1 + (r() - 0.45) * rough) + m)]); R.push([X - nx * (w * (1 + (r() - 0.45) * rough) - m), Y - ny * (w * (1 + (r() - 0.45) * rough) - m)]); }
    c.beginPath(); L.concat(R.reverse()).forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill();
  };
  c.fillStyle = '#e8841a'; ribbon(1, 1.1, 0); c.beginPath();
  for (let i = 0; i < end; i++) { const [X, Y] = line[i], w = wide[i]; if (w > 1.6 && r() < 0.8) dab(X + (r() - 0.5) * 3.6 * w, Y + (r() - 0.5) * 3.6 * w, w * (0.07 + 0.17 * r())); }
  for (let i = 0; i < 40; i++) { const [X, Y] = line[Math.floor(r() * end)], f = (10 + 66 * r()) * size; dab(X + (r() - 0.5) * f, Y + (r() - 0.5) * f, (0.6 + 2.4 * r() * r()) * size); } c.fill();
  c.fillStyle = '#ffb945'; ribbon(0.62, 1.3, 0.1); c.fillStyle = '#ffd98c'; ribbon(0.2, 1.6, 0.16);
  c.globalCompositeOperation = 'lighter'; stroke(2.4 * size, '#ffdf9a', 0.7, 0, Math.min(end, 46)); stroke(1.6 * size, '#ffd488', 0.35, Math.min(end, 46)); stroke(4.4 * size, '#fff6d8', 0.9, 0, Math.min(end, 15));
}
const pool = (c, x, y, r, stops, sx = 1, sy = 1, rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); for (const [o, col] of stops) g.addColorStop(o, col); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };

// Behind the fighter: the street sinks away, a warm light, embers.
export function backdrop(v, o, w) {
  const c = v.c, W = 1280, H = 720; c.fillStyle = `rgba(6,5,12,${0.88 * w})`; c.fillRect(-60, -60, W + 120, H + 120);
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = w; const X = v.sx(o.f.x), hot = o.u > SNAP ? 1 : 0.45 * o.u / SNAP;
  pool(c, X + o.d * 60, 330, 560, [[0, `rgba(196,92,34,${0.34 * hot})`], [0.5, `rgba(110,44,24,${0.2 * hot})`], [1, 'rgba(0,0,0,0)']], 1.25, 0.9);
  const t = o.u * o.n / 60; for (let i = 0; i < 70; i++) { const r = dice(i * 13), a = r(), b = r(), s = r(), x = ((a * (W + 200) + o.d * t * (120 + 260 * s) + 60 * Math.sin(t * 3 + i)) % (W + 200)) - 100, y = H + 40 - ((b * (H + 80) + t * (160 + 340 * s)) % (H + 80)); c.globalAlpha = w * (0.25 + 0.6 * r()) * Math.min(1, o.u * 5); c.fillStyle = i % 3 ? '#ff6b2c' : '#ffd08a'; c.beginPath(); c.ellipse(x, y, 1.8 + 5.4 * s * s, 1.2 + 2 * s, r() * 3, 0, TAU); c.fill(); } c.restore();
}
// The fighter himself, from the large pictures when he has them.
export function actor(v, o, show, p) {
  const c = v.c, pose = o.u < SNAP ? 'raise' : 'stance', big = show[pose], im = big.r && v.img[show.art], hit = Math.max(0, 1 - (o.u - SNAP) / 0.05), rise = o.u < SNAP ? 1 - 0.05 * (1 - ease(o.u / 0.12)) : 1 + 0.05 * hit;
  if (!im) { const q = v.sim.def(o.f).model.look(big); v.sprite({ ...q, sy: rise }, p.x, p.y, o.d, o.f.i); return; }
  const z = v.cam.z / big.s, [x, y, w, h] = big.r; c.save(); c.translate(v.sx(p.x), v.sy(p.y)); c.scale(z * o.d, z * rise); c.drawImage(im, x, y, w, h, -big.o[0], -big.o[1], w, h); c.restore();
}
// In front: the flash of the pose, the eyes, the light that runs out of them.
export function front(v, o, show, p, h) {
  const c = v.c, z = v.cam.z, k = z / 4.2, n = Math.round(o.u * o.n);
  if (o.u >= SNAP && o.u < SNAP + 0.07) { const a = 1 - (o.u - SNAP) / 0.07; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,214,150,${0.5 * a * a})`; c.fillRect(-60, -60, 1400, 840); c.lineWidth = 10 * a; c.strokeStyle = '#ffe2a8'; c.globalAlpha = a; c.beginPath(); c.arc(v.sx(p.x + o.d * 20), v.sy(p.y + 160), 60 + 620 * (1 - a), 0, TAU); c.stroke(); c.restore(); }
  if (o.u < IGNITE) return;
  const lit = (o.u - IGNITE) / (1 - IGNITE), on = Math.min(1, lit / 0.07), beat = v.calm ? 1 : Math.floor((n - o.n * IGNITE) / 4), fade = 1 - ease((o.u - 0.9) / 0.05), eyes = show.eyes.map(([x, y]) => [v.sx(p.x + o.d * x), v.sy(p.y + y)]), slope = Math.atan2(eyes[1][1] - eyes[0][1], eyes[1][0] - eyes[0][0]) + (o.d < 0 ? Math.PI : 0);
  c.save(); c.globalCompositeOperation = 'lighter';
  const mid = [(eyes[0][0] + eyes[1][0]) / 2, (eyes[0][1] + eyes[1][1]) / 2]; pool(c, ...mid, 300 * k, [[0, `rgba(255,120,24,${0.6 * on * fade})`], [0.4, `rgba(255,90,16,${0.24 * on * fade})`], [1, 'rgba(0,0,0,0)']]);
  // two streams, one to each side; now and then a third, and a blurred one right in front of the camera
  if (beat > 0) { const reach = Math.min(1, 0.3 + beat * 0.24) * (0.6 + 0.4 * fade), S = 1.12; c.globalAlpha = fade; vein(c, ...eyes[0], -o.d, beat * 31 + 5, reach, S); vein(c, ...eyes[1], o.d, beat * 47 + 9, reach, S); if (beat % 3 === 2) vein(c, ...eyes[1], o.d, beat * 61 + 3, reach * 0.55, S * 0.7);
    if (beat % 3 === 0 && beat > 2) { c.globalAlpha = 0.8 * fade; for (const s of [-1, 1]) pool(c, 640 + s * 590, 520 - 60 * (beat % 2), 220, [[0, 'rgba(255,150,40,.75)'], [0.5, 'rgba(255,96,16,.32)'], [1, 'rgba(0,0,0,0)']], 0.24, 1.5, s * 0.55); } }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  eyes.forEach(([x, y], i) => {                  // almond shapes burning through the cloth
    const a = (i ? show.wide?.[1] ?? 7 : show.wide?.[0] ?? 9) * z * on * (1 + 0.08 * Math.sin(n * 1.9)), b = a * 0.36, leaf = (A, B) => { c.beginPath(); c.moveTo(-A, 0); c.quadraticCurveTo(-A * 0.1, -B * 1.5, A, -B * 0.2); c.quadraticCurveTo(A * 0.1, B * 1.35, -A, 0); c.closePath(); };
    c.save(); c.translate(x, y); c.rotate(slope); c.scale(o.d, 1); c.globalCompositeOperation = 'lighter'; pool(c, 0, 0, a * 2.6, [[0, `rgba(255,196,84,${0.95 * fade})`], [0.3, `rgba(255,140,30,${0.5 * fade})`], [1, 'rgba(0,0,0,0)']], 1, 0.62);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = fade; c.fillStyle = '#ffb63c'; leaf(a * 1.16, b * 1.3); c.fill(); c.fillStyle = '#fffbea'; leaf(a, b); c.fill(); c.restore();
  });
  c.restore();
}
// Name of the move, on the side he is looking at.
export function title(o, c, name, count) {
  const a = ease((o.u - SNAP - 0.015) / 0.045) * (1 - ease((o.u - 0.95) / 0.05)); if (a <= 0) return;
  const warm = !o.f.i, hot = warm ? '#ff8b3a' : '#4fc3ff', pale = warm ? '#ffe7b0' : '#dff5ff', pop = 1 + 0.55 * Math.max(0, 1 - (o.u - SNAP - 0.015) / 0.055);
  c.save(); c.globalAlpha = a; c.translate(640 + o.d * 285, 520); c.rotate(-0.035); c.scale(pop, pop); c.textAlign = 'center'; c.lineJoin = 'round';
  const g = c.createLinearGradient(-340, 0, 340, 0); g.addColorStop(0, 'rgba(8,4,10,0)'); g.addColorStop(0.5, 'rgba(8,4,10,.78)'); g.addColorStop(1, 'rgba(8,4,10,0)'); c.fillStyle = g; c.fillRect(-340, -104, 680, 186);
  const word = (s, y, size, fill, edge) => { c.font = 'italic 900 ' + size + 'px ' + FONT; c.lineWidth = edge; c.strokeStyle = '#0a0610'; c.strokeText(s, 0, y); c.fillStyle = fill; c.fillText(s, 0, y); }, gold = c.createLinearGradient(0, -60, 0, 24); gold.addColorStop(0, '#fffdf0'); gold.addColorStop(0.55, pale); gold.addColorStop(1, hot);
  word('究極必殺', -66, 28, pale, 7); word(name, 14, 88, gold, 15); word(count + ' 連擊', 60, 28, '#fff', 7); c.restore();
}
