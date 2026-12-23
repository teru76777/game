// World units are the numbers in the design sheet. Feet on the ground = y 0, y grows upwards.
export const VERSION = '0.17';             // both sides of an online match must agree on this
export const TICKS = 60, DT = 1 / TICKS;
// Left edge 0, right edge `width`. The two can never be further than `apart`, so nobody gets small. zoom is the closest the camera gets.
export const STAGE = { width: 1600, apart: 800, zoom: 1.5 };
export const WALL = 60;                  // closest a body centre gets to either edge
export const right = () => Math.max(800, STAGE.width) - WALL;
export const inside = x => Math.max(WALL, Math.min(right(), x));
export const GRAVITY = 3700;
export const BODY = 38;                  // half width used when two bodies push each other
export const RULES = {
  roundSeconds: 90, winsNeeded: 2, energyMax: 5, energyStart: 3, energyEvery: 3, energyOnHit: 0.25, guardRoll: 1,
  burst: 2, burstRest: 10,               // energy to break out of a combo, and seconds before it can be done again
  // Combos: the same move again keeps `worn` of its stun and `stale` of its damage (punches and kicks do not go stale), a floating body can be hit `juggle` times, and `longest` hits or `tired` seconds end any combo. Each hit does a tenth less than the one before, down to `floor`.
  worn: 0.55, stale: 0.6, juggle: 7, longest: 15, tired: 6, floor: 0.35, counter: 1.35,
  flash: 0.17,                           // seconds a staggered target stays staggered while a super starts up
  down: 0.35, rise: 0.3,                 // seconds on the floor, and untouchable while getting up
};
export const secs = s => Math.max(0, Math.round(s * TICKS));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
