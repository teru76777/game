import { Match, noInput } from './core/sim.js';
import { VERSION } from './core/const.js';
import { lee } from './chars/leesin.js';
import { van } from './chars/van.js';
import { drills, levels, player } from './ai/cpu.js';
import { View } from './view/view.js';
import { Rollback, pack } from './net/rollback.js';
import { Room } from './net/room.js';
import { wake, sound } from './view/sfx.js';
import { SONGS, music, playMusic, stopMusic, setSong } from './view/music.js';
import * as LEE from './ui/lessons.js';
import * as VAN from './ui/lessons-van.js';
import { Coach, place } from './ui/coach.js';
import { attack, skill, big, five, names } from './ui/simple.js';

const $ = id => document.getElementById(id), view = new View($('stage')), make = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; if (tag === 'button') e.type = 'button'; return e; };
const KEY = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyD: 'D', KeyF: 'F', KeyQ: 'Q', KeyW: 'W', KeyE: 'E', KeyR: 'R' };
const HEROES = [{ kit: lee, name: '小九', line: '李星的招式', book: LEE }, { kit: van, name: '堂堂', line: '汎的招式', book: VAN }];
const MODES = [{ id: 'cpu', name: '對打電腦', go: '開打' }, { id: 'watch', name: '看電腦對打', go: '開始看' }, { id: 'practice', name: '練習與教學', go: '進練習場' }, { id: 'net', name: '連線對戰', go: '找對手' }];
// What was picked last time.
const saved = (() => { try { return JSON.parse(localStorage.getItem('heroes.picks')) || {}; } catch { return {}; } })(), ok = (v, n, d) => Number.isInteger(v) && v >= 0 && v < n ? v : d;
const picks = { mode: ok(saved.mode, 4, 0), hero: [ok(saved.hero?.[0], 2, 0), ok(saved.hero?.[1], 2, 1)], level: [ok(saved.level?.[0], levels.length, 2), ok(saved.level?.[1], levels.length, 1)] };
const keep = () => { try { localStorage.setItem('heroes.picks', JSON.stringify(picks)); } catch {} };
// The lessons and the move list of whoever is on your side.
const ours = () => HEROES[picks.hero[0]];
const held = new Set(), taps = new Set(), coach = new Coach();
let sim, brains = [], mode = 'menu', drill = 'stand', slow = false, paused = false, last = 0, acc = 0;
const touching = () => document.body.classList.contains('touch'), plain = s => touching() ? s.replace(/ (Esc|Tab|Enter|[A-Z])$/, '') : s, focus = () => $('stage').focus({ preventScroll: true });

// ---- starting and leaving a fight ----
function begin(kind) {
  mode = kind; paused = false; held.clear(); taps.clear(); acc = 0; view.me = kind === 'watch' ? -1 : 0; view.last = [null, null]; view.ghosts = []; view.fx = []; view.comboSay = null;
  sim = new Match(picks.hero.map(h => HEROES[h].kit), { training: kind === 'practice', freeEnergy: kind === 'practice' && !!$('free').value });
  const seed = () => 1 + Math.floor(Math.random() * 1e6); brains = [kind === 'watch' ? player(0, picks.level[0], seed()) : null, kind === 'cpu' || kind === 'watch' ? player(1, picks.level[1], seed()) : drill.startsWith('cpu') ? player(1, +drill.slice(3), seed()) : null];
  view.dress(sim); for (const id of ['menu', 'lobby', 'over', 'pages']) $(id).hidden = true;
  const teach = kind === 'practice'; $('panel').hidden = !teach; $('bar').hidden = false; $('open').hidden = !teach; $('pause').hidden = kind === 'net'; $('leave').textContent = kind === 'net' ? '離開房間' : plain('選單 Esc');
  document.body.classList.toggle('wide', teach && !document.body.classList.contains('shut')); if (teach) { shelf(); place(sim, coach.lesson.gap || 300, coach.lesson.wall); }
  focus(); wake(); playMusic(true).then(label); label();
}
function menu() {
  if (mode === 'net') quitNet(); mode = 'menu'; stopMusic(); view.me = 0; paused = false; coach.demo = null; $('menu').hidden = false; for (const id of ['lobby', 'panel', 'over', 'bar', 'pages']) $(id).hidden = true;
  document.body.classList.remove('wide'); scene(); draw(); $('go').focus({ preventScroll: true });
}
// The menu shows the two who are about to fight.
function scene() { view.last = [null, null]; view.ghosts = []; view.fx = []; sim = new Match(picks.hero.map(h => HEROES[h].kit), { training: true }); view.dress(sim); const [a, b] = sim.f; a.x = a.px = 510; b.x = b.px = 1090; }
function label() { $('pause').textContent = plain(paused ? '繼續 P' : '暫停 P'); const s = SONGS.find(o => o.id === music.song); $('tune').textContent = (touching() ? '♪ ' : '音樂 ') + s.name; document.querySelectorAll('.songName').forEach(e => { e.textContent = s.name + (s.style ? '・' + s.style : ''); }); }
function pause(v = !paused) { if (mode === 'net' || mode === 'menu') return; paused = v; label(); }
function me(peek) { const o = noInput(); for (const k of held) o[k] = 1; for (const k of taps) o[k] = 1; if (!peek) taps.clear(); return o; }
const name = i => mode === 'watch' ? '電腦 ' + levels[picks.level[i]] : i === view.me ? '你' : mode === 'cpu' ? '電腦 ' + levels[picks.level[1]] : mode === 'practice' ? (drill.startsWith('cpu') ? '電腦 ' + levels[+drill.slice(3)] : drills[drill].name) : mode === 'net' ? '對手' + (room.rtt === null ? '' : '　延遲 ' + Math.round(room.rtt / 2) + ' ms') : '';

function tick() {
  if (mode === 'net') { const kept = [...taps], news = session.advance(pack(me())); if (news) view.events(sim, news); else for (const k of kept) taps.add(k); room.send(); if (session.over && $('over').hidden) over(); return; }
  const mine = me(), shown = mode === 'practice' && coach.keys(), a = shown || (brains[0] ? brains[0].think(sim) : mode === 'menu' ? noInput() : mine), b = mode === 'menu' || shown ? noInput() : brains[1] ? brains[1].think(sim) : drills[drill].go(sim);
  sim.step([a, b]); view.events(sim, sim.events); if (mode === 'practice') coach.watch(sim, sim.events); const done = sim.events.some(e => e.type === 'over'); sim.events = []; if (done) over();
}
function over() {
  const w = sim.winner; $('over').hidden = false; $('who').textContent = mode === 'watch' ? sim.def(sim.f[w]).name + '（' + levels[picks.level[w]] + '）贏了' : w === view.me ? '你贏了' : mode === 'net' ? '對手贏了' : '電腦贏了';
  $('score').textContent = sim.wins.join(' 比 '); $('again').disabled = false; $('again').textContent = mode === 'watch' ? '再看一場' : '再打一場'; $('again').focus();
}
function rematch() { if (mode !== 'net') return begin(mode); room.again(); $('again').disabled = true; $('again').textContent = '等對手按…'; }

// ---- online: both sides run the match, see net/rollback.js ----
let session = null, sure = 0;
const boxed = /claude/.test(location.hostname);
const room = new Room({
  say(text, code) { $('netSay').textContent = text; $('code').hidden = !code; $('code').textContent = code || ''; $('copyLink').hidden = !code; $('entry').hidden = true; $('stopNet').hidden = false; },
  hello: () => ({ hero: picks.hero[0] }),
  start(theirs) {
    const guest = room.guest, foe = HEROES[theirs.hero === 1 ? 1 : 0].kit, own = HEROES[picks.hero[0]].kit;
    begin('net'); view.me = guest ? 1 : 0; sim = new Match(guest ? [foe, own] : [own, foe]); view.dress(sim); view.events(sim, sim.events); sim.events = []; session = new Rollback(sim, view.me); sure = 0;
  },
  message: () => session?.message() || 0,
  hear(m) { if (session) view.events(sim, session.hear(m)); },
  gone(text) { const was = mode === 'net'; quitNet(); if (was) menu(); lobby(text); },
});
function quitNet() { room.leave(); session = null; }
function lobby(text = '') {
  $('lobby').hidden = false; $('entry').hidden = boxed; $('code').hidden = $('copyLink').hidden = $('stopNet').hidden = true; $('mine').textContent = '你用' + HEROES[picks.hero[0]].name;
  $('netSay').textContent = text || (boxed ? '這個頁面不能連線。連線版還沒開放，先跟電腦打，或進練習場。' : '一個人開房間，另一個人輸入房號加入。'); (boxed ? $('backNet') : $('host')).focus();
}
function leave() { if (mode !== 'net' || performance.now() - sure < 2500 || !$('over').hidden) return menu(); sure = performance.now(); $('leave').textContent = '再按一次離開'; setTimeout(() => { if (mode === 'net') $('leave').textContent = '離開房間'; }, 2500); }

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  const rate = slow && mode === 'practice' ? 0.35 : sim.phase === 'end' && sim.phaseT < 50 && view.say?.s === 'K.O.' ? 0.45 : 1;
  if (!paused) { acc += dt * rate; let n = 0; while (acc >= 1 / 60 && n++ < 6) { tick(); acc -= 1 / 60; } if (n > 6) acc = 0; }
  view.draw(sim, paused ? 1 : Math.min(1, acc * 60), paused ? 0 : dt * rate, { quiet: mode === 'menu', names: [name(0), name(1)], lesson: mode === 'practice' && !tall() && coach, low: mode === 'practice', wait: mode !== 'net' ? '' : session.torn ? '兩邊畫面不同步了，請重開一場' : session.stuck > 30 ? '等待對手的訊號…' : '' });
  steps(); buttons(); if (mode === 'net' && !$('over').hidden && room.asked && !$('again').disabled) $('again').textContent = '對手想再打一場';
}

// Held upright the picture is small, so the steps of the lesson stand under it, large enough to read.
const tall = () => touching() && matchMedia('(orientation:portrait)').matches; let drawn = '';
function steps() {
  const on = mode === 'practice' && tall() && !!coach.lesson, key = on ? [simple, coach.lesson.name, coach.at, coach.say, !!coach.demo, coach.done].join() : ''; if (key === drawn) return; drawn = key; $('steps').hidden = !on; if (!on) return;
  const l = coach.lesson, list = [].concat(pads(l.pad, 5)), head = make('p', coach.say || l.name + (coach.demo ? '　示範中' : coach.done ? '　成功 ' + coach.done + ' 次' : '')); if (coach.say) head.className = coach.say[0] === '成' ? 'good' : coach.say[0] === '示' ? '' : 'bad';
  $('steps').replaceChildren(head, ...list.map((s, i) => make('li', s, i < coach.at ? 'did' : i === coach.at ? 'next' : '')));
}
// ---- the menu ----
function face(kit) { const c = make('canvas'), m = kit.model, [n, x, y, s] = m.face, r = m.frames[n].r; c.width = c.height = 96; c.getContext('2d').drawImage(view.img[m.art[0]], r[0] + x, r[1] + y, s, s, 0, 0, 96, 96); return c; }
const press = (box, i) => [...box.children].forEach((b, j) => b.setAttribute('aria-pressed', j === i));
function draw() {
  const m = MODES[picks.mode].id; press($('modes'), picks.mode); $('go').textContent = MODES[picks.mode].go; $('menu').dataset.mode = m;
  for (const s of [0, 1]) {
    const p = $('pick' + s), h = HEROES[picks.hero[s]], cpu = m === 'watch' || m === 'cpu' && s; p.hidden = m === 'net' && s === 1;
    p.querySelector('.tag').textContent = cpu ? '電腦' : s ? '對手' : '你'; p.querySelector('strong').textContent = h.name; p.querySelector('em').textContent = h.line; press(p.querySelector('.faces'), picks.hero[s]); const l = p.querySelector('.levels'); l.hidden = !cpu; press(l, picks.level[s]);
  }
  label(); keep();
}
function build() {
  MODES.forEach((m, i) => { const b = make('button', m.name); b.onclick = () => { picks.mode = i; draw(); }; $('modes').append(b); });
  for (const s of [0, 1]) {
    const p = $('pick' + s); HEROES.forEach((h, i) => { const b = make('button'); b.append(face(h.kit), make('span', h.name)); b.onclick = () => { picks.hero[s] = i; scene(); draw(); }; p.querySelector('.faces').append(b); });
    levels.forEach((n, i) => { const b = make('button', n); b.onclick = () => { picks.level[s] = i; draw(); }; p.querySelector('.levels').append(b); });
  }
  const step = d => { const i = SONGS.findIndex(o => o.id === music.song); setSong(SONGS[(i + d + SONGS.length) % SONGS.length].id); label(); };
  document.querySelector('.song .prev').onclick = () => { wake(); step(-1); }; document.querySelector('.song .next').onclick = () => { wake(); step(1); }; $('tune').onclick = () => { wake(); step(1); focus(); };
  for (const [k, d] of Object.entries(drills)) $('drill').append(new Option(d.name, k)); levels.forEach((n, i) => $('drill').append(new Option('電腦 ' + n, 'cpu' + i)));
}
// The practice list of the chosen character; made anew when another one is picked.
let shown = null;
function shelf() {
  const L = ours().book; if (shown === L && coach.lesson) return; shown = L; for (const id of ['combos', 'singles', 'basics']) $(id).replaceChildren();
  for (const [box, list] of [['combos', L.COMBOS], ['singles', L.MOVES]]) for (const l of list) { const b = make('button'); l.b = b; b.append(make('b', l.name)); if (l.steps) b.append(make('small', `${l.rank}　${l.hits} 下　${l.cost ? l.cost + ' 格' : '不花能量'}`)); b.append(make('span', '')); b.append(make('i', l.note)); b.onclick = () => { choose(l); place(sim, l.gap || 300, l.wall); if (touching()) shut(true); focus(); }; $(box).append(b); }
  for (const l of L.BASICS) { const r = make('div'); r.append(make('b', l[0])); if (l[3]) r.append(make('small', l[3])); r.append(make('span', ''), make('i', l[4])); $('basics').append(r); }
  choose(L.COMBOS[0]);
}
const pads = (list, energy = 0) => simple ? [].concat(list).map(s => five(s, energy)) : list;
const text = l => touching() ? pads(l.pad, 5) : l.key, line = l => Array.isArray(text(l)) ? text(l).join('　') : text(l);
function words() { const L = shown; if (!L) return; for (const l of [...L.COMBOS, ...L.MOVES]) l.b.querySelector('span').textContent = line(l); [...$('basics').children].forEach((r, i) => { r.querySelector('span').textContent = (touching() ? pads(L.BASICS[i][2]) : L.BASICS[i][1]).join('　'); }); }
function choose(l) { coach.pick(l); for (const o of [...shown.COMBOS, ...shown.MOVES]) o.b.setAttribute('aria-pressed', o === l); words(); }
function shut(v = !document.body.classList.contains('shut')) { document.body.classList.toggle('shut', v); document.body.classList.toggle('wide', !v && mode === 'practice'); focus(); }
function demo() { if (mode !== 'practice') return; paused = false; label(); coach.play(sim); if (touching()) shut(true); focus(); }

// ---- the book: one page over anything, and the fight waits while it is read ----
function fill() {
  // Left and right as they stand on the street: the moves in rows, the things everybody can do packed underneath.
  const keysOf = (k, pad) => (touching() ? pads(pad) : k).map(s => make('kbd', s)), row = ([n, k, pad, cost]) => { const r = make('div'), dd = make('dd'); dd.append(...keysOf(k, pad)); if (cost) dd.append(make('small', cost)); r.append(make('dt', n), dd); return r; };
  $('page').replaceChildren(...sim.f.map(f => {
    const h = HEROES.find(o => o.kit === sim.def(f)) || HEROES[0], box = make('section'), head = make('h3', h.name), dl = make('dl'), low = make('dl'); low.className = 'base';
    head.append(make('b', h.line.replace('的招式', '')), make('small', mode === 'menu' ? ['左邊', '右邊'][f.i] : ['左邊', '右邊'][f.i] + '　' + name(f.i))); dl.append(...h.book.BOOK.map(row)); low.append(...h.book.BASICS.filter(([n, , pad]) => !(touching() && pad.join() === n)).map(row));
    box.className = f.i ? 'red' : 'blue'; box.append(head, dl, low); return box;
  })); $('page').scrollTop = 0;
}
let wasPaused = false;
function read(on = $('pages').hidden) { if (on === !$('pages').hidden || mode === 'net' && on && !$('over').hidden) return; $('pages').hidden = !on; if (on) { wasPaused = paused; pause(true); fill(); $('shut').focus(); } else { pause(wasPaused); if (mode === 'menu') $('book').focus(); else focus(); } }

// ---- keys ----
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!$('pages').hidden) { if (['Escape', 'Tab', 'KeyM'].includes(e.code)) { e.preventDefault(); read(false); } return; }
  if (e.target.id === 'pin') { if (e.code === 'Enter') $('join').click(); else if (e.code === 'Escape') menu(); return; }
  const fight = mode !== 'menu' && $('over').hidden, k = KEY[e.code];
  if (k && fight && e.target.tagName !== 'SELECT') { e.preventDefault(); if (!e.repeat) { held.add(k); taps.add(k); if (coach.demo && mode === 'practice') coach.demo = null; } wake(); return; }
  if (e.repeat) return;
  if (e.code === 'Tab' && mode === 'menu' && $('lobby').hidden && !e.shiftKey) { e.preventDefault(); read(true); return; }
  const hot = fight && { Tab: () => read(true), KeyT: () => $('place').click(), KeyP: () => { pause(); focus(); }, Escape: leave, KeyN: () => mode === 'practice' && shut(), Enter: () => mode === 'practice' && !['BUTTON', 'SELECT'].includes(e.target.tagName) && demo() }[e.code];
  if (hot) { if (e.code !== 'Enter' || mode === 'practice' && !['BUTTON', 'SELECT'].includes(e.target.tagName)) e.preventDefault(); hot(); } else if (e.code === 'Escape' && !$('lobby').hidden) { quitNet(); menu(); } else if (e.code === 'Escape' && !$('over').hidden) menu();
});
addEventListener('keyup', e => { const k = KEY[e.code]; if (k) held.delete(k); });
document.addEventListener('visibilitychange', () => { if (document.hidden) stopMusic(true); else if (mode !== 'menu') playMusic(); });
addEventListener('blur', () => { held.clear(); if (mode === 'cpu' && !paused) pause(true); });
$('go').onclick = () => { const m = MODES[picks.mode].id; if (m === 'net') lobby(); else begin(m); }; $('book').onclick = () => read(true); $('moves').onclick = () => read(true); $('shut').onclick = () => read(false);
$('again').onclick = rematch; $('home').onclick = menu; $('leave').onclick = leave; $('pause').onclick = () => { pause(); focus(); }; $('open').onclick = () => shut(); $('demo').onclick = demo;
$('mute').onclick = () => { sound.on = !sound.on; $('mute').textContent = sound.on ? '音效 開' : '音效 關'; focus(); };
$('place').onclick = () => { coach.demo = null; coach.at = 0; coach.say = ''; place(sim, coach.lesson?.gap || 300, coach.lesson?.wall); focus(); };
$('drill').onchange = e => { drill = e.target.value; brains[1] = drill.startsWith('cpu') ? player(1, +drill.slice(3), 7 + Math.floor(Math.random() * 1e6)) : null; focus(); }; $('free').onchange = e => { sim.opt.freeEnergy = !!e.target.value; focus(); }; $('slow').onchange = e => { slow = !!e.target.value; focus(); };
$('host').onclick = () => { wake(); room.enter(''); }; $('stopNet').onclick = () => { room.leave(); lobby(); }; $('backNet').onclick = () => { quitNet(); menu(); };
$('join').onclick = () => { const c = $('pin').value.trim(); if (!/^\d{6}$/.test(c)) { $('netSay').textContent = '房號是六個數字'; $('pin').focus(); return; } wake(); room.enter(c); };
$('pin').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); };
$('copyLink').onclick = async () => { const t = '來打一場，房號 ' + room.code + '\n' + location.href.split('#')[0] + '#' + room.code; try { await navigator.clipboard.writeText(t); $('copyLink').textContent = '已複製'; } catch { $('copyLink').textContent = '複製失敗，請直接念房號'; } setTimeout(() => { $('copyLink').textContent = '複製邀請'; }, 1800); };
addEventListener('pagehide', () => room.leave());

// ---- touch: a stick and buttons that need no motions ----
// Five large buttons, or all ten for those who want every key under a thumb of its own.
let simple = (() => { try { return localStorage.getItem('heroes.keys') !== 'ten'; } catch { return true; } })();
function setKeys(v) { simple = v; document.body.classList.toggle('five', v); $('layout').textContent = v ? '換 10 鍵' : '換 5 鍵'; view.five = v; coach.loose = v && touching(); try { localStorage.setItem('heroes.keys', v ? 'five' : 'ten'); } catch {} words(); }
$('layout').onclick = () => { setKeys(!simple); focus(); };
document.querySelectorAll('[data-smart]').forEach(b => {
  let ks = []; const up = () => { ks.forEach(k => held.delete(k)); ks = []; b.classList.remove('on'); };
  b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} coach.demo = null; wake(); b.classList.add('on'); if (mode === 'menu' || view.me < 0) return; const f = sim.f[view.me], n = me(true), what = b.dataset.smart; ks = [...(what === 'roll' ? 'DF' : what === 'attack' ? attack(sim, f) : what === 'skill' ? skill(sim, f, n) : big(sim, f, n))]; ks.forEach(k => { if (k !== 'd') held.add(k); taps.add(k); }); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; b.oncontextmenu = e => e.preventDefault();
});
function touchOn() { if (touching()) return; document.body.classList.add('touch', 'shut'); document.body.classList.remove('wide'); $('touch').hidden = false; view.touch = true; $('layout').hidden = false; setKeys(simple); for (const id of ['pause', 'open', 'leave', 'book', 'moves', 'demo', 'place', 'shut']) $(id).textContent = plain($(id).textContent); words(); }
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchOn(); }, true);
// A phone only lets sound start when a finger is lifted, and takes it away again after a call or a trip to another app.
for (const t of ['pointerup', 'touchend', 'click']) addEventListener(t, () => { if (mode !== 'menu') wake(); }, { capture: true, passive: true });
document.querySelectorAll('[data-key]').forEach(b => { const ks = [...b.dataset.key], up = () => { ks.forEach(k => held.delete(k)); b.classList.remove('on'); }; b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} coach.demo = null; ks.forEach(k => { held.add(k); taps.add(k); }); b.classList.add('on'); wake(); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = up; b.oncontextmenu = e => e.preventDefault(); });
{ // eight directions; sideways gets a little more room than the diagonals, so walking does not turn into crouching
  const pad = $('stick'), knob = pad.querySelector('i'); let id = null;
  const set = dirs => { for (const k of 'lrud') { if (dirs.includes(k)) { if (!held.has(k)) { held.add(k); taps.add(k); } } else held.delete(k); } };
  const at = e => { const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left) / R - 1, y = (e.clientY - r.top) / R - 1; const d = Math.hypot(x, y), a = Math.atan2(-y, x) * 180 / Math.PI, s = Math.min(1, 0.72 / (d || 1)); knob.style.transform = `translate(${x * s * R * 0.72}px,${y * s * R * 0.72}px)`; if (d < 0.26) return set(''); const v = Math.abs(a), side = v < 30 ? 'r' : v > 150 ? 'l' : v < 62 ? 'r' : v > 118 ? 'l' : '', tall = v < 30 || v > 150 ? '' : a > 0 ? 'u' : 'd'; set(side + tall); };
  const off = e => { if (e.pointerId !== id) return; id = null; set(''); knob.style.transform = ''; pad.classList.remove('on'); };
  pad.onpointerdown = e => { e.preventDefault(); id = e.pointerId; try { pad.setPointerCapture(id); } catch {} coach.demo = null; pad.classList.add('on'); wake(); at(e); }; pad.onpointermove = e => { if (e.pointerId === id) at(e); }; pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = off; pad.oncontextmenu = e => e.preventDefault();
}
const say = (e, s) => { if (e.textContent !== s) e.textContent = s; }, few = Object.fromEntries([...document.querySelectorAll('#five button')].map(b => [b.dataset.smart || 'easy', [b, b.querySelector('small')]]));
// The buttons say what they would do now, and go dim when they cannot.
const slots = [...document.querySelectorAll('#acts [data-key]')].map(b => [b.dataset.key, b, b.querySelector('small')]);
function buttons() {
  if (!view.touch || mode === 'menu' || view.me < 0) return; const f = sim.f[view.me], kit = sim.def(f);
  if (simple) {
    const n = me(true), dry = k => f.energy + 1e-6 < kit.skills[k].cost(f, sim) || !!f.relock[k], s = skill(sim, f, n), g = big(sim, f, n), m = sim.easy(f, n);
    say(few.skill[1], s === 'Q' && sim.foe(f).status.mark?.by === f.i ? '追擊' : names(kit)[s]); few.skill[0].classList.toggle('dry', dry(s)); say(few.big[1], names(kit)[g]); few.big[0].classList.toggle('dry', dry(g)); few.big[0].classList.toggle('full', g === 'B'); say(few.easy[1], m.label); few.easy[0].classList.toggle('hot', m.k === 'chase'); return;
  }
  for (const [k, b, t] of slots) { const s = kit.skills[k], cost = s ? s.cost(f, sim) : 0, no = 'QWERAB'.includes(k) && (!s || f.energy + 1e-6 < cost || !!f.relock[k]); if (b.classList.contains('dry') !== no) b.classList.toggle('dry', no); if (k === 'S') { const n = sim.easy(f, f.in || {}), hot = n.k === 'chase'; if (t.textContent !== n.label) t.textContent = n.label; if (b.classList.contains('hot') !== hot) b.classList.toggle('hot', hot); } if ('QWER'.includes(k)) say(t, k === 'Q' && sim.foe(f).status.mark?.by === f.i ? '追擊' : names(kit)[k]); }
}

view.pads = l => pads(l.pad, 5); $('ver').textContent = VERSION; document.body.classList.toggle('shut', false); if (matchMedia('(pointer:coarse)').matches) touchOn();
view.load(HEROES.map(h => h.kit.model)).then(() => { $('loading').hidden = true; build(); if (touching()) words(); menu(); if (/^#\d{6}$/.test(location.hash)) { picks.mode = 3; draw(); lobby('有人邀你對打。想換角色就先按「回選單」，好了按「加入」。'); $('pin').value = location.hash.slice(1); $('join').focus(); } requestAnimationFrame(t => { last = t; frame(t); }); }).catch(e => { $('loading').textContent = '載入失敗，請重新整理。' + e.message; });
window.__heroes = { get sim() { return sim; }, get session() { return session; }, room, view, begin, tick, lee, van, coach, picks, set(o) { if ('paused' in o) paused = o.paused; if ('drill' in o) drill = o.drill; if ('level' in o) picks.level[1] = o.level; } };
