// node tests/leesin.test.mjs : checks the rules against the design sheet.
import { Match, noInput } from '../src/core/sim.js';
import { lee } from '../src/chars/leesin.js';
import { TICKS, STAGE, RULES } from '../src/core/const.js';
STAGE.width = 2500; STAGE.apart = 2400;   // the long-range checks need more room than the real stage has
let bad = 0; lee.stats.hp = 1000; const J = lee.stats.jump;
const ok = (name, got, want, tol = 0) => { const pass = typeof want === 'number' ? Math.abs(got - want) <= tol : got === want; if (!pass) bad++; console.log((pass ? 'ok  ' : 'FAIL') + ' ' + name + ' = ' + (typeof got === 'number' ? +got.toFixed(3) : got) + (pass ? '' : '  want ' + want + '±' + tol)); };
const setup = (ax, bx, e = 5) => { const m = new Match([lee, lee], { training: true }); m.step([]); const [a, b] = m.f; a.x = ax; b.x = bx; a.face = bx > ax ? 1 : -1; b.face = -a.face; a.energy = b.energy = e; m.events = []; return [m, a, b]; };
const run = (m, n, a = {}, b = {}) => { for (let i = 0; i < n; i++) m.step([{ ...noInput(), ...a }, { ...noInput(), ...b }]); };
const tap = (m, k, more = {}) => { run(m, 1, { [k]: 1, ...more }); };
const keysOf = (d, face) => { d = +d; const x = (d - 1) % 3 - 1, y = Math.floor((d - 1) / 3) - 1; return { r: x * face > 0 ? 1 : 0, l: x * face < 0 ? 1 : 0, u: y > 0 ? 1 : 0, d: y < 0 ? 1 : 0 }; };
const roll = (m, seq, k, other = {}, each = 3) => { const face = m.f[0].face; [...seq].forEach((d, i) => { run(m, i === seq.length - 1 ? each - 1 : each, keysOf(d, face), other); }); run(m, 1, { ...keysOf(seq.at(-1), face), [k]: 1 }, other); };
const until = (m, fn, max = 400) => { let n = 0; while (!fn() && n < max) { run(m, 1); if (!m.freeze) n++; } return n / TICKS; };
const edge = (m, a, b) => m.gap(a, b);

{ // reach of punch and kick, measured to the nearest edge of the target
  for (const [k, range] of [['D', 180], ['F', 230]]) { let far = 0; for (let d = 90; d < 330; d++) { const [m, a, b] = setup(1000, 1000 + d); const g = d; tap(m, k); run(m, 30); if (b.hp < 1000) far = Math.max(far, g); } ok(k + ' 最遠打到', far, range, 1.5); }
}
{ const [m, a, b] = setup(400, 400 + 750); tap(m, 'Q'); const wind = until(m, () => m.shots.length); ok('Q1 前搖', wind, .25, .02); const x = m.shots[0].x, n = m.tick; run(m, 20); ok('Q1 速度', (m.shots[0].x - x) / 20 * 60, 1300, 1); until(m, () => b.status.mark); ok('Q1 掛標記', !!b.status.mark, true); ok('標記秒數', b.status.mark.t / 60, 3, .05); }
{ let far = 0; for (let d = 600; d < 1100; d += 5) { const [m, a, b] = setup(300, 300 + d); const g = m.gap(a); tap(m, 'Q'); run(m, 70); if (b.hp < 1000) far = Math.max(far, g); } ok('Q1 最遠打到', far, 780, 5); }
{ const [m, a, b] = setup(300, 1100); m.mark(b, 'mark', 3, { by: 0 }); const x = a.x; tap(m, 'Q'); run(m, 10); ok('Q2 速度', (a.x - x) / 11 * 60, 1400, 2); ok('Q2 不耗能', a.energy, 5, .001); until(m, () => b.hp < 1000); ok('Q2 滿血傷害', 1000 - b.hp, 70); }
{ const [m, a, b] = setup(300, 1200); m.mark(b, 'mark', 3, { by: 0 }); tap(m, 'Q'); ok('Q2 超過 870 不會放', a.act, null); }
{ const [m, a, b] = setup(300, 900); b.hp = 200; m.mark(b, 'mark', 3, { by: 0 }); tap(m, 'Q'); until(m, () => b.hp < 200); ok('Q2 剩 20% 血傷害', 200 - b.hp, 126); }
{ const [m, a] = setup(500, 2000); const x = a.x; tap(m, 'W'); const t = until(m, () => !a.act); ok('W 距離', a.x - x, 420, .1); ok('W 時間', t, 420 / 1300, .02); ok('W 護盾', a.status.shield.hp, 100); ok('W 吸血秒數', a.status.lifesteal.full / 60, 5); const e = a.energy; tap(m, 'W'); ok('WW 連按被擋', a.energy >= e, true); }
{ const [m, a, b] = setup(1000, 1300); tap(m, 'W'); until(m, () => !a.act); run(m, 2); ok('W 穿到背後', a.x > b.x, true); ok('穿過後自動轉身', a.face, -1); }
{ const [m, a] = setup(1200, 1400); tap(m, 'W', { l: 1 }); until(m, () => !a.act); ok('按住後方 W 往後', a.x, 780, 1); }
{ let far = 0; for (let d = 200; d < 500; d++) for (const s of [1, -1]) { const [m, a, b] = setup(1250, 1250 + d * s); const g = m.gap(a); tap(m, 'E'); run(m, 16); if (b.hp < 1000) far = Math.max(far, g); } ok('E 半徑', far, 320, 1.5); const [m, a, b] = setup(1000, 1200); tap(m, 'E'); const t = until(m, () => b.hp < 1000); ok('E 前搖', t, .25, .02); ok('E 緩速秒數', b.status.slow.t / 60, 4, .05); const v0 = m.speed(b); run(m, 127); ok('E 緩速一開始', v0 / 400, .4, .02); ok('E 緩速 2 秒後減半', m.speed(b) / 400, .7, .02); }
{ const [m, a] = setup(1000, 2000); tap(m, 'E'); const t = until(m, () => !a.act); ok('E 前搖加後搖', t, .5, .03); }
{ const [m, a, b] = setup(1000, 1200); tap(m, 'E'); run(m, 8, {}, { u: 1 }); run(m, 12); ok('跳起來躲 E', b.hp, 1000); }
{ let far = 0; for (let d = 150; d < 500; d++) { const [m, a, b] = setup(600, 600 + d); const g = m.gap(a); tap(m, 'R'); if (a.act) far = Math.max(far, g); } ok('R 範圍', far, 280, 1.5); const [m, a, b] = setup(800, 1000); tap(m, 'R'); const t = until(m, () => b.knock); ok('R 前搖', t, .25, .02); const x = 1000; const s = until(m, () => !b.knock); ok('R 擊退距離', b.x - x, 560, 1); ok('R 擊退時間', s, .8, .03); ok('R 傷害', 1000 - b.hp, 160); }
{ const [m, a, b] = setup(800, 900); tap(m, 'R'); b.x = 700; run(m, 40); ok('R 方向按下就鎖定', b.x > 800, true); }
{ const [m, a, b] = setup(800, 1000, 1); tap(m, 'R'); ok('能量不足不能 R', a.act, null); }
{ // Q2 is locked on: lying down or getting up is no escape, Q1 still flies over
  let [m, a, b] = setup(800, 1000); tap(m, 'R'); until(m, () => b.down); a.x = b.x - 400; m.mark(b, 'mark', 3, { by: 0 }); let hp = b.hp; tap(m, 'Q'); until(m, () => !a.act, 90); ok('Q2 打得到倒地的人', b.hp < hp, true); ok('打完還是躺著', b.down > 0, true);
  [m, a, b] = setup(800, 1000); tap(m, 'R'); until(m, () => b.safe); m.mark(b, 'mark', 3, { by: 0 }); hp = b.hp; tap(m, 'Q'); until(m, () => !a.act, 90); ok('Q2 打得到剛起身的人', b.hp < hp, true);
  [m, a, b] = setup(400, 600); tap(m, 'R'); a.x = 700; until(m, () => b.down); hp = b.hp; a.x = b.x - 300; tap(m, 'Q'); run(m, 21); ok('Q1 太慢會從倒地的人上面飛過', b.hp, hp);
  [m, a, b] = setup(800, 1000); b.hp = 200; tap(m, 'R'); until(m, () => b.down); m.opt.training = false; b.hp = 20; m.mark(b, 'mark', 3, { by: 0 }); tap(m, 'Q'); until(m, () => !a.act, 90); ok('Q2 可以收掉倒地的人', m.phase, 'end');
  [m, a, b] = setup(800, 1500); m.mark(b, 'mark', 3, { by: 0 }); hp = b.hp; tap(m, 'Q'); run(m, 1, {}, { W: 1, r: 1 }); until(m, () => !a.act, 200); ok('Q2 追得到用 W 逃的人', b.hp < hp || !b.status.shield || b.status.shield.hp < 100, true); }
{ const [m, a] = setup(1000, 2000); let top = 0; run(m, 1, { u: 1 }); const t = until(m, () => { top = Math.max(top, a.y); return a.y <= 0; }); ok('跳躍最高', top, J * J / 7400, 14); console.log('     滯空', t.toFixed(2), '秒'); }
{ // the whole point of the kit: Q, dash behind, kick back the way you came, follow up
  let win = []; for (let d = 100; d < 1100; d += 10) { const [m, a, b] = setup(500, 500 + d, 4); m.mark(b, 'mark', 3, { by: 0 }); a.energy = 3; tap(m, 'W'); tap(m, 'R'); until(m, () => b.knock, 60); if (!b.knock || b.knock.dir !== -1) continue; const hp = b.hp; tap(m, 'Q'); until(m, () => b.hp < hp, 80); if (b.hp < hp) win.push(d); } ok('Q→W→R→Q2 有可行距離', win.length > 10, true); console.log('     可行距離', win[0], '到', win.at(-1)); }
{ // no infinite with punches and kicks
  let best = 0; for (const seq of ['D', 'F', 'DF', 'FD', 'DDF', 'DFF']) for (const hold of [0, 1]) { const [m, a, b] = setup(1000, 1120); b.hp = 1e6; let i = 0, max = 0; for (let n = 0; n < 900; n++) { const free = !a.act && !m.freeze; const k = free ? seq[i % seq.length] : null; if (k) i++; const was = b.stun; m.step([{ ...noInput(), ...(k && n % 2 ? { [k]: 1 } : {}), r: hold }, noInput()]); max = Math.max(max, b.stunRun = b.stun || m.freeze ? (b.stunRun || 0) + 1 : 0); } best = Math.max(best, max); } ok('拳腳無限連（最長連續受擊秒數，含停頓）', best / 60, 1.4, .3); }
{ // R then Q: how long the press stays good, counted from the kick landing
  let good = 0; for (let w = 0; w < 60; w++) { const [m, a, b] = setup(500, 650); tap(m, 'R'); until(m, () => b.knock); run(m, w); tap(m, 'Q'); let hit = false; for (let i = 0; i < 70 && !hit; i++) { run(m, 1); hit = !!b.status.mark; } if (!hit) break; good++; } ok('R 後按 Q 接得到的秒數', good / 60, .75, .12); }
{ const [m, a] = setup(300, 2300); tap(m, 'Q'); until(m, () => m.shots.length); run(m, 3); const e = a.energy; tap(m, 'Q'); run(m, 8); ok('Q1 飛行中不能再放', a.energy >= e && m.shots.length === 1, true); run(m, 60); tap(m, 'Q'); until(m, () => m.shots.length, 40); ok('飛完就能再放', m.shots.length, 1); }
{ // guarding: away from the attack; low beats standing, jumping beats crouching, R beats both
  const g = (k, keys, more = {}) => { const [m, a, b] = setup(1000, 1150); run(m, 2, {}, keys); run(m, 1, { [k]: 1, ...more }, keys); for (let i = 0; i < 40; i++) m.step([{ ...noInput(), ...(more.d ? { d: 1 } : {}) }, { ...noInput(), ...keys }]); return 1000 - b.hp; };
  const N = lee.normals, back = { r: 1 }, low = { r: 1, d: 1 };
  ok('站防拳', g('D', back), 0); ok('站防腳', g('F', back), 0); ok('蹲防腳', g('F', low), 0); { const [m, a, b] = setup(1000, 1180); run(m, 1, { F: 1 }, back); for (let i = 0; i < 14; i++) m.step([noInput(), { ...noInput(), ...back }]); ok('按住後面會站定防禦，不會退出去', b.block > 0, true); } ok('往前走不會防', g('F', { l: 1 }), N.F.damage); ok('站防擋不住掃腿', g('F', back, { d: 1 }), N.cF.damage); ok('蹲防擋得住掃腿', g('F', low, { d: 1 }), 0); ok('防 E 半傷', g('E', back), 40); ok('防不住 R', g('R', back), 160);
  const air = keys => { const [m, a, b] = setup(1000, 1150); a.y = 150; a.vy = -100; run(m, 1, { F: 1 }, keys); for (let i = 0; i < 30; i++) m.step([noInput(), { ...noInput(), ...keys }]); return 1000 - b.hp; }; ok('站防跳腳', air(back), 0); ok('蹲防擋不住跳腳', air(low), N.jF.damage);
  const [m, a, b] = setup(1000, 1500); for (let i = 0; i < 60; i++) m.step([{ ...noInput(), Q: i === 0 ? 1 : 0 }, { ...noInput(), ...(i > 12 ? back : {}) }]); ok('防 Q1 半傷', 1000 - b.hp, 35); ok('防了還是有標記', !!b.status.mark, true); }
{ const [m, a, b] = setup(1000, 1150); run(m, 1, { D: 1 }); run(m, 2); run(m, 1, { D: 0, F: 1 }); ok('D 接著按 F 變翻滾', a.act?.k, 'roll'); until(m, () => !a.act); ok('翻滾距離', a.x - 1000, lee.moves.roll.range, 2); ok('翻滾穿過對手', a.x > b.x, true); }
{ const [m, a, b] = setup(1000, 1500); tap(m, 'Q'); run(m, 13); run(m, 1, {}, { D: 1, F: 1 }); run(m, 25); ok('翻滾躲掉 Q1', b.hp, 1000); }
{ const [m, a, b] = setup(1000, 1200); run(m, 1, {}, { D: 1, F: 1 }); run(m, 3); tap(m, 'R'); ok('R 抓得到翻滾', a.act?.k, 'R'); }
{ const [m, a] = setup(1000, 2000); run(m, 2, { l: 1 }); run(m, 2); run(m, 1, { l: 1 }); ok('後後變後跳', a.act?.k, 'hop'); until(m, () => !a.act); ok('後跳距離', 1000 - a.x, lee.moves.hop.range + 11, 14); }
{ const [m, a] = setup(500, 2300); run(m, 2, { r: 1 }); run(m, 2); run(m, 5, { r: 1 }); const x = a.x; run(m, 30, { r: 1 }); ok('前前變跑步', (a.x - x) * 2, lee.moves.run.speed, 2); run(m, 1); run(m, 1); ok('放開就停', a.run, 0); }
{ const [m, a, b] = setup(1000, 1120); tap(m, 'D'); until(m, () => b.hp < 1000); tap(m, 'F'); let open = false; until(m, () => { if (!b.stun && !m.freeze && b.hp === 1000 - 28) open = true; return b.hp < 1000 - 28; }, 40); ok('拳接腳是連段', b.hp < 1000 - 28 && !open, true); tap(m, 'E'); let gap = false; const hp = b.hp; until(m, () => { if (!b.stun && !m.freeze && b.hp === hp) gap = true; return b.hp < hp; }, 40); ok('再接 E 還是連段', b.hp < hp && !gap, true); }
{ const D = lee.data.A, all = D.damage + D.blows * D.blowDamage + D.lastDamage; let [m, a, b] = setup(800, 1200); roll(m, '236236', 'D'); until(m, () => b.knock, 200); ok('必殺全中傷害', 1000 - b.hp, all, 1); ok('必殺只花 2.5 格', a.energy > 2.4 && a.energy < 4, true); [m, a, b] = setup(800, 1200); roll(m, '236236', 'D'); for (let i = 0; i < 130; i++) m.step([noInput(), { ...noInput(), r: 1 }]); ok('必殺被防只吃一下', 1000 - b.hp, 20); [m, a, b] = setup(800, 1200, 2); roll(m, '236236', 'D'); ok('不到 2.5 格不能放必殺', a.act?.k !== 'A', true); }
{ // motions, facing both ways and with the sloppy versions a keyboard gives
  const names = { '236P': ['236', 'D'], '236K': ['236', 'F'], '214P': ['214', 'D'], '214K': ['214', 'F'], '623P': ['623', 'D'] };
  for (const [name, [seq, k]] of Object.entries(names)) for (const flip of [0, 1]) { const [m, a] = flip ? setup(2000, 1000) : setup(500, 1500); roll(m, seq, k); ok('搓招 ' + seq + '+' + k + (flip ? '（面左）' : ''), a.act?.m, name); }
  const got = (seq, k, each) => { const [m, a] = setup(500, 1500); roll(m, seq, k, {}, each); return a.act?.k || a.want?.k; };
  ok('少按斜角 ↓→＋拳', got('26', 'D'), '236P'); ok('對空經過斜角 →↘↓↘', got('6323', 'D'), '623P'); ok('往前走再搓波不會變對空', got('6236', 'D'), '236P'); ok('慢慢搓也可以', got('236', 'D', 6), '236P'); ok('必殺用腳也可以', got('236236', 'F'), 'A'); ok('必殺不完美的搓法', got('2626', 'D'), 'A');
  { const [m, a] = setup(500, 1500); run(m, 20, { d: 1 }); run(m, 12, {}); run(m, 6, { r: 1 }); run(m, 1, { r: 1, D: 1 }); ok('蹲完往前走出拳還是拳', a.act?.m, 'D'); }
  { const [m, a] = setup(500, 1500, 2); roll(m, '236236', 'D'); ok('沒滿搓必殺會變 ↓↘→＋拳', a.act?.k, '236P'); ok('而且有提示能量不足', m.events.some(e => e.type === 'deny' && e.k === 'A'), true); }
}
{ // throws and rolling out of a guard
  const back = { r: 1 };
  let [m, a, b] = setup(1000, 1090); run(m, 3, {}, back); run(m, 1, { r: 1, D: 1 }, back); for (let i = 0; i < 60 && !b.knock; i++) run(m, 1, {}, back); ok('摔打得到正在防禦的人', 1000 - b.hp, 110); ok('往前摔', b.knock?.dir, 1);
  [m, a, b] = setup(1000, 1110); run(m, 1, { l: 1, D: 1 }); until(m, () => b.knock, 60); ok('往後摔', b.knock?.dir, -1);
  [m, a, b] = setup(1000, 1110); run(m, 1, { r: 1, D: 1 }); run(m, 6); run(m, 1, {}, { D: 1 }); run(m, 40); ok('馬上按拳可以拆摔', b.hp, 1000);
  [m, a, b] = setup(1000, 1150); run(m, 1, { r: 1, D: 1 }); run(m, 40); ok('太遠就只是出拳', a.hp === 1000 && b.hp, 972);
  [m, a, b] = setup(1000, 1110); b.y = 60; b.vy = 700; run(m, 1, { r: 1, D: 1 }); ok('摔不到跳起來的人', a.act?.k, 'D');
  [m, a, b] = setup(1000, 1150, 3); run(m, 1, { F: 1 }, back); for (let i = 0; i < 30 && !b.block; i++) run(m, 1, {}, back); const e = b.energy; run(m, 6, {}, back); run(m, 1, {}, { ...back, D: 1, F: 1 }); run(m, 2, {}, back); ok('防禦中 D＋F 翻滾脫身', b.act?.k, 'roll'); ok('花 1 格', e - b.energy, 1, .1);
}
{ // what each one does
  const use = (seq, k, gap, other = {}) => { const [m, a, b] = setup(1000, 1000 + gap); roll(m, seq, k, other); return [m, a, b]; };
  let [m, a, b] = use('236', 'D', 380); until(m, () => !a.act); ok('踏步肘擊 380 內打得到', b.hp, 925);
  [m, a, b] = setup(1000, 1150); b.y = 150; b.vy = 300; b.vx = -60; roll(m, '623', 'D', {}, 2); until(m, () => !a.act); ok('升龍肘打得到空中', b.hp < 1000, true);
  [m, a, b] = setup(1000, 1160); run(m, 1, {}, { D: 1 }); roll(m, '623', 'D', {}, 1); until(m, () => !a.act); ok('升龍肘前面無敵', a.hp, 1000);
  [m, a, b] = use('214', 'D', 230); until(m, () => a.act?.met); let gaps = 0; const link = () => { const n = b.hp; tap(m, 'D'); until(m, () => { if (!b.stun && !b.knock && !m.freeze && b.hp === n) gaps++; return b.hp < n; }, 60); }; link(); link(); ok('三連全中', 1000 - b.hp, 40 + Math.round(45 * .9) + 75 * .8, 1); ok('三連中間沒有空隙', gaps, 0); ok('三連最後打飛', !!b.knock, true); until(m, () => !a.act); ok('不會有第四下', a.act, null);
  [m, a, b] = use('214', 'D', 230); until(m, () => !a.act); ok('只搓一次就只有一下', b.hp, 960);
  [m, a, b] = use('214', 'D', 230); until(m, () => a.act?.met); { let h = b.hp; tap(m, 'F'); until(m, () => b.hp < h, 60); ok('三連途中按 F 是挑空踢', a.act?.m, '214X'); run(m, 1, { u: 1 }); until(m, () => a.act?.k === 'chase', 30); ok('按上追上去', a.act?.k, 'chase'); until(m, () => !a.act, 60); ok('追到對手旁邊', Math.abs(a.y - b.y) < 90 && m.gap(a) < 140 && a.y > 170, true); h = b.hp; tap(m, 'D'); until(m, () => b.hp < h, 40); h = b.hp; tap(m, 'F'); until(m, () => b.hp < h, 40); ok('空中拳接腳', !!b.knock && b.hp < h, true); }
  { // the launcher and its chase forgive early, held and late presses
    const go = (waitF, up) => { const [m, a, b] = use('214', 'D', 230); until(m, () => a.act?.met); run(m, waitF); const h = b.hp; tap(m, 'F'); let chased = false; up(m, () => { let n = 0; while (b.hp === h && n++ < 60) run(m, 1); }); for (let i = 0; i < 40; i++) { run(m, 1); chased ||= a.act?.k === 'chase'; } return chased; };
    ok('↑ 跟 F 幾乎一起按也會追', go(6, m => { run(m, 2); run(m, 2, { u: 1 }); }), true); ok('一直按住 ↑ 也會追', go(6, m => { for (let i = 0; i < 40; i++) run(m, 1, { u: 1 }); }), true);
    ok('打中 1.2 秒後才按 ↑ 還追得到', go(6, (m, land) => { land(); run(m, 72); run(m, 2, { u: 1 }); }), true); ok('三連打中 0.6 秒後才按 F 還是挑空', go(36, (m, land) => { land(); run(m, 10); run(m, 2, { u: 1 }); }), true); }
  { const [m, a, b] = setup(1000, 1220); run(m, 1, { u: 1 }); run(m, 22); run(m, 1, { d: 1 }); run(m, 1, { d: 1, F: 1 }); until(m, () => b.hp < 1000, 60); ok('跳起來俯衝打得到站著的人', b.hp, 935); let free = false; until(m, () => (free = !a.act && !!b.stun), 60); ok('打中後先恢復，可以接招', free, true); }
  { const [m, a, b] = setup(1000, 1220); run(m, 1, { u: 1 }); run(m, 22); run(m, 1, { d: 1 }, { r: 1 }); run(m, 1, { d: 1, F: 1 }, { r: 1 }); for (let i = 0; i < 40; i++) run(m, 1, {}, { r: 1 }); ok('俯衝站著防得住', b.hp, 987); }
  { const [m, a] = setup(1000, 2000); tap(m, 'E'); run(m, 3); tap(m, 'E'); run(m, 60); const e = a.energy; ok('連按兩次 E 只放一次', e > 4, true); run(m, 20); tap(m, 'E'); ok('隔一下又能放', a.act?.k, 'E'); }
  { STAGE.apart = 880; const [m, a, b] = setup(600, 1400); run(m, 60, { l: 1 }, { r: 1 }); ok('兩人最遠 880', m.gap(a), 880, .1); STAGE.apart = 2400; }
  const kick = other => { const [m, a, b] = use('214', 'F', 380, other); for (let i = 0; i < 60; i++) m.step([noInput(), { ...noInput(), ...other }]); return 1000 - b.hp; }; ok('下劈蹲防擋不住', kick({ r: 1, d: 1 }), 80); ok('下劈站防擋得住', kick({ r: 1 }), 16);
  [m, a, b] = use('236', 'F', 380); until(m, () => a.act?.m === '236K3' && a.act.hit, 120); ok('騰空三連踢三下全中', 1000 - b.hp, 40 + 36 + 44, 1); ok('兩個人都在高處', a.y > 220 && b.y > 180, true); until(m, () => !a.act); ok('踢完還在空中可以動', a.y > 200, true); run(m, 1, { d: 1 }); run(m, 1, { d: 1, F: 1 }); ok('空中蹲加腳是俯衝', a.act?.k, 'dive'); { const h = b.hp; until(m, () => b.hp < h, 60); ok('俯衝把人砸到地上彈起', b.hp < h && b.knock?.bounce > 0, true); until(m, () => !a.act, 90); ok('落地時人還在彈', !!b.bounce && a.y <= 0, true); }
  [m, a, b] = setup(1000, 1120); tap(m, 'D'); until(m, () => b.hp < 1000); tap(m, 'F'); until(m, () => b.hp < 972); roll(m, '214', 'D', {}, 2); let open = false; const hp = b.hp; until(m, () => { if (!b.stun && !m.freeze && b.hp === hp) open = true; return b.hp < hp; }, 50); ok('拳→腳→三連 是連段', b.hp < hp && !open, true);
  for (const [seq, k] of [['236', 'D'], ['214', 'F']]) { const [m, a, b] = setup(1000, 1180); let on = 0, best = 0; for (let n = 0; n < 12; n++) { roll(m, seq, k, {}, 2); for (let i = 0; i < 26; i++) { run(m, 1); } } for (const e of m.events) if (e.type === 'hit') best = Math.max(best, e.combo); let chain = 0; ok('同一招連搓不會無限連 ' + seq + k, a.chain <= 2, true); }
}
{ // combos: links that must exist, and loops that must not
  const link = (first, then, wait, gap = 130) => { const [m, a, b] = setup(1000, 1000 + gap); first(m); const hp = b.hp; until(m, () => b.hp < hp, 90); let broke = false; const h2 = b.hp; run(m, wait); then(m); for (let i = 0; i < 80 && b.hp === h2; i++) { run(m, 1); if (!m.freeze && b.hp === h2 && !b.stun && !b.knock && !b.bounce) broke = true; } return b.hp < h2 && !broke; };
  const D = m => tap(m, 'D'), F = m => tap(m, 'F'), E = m => tap(m, 'E'), Q = m => tap(m, 'Q'), R = m => tap(m, 'R'), S = (s, k) => m => roll(m, s, k);
  for (const [name, x, y, w, g] of [['拳→腳 慢 0.28 秒按', D, F, 17], ['E→腳', E, F, 20], ['E→Q', E, Q, 15], ['E→R', E, R, 15], ['肘擊→拳', S('236', 'D'), D, 20, 260], ['肘擊→腳', S('236', 'D'), F, 20, 260], ['下劈→腳', S('214', 'F'), F, 20, 260], ['腳→三連', F, S('214', 'D'), 12], ['Q2→腳', m => { m.mark(m.f[1], 'mark', 3, { by: 0 }); Q(m); }, F, 10, 300]]) ok('接得到 ' + name, link(x, y, w, g), true);
  ok('接不到 腳→腳', link(F, F, 0), false);
  { const [m, a, b] = setup(1000, 1230); roll(m, '214', 'D'); until(m, () => a.act?.met); for (let i = 0; i < 2; i++) { const h = b.hp; tap(m, 'D'); until(m, () => b.hp < h, 60); } ok('三連結尾浮在附近', !!b.knock && b.knock.v * b.knock.full / 60 < 100, true); const h = b.hp; run(m, 14); tap(m, 'F'); until(m, () => b.hp < h, 60); ok('浮空追打得到', b.hp < h && b.juggle === 1, true); }
  // Thousands of random strings of moves: no combo may outlast the limit, and the victim always gets up.
  let s = 9, most = 0, lock = 0, hurt = 0; const r = n => (s = s * 16807 % 2147483647) % n, all = [D, F, m => tap(m, 'F', { d: 1 }), E, Q, R, S('236', 'D'), S('236', 'F'), S('214', 'D'), S('214', 'F'), S('623', 'D'), S('252', 'D'), S('236236', 'F'), D, F, m => tap(m, 'D', { u: 1 }), m => run(m, 2, { u: 1 }), m => { run(m, 1, { d: 1 }); tap(m, 'F', { d: 1 }); }, m => run(m, 6, { r: m.f[0].face > 0 ? 1 : 0, l: m.f[0].face < 0 ? 1 : 0 })];
  for (let n = 0; n < 1500; n++) { const [m, a, b] = setup(1000 + (n % 3) * 640, 1130 + (n % 3) * 640); m.opt.freeEnergy = true; b.hp = 1e5; let held = 0, from = 1e5; for (let i = 0; i < 40; i++) { const t0 = m.tick; all[r(all.length)](m); run(m, r(16)); if (b.stun || b.knock || b.bounce || b.down) held += m.tick - t0; else { held = 0; from = b.hp; } if (b.down) { hurt = Math.max(hurt, from - b.hp); from = b.hp; } most = Math.max(most, a.chain); lock = Math.max(lock, held); } }
  ok('亂打 2 萬招，能量無限也打不死人', hurt < 900 && lock < 60 * 12, true); console.log('     最長', most, '下，最久', (lock / 60).toFixed(1), '秒不能動（含停頓），能量無限時最多傷害', hurt);
}
{ // 0.9: the climbing super, the palm push, E from the air, jumping out of a blow
  const D = lee.data.B; let [m, a, b] = setup(1000, 1300); roll(m, '236214', 'F'); ok('下前下後＋腳 是究極必殺', a.act?.k, 'B'); let top = 0, sides = 0, last = 0; until(m, () => { top = Math.max(top, b.y); const s = Math.sign(a.x - b.x); if (a.act?.step === 'dance' && s && s !== last) { sides++; last = s; } return b.bounce; }, 600);
  ok('究極全中傷害', 1000 - b.hp, D.damage + D.blows * D.blowDamage + D.lastDamage, 1); ok('越踢越高', top > 560, true); ok('來回換邊', sides >= D.blows, true); ok('花光 5 格', a.energy < 2, true); until(m, () => !a.act, 200); ok('最後會落地', a.y, 0);
  [m, a, b] = setup(1000, 1300); roll(m, '236214', 'D'); for (let i = 0; i < 200; i++) m.step([noInput(), { ...noInput(), r: 1 }]); ok('究極防得住', 1000 - b.hp, 20);
  [m, a, b] = setup(1000, 1300, 4); roll(m, '236214', 'D'); ok('不滿 5 格會變三連', a.act?.m, '214P');
  for (const x of [100, 2400]) { [m, a, b] = setup(x < 500 ? 380 : 2120, x); roll(m, '236214', 'D'); until(m, () => b.bounce, 700); ok('牆邊也全中', 1000 - b.hp, D.damage + D.blows * D.blowDamage + D.lastDamage, 1); }
  [m, a, b] = setup(1000, 1200); roll(m, '252', 'D'); ok('蹲、放、蹲＋拳 是推掌', a.act?.m, '22P'); until(m, () => b.knock, 60); ok('推掌打得很高', b.knock.lift >= 280 && m.chasable({ ...b, y: 50 }), true);
  [m, a, b] = setup(1000, 2000); run(m, 20, { d: 1 }); run(m, 1, { d: 1, D: 1 }); ok('一直蹲著出拳還是蹲拳', a.act?.m, 'cD');
  [m, a, b] = setup(1000, 1080); run(m, 1, { u: 1 }); run(m, 20); tap(m, 'E'); ok('空中可以放 E', a.act?.k === 'E' && a.act.drop, true); until(m, () => a.y <= 0, 60); run(m, 1); ok('落地才拍出去', b.hp, 920);
  [m, a, b] = setup(1000, 1200); roll(m, '252', 'D'); until(m, () => b.knock, 60); run(m, 1, { u: 1 }); until(m, () => a.act?.k === 'chase', 60); until(m, () => !a.act, 60); tap(m, 'E'); until(m, () => b.bounce, 90); ok('空中 E 把人帶到地上彈起', !!b.bounce, true);
  [m, a, b] = setup(1000, 1130); tap(m, 'F'); until(m, () => b.hp < 1000); run(m, 1, { u: 1 }); until(m, () => a.y > 0, 30); ok('打中後可以馬上跳', a.y > 0 && b.stun > 0, true);
  [m, a, b] = setup(1000, 2000); tap(m, 'F'); run(m, 14); run(m, 1, { u: 1 }); const t = until(m, () => a.y > 0, 60); ok('揮空時先按跳，收招就跳', a.y > 0 && t < .3, true);
  const jump = big => { const [m, a] = setup(1000, 2000); if (big) { run(m, 3, { d: 1 }); run(m, 1); } run(m, 1, { u: 1 }); let h = 0; until(m, () => { h = Math.max(h, a.y); return a.y <= 0; }); return h; }; ok('蹲一下再跳會更高', jump(1) / jump(0), 1.49, .04);
  [m, a, b] = setup(1000, 1100); b.y = 200; b.knock = { dir: 1, v: 0, t: 200, full: 400, y0: 200, lift: 0 }; a.y = 200; a.vy = 300; let n = 0; for (let i = 0; i < 90; i++) { m.step([{ ...noInput(), F: i % 4 < 2 ? 1 : 0 }, noInput()]); n += m.events.filter(e => e.type === 'hit').length; m.events = []; } ok('空中一直按腳最多兩下', n, 2);
  // Mashing punch and kick with no motions must stay a small reward.
  let worst = 0, s = 3; const r = n => (s = s * 16807 % 2147483647) % n; for (let g = 0; g < 1200; g++) { const [m, a, b] = setup(g % 2 ? 1300 : 2330, (g % 2 ? 1300 : 2330) + 105 + r(50)); b.hp = 1e5; let from = 1e5, on = false; const every = 4 + r(16); for (let t = 0; t < 300; t++) { const k = { r: 1 }; if (t % every === 0) k[r(2) ? 'D' : 'F'] = 1; if (g % 3 === 0 && r(24) === 0) k.u = 1; m.step([{ ...noInput(), ...k }, noInput()]); m.events = []; const now = b.stun || b.knock || b.bounce || b.down || m.freeze; if (now) on = true; else if (on) { worst = Math.max(worst, from - b.hp); from = b.hp; on = false; } } } ok('無腦亂按最多傷害不到 200（血量 1500）', worst < 200, true); console.log('     最多', worst);
}
{ // the wall gives an R back, a counter holds longer
  const w = STAGE.width; let [m, a, b] = setup(w - 500, w - 350); tap(m, 'R'); until(m, () => m.events.some(e => e.type === 'wall'), 120); ok('R 踢到牆會彈回來', b.knock?.dir, -1); until(m, () => b.down); ok('彈回後不會飛過頭', b.x > a.x + 60 && b.x < w - 150, true);
  [m, a, b] = setup(1000, 1200); tap(m, 'R'); until(m, () => b.down); ok('沒碰到牆照樣退 560', b.x, 1760, 2);
  const hold = busy => { const [m, a, b] = setup(1000, 1150); if (busy) run(m, 1, {}, { F: 1 }); run(m, 1); tap(m, 'D'); until(m, () => b.hp < 1000); return [b.stun, m.events.find(e => e.type === 'hit').counter]; }; const x = hold(0), y = hold(1); ok('破招有標示', y[1] && !x[1], true); ok('破招硬直變長', y[0] / x[0], RULES.counter, .06);
}
{ // determinism
  const play = () => { const m = new Match([lee, lee]); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; const hold = [noInput(), noInput()]; for (let n = 0; n < 6000; n++) { for (const h of hold) if (r() < .12) { const k = Object.keys(h)[Math.floor(r() * 10)]; h[k] = h[k] ? 0 : 1; } m.step(structuredClone(hold)); m.events = []; } return JSON.stringify([m.f, m.wins, m.round]); }; ok('同樣輸入結果相同', play() === play(), true); }
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
