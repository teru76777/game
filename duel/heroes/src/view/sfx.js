// Small synthesised sounds; no audio files.
let ac, out, noise, up = 1; export const sound = { on: true };
const boot = () => {
  if (ac) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}          // an iPhone switched to silent still plays, as with a video
  ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = 0.55; out.connect(g).connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
};
export const audio = () => ac && ac.state !== 'closed' ? ac : null;
export const wake = () => { try { boot(); if (ac.state !== 'running') ac.resume(); } catch {} };
const env = (g, v, a, d) => { const t = ac.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
const tone = (type, f0, f1, v, d, a = 0.003) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f0 * up, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * up), t + d); env(g, v, a, d); o.connect(g).connect(out); o.start(); o.stop(t + d + a + 0.05); };
const hiss = (f0, f1, q, v, d, a = 0.003) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, v, a, d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + a + 0.05); };
const S = {
  swing: () => hiss(900, 2400, 1.4, 0.16, 0.09), jump: () => hiss(400, 900, 1, 0.1, 0.1), land: () => hiss(300, 120, 0.8, 0.22, 0.1), thud: () => { tone('sine', 110, 38, 0.7, 0.22); hiss(260, 90, 0.7, 0.5, 0.2); },
  S: () => { hiss(1500, 220, 0.6, 0.95, 0.15); tone('sine', 175, 40, 1, 0.24); tone('square', 240, 70, 0.12, 0.09); },
  V: () => { hiss(2600, 200, 0.6, 1, 0.2); tone('sine', 260, 36, 1, 0.3); tone('sawtooth', 420, 90, 0.2, 0.14); },
  // Electricity: the crack of it breaking out, and the small ticks while it lasts.
  zap: () => { hiss(7200, 1900, 1.1, 0.75, 0.09, 0.001); hiss(3000, 420, 0.8, 0.6, 0.26, 0.004); tone('sawtooth', 92, 46, 0.24, 0.3); for (const n of [70, 128, 210]) setTimeout(() => { if (ac?.state === 'running') hiss(6400, 3000, 3, 0.35, 0.035, 0.001); }, n); },
  spark: () => { hiss(4200 + 4200 * Math.random(), 2600, 4, 0.16, 0.03 + 0.03 * Math.random(), 0.001); },
  grip: () => { hiss(1700, 700, 1.6, 0.4, 0.07); tone('triangle', 190, 90, 0.35, 0.08); },
  // Fire catching and winding up, then the blow it was for: a deep boom, the roar after it, and embers.
  flare: () => { hiss(260, 2600, 0.7, 0.75, 0.42, 0.12); hiss(900, 5200, 1.1, 0.32, 0.4, 0.16); tone('sawtooth', 58, 170, 0.2, 0.42, 0.1); },
  inferno: () => { tone('sine', 92, 22, 1, 0.95); tone('triangle', 196, 41, 0.6, 0.3); hiss(5200, 420, 0.5, 1, 0.16); hiss(1300, 120, 0.45, 0.95, 0.85, 0.02); for (let i = 0; i < 6; i++) setTimeout(() => { if (ac?.state === 'running') hiss(2600 + 900 * (i % 3), 1500, 4, 0.22, 0.05); }, 150 + 85 * i); },
  crash: () => { tone('sine', 140, 26, 1, 0.45); hiss(900, 80, 0.5, 1, 0.35); },
  counter: () => { hiss(4200, 900, 1.2, 0.8, 0.16); tone('sawtooth', 880, 110, 0.3, 0.26); tone('sine', 120, 30, 0.9, 0.34); },
  wall: () => { tone('sine', 150, 28, 1, 0.5); hiss(1100, 70, 0.5, 1, 0.42); tone('triangle', 90, 34, 0.6, 0.3); },
  D: () => { hiss(1900, 420, 0.7, 0.8, 0.09); tone('sine', 230, 62, 0.8, 0.13); }, F: () => { hiss(1300, 240, 0.6, 0.95, 0.14); tone('sine', 165, 42, 1, 0.2); },
  charge: () => tone('sine', 280, 620, 0.12, 0.22, 0.05), shoot: () => { tone('sine', 900, 260, 0.3, 0.3); tone('sine', 1350, 420, 0.14, 0.34); hiss(2600, 700, 2, 0.2, 0.25); }, Q: () => { tone('sine', 1250, 1240, 0.25, 0.5); tone('triangle', 420, 150, 0.4, 0.12); },
  dash: () => { hiss(500, 3200, 0.9, 0.42, 0.24, 0.02); tone('sawtooth', 120, 300, 0.07, 0.2, 0.02); }, shield: () => { tone('sine', 620, 940, 0.18, 0.28, 0.02); tone('sine', 930, 1400, 0.1, 0.3, 0.02); },
  slam: () => { tone('sine', 130, 30, 1, 0.42); hiss(700, 80, 0.6, 0.85, 0.34); }, R: () => { tone('sine', 190, 32, 1, 0.45); hiss(2400, 200, 0.5, 1, 0.22); tone('sawtooth', 320, 60, 0.28, 0.2); }, Q2: () => { hiss(1500, 250, 0.6, 0.9, 0.16); tone('sine', 170, 40, 0.9, 0.24); },
  guard: () => { hiss(3200, 1800, 3, 0.35, 0.05); tone('triangle', 520, 360, 0.25, 0.07); }, guardBig: () => { hiss(2600, 900, 2, 0.5, 0.1); tone('triangle', 380, 190, 0.4, 0.14); },
  super: () => { tone('sawtooth', 110, 440, 0.22, 0.42, 0.02); tone('sine', 220, 1320, 0.3, 0.45, 0.02); hiss(400, 5000, 0.8, 0.4, 0.42, 0.05); },
  stance: () => { tone('sine', 150, 34, 1, 0.4); hiss(3200, 300, 0.6, 0.9, 0.2); tone('triangle', 300, 90, 0.4, 0.22); },
  ignite: () => { tone('sawtooth', 70, 420, 0.24, 0.55, 0.03); tone('sine', 1400, 5200, 0.12, 0.5, 0.02); hiss(2400, 7800, 1.6, 0.6, 0.7, 0.02); for (const n of [0.1, 0.19, 0.3, 0.41]) setTimeout(() => { if (ac?.state === 'running') hiss(5200, 2600, 3, 0.4, 0.05); }, n * 1000); },
  // The hunter: string and bolt, the big one, silver closing, a tumble in leather, air folding shut, the magazine.
  twang: () => { hiss(5200, 1500, 1.2, 0.34, 0.05, 0.001); tone('triangle', 330, 150, 0.3, 0.09, 0.001); tone('sine', 1500, 620, 0.09, 0.12); },
  heavyShot: () => { hiss(3600, 500, 0.8, 0.8, 0.14, 0.001); tone('triangle', 210, 58, 0.7, 0.22, 0.001); tone('sine', 1100, 300, 0.16, 0.26); },
  stake: () => { hiss(4200, 260, 0.6, 1, 0.24, 0.001); tone('sine', 165, 30, 1, 0.42, 0.001); tone('triangle', 420, 96, 0.4, 0.18, 0.001); tone('sine', 1900, 700, 0.12, 0.3); },
  bolt: () => { hiss(2700, 700, 1, 0.55, 0.06, 0.001); tone('sine', 300, 96, 0.55, 0.09, 0.001); tone('triangle', 2100, 1700, 0.09, 0.1); }, heavy: () => { hiss(2100, 260, 0.6, 1, 0.16); tone('sine', 190, 44, 1, 0.26); tone('triangle', 1700, 1300, 0.12, 0.2); },
  ring: () => { for (const [f, v, d] of [[1568, 0.2, 0.5], [2349, 0.15, 0.42], [3136, 0.1, 0.34]]) tone('sine', f, f * 0.996, v, d, 0.002); hiss(6200, 2600, 1.4, 0.5, 0.12, 0.001); tone('sine', 210, 60, 0.7, 0.16); },
  ringBig: () => { for (const [f, v, d] of [[784, 0.26, 1.1], [1175, 0.2, 1], [1568, 0.18, 0.9], [2349, 0.12, 0.7]]) tone('sine', f, f * 0.994, v, d, 0.002); hiss(5200, 300, 0.5, 1, 0.4, 0.001); tone('sine', 130, 26, 1, 0.8); },
  tumble: () => { hiss(700, 240, 0.8, 0.4, 0.2, 0.03); tone('sine', 100, 60, 0.35, 0.12); }, hide: () => { hiss(5200, 700, 1.6, 0.34, 0.4, 0.05); tone('sine', 880, 220, 0.14, 0.42, 0.02); },
  hunt: () => { tone('sawtooth', 82, 55, 0.26, 0.8, 0.02); tone('sine', 164, 82, 0.5, 0.7, 0.02); hiss(300, 2200, 0.8, 0.4, 0.5, 0.2); tone('sine', 1245, 1240, 0.1, 0.6, 0.05); },
  reload: () => { hiss(2400, 1700, 4, 0.22, 0.03, 0.001); setTimeout(() => { if (ac?.state === 'running') hiss(1700, 1200, 4, 0.2, 0.035, 0.001); }, 180); }, loaded: () => { hiss(3400, 2300, 5, 0.26, 0.03, 0.001); tone('triangle', 760, 540, 0.12, 0.05, 0.001); },
  // Cards: one lands, turns, hums, breaks open, and they all go into the crossbow. Then the rattle of a string that never rests.
  cardLand: () => { hiss(1800, 260, 0.8, 0.8, 0.12, 0.001); tone('sine', 150, 48, 0.9, 0.22, 0.001); tone('sine', 1320, 1310, 0.12, 0.5, 0.004); }, cardTurn: () => { hiss(2600, 5600, 1.6, 0.42, 0.09, 0.02); tone('triangle', 660, 990, 0.16, 0.14, 0.004); tone('sine', 1980, 1976, 0.09, 0.32, 0.004); },
  cardHum: () => { tone('sawtooth', 70, 210, 0.12, 0.36, 0.1); hiss(400, 3400, 0.9, 0.36, 0.34, 0.16); }, cardOpen: () => { hiss(6200, 500, 0.6, 1, 0.34, 0.001); tone('sine', 180, 34, 1, 0.42, 0.001); for (const [f, v, d] of [[784, 0.2, 0.9], [988, 0.17, 0.85], [1175, 0.15, 0.8], [1568, 0.13, 0.75]]) tone('sine', f, f * 0.998, v, d, 0.004); },
  cardGo: () => { hiss(700, 4800, 1, 0.5, 0.3, 0.06); tone('sine', 420, 1680, 0.14, 0.28, 0.03); }, rattle: () => { hiss(4600, 1200, 1, 0.34, 0.035, 0.001); tone('triangle', 260, 110, 0.32, 0.05, 0.001); },
  deny: () => tone('square', 170, 130, 0.07, 0.09), go: () => { tone('triangle', 520, 520, 0.3, 0.12); tone('triangle', 780, 780, 0.25, 0.3, 0.05); }, ko: () => { tone('sine', 90, 24, 1, 1.1); hiss(900, 60, 0.5, 0.8, 0.8); },
};
export const play = (k, combo = 1) => { if (!sound.on || !ac || ac.state !== 'running') return; up = 1 + Math.min(8, combo - 1) * 0.045; try { S[k]?.(); } catch {} up = 1; };
// The ring announcer, made by teru for his own game (assets/calls.mp3): where each call begins and how long it is.
const CALLS = { 'ROUND 1': [0, 1.18], 'ROUND 2': [1.2, 1.18], 'ROUND 3': [2.4, 1.18], READY: [7.2, 1.18], GO: [8.4, 1.48], KO: [9.9, 2.08] }; let calls = null, asked = false, talking = null;
export const call = async k => {
  if (!sound.on || !ac || ac.state !== 'running' || !CALLS[k]) return; if (!asked) { asked = true; try { const r = await fetch('assets/calls.mp3'); if (r.ok) calls = await ac.decodeAudioData(await r.arrayBuffer()); } catch {} } if (!calls) return;
  try { talking?.stop(); } catch {} const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 0.95; s.buffer = calls; s.connect(g).connect(out); s.start(0, ...CALLS[k]); talking = s;
};
// A line said out loud by whatever Chinese voice the device has. Without one, the words on the screen are all there is.
export const speak = s => { if (!sound.on || !ac || ac.state !== 'running') return; try { const S = window.speechSynthesis, list = S.getVoices(), v = list.find(o => /zh[-_]TW/i.test(o.lang)) || list.find(o => /^zh/i.test(o.lang)); if (!v) return; const u = new SpeechSynthesisUtterance(s.replace('C', ' C ')); u.voice = v; u.lang = v.lang; u.rate = 1.2; u.pitch = 0.75; u.volume = 1; S.cancel(); S.speak(u); } catch {} };
try { window.speechSynthesis?.getVoices(); } catch {}
