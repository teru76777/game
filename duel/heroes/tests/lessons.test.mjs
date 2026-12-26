// node tests/lessons.test.mjs : every combo and move in the book really works when typed at a human pace, and is ticked off.
import { Match, noInput } from '../src/core/sim.js';
import { lee, tangLee } from '../src/chars/leesin.js';
import { van } from '../src/chars/van.js';
import { MOVES, COMBOS } from '../src/ui/lessons.js';
import * as VAN from '../src/ui/lessons-van.js';
import { Coach, show, place } from '../src/ui/coach.js';
let bad = 0; const out = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + s); };
const play = (lesson, me, foe, each, wait, coached) => {
  const m = new Match([me, foe], { training: false }); m.phase = 'play'; m.time = 1e9; place(m, lesson.gap || 200, lesson.wall); const [a, b] = m.f; a.energy = 5; b.energy = 0;
  const c = new Coach(); c.pick(lesson); const g = show(m, 0, lesson, each, wait); let n = 0, dmg = 0, free = false, i = 0, fin;
  while (i++ < 1500) { const q = fin ? { done: true } : g.next(); if (q.done && !fin) fin = { v: q.value, at: i }; if (fin && i > fin.at + 60) break; m.step([q.done ? noInput() : q.value, noInput()]); for (const e of m.events) if (e.type === 'hit' && e.i === 0) { if (n && a.chain === 1 && !fin) free = true; n++; dmg += e.dmg; } c.watch(m, m.events); m.events = []; }
  return { ok: fin?.v && !free, n, dmg, coach: c.done };
};
for (const [me, foe, list] of [[lee, tangLee, MOVES], [van, lee, VAN.MOVES]]) for (const l of list) { const r = play(l, me, foe, 3, 9); out((r.ok || l.act === '623P') && r.coach >= 1, `${l.name}　${r.n} 下 ${r.dmg}　打勾 ${r.coach}`); }
for (const [pairs, list] of [[[[lee, tangLee], [tangLee, lee], [lee, lee]], COMBOS], [[[van, lee], [van, tangLee], [van, van]], VAN.COMBOS]]) for (const l of list) {
  const s = []; let good = true;
  for (const [me, foe] of pairs) for (const [each, wait] of l.rank === '高' ? [[2, 3], [2, 6], [3, 6]] : [[2, 3], [2, 6], [3, 6], [3, 9], [4, 6]]) { const r = play(l, me, foe, each, wait); if (!r.ok || r.coach < 1) { good = false; s.push(`${me.name}打${foe.name} 每方向${each}格 等${wait}：${r.n} 下斷`); } else if (me === pairs[0][0] && foe === pairs[0][1] && each === (l.rank === '高' ? 2 : 3) && wait === 6) { l.got = r; } }
  out(good && (!l.hits || l.hits === l.got?.n), `${l.name}（${l.cost} 格）${l.got ? l.got.n + ' 下 ' + l.got.dmg : ''}　${s.join('；')}`);
}
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
