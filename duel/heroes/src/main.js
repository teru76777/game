import { Match, noInput } from './core/sim.js';
import { STAGE } from './core/const.js';
import { lee, tangLee } from './chars/leesin.js';
import { vayne } from './chars/vayne.js';
import { Cpu, drills, levels } from './ai/cpu.js';
import { View, W, H } from './view/view.js';
import { Tuner } from './ui/tuner.js';
import { wake, sound } from './view/sfx.js';
import { music, playMusic, stopMusic, toggleMusic } from './view/music.js';

const $ = id => document.getElementById(id), view = new View($('stage'));
const KEY = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyD: 'D', KeyF: 'F', KeyQ: 'Q', KeyW: 'W', KeyE: 'E', KeyR: 'R' };
const held = new Set(), taps = new Set();
let sim, cpu, mode = 'menu', drill = 'stand', level = 1, foeKit = tangLee, slow = false, paused = false, stepOnce = false, last = 0, acc = 0, tuner;

function begin(kind) {
  mode = kind; paused = false; held.clear(); taps.clear(); acc = 0;
  sim = new Match([lee, foeKit], { training: kind === 'practice', freeEnergy: kind === 'practice' && $('free').checked });
  cpu = new Cpu(1, level, 1 + Math.floor(Math.random() * 1e6));
  $('menu').hidden = true; $('over').hidden = true; $('panel').hidden = kind !== 'practice'; $('bar').hidden = false; $('open').hidden = kind !== 'practice';
  document.body.classList.toggle('wide', kind === 'practice' && !document.body.classList.contains('shut')); $('stage').focus(); wake(); playMusic(); label();
}
function menu() { mode = 'menu'; stopMusic(); $('menu').hidden = false; $('panel').hidden = true; $('over').hidden = true; $('bar').hidden = true; document.body.classList.remove('wide'); scene(); $('goPractice').focus(); }
// The menu shows the two who are about to fight.
function scene() { sim = new Match([lee, foeKit], { training: true }); const [a, b] = sim.f; a.x = a.px = 880; b.x = b.px = 1165; }
function label() { $('pause').textContent = paused ? '繼續 P' : '暫停 P'; }
function me() { const o = noInput(); for (const k of held) o[k] = 1; for (const k of taps) o[k] = 1; taps.clear(); return o; }
function them() { if (mode === 'menu') return noInput(); if (mode === 'practice' && drill !== 'cpu') return drills[drill].go(sim); return cpu.think(sim); }

function tick() { sim.step([me(), them()]); view.events(sim, sim.events); sim.events.some(e => e.type === 'over') && over(); sim.events = []; }
function over() { $('over').hidden = false; $('who').textContent = sim.winner === 0 ? '你贏了' : '電腦贏了'; $('score').textContent = sim.wins.join(' 比 '); $('again').focus(); }
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  const rate = slow ? 0.3 : sim.phase === 'end' && sim.phaseT < 50 && view.say?.s === 'K.O.' ? 0.45 : 1;
  if (stepOnce) { stepOnce = false; tick(); acc = 0; } else if (!paused && mode !== 'over') { acc += dt * rate; let n = 0; while (acc >= 1 / 60 && n++ < 6) { tick(); acc -= 1 / 60; } if (n > 6) acc = 0; }
  view.draw(sim, paused ? 1 : Math.min(1, acc * 60), paused ? 0 : dt * rate, { quiet: mode === 'menu', foe: mode === 'cpu' ? '電腦 ' + levels[level] : mode === 'practice' ? drill === 'cpu' ? '電腦 ' + levels[level] : drills[drill].name : '' });
}

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const typing = e.target.matches?.('input[type=number]');
  if (typing) { if (e.code === 'Enter' || e.code === 'Escape') { e.target.blur(); $('stage').focus(); } return; }
  const k = KEY[e.code];
  if (k && mode !== 'menu' && $('over').hidden) { e.preventDefault(); if (!e.repeat) { held.add(k); taps.add(k); } wake(); return; }
  if (e.repeat) return;
  const hot = { KeyH: () => $('boxes').click(), KeyG: () => $('ranges').click(), KeyT: () => $('place').click(), KeyP: () => $('pause').click(), Period: () => { if (paused) stepOnce = true; }, Escape: menu, KeyN: () => $('open').click() }[e.code];
  if (hot && mode !== 'menu') { e.preventDefault(); hot(); }
});
addEventListener('keyup', e => { const k = KEY[e.code]; if (k) held.delete(k); });
document.addEventListener('visibilitychange', () => { if (document.hidden) stopMusic(true); else if (mode !== 'menu') playMusic(); });
addEventListener('blur', () => { held.clear(); if (mode === 'cpu' && !paused) { paused = true; label(); } });

$('goPractice').onclick = () => begin('practice'); $('goCpu').onclick = () => begin('cpu'); $('again').onclick = () => begin('cpu'); $('home').onclick = menu; $('leave').onclick = menu;
$('pause').onclick = () => { paused = !paused; label(); $('stage').focus(); };
$('mute').onclick = () => { sound.on = !sound.on; $('mute').textContent = sound.on ? '音效 開' : '音效 關'; $('stage').focus(); };
const tune = () => { $('music').textContent = music.on ? '音樂 開' : '音樂 關'; }; tune();
$('music').onclick = () => { wake(); toggleMusic(); tune(); $('stage').focus(); };
$('open').onclick = () => { const shut = document.body.classList.toggle('shut'); document.body.classList.toggle('wide', !shut); $('open').textContent = shut ? '數值 N' : '收起 N'; $('stage').focus(); };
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
document.querySelectorAll('[data-key]').forEach(b => { const k = b.dataset.key, up = () => held.delete(k); b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); held.add(k); taps.add(k); wake(); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; b.oncontextmenu = e => e.preventDefault(); });

tuner = new Tuner($('numbers'), lee);
scene();
view.load([lee.model, tangLee.model]).then(() => { $('loading').hidden = true; menu(); requestAnimationFrame(t => { last = t; frame(t); }); }).catch(e => { $('loading').textContent = '圖片載入失敗，請重新整理。' + e.message; });
window.__heroes = { get sim() { return sim; }, view, begin, tick, lee, set(o) { if ('paused' in o) paused = o.paused; if ('drill' in o) drill = o.drill; if ('level' in o) level = o.level; } };
