// World units are the numbers in the design sheet. Feet on the ground = y 0, y grows upwards.
export const TICKS = 60, DT = 1 / TICKS;
export const MAP = 2500;                 // left edge 0, right edge 2500
export const WALL = 60;                  // closest a body centre gets to either edge
export const GRAVITY = 3700;
export const BODY = 38;                  // half width used when two bodies push each other
export const RULES = {
  roundSeconds: 90, winsNeeded: 2, energyMax: 5, energyStart: 3, energyEvery: 3, energyOnHit: 0.25, guardRoll: 1,
};
export const secs = s => Math.max(0, Math.round(s * TICKS));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
