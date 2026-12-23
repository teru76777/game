// Two computers run the same match. Each one guesses that the other keeps holding the same keys, and when the real
// keys arrive and differ, it goes back to that moment and plays forward again. Knows nothing about how messages travel.
import { KEYS, noInput } from '../core/sim.js';
export const pack = o => KEYS.reduce((n, k, i) => o[k] ? n | 1 << i : n, 0);
export const unpack = b => { const o = noInput(); KEYS.forEach((k, i) => { if (b >> i & 1) o[k] = 1; }); return o; };
const DELAY = 2, AHEAD = 12, OLD = 90, SEND = 40;      // ticks: own keys wait, furthest guess, kept history, longest message
const STATE = ['f', 'shots', 'freeze', 'phase', 'phaseT', 'time', 'winner', 'wins', 'round', 'tick'];
const mark = e => e.type + (e.i ?? '') + (e.kind || e.k || e.m || e.n || '');

export class Rollback {
  constructor(match, me) {
    this.m = match; this.me = me; this.f = 0;           // f: the next tick to play
    this.mine = Array(DELAY).fill(0); this.theirs = []; this.used = []; this.saved = [this.take()];
    this.conf = -1; this.ack = -1;                      // last tick of theirs we have, last of ours they have
    this.there = 0; this.lead = 0; this.rest = 12;      // where they are, how far ahead they feel
    this.told = new Map(); this.sums = {}; this.torn = false; this.stuck = 0; this.back = 0;
  }
  take() { return structuredClone(Object.fromEntries(STATE.map(k => [k, this.m[k]]))); }
  put(s) { Object.assign(this.m, structuredClone(s)); }
  play(f) {
    const guess = f <= this.conf ? this.theirs[f] : this.conf >= 0 ? this.theirs[this.conf] : 0, both = [];
    this.used[f] = guess; both[this.me] = unpack(this.mine[f] || 0); both[1 - this.me] = unpack(guess);
    this.m.events = []; this.m.step(both); this.saved[f + 1] = this.take(); delete this.saved[f - OLD];
    // A replayed tick repeats what was already seen and heard; only news is passed on.
    const news = this.m.events.filter(e => { const k = mark(e), at = this.told.get(k); this.told.set(k, f); return at === undefined || Math.abs(at - f) > 5 || at === f && this.fresh === f; });
    this.m.events = []; return news;
  }
  // One tick with these keys. Returns the events to show, or null when it has to wait for the other side.
  advance(bits) {
    if (this.f - this.conf > AHEAD) { this.stuck++; return null; }
    this.stuck = 0;
    if (--this.rest <= 0) { this.rest = 10; if (((this.f - this.there) - this.lead) / 2 > 1.2) return null; }      // running early: let them catch up
    this.mine[this.f + DELAY] = bits; this.fresh = this.f; const news = this.play(this.f); this.f++;
    const c = Math.floor((this.conf + 1) / 60) * 60;
    if (c > 0 && c <= this.f && this.sums[c] === undefined && this.saved[c]) { this.sums[c] = this.digest(this.saved[c]); this.check(); }
    return news;
  }
  digest(s) { let h = s.tick | 0; for (const f of s.f) for (const v of [f.x, f.y, f.vx, f.hp, f.energy, f.stun, f.chain]) h = Math.imul(h, 31) + Math.round(v * 64) | 0; return h; }
  check() { if (this.heard && this.sums[this.heard[0]] !== undefined && this.sums[this.heard[0]] !== this.heard[1]) this.torn = true; }
  message() {
    const last = this.f + DELAY - 1, from = Math.max(0, this.ack + 1, last - SEND + 1), c = Math.floor((this.conf + 1) / 60) * 60;
    return { f: from, i: Array.from({ length: Math.max(0, last - from + 1) }, (_, n) => this.mine[from + n] | 0), a: this.conf, t: this.f, d: this.f - this.there, c: this.sums[c] !== undefined ? [c, this.sums[c]] : 0 };
  }
  // Their keys. Returns events that only the corrected past contains.
  hear(p) {
    if (!p || !Array.isArray(p.i) || p.i.length > SEND || !Number.isInteger(p.f)) return [];
    let bad = -1; const news = [];
    p.i.forEach((v, n) => { const f = p.f + n; if (f !== this.conf + 1 || !Number.isInteger(v)) return; this.conf = f; this.theirs[f] = v & 1023; if (f < this.f && this.used[f] !== this.theirs[f] && bad < 0) bad = f; });
    if (Number.isInteger(p.a) && p.a > this.ack && p.a < this.f + DELAY) this.ack = p.a;
    if (p.t > this.there) this.there = p.t; this.lead = +p.d || 0;
    if (Array.isArray(p.c)) { this.heard = p.c; this.check(); }
    if (bad >= 0) { this.back = this.f - bad; this.fresh = -1; this.put(this.saved[bad]); for (let f = bad; f < this.f; f++) news.push(...this.play(f)); }
    return news;
  }
  // Decided only once it follows from both sides' real keys.
  get over() { return this.saved[Math.min(this.conf + 1, this.f)]?.phase === 'over'; }
}
