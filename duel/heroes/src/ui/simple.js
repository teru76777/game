// Five buttons instead of ten: 攻擊, 技能 and 大招 work out which key was meant from what is going on. 招式 already does (sim.easy).
// Only the thumbs have it easier; what comes out are the same keys everybody presses.
const ahead = (f, n) => ((n.r ? 1 : 0) - (n.l ? 1 : 0)) * f.face;
// Punch first, kick when the punch is out; far away or under a floating body the kick; in the air in turns, and at last the dive.
export function attack(sim, f) {
  const t = sim.foe(f), a = f.act;
  if (f.y > 0 && (!a || a.soft)) { const d = f.string?.D || 0, k = f.string?.F || 0, now = a ? a.k : ''; if (d > 1 && k > 1) return 'dF'; return now === 'D' || !now && d > k ? 'F' : 'D'; }
  if (a?.k === 'chase') return 'D';
  if (a?.art) return /^214P2?$/.test(a.m) ? 'D' : 'F';
  if (f.follow?.D && !a) return 'D';
  if (a?.k === 'D' || t.knock || t.bounce) return 'F';
  return sim.gap(f) > sim.def(f).normals.D.range - 8 ? 'F' : 'D';
}
export function skill(sim, f, n = f.in || {}) { const x = ahead(f, n); return n.d ? 'E' : x > 0 ? 'W' : x < 0 ? 'R' : 'Q'; }
export function big(sim, f, n = f.in || {}) { const d = sim.def(f).data; return f.energy + 1e-6 >= d.B.cost && !n.d ? 'B' : 'A'; }
export const NAMES = { Q: '氣波', W: '位移', E: '按住蓄力', R: '踢飛', A: '必殺', B: '究極' };
// How a step written for ten buttons reads on five.
export function five(text, energy) {
  return text.replace(/^拳$|^腳$/, '攻擊').replace(/＋拳$/, '＋攻擊').replace(/^按住 E 到滿$/, '按住 下＋技能 到滿').replace(/^E 可按住$/, '下＋技能').replace(/^E$/, '下＋技能').replace(/^Q$/, '技能').replace(/^R$/, '後＋技能').replace(/^方向＋W$/, '前＋技能').replace(/^必殺$/, energy >= 5 ? '下＋大招' : '大招').replace(/^究極$/, '大招');
}
