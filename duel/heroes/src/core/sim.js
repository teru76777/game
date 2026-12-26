// The rules. No drawing, no sound, no Math.random: the same inputs always give the same fight,
// so matches can later be replayed or run on two computers at once.
import { DT, STAGE, WALL, GRAVITY, BODY, RULES, secs, clamp, inside, right } from './const.js';
import { place, touch, touchAny } from './boxes.js';
import { common } from './moves.js';
import { art } from './arts.js';
import { motion, remember } from './motion.js';

// S, A and B are the one-button versions of the motions, for touch screens: S picks a move by direction, A and B are the two supers.
export const KEYS = ['l', 'r', 'u', 'd', 'D', 'F', 'Q', 'W', 'E', 'R', 'S', 'A', 'B'];
export const noInput = () => ({ l: 0, r: 0, u: 0, d: 0, D: 0, F: 0, Q: 0, W: 0, E: 0, R: 0, S: 0, A: 0, B: 0 });
const SUPER = { 236236: 'A', 236214: 'B' };
const SUPERS = Object.values(SUPER);
const ACTIONS = ['R', 'E', 'W', 'Q', 'F', 'D'];
const BUFFER = secs(0.3), DOUBLE = 15, TOGETHER = 4;   // ticks between the two taps, and between punch and kick for a roll
const fade = (v, n) => { let r = 1; while (n-- > 0) r *= v; return r; };            // plain multiplying gives the same bits in every browser
const PREFIX = { stand: '', low: 'c', air: 'j' };

const newFighter = (i, char, x) => ({
  i, char: char.id, x, y: 0, vx: 0, vy: 0, px: x, py: 0, face: i ? -1 : 1,
  hp: char.stats.hp, energy: RULES.energyStart, act: null, stun: 0, knock: null, down: 0, safe: 0, flinch: 0, after: null, block: 0, bounce: null, run: 0, skid: 0, sore: null, landAt: -99, duckAt: -99, wary: false, still: 0, chain: 0, began: 0, scale: 1, seen: {}, alone: false, lastHit: -99, juggle: 0, spent: false, follow: null, upAt: -99, downAt: -99, held: 0, string: {}, at: {}, hist: [], used: -1, tap: { dir: 0, t: -99 }, twice: null,
  crouch: false, walk: 0, prev: noInput(), want: null, relock: {}, status: {}, combo: 0, comboDmg: 0, comboT: 0,
});

export class Match {
  constructor(chars, opt = {}) {
    this.chars = chars;
    this.opt = { training: false, freeEnergy: false, ...opt };
    this.wins = [0, 0]; this.round = 0; this.tick = 0; this.events = [];
    this.nextRound();
  }
  nextRound() {
    this.round++;
    this.f = [newFighter(0, this.chars[0], STAGE.width / 2 - 220), newFighter(1, this.chars[1], STAGE.width / 2 + 220)];
    this.shots = []; this.freeze = 0; this.phase = this.opt.training ? 'play' : 'intro'; this.phaseT = 0;
    this.time = secs(RULES.roundSeconds); this.winner = -1;
    this.emit('round', { n: this.round });
  }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  get decided() { return this.wins.some(w => w >= RULES.winsNeeded); }
  def(f) { return this.chars[f.i]; }
  foe(f) { return this.f[1 - f.i]; }

  get width() { return STAGE.width; }

  // ---- geometry -------------------------------------------------------------
  pose(f) { return this.def(f).model.pose(f, this); }
  hurtboxes(f) {
    if (f.knock || f.bounce) return [[f.x - 75, f.y - 25, f.x + 75, f.y + 185]];   // a tumbling body is one steady block
    const p = this.pose(f);
    return this.def(f).model.hurt(p).map(b => place(b, f.x, f.y, f.face * (p.flip ? -1 : 1)));
  }
  // Every range in the design sheet is centre to centre.
  gap(f, t = this.foe(f)) { return Math.abs(t.x - f.x); }
  // Rolls and hops slip past everything that is not locked on.
  dodging(t) { return !!t.act?.safe && t.act.t < t.act.safe; }
  hittable(t, locked = false) { if (locked && t.status.hide) return false; return !t.down && !t.safe && !t.spent && this.phase === 'play' && (locked || !this.dodging(t)); }
  // Only someone standing on the ground with nothing already happening to them. A roll does not help.
  grabbable(t) { return this.phase === 'play' && t.y <= 0 && !t.stun && !t.block && !t.knock && !t.bounce && !t.down && !t.safe && t.hp > 0 && (t.act?.k === 'roll' || !this.dodging(t)); }
  chasable(t) { return !!t.knock?.launch && !t.spent && t.y > 30; }
  skill(f, k) { return this.def(f).skills[k] || (this.def(f).arts?.[k] ? art : common[k]); }
  strike(f) { return f.act && (this.def(f).normals[f.act.m] || this.def(f).arts?.[f.act.m]); }

  // ---- one tick -------------------------------------------------------------
  step(inputs) {
    this.tick++;
    for (const f of this.f) { f.px = f.x; f.py = f.y; }
    for (const s of this.shots) { s.px = s.x; s.py = s.y; }
    for (const f of this.f) this.listen(f, inputs[f.i] || noInput());
    if (this.freeze > 0) { this.freeze--; return; }
    this.phaseT++;
    if (this.phase === 'intro') { if (this.phaseT >= secs(1.3)) { this.phase = 'play'; this.phaseT = 0; this.emit('go'); } return; }
    for (const f of this.f) this.timers(f);
    // Player order alternates so neither side always resolves first.
    const order = this.tick % 2 ? [0, 1] : [1, 0];
    for (const i of order) this.choose(this.f[i]);
    for (const i of order) this.act(this.f[i]);
    for (const i of order) this.move(this.f[i]);
    this.push();
    this.fly();
    if (this.phase === 'play') {
      if (!this.opt.training && --this.time <= 0) {
        const [a, b] = this.f; this.finish(a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1, 'time');
      }
    } else if (this.phase === 'end' && this.phaseT >= secs(2.6)) {
      if (this.decided) { if (this.phase !== 'over') { this.phase = 'over'; this.emit('over', { winner: this.winner }); } }
      else this.nextRound();
    }
  }
  finish(winner, how) {
    if (this.phase !== 'play') return;
    this.phase = 'end'; this.phaseT = 0; this.winner = winner;
    if (winner >= 0) this.wins[winner]++;
    this.emit('end', { winner, how });
  }

  // Presses are remembered briefly, also through hitstop, and fire at the first legal moment.
  listen(f, n) {
    remember(f, n, this.tick);
    for (const k of ACTIONS) if (n[k] && !f.prev[k]) if (k !== 'D' && k !== 'F' && !this.def(f).skills[k]) this.emit('deny', { i: f.i, k, why: 'passive' }); else f.want = { k, t: BUFFER, dir: (n.r ? 1 : 0) - (n.l ? 1 : 0), low: !!n.d };
    if (n.d) f.downAt = this.tick;
    if (n.u && !f.prev.u) { f.jump = 8; f.big = this.tick - f.downAt <= 9; f.upAt = this.tick; }        // down then up at once is a high jump
    for (const k of ['D', 'F']) if (n[k] && !f.prev[k]) {
      if (this.command(f, k)) continue;
      f.alone = this.tick - (f.lastHit ?? -99) >= 12 || this.tick - (f.lastHit ?? -99) <= 3 && f.alone; f.lastHit = this.tick;      // a deliberate pair, not the middle of mashing
      f.at[k] = this.tick;
      if (this.tick - (f.at[k === 'D' ? 'F' : 'D'] ?? -99) <= TOGETHER) { f.want = { k: 'roll', t: BUFFER, dir: (n.r ? 1 : 0) - (n.l ? 1 : 0) }; f.at = {}; }
    }
    if (n.S && !f.prev.S) { const e = this.easy(f, n); if (e.k === 'chase') { f.jump = 8; f.upAt = this.tick; } else if (e.k) f.want = { k: e.k, t: BUFFER, dir: f.face, low: e.low }; }
    for (const k of ['A', 'B']) if (n[k] && !f.prev[k] && this.def(f).skills[k]) { if (f.energy + 1e-6 < this.def(f).skills[k].cost(f, this)) this.emit('deny', { i: f.i, k, why: 'energy' }); else f.want = { k, t: BUFFER, dir: f.face }; }
    if (n.d) f.tap = { dir: 0, t: -99 };           // rolling through down is a motion, not a double tap
    else for (const [k, dir] of [['l', -1], ['r', 1]]) if (n[k] && !f.prev[k]) {
      if (f.tap.dir === dir && this.tick - f.tap.t <= DOUBLE) { f.twice = { dir, t: 8 }; f.tap = { dir: 0, t: -99 }; } else f.tap = { dir, t: this.tick };
    }
    f.in = n; f.prev = { ...n };
  }
  // What the one-button special would do right now: k to start, label to show on the button.
  easy(f, n) {
    const kit = this.def(f), t = this.foe(f), a = f.act;
    if (!kit.easy) return { k: '', label: '沒有招式' };
    if (f.y > 0 && !a?.art && !(a?.k === 'dive' && a.back)) return { k: 'F', low: true, label: kit.data.dive?.label || '俯衝踢' };      // coming off a dive, it is already about the landing
    if ((f.y <= 0 || a?.art && kit.arts[a.m]?.back) && (this.chasable(t) && t.hp > 0 || a?.art && kit.arts[a.m]?.chase)) return { k: 'chase', label: '追上去' };
    const x = ((n.r ? 1 : 0) - (n.l ? 1 : 0)) * f.face, k = kit.easy[(x > 0 ? 'f' : x < 0 ? 'b' : '') + (n.d ? 'd' : '')];
    // Each of them once per combo: after that the button is an ordinary kick. Typed motions are free of this.
    if (f.seen[k] && (t.stun || t.knock || t.bounce) && a?.k !== k && !f.follow) return { k: 'F', label: '腳' };
    return { k, label: (kit.arts[k] || kit.data[k]).label.split(' ')[0] };
  }
  // A motion that ends with punch or kick becomes a move, if this character has one for it.
  command(f, k) {
    for (const m of motion(f, this.tick)) {
      let name = SUPER[m] || m + (k === 'D' ? 'P' : 'K');
      if (SUPER[m] && this.def(f).skills[name] && f.energy + 1e-6 < this.def(f).skills[name].cost(f, this)) { this.emit('deny', { i: f.i, k: name, why: 'energy' }); name = m.slice(3) + (k === 'D' ? 'P' : 'K'); }
      if (!this.def(f).skills[name] && !this.def(f).arts?.[name]) continue;
      f.want = { k: name, t: BUFFER, dir: f.face }; f.used = this.tick; f.at = {};
      return true;
    }
    return false;
  }
  timers(f) {
    if (f.want && !(f.act && !f.act.soft) && --f.want.t <= 0) f.want = null;   // waits out your own skill
    if (f.jump && !f.act?.soft) f.jump--;          // kept while your own punch or kick finishes
    if (f.follow && (--f.follow.t <= 0 || f.stun || f.knock)) f.follow = null;
    if (f.twice && --f.twice.t <= 0) f.twice = null;
    if (f.block) f.block--;
    if (f.flinch) f.flinch--;
    f.still = this.free(f) && !f.act && !f.vx && f.y <= 0 && !f.crouch && !f.wary ? f.still + 1 : 0;
    if (f.safe) f.safe--;
    if (f.after && (f.act || f.stun || f.knock || --f.after.t <= 0)) f.after = null;
    if (f.stun && !--f.stun) f.act = null;
    if (f.down && !--f.down) { f.landAt = this.tick; f.safe = secs(RULES.rise); f.act = null; }
    if (f.spent && !f.knock && !f.bounce && !f.down) f.spent = false;
    for (const k in f.relock) if (--f.relock[k] <= 0) delete f.relock[k];
    for (const k in f.status) if (--f.status[k].t <= 0) { delete f.status[k]; this.emit('statusEnd', { i: f.i, k }); }
    if (f.comboT && !--f.comboT) { f.combo = 0; f.comboDmg = 0; }
    this.def(f).clock?.(f, this);
    if (this.phase === 'play') this.gain(f, DT / RULES.energyEvery);
    if (this.opt.freeEnergy) f.energy = RULES.energyMax;
  }
  gain(f, n) { f.energy = Math.min(RULES.energyMax, f.energy + n); }
  free(f) { return !f.stun && !f.block && !f.down && !f.knock && !f.bounce && f.hp > 0; }
  speed(f) {
    const s = f.status.slow, n = f.in, hunt = f.status.hunt && n && ((n.r ? 1 : 0) - (n.l ? 1 : 0)) * (this.foe(f).x - f.x) > 0 ? this.def(f).data.R.pace : 1;
    return this.def(f).stats.walk * hunt * (s ? 1 - s.power * s.t / s.full : 1);
  }

  // ---- choosing an action ---------------------------------------------------
  choose(f) {
    // Break out of a combo: costs energy, pushes the attacker off, and only once in a while. Supers and throws cannot be left this way.
    if (f.want?.k === 'roll' && this.canBurst(f) && f.alone) { this.burst(f); return; }
    // Spend one energy to roll out of a guard, through the attacker.
    if (f.block && f.want?.k === 'roll' && this.phase === 'play' && f.energy >= RULES.guardRoll) { f.block = 0; f.energy -= RULES.guardRoll; delete f.relock.roll; this.emit('escape', { i: f.i, x: f.x, roll: 1 }); this.cast(f, 'roll', common.roll, this.foe(f).x >= f.x ? 1 : -1); return; }
    if (!this.free(f) || this.phase !== 'play') return;
    const foe = this.foe(f), air = f.y > 0, n = f.in;
    // Late is fine too: up still chases while the target hangs in the air, and punch or kick still continues a string.
    if (f.jump && !f.act && !air && this.chasable(foe)) { const next = f.want; f.jump = 0; if (this.cast(f, 'chase', common.chase, foe.x >= f.x ? 1 : -1)) { if (next && 'DF'.includes(next.k)) f.want = { ...next, low: false }; return; } }     // a punch pressed too early still comes out up there
    if (f.follow && f.want && !f.act && !air && !f.want.low && (foe.stun || foe.knock) && f.follow[f.want.k]) { const k = f.follow[f.want.k]; f.follow = null; if (this.cast(f, k, art, f.face)) return; }
    if (f.want) {
      const { dir, low } = f.want, k = this.def(f).shift?.(f, this, f.want.k) || f.want.k, skill = this.skill(f, k), a = f.act;      // some keys mean something else from a distance
      if (skill) {
        // Punches and kicks cancel into anything. A motion move that connected can be cut short by spending energy.
        if (!a || (a.soft && (k !== 'roll' || a.t < 8)) || (a.art && a.hit && skill.cost(f, this) + (k === 'Q' ? 1 : 0) > 0)) { if (this.cast(f, k, skill, dir)) return; }
      } else if (!this.def(f).normals[k]) f.want = null;      // nothing this one can do
      else if (air && k === 'F' && low && (!a || a.soft && a.hit)) { if (this.cast(f, 'dive', this.skill(f, 'dive'), f.face)) return; }
      else if (!a || a.soft && a.hit && (air ? this.airString(f, k) : a.k === 'D' && k === 'F')) {   // a punch that connects may become a kick; in the air they mix, each at most twice
        if (!a && k === 'D' && dir && !air && !low && this.gap(f) <= this.def(f).moves.grab.range && this.grabbable(foe) && this.cast(f, 'grab', common.grab, dir)) return;
        f.want = null; this.normal(f, k, air ? 'air' : low ? 'low' : 'stand'); return;
      }
    }
    // Once a bolt is away, stepping back, hopping or jumping ends the stance: shoot, move, shoot.
    if (f.act?.loose && !air && (f.twice || f.jump || (n.r ? 1 : 0) - (n.l ? 1 : 0) === -f.face)) f.act = null;
    // A blow that landed can be cut short by jumping.
    if (f.jump && !air && f.act?.soft && f.act.hit && !f.act.trip) f.act = null;
    if (f.act) return;
    if (!air) {
      f.string = {};
      if (foe.x !== f.x) f.face = foe.x > f.x ? 1 : -1;
      if (f.crouch !== !!n.d) f.duckAt = this.tick;
      f.crouch = !!n.d; f.wary = false;
      if (f.twice && !f.crouch) {
        const { dir } = f.twice; f.twice = null;
        if (dir === f.face) f.run = dir; else if (this.cast(f, 'hop', common.hop, dir)) return;
      }
      if (f.run && (f.crouch || f.run !== f.face || !(f.run > 0 ? n.r : n.l))) { if (!f.crouch && !(n.r || n.l)) f.skid = f.run * 9; f.run = 0; }
      if (n.r || n.l || f.crouch || f.jump) f.skid = 0;
      const walk = this.speed(f), pace = f.run ? Math.min(walk * this.def(f).moves.run.speed / this.def(f).stats.walk, Math.max(walk, Math.abs(f.vx)) + 40) : walk;
      if (f.jump && !f.crouch) {
        f.jump = 0; f.vy = this.def(f).stats.jump * (f.big ? 1.22 : 1); f.y = 0.01; f.vx = (n.r - n.l) * pace; f.pace = pace; f.run = 0; this.emit('jump', { i: f.i, big: f.big });
      } else if (f.skid) { f.vx *= 0.8; f.skid -= Math.sign(f.skid); }
      else f.vx = f.crouch || (f.wary = this.threatened(f)) ? 0 : (n.r - n.l) * pace;
    } else f.vx += clamp((n.r - n.l) * (f.pace || this.speed(f)) - f.vx, -30, 30);
  }
  canBurst(f) { const a = this.foe(f).act; return this.phase === 'play' && !!(f.stun || f.knock || f.bounce) && !f.held && !f.spent && f.hp > 0 && !f.relock.burst && f.energy + 1e-6 >= RULES.burst && !(a && (a.k === 'grab' || 'AB'.includes(a.k) && a.step !== 'rest')); }
  burst(f) {
    const t = this.foe(f), dir = t.x >= f.x ? 1 : -1;
    f.energy -= RULES.burst; f.relock.burst = secs(RULES.burstRest); f.want = null; f.stun = f.flinch = 0; f.knock = f.bounce = null; f.spent = false; f.vx = f.vy = 0; f.safe = secs(0.4); f.slide = 0; f.face = dir;
    t.chain = 0; t.seen = {}; t.comboT = t.combo = t.comboDmg = 0; f.juggle = 0;
    if (this.gap(f) < 320 && !t.knock && !t.down) { t.act = null; t.want = null; t.run = 0; t.stun = secs(0.1); t.flinch = 10; t.slide = dir * 2100; if (t.y > 0) { t.vy = 150; t.vx = dir * 320; } }
    this.freeze = Math.max(this.freeze, 10); this.emit('escape', { i: f.i, x: f.x, y: f.y, roll: 2 });
  }
  airString(f, k) { return (f.string[k] || 0) < 2; }
  normal(f, k, stance) {
    const again = stance === 'air' ? (f.string[k] = (f.string[k] || 0) + 1) - 1 : 0;
    f.safe = 0; f.act = { k, m: PREFIX[stance] + k, stance, t: -1, soft: true, hit: false, again, trip: stance === 'low' && k === 'F' }; if (f.run && stance === 'stand') f.slide = f.run * 260; f.run = 0; f.skid = 0;
    if (stance !== 'air') f.vx = 0; delete f.status.hide;
    f.crouch = stance === 'low';
    this.emit('swing', { i: f.i, k, stance });
  }
  // A skill says whether it may start (ready), then owns the fighter through its own tick function.
  cast(f, k, skill, dir) {
    const cost = skill.cost(f, this), why = f.relock[k] ? 'relock' : skill.ready?.(f, this) || (f.energy + 1e-6 < cost ? 'energy' : '');
    if (why === 'wait') return false;          // e.g. needs the ground: keep it buffered
    if (why === 'relock') return false;
    f.want = null;
    if (why) { this.emit('deny', { i: f.i, k, why }); return false; }
    f.energy -= cost; f.crouch = false; f.run = 0; f.skid = 0;
    const foe = this.foe(f); if (SUPERS.includes(k) && foe.stun) foe.stun = Math.max(foe.stun, secs(RULES.flash));
    if (!['roll', 'hop', 'Q'].includes(k)) delete f.status.hide;
    if (k !== 'roll' && k !== 'hop') f.safe = 0;      // whoever attacks can be hit: getting up is no shield for a free kick
    f.act = { k, t: -1, dir: dir || f.face };
    this.emit('cast', { i: f.i, k });
    skill.start(f, this, f.act);
    return true;
  }

  // ---- running an action ----------------------------------------------------
  act(f) {
    const a = f.act;
    if (!a || f.stun) return;
    a.t++;
    const skill = this.skill(f, a.k);
    if (skill) { skill.tick(f, this, a); return; }
    const m = this.strike(f), s = secs(m.startup), e = s + secs(m.active);
    if (a.t >= s && a.t < e && !a.hit) {
      const box = this.normalBox(f), t = this.foe(f);
      if (this.hittable(t) && touchAny(box, this.hurtboxes(t))) {
        a.hit = true;
        this.hit(f, t, { kind: a.k, dmg: m.damage, stun: m.stun, block: m.block, level: m.level, push: m.push, freeze: m.freeze, normal: true, move: a.m, hang: a.stance === 'air', y: (box[1] + box[3]) / 2, knock: m.trip ? { distance: m.trip, seconds: 0.35, lift: 45 } : null });
      }
    }
    if (a.t >= e + secs(m.recovery)) f.act = null;
  }
  normalBox(f) {
    // `range` is centre to centre against a standing opponent, so the box stops where that body begins.
    const m = this.strike(f), [lo, hi] = m.height;
    return place([0, lo, m.range - this.def(this.foe(f)).model.front(f.act.stance === 'air' ? 127 : lo, f.act.stance === 'air' ? 226 : hi), hi], f.x, f.y, f.face);
  }
  normalActive(f) {
    const a = f.act, m = this.strike(f);
    return !!m && a.t >= secs(m.startup) && a.t < secs(m.startup) + secs(m.active);
  }
  end(f) { f.act = null; }
  // Move a dashing body; dashes pass through the other fighter and stop at the walls.
  dash(f, dx, dy = 0) { f.x = inside(f.x + dx); f.y = Math.max(0, f.y + dy); f.vx = 0; f.vy = 0; f.pass = 2; }
  shoot(f, s) { this.shots.push({ i: f.i, x: f.x, px: f.x, y: f.y, gone: 0, ...s }); }
  mark(t, k, seconds, extra = {}) { const n = secs(seconds); t.status[k] = { t: n, full: n, ...extra }; }

  // Caught before your own blow landed: the hit counts as a counter.
  exposed(t) {
    const a = t.act; if (!a || a.hit || a.met || ['roll', 'hop', 'W', 'chase'].includes(a.k) || a.k === 'Q' && a.safe) return false;
    const m = this.strike(t); if (m) return a.t < secs(m.startup) + secs(m.active);
    return a.k === 'grab' ? !a.caught : a.k === 'A' || a.k === 'B' ? a.step === 'rush' : !!a.second || a.t <= secs(this.def(t).data[a.k]?.startup || 0);
  }

  // ---- landing a hit --------------------------------------------------------
  // Standing still or stepping back with the stick held away from the attack. Low needs a crouch, high needs to stand.
  guards(t, dir, level) {
    if (level === 'none' || t.stun || t.knock || t.bounce || t.down || t.act || t.run || t.y > 0 || t.hp <= 0) return false;
    if (!t.block && !(dir > 0 ? t.in.r && !t.in.l : t.in.l && !t.in.r)) return false;
    return level === 'low' ? !!t.in.d : level === 'high' ? !t.in.d : true;
  }
  // Holding back while something is coming plants the feet instead of walking out of range.
  threatened(f) {
    const t = this.foe(f), n = f.in, away = t.x > f.x ? n.l && !n.r : n.r && !n.l;
    if (!away) return false;
    if (this.shots.some(s => s.i !== f.i && !s.gone && (f.x - s.x) * s.dir > 0 && Math.abs(f.x - s.x) < 420)) return true;
    const a = t.act, m = a && this.strike(t);
    if (m) return a.t < secs(m.startup) + secs(m.active) && this.gap(f) < m.range + (m.step || 0) + 40;
    const r = a && this.skill(t, a.k).reach, far = typeof r === 'function' ? r(t, a) : r; return far > 0 && this.gap(f) < far;
  }
  guard(f, t, h, dir) {
    let dmg = Math.round(h.dmg * (h.chip || 0)), soak = 0;
    const sh = t.status.shield;
    if (sh) { soak = Math.min(sh.hp, dmg); sh.hp -= soak; dmg -= soak; if (sh.hp <= 0) { delete t.status.shield; this.emit('shieldBreak', { i: t.i }); } }
    dmg = Math.min(dmg, t.hp - 1); t.hp -= dmg;                    // guarding never loses the round
    t.block = secs(h.block ?? 0.25); t.crouch = !!t.in.d;
    this.shove(f, t, dir, (h.push || 14) * 1.6, h.normal || h.wall);
    this.freeze = Math.max(this.freeze, Math.min(7, h.freeze || 0));
    this.emit('guard', { i: f.i, t: t.i, kind: h.kind, dmg: dmg + soak, x: t.x - dir * 48, y: Math.min(h.y ?? 160, t.crouch ? 130 : 210), dir });
    return 'guard';
  }
  // Someone pushed into the wall hands the push back, so a corner is not a trap for punches.
  shove(f, t, dir, push, normal) {
    if (normal && (t.x <= WALL + 2 || t.x >= right() - 2) && f.y <= 0) f.slide = -dir * push * 8; else t.slide = dir * push * 8;
  }
  hit(f, t, h) {
    const dir = h.dir || (t.x === f.x ? f.face : Math.sign(t.x - f.x));
    if (this.guards(t, dir, h.level || 'mid')) return this.guard(f, t, h, dir);
    // The longer the same combo runs, the less each hit does.
    const air = !!(t.knock || t.bounce), set = h.scale !== undefined, counter = !set && this.exposed(t);
    if (!(t.stun || air || t.down)) { f.chain = 0; f.began = this.tick; f.seen = {}; t.juggle = 0; }
    f.chain++; f.scale = h.scale ?? Math.max(RULES.floor, 1 - 0.1 * (f.chain - 1));
    // Repeating a move holds the target for less and less time, so no two moves can loop.
    const move = h.move || h.kind, worn = set ? 1 : fade(RULES.worn, f.seen[move] || 0); f.seen[move] = (f.seen[move] || 0) + 1;
    let dmg = Math.round(h.dmg * f.scale * (set || h.normal || move === '22P' ? 1 : fade(RULES.stale, f.seen[move] - 1))), soak = 0;
    dmg += Math.round((this.def(f).extra?.(f, t, this, h) || 0) * f.scale); delete t.status.hide; delete t.status.pin;
    const sh = t.status.shield;
    if (sh) { soak = Math.min(sh.hp, dmg); sh.hp -= soak; dmg -= soak; if (sh.hp <= 0) { delete t.status.shield; this.emit('shieldBreak', { i: t.i }); } }
    dmg = Math.min(dmg, t.hp - (h.spare ? 1 : 0));             // spare: this one never finishes the round, the last blow of the move does
    if (this.opt.training && t.hp - dmg < 1) t.hp = this.def(t).stats.hp; else t.hp -= dmg;
    const ls = f.status.lifesteal;
    let heal = 0;
    if (ls && dmg) { heal = Math.min(this.def(f).stats.hp - f.hp, Math.round(dmg * ls.power)); f.hp += heal; }
    if (h.normal) this.gain(f, RULES.energyOnHit);
    f.combo = f.comboT ? f.combo + 1 : 1; f.comboDmg = (f.combo > 1 ? f.comboDmg : 0) + dmg + soak; f.comboT = secs(1.1);
    const lying = t.down && !h.knock;           // only lock-on attacks get here; they hurt but do not lift
    const duck = t.crouch && t.y <= 0 ? 1 : 0; t.want = null; t.crouch = false; t.act = null; t.knock = null; t.bounce = null; t.block = 0; t.run = 0; t.skid = 0; t.flinch = 10; t.sore = { at: h.y === undefined ? 160 : h.y - t.y, hard: (h.freeze || 0) + (counter ? 5 : 0), k: h.kind, duck, spike: h.knock?.spike ? 1 : 0, n: f.chain };
    t.stun = lying ? 0 : secs((h.stun || 0) * worn * (counter ? RULES.counter : 1));
    let k = h.knock;
    // So does a motion move that already landed once in it: one key held and mashed is not a combo.
    const art = /^\d+[PK]$/.test(move) && move !== '22P', over = f.chain >= RULES.longest || art && f.seen[move] > 1 || move !== '22P' && this.tick - f.began > secs(RULES.tired);
    if (!lying && !set) {
      if (air) t.juggle += h.heft || 1;               // some blows use up more of the fall than others
      // A floating body is popped up again by anything that does not send it flying.
      if (air && !k) k = { distance: 10 + (h.push || 0) * 0.6, seconds: Math.max(0.48, 0.64 - 0.02 * t.juggle), lift: Math.max(40, 92 - 7 * t.juggle) };
      // Whoever hits a floating body in mid-air hangs there with it.
      if (air && h.hang && f.y > 0) { f.vy = Math.max(f.vy, 360); f.vx = dir * clamp((this.gap(f) - 95) * 4, -120, 360); }
      else if (!k && over) k = { distance: 110, seconds: 0.5, lift: 90 };
      if (t.juggle >= RULES.juggle || over) t.spent = true;
    }
    if (k) {
      t.stun = 0; t.face = -dir;
      t.knock = { dir, v: k.distance / k.seconds, t: secs(k.seconds), full: secs(k.seconds), y0: t.y, lift: k.lift ?? 130, bounce: k.bounce || 0, wall: k.wall || null, pin: k.pin || 0, spike: !!k.spike, launch: !!k.launch };
    } else if (!lying) { this.shove(f, t, dir, h.push || 0, h.normal || h.wall); if (t.y > 0) { t.vy = 420; t.vx = dir * 120; } }
    this.freeze = Math.max(this.freeze, (h.freeze || 0) + (counter ? 5 : 0));
    this.emit('hit', { counter, freeze: h.freeze || 0, i: f.i, t: t.i, kind: h.kind, move, dmg: dmg + soak, soak, heal, x: t.x - dir * 40, y: h.y ?? t.y + 160, dir, combo: f.combo });
    if (t.hp <= 0) {
      t.hp = 0; if (lying) t.down = 1e9; else if (!t.knock) { t.stun = 0; t.knock = { dir, v: 330, t: secs(0.6), full: secs(0.6), y0: t.y, lift: 130 }; }
      this.freeze = Math.max(this.freeze, 16); this.finish(f.i, 'ko');
    }
    return 'hit';
  }

  // ---- bodies ---------------------------------------------------------------
  move(f) {
    if (f.held) { f.held--; return; }             // someone else is moving this body
    if (f.pass) f.pass--;
    if (f.knock) {
      const k = f.knock, u = 1 - k.t / k.full;
      const x = f.x + k.dir * k.v * DT; f.x = inside(x);
      f.y = Math.max(0, k.y0 * (1 - u) + 4 * k.lift * u * (1 - u));
      if (f.x !== x && k.v > 600 && !k.splat) {
        k.splat = true; this.freeze = Math.max(this.freeze, 9); this.emit('wall', { i: f.i, x: k.dir > 0 ? f.x + WALL : f.x - WALL, y: f.y + 130, dir: k.dir });
        // Nailed there: held upright against it, open to whatever comes.
        if (k.pin && f.hp > 0) { f.knock = null; f.y = f.vy = f.vx = 0; f.stun = secs(k.pin); f.flinch = 10; f.sore = { at: 160, hard: 14 }; f.face = -k.dir; this.mark(f, 'pin', k.pin, { dir: k.dir }); return; }
        // Comes back off the wall, never past the one who sent it there.
        if (k.wall) { const n = secs(k.wall.seconds), back = Math.max(40, Math.min(k.wall.distance, this.gap(f) - 90)); f.knock = { dir: -k.dir, v: back / k.wall.seconds, t: n, full: n, y0: f.y, lift: k.wall.lift, bounce: k.bounce, wall: null, splat: true }; return; }
      }
      if (--k.t <= 0) { f.knock = null; f.y = 0; f.vy = 0; f.vx = 0; if (k.bounce && f.hp > 0) f.bounce = { t: secs(k.bounce), full: secs(k.bounce) }; else f.down = f.hp > 0 ? secs(RULES.down) : 1e9; this.emit('land', { i: f.i, hard: true, spike: k.spike }); }
      return;
    }
    if (f.bounce) {                              // one bounce off the floor: still open to a follow-up
      const b = f.bounce, u = 1 - b.t / b.full; f.y = 4 * (b.high ?? 95) * u * (1 - u); if (b.v) f.x = inside(f.x + b.dir * b.v * DT);
      if (--b.t <= 0) { f.bounce = null; f.y = 0; f.down = f.hp > 0 ? secs(RULES.down) : 1e9; this.emit('land', { i: f.i }); }
      return;
    }
    if (f.down) return;
    if (f.slide) { f.x = inside(f.x + f.slide * DT); f.slide *= 0.86; if (Math.abs(f.slide) < 12) f.slide = 0; }
    if (f.act?.fixed) return;                    // the action moves the body itself
    if (f.stun && f.y <= 0) f.vx = 0;
    f.x = inside(f.x + f.vx * DT);
    f.walk = f.y <= 0 && f.vx && !f.act ? f.walk + f.vx * DT * f.face : 0;
    if (f.y > 0) {
      f.vy -= GRAVITY * DT; f.y += f.vy * DT;
      if (f.y <= 0) { f.landAt = this.tick; f.y = 0; f.vy = 0; if (f.act?.stance === 'air') f.act = null; if (!f.act) f.vx = 0; this.emit('land', { i: f.i }); }
    }
  }
  push() {
    const [a, b] = this.f;
    // One screen is all there is: whoever was moving away is held back.
    const far = Math.abs(b.x - a.x) - STAGE.apart;
    if (far > 0) { const s = Math.sign(b.x - a.x), oa = Math.max(0, (a.px - a.x) * s), ob = Math.max(0, (b.x - b.px) * s), sum = oa + ob, u = sum ? oa / sum : 0.5; a.x += s * far * u; b.x -= s * far * (1 - u); }
    if (a.pass || b.pass || a.knock || b.knock || a.bounce || b.bounce || a.down || b.down || Math.abs(a.y - b.y) > 150) return;
    const d = b.x - a.x, over = BODY * 2 - Math.abs(d);
    if (over <= 0) return;
    const s = d > 0 ? 1 : d < 0 ? -1 : (a.face > 0 ? 1 : -1);
    a.x = inside(a.x - s * over / 2); b.x = inside(b.x + s * over / 2);
    const left = BODY * 2 - Math.abs(b.x - a.x);
    if (left > 0) { if (a.x <= WALL || a.x >= right()) b.x += s * left; else a.x -= s * left; }
  }
  fly() {
    for (const s of this.shots) {
      if (s.gone) { s.gone++; continue; }
      const f = this.f[s.i], t = this.foe(f), step = Math.min(s.speed * DT, s.left), from = s.x;
      s.x += s.dir * step; s.left -= step; if (s.vy) s.y += s.vy * DT;
      if (s.breaks) for (const o of this.shots) if (o.i !== s.i && !o.gone && !o.breaks && Math.abs(o.x - s.x) < 90 && Math.abs(o.y - s.y) < 90) { o.gone = 1; this.emit('fizzle', { x: o.x, y: o.y, kind: o.kind }); }
      const [w, h] = s.size, box = [Math.min(from, s.x) - w / 2, s.y - h / 2, Math.max(from, s.x) + w / 2, s.y + h / 2];
      if (this.hittable(t) && touchAny(box, this.hurtboxes(t))) { s.gone = 1; this.def(f).shots[s.kind].hit(f, t, this, s); }
      else if (s.left <= 0.01 || s.x < 0 || s.x > STAGE.width || s.y < 0) { s.gone = 1; this.emit('fizzle', { x: s.x, y: s.y, kind: s.kind }); }
    }
    this.shots = this.shots.filter(s => s.gone < 2);
  }
}
export { touch, place };
