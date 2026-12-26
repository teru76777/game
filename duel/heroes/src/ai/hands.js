// Doing one move after another with the keys, tick by tick. Used by the strongest computer, by the lessons, and by the search that found its combos.
import { noInput } from '../core/sim.js';
const WAY = { 1: 'bd', 2: 'd', 3: 'fd', 4: 'b', 5: '', 6: 'f' };
export const MOTION = { '236P': ['236', 'D'], '236K': ['236', 'F'], '214P': ['214', 'D'], '214K': ['214', 'F'], '623P': ['623', 'D'], '22P': ['252', 'D'], A: ['236236', 'F'], B: ['236214', 'F'] };
const PLAIN = { D: 'D', F: 'F', cD: 'dD', cF: 'dF', v: 'dF', u: 'u', E: 'E', 'E+': 'E', Q: 'Q', Qf: 'fQ', Qb: 'bQ', S: 'S', R: 'R', W: 'fW', throw: 'fD', toss: 'bD', roll: 'DF', back: 'bDF' };
// f and b (towards and away) become left and right.
export const keys = (s, face) => { const o = noInput(); for (const c of s) { if (c === 'f') o[face > 0 ? 'r' : 'l'] = 1; else if (c === 'b') o[face > 0 ? 'l' : 'r'] = 1; else o[c] = 1; } return o; };
// The key presses of a move, `each` ticks per direction.
export function press(act, face, each = 1) {
  if (!MOTION[act]) return [keys(PLAIN[act], face)];
  const [seq, k] = MOTION[act], out = []; for (const c of seq) for (let j = 0; j < each; j++) out.push(keys(WAY[c], face));
  out[out.length - 1] = keys(WAY[seq.at(-1)] + k, face); return out;
}
const landed = f => f.chain + '|' + f.began, big = f => !!f.act && 'AB'.includes(f.act.k) && f.act.step !== 'rest';
// Waits `d` ticks, presses, and goes on until the move has connected and the next one may start. Returns whether it did.
// `quick`: a move that has missed or was guarded is over at once, so the guard is up on the next tick. Plans leave it off and so count on a slower one.
export function* perform(m, i, act, d = 0, each = 1, quick = false) {
  for (; d > 0; d--) yield noInput();
  const was = landed(m.f[i]), had = m.f[i].act, move = act === 'u' || act === 'W' || act === 'Qf' || act === 'Qb', long = act === 'A' || act === 'B'; let n = 0;
  if (act === 'E+') while (landed(m.f[i]) === was && n++ < 110) yield keys('E', 1);
  else for (const k of press(act, m.f[i].face, each)) yield k;
  for (let idle = 0, n = 0, out = false; ;) {
    const f = m.f[i], hit = landed(f) !== was; out ||= !!f.act && f.act !== had;
    // It came out and missed, or never came out: no use standing there waiting for it.
    if (!move && !hit && !m.freeze && !f.act && !f.want && !m.shots.some(s => s.i === i && !s.gone)) { if (quick && out || ++idle > 3) return false; } else idle = 0;
    if (!m.freeze && (move ? !f.act && n > 3 : hit && !big(f))) return true;
    if (++n > (long ? 260 : 80) && !hit) return false;
    yield noInput();
  }
}
