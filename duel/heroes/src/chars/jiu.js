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
  // The opening of the big super: large pictures (r on the sheet, o feet, s pixels per unit), and where the eyes are, in units from the feet.
  show: { art: 'jiu-ult', stance: { r: [0, 0, 760, 1693], o: [221, 1695], s: 6 }, raise: { r: [764, 0, 462, 696], o: [229, 697], s: 3 }, eyes: [[19.8, 252], [29.6, 250.6]], wide: [5.4, 3.9], head: [16, 243], near: 4.3 },
  tumble: (u, p) => u < 0.86 ? p('flung', { tilt: 0.3 - u * 0.75 }) : p('down', { lift: 40 * Math.min(1, 7 * (1 - u)) }),
});
