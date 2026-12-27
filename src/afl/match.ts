// Aussie rules, by the 2026 Laws of the AFL: an oval, four posts, eighteen a side, marks, bounces, ball-ups and boundary throw-ins.
// It is the same engine as the Gaelic games, with the same physics and the same bodies. Only what the rule book changes is here.
import { KIN } from './league';
import { Match, DT, type Hold } from '../sim/match';
import { SHERRIN, solveKick } from '../sim/ball';
import { bestTarget } from '../sim/brain';
import { AFL, goalDist, outward, type Pitch } from '../sim/pitch';
import { angDiff, clamp, lerp } from '../sim/rng';
import { ACT, type Ev, type EvType, type Input, type MatchOpts, type Person, type Pl, type SetPiece, type SetType, type Side } from '../sim/types';
import { aflShape, centreSpot, stops, think, wantShot } from './brain';

export const AFL_PITCH: Pitch = { hl: 80, hw: 66, oval: true };
/** This near the boundary, a man in a marking contest punches the ball out over it. */
const EDGE = .56;
/** Seconds on the ball after which the computer's man has had his chance to get rid of it. In 2024 the AFL paid 8 to 12 free kicks a game for holding the ball, about one tackle in ten. */
const PRIOR = .75;
/** Where play starts again: at the umpire's feet, or for a boundary throw-in, where it will come down (`cx`, `cz`). */
export interface Stop { kind: 'centre' | 'ballup' | 'boundary'; x: number; z: number; cx: number; cz: number }
const CENTRE: Stop = { kind: 'centre', x: 0, z: 0, cx: 0, cz: 0 };

export class AflMatch extends Match {
  override stop: Stop = CENTRE; private due: Stop | null = null; /** How well each side's ruckman was timed by a person, 0 to 1. */ leap: [number, number] = [0, 0]; /** Running in to kick a set shot. */ runUp: { p: Pl; o: { pow?: number; mis?: number; aim?: number }; t: number } | null = null; private cleared = true; private in50: [boolean, boolean] = [false, false]; private before: Input[] = []; private rested = new Map<string, number>();
  constructor(o: MatchOpts) { super({ ...o, pitch: o.pitch ?? AFL_PITCH }); this.kind = SHERRIN; this.bench = [0, 1].map(s => this.panels[s].map((_, i) => i).slice(18, 23)) as [number[], number[]]; this.toThrowIn(); }

  // ---------- the oval
  outside(x: number, z: number, pad = 0) { return outward(this.pitch, x, z, pad) > 1; }
  within(x: number, z: number, mx: number): [number, number] { const L = this.pitch; x = clamp(x, -L.hl + mx, L.hl - mx); const k = outward(L, x, z, -mx); return k > 1 ? [x / k, z / k] : [x, z]; }
  spot(slot: number, bu: number, bz: number) { return aflShape(this, slot, bu, bz); }
  range(p: Pl) { return 38 + 20 * p.at.kick; }
  /** 0 in a short match, where everything is quick, and 1 in a match of full length, where a man with a mark takes his time. */
  get pace() { return this.o.human[0] || this.o.human[1] ? clamp((this.halfSecs - 240) / 960, 0, .5) : clamp((this.halfSecs - 240) / 960, 0, 1); }
  /** How far a man can run in this direction before somebody is in the way. */
  clearAlong(p: Pl, h: number) { const c = Math.cos(h), z = Math.sin(h); let clear = 9; for (const o of this.pl) { if (o.side === p.side || o.off > 0) continue; const ox = o.x + o.vx * .3 - p.x, oz = o.z + o.vz * .3 - p.z, D = Math.hypot(ox, oz); if (D > 9) continue; const a = ox * c + oz * z, l = Math.abs(-ox * z + oz * c); if (a > -.3 && l < 1.8) clear = Math.min(clear, Math.max(.2, a)); } return clear; }
  clear(p: Pl) { return this.clearAlong(p, Math.atan2(p.mz || -p.z, p.mx || this.dir[p.side])); }

  // ---------- what is counted
  ev(type: EvType, side: Side, p = -1, v?: number, s?: string, q?: number) {
    if (this.stats && p >= 0 && (type === 'kick' || type === 'hand')) { const k = type === 'kick' ? 'kicks' : 'hands'; this.stats[side][k]++; this.sheet(this.pl[p])[k]++; } super.ev(type, side, p, v, s, q);
  }

  // ---------- ball-ups and throw-ins
  toThrowIn() {
    const T = this.due ?? CENTRE; this.due = null; this.stop = T; this.phase = 'throwin'; this.pt = 0; this.owner = -1; this.set = this.next = this.shot = this.go = this.held = null; this.live = false; this.hands = 0; this.contest = false; this.leap = [0, 0]; this.runUp = null; this.intended = -1; this.lastTouch = this.lastKick = -1;
    Object.assign(this.ball, { x: T.x, y: 1.3, z: T.z, vx: 0, vy: 0, vz: 0, curl: 0, rest: false }); if (T.kind !== 'centre') return;
    for (const p of this.pl) { const [u, w] = centreSpot(this, p.slot), d = this.dir[p.side], x = u * d, z = w * d; if (Math.hypot(p.x - x, p.z - z) < 3 && this.tick > 0) continue; p.x = x; p.z = z; p.vx = p.vz = 0; p.face = d > 0 ? 0 : Math.PI; p.act = 0; p.arg = null; p.run = null; p.lagX = x; p.lagZ = z; p.y = p.carry = p.hold = 0; }
  }
  /** The umpire takes the ball and will throw it up, or in from the boundary line. */
  restart(kind: Stop['kind'], x: number, z: number, wait = .9) {
    if (this.drill && !this.drill.award('sideline', 0, kind)) { this.phase = 'dead'; this.pt = -99; this.next = this.set = this.shot = this.go = null; return; }
    this.centre(wait); this.runUp = null; let cx = x, cz = z; if (kind === 'boundary') { const L = Math.hypot(x, z) || 1, k = this.outside(x * .98, z * .98, 0) ? .98 : 1; x *= k; z *= k; cx = x - x / L * 13; cz = z - z / L * 13; } else [cx, cz] = [x, z] = this.within(x, z, 5);
    this.due = { kind, x, z, cx, cz }; this.stop = this.due; this.ev('whistle', 0); if (kind !== 'centre') this.ev(kind, 0, -1, 0);
  }
  /** Training: a ball-up in the middle, with the umpire ready to throw it. */
  ballUp() { this.due = null; this.toThrowIn(); this.pt = .6; }
  protected throwUp() {
    const T = this.stop, b = this.ball; this.contest = true; this.cleared = false; this.flight = 0; b.y = 2.1;
    if (T.kind === 'boundary') Object.assign(b, solveKick(b.x, b.y, b.z, T.cx, 2.9, T.cz, .98, this.kind, { x: 0, z: 0 })); else { b.vy = 9.4; b.vx = b.vz = 0; }
  }
  /** Seconds until the ball falls to this height. */
  fallTo(y: number) { const b = this.ball, f = b.vy * b.vy + 19.6 * (b.y - y); return f > 0 ? (b.vy + Math.sqrt(f)) / 9.8 : 0; }
  /** Both ruckmen are there, or it has waited long enough. */
  private ready() { const T = this.stop, near = (r: number) => [0, 1].every(s => { const p = this.pl[s * 18 + 15]; return p.off > 0 || Math.hypot(p.x - T.cx, p.z - T.cz) < r; }); if (near(T.kind === 'centre' ? 4 : 2.4)) return true; if (this.waited < 7) return false; for (const s of [0, 1]) { const p = this.pl[s * 18 + 15]; p.x = T.cx - this.dir[p.side] * 1.1; p.z = T.cz; } return true; }
  private waited = 0; private scrum = 0;
  /** Two big men in the air, and a hand to it. */
  private tap() {
    const b = this.ball; if (b.vy >= 0 || b.y > 3.05) return; this.contest = false; const T = this.stop, R = [0, 1].map(s => this.pl[s * 18 + 15]).filter(p => p.off <= 0 && Math.hypot(p.x - b.x, p.z - b.z) < 1.9); this.lastTouch = this.lastKick = -1; if (!R.length) return;
    const val = (p: Pl) => p.at.jmp * .55 + p.at.str * .4 + p.y * .5 + (this.isHuman(p.id) ? this.leap[p.side] * .5 - .1 : .16 * this.skill[p.side].tackle) + this.r.normal(.13), w = this.drill && !this.drill.full ? R.find(p => (p.side === 0) === this.leap[0] > .5) ?? R[0] : R.sort((a, c) => val(c) - val(a))[0], s = w.side; this.stats[s].taps++; this.sheet(w).taps++;
    const i = this.pressed(w), hum = this.isHuman(w.id) && Math.hypot(i.x, i.z) > .3, mates = this.pl.filter(p => p.side === s && p !== w && p.off <= 0 && this.dist(p, w) < 9), open = (p: Pl) => (hum ? Math.cos(angDiff(Math.atan2(p.z - w.z, p.x - w.x), Math.atan2(i.z, i.x))) * 4 : 0) + Math.min(5, ...this.pl.filter(q => q.side !== s && q.off <= 0).map(q => this.dist(p, q))) + this.r.normal(1), to = mates.sort((a, c) => open(c) - open(a))[0];
    const good = to && this.r.chance(clamp(.36 + (w.at.hands - .75) * .8 + (this.isHuman(w.id) ? this.leap[s] * .45 : 0), .15, .9)), a = good ? Math.atan2(to.z - w.z, to.x - w.x) + this.r.normal(.12) : this.r.range(-3.14, 3.14), D = good ? this.dist(to, w) : this.r.range(2, 6);
    Object.assign(b, solveKick(b.x, b.y, b.z, b.x + Math.cos(a) * D, good ? 1.2 : .3, b.z + Math.sin(a) * D, .1, this.kind, { x: 0, z: 0 })); b.rest = false; for (const p of R) p.noTouch = .7; this.lastTouch = w.id; this.prevOwner = w.id; this.intended = good ? to.id : -1; this.flight = 0; this.flightKick = false; this.pathAge = 99; this.ev('tap', s, w.id, good ? 1 : 0, T.kind, good ? to.id : -1);
  }

  step(inputs?: [Input, Input]) {
    if (this.phase === 'throwin' && this.pt < 1.6) { this.waited += DT; if (this.pt > 1.3 && !this.ready()) this.pt = 1.3; } else this.waited = 0;
    if (this.phase === 'dead' && this.next === 'throwin' && !this.hooter) this.clock -= this.o.practice ? 0 : DT; // the clock stops until it is thrown up
    super.step(inputs); if (this.phase !== 'set') this.runUp = null; if (this.phase !== 'play') return; const b = this.ball;
    if (!this.cleared && !this.contest && Math.hypot(b.x - this.stop.cx, b.z - this.stop.cz) > 15) { this.cleared = true; if (this.owner >= 0 || this.lastTouch >= 0) this.stats[this.pl[this.owner >= 0 ? this.owner : this.lastTouch].side].clear++; }
    if (this.owner < 0 && !this.contest && !this.shot && b.y < 1.2 && !this.drill) { let a = 0, c = 0; for (const p of this.pl) if (p.off <= 0 && Math.hypot(p.x - b.x, p.z - b.z) < 3) p.side ? a++ : c++; this.scrum = a > 1 && c > 1 ? this.scrum + DT : Math.max(0, this.scrum - DT * 2); if (this.scrum > .75) { this.scrum = 0; return this.restart('ballup', b.x, b.z, .9); } } // a heap of men on the ball, and nobody getting it out
    for (const s of [0, 1] as Side[]) { const inn = this.gd(s, b.x, b.z) < AFL.arc; if (inn && !this.in50[s] && this.lastTouch >= 0 && this.pl[this.lastTouch].side === s) this.stats[s].in50++; this.in50[s] = inn; }
  }
  protected minds(dt: number) { think(this, dt); }
  protected swap(s: Side) { super.swap(s); [this.before[0], this.before[1]] = [this.before[1], this.before[0]]; }
  protected person(s: Side, i: Input, dt: number) {
    const old = this.before[s], down = (k: 'act' | 'shoot' | 'hand') => i[k] && !old?.[k]; this.before[s] = { ...i };
    if (this.seat && (this.contest || this.phase === 'throwin')) { this.hs[s].prev = { ...i }; return; } /* one of the two jumps for it */ if (this.contest || this.phase === 'throwin') { const p = this.pl[s * 18 + 15], h = this.hs[s], H = this.hero(s); if (H < 0 || H === p.id) { h.active = p.id; h.kind = ''; h.prev = { ...i }; if (this.contest && !this.leap[s] && (down('act') || down('shoot') || down('hand'))) { this.leap[s] = Math.max(.01, 1 - Math.abs(this.fallTo(2.9) - .3) / .45); if (!p.act) this.jump(p); } else if (H >= 0 && this.o.simple?.[s] && this.contest && !this.leap[s] && this.fallTo(2.9) < .22) { this.leap[s] = .5; if (!p.act) this.jump(p); } /* with two buttons he goes up by himself, only not as well as when it is timed */ return; } }
    const S = this.set; if (this.runUp) return; if (S && this.phase === 'set' && S.side === s && this.mine(S.taker) && (this.o.pair !== s || this.onBall === this.seat) && !S.shot && S.t > .25 && i.sprint && Math.hypot(i.x, i.z) > .4 && this.hs[s].fresh && this.owner === S.taker) return this.playOn(this.pl[S.taker]);
    super.person(s, i, dt);
  }

  // ---------- frees, marks and kick-ins
  award(o: { type: SetType; side: Side; x: number; z: number }, note = '', wait = 1) {
    super.award(o, note, wait); const S = this.next as SetPiece | null; if (S && typeof S === 'object' && S.taker < 0) S.taker = this.taker(S, S.x, S.z); if (S && typeof S === 'object' && o.type === 'free' && note !== 'Mark') this.cleared = true;
  }
  private taker(S: { side: Side; type: SetType }, x: number, z: number) { const T = this.pl.filter(p => p.side === S.side && p.off <= 0); return T.sort((a, b) => Math.hypot(a.x - x, a.z - z) - (S.type === 'kickout' ? a.at.kick * 30 - (a.slot > 5 ? 200 : 0) * -1 : 0) - Math.hypot(b.x - x, b.z - z) + (S.type === 'kickout' ? b.at.kick * 30 - (b.slot > 5 ? 200 : 0) * -1 : 0))[0].id; }
  awardFree(side: Side, x: number, z: number, note: string, victim = -1) {
    [x, z] = this.within(x, z, .6); const c = victim >= 0 && this.pl[victim].side === side ? this.pl[victim] : null; this.award({ type: 'free', side, x, z }, note, note === 'Out on the full' ? 1.2 : .8); const S = this.next as SetPiece; if (!S || typeof S !== 'object' || S.side !== side) return; if (c) S.taker = c.id;
    if (c && c.act !== ACT.fall) { this.go = { p: c.id, side, t: 0, x: c.x, z: c.z, mark: true }; this.owner = c.id; }
  }
  beginSet() {
    super.beginSet(); const S = this.set; if (!S || this.phase !== 'set') return; const t = this.pl[S.taker]; this.runUp = null; S.hands = true; if (!this.drill) S.shot = S.type !== 'kickout' && wantShot(this, S, t); const k = this.pace; S.think = S.type === 'kickout' ? .8 + this.r.next() * (1 + 3 * k) : S.shot ? 1.4 + this.r.next() + 9 * k : .15 + 2.5 * k + this.r.next() * (.9 + 10 * k);
  }
  setStance(S: SetPiece): [number, number] { const a = this.setHeading(S), back = S.shot ? 9 : S.type === 'kickout' ? .4 : 3.6; return this.within(S.x - Math.cos(a) * back, S.z - Math.sin(a) * back, .2); /* there may be no room behind him at the fence */ }
  /** Set shots start with a run-up. */
  shoot(p: Pl, o: { pow?: number; mis?: number; aim?: number } = {}) {
    const S = this.set; if (S && S.taker === p.id && this.phase === 'set' && Math.hypot(p.x - S.x, p.z - S.z) > 3.4) { if (this.runUp || this.busy(p)) return false; this.runUp = { p, o, t: 0 }; return true; } return super.shoot(p, o);
  }
  /** The oval ball is harder to land on a man's chest than a round one. */
  kickpass(p: Pl, to: Pl | null, x?: number, z?: number, over = 0) { const ok = super.kickpass(p, to, x, z, over); if (ok && p.arg && !this.drill) p.arg.err! *= 1.1; return ok; }
  strike() { const R = this.runUp; this.runUp = null; if (R) super.shoot(R.p, R.o); }
  /** Round the body, bending back towards goal: for a man with somebody on him, or with no angle. */
  shootLow(p: Pl, _aim: number, _pow = .8, mis = 1) {
    if (this.busy(p)) return false; if (this.set?.taker === p.id) return this.shoot(p); const s = this.dir[p.side], d = this.gd(p.side, p.x, p.z), wide = Math.abs(Math.atan2(p.z, this.pitch.hl - p.x * s)), bend = clamp(wide, 0, 1.2) * .07 * Math.sign(p.z || 1) * s;
    return this.start(p, ACT.shoot, { x: this.pitch.hl * s, y: 4, z: 0, loft: .8, err: this.spread(p, d, false) * (1.16 - Math.min(.3, wide * .25)) * mis * (this.isHuman(p.id) ? 1 : .35 + .65 * this.skill[p.side].err), curl: bend, kind: 'point', pow: 1 });
  }
  fist() { return false; }
  /** He does not stop: the umpire calls play on. */
  playOn(p: Pl) { this.phase = 'play'; this.pt = 0; this.set = null; this.next = null; this.runUp = null; this.go = null; this.owner = p.id; this.gotAt = this.tick; p.hold = 0; p.act = 0; this.poss = p.side; this.lastTouch = p.id; this.lastKick = -1; this.koTarget = -1; this.ev('go', p.side, p.id); }
  /** Laws 14: a mark is a clean catch of a kick that has gone fifteen metres and that nobody has touched. */
  markCheck(p: Pl, from: { x: number; z: number }) {
    const k = this.lastKick >= 0 ? this.pl[this.lastKick] : null; if (!k || k === p || Math.hypot(p.x - from.x, p.z - from.z) < 14.5) return; const s = p.side, hard = this.pl.some(q => q.side !== s && q.off <= 0 && this.dist(p, q) < 1.5);
    this.stats[s].marks++; this.sheet(p).marks++; if (hard) this.stats[s].cm++; this.ev('mark', s, p.id, hard ? 1 : 2); if (this.drill && !this.drill.full) return; if (!this.mine(p.id) && !stops(this, p)) { this.immune = p.id; this.immuneT = .7; return; }
    const [x, z] = this.within(p.x, p.z, .6); this.award({ type: 'free', side: s, x, z }, 'Mark', .55); const S = this.next as SetPiece; if (!S || typeof S !== 'object' || S.side !== s) return; S.taker = p.id; this.go = { p: p.id, side: s, t: 0, x, z, mark: true }; this.owner = p.id;
  }
  kickOut(side: Side, wait: number) { this.award({ type: 'kickout', side, x: -this.dir[side] * (this.pitch.hl - AFL.square), z: 0 }, 'Kick-in', wait); this.ev('kickout', side); }
  foul(d: Pl, c: Pl, how: 'tackle' | 'pull' | 'push' | 'charge' | 'steps' | 'high' | 'trip' | 'arms', hard = false) {
    this.ev('foul', d.side, d.id, 0, how, c.id); this.stats[d.side].frees++; this.sheet(d).fouls++; this.knock(c, hard ? .05 : .012); if (this.r.chance(hard ? .6 : .25)) this.start(c, ACT.fall); let x = c.x, z = c.z;
    if (hard && this.r.chance(.16)) { const u = Math.min(this.u(c.side, x) + 50, this.pitch.hl - 9); z *= u > this.pitch.hl - 40 ? .4 : 1; x = u * this.dir[c.side]; this.ev('fifty', c.side, d.id); }
    this.awardFree(c.side, x, z, 'Free kick', c.id);
  }

  // ---------- on the run and in the tackle
  /** The ball has to touch the grass every fifteen metres. `hold` counts the metres since it last did. */
  protected steps(p: Pl, v: number, dt: number) {
    if (p.carry) { p.ct += dt; if (p.ct >= .5) { p.carry = 0; p.hold = 0; } } else if (this.phase === 'play') p.hold += v * dt; if (this.phase !== 'play' || p.carry || this.busy(p)) return true;
    if (!(this.o.manualSolo && this.isHuman(p.id)) && p.hold > 12) this.solo(p); if (p.hold <= 15.5) return true; const s = (1 - p.side) as Side; this.ev('foul', p.side, p.id, 0, 'steps'); this.stats[p.side].frees++; this.awardFree(s, p.x, p.z, 'Running too far'); return false;
  }
  solo(p: Pl) { if (this.owner !== p.id || p.carry || this.busy(p)) return false; p.carry = 2; p.ct = 0; p.hops++; this.stats[p.side].runs++; this.ev('hop', p.side, p.id); return true; }
  protected grab(d: Pl) {
    const was = this.held, n = this.stats[d.side].tackles; super.grab(d); this.stats[d.side].tackles = (this.held || this.owner < 0) && !was ? n + 1 : n; const H = this.held as Hold | null; if (!H || was) return; const c = this.pl[H.c], hum = this.isHuman(c.id); H.prior = (this.tick - this.gotAt) / 60 > (hum ? 1.7 : PRIOR); H.left = (H.prior ? .95 : 1.35) + (hum ? { easy: .6, medium: .3, hard: 0, advanced: 0 }[this.o.level] : 0);
    H.pin = this.r.chance(clamp((hum ? .22 : .85) + (d.at.str + d.at.tac - c.at.str - c.at.hands) * .5, .08, .92)); if (this.drill) H.pin = false;
  }
  /** How near the boundary this is: 0 in the middle, 1 on the line. */
  private edge(x: number, z: number) { return Math.hypot(x / this.pitch.hl, z / this.pitch.hw); }
  protected holdStep(dt: number) {
    const H = this.held!, c = this.pl[H.c], d = this.pl[H.d]; if (H.t + dt < H.left || this.busy(c)) return super.holdStep(dt); this.held = null; this.start(c, ACT.fall);
    const out = this.edge(c.x, c.z); if (out > .84 && !this.drill && this.r.chance(.75)) { this.lastTouch = -1; return this.restart('boundary', c.x / out, c.z / out, 1.1); } // ridden over the line
    if (!H.prior) return this.restart('ballup', c.x, c.z, 1); // he never had a chance to get rid of it, so nobody is to blame
    this.stats[c.side].turnovers++; this.stats[c.side].frees++; this.ev('foul', c.side, c.id, 0, 'holding', d.id); this.awardFree(d.side, c.x, c.z, 'Holding the ball', d.id);
  }

  // ---------- the ball in the air and over the line
  touches(): boolean { if (this.contest) { this.tap(); return false; } return super.touches(); }
  protected cleanly(p: Pl, clean: number, high: boolean, contested: boolean) {
    if (!high || this.drill) return clean; let D = 9; for (const q of this.pl) if (q.side !== p.side && q.off <= 0) D = Math.min(D, this.dist(p, q)); if (D > 1.7) return this.flightKick ? Math.min(.97, clean + .03) : clean;
    return clean * (p.id === this.intended ? lerp(.1, .8, clamp(D - .7, 0, 1)) : .08) * (this.gd(p.side, p.x, p.z) < 50 ? .6 /* a crowd in front of goal is hard to mark in */ : 1) * (.5 + .6 * p.at.hands) * (contested ? .9 : 1); // the man it was kicked to has the front position; anybody else has to climb over him
  }
  /** In a pack somebody gets a fist to it. */
  protected spilled(p: Pl, sp: number, high: boolean, contested: boolean) {
    if (!high || !this.pl.some(q => q.side !== p.side && q.off <= 0 && this.dist(p, q) < 1.6)) return super.spilled(p, sp, high, contested); const b = this.ball, q = this.pl.filter(o => o.side !== p.side && o.off <= 0).sort((x, y) => this.dist(x, p) - this.dist(y, p))[0];
    // going for a mark, most free kicks are for a chopped arm or a push from behind. Whoever plays the man himself is let off more often, because he can't choose how he spoils
    if (this.r.chance((this.isHuman(q.id) ? .035 : .075) * (1.5 - q.at.tac * .6))) return this.foul(q, p, this.r.chance(.45) ? 'arms' : this.r.chance(.7) ? 'push' : 'pull'); const L = this.pitch, edge = this.edge(b.x, b.z) > EDGE, a = Math.atan2(b.z || 1, b.x + this.dir[q.side] * 12) + this.r.normal(edge ? .35 : .7), v = edge ? this.r.range(11, 18) : this.r.range(2.5, 7); /* towards the boundary, and away from his own goal. Close to the line he punches it over on purpose; anywhere else it drops a few metres from the pack, for whoever is waiting for it */ b.vx = Math.cos(a) * v; b.vz = Math.sin(a) * v; b.vy = this.r.range(0, 3); this.lastTouch = q.id; this.lastKick = -1; this.ev('spoil', q.side, q.id, 0, '', p.id);
  }
  freeBall(dt: number) {
    const w = this.woodwork; super.freeBall(dt); if (this.phase !== 'play' || this.woodwork === w || this.owner >= 0) return; const b = this.ball, s = Math.sign(b.x); // it is dead the moment it hits a post
    if (this.woodwork < 5) this.end(s, this.woodwork * Math.sign(b.z)); else this.boundary(s * this.pitch.hl, b.z);
  }
  protected crossed(ox: number, _oy: number, oz: number) {
    const b = this.ball, L = this.pitch, r = this.kind.r; if (!this.outside(b.x, b.z, r)) return; const k = clamp((L.hl + r - Math.abs(ox)) / (Math.abs(b.x) - Math.abs(ox) || 1), 0, 1), z = lerp(oz, b.z, k); if (Math.abs(b.x) > L.hl + r && Math.abs(z) < AFL.behind) return this.end(Math.sign(b.x), z); this.boundary(b.x, b.z);
  }
  protected ranOut(p: Pl) { if (!this.outside(p.x, p.z, .15)) return; this.lastTouch = p.id; this.lastKick = -1; this.owner = -1; this.held = null; if (Math.abs(p.x) > this.pitch.hl && Math.abs(p.z) < AFL.behind) return this.end(Math.sign(p.x), p.z, p); this.boundary(p.x, p.z); }
  /** Over the line between the behind posts. A goal has to come off an attacker's boot and touch nothing on the way; anything else is a behind. */
  private end(s: number, z: number, carrier: Pl | null = null) {
    const att = (this.dir[0] === s ? 0 : 1) as Side, lt = this.lastTouch >= 0 ? this.pl[this.lastTouch] : null, sh = this.shot, boot = !!lt && lt.side === att && this.lastKick === lt.id && this.hands === 0 && !this.woodwork && !carrier, by = lt?.side === att ? lt.id : sh?.side === att ? sh.by : -1;
    if (carrier && carrier.side !== att && this.pressure(carrier) < .12 && !this.drill) { this.ev('foul', carrier.side, carrier.id, 0, 'rushed'); this.stats[carrier.side].frees++; return this.awardFree(att, s * (this.pitch.hl - 9), 0, 'Deliberate rushed behind'); }
    if (boot && Math.abs(z) < AFL.goal) this.scoreIt(att, by, false, true); else this.behindIt(att, by);
  }
  scoreIt(side: Side, by: number, _two = false, _goal = true) {
    const p = by >= 0 ? this.pl[by] : null; this.score[side].g++; this.stats[side].scores++; if (p) { this.sheet(p).goals++; p.goals++; } if (this.shot) this.ended(side, 'goal'); this.scorers.push({ side, p: p ? p.who.name : 'Own score', kind: 'goal', min: this.min, half: this.half }); this.ev('goal', side, by, this.shot?.dist ?? 0, this.shot?.set ?? ''); this.momentum = clamp(this.momentum + (side ? -.4 : .4), -1, 1); if (p) this.start(p, ACT.joy);
    if (this.drill) return this.kickOut((1 - side) as Side, 3); this.centre(6.2); this.due = null; this.stop = CENTRE;
  }
  /** Over the boundary line. */
  private boundary(x: number, z: number) {
    const lt = this.lastTouch >= 0 ? this.pl[this.lastTouch] : null, sh = this.shot, off = !!lt && this.lastKick === lt.id; if (sh) { this.stats[sh.side].wides++; this.ended(sh.side, 'wide'); this.sheet(this.pl[sh.by]).wides++; } this.shot = null;
    if (lt && off && this.flightKick && !this.contest) { this.ev('wide', lt.side, lt.id, 0, sh ? 'shot' : 'full', this.missOf(sh)); return this.awardFree((1 - lt.side) as Side, x, z, 'Out on the full'); }
    // since 2026, a kick or handball that goes out untouched between the arcs is a free to the other side
    if (lt && off && Math.min(goalDist(this.pitch, x, z, 1), goalDist(this.pitch, x, z, -1)) > AFL.arc) return this.awardFree((1 - lt.side) as Side, x, z, 'Last disposal out of bounds'); this.restart('boundary', x, z, 1.1);
  }

  // ---------- interchange
  /** A career man on the bench comes on for the second quarter, for whoever is doing least in his job. */
  protected heroOn() {
    const H = this.o.hero; if (!H || this.half !== 2) return; const on = this.bench[H.side].find(i => this.panels[H.side][i].name === H.name); if (on === undefined) return; const kin = KIN[this.panels[H.side][on].role ?? 'M'], off = (p: Pl) => kin.indexOf(p.who.role ?? 'M') * 20 + (kin.includes(p.who.role ?? 'M') ? 0 : 200) + p.who.ovr + p.stam * 10;
    const at = this.pl.filter(p => p.side === H.side && p.off <= 0).sort((a, b) => off(a) - off(b))[0]; if (at) this.sub(H.side, at.slot, on);
  }
  maybeSub() { this.makeAsked(); this.helpOff(); if (!this.drill) this.autoSubs(); }
  protected centre(wait: number) { super.centre(wait); if (this.stats) this.maybeSub(); }
  helpOff() { for (const p of this.pl) if (p.hurt && p.off <= 0) this.sub(p.side, p.slot); }
  autoSubs() {
    const T = this.half - 1 + this.clock / this.halfSecs, per = lerp(5, 18, clamp((this.halfSecs - 140) / 1000, 0, 1)); // about 70 changes in a match of full length, and fewer in a short one
    for (const s of [0, 1] as Side[]) { if (this.subsUsed[s] >= Math.floor(T * per)) continue; const p = this.pl.filter(q => q.side === s && q.off <= 0 && q.id !== this.hero(s) && q.id !== this.set?.taker && q.id !== this.owner && q.id !== (this.next as SetPiece | null)?.taker && this.fit(s, q.slot) >= 0).sort((a, b) => a.legs - b.legs)[0]; if (p && p.legs < .93) this.sub(s, p.slot); }
  }
  /** The man on the bench who suits this place best and has rested longest. */
  private fit(s: Side, slot: number) {
    const B = this.bench[s], out = this.pl[s * 18 + slot].who, want = KIN[out.role ?? 'M'], T = this.half + this.clock / this.halfSecs; let b = -1, v = -1e9; for (const i of B) { const q = this.panels[s][i], k = want.indexOf(q.role ?? 'M'); if (k < 0) continue; const x = q.ovr * .2 - k * 8 + Math.min(1, T - (this.rested.get(q.name) ?? 0)) * 12; if (x > v) { v = x; b = i; } } return b;
  }
  sub(s: Side, slot: number, with_?: number) { const i = with_ ?? this.fit(s, slot), p = this.pl[s * 18 + slot], off = p.who as Person; const ok = super.sub(s, slot, i >= 0 ? i : undefined); if (ok) this.rested.set(off.name, this.half + this.clock / this.halfSecs); return ok; }
  /** Who the marker points at when a person has a free and no direction is held. */
  suggest(S: SetPiece, t: Pl) { return bestTarget(this, S, t); }
}
export type { Ev };
/** The right engine for the game. */
export const startMatch = (o: MatchOpts): Match => { const m = o.code === 'afl' ? new AflMatch(o) : new Match(o); if (o.from) m.takeUp(o.from); return m; };
