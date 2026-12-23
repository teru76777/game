// Reads motions such as down, down-forward, forward out of the recent directions.
// Digits follow a number pad, seen by someone facing right: 2 down, 3 down-forward, 6 forward, 1 down-back, 4 back.
export const arrows = { 1: '↙', 2: '↓', 3: '↘', 4: '←', 5: '', 6: '→', 7: '↖', 8: '↑', 9: '↗' };
export const digit = (x, y) => 5 + x + y * 3;
export function remember(f, n, tick) {
  const x = (n.r ? 1 : 0) - (n.l ? 1 : 0), y = (n.u ? 1 : 0) - (n.d ? 1 : 0), last = f.hist.at(-1);
  if (last && last.x === x && last.y === y) return;
  if (last) last.end = tick;
  f.hist.push({ x, y, t: tick, end: Infinity });
  if (f.hist.length > 16) f.hist.shift();
}
const ONE = 24, TWO = 64, GAP = 5, LATE = 9;      // ticks: a single motion, a double one, the pause allowed where a diagonal was skipped, and before the button
// Down, let go, down.
function twice(f, tick) {
  const h = f.hist.filter(e => e.end > f.used), n = h.length - 1, at = i => h[i] && !h[i].x && h[i].y;
  const j = at(n) === -1 ? n : at(n - 1) === -1 && tick - h[n].t <= LATE && !h[n].x && !h[n].y ? n - 1 : -1;
  return j >= 2 && at(j - 2) === -1 && !h[j - 1].x && !h[j - 1].y && h[j].t - h[j - 1].t <= 12 && tick - h[j - 2].end <= 26;
}
export function motion(f, tick) {
  const h = f.hist.filter(e => (e.x || e.y) && e.end > f.used), last = h.at(-1);
  if (!last || Math.min(last.end, tick) < tick - LATE) return [];
  const read = span => {
    let s = '', prev = null;
    for (const e of h) {
      if (Math.min(e.end, tick) < tick - span) continue;
      const d = digit(e.x * f.face, e.y);
      // Down straight to forward or back only counts when it was one quick roll.
      if (prev && prev.d === 2 && (d === 6 || d === 4) && e.t - prev.end > GAP) s += '.';
      if (!s.endsWith(d)) s += d;
      prev = { d, end: e.end };
    }
    return s;
  };
  const one = read(ONE), two = read(TWO), found = [];
  if (/23?63?21?4$/.test(two)) found.push('236214');
  if (/23?63?23?6$/.test(two) || /2363?23$/.test(two)) found.push('236236');
  if (/63?23$/.test(one)) found.push('623');
  else if (/23?6$/.test(one)) found.push('236');
  else if (/21?4$/.test(one)) found.push('214');
  else if (twice(f, tick)) found.push('22');
  return found;
}
