// Boxes are [left, bottom, right, top]. Local boxes face right and are mirrored on demand.
export const place = (b, x, y, face) => face > 0
  ? [x + b[0], y + b[1], x + b[2], y + b[3]]
  : [x - b[2], y + b[1], x - b[0], y + b[3]];
export const touch = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
export const touchAny = (box, list) => list.some(b => touch(box, b));
// Shortest horizontal gap from a centre line to a set of boxes. Every range in the sheet uses this.
export const gapTo = (x, list) => Math.min(...list.map(b => x < b[0] ? b[0] - x : x > b[2] ? x - b[2] : 0));
