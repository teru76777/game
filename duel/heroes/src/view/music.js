// Background music. Every track but the first is CC0 (public domain) from opengameart.org; `by` is only a thank-you.
// 雨街對決 comes from teru's own game in this repository (fight/rain-street.mp3), copied because 小九 asked for it.
// Each file is intro + loop + a little of the loop again, so jumping back by exactly `loop` seconds is seamless.
import { audio } from './sfx.js';
const at = 'https://opengameart.org/content/';
export const TRACKS = [
  { id: 'rain', name: '雨街對決', style: 'teru', intro: 0, loop: 0, title: '雨街對決', by: 'teru76777 (Gemini)', from: 'https://github.com/teru76777/game/tree/main/fight' },
  { id: 'street', name: '街頭開打', style: '16 位元', intro: 1.63839, loop: 59.178571, title: '16-bit Battle Theme I', by: 'HydroGene', from: at + '16-bit-battle-theme-i' },
  { id: 'metal', name: '鐵拳', style: '重金屬', intro: 9.60141, loop: 50.999025, title: 'Boss Battle #8 Metal', by: 'nene', from: at + 'boss-battle-8-metal' },
  { id: 'rock', name: '熱血', style: '搖滾', intro: 1.62395, loop: 113.684218, title: 'JRPG Epic Rock Battle Theme #1', by: 'HydroGene', from: at + 'jrpg-epic-rock-battle-theme-1' },
  { id: 'heavy', name: '狂暴', style: '極速金屬', intro: 0, loop: 108, title: 'Heavy Boss Battle 1', by: 'MintoDog', from: at + 'heavy-boss-battle-1' },
  { id: 'epic', name: '決戰', style: '史詩', intro: 0, loop: 123.428594, title: 'Epic Boss Battle', by: 'Juhani Junkala', from: at + 'boss-battle-music' },
  { id: 'neon', name: '霓虹夜路', style: '電子', intro: 0, loop: 99.31034, title: 'Neon sign Circuit', by: 'MintoDog', from: at + 'neon-sign-circuit' },
  { id: 'kungfu', name: '功夫', style: '復古街機', intro: 38, loop: 122.840476, title: 'Yie Ar Kung Fu Clone With Furries - Fight Theme', by: 'Spring Spring', from: at + 'yie-ar-kung-fu-clone-with-furries-fight-theme' },
  { id: 'lofi', name: '收攤以後', style: '慢拍', intro: 0, loop: 184.526032, title: 'Funky Hip Hop Lofi Jam', by: 'omfgdude', from: at + 'funky-hip-hop-lofi-jam' },
];
// What the player may pick: every track, a new one each fight, or silence.
export const SONGS = [...TRACKS.map(t => ({ id: t.id, name: t.name, style: t.style })), { id: 'random', name: '每場隨機', style: '' }, { id: 'off', name: '關', style: '' }];
const KEY = 'heroes.song', LEVEL = 0.3, bufs = new Map(); let src = null, gain = null, now = null, want = false, turn = 0;
export const music = { song: (() => { try { const s = localStorage.getItem(KEY); if (SONGS.some(o => o.id === s)) return s; if (localStorage.getItem('heroes.music') === 'off') return 'off'; } catch {} return 'rain'; })() };
const load = (ac, t) => { if (!bufs.has(t.id)) bufs.set(t.id, fetch('assets/music/' + t.id + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).catch(() => { bufs.delete(t.id); return null; })); return bufs.get(t.id); };
const choose = () => music.song === 'random' ? TRACKS[Math.floor(Math.random() * TRACKS.length)] : TRACKS.find(t => t.id === music.song);
// `fresh`: a new fight, so a random choice draws again.
export async function playMusic(fresh = false) {
  want = true; const ac = audio(); if (!ac || music.song === 'off') return;
  if (fresh || !now || music.song !== 'random' && now.id !== music.song) { const t = choose(); if (!now || t.id !== now.id) { cut(); now = t; } }
  if (src) return level(LEVEL, 0.15);
  const my = ++turn, t = now, buf = await load(ac, t); if (!buf || my !== turn || !want || music.song === 'off') return;
  for (const id of [...bufs.keys()]) if (id !== t.id) bufs.delete(id);        // a decoded song is large; keep only the one that plays
  if (!gain) { gain = ac.createGain(); gain.gain.value = 0; gain.connect(ac.destination); }
  src = ac.createBufferSource(); src.buffer = buf; src.loop = true; if (t.loop) { src.loopStart = t.intro + 0.25; src.loopEnd = t.intro + 0.25 + t.loop; } src.connect(gain); src.start(); level(LEVEL, 0.15);
}
const level = (v, d) => { const ac = audio(); gain.gain.cancelScheduledValues(ac.currentTime); gain.gain.setTargetAtTime(v, ac.currentTime, d); };
function cut() { turn++; const ac = audio(); if (!src || !ac) return; const s = src; src = null; level(0, 0.08); s.stop(ac.currentTime + 0.4); }
export function stopMusic(keep) { if (!keep) want = false; cut(); }
export function setSong(id) { music.song = id; try { localStorage.setItem(KEY, id); } catch {} if (id === 'off') { cut(); now = null; } else { if (id === 'random') now = null; playMusic(); } }
export const playing = () => now;
// Steps back for a moment so a big blow is heard, then returns.
export function duck(seconds, to = 0.35) { const ac = audio(); if (!src || !ac) return; const g = gain.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(LEVEL * to, t, 0.03); g.setTargetAtTime(LEVEL, t + seconds, 0.2); }
// Someone is nearly beaten: a touch faster.
export function hurry(yes) { const ac = audio(); if (src && ac) src.playbackRate.setTargetAtTime(yes ? 1.07 : 1, ac.currentTime, 0.3); }
