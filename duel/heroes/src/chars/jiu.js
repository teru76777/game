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
  // The opening of the big super: larger pictures (r on the sheet, several = hair blowing, o feet, s pixels per unit). Points are in units from the feet, facing right.
  show: { art: 'jiu-ult', raise: { r: [0, 0, 320, 983], o: [136.5, 974.5], s: 3 }, stance: { r: [[324, 0, 368, 916], [696, 0, 368, 916], [1068, 0, 368, 916], [1440, 0, 368, 916]], o: [110.5, 917], s: 3 },
    palms: [[-3, 285], [32, 297]], body: [[50, 260], [17, 228], [70, 191], [66, 110], [4, 60]], eyes: [[26.7, 251.5]], wide: [5.2] },
  // Where the striking (or lifted) foot is in each picture, for the fire.
  hold: [-4, 226], feet: { front: [148, 185], high: [160, 223], flat: [166, 113], heel: [136, 262], flyKick: [172, 131], airKick: [160, 14], flip: [184, 195], sweep: [158, 18], ready: [38, 92], knee: [38, 92], turn: [51, 92], flyKnee: [54, 79] },
  feet2: { front: [0, 10], high: [-3, 10], flat: [35, 35], heel: [-30, 28], flyKick: [-35, 56], airKick: [-24, 34], turn: [0, 10], flyKnee: [-52, 14] },
  tumble: (u, p) => u < 0.86 ? p('flung', { tilt: 0.3 - u * 0.75 }) : p('down', { lift: 40 * Math.min(1, 7 * (1 - u)) }),
});
