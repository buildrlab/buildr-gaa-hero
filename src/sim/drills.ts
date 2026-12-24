// The training ground: short drills with a pass mark, each one opening the next. A drill sets up one small situation at a time on the real match engine,
// so a ball kicked here flies, drops and is caught exactly as it will be in a match.
import { solveKick } from './ball';
import { chase, keepers } from './brain';
import type { Code } from '../data/teams';
import type { Match } from './match';
import { LINES } from './pitch';
import { angDiff, clamp } from './rng';
import type { Ev, Pl, SetType, Side } from './types';

export type Button = 'move' | 'sprint' | 'hand' | 'kick' | 'shoot' | 'low' | 'act';
export interface Mark { x: number; z: number; r: number; hot: boolean }
export interface Spec {
  id: string; name: string; /** Only in this code. */ only?: Code; need: number; of: number; /** Seconds allowed for each try. */ secs: number;
  /** What to do, in a sentence or two, then the buttons for it. */ goal(h: boolean): string; how(h: boolean): [Button, string][]; tip?(h: boolean): string;
  setup(d: Drill, i: number): void; tick?(d: Drill, dt: number): void; on?(d: Drill, e: Ev): void;
  /** The whistle went: return the coach's words if that ends the try badly. */ whistle?(d: Drill, type: SetType, note: string): void;
}

const LINE = (d: number, z: number, m: Match): [number, number] => [m.dir[0] * (m.pitch.hl - Math.sqrt(Math.max(1, d * d - z * z))), z];

/** Runs one drill on a match: setting up each try, keeping count, and saying what went right or wrong. */
export class Drill {
  i = -1; hits = 0; log: boolean[] = []; state: 'wait' | 'live' | 'after' | 'done' = 'wait'; t = 0; left = 0; msg = ''; ok = false; /** The last try did not count either way. */ void = false; marks: Mark[] = []; meter = ''; want = -1; me: Pl; foe = -1; n = 0; full = false; /** This time the learner gets no help from the computer. */ alone = false; seen = 0; shotGone = false; passed = false; v: number[] = [];
  constructor(public m: Match, public s: Spec) {
    m.drill = this; m.o.practice = true; m.o.hawkeye = false; m.dir = [1, -1]; this.me = m.pl.slice(m.afl ? 0 : 1, m.n).reduce((a, b) => (b.at.sho + b.at.kick > a.at.sho + a.at.kick ? b : a)); this.next();
  }
  get h() { return this.m.hurl; }
  // ---------- laying out a try
  next() {
    const m = this.m; this.i++; this.state = 'live'; this.t = 0; this.left = this.s.secs; this.void = false; this.marks = []; this.meter = ''; this.want = -1; this.foe = -1; this.full = this.alone = false; this.shotGone = false; this.seen = m.evN; m.o.manualSolo = false;
    m.set = null; m.next = null; m.go = null; m.shot = null; m.adv = null; m.owner = -1; m.intended = -1; m.lastTouch = -1; m.lastKick = -1; m.koTarget = -1; m.immune = -1; m.immuneT = 0; m.phase = 'play'; m.pt = 0; m.flightKick = false; m.breach = [0, 0]; const h = m.hs[0]; h.kind = ''; h.charge = 0; h.target = -1; h.picked = false; h.judged = 0; h.held = null;
    for (const p of m.pl) { p.off = Infinity; p.x = 0; p.z = -120; p.vx = p.vz = p.y = 0; p.act = 0; p.arg = null; p.run = null; p.look = null; p.mx = p.mz = p.spd = 0; p.carry = 0; p.hold = 0; p.idle = 0; p.stun = 0; p.cool = 0; p.noTouch = 0; p.stam = 1; p.yellow = 0; p.black = false; p.lastHop = false; }
    Object.assign(m.ball, { x: 0, y: m.kind.r, z: 0, vx: 0, vy: 0, vz: 0, rest: false, curl: 0 }); this.s.setup(this, this.i);
  }
  put(p: Pl | number, x: number, z: number, face = 0) { const q = typeof p === 'number' ? this.m.pl[p] : p; q.off = 0; q.x = x; q.z = z; q.face = face; return q; }
  give(p: Pl) { const m = this.m; m.owner = p.id; m.poss = p.side; m.gotAt = m.tick; if (p.side === 0) m.hs[0].active = p.id; Object.assign(m.ball, { x: p.x, z: p.z, y: 1.1 }); }
  /** Team mates other than the one being trained, then opponents. */
  mates(n: number) { return this.m.pl.filter(p => p.side === 0 && !this.m.gk(p) && p !== this.me).slice(0, n); }
  keeper(s: Side) { return this.put(s * this.m.n, -this.m.dir[s] * (this.m.pitch.hl - .8), 0, this.m.dir[s] > 0 ? 0 : Math.PI); }
  placed(type: SetType, side: Side, x: number, z: number, taker: Pl, shot: boolean) { const m = this.m; m.next = { type, side, x, z, taker: taker.id, t: 0, ready: false, hands: false, think: 0, aim: 0, note: '', shot }; const a = Math.atan2(-z, m.dir[side] * m.pitch.hl - x); this.put(taker, x - Math.cos(a) * 3.4, z - Math.sin(a) * 3.4, a); m.beginSet(); }
  /** All thirty players, in their usual places for a ball at this spot. */
  everyone(x: number, z: number) { const m = this.m; this.full = true; for (const p of m.pl) { const s = m.dir[p.side], [u, w] = m.spot(p.slot, x * s, z * s); this.put(p, u * s, w * s, s > 0 ? 0 : Math.PI); } }

  // ---------- the end of a try
  end(ok: boolean, msg: string) {
    if (this.state !== 'live') return; this.state = 'after'; this.t = 0; this.ok = ok; this.msg = msg; this.log.push(ok); if (ok) this.hits++; this.meter = '';
  }
  hit(msg = 'Good') { this.end(true, msg); }
  miss(msg: string) { this.end(false, msg); }
  /** Nobody's fault: set it up again without counting it. */
  again(msg: string) { if (this.state === 'live') { this.state = 'after'; this.t = 0; this.ok = this.void = true; this.msg = msg; this.meter = ''; } }
  /** Why a shot went astray, from how the button was held. */
  shotNote() { const j = this.m.hs[0].judged; return j === -1 ? 'Not enough power. Hold it until the bar reaches the marked band.' : j === -2 ? 'Too much power. Let go when the bar reaches the marked band.' : 'The power was right, but the line was off. Aim for the middle of the posts.'; }
  step(dt: number) {
    const m = this.m; if (this.state === 'done') return; this.t += dt;
    if (this.state === 'after') { if (this.t > (this.ok && !this.void ? 1.5 : 2.4)) { const missed = this.log.length - this.hits; if (this.hits >= this.s.need || missed > this.s.of - this.s.need) { this.passed = this.hits >= this.s.need; this.state = 'done'; } else this.next(); } return; }
    const evs = m.evs.filter(e => e.n > this.seen); this.seen = m.evN; for (const e of evs) { if (e.type === 'shot' && e.side === 0) this.shotGone = true; this.s.on?.(this, e); if (this.state !== 'live') return; }
    this.s.tick?.(this, dt); if (this.state !== 'live') return; if (!(m.phase === 'set' && !m.set!.ready)) this.left -= dt; if (this.left <= 0) this.miss('Out of time.');
  }
  /** The referee has stopped play. True when the match should carry on with the next free as usual. */
  award(type: SetType, side: Side, note: string): boolean {
    if (this.state === 'live') { const evs = this.m.evs.filter(e => e.n > this.seen); this.seen = this.m.evN; for (const e of evs) this.s.on?.(this, e); if (this.state === 'live') this.s.whistle?.(this, type, note); if (this.state === 'live') { if (this.full && side === 0 && type !== 'kickout') return true; this.miss(type === 'sideline' ? 'Over the sideline.' : note === 'Too many steps' ? 'Too many steps without a solo.' : 'The whistle went against you.'); } }
    return false;
  }
  /** Everybody a person is not controlling. */
  think(dt: number) {
    const m = this.m; void dt; for (const p of m.pl) { if (p.off > 0) continue; p.mx = p.mz = p.spd = 0; if (p.id !== m.owner) p.look = Math.atan2(m.ball.z - p.z, m.ball.x - p.x); }
    if (this.state !== 'live') return; if (m.owner < 0 && m.phase === 'play' && !m.shot) chase(m); if (!m.afl) keepers(m);
  }
}

const scoreOn = (d: Drill, e: Ev, want: 'any' | 'goal' | 'two' = 'any') => {
  if (e.side !== 0) return; if (want === 'goal') { if (e.type === 'goal') d.hit('Goal!'); else if (e.type === 'point' || e.type === 'two') d.miss('Over the bar. This drill is for goals, so use the button for a low shot.'); return; }
  if (e.type === 'two') d.hit('Two points!'); else if (e.type === 'goal') { if (want === 'any') d.hit('A goal. Better still!'); } else if (e.type === 'point') { if (want === 'two') d.miss('One point only. Kick it from outside the arc.'); else d.hit('Over the bar!'); }
};
const shotEnd = (d: Drill, type: SetType) => { if (type === 'kickout' || type === '45') d.miss(d.shotGone ? d.shotNote() : 'Out over the end line.'); };
/** A shot that never got there: held by somebody, or rolling about. */
const shotDead = (d: Drill) => { const m = d.m; if (d.shotGone && !m.shot && m.phase === 'play' && (m.owner >= 0 || m.ball.y < .3)) d.miss(d.shotNote()); };

export const DRILLS: Spec[] = [
  { id: 'run', name: 'Run and sprint', need: 2, of: 3, secs: 17, goal: () => 'Run through all five rings before the time runs out. You will need to sprint on the straights.', how: () => [['move', 'Run'], ['sprint', 'Hold to sprint']], tip: () => 'Sprinting tires a player. In a match, save it for when it counts.',
    setup(d, i) { const s = i % 2 ? -1 : 1; d.put(d.me, -34, 0); d.give(d.me); d.marks = [0, 1, 2, 3, 4].map(k => ({ x: -21 + k * 12, z: (k % 2 ? -6 : 6) * s, r: 2, hot: !k })); d.n = 0; },
    tick(d) { const M = d.marks[d.n]; d.meter = `Ring ${d.n + 1} of 5`; if (M && Math.hypot(d.me.x - M.x, d.me.z - M.z) < M.r + .3) { M.hot = false; M.r = 0; if (++d.n === 5) d.hit('All five. Well run.'); else d.marks[d.n].hot = true; } if (d.m.owner !== d.me.id) d.miss('You lost the ball.'); } },
  { id: 'solo', name: 'Solo and hop', need: 2, of: 3, secs: 14, goal: h => h ? 'Run the ball up the field to the far ring. You may take four steps with it in the hand, then balance it on the hurley.' : 'Carry the ball to the far ring. You may take four steps, then you must solo it off your foot or hop it.', how: h => [['move', 'Run'], ['act', h ? 'Put it on the hurley before the fourth step' : 'Solo or hop before the fourth step']], tip: () => 'In a match this is done for you, unless you change it in Settings.',
    setup(d, i) { d.m.o.manualSolo = true; const z = [0, 9, -9][i % 3]; d.put(d.me, -20, z); d.give(d.me); d.marks = [{ x: 18, z, r: 2.6, hot: true }]; },
    tick(d) { const p = d.me; d.meter = p.carry ? (d.h ? 'On the hurley' : p.carry === 2 ? 'Hop' : 'Solo') : `Steps: ${Math.min(4, 1 + Math.floor(p.hold / 2.1 * 4))} of 4`; if (Math.hypot(p.x - 18, p.z - d.marks[0].z) < 2.8) d.hit('No whistle. Good control.'); else if (d.m.owner !== p.id && d.m.phase === 'play') d.miss('You lost the ball.'); } },
  { id: 'hand', name: 'Hand passing', need: 4, of: 6, secs: 7, goal: () => 'Hand pass to the team mate in the bright ring. Hold the direction he is in, then press the button.', how: () => [['move', 'Point at the player you want'], ['hand', 'Hand pass']],
    setup(d, i) { d.put(d.me, 0, 0, i * 1.3); d.give(d.me); const M = d.mates(5); M.forEach((p, k) => { const a = k * 1.2566 + .3, r = 9 + (k % 2) * 2.5; d.put(p, Math.cos(a) * r, Math.sin(a) * r, a + Math.PI); }); const k = (i * 2 + 1) % 5; d.want = M[k].id; d.marks = M.map(p => ({ x: p.x, z: p.z, r: 1.3, hot: p.id === d.want })); }, tick: passTick, on: passOn },
  { id: 'quick', name: 'First-time passes', need: 3, of: 6, secs: 6, goal: () => 'The ball is on its way to you and there is no time to settle. Hold the direction of the bright ring and press the button before the ball arrives.', how: () => [['move', 'Point at the bright ring'], ['hand', 'Press just before you catch it']], tip: () => 'The game remembers the button for about half a second, and he will go to meet the ball himself.',
    setup(d, i) {
      const m = d.m, M = d.mates(3), a = [1.4, -1.4, .7, -.7, 2, -2][i % 6]; d.put(d.me, 0, 0, Math.PI); d.put(M[0], -13, 0); d.put(M[1], Math.cos(a) * 9, Math.sin(a) * 9, a + Math.PI); d.put(M[2], Math.cos(-a) * 9, Math.sin(-a) * 9, Math.PI - a); d.want = M[1].id; d.marks = [M[1], M[2]].map(p => ({ x: p.x, z: p.z, r: 1.4, hot: p.id === d.want })); d.n = 0;
      const b = m.ball; Object.assign(b, { x: -12.4, y: 1.2, z: 0 }); Object.assign(b, solveKick(b.x, b.y, b.z, -.3, 1.25, 0, .5, m.kind, { x: 0, z: 0 })); m.flight = 0; m.flightKick = false; m.lastTouch = m.prevOwner = M[0].id; m.intended = d.me.id; m.pathAge = 99; m.hs[0].active = d.me.id;
    },
    tick(d) { const m = d.m; if (m.owner === d.me.id) { d.n ||= m.tick; if (m.tick - d.n > 54) d.miss('Too slow. Press the button before the ball reaches you.'); } passTick(d); }, on(d, e) { if (e.type === 'catch' || e.type === 'pickup') { if (e.p === d.want) d.hit('First time. The defence never saw it.'); else if (e.p !== d.me.id) d.miss('That went to the wrong man. Hold the direction of the bright ring as you press.'); } } },
  { id: 'kick', name: 'Kick passing', need: 3, of: 5, secs: 9, goal: h => h ? 'Strike a long pass to the player in the bright ring. The longer you hold the button, the further it goes.' : 'Kick a long pass to the player in the bright ring. The longer you hold the button, the further it goes.', how: h => [['move', 'Point at the player you want'], ['kick', h ? 'Hold for distance, let go to strike' : 'Hold for distance, let go to kick']], tip: () => 'While you hold the button, a ring shows who the ball will go to.',
    setup(d, i) { const k = d.h ? 1.25 : 1; d.put(d.me, -30, 0); d.give(d.me); const M = d.mates(4), S = [[24, -16], [30, 14], [38, -3], [22, 3]]; M.forEach((p, q) => d.put(p, -30 + S[q][0] * k, S[q][1] * k, Math.PI)); d.want = M[[1, 0, 2, 3, 1, 2][i % 6]].id; d.marks = M.map(p => ({ x: p.x, z: p.z, r: 1.6, hot: p.id === d.want })); }, tick: passTick, on: passOn },
  { id: 'point', name: 'Points from the hand', need: 3, of: 5, secs: 7, goal: h => h ? 'Strike the ball over the bar from the hand. Hold the button and let go when the bar reaches the marked band.' : 'Kick the ball over the bar from your hands. Hold the button and let go when the bar reaches the marked band.', how: () => [['shoot', 'Hold, then let go at the mark'], ['move', 'Steer towards a post to aim']], tip: () => 'The further out you are, the longer you need to hold it.',
    setup(d, i) { const S = d.h ? [[30, 0], [36, 14], [42, -12], [46, 6], [40, -20]] : [[20, 0], [24, 11], [27, -9], [31, 5], [29, -15]], [r, z] = S[i % 5], [x] = LINE(r, z, d.m); d.put(d.me, x - 3, z, Math.atan2(-z, d.m.pitch.hl - x)); d.give(d.me); },
    tick(d) { shotDead(d); }, on(d, e) { scoreOn(d, e); }, whistle: shotEnd },
  { id: 'free', name: 'Points off the ground', need: 3, of: 5, secs: 16, goal: h => h ? 'Take a free. The player lifts and strikes the sliotar off the ground, so hold the button and let go at the marked band.' : 'Kick frees off the ground. Hold the button and let go when the bar reaches the marked band.', how: () => [['move', 'Left or right to aim'], ['shoot', 'Hold, then let go at the mark']], tip: () => 'Look at the wind arrow. Aim a little into the wind on a long one.',
    setup(d, i) { const S = d.h ? [[34, 0], [42, 14], [50, -10], [56, 6], [48, -22]] : [[22, 0], [26, 11], [30, -9], [35, 5], [32, -17]], [r, z] = S[i % 5], [x] = LINE(r, z, d.m); d.placed('free', 0, x, z, d.me, true); d.m.set!.hands = false; },
    tick(d) { shotDead(d); }, on(d, e) { scoreOn(d, e); }, whistle: shotEnd },
  { id: 'two', name: 'Two-pointers', only: 'football', need: 2, of: 5, secs: 16, goal: () => 'Kick it over the bar from outside the 40 metre arc and it counts for two. The first three are from the hands, then two off the ground.', how: () => [['shoot', 'Hold, then let go at the mark'], ['move', 'Aim']], tip: () => 'The arc lights up on the grass when you are near it.',
    setup(d, i) { const [r, z] = [[42, 0], [43, 12], [42.5, -10], [42.5, 4], [43, -14]][i % 5], [x] = LINE(r, z, d.m); if (i < 3) { d.put(d.me, x - 3, z, Math.atan2(-z, d.m.pitch.hl - x)); d.give(d.me); } else { d.placed('free', 0, x, z, d.me, true); d.m.set!.hands = false; } },
    tick(d) { shotDead(d); }, on(d, e) { scoreOn(d, e, 'two'); }, whistle: shotEnd },
  { id: 'goal', name: 'Shots for goal', need: 2, of: 5, secs: 10, goal: () => 'You are through with only the goalkeeper to beat. Get in close and shoot low into a corner.', how: () => [['low', 'Shot for goal. Hold for more power'], ['move', 'Steer towards the corner you want']], tip: () => 'Pick the side the goalkeeper has left open.',
    setup(d, i) { const z = [0, 9, -9, 5, -5][i % 5]; d.put(d.me, d.m.pitch.hl - (d.h ? 32 : 27), z); d.give(d.me); d.keeper(1); },
    tick(d) { const m = d.m; if (m.owner >= 15) d.miss('The goalkeeper has it. Shoot earlier, and into a corner.'); else if (d.shotGone && m.phase === 'play' && m.owner < 0 && (d.v[0] = (d.v[0] ?? 0) + 1) > 170) { d.miss('Saved.'); } else if (!d.shotGone) d.v[0] = 0; }, on(d, e) { scoreOn(d, e, 'goal'); if (e.type === 'save') d.miss('Saved! Go for the corner, away from the goalkeeper.'); }, whistle(d, t) { if (t === 'kickout' || t === '45') d.miss('Wide. Hold the direction a little less.'); } },
  { id: 'pull', name: 'Ground strokes', only: 'hurling', need: 3, of: 6, secs: 8, goal: () => 'The sliotar is loose in front of goal and there is no time to lift it. Run onto it with the button held, and pull on it first time.', how: () => [['move', 'Run to the ball, then steer for a corner'], ['low', 'Hold before you reach it to pull for goal']], tip: () => 'In a match, hold the strike button instead to pull the ball up the field.',
    setup(d, i) { const m = d.m, x = m.pitch.hl - [13, 15, 12, 17, 14, 16][i % 6], z = [0, 6, -6, 3, -4, 5][i % 6]; d.put(d.me, x - 9, z * .5); Object.assign(m.ball, { x, z, y: m.kind.r, vx: -1.2, vz: i % 2 ? -1.2 : 1.2, vy: 0 }); m.lastTouch = m.lastKick = m.prevOwner = -1; m.intended = -1; m.flight = 9; m.pathAge = 99; m.hs[0].active = d.me.id; },
    tick(d) { const m = d.m; if (m.owner === d.me.id) d.miss('You lifted it. Hold the goal button before you reach the ball.'); else if (d.shotGone && !m.shot && m.ball.y < .3) d.miss('Not on target. Steer for the goal as you strike.'); }, on(d, e) { scoreOn(d, e, 'goal'); }, whistle(d) { d.miss('Wide. Steer for the goal as you strike.'); } },
  { id: 'pen', name: 'Take a penalty', need: 2, of: 5, secs: 20, goal: () => 'Beat the goalkeeper from the spot. Choose a side, hold the button and let go at the marked band.', how: () => [['move', 'Left or right picks the corner'], ['shoot', 'Hold, then let go at the mark']], tip: () => 'Keep holding the direction as you let go of the button.',
    setup(d) { const m = d.m; d.keeper(1); d.placed('penalty', 0, m.pitch.hl - (d.h ? LINES.penHurl : LINES.pen), 0, d.me, true); },
    tick(d) { if (d.shotGone && (d.m.owner >= 0 || d.m.pt > 2)) d.miss('No goal. Go nearer the corner.'); }, on(d, e) { scoreOn(d, e, 'goal'); if (e.type === 'save') d.miss('Saved. Go nearer the corner.'); }, whistle(d) { d.miss('Off target. Let go at the marked band.'); } },
  { id: 'save', name: 'Save a penalty', need: 1, of: 5, secs: 20, goal: () => 'Now you are the goalkeeper. Hold a side as the ball is struck and you will dive that way.', how: () => [['move', 'Hold left or right to dive']], tip: () => 'Watch his shoulders as he runs up. They turn towards the side he has picked.',
    setup(d) { const m = d.m; d.keeper(0); const t = m.pl.slice(16).reduce((a, b) => (b.at.sho > a.at.sho ? b : a)); d.foe = t.id; d.placed('penalty', 1, -(m.pitch.hl - (d.h ? LINES.penHurl : LINES.pen)), 0, t, true); m.set!.think = 1.6; },
    tick(d) { if (d.m.phase === 'play' && (d.m.owner >= 0 || d.m.pt > 2.2)) d.again('He missed the target. That one does not count.'); }, on(d, e) { if (e.type === 'goal') { const g = d.m.pl[0]; d.miss(g.arg?.dir ? Math.sign(d.m.ball.z) === g.arg.dir ? 'The right way, but it beat you. Keep going.' : 'He sent you the wrong way.' : 'You have to pick a side before he strikes it.'); } else if (e.type === 'save' && e.side === 0) d.hit('What a save!'); }, whistle(d) { d.again('He missed the target. That one does not count.'); } },
  { id: 'catch', name: 'High catches', need: 3, of: 5, secs: 8, goal: () => 'A long ball is dropping out of the sky. Get under it, jump, and take it over your head.', how: () => [['move', 'Get to where it will land'], ['act', 'Jump just before it reaches you']], tip: () => 'The ring on the grass shows where the ball will come down.',
    setup(d, i) { const m = d.m, tx = [4, -3, 6, 0, -5][i % 5], tz = [5, -6, -3, 8, 2][i % 5]; d.put(d.me, 0, 0); d.alone = true; if (i > 1) d.put(16 + i, 5, tz * .5, Math.PI); const b = m.ball; Object.assign(b, { x: 46, y: .5, z: tz * -2 }); const v = solveKick(b.x, b.y, b.z, tx, 2.4, tz, d.h ? .7 : .8, m.kind, m.o.wind); Object.assign(b, v); m.flight = .2; m.flightKick = true; m.lastTouch = m.lastKick = -1; m.intended = d.me.id; m.pathAge = 99; m.hs[0].active = d.me.id; },
    tick(d) { const b = d.m.ball; if (d.m.owner < 0 && b.y < .4 && d.t > 1) d.miss('It hit the ground. Get to the ring, then jump as it comes down.'); }, on(d, e) { if (e.type === 'catch' || e.type === 'pickup') { if (e.p !== d.me.id) d.miss('The other man got to it first.'); else if (e.type === 'catch' && e.v) d.hit('Clean over your head. Lovely catch.'); else d.miss('You waited for it to drop. In a match someone would take it over you, so jump.'); } } },
  { id: 'tackle', name: 'Tackling', need: 3, of: 6, secs: 15, goal: h => h ? 'Win the ball back before he reaches the line. Get beside him and flick at the sliotar when it is out on the hurley.' : 'Win the ball back before he reaches the line. Get close and tackle just as the ball leaves his hands for a solo or a hop.', how: () => [['move', 'Stay in front of him, or beside him'], ['shoot', 'Tackle the ball']], tip: () => 'Tackling from behind usually gives away a free. So does pressing the button over and over.',
    setup(d, i) { const c = d.put(16 + (i % 6), 17, [0, 8, -8, 4, -4, 0][i % 6], Math.PI); d.foe = c.id; d.give(c); d.put(d.me, 4, 0); d.m.hs[0].active = d.me.id; d.marks = [{ x: -22, z: 0, r: 2.5, hot: true }]; },
    tick(d) { runAt(d, .6); const c = d.m.pl[d.foe]; d.meter = c.carry ? 'Now!' : ''; if (c.x < -22) d.miss('He got to the line. Stay between him and the ring.'); }, on: wonBack, whistle(d, _t, note) { if (note === 'Too many steps') d.hit('He took too many steps. Your ball!'); else d.miss('Free against you. Tackle from the front or the side, when the ball is away from his hands.'); } },
  { id: 'step', name: 'The sidestep', need: 2, of: 5, secs: 9, goal: () => 'He is coming to meet you. Run straight at him, turn sharply when he is a stride or two away, and get to the ring with the ball.', how: () => [['move', 'Run at him, then turn hard to one side'], ['sprint', 'Sprint clear']], tip: () => 'Turn too early and he reads it. There is no button to press: the sharp turn does it.',
    setup(d, i) { const z = [0, 8, -8, 4, -4][i % 5], c = d.put(18 + (i % 4), 9, z, Math.PI); d.foe = c.id; d.put(d.me, -8, z); d.give(d.me); d.marks = [{ x: 20, z, r: 4, hot: true }]; d.n = 0; },
    tick(d) {
      const m = d.m, p = d.me, c = m.pl[d.foe]; if (m.owner !== p.id) { if (m.phase === 'play') d.miss('He took it off you. Turn when he is a stride or two away.'); return; } const D = m.dist(c, p); if (p.step > .4) d.n = 1; d.meter = d.n ? 'Now go!' : D < 5 ? 'Turn!' : 'At him';
      if (!c.act && c.stun <= 0) { c.mx = (p.x + p.vx * .25 - c.x) / D; c.mz = (p.z + p.vz * .25 - c.z) / D; c.spd = m.top(c) * (D < 6 ? .6 : .4); c.look = null; if (D < 1.4 && !p.step) m.tackle(c); }
      if (Math.hypot(p.x - 20, p.z - d.marks[0].z) < 4.2) { if (d.n) d.hit('Left him standing.'); else d.miss('You went around him. Run straight at him first, then turn hard.'); }
    }, whistle(d) { d.again('He fouled you. Go again.'); } },
  { id: 'shoulder', name: 'The shoulder', need: 2, of: 5, secs: 12, goal: () => 'Run level with him and meet him shoulder to shoulder. It must be side on, never from the front or from behind.', how: () => [['move', 'Run alongside'], ['sprint', 'Catch up'], ['low', 'Shoulder']],
    setup(d, i) { const s = i % 2 ? -1 : 1, c = d.put(17 + (i % 5), 20, 0, Math.PI); d.foe = c.id; d.give(c); d.put(d.me, 20, 5 * s, Math.PI); d.m.hs[0].active = d.me.id; },
    tick(d) { runAt(d, .62, true); if (d.m.pl[d.foe].x < -32) d.miss('He got away. Sprint to stay level with him.'); }, on(d, e) { if (e.type === 'hit' && e.side === 0) d.hit('A fair shoulder, and he felt it.'); }, whistle(d) { d.miss('Free against you. Get level with him first, then hit him side on.'); } },
  { id: 'block', name: 'Block him down', need: 2, of: 5, secs: 9, tip: h => h ? 'If he gets past you, press the same button from behind to hook his hurley.' : 'Stay on your feet. Falling into him gives away a free.', goal: h => h ? 'He is about to strike for a point. Get in front of him and block it as he swings.' : 'He is about to kick for a point. Get in front of his foot and block it as he swings.', how: () => [['move', 'Get within a step of him, in front'], ['act', 'Block as he swings']],
    setup(d, i) { const c = d.put(23 + (i % 4), -(d.m.pitch.hl - 26), [0, 6, -6, 3, -3][i % 5], Math.PI); d.foe = c.id; d.give(c); d.put(d.me, c.x - 6, c.z * .6); d.m.hs[0].active = d.me.id; d.n = 0; d.v = [2 + (i * 7 % 5) * .28]; },
    tick(d, dt) { const c = d.m.pl[d.foe]; if (d.m.owner === c.id && !c.act) { c.mx = -1; c.spd = 2.4; if (d.t > d.v[0]) d.m.shoot(c); } if (c.act && !c.hit) { c.t -= dt * .5; d.meter = 'He is swinging!'; } else d.meter = ''; if (d.m.shot && d.m.shot.t > .15) d.miss(d.m.dist(c, d.me) > 3.2 ? 'Too far away. Get right up to him.' : 'He got it away. Press as his leg starts to swing.'); }, on(d, e) { if (e.type === 'block' && e.side === 0) d.hit('Blocked!'); else if (['tackle', 'steal', 'hit'].includes(e.type) && e.side === 0) d.hit('You took it off him before he could shoot.'); }, whistle(d) { d.miss('Free against you.'); } },
  { id: 'go', name: 'Solo and go', only: 'football', need: 2, of: 3, secs: 9, goal: () => 'You have been fouled. You do not have to stop: sprint away at once and the free is taken. Get to the ring.', how: () => [['move', 'Pick your direction'], ['sprint', 'Press and hold straight after the whistle']], tip: () => 'Nobody may touch you for the first four metres. You have about a second to go.',
    setup(d, i) { const m = d.m, z = [0, 6, -6][i % 3]; d.put(d.me, 0, z); d.put(18, 1.6, z + .8, Math.PI); d.give(d.me); d.marks = [{ x: 18, z, r: 2.6, hot: true }]; d.n = 0; m.ev('whistle', 0); m.phase = 'dead'; m.pt = -1.4; m.next = { type: 'free', side: 0, x: 0, z, taker: d.me.id, t: 0, ready: false, hands: false, think: 0, aim: 0, note: 'Foul', shot: false }; m.go = { p: d.me.id, side: 0, t: 0, x: 0, z, mark: false }; m.hs[0].active = d.me.id; },
    tick(d) { if (d.m.phase === 'set' || (d.m.phase === 'dead' && !d.m.go)) return d.miss('Too slow. Hold a direction and press sprint as soon as you hear the whistle.'); if (d.n && Math.hypot(d.me.x - d.marks[0].x, d.me.z - d.marks[0].z) < 2.8) d.hit('Gone before they could turn.'); }, on(d, e) { if (e.type === 'go') d.n = 1; } },
  { id: 'out', name: 'Kick-outs', need: 3, of: 6, secs: 24, goal: h => h ? 'You are the goalkeeper. Pick out a team mate with the puck-out and make sure your side wins it.' : 'You are the goalkeeper. Pick out a team mate with the kick-out and make sure your side wins it.', how: h => [['move', 'Point at the player you want'], ['kick', h ? 'Puck it to him' : 'Kick it to him']], tip: h => h ? 'Look for the man with grass around him.' : 'It has to go past the arc. Look for the man with grass around him.',
    setup(d) { const m = d.m, x = -(m.pitch.hl - (d.h ? 4.2 : LINES.l20)); d.everyone(-20, 0); d.placed('kickout', 0, x, 0, m.pl[0], false); m.lastKickout = 0; },
    tick(d) { const m = d.m; if (m.phase === 'play' && m.owner >= 0 && m.owner !== 0) { if (m.pl[m.owner].side === 0) d.hit(`Your ball. Good ${d.h ? 'puck' : 'kick'}-out.`); else d.miss('They won it. Look for a man on his own.'); } }, on(d, e) { if (e.side === 0 && (e.type === 'catch' || e.type === 'mark') && e.p > 0) d.hit(e.type === 'mark' ? 'A mark! You cannot ask for more than that.' : `Your ball. Good ${d.h ? 'puck' : 'kick'}-out.`); }, whistle(d, t) { d.miss(t === 'sideline' ? 'Over the sideline.' : 'The whistle went. Try again.'); } },
  { id: 'attack', name: 'Put it all together', need: 2, of: 5, secs: 40, goal: () => 'Fifteen against fifteen. Start from your own half and get a score. Lose the ball and the attack is over.', how: h => [['hand', 'Hand pass'], ['kick', h ? 'Strike pass' : 'Kick pass'], ['shoot', 'Point'], ['low', 'Goal'], ['sprint', 'Sprint']], tip: () => 'Pass before you are tackled, and shoot when the way is clear.',
    setup(d, i) { const m = d.m, z = [0, 14, -14, 6, -6][i % 5]; d.everyone(-14, z); const p = m.pl[6]; d.put(p, -14, z); d.give(p); m.lastTouch = p.id; d.v = [0]; },
    tick(d, dt) { const m = d.m; d.v[0] = m.owner >= 15 ? d.v[0] + dt : 0; if (d.v[0] > .5) d.miss('They have it back. Pass a little earlier.'); }, on(d, e) { scoreOn(d, e); }, whistle(d, t, note) { if (t === 'kickout') d.miss(d.shotGone ? d.shotNote() : 'Out over the end line.'); void note; } },
];
export const drillsFor = (c: Code) => DRILLS.filter(s => !s.only || s.only === c);
/** The name a drill goes by in this code. */
export const drillName = (s: Spec, c: Code) => c === 'hurling' ? ({ solo: 'Solo on the hurley', kick: 'Strike passing', point: 'Points from play', free: 'Frees', out: 'Puck-outs', block: 'Block him down' } as Record<string, string>)[s.id] ?? s.name : s.name;

/** What the round button on a phone says during this drill. */
export const padName = (id: string, b: Button) => (({ tackle: { shoot: 'Tackle' }, shoulder: { low: 'Should.' }, solo: { act: 'Solo' }, catch: { act: 'Jump' }, block: { act: 'Block' }, pen: { shoot: 'Shoot' }, pull: { low: 'Pull' } }) as Record<string, Partial<Record<Button, string>>>)[id]?.[b] ?? { move: 'The stick', sprint: 'Stick pushed all the way', hand: 'Hand', kick: 'Kick', shoot: 'Shoot', low: 'Goal', act: 'Jump' }[b];

function passTick(d: Drill) { const m = d.m; if (m.phase === 'play' && m.owner < 0 && m.ball.y < .5 && m.flight > 4) d.miss('That one got away from everybody.'); }
function passOn(d: Drill, e: Ev) { if ((e.type === 'catch' || e.type === 'pickup') && e.p !== d.me.id) { if (e.p === d.want) d.hit(e.type === 'catch' ? 'Straight to him.' : 'He gathered it.'); else d.miss('That went to the wrong man. Hold the direction of the bright ring as you press.'); } }
function wonBack(d: Drill, e: Ev) { if (e.side === 0 && (e.type === 'steal' || e.type === 'tackle')) d.hit(e.type === 'steal' ? 'Cleaned out. Your ball!' : 'Knocked loose. Good tackle.'); else if (e.side === 0 && e.type === 'hit' && d.m.owner !== d.foe) d.hit('You put him off the ball.'); }
/** The other man runs for the line, drifting away from whoever is in front of him. */
function runAt(d: Drill, pace: number, straight = false) {
  const m = d.m, c = m.pl[d.foe]; if (m.owner !== c.id) return; const D = m.dist(c, d.me), ahead = d.me.x < c.x; let a = Math.PI + (straight ? 0 : clamp(angDiff(Math.atan2(-c.z, -24 - c.x), Math.PI), -.5, .5)); if (!straight && ahead && D < 6) a += Math.sign(d.me.z - c.z || 1) * (1 - D / 6) * .8; // round him
  c.mx = Math.cos(a); c.mz = Math.sin(a); c.spd = m.top(c) * pace; c.look = null;
}
