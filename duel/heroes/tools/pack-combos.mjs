// node tools/pack-combos.mjs out.json [more.json] : turns what find-combos found into src/ai/routes.js
import fs from 'node:fs';
const T = {}; for (const file of process.argv.slice(2)) for (const r of JSON.parse(fs.readFileSync(file))) { if (r.fail || !r.r || /^j/.test(r.s)) continue; const m = ((T[r.s] ||= {})[r.e] ||= {}); for (const q of r.r.slice(0, 4)) { const o = m[q.p] ||= [0, 0]; o[0] += q.d; o[1]++; } }
const out = Object.entries(T).map(([s, byE]) => `  '${s}': ${JSON.stringify([0, 1, 2, 3, 4, 5].map(e => Object.entries(byE[e] || {}).map(([p, [d, n]]) => [d / n + 12 * n, Math.round(d / n), p]).sort((a, b) => b[0] - a[0]).slice(0, 9).map(a => [a[1], a[2]])))},`);
fs.writeFileSync(new URL('../src/ai/routes.js', import.meta.url), '// Made by a search over the rules (tools/find-combos.mjs), not written by hand. first hit -> full energy cells -> [damage, moves; ":8" = wait 8 ticks first].\nexport const ROUTES = {\n' + out.join('\n') + '\n};\n');
