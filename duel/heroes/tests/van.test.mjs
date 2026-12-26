// node tests/van.test.mjs : the rules of 汎.
import { Match, noInput } from '../src/core/sim.js';
import { STAGE, right } from '../src/core/const.js';
import { lee } from '../src/chars/leesin.js';
import { van } from '../src/chars/van.js';
import { perform, keys } from '../src/ai/hands.js';
import { player } from '../src/ai/cpu.js';
let bad = 0; const out = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + s); }, near = (a, b, e) => Math.abs(a - b) <= e;
// Plays a line of moves; '.:20' waits. foe gives the other one's keys. Returns the match and everything that happened, with the tick.
function lab(line, { gap = 300, x = 600, foe = () => noInput(), chars = [van, lee], ticks = 0, set } = {}) {
  const m = new Match(chars); m.phase = 'play'; for (let i = 0; i < 3; i++) m.step([noInput(), noInput()]); m.phase = 'play'; const [a, b] = m.f, log = []; a.x = a.px = x; b.x = b.px = x + gap; a.energy = b.energy = 5; m.events = []; set?.(m);
  const go = function* () { for (const s of line.split(' ').filter(Boolean)) { const [k, d] = s.split(':'); if (k === '.') { for (let i = 0; i < +d; i++) yield noInput(); } else yield* perform(m, 0, k, +d || 0); } }(); let end = 0, n = 0;
  while (n++ < 900) { const q = go.next(); if (q.done && ++end > (ticks || 60)) break; m.step([q.done ? noInput() : q.value, foe(m, n)]); for (const e of m.events) log.push({ ...e, at: n, ax: a.x, bx: b.x }); m.events = []; }
  return { m, a, b, log, of: (type, i) => log.filter(e => e.type === type && (i === undefined || e.i === i)) };
}
const guard = m => keys('b', m.f[1].face), hits = r => r.of('hit', 0), sum = r => hits(r).reduce((s, e) => s + e.dmg, 0);
{ const n = lab('D', { gap: 150 }), f = lab('D', { gap: 380 }); out(hits(n)[0]?.move === 'D' && !n.of('shoot').length && hits(f)[0]?.move === 'bolt', 'D 貼身是拳，離遠是箭'); }
{ let far = 0; for (let g = 200; g < 900; g += 10) if (hits(lab('D', { gap: g }))[0]) far = g; out(far >= 380 && far <= 460, `弩箭最遠打到 ${far}`); }
{ // after the slide, D has to connect from every distance, pressed at any moment in the next quarter of a second
  const miss = []; for (const gap of [110, 150, 200, 260, 320, 380, 440, 480]) for (const late of [0, 5, 10, 15, 20]) { const r = lab('236K .:' + late + ' D', { gap }), h = hits(r); if (h.length < 2 || h[1].move !== 'D' || r.a.chain < 1) miss.push(gap + '/' + late); } out(!miss.length, '滑鏟打中後，任何距離都接得到 D ' + miss.join(' ')); }
{ const r = lab('D:0 .:6 D .:6 D .:6 D .:60 D', { gap: 560, foe: guard }), s = r.of('shoot', 0), e = r.of('reload'), l = r.of('loaded'); out(s.length >= 3 && e.length === 1 && near(l[0].at - e[0].at, 44, 4), `三發以後裝填 ${((l[0].at - e[0].at) / 60).toFixed(2)} 秒`); }
{ const r = lab('Qf', { gap: 150 }); out(r.a.x > r.b.x, `Q 可以穿過人 ${Math.round(r.a.x)} / ${Math.round(r.b.x)}`); const s = lab('Qb', { gap: 300 }); out(near(600 - s.a.x, 250, 12), `Q 往後翻 ${Math.round(600 - s.a.x)}`); }
{ // someone punches all the time while he tumbles through
  const r = lab('Qf', { gap: 150, foe: (m, n) => n === 1 ? keys('D', -1) : noInput() }); out(!r.of('hit', 1).length, 'Q 前 0.15 秒打不到'); }
{ const r = lab('D .:4 D .:4 D .:1 Qb D', { gap: 400, foe: guard }); out(r.of('shoot', 0).length === 4, '射完三發，Q 馬上裝好第四發'); const p = lab('Qb D', { gap: 120 }), q = lab('D', { gap: 360 }); out(hits(p)[0].dmg > hits(q)[0].dmg * 1.5, `翻滾後的箭 ${hits(p)[0].dmg}，平常 ${hits(q)[0].dmg}`); }
{ const r = lab('D .:20 D .:20 D', { gap: 350 }), h = hits(r); out(h.length === 3 && r.of('ring').length === 1 && h[2].dmg >= 22 + 85, `三環第三下爆 ${h[2]?.dmg}`); const g = lab('D .:6 D .:6 D', { gap: 350, foe: guard }); out(!g.of('ring').length, '被防住不算三環'); const s = lab('D .:20 D .:200 D', { gap: 350 }); out(!s.of('ring').length, '3 秒沒打中就重算'); const x = lab('D F .:3 D', { gap: 130 }); out(x.of('ring').length === 1, '拳、腳、箭都算'); }
{ const r = lab('E', { gap: 250, ticks: 90 }), g = lab('E', { gap: 250, foe: m => m.f[1].block || m.f[0].act ? guard(m) : noInput(), ticks: 90 }), d = r.b.x - 850, e = g.b.x - 850; out(d > 330 && e > d * 0.4 && e < d * 0.65, `E 推開 ${Math.round(d)}，被防 ${Math.round(e)}`); }
{ let pin = 0; const r = lab('E', { gap: 250, x: right() - 400, ticks: 160, foe: m => { if (m.f[1].status.pin) pin++; return noInput(); } }); out(r.of('wall').length === 1 && pin >= 72 && pin <= 86, `撞牆釘住 ${(pin / 60).toFixed(2)} 秒`); }
{ const r = lab('R .:2 Qf', { gap: 500 }); out(!!r.a.status.hunt && r.of('hide').length === 1, 'R 期間 Q 會隱形'); let n = 0; lab('R .:2 Qb', { gap: 500, ticks: 120, foe: m => { if (m.f[0].status.hide) n++; return noInput(); } }); out(near(n, 48, 3), `隱形 ${(n / 60).toFixed(2)} 秒`); const s = lab('R .:2 Qf .:2 D', { gap: 600 }); out(!s.a.status.hide && hits(s).length > 0, '出手就現形'); const t = lab('R', { gap: 500, ticks: 500 }); out(!t.a.status.hunt, 'R 8 秒後結束'); out(!lab('Qf', { gap: 500 }).of('hide').length, '平常的 Q 不會隱形'); }
{ let free = 0; const r = lab('R .:2 Qf', { gap: 380, set: m => { m.f[1].energy = 5; }, foe: m => { if (m.f[0].status.hide && !m.f[1].act) { free = 1; return keys('R', m.f[1].face); } return noInput(); } }); out(free && !r.of('hit', 1).some(e => e.move === 'R'), '隱形時抓不到他'); }
{ const r = lab('A', { gap: 500, ticks: 120 }), g = lab('A', { gap: 500, foe: guard }); out(hits(r).length === 11 && near(sum(r), 240, 12) && sum(g) === 0, `必殺 九哥看我 ${hits(r).length} 下 ${sum(r)}`); const s = r.of('super')[0]; out(s?.small === '九哥看我', '必殺名稱'); }
{ const r = lab('B', { gap: 500, ticks: 300 }); out(hits(r).length === 32 && near(sum(r), 520, 15), `究極 又C了一把 ${hits(r).length} 下 ${sum(r)}`); out(r.a.x > 0 && r.a.x < STAGE.width && r.b.x > 0 && r.b.x < STAGE.width && r.a.y === 0, '究極打完兩個人都在場內'); }
{ const r = lab('236P', { gap: 700, foe: (m, n) => n < 3 ? keys('Q', -1) : noInput() }); out(hits(r).length === 1 && !r.of('hit', 1).length, '重弩射穿氣波'); }
{ const r = lab('214K', { gap: 150, ticks: 90 }); out(r.b.x - r.a.x > 330, `後空翻踢完距離 ${Math.round(r.b.x - r.a.x)}`); }
{ const r = lab('623P', { gap: 150, foe: (m, n) => m.f[0].act?.k === '623P' && m.f[0].act.t < 3 ? keys('D', -1) : noInput() }); out(!r.a.safe && van.skills['623P'] && !r.log.some(e => e.type === 'cast' && e.k === '623P' && e.safe), '對空仰射沒有無敵'); }
{ out(!van.skills.W && van.stats.hp === 1500, 'W 是被動，血量 1500'); }
// Two of the easier computers play whole matches with every pairing: nobody leaves the street, nothing breaks, and the same seeds give the same fight.
for (const pair of [[van, lee], [lee, van], [van, van]]) { const run = () => { const m = new Match(pair), c = [player(0, 2, 5), player(1, 2, 9)]; let ok = true; while (m.phase !== 'over' && m.tick < 20000) { m.step([c[0].think(m), c[1].think(m)]); m.events = []; for (const f of m.f) if (!(f.x >= 0 && f.x <= STAGE.width && f.y >= 0 && f.hp >= 0)) ok = false; } return [ok, m.tick, m.wins.join(), m.f.map(f => f.x.toFixed(4)).join()].join('|'); }, a = run(), b = run(); out(a === b && a.startsWith('true'), `${pair.map(k => k.title || k.name).join('對')} 重跑結果相同 ${a.split('|')[2]}`); }
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
