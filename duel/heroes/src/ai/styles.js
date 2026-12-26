// What the strongest computer knows about each character: the moves worth thinking about, how far they reach, what they cost, and the combos found for them.
import { ROUTES } from './routes.js';
import { ROUTES_VAN } from './routes-van.js';
import { TUNED, TUNED_VAN, TUNED_LEE_VAN } from './tuned.js';
const lee = {
  id: 'lee',
  acts: ['236P', '214K', 'F', 'D', '22P', '623P', '214P', '236K', 'cF', 'cD', 'E', 'R', 'Q', 'v', 'u', 'B', 'A'], air: ['D', 'F', 'v', 'E', 'Q'],
  need: { E: 1, 'E+': 1, Q: 1, W: 1, R: 2, A: 2.5, B: 5 }, lock: {},
  reach: { D: 185, cD: 185, F: 235, cF: 238, throw: 140, toss: 140, '22P': 300, '214P': 290, '236P': 400, '214K': 460, '236K': 420, '623P': 240, E: 330, R: 280, Q: 760, A: 470, B: 540 },
  // What the other one may answer with, and the answers that come on the very next tick.
  replies: ['22P', '236P', 'D', '623P', 'R', 'cF', '214P', 'F', 'A', '214K', '236K', 'E'], quick: ['623P:1', 'D:1', '22P:1', 'F:1'],
  dodge: ['623P', 'D', 'cD', 'F', '22P', 'cF', '236P', 'roll', 'u', 'R', 'throw', 'A', 'back'], wings: ['W', 'v', 'F', 'D', 'E', 'Q'], shots: ['Q'], run: 520,
  routes: ROUTES, tuned: TUNED, versus: { van: TUNED_LEE_VAN }, ends: ['u D F D F v', 'u D F E'],
};
const van = {
  id: 'van',
  acts: ['214K', '236P', 'D', 'F', '22P', '623P', '214P', '236K', 'cF', 'cD', 'E', 'v', 'u', 'B', 'A'], air: ['D', 'F', 'v'],
  need: { E: 1, Q: 0.5, Qf: 0.5, Qb: 0.5, R: 2, A: 2.5, B: 5 }, lock: { Qf: 'Q', Qb: 'Q' },
  reach: { D: 640, cD: 185, F: 235, cF: 238, throw: 140, toss: 140, '22P': 600, '214P': 620, '236P': 780, '214K': 240, '236K': 500, '623P': 330, E: 380, A: 720, B: 780 },
  replies: ['214K', 'D', 'F', '623P', 'cF', '22P', 'E', '236K', '214P', 'A', '236P'], quick: ['214K:1', 'D:1', '623P:1', 'F:1'],
  dodge: ['D', 'cD', 'F', '623P', 'Qf', 'Qb', 'cF', 'roll', 'u', 'E', '214K', 'throw', 'back', 'A'], wings: ['v', 'F', 'D'], shots: ['D', '236P', '22P', '214P', '623P'], run: 660,
  routes: ROUTES_VAN, tuned: { ...TUNED, ...TUNED_VAN }, ends: ['u D F D F', 'u D F v'],
};
export const style = kit => kit.id === 'van' ? van : lee;
