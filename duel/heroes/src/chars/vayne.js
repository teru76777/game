// Kit 2 (汎). Punch and kick work already; the four skills wait for their distance sheet.
import { tang } from './tang.js';
import { lee } from './leesin.js';
export const vayne = {
  id: 'vayne', name: '汎組', model: tang, pending: true,
  stats: { ...lee.stats }, normals: structuredClone(lee.normals), moves: structuredClone(lee.moves), arts: structuredClone(lee.arts), data: {}, skills: {}, shots: {}, afterPose: lee.afterPose,
};
