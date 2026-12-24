// Fire that only ever burns on the feet, for the small super. Six pictures of one flame (assets/fx-3), its head pinned to the foot.
import { clamp } from '../core/const.js';
const TAU = Math.PI * 2, FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
export const flame = (v, x, y, size, rot, flip, a, n) => { const im = v.img['fx-3'], k = size * v.cam.z / 256, i = ((n % 6) + 6) % 6; if (a <= 0.01 || !im) return; const c = v.c; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); c.translate(v.sx(x), v.sy(y)); c.scale(k * flip, k); c.rotate(rot); c.drawImage(im, i % 3 * 256, (i / 3 | 0) * 256, 256, 256, -220, -128, 256, 256); c.restore(); };
// Which way the flame streams in each kick, as an angle from straight back; up is negative.
const WAY = { front: 0.5, high: 0.85, flat: 0.15, heel: 1, flyKick: 0.2, airKick: 0.4, turn: 0.7, ready: 1.4, knee: 1.4, flyKnee: 1.2 };
// Where a point of a picture ends up once the picture is leaned.
export const spot = (p, f, pose, [x, y]) => { const t = pose.tilt || 0, q = t ? pose.pivot || 125 : 0, X = x * Math.cos(t) + (y - q) * Math.sin(t), Y = q - x * Math.sin(t) + (y - q) * Math.cos(t), s = f.face * (pose.flip ? -1 : 1); return [p.x + (X + (pose.lunge || 0)) * s, p.y + Y + (pose.lift || 0), s]; };
export function footFire(v, sim, f, p, pose) {
  const a = f.act; const last = !a && f.after?.k === 'A'; if (a?.k !== 'A' && !last) { v.soot && (v.soot[f.i] = null); return; }
  const m = sim.def(f).model, at = m.feet[pose.k]; if (!at || a?.step === 'rest') return;
  const [x, y, s] = spot(p, f, pose, at), n = Math.floor(v.t * 26), still = !last && a.step === 'rush' && a.t <= 0, hot = still ? 0.55 + 0.45 * clamp(1 - sim.freeze / 28, 0, 1) : 1;
  // Both feet burn: the one that is kicking high and bright, the one drawn back low. When the legs change over, so do the two fires.
  const two = m.feet2?.[pose.k]; if (two && !still) { const [x2, y2] = spot(p, f, pose, two); flame(v, x2, y2, 86, 1.3, s, 0.6, n + 2); }
  const way = (WAY[pose.k] ?? 0.3) + (pose.tilt || 0) * 0.6, big = still ? 118 : 176; flame(v, x, y, big, way, s, 0.95 * hot, n); flame(v, x, y, big * 0.66, way + 0.5, s, 0.5 * hot, n + 3);
}
// The turn at the start: a ring of fire drawn by the foot, half of it behind him and half in front.
export function spinFire(v, sim, f, p, back) {
  const a = f.act; if (a?.k !== 'A') return; if (a.spin) return whirl(v, f, a, p, back); if (a.step !== 'rush' || a.t < 8) return; const n = a.t - 7, turn = Math.min(1, n / 9) * TAU, tail = Math.min(turn, 4.2), N = Math.max(2, Math.round(tail * 4));
  for (const side of back ? [0] : [1]) for (let j = 0; j < N; j++) { const q = turn - j / N * tail, y = Math.sin(q), far = y < 0; if (far !== (side === 0)) continue; flame(v, p.x + f.face * Math.cos(q) * 128, p.y + 150 - y * 26, 112 - 3 * j, 0.1, f.face * (y > 0 ? 1 : -1), 0.42 * (1 - j / N), Math.floor(v.t * 26) + j); }
}
// One sweep of fire, seen from above: bright where the foot is, thinning out behind it almost all the way round. Painted once from the same flame.
let sweep;
export function makeSweep(im) {
  sweep = document.createElement('canvas'); sweep.width = sweep.height = 512; const g = sweep.getContext('2d'); g.globalCompositeOperation = 'lighter';
  for (let j = 0; j < 132; j++) { const u = j / 132, q = -u * TAU * 0.9, i = j * 5 % 6, r = 196 - 26 * u + 9 * Math.sin(j * 1.7), k = 0.62 - 0.16 * u; g.save(); g.globalAlpha = 0.2 * (1 - u) ** 0.8; g.translate(256 + Math.cos(q) * r, 256 + Math.sin(q) * r); g.rotate(q + Math.PI / 2 - 0.16); g.scale(k, k * 0.8); g.drawImage(im, i % 3 * 256, (i / 3 | 0) * 256, 196, 256, -196, -128, 196, 256); g.restore(); }
}
// That sweep lying flat in the street view: the far half or the near half of it.
export function ringFire(v, X, y, r, turn, dir, back, a) {
  const c = v.c, k = r / 196; c.save(); c.beginPath(); if (back) c.rect(X - 2 * r, y - r, 4 * r, r); else c.rect(X - 2 * r, y, 4 * r, r); c.clip(); c.globalAlpha = Math.max(0, Math.min(1, a));
  c.translate(X, y); c.scale(dir, 0.26); c.rotate(turn); c.scale(k, k); c.drawImage(sweep, -256, -256); c.restore();
}
// The end: he whirls, and the fire winds up around the two of them from the feet to over the head. The far half burns behind the bodies, the near half thinly in front.
function whirl(v, f, a, p, back) {
  if (a.step !== 'blows' || !sweep) return; const c = v.c, n = a.t - a.spin, grow = Math.min(1, n / 10), N = 7, X = v.sx(p.x + f.face * 48), z = v.cam.z;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let j = 0; j < N; j++) {
    const h = j / (N - 1); if (h > grow) break; const born = clamp((grow - h) * 6 + 0.2, 0, 1), r = (118 + 74 * h) * (0.7 + 0.3 * born) * z, y = v.sy(p.y + 8 + 318 * h);
    ringFire(v, X, y, r, n * 0.63 - h * 5.2, f.face, back, born * (back ? 0.95 : 0.55) * (1 - 0.3 * h));
  }
  c.restore();
}
// The name, small, at the top on the side he is facing.
export function caption(c, m, t, who) {
  const a = clamp(t / 0.07, 0, 1) * clamp((1.15 - t) / 0.2, 0, 1), warm = !m.i, hot = warm ? '#ff7a2a' : '#4fb4ff', pop = 1 + 0.5 * Math.max(0, 1 - t / 0.09) ** 2;
  c.save(); c.globalAlpha = a; c.translate(640 + m.d * 310, 158); c.scale(pop, pop); c.textAlign = 'center'; c.lineJoin = 'round';
  const g = c.createLinearGradient(-230, 0, 230, 0); g.addColorStop(0, 'rgba(16,6,3,0)'); g.addColorStop(0.25, 'rgba(24,8,4,.8)'); g.addColorStop(0.75, 'rgba(24,8,4,.8)'); g.addColorStop(1, 'rgba(16,6,3,0)'); c.fillStyle = g; c.fillRect(-230, -48, 460, 84); c.fillStyle = hot; c.fillRect(-150, 36, 300, 2);
  const word = (s, y, size, fill, edge) => { c.font = 'italic 900 ' + size + 'px ' + FONT; c.lineWidth = edge; c.strokeStyle = '#0a0610'; c.strokeText(s, 0, y); c.fillStyle = fill; c.fillText(s, 0, y); }, gold = c.createLinearGradient(0, -30, 0, 24); gold.addColorStop(0, '#fffaf0'); gold.addColorStop(0.55, warm ? '#ffd9a0' : '#d8efff'); gold.addColorStop(1, hot);
  word(who + '　必殺', -26, 16, warm ? '#ffd9a0' : '#d8efff', 4); word(m.name, 22, 46, gold, 10); c.restore();
}
