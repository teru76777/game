// node tests/five.test.mjs : every combo in the list can also be done with the five buttons of the simple phone layout.
import { Match, noInput } from '../src/core/sim.js';
import { lee, tangLee } from '../src/chars/leesin.js';
import { van } from '../src/chars/van.js';
import * as LEE from '../src/ui/lessons.js';
import * as VAN from '../src/ui/lessons-van.js';
import { place, show } from '../src/ui/coach.js';
import { attack, skill, big, five } from '../src/ui/simple.js';
let bad = 0; const DIR = { 前: 'f', 後: 'b', 下: 'd' };
const run = (l, wait, hold, me) => {
  const m = new Match([me, me === van ? lee : tangLee], {}); m.phase = 'play'; m.time = 1e9; place(m, l.gap, l.wall); m.f[0].energy = 5; m.f[1].energy = 0; let hits = 0, dmg = 0, free = false; const out = [];
  const step = (o = {}) => { m.step([{ ...noInput(), ...o }, noInput()]); for (const e of m.events) if (e.type === 'hit' && e.i === 0) { if (hits && m.f[0].chain === 1) free = true; hits++; dmg += e.dmg; out.push(e.move); } m.events = []; };
  const settle = () => { let n = 0; const was = hits; while (n++ < 700) { const a = m.f[0].act, b = a && 'AB'.includes(a.k) && a.step !== 'rest'; if (hits > was && !m.freeze && !b && (me === van || a?.m !== '236K' && a?.m !== '236K2')) return true; step(); } return false; };
  for (let i = 0; i < 10; i++) step();
  for (const raw of l.pad) {
    const s = five(raw, 5); if (hits) for (let i = 0; i < wait; i++) step();
    if (s.startsWith('下再上')) { const g = show(m, 0, { steps: ['jump'] }); for (;;) { const q = g.next(); if (q.done) break; step(q.value); } continue; }
    if (s.startsWith('按住')) { let n = 0; while (!hits && n++ < 140) step({ d: 1, E: 1 }); settle0(); continue; }
    const [dirs, what] = s.includes('＋') ? s.split('＋') : ['', s], f = m.f[0], o = {}; for (const c of dirs) { const k = DIR[c]; if (k === 'd') o.d = 1; else o[(k === 'f') === f.face > 0 ? 'r' : 'l'] = 1; }
    for (let i = 0; i < 3 && dirs; i++) step(o);                                   // the stick is there first, then the thumb
    const ks = what === '攻擊' ? attack(m, f) : what === '技能' ? skill(m, f, o) : what === '大招' ? big(m, f, o) : 'S', chase = what === '招式' && m.easy(f, o).k === 'chase', k = {}; for (const c of ks) k[c] = 1;
    for (let i = 0; i < hold; i++) step({ ...o, ...k }); if (chase) { let n = 0; while (n++ < 40 && (m.f[0].act?.k === 'chase' || n < 4)) step(); continue; } if (!settle()) return { ok: false, hits, dmg, at: s, out };
  }
  function settle0() { while (m.freeze) step(); }
  return { ok: !free, hits, dmg, out };
};
for (const [me, book] of [[lee, LEE], [van, VAN]]) for (const l of book.COMBOS) { const r = [[4, 3], [7, 4]].map(a => run(l, ...a, me)), ok = r.every(x => x.ok && x.hits >= l.hits - 1); if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + l.name + '　' + l.pad.map(p => five(p, 5)).join(' ') + '　' + r.map(x => `${x.hits} 下 ${x.dmg}${x.ok ? '' : ' 斷在 ' + (x.at || '中間') + ' ' + x.out.slice(-4)}`).join('｜')); }
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
