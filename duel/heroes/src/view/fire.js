// Fire that only ever burns on the feet, for the small super. Six pictures of one flame (assets/fx-3), its head pinned to the foot.
import { clamp } from '../core/const.js';
const TAU = Math.PI * 2, FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
const flame = (v, x, y, size, rot, flip, a, n) => { const im = v.img['fx-3'], k = size * v.cam.z / 256, i = ((n % 6) + 6) % 6; if (a <= 0.01 || !im) return; const c = v.c; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); c.translate(v.sx(x), v.sy(y)); c.scale(k * flip, k); c.rotate(rot); c.drawImage(im, i % 3 * 256, (i / 3 | 0) * 256, 256, 256, -220, -128, 256, 256); c.restore(); };
// Which way the flame streams in each kick, as an angle from straight back; up is negative.
const WAY = { front: 0.5, high: 0.85, flat: 0.15, heel: 1, flyKick: 0.2, airKick: 0.4, flip: 1.2, turn: 0.7, ready: 1.4, knee: 1.4 };
export function footFire(v, sim, f, p, pose) {
  const a = f.act; const last = !a && f.after?.k === 'A'; if (a?.k !== 'A' && !last) { v.soot && (v.soot[f.i] = null); return; }
  const m = sim.def(f).model, at = m.feet[pose.k]; if (!at || a?.step === 'rest') return;
  const s = f.face * (pose.flip && !m.look(pose.k).flip ? -1 : 1), x = p.x + (at[0] + (pose.lunge || 0)) * s, y = p.y + at[1] + (pose.lift || 0), n = Math.floor(v.t * 26), still = !last && a.step === 'rush' && a.t <= 0, hot = still ? 0.55 + 0.45 * clamp(1 - sim.freeze / 28, 0, 1) : 1;
  // the foot before this one goes on burning for a moment, which ties one kick to the next
  const old = (v.soot ||= [null, null])[f.i]; if (!old || old.k !== pose.k || Math.hypot(old.x - x, old.y - y) > 60) v.soot[f.i] = { k: pose.k, x, y, t: v.t, s, way: WAY[pose.k] ?? 0.3, was: old && v.t - old.t < 0.3 ? old : null }; else { old.x = x; old.y = y; }
  const was = v.soot[f.i].was, late = was ? (v.t - v.soot[f.i].t) / 0.16 : 1; if (was && late < 1) { flame(v, was.x, was.y, 150 * (1 - 0.4 * late), was.way, was.s, 0.75 * (1 - late), n + 2); for (let j = 1; j < 4; j++) flame(v, was.x + (x - was.x) * j / 4, was.y + (y - was.y) * j / 4, 110, Math.atan2(-(y - was.y), (x - was.x) * s), s, 0.5 * (1 - late), n + j); }
  const way = WAY[pose.k] ?? 0.3, big = still ? 118 : 176; flame(v, x, y, big, way, s, 0.95 * hot, n); flame(v, x, y, big * 0.72, way + 0.5, s, 0.6 * hot, n + 3);
}
// The full turn: a ring of fire drawn by the foot, half of it behind him and half in front.
export function spinFire(v, sim, f, p, back) {
  const a = f.act; if (a?.k !== 'A' || a.step !== 'rush' || a.t < 8) return; const n = a.t - 7, turn = Math.min(1, n / 9) * TAU, tail = Math.min(turn, 4.2), N = Math.max(2, Math.round(tail * 4));
  for (const side of back ? [0] : [1]) for (let j = 0; j < N; j++) { const q = turn - j / N * tail, y = Math.sin(q), far = y < 0; if (far !== (side === 0)) continue; flame(v, p.x + f.face * Math.cos(q) * 128, p.y + 150 - y * 26, 112 - 3 * j, 0.1, f.face * (y > 0 ? 1 : -1), 0.42 * (1 - j / N), Math.floor(v.t * 26) + j); }
}
// The name, small, at the top on the side he is facing.
export function caption(c, m, t, who) {
  const a = clamp(t / 0.07, 0, 1) * clamp((1.15 - t) / 0.2, 0, 1), warm = !m.i, hot = warm ? '#ff7a2a' : '#4fb4ff', pop = 1 + 0.5 * Math.max(0, 1 - t / 0.09) ** 2;
  c.save(); c.globalAlpha = a; c.translate(640 + m.d * 310, 158); c.scale(pop, pop); c.textAlign = 'center'; c.lineJoin = 'round';
  const g = c.createLinearGradient(-230, 0, 230, 0); g.addColorStop(0, 'rgba(16,6,3,0)'); g.addColorStop(0.25, 'rgba(24,8,4,.8)'); g.addColorStop(0.75, 'rgba(24,8,4,.8)'); g.addColorStop(1, 'rgba(16,6,3,0)'); c.fillStyle = g; c.fillRect(-230, -48, 460, 84); c.fillStyle = hot; c.fillRect(-150, 36, 300, 2);
  const word = (s, y, size, fill, edge) => { c.font = 'italic 900 ' + size + 'px ' + FONT; c.lineWidth = edge; c.strokeStyle = '#0a0610'; c.strokeText(s, 0, y); c.fillStyle = fill; c.fillText(s, 0, y); }, gold = c.createLinearGradient(0, -30, 0, 24); gold.addColorStop(0, '#fffaf0'); gold.addColorStop(0.55, warm ? '#ffd9a0' : '#d8efff'); gold.addColorStop(1, hot);
  word(who + '　必殺', -26, 16, warm ? '#ffd9a0' : '#d8efff', 4); word(m.name, 22, 46, gold, 10); c.restore();
}
