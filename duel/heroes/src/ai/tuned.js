// How the strongest computer weighs things. tools/train.mjs changes these by playing against itself; a change stays only when it wins.
export const TUNED = { eager: 60.9, vary: 45, busy: 33.4, poke: 0.236, fear: 180, hurt: 1.15, met: 14, worth: 0.462, cost: 14, repeat: 26, good: 1.12, bad: 0.72, space: 265, meaty: 130, chase: 0.5, late: 4.67, lateVary: 12, parry: 25, looks: 4, lift: 90, next: 0.7, burst: 0.512, rise: 0, sight: 30, thrift: 16, wild: 0, press: 0, caution: 0.9, lag: 3, hop: 0, fall: 0, replies: 9, sure: 0.5, span: 60, wings: 1, sky: 0.95, after: 14, snap: 1, cut: 1, every: 2, bore: 240, dare: 0.6, wary: 0, flee: 0.5, far: 0, corner: 0, back: 0.55, hunt: 0, shoot: 0, keep: 0 };
// Where 汎 differs: he stands further off, likes room, and spends on the hunt.
export const TUNED_VAN = { space: 390, meaty: 310, far: 40, corner: 30, back: 0.8, hunt: 0.5, shoot: 0.3, keep: 0.1, bore: 150 };
// And what kit 1 has to change against him: look at more answers, and come closer.
export const TUNED_LEE_VAN = { snap: 2, bore: 120, eager: 45 };
