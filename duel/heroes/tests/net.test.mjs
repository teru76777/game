// node tests/net.test.mjs : two copies of the match on a bad line must end up identical.
import { Match } from '../src/core/sim.js'; import { lee, tangLee } from '../src/chars/leesin.js'; import { van } from '../src/chars/van.js'; import { Cpu } from '../src/ai/cpu.js'; import { Rollback, pack } from '../src/net/rollback.js';
let bad = 0; const ok = (name, yes, more = '') => { if (!yes) bad++; console.log((yes ? 'ok  ' : 'FAIL') + ' ' + name + ' ' + more); };
let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
function pair(delay, jitter, loss, ticks, { late = 0, uneven = 1, chars = [lee, tangLee] } = {}) {
  const side = [0, 1].map(i => ({ r: new Rollback(new Match(chars), i), cpu: new Cpu(i, 2, 7 + i * 31), box: [], acc: 0, hits: 0, waits: 0, back: 0, deep: 0, fix: 0 }));
  for (let t = 0; t < ticks; t++) for (const i of t % 2 ? [0, 1] : [1, 0]) {
    const me = side[i], other = side[1 - i]; if (i && t < late) continue;
    for (const p of me.box.filter(p => p.at <= t)) { const f0 = me.r.back; me.r.back = 0; const news = me.r.hear(p.m); me.hits += news.filter(e => e.type === 'hit').length; if (me.r.back) { me.fix++; me.deep = Math.max(me.deep, me.r.back); } }
    me.box = me.box.filter(p => p.at > t);
    me.acc += i ? uneven : 1; while (me.acc >= 1) { me.acc--; const news = me.r.advance(pack(me.cpu.think(me.r.m))); if (news) me.hits += news.filter(e => e.type === 'hit').length; else me.waits++; }
    if (rnd() >= loss) other.box.push({ at: t + Math.max(1, Math.round(delay + (rnd() - .5) * 2 * jitter)), m: JSON.parse(JSON.stringify(me.r.message())) });
  }
  return side;
}
for (const [name, d, j, l, o] of [['同城 20ms', 1, 0, 0], ['一般 60ms、掉 2%', 3.5, 1, .02], ['手機網路 120ms、抖動、掉 8%', 7, 3, .08], ['很差 200ms、掉 15%', 11, 4, .15], ['一邊晚 0.5 秒開始', 3, 1, .02, { late: 30 }], ['一邊快 1%', 3, 1, .02, { uneven: 1.01 }], ['汎對小九 手機網路', 7, 3, .08, { chars: [van, lee] }], ['汎對汎 很差的網路', 11, 4, .15, { chars: [van, van] }]]) {
  const [a, b] = pair(d, j, l, 60 * 150, o), n = Math.floor((Math.min(a.r.conf, b.r.conf) + 1) / 60) * 60, both = Object.keys(a.r.sums).filter(k => b.r.sums[k] !== undefined);
  ok(name, !a.r.torn && !b.r.torn && both.length > 20 && both.every(k => a.r.sums[k] === b.r.sums[k]), `核對 ${both.length} 次，播了 ${n / 60 | 0} 秒，等待 ${((a.waits + b.waits) / 2 / (60 * 150) * 100).toFixed(1)}%，倒帶 ${(a.fix / 150).toFixed(1)} 次／秒、最多 ${Math.max(a.deep, b.deep)} 格，看到的命中 ${a.hits}/${b.hits}`);
}
{ const [a, b] = pair(4, 1, .02, 60 * 60); b.r.m.f[0].x += 3; for (const k in b.r.saved) b.r.saved[k].f[0].x += 3; let caught = false; for (let t = 0; t < 400 && !caught; t++) { for (const [x, y] of [[a, b], [b, a]]) { x.r.hear(JSON.parse(JSON.stringify(y.r.message()))); x.r.advance(0); } caught = a.r.torn || b.r.torn; } ok('畫面真的不同步時會發現', caught); }
{ const r = new Rollback(new Match([lee, tangLee]), 0), t0 = performance.now(); for (let f = 0; f < 600; f++) { r.hear({ f, i: [f % 40 < 20 ? 2 : 1], a: 0, t: f, d: 0, c: 0 }); r.advance(f % 30 < 2 ? 16 : 0); } ok('一格的成本', true, ((performance.now() - t0) / 600).toFixed(3) + ' ms'); }
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
