// Small things made once and reused: soft puffs of dust, chips of paving stone, the shadow under a body.
const TAU = Math.PI * 2, sheet = (w, h) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
export const matter = { puffs: [], chips: [], shade: null };
export function makeMatter() {
  if (matter.shade) return; let s = 77; const r = () => (s = s * 48271 % 2147483647) / 2147483647;
  for (let n = 0; n < 3; n++) { const v = sheet(128, 128), c = v.getContext('2d'); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 27 * Math.sqrt(r()), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d * 0.8, q = 10 + 15 * r(), g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(${150 + 30 * r() | 0},${146 + 26 * r() | 0},${158 + 20 * r() | 0},.15)`); g.addColorStop(1, 'rgba(150,146,158,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, 2 * q, 2 * q); } matter.puffs.push(v); }
  for (let n = 0; n < 6; n++) {                  // lit from the shops on the left, cold on the right
    const v = sheet(48, 48), c = v.getContext('2d'), k = 5 + (r() * 3 | 0), p = Array.from({ length: k }, (_, i) => { const a = (i + 0.6 * r()) / k * TAU, d = 12 + 9 * r(); return [24 + Math.cos(a) * d, 24 + Math.sin(a) * d * 0.8]; }), path = (q, dx = 0, dy = 0) => { c.beginPath(); p.forEach(([x, y], i) => { const X = 24 + (x - 24) * q + dx, Y = 24 + (y - 24) * q + dy; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); };
    const g = c.createLinearGradient(6, 6, 42, 42); g.addColorStop(0, '#c89468'); g.addColorStop(0.4, '#6d6470'); g.addColorStop(1, '#2c3346'); path(1); c.fillStyle = g; c.fill(); path(0.62, -2, -3); c.fillStyle = 'rgba(255,220,180,.24)'; c.fill(); path(1); c.strokeStyle = 'rgba(8,10,18,.6)'; c.lineWidth = 1.5; c.stroke(); matter.chips.push(v);
  }
  const v = sheet(256, 64), c = v.getContext('2d'); c.scale(1, 0.25); const g = c.createRadialGradient(128, 128, 0, 128, 128, 126); g.addColorStop(0, 'rgba(0,0,4,.86)'); g.addColorStop(0.45, 'rgba(0,0,6,.62)'); g.addColorStop(1, 'rgba(0,0,8,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); matter.shade = v;
}
