// Background music. "16-bit Battle Theme I" by HydroGene, CC0 (public domain): opengameart.org/content/16-bit-battle-theme-i
// The file is intro + loop + a little of the loop again, so jumping back by exactly LOOP seconds is seamless.
import { audio } from './sfx.js';
const INTRO = 1.63839, LOOP = 59.178571, LEVEL = 0.3, KEY = 'heroes.music';
let buf = null, src = null, gain = null, loading = null, want = false;
export const music = { on: (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })() };
const load = ac => loading ||= fetch('assets/battle.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { buf = b; }).catch(() => { loading = null; });
export function playMusic() {
  want = true; const ac = audio(); if (!ac || !music.on) return;
  if (!buf) { load(ac).then(() => { if (buf && want && music.on) playMusic(); }); return; }
  if (!gain) { gain = ac.createGain(); gain.gain.value = 0; gain.connect(ac.destination); }
  if (!src) { src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = INTRO + 0.25; src.loopEnd = INTRO + 0.25 + LOOP; src.connect(gain); src.start(); }
  gain.gain.cancelScheduledValues(ac.currentTime); gain.gain.setTargetAtTime(LEVEL, ac.currentTime, 0.15);
}
export function stopMusic(keep) {
  if (!keep) want = false; const ac = audio(); if (!src || !ac) return;
  const s = src; src = null; gain.gain.cancelScheduledValues(ac.currentTime); gain.gain.setTargetAtTime(0, ac.currentTime, 0.12); s.stop(ac.currentTime + 0.6);
}
export function toggleMusic() { music.on = !music.on; try { localStorage.setItem(KEY, music.on ? 'on' : 'off'); } catch {} if (!music.on) stopMusic(true); else if (want) playMusic(); return music.on; }
// Steps back for a moment so a big blow is heard, then returns.
export function duck(seconds, to = 0.35) { const ac = audio(); if (!src || !ac) return; const g = gain.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(LEVEL * to, t, 0.03); g.setTargetAtTime(LEVEL, t + seconds, 0.2); }
// Someone is nearly beaten: a touch faster.
export function hurry(yes) { const ac = audio(); if (src && ac) src.playbackRate.setTargetAtTime(yes ? 1.07 : 1, ac.currentTime, 0.3); }
