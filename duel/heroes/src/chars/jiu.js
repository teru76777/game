// 小九. Forty pictures made for this kit; one per name.
import { FRAMES, SCALE, NAMES } from './jiu-frames.js';
import { makeBody } from './body.js';
const look = Object.fromEntries(Object.entries(NAMES).map(([k, n]) => [k, { n }]));
look.roll.pivot = 64; look.flung.lift = 26;
look.leap.tilt = 0.12;
look.stomp = { n: NAMES.airKick, tilt: 0.85, pivot: 125 };           // the same leg, straight down
look.dive = { n: NAMES.flyKick, tilt: 0.62, pivot: 120 };             // the flying kick pointed at the floor
export const jiu = makeBody({
  id: 'jiu', frames: FRAMES, scale: SCALE, art: ['jiu-a', 'jiu-b'], face: [NAMES.idle, 97, 0, 82], look, fidget: 'ready',
  tumble: (u, p) => u < 0.86 ? p('flung', { tilt: 0.3 - u * 0.75 }) : p('down', { lift: 40 * Math.min(1, 7 * (1 - u)) }),
});
