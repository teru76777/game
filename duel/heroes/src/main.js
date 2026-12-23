import { Match, noInput } from './core/sim.js';
import { STAGE, VERSION } from './core/const.js';
import { lee, tangLee } from './chars/leesin.js';
import { vayne } from './chars/vayne.js';
import { Cpu, drills, levels } from './ai/cpu.js';
import { View, W, H } from './view/view.js';
import { Tuner } from './ui/tuner.js';
import { Rollback, pack } from './net/rollback.js';
import { Room } from './net/room.js';
import { wake, sound } from './view/sfx.js';
import { music, playMusic, stopMusic, toggleMusic } from './view/music.js';

const $ = id => document.getElementById(id), view = new View($('stage'));
const KEY = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyD: 'D', KeyF: 'F', KeyQ: 'Q', KeyW: 'W', KeyE: 'E', KeyR: 'R' };
const held = new Set(), taps = new Set();
let sim, cpu, mode = 'menu', drill = 'stand', level = 1, foeKit = tangLee, slow = false, paused = false, stepOnce = false, last = 0, acc = 0, tuner;

function begin(kind) {
  mode = kind; paused = false; held.clear(); taps.clear(); acc = 0; view.me = 0; $('pause').hidden = false; $('leave').textContent = plain('選單 Esc');
  view.last = [null, null]; view.ghosts = [];
  sim = new Match([lee, foeKit], { training: kind === 'practice', freeEnergy: kind === 'practice' && $('free').checked });
  cpu = new Cpu(1, level, 1 + Math.floor(Math.random() * 1e6));
  $('menu').hidden = true; $('lobby').hidden = true; $('over').hidden = true; $('panel').hidden = kind !== 'practice'; $('bar').hidden = false; $('open').hidden = kind !== 'practice';
  document.body.classList.toggle('wide', kind === 'practice' && !document.body.classList.contains('shut')); $('stage').focus(); wake(); playMusic(); label();
}
function menu() { if (mode === 'net') quitNet(); mode = 'menu'; stopMusic(); view.me = 0; $('menu').hidden = false; $('lobby').hidden = true; $('panel').hidden = true; $('over').hidden = true; $('bar').hidden = true; document.body.classList.remove('wide'); scene(); $('goPractice').focus(); }
// The menu shows the two who are about to fight.
function scene() { view.last = [null, null]; view.ghosts = []; sim = new Match([lee, foeKit], { training: true }); const [a, b] = sim.f; a.x = a.px = 880; b.x = b.px = 1165; }
function label() { $('pause').textContent = plain(paused ? '繼續 P' : '暫停 P'); }
function me() { const o = noInput(); for (const k of held) o[k] = 1; for (const k of taps) o[k] = 1; taps.clear(); return o; }
function them() { if (mode === 'menu') return noInput(); if (mode === 'practice' && drill !== 'cpu') return drills[drill].go(sim); return cpu.think(sim); }

function tick() {
  if (mode === 'net') { const kept = [...taps], news = session.advance(pack(me())); if (news) view.events(sim, news); else for (const k of kept) taps.add(k); room.send(); if (session.over && $('over').hidden) netOver(); return; }
  sim.step([me(), them()]); view.events(sim, sim.events); sim.events.some(e => e.type === 'over') && over(); sim.events = []; }
function over() { $('over').hidden = false; $('who').textContent = sim.winner === 0 ? '你贏了' : '電腦贏了'; $('score').textContent = sim.wins.join(' 比 '); $('again').disabled = false; $('again').textContent = '再打一場'; $('again').focus(); }
// ---- online: both sides run the match, see net/rollback.js ----
let session = null, hero = 0, mineNumbers = null, sure = 0;
const HEROES = [[lee, '小九'], [tangLee, '堂堂']], boxed = /claude/.test(location.hostname);
const room = new Room({
  say(text, code) { $('netSay').textContent = text; $('code').hidden = !code; $('code').textContent = code || ''; $('copyLink').hidden = !code; $('entry').hidden = true; $('stopNet').hidden = false; },
  hello: () => ({ hero, numbers: room.guest ? 0 : tuner.all() }),
  start(theirs) {
    const guest = room.guest, foe = HEROES[theirs.hero === 1 ? 1 : 0][0], own = HEROES[hero][0];
    if (guest) { mineNumbers ||= tuner.all(); tuner.use(theirs.numbers); }          // the host's numbers count
    begin('net'); view.me = guest ? 1 : 0; sim = new Match(guest ? [foe, own] : [own, foe]); view.events(sim, sim.events); sim.events = []; session = new Rollback(sim, view.me); sure = 0;
    $('pause').hidden = true; $('leave').textContent = '離開房間';
  },
  message: () => session?.message() || 0,
  hear(m) { if (session) view.events(sim, session.hear(m)); },
  gone(text) { const was = mode === 'net'; quitNet(); if (was) menu(); lobby(text); },
});
function quitNet() { room.leave(); session = null; if (mineNumbers) { tuner.use(mineNumbers); mineNumbers = null; } }
function lobby(text = '') {
  $('lobby').hidden = false; $('entry').hidden = boxed; $('code').hidden = $('copyLink').hidden = $('stopNet').hidden = true;
  $('netSay').textContent = text || (boxed ? '這個頁面不能連線。連線版還沒開放，先跟電腦或練習場打。' : '一個人開房間，另一個人輸入房號加入。'); if (!boxed) $('host').focus();
}
function netOver() { over(); $('who').textContent = sim.winner === view.me ? '你贏了' : '對手贏了'; }
function rematch() { if (mode !== 'net') return begin('cpu'); room.again(); $('again').disabled = true; $('again').textContent = '等對手按…'; }
function leaveNet() { if (mode !== 'net' || performance.now() - sure < 2500 || !$('over').hidden) return menu(); sure = performance.now(); $('leave').textContent = '再按一次離開'; setTimeout(() => { if (mode === 'net') $('leave').textContent = '離開房間'; }, 2500); }
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  const rate = slow && mode !== 'net' ? 0.3 : sim.phase === 'end' && sim.phaseT < 50 && view.say?.s === 'K.O.' ? 0.45 : 1;
  if (stepOnce) { stepOnce = false; tick(); acc = 0; } else if (!paused && mode !== 'over') { acc += dt * rate; let n = 0; while (acc >= 1 / 60 && n++ < 6) { tick(); acc -= 1 / 60; } if (n > 6) acc = 0; }
  view.draw(sim, paused ? 1 : Math.min(1, acc * 60), paused ? 0 : dt * rate, { quiet: mode === 'menu', foe: mode === 'cpu' ? '電腦 ' + levels[level] : mode === 'practice' ? drill === 'cpu' ? '電腦 ' + levels[level] : drills[drill].name : mode === 'net' ? '對手' + (room.rtt === null ? '' : '　延遲 ' + Math.round(room.rtt / 2) + ' ms') : '', wait: mode !== 'net' ? '' : session.torn ? '兩邊畫面不同步了，請重開一場' : session.stuck > 30 ? '等待對手的訊號…' : '' });
  buttons(); if (mode === 'net' && !$('over').hidden && room.asked && !$('again').disabled) $('again').textContent = '對手想再打一場';
}

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const typing = e.target.matches?.('input[type=number],#pin');
  if (typing) { if (e.target.id === 'pin') { if (e.code === 'Enter') $('join').click(); else if (e.code === 'Escape') menu(); return; } if (e.code === 'Enter' || e.code === 'Escape') { e.target.blur(); $('stage').focus(); } return; }
  const k = KEY[e.code];
  if (k && mode !== 'menu' && $('over').hidden) { e.preventDefault(); if (!e.repeat) { held.add(k); taps.add(k); } wake(); return; }
  if (e.repeat) return;
  const hot = { KeyH: () => $('boxes').click(), KeyG: () => $('ranges').click(), KeyT: () => $('place').click(), KeyP: () => { if (mode !== 'net') $('pause').click(); }, Period: () => { if (paused) stepOnce = true; }, Escape: leaveNet, KeyN: () => $('open').click() }[e.code];
  if (hot && mode !== 'menu') { e.preventDefault(); hot(); } else if (e.code === 'Escape' && !$('lobby').hidden) { quitNet(); menu(); }
});
addEventListener('keyup', e => { const k = KEY[e.code]; if (k) held.delete(k); });
document.addEventListener('visibilitychange', () => { if (document.hidden) stopMusic(true); else if (mode !== 'menu') playMusic(); });
addEventListener('blur', () => { held.clear(); if (mode === 'cpu' && !paused) { paused = true; label(); } });

$('goPractice').onclick = () => begin('practice'); $('goCpu').onclick = () => begin('cpu'); $('again').onclick = rematch; $('home').onclick = menu; $('leave').onclick = leaveNet;
$('goNet').onclick = () => lobby(); $('host').onclick = () => { wake(); room.enter(''); }; $('stopNet').onclick = () => { room.leave(); lobby(); }; $('backNet').onclick = () => { quitNet(); menu(); };
$('join').onclick = () => { const c = $('pin').value.trim(); if (!/^\d{6}$/.test(c)) { $('netSay').textContent = '房號是六個數字'; $('pin').focus(); return; } wake(); room.enter(c); };
$('pin').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); };
$('copyLink').onclick = async () => { const t = '來打一場，房號 ' + room.code + '\n' + location.href.split('#')[0] + '#' + room.code; try { await navigator.clipboard.writeText(t); $('copyLink').textContent = '已複製'; } catch { $('copyLink').textContent = '複製失敗，請直接念房號'; } setTimeout(() => { $('copyLink').textContent = '複製邀請'; }, 1800); };
HEROES.forEach(([, name], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', i === hero); b.onclick = () => { hero = i; [...$('hero').children].forEach((x, j) => x.setAttribute('aria-pressed', j === i)); }; $('hero').append(b); });
addEventListener('pagehide', () => room.leave());
$('pause').onclick = () => { paused = !paused; label(); $('stage').focus(); };
$('mute').onclick = () => { sound.on = !sound.on; $('mute').textContent = sound.on ? '音效 開' : '音效 關'; $('stage').focus(); };
const tune = () => { $('music').textContent = music.on ? '音樂 開' : '音樂 關'; }; tune();
$('music').onclick = () => { wake(); toggleMusic(); tune(); $('stage').focus(); };
$('open').onclick = () => { const shut = document.body.classList.toggle('shut'); document.body.classList.toggle('wide', !shut); $('open').textContent = plain(shut ? '數值 N' : '收起 N'); $('stage').focus(); };
$('boxes').onchange = e => { view.show.boxes = e.target.checked; $('stage').focus(); }; $('ranges').onchange = e => { view.show.ranges = e.target.checked; $('stage').focus(); };
$('free').onchange = e => { sim.opt.freeEnergy = e.target.checked; $('stage').focus(); }; $('slow').onchange = e => { slow = e.target.checked; $('stage').focus(); };
$('place').onclick = () => { begin('practice'); $('gapSet').onchange({ target: $('gapSet') }); };
$('gapSet').onchange = e => { const g = Math.max(80, Math.min(STAGE.apart, +e.target.value || 440)), [a, b] = sim.f; const mid = STAGE.width / 2; a.x = mid - g / 2; b.x = mid + g / 2; a.y = b.y = 0; for (const f of sim.f) { f.act = f.knock = f.bounce = null; f.stun = f.down = f.block = f.run = 0; f.vx = f.vy = 0; f.px = f.x; f.status = {}; } };
for (const [k, d] of [...Object.entries(drills), ['cpu', { name: '電腦' }]]) $('drill').append(new Option(d.name, k)); $('drill').onchange = e => { drill = e.target.value; $('stage').focus(); };
levels.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', i === level); b.onclick = () => { level = i; [...$('level').children].forEach((x, j) => x.setAttribute('aria-pressed', j === i)); }; $('level').append(b); });
const foes = [[tangLee, '堂堂（借用李星技能）'], [lee, '小九（同角色）'], [vayne, '堂堂（汎，還沒有技能）']];
for (const [k, name] of foes) { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', k === foeKit); b.onclick = () => { foeKit = k; [...$('foe').children].forEach(x => x.setAttribute('aria-pressed', x === b)); scene(); }; $('foe').append(b); }
$('copy').onclick = async () => { const t = tuner.text(); try { await navigator.clipboard.writeText(t); $('copy').textContent = '已複製'; } catch { $('dump').hidden = false; $('dump').value = t; $('dump').select(); } setTimeout(() => { $('copy').textContent = '複製全部數值'; }, 1500); };
$('reset').onclick = () => tuner.reset();
// ---- touch: a stick and buttons that need no motions ----
function touchOn() { if (document.body.classList.contains('touch')) return; document.body.classList.add('touch', 'shut'); document.body.classList.remove('wide'); $('touch').hidden = false; view.touch = true; $('open').textContent = '數值 N'; $('ranges').checked = view.show.ranges = false; for (const id of ['pause', 'open', 'leave']) $(id).textContent = plain($(id).textContent); }
const plain = s => document.body.classList.contains('touch') ? s.replace(/ (Esc|[A-Z])$/, '') : s;
if (matchMedia('(pointer:coarse)').matches) touchOn(); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchOn(); }, true);
document.querySelectorAll('[data-key]').forEach(b => { const ks = [...b.dataset.key], up = () => { ks.forEach(k => held.delete(k)); b.classList.remove('on'); }; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} ks.forEach(k => { held.add(k); taps.add(k); }); b.classList.add('on'); wake(); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; b.oncontextmenu = e => e.preventDefault(); });
{ // eight directions; sideways gets a little more room than the diagonals, so walking does not turn into crouching
  const pad = $('stick'), knob = pad.querySelector('i'); let id = null;
  const set = dirs => { for (const k of 'lrud') { if (dirs.includes(k)) { if (!held.has(k)) { held.add(k); taps.add(k); } } else held.delete(k); } };
  const at = e => { const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left) / R - 1, y = (e.clientY - r.top) / R - 1; const d = Math.hypot(x, y), a = Math.atan2(-y, x) * 180 / Math.PI, s = Math.min(1, 0.72 / (d || 1)); knob.style.transform = `translate(${x * s * R * 0.72}px,${y * s * R * 0.72}px)`; if (d < 0.26) return set(''); const v = Math.abs(a), side = v < 30 ? 'r' : v > 150 ? 'l' : v < 62 ? 'r' : v > 118 ? 'l' : '', tall = v < 30 || v > 150 ? '' : a > 0 ? 'u' : 'd'; set(side + tall); };
  const off = e => { if (e.pointerId !== id) return; id = null; set(''); knob.style.transform = ''; pad.classList.remove('on'); };
  pad.onpointerdown = e => { e.preventDefault(); id = e.pointerId; try { pad.setPointerCapture(id); } catch {} pad.classList.add('on'); wake(); at(e); }; pad.onpointermove = e => { if (e.pointerId === id) at(e); }; pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = off; pad.oncontextmenu = e => e.preventDefault();
}
// The buttons say what they would do now, and go dim when they cannot.
const slots = [...document.querySelectorAll('#acts [data-key]')].map(b => [b.dataset.key, b, b.querySelector('small')]);
function buttons() {
  if (!view.touch || mode === 'menu') return; if (document.body.classList.contains('cine') !== view.cine) document.body.classList.toggle('cine', view.cine); const f = sim.f[view.me], kit = sim.def(f);
  for (const [k, b, t] of slots) { const s = kit.skills[k], cost = s ? s.cost(f, sim) : 0, no = 'QWERAB'.includes(k) && (!s || f.energy + 1e-6 < cost || !!f.relock[k]); if (b.classList.contains('dry') !== no) b.classList.toggle('dry', no); if (k === 'S') { const n = sim.easy(f, f.in || {}), hot = n.k === 'chase'; if (t.textContent !== n.label) t.textContent = n.label; if (b.classList.contains('hot') !== hot) b.classList.toggle('hot', hot); } if (k === 'Q') { const n = sim.foe(f).status.mark?.by === f.i ? '追擊' : '氣波'; if (t.textContent !== n) t.textContent = n; } }
}

$('ver').textContent = VERSION; tuner = new Tuner($('numbers'), lee);
scene();
view.load([lee.model, tangLee.model]).then(() => { $('loading').hidden = true; menu(); if (/^#\d{6}$/.test(location.hash)) { lobby('有人邀你對打，選好角色後按「加入」。'); $('pin').value = location.hash.slice(1); $('join').focus(); } requestAnimationFrame(t => { last = t; frame(t); }); }).catch(e => { $('loading').textContent = '圖片載入失敗，請重新整理。' + e.message; });
window.__heroes = { get sim() { return sim; }, get session() { return session; }, room, view, begin, tick, lee, set(o) { if ('paused' in o) paused = o.paused; if ('drill' in o) drill = o.drill; if ('level' in o) level = o.level; } };
