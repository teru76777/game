// node tests/leesin.test.mjs : checks the rules against the design sheet.
import { Match, noInput } from '../src/core/sim.js';
import { lee } from '../src/chars/leesin.js';
import { TICKS } from '../src/core/const.js';
let bad = 0; lee.stats.hp = 1000; const J = lee.stats.jump;
const ok = (name, got, want, tol = 0) => { const pass = typeof want === 'number' ? Math.abs(got - want) <= tol : got === want; if (!pass) bad++; console.log((pass ? 'ok  ' : 'FAIL') + ' ' + name + ' = ' + (typeof got === 'number' ? +got.toFixed(3) : got) + (pass ? '' : '  want ' + want + '±' + tol)); };
const setup = (ax, bx, e = 5) => { const m = new Match([lee, lee], { training: true }); m.step([]); const [a, b] = m.f; a.x = ax; b.x = bx; a.face = bx > ax ? 1 : -1; b.face = -a.face; a.energy = b.energy = e; m.events = []; return [m, a, b]; };
const run = (m, n, a = {}, b = {}) => { for (let i = 0; i < n; i++) m.step([{ ...noInput(), ...a }, { ...noInput(), ...b }]); };
const tap = (m, k, more = {}) => { run(m, 1, { [k]: 1, ...more }); };
const until = (m, fn, max = 400) => { let n = 0; while (!fn() && n < max) { run(m, 1); if (!m.freeze) n++; } return n / TICKS; };
const edge = (m, a, b) => m.gap(a, b);

{ // reach of punch and kick, measured to the nearest edge of the target
  for (const [k, range] of [['D', 180], ['F', 230]]) { let far = 0; for (let d = 90; d < 330; d++) { const [m, a, b] = setup(1000, 1000 + d); const g = d; tap(m, k); run(m, 30); if (b.hp < 1000) far = Math.max(far, g); } ok(k + ' 最遠打到', far, range, 1.5); }
}
{ const [m, a, b] = setup(400, 400 + 1150); tap(m, 'Q'); const wind = until(m, () => m.shots.length); ok('Q1 前搖', wind, .25, .02); const x = m.shots[0].x, n = m.tick; run(m, 20); ok('Q1 速度', (m.shots[0].x - x) / 20 * 60, 1800, 1); until(m, () => b.status.mark); ok('Q1 掛標記', !!b.status.mark, true); ok('標記秒數', b.status.mark.t / 60, 3, .05); }
{ let far = 0; for (let d = 1000; d < 1500; d += 5) { const [m, a, b] = setup(300, 300 + d); const g = m.gap(a); tap(m, 'Q'); run(m, 70); if (b.hp < 1000) far = Math.max(far, g); } ok('Q1 最遠打到', far, 1200, 5); }
{ const [m, a, b] = setup(300, 1500); m.mark(b, 'mark', 3, { by: 0 }); const x = a.x; tap(m, 'Q'); run(m, 10); ok('Q2 速度', (a.x - x) / 11 * 60, 1700, 2); ok('Q2 不耗能', a.energy, 5, .001); until(m, () => b.hp < 1000); ok('Q2 滿血傷害', 1000 - b.hp, 70); }
{ const [m, a, b] = setup(300, 1700); m.mark(b, 'mark', 3, { by: 0 }); tap(m, 'Q'); ok('Q2 超過 1250 不會放', a.act, null); }
{ const [m, a, b] = setup(300, 900); b.hp = 200; m.mark(b, 'mark', 3, { by: 0 }); tap(m, 'Q'); until(m, () => b.hp < 200); ok('Q2 剩 20% 血傷害', 200 - b.hp, 126); }
{ const [m, a] = setup(500, 2000); const x = a.x; tap(m, 'W'); const t = until(m, () => !a.act); ok('W 距離', a.x - x, 600, .1); ok('W 時間', t, 600 / 1700, .02); ok('W 護盾', a.status.shield.hp, 100); ok('W 吸血秒數', a.status.lifesteal.full / 60, 5); const e = a.energy; tap(m, 'W'); ok('WW 連按被擋', a.energy >= e, true); }
{ const [m, a, b] = setup(1000, 1300); tap(m, 'W'); until(m, () => !a.act); run(m, 2); ok('W 穿到背後', a.x > b.x, true); ok('穿過後自動轉身', a.face, -1); }
{ const [m, a] = setup(1200, 1400); tap(m, 'W', { l: 1 }); until(m, () => !a.act); ok('按住後方 W 往後', a.x, 600, 1); }
{ let far = 0; for (let d = 300; d < 700; d++) for (const s of [1, -1]) { const [m, a, b] = setup(1250, 1250 + d * s); const g = m.gap(a); tap(m, 'E'); run(m, 16); if (b.hp < 1000) far = Math.max(far, g); } ok('E 半徑', far, 450, 1.5); const [m, a, b] = setup(1000, 1200); tap(m, 'E'); const t = until(m, () => b.hp < 1000); ok('E 前搖', t, .25, .02); ok('E 緩速秒數', b.status.slow.t / 60, 4, .05); const v0 = m.speed(b); run(m, 127); ok('E 緩速一開始', v0 / 400, .4, .02); ok('E 緩速 2 秒後減半', m.speed(b) / 400, .7, .02); }
{ const [m, a] = setup(1000, 2000); tap(m, 'E'); const t = until(m, () => !a.act); ok('E 前搖加後搖', t, .5, .03); }
{ const [m, a, b] = setup(1000, 1200); tap(m, 'E'); run(m, 8, {}, { u: 1 }); run(m, 12); ok('跳起來躲 E', b.hp, 1000); }
{ let far = 0; for (let d = 250; d < 600; d++) { const [m, a, b] = setup(600, 600 + d); const g = m.gap(a); tap(m, 'R'); if (a.act) far = Math.max(far, g); } ok('R 範圍', far, 375, 1.5); const [m, a, b] = setup(800, 1000); tap(m, 'R'); const t = until(m, () => b.knock); ok('R 前搖', t, .25, .02); const x = 1000; const s = until(m, () => !b.knock); ok('R 擊退距離', b.x - x, 800, 1); ok('R 擊退時間', s, .8, .03); ok('R 傷害', 1000 - b.hp, 160); }
{ const [m, a, b] = setup(800, 900); tap(m, 'R'); b.x = 700; run(m, 40); ok('R 方向按下就鎖定', b.x > 800, true); }
{ const [m, a, b] = setup(800, 1000, 1); tap(m, 'R'); ok('能量不足不能 R', a.act, null); }
{ // Q2 is locked on: lying down or getting up is no escape, Q1 still flies over
  let [m, a, b] = setup(800, 1000); tap(m, 'R'); until(m, () => b.down); a.x = b.x - 400; m.mark(b, 'mark', 3, { by: 0 }); let hp = b.hp; tap(m, 'Q'); until(m, () => !a.act, 90); ok('Q2 打得到倒地的人', b.hp < hp, true); ok('打完還是躺著', b.down > 0, true);
  [m, a, b] = setup(800, 1000); tap(m, 'R'); until(m, () => b.safe); m.mark(b, 'mark', 3, { by: 0 }); hp = b.hp; tap(m, 'Q'); until(m, () => !a.act, 90); ok('Q2 打得到剛起身的人', b.hp < hp, true);
  [m, a, b] = setup(400, 600); tap(m, 'R'); until(m, () => b.down); hp = b.hp; tap(m, 'Q'); run(m, 45); ok('Q1 太慢會從倒地的人上面飛過', b.hp, hp);
  [m, a, b] = setup(800, 1000); b.hp = 200; tap(m, 'R'); until(m, () => b.down); m.opt.training = false; b.hp = 20; m.mark(b, 'mark', 3, { by: 0 }); tap(m, 'Q'); until(m, () => !a.act, 90); ok('Q2 可以收掉倒地的人', m.phase, 'end');
  [m, a, b] = setup(800, 1700); m.mark(b, 'mark', 3, { by: 0 }); hp = b.hp; tap(m, 'Q'); run(m, 1, {}, { W: 1, r: 1 }); until(m, () => !a.act, 200); ok('Q2 追得到用 W 逃的人', b.hp < hp || !b.status.shield || b.status.shield.hp < 100, true); }
{ const [m, a] = setup(1000, 2000); let top = 0; run(m, 1, { u: 1 }); const t = until(m, () => { top = Math.max(top, a.y); return a.y <= 0; }); ok('跳躍最高', top, J * J / 7400, 14); console.log('     滯空', t.toFixed(2), '秒'); }
{ // the whole point of the kit: Q, dash behind, kick back the way you came, follow up
  let win = []; for (let d = 100; d < 1100; d += 10) { const [m, a, b] = setup(500, 500 + d, 4); m.mark(b, 'mark', 3, { by: 0 }); a.energy = 3; tap(m, 'W'); tap(m, 'R'); until(m, () => b.knock, 60); if (!b.knock || b.knock.dir !== -1) continue; const hp = b.hp; tap(m, 'Q'); until(m, () => b.hp < hp, 80); if (b.hp < hp) win.push(d); } ok('Q→W→R→Q2 可行距離下限', win[0], 100, 200); console.log('     可行距離', win[0], '到', win.at(-1)); }
{ // no infinite with punches and kicks
  let best = 0; for (const seq of ['D', 'F', 'DF', 'FD', 'DDF']) for (const hold of [0, 1]) { const [m, a, b] = setup(1000, 1120); b.hp = 1e6; let i = 0, max = 0; for (let n = 0; n < 900; n++) { const free = !a.act && !m.freeze; const k = free ? seq[i % seq.length] : null; if (k) i++; const was = b.stun; m.step([{ ...noInput(), ...(k && n % 2 ? { [k]: 1 } : {}), r: hold }, noInput()]); max = Math.max(max, b.stunRun = b.stun || m.freeze ? (b.stunRun || 0) + 1 : 0); } best = Math.max(best, max); } ok('拳腳無限連（最長連續受擊秒數）', best / 60, .4, .45); }
{ // determinism
  const play = () => { const m = new Match([lee, lee]); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; const hold = [noInput(), noInput()]; for (let n = 0; n < 6000; n++) { for (const h of hold) if (r() < .12) { const k = Object.keys(h)[Math.floor(r() * 10)]; h[k] = h[k] ? 0 : 1; } m.step(structuredClone(hold)); m.events = []; } return JSON.stringify([m.f, m.wins, m.round]); }; ok('同樣輸入結果相同', play() === play(), true); }
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
