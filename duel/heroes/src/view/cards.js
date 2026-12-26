// The opening of 汎's big super: a box of a card falls in, waits, turns over and becomes four; the four go into the crossbow. And what he has to say afterwards.
// Everything is worked out from the frozen tick count, like the other opening. The pictures (assets/cards.webp) were made for this game.
import { clamp } from '../core/const.js';
import { spot } from './fire.js';
import { play, speak } from './sfx.js';
import { Cloak } from './hunter.js';
const TAU = Math.PI * 2, W = 300, H = 432, FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC",sans-serif';
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, out = x => 1 - (1 - clamp(x, 0, 1)) ** 3, seed = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// picture on the sheet, name, what it says it does
const BOX = [0, '別打開的木箱', '打開就停不下來'], FOUR = [[1, '左右開弓', '兩把弩一起射'], [2, '一箭兩響', '每一箭算兩下'], [3, '先拔先贏', '拔得快，射得更快'], [4, '千里眼', '站多遠都打得到']];
// When things happen, in ticks of the opening.
const T = { land: 14, turn: 20, open: 34, shake: 50, burst: 66, out: 72, flips: [88, 94, 100, 106], fly: 132, armed: 136, title: 134 };
const box = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const sheet = (v, i) => [i % 3 * 360 + 2, Math.floor(i / 3) * 360 + 2, 356, 356];
// A card is painted once and then only turned.
function paint(v, i, name, text) {
  const k = 'c' + i, S = v.cards ||= {}; if (S[k]) return S[k]; const im = v.img.cards, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), back = name === undefined;
  box(c, 3, 3, W - 6, H - 6, 20); const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2a2350'); g.addColorStop(0.5, '#120f2a'); g.addColorStop(1, '#251a45'); c.fillStyle = g; c.fill(); c.save(); c.clip();
  if (im) if (back) c.drawImage(im, ...sheet(v, 5), (W - H) / 2 + 8, 8, H - 16, H - 16); else { c.save(); box(c, 20, 20, W - 40, 262, 12); c.clip(); c.drawImage(im, ...sheet(v, i), 15, 14, W - 30, W - 30); const f = c.createLinearGradient(0, 200, 0, 284); f.addColorStop(0, 'rgba(18,15,42,0)'); f.addColorStop(1, 'rgba(18,15,42,.9)'); c.fillStyle = f; c.fillRect(15, 200, W - 30, 90); c.restore(); }
  c.restore(); const edge = c.createLinearGradient(0, 0, W, H); edge.addColorStop(0, '#f4f0ff'); edge.addColorStop(0.3, '#8f86bd'); edge.addColorStop(0.55, '#fff3d2'); edge.addColorStop(0.8, '#a98a52'); edge.addColorStop(1, '#e9e4ff');
  c.strokeStyle = edge; c.lineWidth = 6; box(c, 4, 4, W - 8, H - 8, 19); c.stroke(); c.lineWidth = 1.5; box(c, 13, 13, W - 26, H - 26, 13); c.stroke();
  for (const [x, y, a] of [[13, 13, 0], [W - 13, 13, 1], [W - 13, H - 13, 2], [13, H - 13, 3]]) { c.save(); c.translate(x, y); c.rotate(a * Math.PI / 2 + Math.PI / 4); c.fillStyle = '#ffe9b8'; c.fillRect(-5, -5, 10, 10); c.restore(); }
  if (!back) { c.textAlign = 'center'; c.fillStyle = edge; c.fillRect(46, 291, W - 92, 1.5); c.save(); c.translate(W / 2, 292); c.rotate(Math.PI / 4); c.fillStyle = '#ffe3a3'; c.fillRect(-5, -5, 10, 10); c.restore(); let size = 40; do c.font = `900 ${size}px ${FONT}`; while (c.measureText(name).width > W - 50 && --size > 20); const t = c.createLinearGradient(0, 306, 0, 352); t.addColorStop(0, '#fffdf3'); t.addColorStop(1, '#ffce72'); c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#0c0a1c'; c.strokeText(name, W / 2, 346); c.fillStyle = t; c.fillText(name, W / 2, 346); c.font = `600 21px ${FONT}`; c.fillStyle = '#cfc8ea'; c.fillText(text, W / 2, 386); }
  return S[k] = cv;
}
// Turned by `turn` radians about its upright middle, near side larger. 0 = the face, half a turn = the back.
function card(v, x, y, h, turn, face, { lean = 0, shine = -1, alpha = 1, glow = 0 } = {}) {
  const c = v.c, co = Math.cos(turn), si = Math.sin(turn), im = co >= 0 ? face : paint(v, 5), k = h / H, w = W * k, N = 16; if (alpha <= 0.01) return;
  c.save(); c.globalAlpha = alpha; c.translate(x, y); c.rotate(lean);
  if (glow > 0) { c.save(); c.globalCompositeOperation = 'lighter'; const r = h * 0.95, g = c.createRadialGradient(0, 0, h * 0.2, 0, 0, r); g.addColorStop(0, `rgba(255,206,120,${0.5 * glow})`); g.addColorStop(0.5, `rgba(150,110,255,${0.24 * glow})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); }
  if (Math.abs(co) < 0.03) { c.fillStyle = '#ffe9b8'; c.fillRect(-1.5, -h / 2, 3, h); c.restore(); return; }
  const at = q => { const z = (q - 0.5) * w * si, s = 1 / (1 + z / 760); return [(q - 0.5) * w * co * s, s]; };
  for (let i = 0; i < N; i++) { const [a] = at(i / N), [b, s] = at((i + 1) / N), m = (at(i / N)[1] + s) / 2, u = co >= 0 ? i : N - 1 - i, x0 = Math.min(a, b); c.drawImage(im, W * u / N, 0, W / N, H, x0 - 0.35, -h / 2 * m, Math.abs(b - a) + 0.7, h * m); }
  if (shine >= 0 && shine <= 1 && co > 0.3) { c.globalCompositeOperation = 'lighter'; box(c, -w * co / 2, -h / 2, w * co, h, 20 * k); c.clip(); const X = (shine * 2.2 - 0.6) * w - w / 2, g = c.createLinearGradient(X - w * 0.34, -h * 0.2, X + w * 0.34, h * 0.2); g.addColorStop(0, 'rgba(120,90,255,0)'); g.addColorStop(0.4, 'rgba(170,150,255,.3)'); g.addColorStop(0.5, 'rgba(255,250,230,.6)'); g.addColorStop(0.6, 'rgba(255,190,110,.28)'); g.addColorStop(1, 'rgba(255,160,90,0)'); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h); }
  c.restore();
}
// Light fanning out behind the card.
function rays(c, x, y, r, t, a) { if (a <= 0.01) return; c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); for (let i = 0; i < 14; i++) { const w = i / 14 * TAU + t * 0.006 * (i % 2 ? 1 : -1), l = r * (0.7 + 0.5 * seed(i)), s = 0.05 + 0.05 * seed(i + 9), g = c.createRadialGradient(0, 0, 10, 0, 0, l); g.addColorStop(0, `rgba(255,214,130,${0.42 * a})`); g.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, l, w - s, w + s); c.fill(); } c.restore(); }

export function cardsBehind(v, o) { const c = v.c, a = ease(o.tick / 12) * (1 - 0.35 * ease((o.tick - T.fly) / 24)), g = c.createRadialGradient(640, 330, 120, 640, 330, 820); g.addColorStop(0, `rgba(24,16,52,${0.6 * a})`); g.addColorStop(1, `rgba(4,3,14,${0.88 * a})`); c.fillStyle = g; c.fillRect(-60, -60, 1400, 840); }
export function cardsActor(v, sim, o, p, dt) {
  const f = o.f, m = sim.def(f).model, t = o.tick, n = t - T.armed, late = n >= 0, wait = t >= T.open, pose = late ? m.look('spray', { lunge: 12 * Math.exp(-n / 5), sy: 1 + 0.05 * Math.exp(-n / 3) * Math.cos(n * 1.7) }) : wait ? m.look('offer', { sy: 1 + 0.015 * Math.sin(t * 0.12) }) : m.look('reach', { sy: 0.94 + 0.06 * ease(t / 8) });
  const k = m.frames[pose.n].neck, a = spot(p, f, pose, [k[0], k[1]]), b = spot(p, f, pose, [k[2], k[3]]), cl = (v.cloak ||= [])[f.i] ||= new Cloak(); if (cl.p && !v.calm && dt) for (const q of cl.p) q.forEach((w, i) => { if (i) { w.vx -= f.face * (late ? 60 : 16) * i * (0.7 + 0.4 * Math.sin(v.t * 9 + i)); w.vy += (late ? 30 : 7) * i; } });
  cl.step(dt, [a[0], a[1]], [b[0], b[1]], p.x, f.face, v.calm); cl.draw(v, !!(f.i && sim.def(sim.f[0]).model === m), 1); v.sprite(pose, p.x + (late && !v.calm ? 10 * Math.exp(-n / 4) * Math.cos(n * 2.5) : 0), p.y, f.face, f.i);
}
export function cardsFront(v, o, p) {
  const c = v.c, t = o.tick, was = v.cardT ?? -1, hit = k => was < k && t >= k, bx = v.sx(p.x + o.d * 110), by = v.sy(p.y + 118); if (t !== was) {
    if (hit(T.land)) { play('cardLand'); v.kick(7); } if (hit(T.turn)) play('cardTurn'); if (hit(T.shake)) play('cardHum'); if (hit(T.out)) { play('cardOpen'); v.kick(13); } T.flips.forEach((k, i) => { if (hit(k)) play('cardTurn', 2 + i * 2); }); if (hit(T.fly)) play('cardGo'); if (hit(T.armed + 8)) { play('loaded'); play('stance'); v.kick(9); }
    if (t < 4) v.talk = null;
  } v.cardT = t;
  c.save();
  if (t < T.out) {
    // One card. It drops in spinning, shows its face, waits; the lid does not hold.
    const u = out(t / T.land), y = -230 + 520 * u + (t >= T.land ? 16 * Math.exp(-(t - T.land) / 4) * Math.cos((t - T.land) * 0.9) : 0), shut = ease((t - T.shake) / 16), turn = t < T.turn ? Math.PI * (1 + 0.46 * (1 - u)) : t < T.burst ? Math.PI * (1 - ease((t - T.turn) / 14)) : Math.PI * 1.5 * ease((t - T.burst) / 7) * 0.34, j = v.calm ? 0 : shut * 5;
    rays(c, 640, y, 400, t, Math.max(ease((t - T.open) / 10) * 0.5, shut)); card(v, 640 + Math.sin(t * 2.3) * j, y + Math.cos(t * 2.9) * j * 0.6, 344 * (1 + 0.05 * shut), turn, paint(v, ...BOX), { glow: 0.35 + 0.65 * shut, lean: Math.sin(t * 1.9) * 0.012 * shut, shine: (t - T.open) / 18 });
  } else {
    const n = t - T.out, spread = out(n / 14), flash = Math.max(0, 1 - n / 10); rays(c, 640, 264, 600, t, 0.55 * Math.max(flash, 0.35) * (1 - ease((t - T.fly) / 10)));
    FOUR.forEach((q, i) => {
      const x0 = 640 + (i - 1.5) * 222 * spread, y0 = 290 - 26 * spread + (Math.abs(i - 1.5) > 1 ? 8 : 0) * spread, turn = Math.PI * (1 - ease((t - T.flips[i]) / 9)), pop = Math.max(0, 1 - Math.abs(t - T.flips[i] - 8) / 7), g = ease((t - T.fly - i * 2) / 11), X = x0 + (bx - x0) * g, Y = y0 + (by - y0) * g - 90 * Math.sin(Math.PI * g), s = 1 - 0.93 * g;
      card(v, X, Y, 284 * s * (1 + 0.09 * pop), turn, paint(v, ...q), { lean: (i - 1.5) * 0.035 * spread * (1 - g) + g * 2.2 * o.d, glow: 0.3 + 0.7 * pop, shine: (t - T.flips[i] - 9) / 16, alpha: g > 0.98 ? 0 : 1 });
    });
    if (flash) { c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(640, 280, 0, 640, 280, 560); g.addColorStop(0, `rgba(255,244,214,${0.85 * flash})`); g.addColorStop(0.4, `rgba(255,190,100,${0.35 * flash})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-60, -60, 1400, 840); }
    const e = Math.max(0, 1 - Math.abs(t - T.armed - 8) / 8); if (e) { c.globalCompositeOperation = 'lighter'; const r = 190 * v.cam.z * (1.3 - 0.3 * e), g = c.createRadialGradient(bx, by, 0, bx, by, r); g.addColorStop(0, `rgba(255,246,224,${0.9 * e})`); g.addColorStop(0.35, `rgba(170,140,255,${0.45 * e})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(bx - r, by - r, 2 * r, 2 * r); }
  }
  c.restore();
}
// The name of the move comes once the cards are out of the way: the same plate as the other one, later.
export const late = (o, snap) => ({ ...o, tick: o.tick - T.title + o.n * snap });

// ---- what he says ----
export function talk(v, i, s) { v.talk = { i, s, t: v.t }; speak(s); }
export function bubble(v, sim, pos) {
  const q = v.talk; if (!q) return; const age = v.t - q.t, life = 2.3; if (age > life) { v.talk = null; return; } const c = v.c, f = sim.f[q.i], pop = 1 + 0.25 * Math.max(0, 1 - age / 0.12), n = Math.min(q.s.length, Math.floor(age * 22) + 1); c.save(); c.font = `900 27px ${FONT}`;
  const w = c.measureText(q.s).width + 44, x = clamp(v.sx(pos[q.i].x) + f.face * 30, w / 2 + 16, 1264 - w / 2), y = Math.max(250, v.sy(pos[q.i].y + 306)); c.globalAlpha = Math.min(1, (life - age) * 5); c.translate(x, y); c.scale(pop, pop); c.rotate(-0.02);
  c.fillStyle = '#fffdf6'; c.strokeStyle = '#15102c'; c.lineWidth = 4; c.lineJoin = 'round'; box(c, -w / 2, -30, w, 56, 18); c.fill(); c.stroke(); const d = clamp(v.sx(pos[q.i].x) - x, -w / 2 + 30, w / 2 - 30); c.beginPath(); c.moveTo(d - 13, 23); c.lineTo(d - 2, 48); c.lineTo(d + 13, 23); c.fill(); c.beginPath(); c.moveTo(d - 13, 26); c.lineTo(d - 2, 48); c.lineTo(d + 13, 26); c.stroke();
  c.textAlign = 'left'; c.fillStyle = '#1b1436'; c.fillText(q.s.slice(0, n), -w / 2 + 22, 8); c.restore();
}
