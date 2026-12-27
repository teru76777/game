// 堂堂 dressed as the hunter: the same poses with a crossbow on the wrist and the big one across his back, plus a few of his own.
import { FRAMES as OLD, SCALE } from './tang-frames.js';
import { FRAMES, MORE } from './van-frames.js';
import { parts, SIZE } from './tang.js';
import { makeBody } from './body.js';
const at = (n, more) => ({ n, ...more }), by = v => Math.round(v * SIZE * 10) / 10, frames = FRAMES.map((f, i) => ({ ...f, hurt: (parts.frames[i] || parts.frames[11]).hurt, neck: f.neck.map(by), lens: f.lens.map(by) }));
export const hunter = makeBody({
  ...parts, id: 'hunter', frames, scale: SCALE / SIZE, art: ['van-a', 'van-b'], face: [3, 86 + FRAMES[3].o[0] - OLD[3].o[0], FRAMES[3].o[1] - OLD[3].o[1], 84],
  look: {
    ...parts.look, aim: at(7), aim2: at(25), lowAim: at(15), airAim: at(15), heavyAim: at(18), skyAim: at(14, { tilt: -0.08 }), kneel: at(15), glasses: at(5), slide: at(16), flipKick: at(10, { pivot: 150 }), charge: at(21),
    ...Object.fromEntries(Object.entries(MORE).map(([k, n]) => [k, at(n)])),
  },
  show: { style: 'night', stance: 'heavyAim', raise: 'glasses' },
});
