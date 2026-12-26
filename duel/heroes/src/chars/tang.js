// 堂堂. Pictures drawn for another game, so several names borrow the nearest one.
import { FRAMES, SCALE } from './tang-frames.js';
import { makeBody } from './body.js';
const at = (n, more) => ({ n, ...more });
// 158 cm. The world runs at about 1.75 units per cm of real height (小九, 171 cm, stands 300 tall), so these pictures shrink a little.
const SIZE = 0.9, frames = FRAMES.map(f => ({ ...f, hurt: f.hurt.map(b => b.map(v => Math.round(v * SIZE))) }));
export const parts = {
  id: 'tang', frames, scale: SCALE / SIZE, art: ['tang-a', 'tang-a'], face: [3, 86, 0, 84],
  look: {
    idle: at(3), step: at(4), step2: at(23), crouch: at(6), tuck: at(13), guard: at(22, { tilt: -0.09 }), lowGuard: at(6), windup: at(22), low: at(22), charge: at(17), turn: at(9, { flip: true, tilt: 0.12 }),
    hurt: at(11), win: at(20), taunt: at(20), ready: at(21), punch: at(7), front: at(27), lowPunch: at(15), sweep: at(16), palm: at(18), flyKick: at(10, { tilt: 0.3, lift: 30 }), high: at(10), dash: at(12, { tilt: 0.08 }), run: at(23, { tilt: 0.08 }),
    raise: at(14), slam: at(15, { tilt: 0.42 }), airPunch: at(15), airKick: at(27, { tilt: 0.28 }), down: at(19), getup: at(29), roll: at(28, { pivot: 63 }), push: at(18), drop: at(14, { tilt: 0.3 }), flat: at(10, { tilt: 0.42, lift: 26 }), heel: at(10, { tilt: -0.08 }), flip: at(10, { tilt: -2.5, pivot: 150 }), stomp: at(27, { tilt: 1.25, pivot: 125 }), dive: at(10, { tilt: 0.75, lift: 20 }), leap: at(14, { tilt: 0.95, lift: 34 }), elbow: at(8, { tilt: 0.08 }), rise: at(14), flyKnee: at(9, { tilt: 0.12 }), clinch: at(18), hop: at(13, { tilt: -0.22 }), hook: at(17), upper: at(14, { tilt: 0.1 }), knee: at(9),
  },
  show: { stance: 'knee', raise: 'raise', palms: [[65, 289]], body: [[24, 188], [62, 172], [58, 150], [60, 90], [4, 50]], eyes: [[15.4, 224.5], [2.6, 224.5]], wide: [5, 5.4], tilt: 0.02 },
  hold: [65, 289], feet: { front: [150, 141], high: [159, 190], flat: [150, 140], heel: [159, 205], flyKick: [152, 170], airKick: [140, 100], flip: [60, 250], ready: [34, 65], knee: [34, 65], turn: [-34, 65] },
  tumble: (u, p) => u < 0.55 ? p('hurt', { tilt: -0.35 - u * 0.9 }) : p('down', { lift: 60 * Math.min(1, 5 * (1 - u)) }),
};
export const tang = makeBody(parts);
export { SIZE };
