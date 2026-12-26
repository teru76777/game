// node tests/keys.test.mjs : every key, alone and mashed together, in every situation. Nothing may break the game.
import { Match, noInput, KEYS } from '../src/core/sim.js';
import { lee, tangLee } from '../src/chars/leesin.js';
import { van } from '../src/chars/van.js';
let bad = 0, s = 1; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647, out = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t); };
for (const pair of [[van, lee], [lee, van], [van, van], [lee, tangLee]]) {
  const name = pair.map(k => k.title || k.name).join('對'); let why = '', n = 0;
  // one key at a time, on the ground, crouching and in the air
  for (const k of KEYS) for (const held of ['', 'd', 'u', 'l', 'r']) try { const m = new Match(pair); m.phase = 'play'; for (const f of m.f) f.energy = 5; for (let t = 0; t < 150; t++) { const i = noInput(); if (held) i[held] = 1; if (t > 8 && t % 9 < 3) i[k] = 1; m.step([i, i]); m.events = []; } } catch (e) { why ||= `${held}+${k}: ${e.message}`; }
  // both of them mash everything
  try { for (let g = 0; g < 14; g++) { const m = new Match(pair, { freeEnergy: g % 2 }), hold = [noInput(), noInput()]; m.f.forEach(f => { f.energy = 5; }); while (m.phase !== 'over' && m.tick < 9000) { for (const h of hold) for (const k of KEYS) if (rnd() < ('lrud'.includes(k) ? 0.09 : 'DF'.includes(k) ? 0.16 : 0.03)) h[k] = h[k] ? 0 : 1; m.step(hold.map(h => ({ ...h }))); m.events = []; n++; for (const f of m.f) if (![f.x, f.y, f.vx, f.vy, f.hp, f.energy].every(Number.isFinite)) throw Error('not a number'); } } } catch (e) { why ||= '亂按: ' + e.stack.split('\n').slice(0, 3).join(' '); }
  out(!why, `${name} 每個鍵都按過，再亂按 ${n} 格 ${why}`);
}
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
