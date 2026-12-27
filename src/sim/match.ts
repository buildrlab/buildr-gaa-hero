// The match itself: thirty players, one ball, a referee and the rule book. No drawing here, so it can run by itself in tests.
import { rating, team, type Code } from '../data/teams';
import { FOOTBALL, SLIOTAR, newBall, predict, solveKick, stepBall, type Ball, type BallKind } from './ball';
import * as brain from './brain';
import type { Drill } from './drills';
import { humanControl, type HumanState, newHuman } from './human';
import { lineOf, makePanel, strengthOf } from './people';
import { isClub } from '../data/clubs';
import { BEHIND, GOAL, LINES, PITCH, RULES_PITCH, TRIAL_PITCH, goalDist, inLarge, inSmall, outsideArc, type Pitch } from './pitch';
import { LAWS, type Laws } from './laws';
import { Rng, angDiff, clamp, hash, lerp } from './rng';
import { type Attr, ACT, COUNTY, HAND, leaned, levelSkill, matesSkill, TIMING, newSheet, newStats, noInput, total, leadOf, penGoals, type Pens, type Ev, type EvType, type Input, type Level, type MatchOpts, type Person, type Phase, type Pl, type Score, type SetPiece, type SetType, type Side, type CardMark, type Sheet, type Scorer, type ShotMark, type Skill, type Standing, type Stats } from './types';

export const DT = 1 / 60;
/** From this many metres out, distance is what makes a shot from play hard. */
const FAR = { football: 40, hurling: 36, rules: 36, afl: 38 };
export interface Shot { by: number; side: Side; two: boolean; low: boolean; x: number; z: number; set: SetType | null; fist?: boolean; t: number; dist: number; /** How closely he was marked as he struck it, from 0 to 1. */ press?: number }
export interface HawkCase { side: Side; by: number; two: boolean; y: number; z: number; end: number; truth: boolean; call: boolean; t: number }
/** Compromise rules: wrapped up in a tackle. He has until `left` runs out to get rid of the ball. */
export interface Hold { c: number; d: number; t: number; left: number; /** His arms are caught, so he cannot get rid of it. */ pin?: boolean; /** He had his chance before he was caught. */ prior?: boolean }
export interface GoChance { p: number; side: Side; t: number; x: number; z: number; mark: boolean }

/** Actions that send the ball somewhere, and how far off square the body may be, in radians, when it goes. */
/** How often he holds a ball that drops short in front of goal, with nobody near him, by level. */
const DROPS: Record<string, number> = { easy: .93, medium: .95, hard: .96, advanced: .97 };
/** How often a goalkeeper stops a shot struck straight at him, by level. */
const SQUARE: Record<string, number> = { easy: .88, medium: .93, hard: .95, advanced: .96 };
const AIMED: Record<number, number> = { [ACT.hand]: .75, [ACT.fist]: .4, [ACT.kick]: .13, [ACT.shoot]: .13, [ACT.low]: .13, [ACT.place]: .13, [ACT.strike]: .13, [ACT.punt]: .13, [ACT.lift]: .13 };
/** How hard a ball broken near the sideline is knocked towards it, in football and hurling. The GAA's 2026 figures give a sideline ball for about every ten kick-outs. */
const SP = 1.5;

/** How much of the gap between two sides is closed on the field: 0 for none of it, 1 for all. */
const CLOSER = .65;
/** How many minutes of added time each stoppage is worth, where the referee keeps the time. */
const STOPS: Partial<Record<EvType, number>> = { injury: .9, card: .5, penalty: .6, hawk: .5, goal: .3, sub: .25 };
/** How fast a goalkeeper goes sideways in a dive, in metres a second. */
const DIVE = 5.8;
/** How much quicker than the rest the man under your control gets going, and stops or turns. */
/** How often a person's man blocks a kick that he throws his hands across in time. The better the other side, the better they shield the ball. */
const SMOTHER: Record<Level, number> = { easy: .6, medium: .5, hard: .36, advanced: .2 };
/** He went up because a person pressed Jump. The higher he is off the ground as the ball arrives, the surer he is of it, so the moment matters. */
const leapt = (p: Pl) => p.act === ACT.jump && p.arg?.kind === 'own';
/** What a metre off the ground is worth to him then, in winning the ball and in holding it. Better sides contest it better. */
const LEAP: Record<Level, [number, number]> = { easy: [1.3, .5], medium: [1.15, .4], hard: [.95, .22], advanced: [.8, .1] };
/** How often a defender reads a person's sidestep made too soon, three metres from him. Close in, just before he is reached, it is an eighth of that. */
const READS: Record<Level, number> = { easy: .2, medium: .7, hard: .85, advanced: 1 };
/** A person's man who misses a tackle stays on the other man's shoulder, as a real one does, and can go again: how much of his speed he keeps as he reaches, and for how long he is off balance. */
const KEEPS = 1, ROOTED = .05;
/** How long a man's chest stays on a hand pass after it has gone, in seconds. */ const THRU = .17;
/** How long before a pass reaches a man on the run he opens his chest to it, in seconds, and how far round he can turn it. */ const OPENS = .4, TWIST = .95;
/** How long a man's foot is planted in a sidestep, in seconds. */ const PLANT = .12;
/** How hard a goalkeeper pushes off into a dive: up to full speed in about a tenth of a second. */ const SPRING = 62;
const QUICK = [1.2, 1.4];
/** How much of that the computer's men have too, against a person: on the top levels they turn with him. */
const KEEN: Record<Level, number> = { easy: 0, medium: 0, hard: 1, advanced: 1 };
/** A goalkeeper who guessed right before the ball was struck is this far into his save already, in seconds, in football and in hurling, where the ball is on him sooner. */
const EARLY = [.12, .2];
/** How fast he goes across on his feet, still facing the ball. */
const SHUFFLE = 3.6;
/** A shot this close to him, in metres, he stops on his feet. */
const NEAR = .7;
/** How far beyond his hips his hands are, so long after he has pushed off. */
const stretch = (t: number) => .4 + .95 * clamp(t / .3, 0, 1);
/** A man on the run has his head and shoulders out in front of his feet, so nobody can be as close to him there. */
const lean = (p: Pl, x: number, z: number) => .2 * clamp((Math.cos(p.face) * x + Math.sin(p.face) * z) * 1.6 - .4, 0, 1) * (p.act === ACT.fall ? 0 : clamp(Math.hypot(p.vx, p.vz) / 4, .35, 1));
/** How far down a match takes the legs. With this an ordinary man who plays it all has about six tenths left. */
const WEAR = .17, EDGE = .25;
/** How often men of both sides arriving together on a ball on the ground turns into a ruck. Real hurling has about 12 a match (GAA, 2026). */
const RUCK = .6;
/** In the games where a man can be wrapped up, how keenly the computer tackles its own kind on every level. It is only gentle with the person playing. */
const WRAP = 1.6;
export class Match {
  o: MatchOpts; code: Code; /** What this game's rule book says. */ law: Laws; r: Rng; pitch: Pitch = PITCH; kind: BallKind; hurl: boolean; /** Men on each side: fifteen, or eighteen in Aussie rules. */ n: number; /** Aussie rules, which is played by AflMatch. */ afl: boolean; /** Gaelic football, with the rules that only it has. */ foot: boolean; /** Compromise rules. */ ir: boolean;
  tick = 0; phase: Phase = 'throwin'; pt = 0; half = 1; clock = 0; /** Time is up, and the referee ends it at the next chance. */ hooter = false; /** Minutes added for stoppages, once the referee has shown them, where he keeps the time himself. */ added = 0; private stops = 0; live = false;
  dir: [number, number] = [1, -1];
  /** Added to every skill of each side, to keep a match alive. */ private even: [number, number] = [0, 0];
  panels: [Person[], Person[]]; line: [number[], number[]]; bench: [number[], number[]]; subsUsed = [0, 0];
  pl: Pl[] = []; ball: Ball = newBall(); owner = -1; prevOwner = -1; lastTouch = -1; lastKick = -1; flight = 0; flightKick = false; flightFrom = { x: 0, z: 0 }; intended = -1;
  score: [Score, Score] = [{ g: 0, two: 0, p: 0 }, { g: 0, two: 0, p: 0 }]; stats: [Stats, Stats] = [newStats(), newStats()];
  /** What each man on each panel did today, by his place on the panel. */ sheets: [Sheet[], Sheet[]];
  shots: ShotMark[] = []; cards: CardMark[] = [];
  /** Hurling: men of both sides fighting over a ball on the ground that nobody can lift. `taps` counts what each person adds. */ ruck: { t: number; d: number; x: number; z: number; taps: [number, number]; dig: number } | null = null;
  shot: Shot | null = null; set: SetPiece | null = null; next: SetPiece | 'throwin' | null = null; hawk: HawkCase | null = null; go: GoChance | null = null;
  poss: Side = 0; possT = 0; lastKickout: Side = 0; evs: Ev[] = []; evN = 0; path: { x: number; z: number; t: number; y: number }[] = []; pathAge = 99;
  /** Who is minding the man that a career player left, on each side. */ covers = [-1, -1]; /** Who has gone to a career man left alone near the goal. */ minder = [-1, -1]; /** The ball in the air is a pass, not a shot or a ball knocked loose. */ private passing = false; /** Online, how many seconds late a friend sees the match and is heard from. The bar he let go of had not run as far on his screen. */ delay = [0, 0]; /** On the training ground. */ drill: Drill | null = null; /** Set once a match has gone to penalties. */ pens: Pens | null = null; immune = -1; immuneT = 0; skill: [Skill, Skill]; hs: [HumanState, HumanState] = [newHuman(), newHuman()]; inputs: [Input, Input] = [noInput(), noInput()]; breach = [0, 0]; momentum = 0; /** The referee's arm is out: play on, and the free is still there for five seconds if nothing comes of it. */ adv: null | { side: Side; x: number; z: number; t: number } = null; scorers: Scorer[] = []; netT = 0; extra = false; koTarget = -1; subT = 0; /** How much of the ball each man has had lately, so that it goes round the team. */ fed: Float32Array; gotAt = 0; /** Who is held in a tackle, and by whom. */ held: Hold | null = null; /** Hand passes in a row by the side on the ball. */ hands = 0; /** How far from the middle the ball was when it hit a post, if it has since it was last kicked. */ woodwork = 0;

  /** Aussie rules: where the umpire starts play again, and whether the ball is still up. AflMatch fills these in. */ stop?: { kind: 'centre' | 'ballup' | 'boundary'; x: number; z: number; cx: number; cz: number }; contest = false;

  /** How well each side plays: a person's team as itself, and the computer's by the level. */
  private skills(): [Skill, Skill] { const o = this.o;
    const ai = levelSkill(o.level, o.code, o.halfSecs), anyHuman = o.human[0] || o.human[1]; const two = o.human[0] && o.human[1] && o.hand !== undefined ? o.hand : -1; return [0, 1].map(s => (two >= 0 ? leaned(COUNTY, levelSkill(s === two ? 'hard' : 'easy', o.code, o.halfSecs), HAND[o.code]) : o.hero && o.human[s] ? matesSkill(o.level, o.code, o.halfSecs, o.hero.slot) : anyHuman && !o.human[s] ? ai : anyHuman || o.code !== 'football' ? COUNTY : { ...COUNTY, tackle: .8 /* two county teams turn each other over about as often as in the 2026 championship */ })) as [Skill, Skill]; }
  /** Until the ball is won, a person is pointed at one of the midfielders on their own side. */
  private newcomer(s: Side): HumanState { return { ...newHuman(), active: s * this.n + 7 }; }
  /** Another level, from this moment on. */
  relevel(l: Level) { if (l === this.o.level) return; this.o.level = l; this.skill = this.skills(); }
  /** The computer plays on for somebody who had to go. */
  takeOver(s: Side) { if (this.o.pair !== undefined) { this.o.pair = undefined; this.hs[s] = this.newcomer(s); this.inputs[s] = noInput(); return; } /* the one who is left has the team to himself */ this.o.human = [this.o.human[0] && s !== 0, this.o.human[1] && s !== 1]; this.skill = this.skills(); this.hs[s] = this.newcomer(s); this.inputs[s] = noInput(); }
  constructor(o: MatchOpts) {
    this.o = o; this.code = o.code; this.law = LAWS[o.code]; this.afl = o.code === 'afl'; this.n = this.law.men; this.fed = new Float32Array(this.n * 2); if (o.pitch) this.pitch = o.pitch; this.hurl = o.code === 'hurling'; this.foot = o.code === 'football'; if (this.foot && o.trial2027) this.pitch = TRIAL_PITCH; this.ir = o.code === 'rules'; if (this.afl) for (const s of this.score) s.six = true; if (this.ir) { this.pitch = RULES_PITCH; for (const s of this.score) s.o = 0; } this.kind = this.hurl ? SLIOTAR : FOOTBALL; this.r = new Rng(o.seed);
    this.panels = [o.squads?.[0] ?? makePanel(o.home, o.code), o.squads?.[1] ?? makePanel(o.away, o.code)]; this.sheets = this.panels.map(P => P.map(newSheet)) as [Sheet[], Sheet[]]; const xi = [...Array(this.n).keys()]; this.line = [xi.slice(), xi.slice()]; this.bench = [0, 1].map(s => this.panels[s].map((_, i) => i).slice(this.n)) as [number[], number[]];
    this.skill = this.skills(); this.hs = [this.newcomer(0), this.newcomer(1)]; if (this.o.pair !== undefined) this.hs[1 - this.o.pair].active = this.o.pair * this.n + 10;
    // a small edge in every skill at once adds up to a rout, so on the field the two sides meet part of the way. The better side is still the better side
    if ((this.foot || this.hurl)) { const [a, b] = this.panels.map(strengthOf), by = (a - b) / 200 * (this.o.skipped ? 1 - (1 - CLOSER) * Math.min(2.4, Math.sqrt(900 / this.o.halfSecs)) /* in a few minutes luck beats class far too often */ : CLOSER); this.even = [-by, by]; }
    else if (this.afl && this.o.skipped) { const [a, b] = this.panels.map(strengthOf), by = (a - b) / 200 * (Math.min(2.4, Math.sqrt(600 / this.o.halfSecs)) - 1); this.even = [by, -by]; }
    for (let i = 0; i < this.n * 2; i++) this.pl.push(this.fresh(i)); this.toThrowIn(); if (o.shootout) this.startPens(4.5);
  }
  fresh(i: number): Pl {
    const side = (i < this.n ? 0 : 1) as Side, slot = i % this.n, who = this.panels[side][this.line[side][slot]];
    const at = this.shaped(who, side); return { id: i, side, slot, who, at, base: at, x: 0, z: 0, vx: 0, vz: 0, face: 0, y: 0, stam: 1 - (who.tired ?? 0) * .3, legs: 1 - (who.tired ?? 0) * .3, act: 0, t: 0, hit: false, arg: null, mx: 0, mz: 0, spd: 0, look: null, steps: 0, carry: 0, ct: 0, lastHop: false, hold: 0, idle: 0, cool: 0, timed: 0, step: 0, stepT: 0, noTouch: 0, stun: 0, think: this.r.next() * .4, off: 0, yellow: 0, black: false, run: null, lagX: 0, lagZ: 0, gain: 0, tx: 0, tz: 0, goals: 0, twos: 0, points: 0, tackles: 0, wonKick: 0, hops: 0, ran: 0, cx: 0, cz: 0, subOn: false, hurt: false };
  }
  /** A man in form plays a little above himself, and one out of form a little below. */
  shaped(who: Person, side: Side) {
    const f = (who.form ?? 0) * .035, by = this.even[side]; if (!f && !by) return who.at; const at = { ...who.at };
    if (by) for (const k in at) if (k !== 'gk' || at.gk > .3) at[k as keyof Attr] = clamp(at[k as keyof Attr] + by, .3, .99);
    if (f) for (const k of ['hands', 'kick', 'sho', 'free', 'tac', 'awr'] as const) at[k] = clamp(at[k] + f, .3, .99); return at;
  }
  sheet(p: Pl) { return this.sheets[p.side][this.line[p.side][p.slot]]; }
  get maxSubs(): number { return this.law.rolling ? this.law.subs : this.extra ? 8 : this.o.trial2027 && !this.hurl ? 6 : this.law.subs; }
  ev(type: EvType, side: Side, p = -1, v?: number, s?: string, q?: number) { this.evs.push({ n: ++this.evN, type, side, p, v, s, q }); this.stops += STOPS[type] ?? 0; if (this.evs.length > 400) this.evs.splice(0, 200); }
  u(side: Side, x: number) { return x * this.dir[side]; }
  gd(side: Side, x: number, z: number) { return goalDist(this.pitch, x, z, this.dir[side]); }
  /** What counts as a good chance for this side, against the best: a junior team takes on shots that a top county would work on. */
  bar(side: Side) { let sum = 0, n = 0; for (const p of this.pl) if (p.side === side && p.off <= 0 && p.slot >= 10) { sum += p.at.sho; n++; } return n ? clamp(.72 + .28 * (sum / n - .5) / .36, .68, 1) : 1; }
  /** The hardest he can kick or strike, in metres a second. With a round ball, a placed kick gets a proper run-up. */
  private topPace(p: Pl, set: boolean) { return this.hurl ? 24 + 25 * p.at.kick : (this.foot ? 22 + 6.6 * p.at.kick : 19.5 + 9.5 * p.at.kick) + (!this.afl && set ? 2.6 : 0); }
  /** From how far out he can score. With a round ball this is worked out from his pace, so that nobody takes on a kick that can't reach: 22.9 m/s just clears the bar from 35 metres, and each .42 more adds a metre. */
  range(p: Pl, set = false) { return !this.hurl && !this.afl ? 35 + (this.topPace(p, set) - 22.9) / .42 : this.reach(p); }
  /** How far he can send a pass or a kick-out, which only has to come down to a man. */
  reach(p: Pl) { return this.hurl ? 60 + 34 * p.at.kick : 37 + 21 * p.at.kick; }
  active(p: Pl) { return p.off <= 0; }
  dist(a: { x: number; z: number }, b: { x: number; z: number }) { return Math.hypot(a.x - b.x, a.z - b.z); }
  /** Minutes in each part of the match as they are played for real. */
  get mins() { return this.extra ? this.law.extra : this.law.mins; }
  /** The part that decides it: the second half, or the last quarter. */
  get last() { return this.law.parts === 4 ? this.half >= 4 && this.half % 2 === 0 : this.half % 2 === 0; }
  get min() { const L = this.mins; return Math.min(L + this.added, this.clock / this.halfSecs * L); }
  /** Seconds in each part. Extra time never gets so short that nobody could score in it. */ get halfSecs() { const t = this.o.halfSecs * this.mins / 35; return this.extra ? Math.max(40, t) : t; }
  /** The one man a person is playing as, while he is on the field; -1 when they run the whole team. */
  /** The career man on the field, and how long he has gone without the ball. His team-mates look for him more the longer it is. */
  private star = -1; private starT = 0; keen(id: number) { return id === this.star && !this.o.human.every(Boolean) ? clamp((this.starT - 5) * .05, 0, this.pl[id].slot > 6 ? 1 : .35) : 0; }
  hero(s: Side) { const H = this.o.hero; if (!H || H.side !== s || !this.o.human[s]) return -1; const p = this.pl.find(q => q.side === s && q.who.name === H.name); return p && p.off <= 0 ? p.id : -1; }
  /** Whether this man waits for a person's buttons. */
  mine(p: number) { const s = this.pl[p].side; if (!this.o.human[s] || this.minded(s)) return false; const h = this.hero(s); return h < 0 || h === p; }
  /** The man shouting for a pass. */ call: { p: number; t: number } | null = null;
  isHuman(p: number) { const s = this.pl[p].side; return this.o.human[s] && (this.hs[s].active === p || this.o.pair === s && this.hs[1 - s].active === p) && !this.minded(s); }
  /** Two people on one side against the computer. The computer's side has nobody at its controls, so the second person's buttons and state are kept in its place. `onBall` is the one whose man has the ball or is about to, and `seat` the one whose turn it is just now. */
  onBall: 0 | 1 = 0; seat: 0 | 1 = 0; private keyMan = -1;
  /** The state and the buttons of whoever is playing this man. */
  hand(p: Pl): HumanState { return this.hs[this.whose(p)]; }
  pressed(p: Pl): Input { return this.inputs[this.whose(p)]; }
  private whose(p: Pl): Side { return (this.o.pair === p.side && this.hs[1 - p.side].active === p.id ? 1 - p.side : p.side) as Side; }
  /** Whether he is played with the two simple buttons. */
  private easy(p: Pl) { return this.o.simple?.[this.whose(p)]; }
  /** The two change places for a moment, so that everything written for one person does for the second. */
  protected swap(s: Side) { const o = (1 - s) as Side; [this.hs[s], this.hs[o]] = [this.hs[o], this.hs[s]]; [this.inputs[s], this.inputs[o]] = [this.inputs[o], this.inputs[s]]; const L = this.o.simple; if (L) [L[s], L[o]] = [L[o], L[s]]; }
  /** Whose is the man on the ball? The one who is already playing him, or whoever passed to him, or the one who is nearer. */
  private pairUp(s: Side) {
    const a = this.hs[s], b = this.hs[1 - s], S = this.set, own = this.owner >= 0 && this.pl[this.owner].side === s, K = own ? this.owner : S?.side === s ? S.taker : this.owner < 0 && this.intended >= 0 && this.pl[this.intended].side === s ? this.intended : -1;
    if (K >= 0 && K !== this.keyMan) { const p = this.pl[K]; this.onBall = a.active === K ? 0 : b.active === K ? 1 : this.keyMan >= 0 ? this.onBall : this.dist(p, this.pl[a.active]) <= this.dist(p, this.pl[b.active]) ? 0 : 1; }
    if (this.pens && K >= 0) this.onBall = (this.pens.log[s].length % 2) as 0 | 1; /* kick about */ this.keyMan = K; if (a.active === b.active) { const h = K >= 0 && this.onBall ? a : b, p = this.pl[a.active]; let to = -1, v = 1e9; for (const q of this.pl) { if (q.side !== s || q === p || q.off > 0 || q.slot === 0) continue; const D = this.dist(p, q); if (D < v) { v = D; to = q.id; } } if (to >= 0) h.active = to; }
  }
  /** A career man whose place the computer is minding. */
  private minded(s: Side) { return !!this.o.minded && this.o.hero?.side === s; }
  top(p: Pl) { const s = (6.9 + 2.1 * p.at.spd) * (p.hurt ? .65 : 1); return s * this.skill[p.side].speed * (.84 + .16 * Math.min(1, p.stam * 1.7)) * (1 + .12 * this.fresher(p)); }

  /** How much is left in the legs of the men on the field, taken together. */
  private spent = 1;
  /** How much fresher he is than the others, or how much more tired. The man in goal is left out of it. */
  fresher(p: Pl) { return p.slot || this.afl ? p.legs - this.spent : 0; }
  /** Fresh legs win more ball and hold on to more of it. Only the difference counts, so a match with everybody tired is still a proper match. */
  protected tire() {
    let n = 0, t = 0; for (const p of this.pl) if (p.off <= 0 && (p.slot || this.afl)) { n++; t += p.legs; } this.spent = n ? t / n : 1;
    for (const p of this.pl) { const by = this.fresher(p) * EDGE, B = p.base; if (Math.abs(by) < .004) { p.at = B; continue; } const at = { ...B }; for (const k in at) if (k !== 'gk' && k !== 'sta') at[k as keyof Attr] = clamp(B[k as keyof Attr] + by, .05, 1.05); p.at = at; }
  }
  // ---------- getting set up
  /** When the ball was last thrown in. */ protected thrown = -999;
  toThrowIn() {
    this.phase = 'throwin'; this.pt = 0; this.owner = -1; this.set = null; this.next = null; this.shot = null; this.go = null; this.live = false; this.held = null; this.hands = 0; Object.assign(this.ball, newBall(), this.hurl ? { y: .7, z: 3.4 } : { y: 1.25, z: 1.7 });
    for (const p of this.pl) { const [u, z] = brain.throwInSpot(p.slot, this.hurl, this.ir); p.x = u * this.dir[p.side]; p.z = this.hurl && (p.slot === 7 || p.slot === 8) ? z : z * this.dir[p.side]; p.vx = p.vz = 0; p.face = this.dir[p.side] > 0 ? 0 : Math.PI; p.act = 0; p.arg = null; p.run = null; p.lagX = p.x; p.lagZ = p.z; p.y = 0; p.carry = 0; p.hold = 0; }
  }
  /** A career man on the bench gets his chance at half-time, for whoever is doing least in his line. */
  protected heroOn() { const H = this.o.hero; if (!H || this.half !== 2) return; const on = this.bench[H.side].find(i => this.panels[H.side][i].name === H.name); if (on === undefined) return; const slot = H.slot, at = this.pl.filter(p => p.side === H.side && p.off <= 0 && (slot === 0 ? p.slot === 0 : lineOf(p.slot) === lineOf(slot))).sort((a, b) => a.who.ovr + a.stam * 10 - b.who.ovr - b.stam * 10)[0]; if (at) this.sub(H.side, at.slot, on); }
  /** How things stand. Nothing during penalties or once it is over. */
  standing(): Standing | null {
    if (this.pens || this.phase === 'full' || this.o.practice || this.drill) return null; const { score, stats, sheets, shots, cards, scorers, line, bench, subsUsed } = this, over = this.phase === 'break';
    return structuredClone({ half: this.half + (over ? 1 : 0), clock: over ? 0 : this.clock, score, stats, sheets, shots, cards, scorers, line, bench, subsUsed, men: this.pl.map((p): Standing['men'][number] => [p.off === Infinity ? -1 : p.off, p.yellow, p.hurt ? 1 : 0, Math.round(p.stam * 100) / 100, Math.round(p.legs * 100) / 100]) });
  }
  /** Takes up a match where it stood, from a throw-in. */
  takeUp(at: Standing) {
    const S = structuredClone(at), turned = this.half % 2 !== S.half % 2; this.half = S.half; this.clock = S.clock; this.extra = S.half > this.law.parts; if (turned) this.dir = [-this.dir[0], -this.dir[1]];
    for (const s of [0, 1] as Side[]) { Object.assign(this.score[s], S.score[s]); Object.assign(this.stats[s], S.stats[s]); this.sheets[s].forEach((l, i) => Object.assign(l, S.sheets[s][i])); }
    this.shots = S.shots; this.cards = S.cards; this.scorers = S.scorers; this.line = S.line; this.bench = S.bench; this.subsUsed = S.subsUsed;
    this.pl.forEach((p, i) => { const [off, yellow, hurt, stam, legs = 1 - .35 * Math.min(1, (S.half - 1 + S.clock / this.halfSecs) / this.law.parts)] = S.men[i]; p.who = this.panels[p.side][this.line[p.side][p.slot]]; p.at = p.base = this.shaped(p.who, p.side); p.off = off < 0 ? Infinity : off; p.yellow = yellow; p.hurt = !!hurt; p.stam = stam; p.legs = legs; });
    if (!S.clock) this.heroOn(); this.toThrowIn();
  }
  /** Carry on after a break. */
  resume() {
    if (this.phase !== 'break') return; this.makeAsked(); this.half++; this.clock = 0; this.hooter = false; this.added = 0; this.stops = 0; if (this.half === (this.law.parts === 2 ? 3 : 5)) this.extra = true; this.dir = [-this.dir[0], -this.dir[1]]; for (const p of this.pl) p.stam = Math.min(.4 + .6 * p.legs, p.stam + (this.law.parts === 4 ? this.half === 3 ? .3 : .18 : this.half === 2 ? .35 : .2)); this.heroOn(); this.autoSubs(true); this.toThrowIn();
  }

  // ---------- one sixtieth of a second
  step(inputs?: [Input, Input]) {
    const dt = DT; this.tick++; this.pt += dt; if (inputs) this.inputs = inputs;
    if (this.phase === 'full' || this.phase === 'break') { this.idle(dt); return; }
    for (const p of this.pl) { p.cool -= dt; p.noTouch -= dt; p.stun -= dt; if (p.off > 0 && p.off < 1e6 && this.live) { p.off -= dt * this.mins * 60 / this.halfSecs; if (p.off <= 0) { p.off = 0; p.x = 0; p.z = -this.pitch.hw + .5; } } }
    if (this.immuneT > 0 && (this.immuneT -= dt) <= 0) this.immune = -1; if (this.call && (this.call.t -= dt) <= 0) this.call = null; if (this.o.hero && this.phase === 'play') { this.star = this.hero(this.o.hero.side); this.starT = this.star >= 0 && this.owner === this.star ? 0 : this.starT + dt; }
    this.live = this.phase === 'play' || (this.phase === 'throwin' && this.pt > 1.6);
    if (this.live || ((this.phase === 'dead' || this.phase === 'set') && this.pt < 4 && !this.hooter)) this.clock += this.o.practice ? 0 : dt; if (this.o.practice) this.practise(); if (this.pens) this.pensStep();
    let horn: Ev | null = null; if (this.clock >= this.halfSecs && !this.hooter && !this.pens) {
      if (this.law.hooter) { this.hooter = true; this.ev('hooter', 0); horn = this.evs[this.evs.length - 1]; const S = this.set; if (S && S.type !== 'kickout' && S.type !== 'sideline' && !this.o.human[S.side]) S.shot = true; }
      else if (!this.added) { const late = this.last; this.stops *= Math.min(1, 270 / this.o.halfSecs); /* longer halves have more of everything */ this.added = this.extra ? clamp(Math.round(.6 + this.stops), 1, 2) : clamp(Math.round((late ? 1.8 : .9) + this.stops), late ? 2 : 1, late ? 7 : 4); this.ev('added', 0, -1, this.added); }
      else if (this.clock >= this.halfSecs * (1 + this.added / this.mins)) this.hooter = true;
    }
    if (!this.ir && !this.afl) this.squares(); if (this.owner >= 0) { const s = this.pl[this.owner].side; if (s !== this.poss) { this.poss = s; this.possT = 0; } }
    if (this.live && this.tick % 30 === 0) for (const p of this.pl) if (p.off <= 0) { const l = this.sheet(p), d = .5 * this.mins / this.halfSecs; l.min += d; if (this.n === 15 && p.slot > 0 && p.slot < 7) l.back += d; }
    if (!this.drill && !this.o.practice && this.tick % 60 === 0) this.tire();
    if (this.phase === 'play') { this.possT += dt; if (this.owner >= 0) this.stats[this.poss].poss += dt; } else if (this.set?.note === 'Mark' && this.set.t < 8) this.stats[this.set.side].poss += dt; /* a man who has marked it has the ball too */
    if (this.phase === 'throwin') { if (this.pt > 1.6 && this.ball.vy === 0) { this.throwUp(); this.ball.rest = false; this.thrown = this.tick; this.ev('throwin', 0); } if (this.pt > 1.7) { this.phase = 'play'; this.flight = 0; this.flightKick = false; this.intended = -1; this.lastTouch = -1; this.lastKick = -1; } }
    if (this.adv && this.phase === 'play') { const a = this.adv; a.t -= dt; if (this.owner >= 0 && this.pl[this.owner].side !== a.side) { this.adv = null; this.ev('advback', a.side); this.awardFree(a.side, a.x, a.z, 'Advantage'); } else if (a.t <= 0) this.adv = null; }
    if (this.phase === 'dead') this.deadStep();
    if (this.phase === 'hawk') { if (this.pt > 7.2) this.hawkResult(); }
    if (this.phase === 'set') this.setStep(dt);
    if (this.owner < 0 && ++this.pathAge > 5) { predict(this.ball, this.kind, this.o.wind, this.o.wet, this.path); this.pathAge = 0; }
    this.minds(dt);
    for (const s of [0, 1] as Side[]) if (this.o.human[s] && !this.minded(s)) { const two = this.o.pair === s; if (two) this.pairUp(s); this.person(s, this.inputs[s], dt); if (two) { this.swap(s); this.seat = 1; this.person(s, this.inputs[s], dt); this.seat = 0; this.swap(s); } }
    for (const p of this.pl) { this.action(p, dt); this.move(p, dt); }
    this.bump(dt); if (this.held) this.holdStep(dt); this.carryStep(dt);
    if (this.owner < 0) this.freeBall(dt);
    if (this.phase === 'play' && !this.pens) this.laws(dt);
    if (this.hooter && this.phase !== 'hawk' && !this.pens) { this.maybeEnd(); if (horn) horn.v = +!['break', 'full'].includes(this.phase); /* 1 when a kick is still to come */ }
    if (!Number.isFinite(this.ball.x + this.ball.y + this.ball.z)) { Object.assign(this.ball, newBall()); }
  }
  /** The ball leaves the referee's hands. */
  protected throwUp() { if (this.hurl) { this.ball.vy = -1; this.ball.vz = -7; } else { this.ball.vy = 7.2; this.ball.vz = -1.4; } }
  /** What a person's buttons do. */
  protected person(s: Side, i: Input, dt: number) { humanControl(this, s, i, dt); }
  /** The nearest place to this one that is on the field, this far in from its edge. */
  within(x: number, z: number, mx: number, mz = mx): [number, number] { const L = this.pitch; return [clamp(x, -L.hl + mx, L.hl - mx), clamp(z, -L.hw + mz, L.hw - mz)]; }
  /** What everybody not under a person's control does next. */
  protected minds(dt: number) { brain.think(this, dt); }
  /** Whether the person on this side is helped with the steering and the tackle: always with two buttons, and on easy with the full controls as well. Passing and shooting stay in his own hands. */
  aided(s: Side, p?: Pl) { return !!(p ? this.easy(p) : this.o.simple?.[s]) || (this.o.level === 'easy' || this.o.level === 'medium') && !this.drill; }
  /** Whether this man is his side's goalkeeper. Aussie rules has none. */
  gk(p: Pl) { return p.slot === 0 && this.law.keeper; }
  /** Where a man in this place belongs, for a ball this far up the pitch and this far across. */
  spot(slot: number, bu: number, bz: number): [number, number] { return brain.shape(this, slot, bu, bz); }
  idle(dt: number) {
    const lead = leadOf(this) + (this.o.ahead ?? 0), win = this.phase === 'full' && lead && this.pt > 1.4 ? (lead > 0 ? 0 : 1) : -1, cap = win < 0 ? null : this.pl.find(p => p.side === win && p.off <= 0 && p.who.cap) ?? this.pl[win * this.n + 8];
    for (const p of this.pl) { p.mx = p.mz = 0; p.spd = 0; if (this.greet(p, dt)) { /* a hand for his opponent first */ } else if (cap && p.side === win && p.off <= 0) this.gather(p, cap); else if (cap && p.side !== win && this.dist(p, cap) < 11) { const d = this.dist(p, cap) || 1, x = (p.x - cap.x) / d + Math.sign(p.x - cap.x || 1), z = (p.z - cap.z) / d, l = Math.hypot(x, z); p.act = 0; p.mx = x / l; p.mz = z / l; p.spd = 4; p.look = null; } if (p.spd > .5) this.round(p); this.action(p, dt); this.move(p, dt); }
    // nobody ends up standing where another man stands
    if (this.phase === 'full') for (const p of this.pl) for (const q of this.pl) { if (q.id <= p.id || p.off > 0 || q.off > 0) continue; const x = q.x - p.x, z = q.z - p.z, d = Math.hypot(x, z) || .01; if (d >= .62) continue; const k = Math.min(.62 - d, 5 * dt) / 2 / d; p.x -= x * k; p.z -= z * k; q.x += x * k; q.z += z * k; }
  }
  /** After the whistle: a man on his way somewhere goes round whoever is standing in front of him. */
  private round(p: Pl) {
    const mate = this.shakes?.who[p.id] ?? -1; let side = 0, near = 4; for (const q of this.pl) { if (q === p || q.id === mate || q.off > 0) continue; const x = q.x - p.x, z = q.z - p.z, on = x * p.mx + z * p.mz, off = x * p.mz - z * p.mx; if (on > 0 && on < near && Math.abs(off) < .95) { near = on; side = (off >= 0 ? -1 : 1) * (1.15 - Math.abs(off)) * (on < 1 ? 1.6 : 1); } }
    if (!side) return; const x = p.mx + p.mz * side, z = p.mz - p.mx * side, l = Math.hypot(x, z) || 1; p.mx = x / l; p.mz = z / l; if (near < 1.7) p.spd = Math.min(p.spd, 1.2 + near);
  }
  /** After the last whistle: the opponent each man goes to shake hands with, or -1, and for how long they have. */
  private shakes: { who: number[]; t: number[] } | null = null;
  private greet(p: Pl, dt: number): boolean {
    if (this.phase !== 'full' || this.drill || this.pt < .8) return false;
    if (!this.shakes) { // the nearest two first, then the next. The men beside the winning captain go straight to him, or there would be nobody round the cup
      const who = this.pl.map(() => -1), L: [number, number, number][] = [], to = leadOf(this) + (this.o.ahead ?? 0), w = to > 0 ? 0 : 1, C = to ? this.pl.find(q => q.side === w && q.off <= 0 && q.who.cap) ?? this.pl[w * this.n + 8] : null; for (const a of this.pl) for (const b of this.pl) if (!a.side && b.side && a.off <= 0 && b.off <= 0 && a !== C && b !== C) { const d = this.dist(a, b); if (d < 13 && !(C && this.dist(w ? b : a, C) < 26)) L.push([d, a.id, b.id]); }
      L.sort((x, y) => x[0] - y[0] || x[1] - y[1]); for (const [, a, b] of L) if (who[a] < 0 && who[b] < 0) { who[a] = b; who[b] = a; } this.shakes = { who, t: who.map(() => 0) };
    }
    const H = this.shakes, q = this.pl[H.who[p.id]]; if (!q || H.t[p.id] > 1.7) return false; const d = this.dist(p, q) || .01; if (p.act === ACT.joy || p.act === ACT.woe) { if (this.pt < 1.5 + p.slot % 4 * .25) return true; p.act = 0; }
    p.look = Math.atan2(q.z - p.z, q.x - p.x); if (d > 1.02) { const k = Math.min(1, d - .92); p.mx = (q.x - p.x) / d * k; p.mz = (q.z - p.z) / d * k; p.spd = Math.min(3.4, .25 + (d - .95) * 1.7); } if (d < 1.3) H.t[p.id] += dt; return true;
  }
  /** The winners run to their captain, then jump about around him. */
  gather(p: Pl, cap: Pl) {
    if (p === cap) { p.look = Math.PI / 2; if (!p.act && this.pt > 3) this.start(p, ACT.joy); return; } const k = p.slot > 8 ? p.slot - 1 : p.slot, back = k >= 7, a = -Math.PI * (back ? .08 + (k - 7) / 6 * .84 : .02 + k / 6 * .96), r = back ? 2.7 : 1.5, x = cap.x + Math.cos(a) * r, z = cap.z + Math.sin(a) * r, d = Math.hypot(x - p.x, z - p.z);
    if (d > .35) { if (p.act === ACT.joy && d > 2) p.act = 0; p.mx = (x - p.x) / d; p.mz = (z - p.z) / d; p.spd = Math.min(7.2, d * 2.2); p.look = null; } else { p.look = Math.PI / 2; if (!p.act && this.r.chance(.03)) this.start(p, ACT.joy); }
  }

  // ---------- movement
  move(p: Pl, dt: number) {
    if (p.off > 0 && this.drill) { p.vx = p.vz = 0; return; } if (p.off > 0) { p.x = lerp(p.x, 0 + (p.side ? 4 : -4) * 3, dt); p.z = lerp(p.z, -this.pitch.hw - 5, dt); p.vx = p.vz = 0; p.y = 0; return; }
    let sp = p.spd; const has = this.owner === p.id, a = p.act;
    if (has) sp *= this.hurl ? .95 : .93; if (p.carry) sp *= .96; if (p.stun > 0) sp *= .35; if (this.held && (this.held.c === p.id || this.held.d === p.id)) sp *= .16;
    if (a === ACT.fall) sp = 0; else if (a === ACT.kick || a === ACT.shoot || a === ACT.low || a === ACT.strike) sp *= p.t < TIMING[a].m ? .72 : .45; else if (a === ACT.punt) sp *= .55; else if (a === ACT.jump) sp *= p.t < .3 ? .6 : .3; else if (a === ACT.pickup) sp *= .55; else if (a === ACT.joy || a === ACT.woe) sp = Math.min(sp, a === ACT.joy ? 4 : 1.2); else if (a === ACT.tackle && p.t > TIMING[a].m) sp *= this.isHuman(p.id) ? KEEPS : .7; else if (a === ACT.block) sp *= .5;
    let dx = p.mx * sp, dz = p.mz * sp;
    // reaching in for a hook: go with the man, half a yard off his back
    if (a === ACT.tackle && p.arg?.kind === 'hook' && this.owner >= 0) { const c = this.pl[this.owner], ux = c.x - p.x, uz = c.z - p.z, D = Math.hypot(ux, uz) || 1, v = clamp((D - .95) * 5, 0, 3); dx = c.vx + ux / D * v; dz = c.vz + uz / D * v; const h = Math.hypot(dx, dz), t = this.top(p); if (h > t) { dx *= t / h; dz *= t / h; } }
    // stepping into the kick: the run bends towards the target rather than carrying on across it
    // going for two, he plants his foot before the arc and never steps over it: from .9 m out he is pulling up, and he stops a boot's length short
    const toArc = this.foot && a === ACT.shoot && !p.hit && !this.set && outsideArc(this.pitch, p.x, p.z, this.dir[p.side]) ? Math.max(0, this.gd(p.side, p.x, p.z) - LINES.arc - .55) : -1, planting = toArc >= 0;
    if (!p.hit && p.arg && (a === ACT.kick || a === ACT.shoot || a === ACT.low || a === ACT.strike) && sp > .5) { const h = Math.atan2(dz, dx), n = h + angDiff(this.aimOf(p)!, h) * .6; dx = Math.cos(n) * sp; dz = Math.sin(n) * sp; }
    // he waits until he has read the shot, then goes for where the ball will pass, and no further
    if (a === ACT.dive && p.arg) {
      const g = p.arg, own = g.kind === 'own', guess = this.shot?.set === 'penalty';
      if (p.t < 0) {
        g.y = -1; dx = dz = 0; const r = this.crossing(p); // his feet are set until he has read it, and then he goes across as far as there is time for
        if (g.see !== undefined && (this.tick >= g.see - (r && Math.abs(r.off) < NEAR ? 7 : 0) /* one straight at him needs no working out: his hands are on their way up at once */ || r && r.t < .1 /* too quick for him to read, so he throws himself at it anyway */)) { if (!r || this.phase !== 'play') { p.act = 0; p.arg = null; return; } g.dir = Math.sign(r.off) || 1; g.x = r.y; g.z = r.off; const far = Math.abs(r.off); if (far < NEAR && r.t < .34) { this.start(p, ACT.save, { ...g, y: 0, dir: 0 }); if (g.early) p.t = EARLY[+this.hurl]; return; } if (far >= NEAR && r.t < Math.min(.5, .3 + Math.max(0, far - .9) * .12)) p.t = g.early ? EARLY[+this.hurl] : 0; else { p.t = -.2; dz = g.dir * Math.min(SHUFFLE, Math.max(0, far - NEAR * .5) * 7); } }
      }
      if (p.t >= 0) {
        if (g.y < 0) { const r = this.crossing(p); if (!guess && !own && (!r || this.phase !== 'play')) { p.act = 0; p.arg = null; return; } /* it is past him already: he is beaten where he stands */
          g.y = 1; if (r) { g.x = r.y; if (!guess && !own) g.dir = Math.sign(r.off) || 1; g.z = r.off; if (Math.sign(r.off) === g.dir) g.y = clamp((Math.abs(r.off) - stretch(r.t) + .12) / (Math.max(.08, Math.min(r.t, .42)) * DIVE), .3, 1); } }
        dx = 0; dz = (g.dir ?? 1) * (p.t < .42 ? DIVE : p.t < .62 ? 2.2 * (1 - (p.t - .42) / .2) : 0) * (g.y || 1); p.vz += clamp(dz - p.vz, -SPRING * dt, SPRING * dt); dz = p.vz; }
    }
    if (a === ACT.save && p.arg) { const r = this.crossing(p); dx = 0; dz = r && r.t > .04 ? clamp(r.off * 6, -SHUFFLE, SHUFFLE) : 0; if (r) { p.arg.x = r.y; p.arg.z = r.off; } }
    p.step -= dt; p.stepT -= dt; if (has && p.stepT <= 0 && this.phase === 'play' && !this.busy(p) && p.stun <= 0) this.sidestep(p, dx, dz);
    let reads = false; if (p.read) { p.read.t -= dt; if (p.read.t <= 0 || has || a === ACT.fall || this.phase !== 'play') p.read = undefined; else { reads = true; dx = p.read.x; dz = p.read.z; } }
    // sidestepping: he pushes off the foot he has planted, and that takes a moment
    let off = 0; if (p.push) { if (p.push.t <= 0 || a === ACT.fall || p.stun > 0) p.push = undefined; else { p.push.t -= dt; dx = p.push.x; dz = p.push.z; off = p.push.a * 1.02; } }
    const ex = dx - p.vx, ez = dz - p.vz, e = Math.hypot(ex, ez), cur = Math.hypot(p.vx, p.vz), faster = dx * p.vx + dz * p.vz > 0 && Math.hypot(dx, dz) > cur;
    const led = this.phase === 'play' && this.isHuman(p.id); /* the man you control answers the stick more sharply than the others: it is how a turn feels in the hand, not a faster man */
    const keen = led ? 1 : this.phase === 'play' && this.o.human[0] !== this.o.human[1] && !this.o.human[p.side] ? KEEN[this.o.level] : 0;
    const acc = (1 + ((faster ? QUICK[0] : QUICK[1]) - 1) * keen) * (faster ? (5.2 + 3.4 * p.at.acc) * (1 - .5 * clamp(cur / 9, 0, 1)) + 1 : 8 + 3 * p.at.acc) * (1 - this.o.wet * .12) * (reads ? 2.4 : a === ACT.tackle && p.arg?.kind === 'hook' ? 2 : 1), k0 = Math.max(off, acc), k = e > k0 * dt ? k0 * dt / e : 1;
    p.vx += ex * k; p.vz += ez * k; if (planting) { const gx = this.pitch.hl * this.dir[p.side] - p.x, gz = -p.z, D = Math.hypot(gx, gz) || 1, inward = (p.vx * gx + p.vz * gz) / D, most = Math.min(toArc * 5, toArc / dt); if (inward > most) { p.vx -= gx / D * (inward - most); p.vz -= gz / D * (inward - most); } }
    p.x += p.vx * dt; p.z += p.vz * dt;
    const s = Math.hypot(p.vx, p.vz); p.ran += s * dt;
    // tiredness: sprinting costs, jogging and standing recover
    const drain = 95 / (this.halfSecs * 2 + 200); if (this.live || s > 5) p.stam = clamp(p.stam + (s > 6 ? -(s - 5) * .011 * (1.5 - p.at.sta) * (this.o.plans?.[p.side].defence === 1 && this.poss !== p.side ? 1.6 : 1) : s < 4 ? .011 : .002) * dt * drain * 2.2, .05, .4 + .6 * p.legs);
    // the legs go slowly, whatever the length of the match, and soonest in a man who runs hard and is not very fit
    if (this.live && !this.drill && !this.o.practice) p.legs = Math.max(.2, p.legs - s * (.6 + s * .1) * (1.55 - p.at.sta) * dt / (this.law.parts * this.halfSecs) * WEAR);
    const wish = Math.hypot(dx, dz), turning = led && wish > 2 && s > .7 && dx * p.vx + dz * p.vz < wish * s * .5; // turning sharply, he gets his head and shoulders round as he plants his foot, before his legs have gone the new way
    // running on to a pass, he opens his shoulders to it as it comes, as far as a man can twist without breaking his stride
    let open = 0; if (this.owner < 0 && this.intended === p.id && s > 2.5 && !a && !this.ball.rest) { const b = this.ball, bx = b.x - p.x, bz = b.z - p.z; if (Math.hypot(bx, bz) < OPENS * Math.max(6, Math.hypot(b.vx, b.vz)) + .6) open = clamp(angDiff(Math.atan2(bz, bx), Math.atan2(p.vz, p.vx)), -TWIST, TWIST); }
    const want = open ? Math.atan2(p.vz, p.vx) + open : turning ? Math.atan2(dz, dx) : p.look !== null && s < 4.6 ? p.look : s > .7 ? Math.atan2(p.vz, p.vx) : p.look ?? p.face;
    // whoever is about to strike the ball turns the whole body to where it is going
    if (a !== ACT.fall && a !== ACT.dive) { const thru = (a === ACT.hand || a === ACT.fist) && p.hit && p.arg && p.t < TIMING[a].m + THRU && !has, aim = thru ? Math.atan2(p.arg!.z - p.z, p.arg!.x - p.x) : this.aimOf(p) /* and stays with it until his arm has come through */, w = aim === null || (a === ACT.place && p.t < .5) ? want : aim, r = a === ACT.hand || a === ACT.fist ? 10 : s < 2 || aim !== null ? 9 : 7; p.face += clamp(angDiff(w, p.face), -r * dt, r * dt); }
    const m = this.phase === 'play' ? 1.2 : 3.5; [p.x, p.z] = this.within(p.x, p.z, -m);
  }
  /** A sharp change of direction on the run, with a man close in front, leaves him wrong-footed. It costs a little speed and breath, and cannot be done again at once. */
  protected sidestep(p: Pl, dx: number, dz: number) {
    const v = Math.hypot(p.vx, p.vz), w = Math.hypot(dx, dz); if (v < 3.4 || w < 2.5) return; const h = Math.atan2(p.vz, p.vx), turn = angDiff(Math.atan2(dz, dx), h); if (Math.abs(turn) < .7 || Math.abs(turn) > 2.3) return;
    const d = this.inWay(p, h, 2.7); if (d) this.cutPast(p, d, h, turn, v);
  }
  /** The nearest opponent in front of him. */
  inWay(p: Pl, h: number, far: number): Pl | undefined { return this.pl.filter(q => q.side !== p.side && q.off <= 0 && q.slot > 0 && q.act !== ACT.fall && this.dist(q, p) < far && Math.cos(angDiff(Math.atan2(q.z - p.z, q.x - p.x), h)) > .1).sort((a, b) => this.dist(a, p) - this.dist(b, p))[0]; }
  /** The same on a button: he goes the way the stick leans, or else past the side the man has left open. Gives the way he went, or null when there is nobody to beat. */
  dodge(p: Pl, ix: number, iz: number): number | null {
    const v = Math.hypot(p.vx, p.vz); if (this.phase !== 'play' || p.stepT > 0 || p.stun > 0 || this.busy(p) || v < 2.2) return null; const h = Math.atan2(p.vz, p.vx), d = this.inWay(p, h, 3); if (!d) return null;
    const lean = Math.hypot(ix, iz) > .2 ? angDiff(Math.atan2(iz, ix), h) : 0, off = angDiff(Math.atan2(d.z - p.z, d.x - p.x), h), open = Math.abs(off) > .12 ? -Math.sign(off) : Math.sign(angDiff(Math.atan2(-p.z, this.dir[p.side] * this.pitch.hl - p.x), h)) || 1;
    for (const w of Math.abs(lean) > .35 ? [Math.sign(lean), -Math.sign(lean)] : [open, -open]) if (this.cutPast(p, d, h, w * 1.25, v, true)) { p.stam = Math.max(.05, p.stam - .03); p.stepT = 2.8; return Math.atan2(p.push!.z, p.push!.x); } return null;
  }
  private cutPast(p: Pl, d: Pl, h: number, turn: number, v: number, asked = false) {
    const at = Math.atan2(d.z - p.z, d.x - p.x); if (Math.abs(angDiff(at, h + turn)) < Math.max(.6, Math.abs(angDiff(at, h)) + .25)) return false; /* it has to take him away from his man, not into him */ const n = h + turn * .6, nx = Math.cos(n) * v * .92, nz = Math.sin(n) * v * .92; p.push = { x: nx, z: nz, t: PLANT, a: Math.hypot(nx - p.vx, nz - p.vz) / PLANT }; p.stam = Math.max(.05, p.stam - .02); p.step = .5; p.stepT = 1.8;
    if (asked && !this.isHuman(d.id) && !this.drill) { const f = d.x - p.x, g = d.z - p.z, L = Math.hypot(f, g) || 1; // a sidestep on the button, made too soon: he sees it coming, and goes with him
      if (this.r.chance(READS[this.o.level] * (.12 + .88 * clamp((L - 1.9) / .8, 0, 1)))) { const side = (nx * -g + nz * f) / L; d.cool = Math.min(d.cool, .1); d.read = { t: .24, x: -g / L * side, z: f / L * side }; if (L > 2.3) this.tell(p, 7); return true; } }
    if (this.drill || this.r.chance(clamp(.5 + (p.at.hands * .5 + p.at.acc * .5 - d.at.tac) * .9 + (d.act === ACT.tackle ? .2 : 0) - this.o.wet * .1, .15, .85))) { d.stun = Math.max(d.stun, .4); this.tell(p, 5); this.ev('step', p.side, p.id, 0, '', d.id); }
    return true;
  }
  /** The heading a kick, puck or pass is about to leave on, until it has gone. */
  aimOf(p: Pl): number | null { return p.arg && !p.hit && AIMED[p.act] !== undefined ? this.fromSet(p) ? Math.atan2(p.arg.z - this.set!.z, p.arg.x - this.set!.x) : Math.atan2(p.arg.z - p.z, p.arg.x - p.x) : null; }
  protected fromSet(p: Pl) { return this.phase === 'set' && this.set?.taker === p.id && !this.set.hands; }
  /** Aim a pass at where the receiver will be when it gets there. */
  lead(p: Pl, from: { x: number; z: number }) { const g = p.arg!; if (g.to === undefined || p.act === ACT.fist) return; const hand = p.act === ACT.hand, q = this.pl[g.to], D = Math.hypot(q.x - from.x, q.z - from.z), T = hand ? D / 14.5 : D / (this.hurl ? 24 : this.foot ? 19 : 16), k = hand ? .95 : this.foot ? .92 : .8; if (D < this.range(p) * 1.05 + 6) [g.x, g.z] = this.within(q.x + q.vx * T * k, q.z + q.vz * T * k, 1.5, 1.2); }
  bump(dt: number) { const H = this.held; if (H) this.locked = { c: H.c, d: H.d, till: this.tick + 40 }; const L = this.locked;
    for (let i = 0; i < this.n * 2; i++) { const a = this.pl[i]; if (a.off > 0) continue; for (let j = i + 1; j < this.n * 2; j++) { const b = this.pl[j]; if (b.off > 0) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 > 1.5 || d2 < 1e-6) continue; const d = Math.sqrt(d2), far = .84 + lean(a, dx / d, dz / d) + lean(b, -dx / d, -dz / d); if (d > far) continue; let o = (far - d) * .5; /* two men locked together are not pushed apart, and once one lets go they step away from each other */ if (L && (L.c === a.id && L.d === b.id || L.d === a.id && L.c === b.id)) { if (H) continue; if (this.tick < L.till) o = Math.min(o, 1.1 * dt); } const da = a.act === ACT.fall, wa = da !== (b.act === ACT.fall) ? da ? .1 : .9 /* a man on the ground is stepped round, not swept along */ : b.at.str / (a.at.str + b.at.str), nx = dx / d, nz = dz / d; a.x -= nx * o * 2 * wa; a.z -= nz * o * 2 * wa; b.x += nx * o * 2 * (1 - wa); b.z += nz * o * 2 * (1 - wa);
      const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv < 0) { const f = Math.min(1, 9 * dt); a.vx += nx * rv * f * wa; a.vz += nz * rv * f * wa; b.vx -= nx * rv * f * (1 - wa); b.vz -= nz * rv * f * (1 - wa); } } }
  }

  // ---------- actions
  /** When and where the ball will pass a goalkeeper: how far across from him, how high, and in how many seconds. Nothing once it is behind him. */
  crossing(p: Pl): { t: number; off: number; y: number } | null {
    const b = this.ball, away = (b.x - p.x) * this.dir[p.side]; if (this.owner >= 0 || away < -.1) return null; const v = -b.vx * this.dir[p.side]; if (v < 2) return null;
    const t = clamp(away / v, 0, 3) * (1 + away * this.kind.k * .5), y = b.y + b.vy * t - 4.9 * t * t; return { t, off: b.z + b.vz * t - p.z, y: Math.max(.12, y) };
  }
  start(p: Pl, act: number, arg: Pl['arg'] = null) { if (p.act === ACT.fall || p.off > 0 || (p.act === ACT.dive && (act === ACT.joy || act === ACT.woe))) return false; p.act = act; p.t = 0; p.slow = 0; p.hit = false; p.arg = arg; return true; }
  busy(p: Pl) { return p.act !== 0 && p.act !== ACT.joy && p.act !== ACT.woe; }
  action(p: Pl, dt: number) {
    if (!p.act) { p.y = 0; return; } const T = TIMING[p.act];
    if (!p.hit && p.arg && AIMED[p.act] !== undefined) this.lead(p, this.fromSet(p) ? this.set! : p);
    // still turning: the swing waits a moment, so the ball never leaves sideways off the body
    const aim = this.aimOf(p), late = aim !== null && p.t > T.m - .1 && (p.slow ?? 0) < .4 && Math.abs(angDiff(aim, p.face)) > AIMED[p.act]; p.slow = late ? (p.slow ?? 0) + dt : p.hit || !p.act ? 0 : p.slow; p.t += late ? Math.max(0, Math.min(dt * .3, T.m - .005 - p.t)) : dt;
    if (p.act === ACT.jump) { const h = .3 + .34 * p.at.jmp, up = .1, air = 2 * Math.sqrt(2 * h / 9.81), k = (p.t - up) / air; p.y = k > 0 && k < 1 ? 4 * h * k * (1 - k) : 0; } else p.y = p.act === ACT.dive && p.t < .7 ? Math.max(0, .1 * Math.sin(p.t / .7 * Math.PI)) : 0;
    if (!p.hit && p.t >= T.m) { p.hit = true; this.contact(p); }
    if (p.t >= T.d) { p.act = 0; p.arg = null; p.y = 0; }
  }
  /** The instant boot, hand or shoulder meets its target. */
  contact(p: Pl) {
    const a = p.act; const g = p.arg;
    if (a === ACT.tackle) { if (g?.kind !== 'hook') this.tackleHit(p); return; } if (a === ACT.shoulder) return this.shoulderHit(p); if (a === ACT.pickup) return this.pickupHit(p); if (g?.kind === 'pull' || g?.kind === 'pullgoal') return this.pullHit(p);
    if (!g || a === ACT.dive || a === ACT.jump || a === ACT.fall || a === ACT.joy || a === ACT.woe || a === ACT.block) return;
    const fromSet = this.phase === 'set' && this.set?.taker === p.id; if (this.owner !== p.id && !(fromSet && (a === ACT.place || a === ACT.lift || (this.hurl && a === ACT.strike)))) return;
    const set = fromSet ? this.set! : null, b = this.ball, press = set ? 0 : this.pressure(p);
    if (set) { b.x = set.x; b.z = set.z; if (set.hands) { b.x = p.x + Math.cos(p.face) * .5; b.z = p.z + Math.sin(p.face) * .5; } }
    else { b.x = p.x + Math.cos(p.face) * .45; b.z = p.z + Math.sin(p.face) * .45; }
    b.y = a === ACT.place ? .15 : a === ACT.hand || a === ACT.fist ? 1 : a === ACT.strike ? 1 : a === ACT.lift ? .85 : .32; b.rest = false; b.curl = 0;
    if (!set && this.hurl && a === ACT.strike && this.hooked(p)) return;
    // a defender with arms out in front can block a kick
    if (!set && (a === ACT.kick || a === ACT.shoot || a === ACT.low || a === ACT.strike)) for (const d of this.pl) { if (d.side === p.side || d.off > 0 || d.stun > 0) continue; const dx = d.x - p.x, dz = d.z - p.z, D = Math.hypot(dx, dz), ang = Math.abs(angDiff(Math.atan2(dz, dx), Math.atan2(g.z - p.z, g.x - p.x))); const own = d.act === ACT.block && d.t < .55 && !this.hurl && this.isHuman(d.id); /* he throws his hands across the ball, so he need not be straight in front of it */ if (D < (own ? 1.9 : 1.55) && ang < (own ? 1.3 : .5)) { const ch = (own ? SMOTHER[this.o.level] * (1 - .4 * Math.max(0, ang - .5)) : d.act === ACT.block && d.t < .55 ? .3 : .04) * (.6 + .6 * d.at.tac) * (a === ACT.low ? .7 : 1) * this.skill[d.side].tackle * (this.drill ? 3.2 : 1); if (this.r.chance(ch)) { this.release(p, null); b.y = 1.1; const on = this.gd(p.side, p.x, p.z) < 32 && this.r.chance(.45) ? -3.6 : 1; /* some blocks only take the pace off it */ b.vx = -Math.cos(p.face) * 3 * on + this.r.normal(2.5); b.vz = -Math.sin(p.face) * 3 * on + this.r.normal(2.5) * (on < 0 ? 2 : 1); b.vy = 2 + this.r.next() * 3; this.lastTouch = d.id; d.noTouch = .35; p.noTouch = .5; if (g.kind === 'point' || g.kind === 'low') this.mark(p, p.x, p.z, 'blocked', false, g.kind === 'low'); this.shot = null; this.ev('block', d.side, d.id, 0, '', p.id); this.stats[d.side].tackles++; d.tackles++; return; } } }
    // passes are aimed at where the receiver will be, judged at the moment of contact
    this.lead(p, b);
    const err = (g.err ?? 0) * (1 + press * .8) * (this.held?.c === p.id ? 1.7 : 1), yaw = this.r.normal(err), pw = 1 + this.r.normal(err * (this.foot && g.kind === 'point' ? .3 : .42)); let v: { vx: number; vy: number; vz: number };
    if (a === ACT.hand) v = solveKick(b.x, b.y, b.z, g.x, g.y, g.z, g.loft ?? .2, this.kind, this.o.wind);
    else if (g.kind === 'low') { const D = Math.max(1, Math.hypot(g.x - b.x, g.z - b.z)), S = g.pow ?? 24, t = D / S * (1 + D * this.kind.k * .5); v = { vx: (g.x - b.x) / t, vz: (g.z - b.z) / t, vy: (g.y - b.y) / t + 4.9 * t }; }
    else { const L = this.hurl ? .52 : g.loft ?? .7; v = solveKick(b.x, b.y, b.z, g.x, g.y, g.z, L, this.kind, set || a === ACT.shoot || ((this.law.windy || this.foot) && a === ACT.kick) ? this.o.wind : { x: 0, z: 0 }, g.curl ?? 0); b.curl = g.curl ?? 0; }
    let sp = Math.hypot(v.vx, v.vy, v.vz); const maxV = this.topPace(p, !!set && g.kind === 'point') + (!this.hurl && g.kind === 'low' ? 6 : 0); let f = pw * (g.kind === 'point' || g.kind === 'pass' ? g.pow ?? 1 : 1); if (sp * f > maxV) f = maxV / sp;
    const h = Math.atan2(v.vz, v.vx) + yaw, hs = Math.hypot(v.vx, v.vz) * f; b.vx = Math.cos(h) * hs; b.vz = Math.sin(h) * hs; b.vy = v.vy * f * (g.kind === 'low' ? 1 + this.r.normal(err) : 1); sp *= f;
    const isShot = g.kind === 'point' || g.kind === 'low', d = this.gd(p.side, b.x, b.z);
    if (a === ACT.hand || a === ACT.fist) this.hands++; else this.hands = 0; this.release(p, g.to ?? null); this.flightKick = a !== ACT.hand && a !== ACT.fist; this.flightFrom = { x: b.x, z: b.z };
    const two = this.foot && isShot && a !== ACT.fist && set?.type !== '45' && set?.type !== 'penalty' && set?.type !== 'sideline' && outsideArc(this.pitch, set ? set.x : p.x, set ? set.z : p.z, this.dir[p.side]); /* judged by where his foot is */
    this.shot = isShot ? { by: p.id, side: p.side, two, low: g.kind === 'low', x: b.x, z: b.z, set: set?.type ?? null, fist: a === ACT.fist, t: 0, dist: d, press } : null;
    if (isShot) { this.passing = false; const st = this.stats[p.side]; st.shots++; this.sheet(p).shots++; if (!set) { const q = this.backOn(p); if (q) q.denied++; /* taken back if it scores */ } this.mark(p, set ? set.x : b.x, set ? set.z : b.z, 'short', !!set, g.kind === 'low'); if (two) st.twoTry++; if (g.kind === 'low') st.goalTry++; this.ev('shot', p.side, p.id, d, g.kind === 'low' ? 'low' : two ? 'two' : 'point'); brain.keeperReact(this); } else { this.stats[p.side].passes++; this.passing = true; }
    this.ev(a === ACT.hand || a === ACT.fist ? 'hand' : this.hurl ? 'strike' : 'kick', p.side, p.id, sp, set?.type);
    if (set) { this.set = null; this.phase = 'play'; this.pt = 0; if (set.type === 'kickout') { this.lastKickout = p.side; this.stats[p.side].koAll++; this.sheet(this.pl[p.side * this.n]).sent++; this.koTarget = 1; } }
  }
  release(p: Pl, to: number | null) { this.setBall = this.tick - this.setAt < 3; this.owner = -1; this.held = null; this.woodwork = 0; this.prevOwner = p.id; this.lastTouch = p.id; this.lastKick = p.id; p.noTouch = .55; p.carry = 0; p.hold = 0; this.intended = to ?? -1; this.flight = 0; this.pathAge = 99; this.go = null; if (this.immune === p.id) { this.immune = -1; this.immuneT = 0; } }
  pressure(p: Pl, except = -1) { let m = 0; for (const d of this.pl) { if (d.side === p.side || d.off > 0 || d.id === except) continue; const D = Math.hypot(d.x - p.x, d.z - p.z); if (D > 4) continue; const front = Math.cos(angDiff(Math.atan2(d.z - p.z, d.x - p.x), p.face)); m = Math.max(m, (1 - D / 4) * (.65 + .35 * front)); } return clamp(m * 1.25, 0, 1); }

  // ---------- the things a player can choose to do
  handpass(p: Pl, to: Pl) {
    if (this.busy(p) || p.act === ACT.fall) return false; if (this.hands >= this.law.handPasses && this.phase === 'play' && !this.drill) { this.ev('foul', p.side, p.id, 0, 'hands'); this.stats[p.side].frees++; this.awardFree((1 - p.side) as Side, p.x, p.z, 'Seven hand passes in a row'); return true; } const D = this.dist(p, to), far = this.law.handFar; if (D > far + 4) return false; const T = .18 + D / 15, tx = to.x + to.vx * T * .92, tz = to.z + to.vz * T * .92, sk = this.skill[p.side];
    // Give and go: he runs on past the man he found, looking for it back. A person who is sprinting always gets the run.
    const dir = this.dir[p.side], hum = this.mine(p.id) && !this.drill; if (!this.drill && p.slot > 1 && this.phase === 'play' && this.u(p.side, p.x) > -25 && this.r.next() < (hum ? (this.pressed(p).sprint ? 1 : .5) : .35)) { p.run = { kind: 'loop', x: clamp(Math.max(p.x * dir, to.x * dir) + 11, -60, this.pitch.hl - 8) * dir, z: to.z + Math.sign(p.z - to.z || 1) * 6, t: 2.6 }; p.think = 2.6; }
    return this.start(p, ACT.hand, { x: tx, y: 1.25, z: tz, loft: .1 + D * .017, err: (.035 + .04 * (1 - p.at.hands)) * (.5 + sk.err * .5) * (D > 15 ? 1.4 : 1), to: to.id, kind: 'hand' });
  }
  kickpass(p: Pl, to: Pl | null, x?: number, z?: number, over = 0) {
    if (this.busy(p)) return false; const sk = this.skill[p.side]; let tx = x ?? to!.x, tz = z ?? to!.z, D = Math.hypot(tx - p.x, tz - p.z); const loft = this.hurl ? .45 : clamp((this.foot ? .24 + D * .0055 : .34 + D * .0055) + over, .24, .8);
    if (to) for (let i = 0; i < 2; i++) { const T = .32 + D / (this.hurl ? 24 : this.foot ? 19 : 16.5), k = this.foot ? .92 : .8; tx = to.x + to.vx * T * k; tz = to.z + to.vz * T * k; D = Math.hypot(tx - p.x, tz - p.z); }
    const R = this.reach(p); if (D > R) { tx = p.x + (tx - p.x) * R / D; tz = p.z + (tz - p.z) * R / D; } [tx, tz] = this.within(tx, tz, 2, 1.5);
    return this.start(p, this.hurl ? ACT.strike : ACT.kick, { x: tx, y: 1.5, z: tz, loft, err: (.045 + .06 * (1 - p.at.kick)) * (.45 + sk.err * .55), to: to?.id, kind: 'pass', pow: 1 });
  }
  /** Spread of a shot in radians: skill, distance, tiredness, the angle the body is moving. */
  spread(p: Pl, d: number, set: boolean) { const sk = set ? p.at.free : p.at.sho, sp = Math.hypot(p.vx, p.vz); return (this.hurl ? .6 : this.ir ? 1.5 : 1) * (set ? this.hurl && this.set?.type === 'sideline' ? .165 : .108 : this.hurl ? .178 : .132) * (1.36 - .82 * sk) * (1 + Math.max(0, d - (this.hurl ? 55 : 30)) * (this.hurl ? .012 : this.foot ? .003 : .013)) * (1 + (1 - Math.min(1, p.stam / (.4 + .6 * p.legs))) * .3) * (set ? 1 : 1 + sp * .018) * (1 + this.o.wet * .1); }
  /** A shot over the bar. `pow` is 1 for perfectly judged; `mis` widens the spread. */
  shoot(p: Pl, o: { pow?: number; mis?: number; aim?: number } = {}) {
    if (this.busy(p) && p.act !== ACT.place) return false; const s = this.dir[p.side], L = this.pitch, set = this.set && this.set.taker === p.id ? this.set : null, sx = set ? set.x : p.x, sz = set ? set.z : p.z, d = this.gd(p.side, sx, sz), sk = this.skill[p.side].err;
    const err = this.spread(p, d, !!set) * (o.mis ?? 1) * (this.isHuman(p.id) ? 1 : .35 + .65 * sk), foot = (hash(p.who.name) & 7) === 0 ? -1 : 1, curl = this.hurl ? 0 : foot * s * (.02 + .03 * (hash(p.who.name + 'c') % 10) / 10);
    const act = set ? (set.hands ? this.hurl ? ACT.strike : ACT.punt : this.liftsIt(set) ? ACT.lift : ACT.place) : this.hurl ? ACT.strike : ACT.shoot; const far = clamp((d - 20) / 30, 0, 1);
    return this.start(p, act, { x: L.hl * s, y: lerp(5.6, this.foot ? 6.4 : 4.4, far), z: (o.aim ?? 0) * 3, loft: this.hurl ? .5 : lerp(.86, .7, far), err, curl, kind: 'point', pow: o.pow ?? 1 });
  }
  /** In hurling a free, a 65 and a penalty are lifted and struck. A sideline ball is cut off the grass, and a puck-out goes from the hand. */
  liftsIt(S: SetPiece) { return this.hurl && (S.type === 'free' || S.type === '45' || S.type === 'penalty'); }
  /** A shot for goal, low and hard. */
  shootLow(p: Pl, aim: number, pow = .8, mis = 1) {
    if (this.busy(p)) return false; const s = this.dir[p.side], set = this.set && this.set.taker === p.id ? this.set : null, d = this.gd(p.side, p.x, p.z), sk = this.isHuman(p.id) ? 1 : this.skill[p.side].err;
    return this.start(p, set ? (this.hurl ? this.liftsIt(set) ? ACT.lift : ACT.strike : ACT.place) : this.hurl ? ACT.strike : ACT.low, { x: this.pitch.hl * s, y: .35 + this.r.next() * 1.1, z: clamp(aim, -1, 1) * 2.75, err: this.spread(p, d, !!set) * .62 * mis * (.4 + .6 * sk), kind: 'low', pow: (this.hurl ? 31 : 20) + pow * (this.hurl ? 9 : 7) });
  }
  fist(p: Pl) { const s = this.dir[p.side]; if (this.busy(p) || !this.law.fist) return false; return this.start(p, ACT.fist, { x: this.pitch.hl * s, y: 3.9, z: 0, loft: .75, err: .06, kind: 'point', pow: 1 }); }
  tackle(d: Pl) { if (this.busy(d) || d.cool > 0 || d.stun > 0) return false; d.cool = .75; d.timed = this.isHuman(d.id) ? this.exposed() : 0; return this.start(d, ACT.tackle); }
  /** How far the ball is from the hands of the man soloing it: 0 is safe, 1 is out at his boot. */
  protected exposed() { const c = this.owner >= 0 ? this.pl[this.owner] : null; return c && c.carry ? Math.sin(Math.PI * clamp(c.ct / (c.carry === 1 ? .62 : .5), .08, .92)) : 0; }
  shoulder(d: Pl) { if (this.busy(d) || d.cool > 0 || d.stun > 0) return false; d.cool = 1; return this.start(d, ACT.shoulder); }
  /** Knocked over by another man: he goes the way he was pushed and the way he was running. */
  topple(c: Pl, d: Pl) { const D = this.dist(c, d) || 1; return this.start(c, ACT.fall, { x: (c.x - d.x) / D + c.vx * .2, y: 0, z: (c.z - d.z) / D + c.vz * .2 }); }
  jump(p: Pl) { if (this.busy(p) || p.cool > 0 && p.act) return false; return this.start(p, ACT.jump, this.isHuman(p.id) ? { x: 0, y: 0, z: 0, kind: 'own' } : null); }
  block(d: Pl) { if (this.busy(d) || d.cool > 0) return false; d.cool = .7; return this.canHook(d) ? this.start(d, ACT.tackle, { x: 0, y: 0, z: 0, kind: 'hook' }) : this.start(d, ACT.block); }
  /** Hurling: from behind or beside a man who is swinging, reach in and hook his hurley instead of standing in front of the ball. */
  canHook(d: Pl) { const c = this.owner >= 0 ? this.pl[this.owner] : null; return this.hurl && !!c?.arg && c.side !== d.side && c.act === ACT.strike && !c.hit && this.dist(c, d) < 2.3 && Math.abs(angDiff(Math.atan2(d.z - c.z, d.x - c.x), Math.atan2(c.arg.z - c.z, c.arg.x - c.x))) > .75; }
  protected hooked(p: Pl): boolean {
    for (const d of this.pl) { if (d.side === p.side || d.off > 0 || d.act !== ACT.tackle || d.arg?.kind !== 'hook' || d.t < .06 || this.dist(p, d) > 2.15) continue; if (!this.r.chance(clamp(.62 * (.55 + .7 * d.at.tac) * (this.isHuman(d.id) ? this.easy(d) ? .45 /* the simple button reaches in by itself, so it needs no timing */ : 1 : this.skill[d.side].tackle), .1, .85))) continue;
      this.release(p, null); const b = this.ball, h = p.face + this.r.normal(.9), v = 1.5 + this.r.next() * 2; Object.assign(b, { y: .9, vx: Math.cos(h) * v, vz: Math.sin(h) * v, vy: .5 }); this.lastTouch = d.id; d.noTouch = .3; p.noTouch = .55; p.stun = .3; this.shot = null;
      if (p.arg?.kind === 'point' || p.arg?.kind === 'low') this.mark(p, p.x, p.z, 'blocked', false, p.arg.kind === 'low'); this.ev('block', d.side, d.id, 0, 'hook', p.id); this.stats[d.side].tackles++; d.tackles++; this.sheet(d).tackles++; return true; }
    return false;
  }
  solo(p: Pl) { if (this.owner !== p.id || p.carry || this.busy(p)) return false; const hop = !this.hurl && !p.lastHop && p.hops < this.law.bounces && this.r.chance(this.ir ? .5 : .32); if (hop) p.hops++; p.carry = hop ? 2 : 1; p.ct = 0; p.lastHop = hop; this.ev(hop ? 'hop' : 'solo', p.side, p.id); return true; }

  // ---------- contact between players
  protected tell(d: Pl, k: number) { if (!this.isHuman(d.id)) return; const h = this.hand(d); h.tackle = k; h.tackleT = .9; }
  /** The two men last locked in a tackle, and until when they are still stepping away from each other. */ private locked: { c: number; d: number; till: number } | null = null;
  /** Compromise rules: both arms around him, below the shoulders and above the thighs. He has a moment to get rid of the ball, and less of one if he has already had his chance. */
  protected grab(d: Pl) {
    const c = this.owner >= 0 ? this.pl[this.owner] : null; if (!c || c.side === d.side || this.phase !== 'play' || this.held) return; const D = this.dist(c, d); if (D > 1.6) { if (D < 5) this.tell(d, 1); return; } if (this.immune === c.id) return;
    const hum = this.isHuman(d.id), sk = this.skill[d.side], behind = Math.cos(angDiff(Math.atan2(d.z - c.z, d.x - c.x), c.face)), rel = Math.hypot(d.vx - c.vx, d.vz - c.vz); this.stats[d.side].tackles++; this.tell(d, 3);
    const get = clamp((.5 + (d.at.tac * .6 + d.at.str * .5 - c.at.str * .5 - c.at.hands * .3) * .7) * (hum ? 1.25 : .6 + .4 * sk.tackle) * (c.step > 0 ? .4 : 1) * (.7 + .3 * clamp(1.7 - D, 0, 1)) * (this.afl ? 1.45 : 1), .1, .86), bad = clamp((.075 + Math.max(0, rel - 4) * .03 + (behind < -.6 ? .06 : 0) + (1 - d.at.tac) * .1) * (hum ? 1 : sk.foul), .02, .34), x = this.r.next();
    if (x < bad) return this.foul(d, c, behind < -.6 ? 'push' : this.r.chance(.6) ? 'high' : 'trip', rel > 6 && this.r.chance(.3)); if (x > bad + get * (1 - bad)) { d.stun = c.step > 0 ? .55 : .35; c.vx *= .85; c.vz *= .85; return; }
    const had = (this.tick - this.gotAt) / 60, left = (had > 1.3 ? .8 : 1.35) + (this.isHuman(c.id) ? { easy: .6, medium: .3, hard: 0, advanced: 0 }[this.o.level] : 0) /* time to read that he is held */; this.held = { c: c.id, d: d.id, t: 0, left }; if (!this.afl && !this.drill && !this.isHuman(c.id) && had > .9) this.held.pin = this.r.chance(clamp((hum ? .34 : .2) + (d.at.tac + d.at.str - c.at.str - c.at.hands) * .5, .06, .6)); /* a good tackle takes his arms as well, and then he is caught with it */ c.vx *= .4; c.vz *= .4; d.vx = c.vx; d.vz = c.vz; c.think = Math.min(c.think, this.skill[c.side].react * .5 + .06); d.tackles++; this.sheet(d).tackles++; this.ev('held', d.side, d.id, left, '', c.id);
    // a good hit knocks the ball out of his arms before he can use it
    if (!this.drill && this.r.chance(hum ? this.aided(d.side, d) ? !this.afl && this.o.level === 'medium' && !this.easy(d) ? .75 : .42 : .24 : .12 * sk.tackle)) { this.held = null; c.stun = .4; c.noTouch = .55; d.noTouch = .15; this.stats[c.side].turnovers++; this.release(c, null); this.lastTouch = c.id; const h = this.r.range(-Math.PI, Math.PI); Object.assign(this.ball, { x: c.x + Math.cos(c.face) * .5, y: 1, z: c.z + Math.sin(c.face) * .5, vx: c.vx * .4 + Math.cos(h) * 2.6, vz: c.vz * .4 + Math.sin(h) * 2.6, vy: 1.4, rest: false }); this.ev('tackle', d.side, d.id, 0, '', c.id); }
  }
  /** While he is held: he may get the ball away, wriggle free, or be caught with it. */
  protected holdStep(dt: number) {
    const H = this.held!, c = this.pl[H.c], d = this.pl[H.d]; if (this.owner !== c.id || this.phase !== 'play' || d.act === ACT.fall || d.off > 0 || c.off > 0) { this.held = null; return; } H.t += dt; const D = this.dist(c, d) || 1, ux = (d.x - c.x) / D, uz = (d.z - c.z) / D; const gap = D > .62 ? Math.max(.62, D - 3.4 * dt) : Math.min(.62, D + 2 * dt); /* he steps in to him */ d.x = c.x + ux * gap; d.z = c.z + uz * gap; d.vx = c.vx; d.vz = c.vz; d.look = Math.atan2(-uz, -ux);
    if (this.busy(c)) return; if (H.t > .3 && !this.drill && this.r.chance(dt * clamp(.12 + (c.at.str - d.at.str) * .9, .03, .6))) { this.held = null; d.stun = .6; this.ev('step', c.side, c.id, 0, 'free', d.id); return; }
    if (H.t < H.left) return; this.held = null; this.stats[c.side].turnovers++; this.stats[c.side].frees++; this.ev('foul', c.side, c.id, 0, 'holding', d.id); this.start(c, ACT.fall); this.awardFree(d.side, c.x, c.z, 'Holding the ball', d.id);
  }
  /** How much oftener the computer goes for the ball than its level alone would have it, when it plays against a person. It wins no more of it for that, but he feels a man on him, and wins his share of frees. */
  nerve(s: number, c?: Pl) { const o = this.o.human; if (this.law.wrap && c && (o[0] || o[1]) && !this.isHuman(c.id)) return Math.max(1, WRAP / this.skill[s].tackle); return this.law.wrap || o[s] || !o[1 - s] || this.o.hero ? 1 : Math.max(1, 2.2 / this.skill[s].tackle); }
  tackleHit(d: Pl) { if (this.law.wrap) return this.grab(d);
    const c = this.owner >= 0 ? this.pl[this.owner] : null; if (!c || c.side === d.side || this.phase !== 'play') return; const D = this.dist(c, d); if (D > 1.6) { if (D < 5) this.tell(d, 1); return; }
    if (this.immune === c.id) { if (D < 1.3) this.advance(d, c); return; }
    const sk = this.skill[d.side], hum = this.isHuman(d.id), behind = Math.cos(angDiff(Math.atan2(d.z - c.z, d.x - c.x), c.face)), timing = hum ? Math.max(d.timed, this.exposed()) : 0, expo = c.carry || timing > 0 ? 1 + timing * .75 : c.idle > 1.5 ? .9 : .5, close = clamp(1.7 - D, 0, 1), rel = Math.hypot(d.vx - c.vx, d.vz - c.vz);
    /* somebody who stands there with the ball in his hands is easily robbed, and has no free coming to him for it */ const still = !hum && c.idle > .4 && this.isHuman(c.id);
    this.tell(d, timing > .75 ? 4 : timing > 0 ? 3 : 2); this.stats[d.side].tackles++; const edge = d.at.tac - c.at.hands * .6 - c.at.str * .25;
    /* on easy, good timing is rewarded: what the screen calls perfect nearly always wins the ball */ const sure = hum && c.step <= 0 && this.o.level === 'easy' ? timing > .75 ? this.hurl ? .78 : .7 : timing > 0 ? .42 : .02 : .02;
    const win = clamp((.27 + edge * .55) * expo * (.55 + .45 * close) * (behind > -.2 || c.idle > 1.5 ? 1 : .45) * (hum ? this.aided(d.side, d) ? this.hurl ? (this.o.level === 'medium' ? (this.easy(d) ? 1.7 : 2.3) : 1.3) : this.o.level === 'medium' && !this.easy(d) ? 2.4 : 1.7 : 1.15 : sk.tackle / this.nerve(d.side)) * (c.stam < .4 ? 1.2 : 1) * (1 + Math.min(3, c.idle * .5) + Math.max(0, c.idle - 3) * 2.5 /* and surer the longer he stands there */) * (still ? 1.5 : 1) * (c.step > 0 ? .45 : 1), sure, Math.max(.72, sure)), foul = clamp((hum ? this.aided(d.side, d) ? .55 : 1 : lerp(2.1, this.foot ? 3.4 : 4.4, clamp((this.halfSecs - 240) / 660, 0, 1)) /* a match of full length has a full match's fouls */) * (.05 + (behind < -.3 ? .1 : 0) + Math.max(0, rel - 4) * .025 + (1 - d.at.tac) * .06) * (this.hurl && !hum ? lerp(c.idle > 1.5 ? 1 : .3, this.o.human[d.side] && !this.o.hero && (this.o.level === 'easy' || this.o.level === 'medium') ? 1 : 3.5, clamp((this.u(c.side, c.x) + 18) / 40, 0, 1)) : 1) /* hurlers foul most when a man is running at their goal */ * (hum ? 1 : sk.foul * (d.yellow ? .4 : 1)) /* a booked man minds himself */ * (expo < .9 ? 1.25 : .8 - timing * .3) * (still ? .3 : 1), .02, this.hurl ? .68 : .55), x = this.r.next();
    if (x < win) {
      d.tackles++; this.sheet(d).tackles++; c.noTouch = .5; c.stun = .35; this.stats[c.side].turnovers++; if (this.r.chance(.42)) { this.release(c, null); this.lastTouch = d.id; this.give(d); this.ev('steal', d.side, d.id, 0, '', c.id); }
      else { this.release(c, null); this.lastTouch = d.id; const h = this.r.range(-Math.PI, Math.PI); Object.assign(this.ball, { x: c.x + Math.cos(c.face) * .5, y: 1, z: c.z + Math.sin(c.face) * .5, vx: c.vx * .4 + Math.cos(h) * 3, vz: c.vz * .4 + Math.sin(h) * 3, vy: 1.5, rest: false }); d.noTouch = .15; this.ev('tackle', d.side, d.id, 0, '', c.id); }
    } else if (x < win + foul) this.foul(d, c, behind < -.3 ? 'pull' : 'tackle'); else { if (timing > 0) this.tell(d, 6); d.stun = c.step > 0 ? .5 : hum ? ROOTED : .25; c.vx *= .93; c.vz *= .93; }
  }
  shoulderHit(d: Pl) {
    const c = this.owner >= 0 ? this.pl[this.owner] : null; if (!c || c.side === d.side || this.phase !== 'play') return; const D = this.dist(c, d); if (D > 1.45) return; if (this.immune === c.id) { this.advance(d, c); return; }
    const rel = angDiff(Math.atan2(d.z - c.z, d.x - c.x), c.face), sideOn = Math.abs(Math.sin(rel)), hum = this.isHuman(d.id), sk = this.skill[d.side]; const foul = clamp((sideOn > .62 ? .06 : .5) * (hum ? 1 : sk.foul * (d.yellow ? .4 : 1)), 0, .8);
    if (this.r.chance(foul)) return this.foul(d, c, sideOn > .4 ? 'push' : 'charge', true);
    const pow = d.at.str - c.at.str + (Math.hypot(d.vx, d.vz) - 3) * .06 + this.r.normal(.16); const nx = (c.x - d.x) / (D || 1), nz = (c.z - d.z) / (D || 1), imp = clamp(2.2 + pow * 6, .8, 4.5); c.vx += nx * imp; c.vz += nz * imp; this.ev('hit', d.side, d.id, imp, '', c.id); if (!this.afl) this.stats[d.side].tackles++;
    if (pow > .12) { c.stun = .5; if (pow > .3) this.topple(c, d); this.release(c, null); this.lastTouch = c.id; Object.assign(this.ball, { x: c.x, y: 1, z: c.z, vx: c.vx + nx * 2, vz: c.vz + nz * 2, vy: 1.2, rest: false }); c.noTouch = .7; d.tackles++; this.sheet(d).tackles++; if (pow > .3) this.knock(c, .05); this.stats[c.side].turnovers++; } else if (pow < -.2) d.stun = .6;
  }
  pickupHit(p: Pl) { if (this.owner >= 0 || this.phase !== 'play' || this.ruck) return; const b = this.ball, D = Math.hypot(b.x - p.x, b.z - p.z); if (D > 1.15 || b.y > 1.1) return; if (this.hurl && !this.drill && !this.gk(p) && this.gd(0, b.x, b.z) > 14 && this.gd(1, b.x, b.z) > 14 && this.inRuck(0).length > 1 && this.inRuck(1).length > 1 && this.r.chance(RUCK)) { this.ruck = { t: 0, d: this.r.range(1.3, 2.4), x: b.x, z: b.z, taps: [0, 0], dig: .25 }; this.ev('ruck', p.side, p.id); return; } const rush = this.pl.some(q => q.side !== p.side && q.off <= 0 && this.dist(q, p) < 1.3), s = Math.hypot(b.vx, b.vz); if (this.r.chance((rush ? .72 : .97) - Math.max(0, s - 7) * .03 - (1 - p.at.hands) * .15 - this.o.wet * .06)) { this.give(p); this.ev('pickup', p.side, p.id); } else { b.vx = this.r.normal(2.4); b.vz = this.r.normal(2.4); b.vy = 1; p.noTouch = .3; this.lastTouch = p.id; } }
  /** Who is close enough to have a hurley in it. */
  inRuck(s: Side) { const b = this.ruck ?? this.ball; return this.pl.filter(p => p.side === s && p.off <= 0 && p.act !== ACT.fall && !this.gk(p) && Math.hypot(p.x - b.x, p.z - b.z) < 2.8); }
  /** Nobody can get it up for a second or two. Then the stronger side does, or the referee has seen a push. */
  private ruckOn(dt: number) {
    const R = this.ruck!, b = this.ball, A = this.inRuck(0), B = this.inRuck(1), all = [...A, ...B]; R.t += dt; R.dig -= dt;
    if (R.dig <= 0) { R.dig = this.r.range(.16, .34); const idle = all.filter(p => !this.busy(p)); if (idle.length) this.start(this.r.pick(idle), ACT.pickup); b.x = clamp(b.x + this.r.normal(.12), R.x - .4, R.x + .4); b.z = clamp(b.z + this.r.normal(.12), R.z - .4, R.z + .4); }
    b.vx = b.vy = b.vz = 0; b.y = Math.min(b.y, .05); this.intended = -1; this.flightKick = false; if (R.t < R.d && A.length && B.length) return; this.ruck = null; if (!all.length) return;
    const pull = (L: Pl[], s: Side) => L.reduce((n, p) => n + p.at.str * .5 + p.at.hands * .5, 0) / Math.max(1, L.length) + L.length * .08 + Math.min(5, R.taps[s]) * .042 + this.r.normal(.16), s: Side = !B.length || (A.length > 0 && pull(A, 0) > pull(B, 1)) ? 0 : 1, W = s ? B : A, l = s ? A : B, p = W.find(q => this.isHuman(q.id)) ?? W.reduce((m, q) => (this.dist2(q, b) < this.dist2(m, b) ? q : m)), rough = l.find(q => !this.mine(q.id));
    if (rough && this.r.chance(.14)) { this.foul(rough, p, 'push'); return; }
    for (const q of all) if (q !== p) { q.noTouch = .5; q.stun = Math.max(q.stun, .3); } p.act = 0; this.give(p); this.immune = p.id; this.immuneT = .5; this.ev('pickup', p.side, p.id, 0, 'ruck');
  }
  private dist2(p: Pl, b: { x: number; z: number }) { return Math.hypot(p.x - b.x, p.z - b.z); }
  /** Hurling: pull first time on a loose ball on the ground instead of lifting it. A person holds the strike or the goal button on the way in. */
  pull(p: Pl): boolean {
    const i = this.isHuman(p.id) ? this.pressed(p) : null, d = this.gd(p.side, p.x, p.z), s = this.dir[p.side], near = this.pl.some(q => q.side !== p.side && q.off <= 0 && this.dist(q, p) < 1.9); let goal = false;
    if (i) { if (!i.kick && !i.low) return false; goal = i.low && d < 38; } else { if (this.drill || !near || !this.r.chance(d < 18 ? .45 : this.lastTouch < 0 && this.tick - this.thrown < 240 ? .7 : .16)) return false; goal = d < 18; }
    let x = p.x + s * 24, z = p.z * .85; if (goal) { x = s * this.pitch.hl; z = clamp(i && Math.abs(i.z) > .2 ? i.z : this.r.range(-1, 1), -1, 1) * 2.4; } else if (i && Math.hypot(i.x, i.z) > .2) { const n = Math.hypot(i.x, i.z); x = p.x + i.x / n * 24; z = p.z + i.z / n * 24; }
    return this.start(p, ACT.strike, { x, y: .1, z, kind: goal ? 'pullgoal' : 'pull' });
  }
  pullHit(p: Pl) {
    const b = this.ball, g = p.arg!; if (this.owner >= 0 || this.phase !== 'play' || b.y > 1 || Math.hypot(b.x - p.x, b.z - p.z) > 1.8 || this.squareBall(p)) return; const goal = g.kind === 'pullgoal', d = this.gd(p.side, b.x, b.z), h = Math.atan2(g.z - b.z, g.x - b.x) + this.r.normal(.13 - .06 * p.at.kick), sp = 17 + 11 * p.at.kick + this.r.normal(1.5);
    Object.assign(b, { vx: Math.cos(h) * sp, vz: Math.sin(h) * sp, vy: .6 + this.r.next() * 2.2, y: Math.max(.05, b.y), rest: false, curl: 0 }); this.release(p, null); this.flightKick = true; this.flightFrom = { x: b.x, z: b.z };
    this.shot = goal ? { by: p.id, side: p.side, two: false, low: true, x: b.x, z: b.z, set: null, fist: false, t: 0, dist: d } : null; if (goal) { const st = this.stats[p.side]; st.shots++; st.goalTry++; this.sheet(p).shots++; this.mark(p, b.x, b.z, 'short', false, true); this.ev('shot', p.side, p.id, d, 'low'); brain.keeperReact(this); } this.ev('strike', p.side, p.id, sp, 'pull');
  }
  give(p: Pl) { this.gotAt = this.tick;
    const from = this.lastTouch >= 0 ? this.pl[this.lastTouch] : null, passed = this.prevOwner >= 0 && this.lastTouch === this.prevOwner; if (this.lastTouch < 0 || this.pl[this.lastTouch].side !== p.side) this.hands = 0; this.owner = p.id; p.hold = 0; p.hops = 0; p.idle = 0; p.carry = 0; p.lastHop = false; this.shot = null; this.ball.rest = false; this.ball.curl = 0; if (p.act !== ACT.jump && p.act !== ACT.dive) p.act = p.act === ACT.fall ? p.act : 0;
    if (p.slot === 0 && this.foot && from && passed && from.side === p.side && from.id !== p.id) { const s = -this.dir[p.side]; if (this.u(p.side, p.x) < 0 && !(inLarge(this.pitch, p.x, p.z, s) && inLarge(this.pitch, this.flightFrom.x, this.flightFrom.z, s))) { this.ev('back', p.side, p.id); return this.awardFree((1 - p.side) as Side, p.x, p.z, 'Pass back to the goalkeeper'); } }
    if (from && from.side === p.side && passed && from.id !== p.id && this.passing) this.stats[p.side].passOk++; this.passing = false;
    if (this.koTarget > 0) { this.koTarget = -1; if (p.side === this.lastKickout) { this.stats[p.side].koWon++; this.sheet(this.pl[p.side * this.n]).found++; } }
    this.intended = -1; this.lastTouch = p.id; this.pathAge = 99; this.squareBall(p);
  }
  /** How long each attacker has been in the small rectangle with no right to be there, in ticks. */ private early: number[] = []; private setAt = -9; private setBall = false;
  /** Hurling rule 4.10, football rule 4.9 (2026): an attacker may not be in the small rectangle before the ball. In open play in football he may go in once the ball has been played towards it. */
  private squares() {
    if (this.phase === 'set') this.setAt = this.tick; const L = this.pitch, b = this.owner >= 0 ? this.pl[this.owner] : this.ball;
    for (const p of this.pl) { const s = this.dir[p.side]; if (p.off > 0 || !inSmall(L, p.x, p.z, s)) this.early[p.id] = 0; else if (p.id !== this.owner && !inSmall(L, b.x, b.z, s) && !(this.foot && this.owner < 0 && this.phase === 'play' && !this.setBall)) this.early[p.id] = (this.early[p.id] ?? 0) + 1; }
  }
  /** Half a second is allowed, because a man who followed the ball in needs time to get out again. */
  private squareBall(p: Pl): boolean {
    if (this.ir || this.afl || this.drill || this.pens || this.o.practice || (this.early[p.id] ?? 0) < 30) return false; this.early[p.id] = 0;
    this.ev('foul', p.side, p.id, 0, 'square'); this.stats[p.side].frees++; this.sheet(p).fouls++; this.awardFree((1 - p.side) as Side, p.x, p.z, 'Square ball'); return true;
  }

  // ---------- fouls and cards
  advance(d: Pl, c: Pl) { // interfering with a solo and go: the free moves up to 50 metres on
    if (this.hurl) return; /* hurling has no solo and go: here he has only just come out of a ruck with the ball, and the tackle is too soon */
    const u = Math.min(this.u(c.side, c.x) + 50, this.pitch.hl - LINES.l13); this.ev('advance', c.side, d.id); this.awardFree(c.side, u * this.dir[c.side], c.z * .7, 'Advanced 50 metres', c.id);
  }
  foul(d: Pl, c: Pl, how: 'tackle' | 'pull' | 'push' | 'charge' | 'steps' | 'high' | 'trip', hard = false) {
    const goalside = this.pl.filter(q => q.side === d.side && q.off <= 0 && q.id !== d.id && this.gd(c.side, q.x, q.z) < this.gd(c.side, c.x, c.z)).length, u = this.u(c.side, c.x), spd = Math.hypot(c.vx, c.vz), s = this.dir[c.side];
    // rule 5.45, county hurling only: pulling down, tripping or a careless hurley on a man with a goal chance, inside the 20 metre line or the arc on it
    const near = this.pitch.hl - u <= LINES.l20 || Math.hypot(this.pitch.hl - LINES.l20 - u, c.z) <= LINES.dee, denied = this.hurl && !isClub(this.o.home) && !isClub(this.o.away) && near && Math.abs(c.z) < 16 && goalside <= 1 && (how === 'pull' || how === 'trip' || (how === 'tackle' && this.r.chance(.13)))
      // on trial in the 2027 football league: any aggressive foul that stops a goal chance, and not only a pull-down or a trip
      || !!this.pitch.arcOut && near && Math.abs(c.z) < 16 && goalside <= 1 && (how !== 'tackle' && how !== 'steps' || hard);
    const cyn = this.foot && how === 'pull' && u > 0 && spd > 4 && goalside <= 5, x = this.r.next(); let card = '';
    // A sending-off is rare: four in 99 matches in the 2025 football championship, and rather more in hurling. A referee also thinks twice before a second yellow
    const again = d.yellow > 0 ? .35 : 1, wild = this.hurl ? 2 : 1; if (x < .0006 * wild || (hard && x < .005 * wild)) card = 'red'; else if (denied || (cyn && x < .2 * again)) card = 'black'; else if (x < (hard ? .4 : how === 'pull' ? .22 : .1) * again) card = 'yellow';
    const straight = card === 'red', L = this.sheet(d); if (card === 'yellow') L.yellow++; if (card === 'black') L.black++; if (card === 'yellow' && ++d.yellow > 1) card = 'red'; if (card === 'black' && d.yellow > 0) card = 'red'; if (card === 'red') { L.red = 1; L.straight = straight; }
    if (!card && !hard && how !== 'steps' && !this.adv && u > 5 && this.owner === c.id && this.pressure(c, d.id) < .5 && !inLarge(this.pitch, c.x, c.z, s) && this.r.chance(.6)) { this.adv = { side: c.side, x: c.x, z: c.z, t: 5 }; d.stun = .7; d.cool = Math.max(d.cool, 1); this.ev('adv', c.side, c.id); this.stats[d.side].frees++; return; }
    this.ev('foul', d.side, d.id, 0, how, c.id); this.stats[d.side].frees++; L.fouls++; if (how !== 'steps') this.knock(c, hard || card === 'red' ? .08 : .018);
    if (card) { this.cards.push({ side: d.side, p: d.who.name, kind: card as CardMark['kind'], min: this.min, half: this.half }); this.ev('card', d.side, d.id, card === 'red' && !straight ? 1 : 0, card); if (card === 'red') d.off = Infinity; if (card === 'yellow' && this.law.sinBin) { d.off = 600; this.ev('sin', d.side, d.id); } if (card === 'black') { d.off = 600; d.black = true; this.ev('sin', d.side, d.id); } if (d.off > 0 && d.slot === 0) this.coverKeeper(d); }
    if (this.r.chance(.45) || hard) this.topple(c, d);
    const rect = inLarge(this.pitch, c.x, c.z, s), strong = how !== 'tackle' || this.r.chance(this.hurl ? .35 : .15);
    if ((rect && strong) || denied || inSmall(this.pitch, c.x, c.z, s) || (cyn && card && goalside <= 1 && u > this.pitch.hl - 20)) return this.award({ type: 'penalty', side: c.side, x: (this.pitch.hl - (this.hurl ? LINES.penHurl : LINES.pen)) * s, z: 0 }, 'Penalty');
    this.awardFree(c.side, c.x, c.z, how === 'steps' ? 'Overcarrying' : 'Foul', c.id);
  }
  /** Somebody goes in goal when the goalkeeper is put off: a corner or full back if he is on the field, or else whoever is nearest to that. */
  coverKeeper(d: Pl) { const s = d.side, k = [2, 3, 1, 5, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14].find(q => { const p = this.pl[s * this.n + q]; return p.off <= 0 && p.id !== this.hero(s) && p.id !== d.id; }); if (k === undefined) return; const o = this.pl[s * this.n + k], l = this.line[s]; [l[0], l[k]] = [l[k], l[0]]; [d.who, o.who] = [o.who, d.who]; [d.at, o.at] = [o.at, d.at]; [d.stam, o.stam] = [o.stam, d.stam]; [d.hurt, o.hurt] = [o.hurt, d.hurt]; [d.yellow, o.yellow] = [o.yellow, d.yellow]; [d.black, o.black] = [o.black, d.black]; o.off = d.off; d.off = 0; }
  awardFree(side: Side, x: number, z: number, note: string, victim = -1) {
    const L = this.pitch, s = this.dir[side]; let u = x * s; if (L.hl - u < LINES.l13) { u = L.hl - LINES.l13; if (Math.abs(z) < LINES.large.half) z = 0; } if (L.hl + u < LINES.l13) u = -(L.hl - LINES.l13); if (this.hurl && L.hl - u < LINES.l20) u = L.hl - LINES.l20; z = clamp(z, -L.hw + .5, L.hw - .5);
    const c = victim >= 0 ? this.pl[victim] : null, go = this.foot && c && c.act !== ACT.fall && u < L.hl - LINES.l20 && note === 'Foul';
    this.award({ type: 'free', side, x: u * s, z }, note); if (go && c) { this.go = { p: c.id, side, t: 0, x: c.x, z: c.z, mark: false }; this.owner = c.id; }
  }
  /** Practice: the next free is a little further out for each one that goes over, and comes from anywhere across the pitch. */
  practise() {
    if (this.drill) return this.drill.step(DT);
    if (this.phase === 'throwin' && this.pt > .3) this.award({ type: 'free', side: 0, x: 0, z: 0 }, 'Practice', .2);
    const own = this.owner >= 0 ? this.pl[this.owner] : null; if (this.phase === 'play' && (this.pt > 7 || (own && own.side === 1 && this.pt > 2.5))) this.award({ type: 'free', side: 0, x: 0, z: 0 }, 'Practice', .8);
  }
  // ---------- still level after extra time: penalties
  startPens(wait = 5) {
    const order = [0, 1].map(s => this.pl.filter(p => p.side === s && p.off <= 0 && p.slot > 0).sort((a, b) => this.o.frees ? b.at.free - a.at.free : b.at.sho + b.at.free * .5 - a.at.sho - a.at.free * .5).map(p => p.id)) as Pens['order'];
    this.pens = { turn: this.r.chance(.5) ? 0 : 1, log: [[], []], order, done: false, pending: false, ...(this.o.frees ? { spots: this.freeSpots() } : {}) }; this.hooter = false; this.ev('pens', this.pens.turn, -1, undefined, this.o.frees ? 'frees' : this.o.shootout ? 'only' : undefined); this.nextPen(wait);
  }
  /** The five places of a free-taking contest, each further out than the last, and then harder ones in turn until somebody misses. The fifth in football is outside the arc, for two. */
  protected freeSpots() {
    const out = this.hurl ? [34, 45, 54, 62, 70, 58, 64, 68] : [21, 27, 32, 36, 41.5, 34, 37, 41.5], side = this.r.chance(.5) ? 1 : -1;
    return out.map((d, i) => { const a = (i === 4 ? this.r.range(0, .16) : this.r.range(.25, .62)) * (i % 2 ? -side : side), x = this.pitch.hl - Math.cos(a) * d, z = Math.sin(a) * d; return { x, z, pts: this.foot && outsideArc(this.pitch, x, z, 1) ? 2 : 1 }; });
  }
  /** Which place the side whose turn it is kicks from. */
  protected freeSpot(round: number) { const L = this.pens!.spots!; return L[round < 5 ? round : 5 + (round - 5) % (L.length - 5)]; }
  protected nextPen(wait: number) { const P = this.pens!; P.pending = false; P.done = false; this.hooter = false; if (P.spots) { const q = this.freeSpot(P.log[P.turn].length); return this.award({ type: 'free', side: P.turn, x: q.x, z: q.z }, 'Contest', wait); } this.award({ type: 'penalty', side: P.turn, x: this.pitch.hl - (this.hurl ? LINES.penHurl : LINES.pen), z: 0 }, 'Shoot-out', wait); }
  /** Watches a penalty that has been struck: it is over once it scores, goes dead, is held, or two and a half seconds pass. */
  protected pensStep() { const P = this.pens!; if (this.phase === 'play' && (this.owner >= 0 || this.pt > (P.spots ? 7 : 2.5) || P.spots && this.pt > 1 && this.ball.y < .35)) { if (P.spots) this.ev('short', P.turn, this.shot?.by ?? -1); this.penOver(0); } else if (P.pending && this.pt > 2.4) { if (this.pensWon()) { this.phase = 'full'; this.pt = 0; this.set = null; this.next = null; this.owner = -1; const w = leadOf(this) > 0 ? 0 : 1; this.ev('full', w, -1, 0, P.spots ? undefined : 'pens'); for (const p of this.pl) this.start(p, p.side === w ? ACT.joy : ACT.woe); } else { P.turn = (1 - P.turn) as Side; this.nextPen(1.6); } } }
  protected pensWon() { const { log, spots } = this.pens!, [a, b] = log.map(l => l.reduce((x, y) => x + y, 0)), n = Math.max(5, log[0].length, log[1].length), left = (k: number) => { let t = 0; for (let i = log[k].length; i < n; i++) t += spots ? this.freeSpot(i).pts : 1; return t; }, ra = left(0), rb = left(1); return a > b + rb || b > a + ra; }
  protected penOver(goal: number) { const P = this.pens!; if (P.done) return; P.done = P.pending = true; P.log[P.turn].push(goal); this.ev('pen', P.turn, P.order[P.turn][(P.log[P.turn].length - 1) % P.order[P.turn].length], goal, P.spots ? 'frees' : undefined); this.phase = 'dead'; this.pt = -.4; this.next = null; this.go = null; this.shot = null; }

  award(o: { type: SetType; side: Side; x: number; z: number }, note = '', wait = 1.15) {
    if (this.pens && o.type !== 'penalty' && note !== 'Contest') return this.penOver(0);
    if (this.drill) { if (!this.drill.award(o.type, o.side, note)) { this.phase = 'dead'; this.pt = -99; this.next = this.set = this.shot = this.go = this.adv = null; return; } } else if (this.o.practice) { const d = (this.hurl ? 28 : 18) + Math.min(this.stats[0].scores, 14) * (this.hurl ? 2.6 : 1.7), a = this.r.range(-.85, .85), s = this.dir[0]; o = { type: 'free', side: 0, x: s * (this.pitch.hl - Math.cos(a) * d), z: Math.sin(a) * d }; note = 'Practice'; }
    if (this.adv) { const a = this.adv; this.adv = null; if (o.side !== a.side) { this.ev('advback', a.side); return this.awardFree(a.side, a.x, a.z, 'Advantage'); } }
    this.phase = 'dead'; this.pt = -wait; this.shot = null; this.go = null; this.held = null; this.next = { ...o, taker: -1, t: 0, ready: false, hands: false, think: 0, aim: 0, note, shot: false }; this.koTarget = -1; this.immune = -1;
    if (o.type !== 'kickout') { this.ev('whistle', o.side); this.ev(o.type === 'penalty' ? 'penalty' : o.type === '45' ? '45' : o.type === 'sideline' ? 'sideline' : 'free', o.side, -1, 0, note); }
    if (this.owner >= 0) { const p = this.pl[this.owner]; Object.assign(this.ball, { x: p.x, z: p.z, y: 1, vx: p.vx * .5, vz: p.vz * .5, vy: 0, rest: false }); this.owner = -1; }
  }
  deadStep() {
    if (this.go) { this.go.t += DT; const c = this.pl[this.go.p]; if (this.go.t < 1.1 && brain.wantsGo(this, c)) { this.phase = 'play'; this.owner = c.id; c.hold = 0; this.next = null; this.immune = c.id; this.immuneT = 1.5; this.poss = c.side; this.ev('go', c.side, c.id); this.go = null; return; } if (this.go.t > 1.1) this.go = null; }
    if (this.pens?.pending) return; if (this.pt > 0 && !this.go) this.beginSet();
  }
  beginSet() {
    if (this.next === 'throwin' || !this.next) { if (this.law.throwUp) { this.makeAsked(); this.helpOff(); } return this.toThrowIn(); } if (this.hooter && (this.next.type === 'kickout' || this.next.type === 'sideline')) return;
    if (this.pens) { const s = this.pens.turn; this.dir[s] = 1; this.dir[1 - s] = -1; } const S = this.next; this.next = null; this.phase = 'set'; this.pt = 0; this.owner = -1; this.set = S; S.taker = brain.pickTaker(this, S); S.think = .5 + this.r.next() * .7; const d = this.gd(S.side, S.x, S.z), t = this.pl[S.taker]; S.shot = S.type === 'penalty' || !!this.pens || (S.type !== 'kickout' && brain.worthShot(this, S, t)); S.hands = this.hurl || (this.ir && S.type === 'kickout') ? S.type === 'kickout' /* a puck-out goes from the hand, and so does the kick-out in compromise rules */ : S.type !== 'kickout' && S.type !== 'penalty' && (S.type === 'sideline' || !S.shot || (hash(t.who.name) % 5 < 3 && d < 44));
    Object.assign(this.ball, newBall(), { x: S.x, z: S.z, y: this.kind.r }); this.intended = -1; this.shot = null; this.lastTouch = -1; for (const p of this.pl) { p.run = null; if (p.act === ACT.joy || p.act === ACT.woe) p.act = 0; } if (this.drill) { if (S.type === 'kickout') S.shot = false; } else if (this.o.practice) { S.shot = true; t.x = S.x - this.dir[S.side] * 3; t.z = S.z; } else if (this.pens?.spots) { t.x = S.x - 4.5; t.z = S.z - 1.5; } else if (this.pens) { t.x = S.x - 7; t.z = S.z - 2; const g = this.pl[(1 - S.side) * this.n]; g.x = this.pitch.hl - .3; g.z = 0; g.act = 0; } else this.maybeSub();
  }
  setStep(dt: number) {
    const S = this.set!; S.t += dt; const t = this.pl[S.taker]; if (!t || t.off > 0) { S.taker = brain.pickTaker(this, S); return; } const [hx, hz] = this.setStance(S, t), D = Math.hypot(t.x - hx, t.z - hz);
    if (S.hands && D < 1.2 && this.owner !== t.id && !t.act) { this.owner = t.id; t.hold = 0; } if (!S.ready && (D < .7 || S.t > 10 /* no room behind the ball, as on the goal line */) && S.t > (S.type === 'kickout' ? 1.5 : S.shot ? 1.2 : .7)) { S.ready = true; S.think += S.t; }
    if (S.t > 9 && !S.ready) { t.x = hx; t.z = hz; } if (S.t > (this.mine(S.taker) ? this.drill || this.o.practice ? Infinity : 35 : 25) && S.to === undefined) brain.takeSet(this, S, t); /* the referee won't wait for ever */
  }
  /** Where the taker stands before starting the run-up. */
  setStance(S: SetPiece, t: Pl): [number, number] { const a = this.setHeading(S), back = S.hands ? .3 : this.hurl ? .9 : 3.1, off = S.hands ? 0 : this.hurl ? .3 : ((hash(t.who.name) & 7) === 0 ? 1 : -1) * 1.15; return [S.x - Math.cos(a) * back + Math.sin(a) * off, S.z - Math.sin(a) * back - Math.cos(a) * off]; }
  setHeading(S: SetPiece) { const s = this.dir[S.side], base = S.type === 'kickout' ? (s > 0 ? 0 : Math.PI) : Math.atan2(-S.z, this.pitch.hl * s - S.x); return S.shot || S.type === 'kickout' ? base + S.aim : base * (1) + S.aim; }

  // ---------- the ball at a player's feet or in the hands
  /** How long he has carried it, and the solo or hop that is due. False when the whistle has gone. */
  protected steps(p: Pl, v: number, dt: number): boolean {
    if (p.carry) { p.ct += dt; if (p.ct >= (p.carry === 1 ? (this.hurl ? 1.6 : .62) : .5)) { p.carry = 0; p.hold = 0; } } else if (this.phase === 'play' && v > 1) p.hold += dt * clamp(v / 5, .6, 1.25); else p.hold += dt * .3;
    if (this.phase === 'play' && !p.carry && !this.busy(p)) { const manual = this.o.manualSolo && this.isHuman(p.id); if (!manual && p.hold > (p.step > 0 ? 1.45 /* he lands from a sidestep first */ : this.hurl ? .9 : .95)) this.solo(p); if (p.hold > 2.1) { const o = this.pl.filter(q => q.side !== p.side && q.off <= 0).sort((a, c) => this.dist(a, p) - this.dist(c, p))[0] ?? this.pl[(1 - p.side) * this.n]; this.ev('foul', p.side, p.id, 0, 'steps', o.id); this.stats[p.side].frees++; this.awardFree(o.side, p.x, p.z, 'Too many steps'); return false; } }
    return true;
  }
  carryStep(dt: number) {
    if (this.owner < 0) return; const p = this.pl[this.owner], b = this.ball; if (p.off > 0) { this.owner = -1; return; } const v = Math.hypot(p.vx, p.vz); p.idle = v < 1.2 && this.phase === 'play' ? p.idle + dt : 0; // a man standing still is easily robbed
    if (!this.steps(p, v, dt)) return;
    const c = Math.cos(p.face), s = Math.sin(p.face); let f = .32, y = 1.15; if (p.carry === 1 && !this.hurl) { const k = p.ct / .62; f = .32 + .42 * Math.sin(k * Math.PI); y = 1.1 - .8 * Math.sin(k * Math.PI); } else if (p.carry === 2) { const k = p.ct / .5; f = .5; y = .11 + Math.abs(Math.cos(k * Math.PI)); }
    if (!p.hit && !this.hurl && (p.act === ACT.kick || p.act === ACT.shoot || p.act === ACT.low || p.act === ACT.punt)) { const k = clamp(1 - (TIMING[p.act].m - p.t) / .26, 0, 1); f = lerp(f, .45, k); y = lerp(y, .32, k * k); } // dropped from the hands on to the boot
    else if (!p.hit && (p.act === ACT.hand || p.act === ACT.fist)) { const k = clamp(p.t / .14, 0, 1); f = lerp(f, .45, k); y = lerp(y, 1, k); }
    b.x = p.x + c * f; b.z = p.z + s * f; b.y = y + p.y; b.vx = p.vx; b.vz = p.vz; b.vy = 0;
    if (this.phase === 'play') this.ranOut(p);
  }
  /** Has he carried it over a line? */
  protected ranOut(p: Pl) { const L = this.pitch; if (Math.abs(p.z) > L.hw + .1 || Math.abs(p.x) > L.hl + .1) { this.lastTouch = p.id; this.owner = -1; this.outOfPlay(Math.abs(p.x) > L.hl + .1, p.x, 1, p.z); }
  }

  // ---------- the ball on its own
  freeBall(dt: number) {
    const b = this.ball, L = this.pitch, ox = b.x, oy = b.y, oz = b.z; if (this.ruck && (this.phase !== 'play' || this.owner >= 0)) this.ruck = null; if (this.ruck) return this.ruckOn(dt); if (this.phase === 'set') return; if (this.phase === 'throwin' && this.pt < 1.6) return; const hit = stepBall(b, this.kind, this.o.wind, L, dt, this.o.wet); this.flight += dt; if (this.shot) this.shot.t += dt;
    if (hit === 'bounce') { this.flightKick = false; if (Math.abs(b.vy) > 1) this.ev('bounce', 0, -1, b.vy); } else if (hit === 'post' || hit === 'bar') { this.woodwork = Math.abs(b.z) || .1; this.ev('post', this.shot?.side ?? 0, -1, 1, hit); this.pathAge = 99; }
    if (this.phase !== 'play') return; if (hit === 'bounce' && this.shortKick(b.x, b.z)) return;
    if (this.touches()) return; this.crossed(ox, oy, oz);
  }
  /** Has the ball gone over a line in this step? */
  protected crossed(ox: number, oy: number, oz: number) {
    const b = this.ball, L = this.pitch; if (Math.abs(b.x) > L.hl && Math.abs(ox) <= L.hl + .3) { const s = Math.sign(b.x), k = Math.abs(ox) >= L.hl ? 0 : clamp((L.hl - Math.abs(ox)) / (Math.abs(b.x) - Math.abs(ox) || 1), 0, 1), y = lerp(oy, b.y, k), z = lerp(oz, b.z, k); if (Math.abs(z) < GOAL.half && y < GOAL.bar && Math.abs(b.x) < L.hl + this.kind.r) return; this.outOfPlay(true, s, y, z); }
    else if (Math.abs(b.z) > L.hw + this.kind.r && (b.vz * b.z >= 0 || Math.abs(b.z) > L.hw + 2) /* one struck in from the line is not out */) this.outOfPlay(false, b.x, b.y, b.z);
  }
  touches(): boolean {
    const b = this.ball, sp = Math.hypot(b.vx, b.vy, b.vz); let best: Pl | null = null, bd = 9;
    const early = this.flight < .17 && this.lastKick >= 0 && this.lastTouch === this.lastKick ? this.pl[this.lastKick].side : -1; // blocks are settled at the moment of the kick, so a marker cannot also pluck it off the boot
    for (const p of this.pl) {
      if (early >= 0 && p.side !== early && !(this.flight > .04 && this.shot?.low && this.gk(p))) continue; // a goalkeeper may stop a shot however near it was struck
      if (p.off > 0 || p.noTouch > 0 || p.act === ACT.fall || (p.stun > 0 && p.act !== ACT.jump)) continue; const D = Math.hypot(b.x - p.x, b.z - p.z); if (D > 1.5) continue;
      if (b.y < .75 && b.vy < 2.5) { if (D < 1.05 && !this.busy(p)) { if (this.gk(p) && sp > 12) { /* keeper: save below */ } else { if (!(this.hurl && !this.gk(p) && this.intended !== p.id && this.pull(p))) { const T = TIMING[ACT.pickup].m * .8; /* he only bends for a ball he will have at his feet when his hands get down; one that is flying past he runs after */ if (Math.hypot(b.x + b.vx * T - p.x - p.vx * .6 * T, b.z + b.vz * T - p.z - p.vz * .6 * T) < 1.15) this.start(p, ACT.pickup); } continue; } } }
      const gk = this.gk(p) && this.gd((1 - p.side) as Side, p.x, p.z) < 16, dive = p.act === ACT.dive, top = (dive ? 2.3 : 2.2) + p.y * 1.35 + (gk ? .15 : 0); if (dive && gk) { if (p.t <= 0 || p.t > .72 || b.y > top) continue; const S = stretch(p.t), along = (b.z - p.z) * (p.arg?.dir || 1), over = along > S ? along - S : along < -.35 ? -.35 - along : 0, D2 = Math.hypot(over, (b.x - p.x) * .8); if (D2 < (p.arg?.kind === 'own' ? .55 : .4)) { const v = Math.max(D2, .1 + .5 * clamp(along / S, 0, 1.2)); if (v < bd) { best = p; bd = v; } } continue; } const R = dive ? p.arg?.kind === 'own' ? 1.05 /* a dive the player called himself reaches further */ : .82 : gk ? .82 : p.id === this.intended && !(this.hurl && this.koTarget > 0) ? .95 : p.act === ACT.jump ? .85 : .7; if (b.y > top || (b.y < .55 && !gk)) continue; if (D < R && D < bd) { best = p; bd = D; }
    }
    if (!best) return false; const p = best, near = this.pl.filter(q => q !== p && q.off <= 0 && q.act !== ACT.fall && q.noTouch <= 0 && Math.hypot(b.x - q.x, b.z - q.z) < 1.25 && b.y < 2.5 + q.y), foes = near.filter(q => q.side !== p.side);
    const gkSave = this.gk(p) && this.shot && this.shot.side !== p.side && sp > 12;
    if (gkSave && !this.shot!.low && this.shot!.set !== 'penalty') return this.gathers(p, foes, sp);
    if (gkSave) { const ch = clamp(.9 + (p.at.gk - .8) * (p.at.gk < .8 ? .4 : .8) - Math.max(0, sp - 15) * (p.act === ACT.save || p.arg?.early /* his hands were there first */ ? .009 /* his whole body is behind it */ : .02) - bd * (p.arg?.kind === 'own' ? .12 : .28), .25, .97) * (this.o.human[1 - p.side] ? .82 + .14 * this.skill[p.side].speed : 1) * (this.shot!.set === 'penalty' ? .74 : this.foot ? .88 : 1) * (p.arg?.early ? 1 : clamp(.4 + this.flight * 3, .6, 1) /* on him before he could see it */); const square = p.act === ACT.dive ? 0 : clamp(1.25 - Math.abs(this.crossing(p)?.off ?? b.z - p.z) / .55, 0, 1) * (b.y < .4 || b.y > 1.9 ? .75 : 1) * (this.hero(p.side) === p.id ? .4 /* in a career in goal the saving is yours to do */ : 1) /* straight at him, he has only to stand there: it is the ones to his side, and at his feet or over his head, that beat him */; p.noTouch = .4; if (!this.r.chance(lerp(ch, SQUARE[this.o.level], square))) { /* he gets something on it, and not enough: it goes on off his hands, never clean through him */ b.vx *= .66; b.vz = b.vz * .7 + this.r.normal(1.6); b.vy = Math.max(b.vy * .5, this.r.range(-.5, 2)); this.pathAge = 99; return false; } this.stats[p.side].saves++; this.sheet(p).saves++; this.ended((1 - p.side) as Side, 'saved'); this.ev('save', p.side, p.id, sp); if (this.r.chance(b.y > 2 ? .55 : .45) && sp < 24) { this.lastTouch = p.id; this.give(p); return true; } this.lastTouch = p.id; this.shot = null; const s = Math.sign(p.x); b.vx = -s * this.r.range(-3, 7); b.vz = Math.sign(b.z - p.z || 1) * this.r.range(3, 9); b.vy = this.r.range(1, 5); if (Math.abs(b.z) > 1.3 && this.r.chance(.45)) { b.vx = s * this.r.range(2.5, 4); b.vz = Math.sign(b.z) * this.r.range(9, 13); } /* turned round the post */ this.pathAge = 99; return false; }
    // contest: height, timing, strength and a bit of luck
    const val = (q: Pl) => q.at.hands * .55 + (b.y > 1.9 ? (q.act === ACT.jump ? leapt(q) ? .2 + q.y * LEAP[this.o.level][0] : .35 + q.y * .4 : 0) + q.at.jmp * .3 + q.at.str * .2 : q.at.awr * .2) - Math.hypot(b.x - q.x, b.z - q.z) * .22 + (q.id === this.intended ? this.foot && !this.flightKick ? .36 : this.foot && this.koTarget < 0 ? .3 : this.hurl && this.koTarget > 0 ? 0 : .07 : 0) /* a pass goes to the side away from the marker, and the man it is for has his body in the way */ + (this.gd((1 - q.side) as Side, q.x, q.z) < this.gd((1 - q.side) as Side, p.x, p.z) ? .04 : 0) + (this.drill?.me === q ? .22 : 0) + this.r.normal(.2); let win = p, wv = val(p); for (const q of foes) { const v = val(q); if (v > wv) { wv = v; win = q; } }
    const own = this.lastTouch >= 0 && this.pl[this.lastTouch].side === win.side && win.id !== this.lastTouch, contested = foes.length > 0, high = b.y > 2;
    if (this.gk(win) && !this.shot?.low && this.lastTouch >= 0 && this.pl[this.lastTouch].side !== win.side && this.gd((1 - win.side) as Side, win.x, win.z) < 16) return this.gathers(win, foes, sp);
    // football kick-outs that two men go up for: in 2026 about one in ten ended in a free, and more broke loose than were caught
    const crowded = this.foot && contested && this.koTarget > 0 && !this.drill; if (crowded) { const rough = foes.find(q => q.side !== win.side && !this.mine(q.id)) ?? (win === p ? undefined : this.mine(p.id) ? undefined : p); if (rough && rough.side !== win.side && this.r.chance(.1)) { this.foul(rough, win, 'push'); return true; } }
    let clean = win.id === this.intended ? (high && contested ? .9 : .985) : own ? .95 : this.flightKick ? .66 : (this.foot || this.ir ? .2 : .42) + .25 * win.at.awr; if (contested) clean *= this.foot && this.koTarget < 0 && !high && win.id === this.intended ? .88 : high ? .62 : .72; const soft = win.id === this.intended && !this.flightKick && !contested; /* a hand pass to a man on his own is bread and butter at any level */ if (soft) clean = .995 - Math.max(0, this.skill[win.side].err - 1.1) * .03; clean -= Math.max(0, sp - 17) * .022 + (1 - win.at.hands) * (soft ? .03 : .16) * (high ? 1.5 : 1) + this.o.wet * (soft ? .025 : .05); if (b.y < 1 && !soft) clean -= .05; if (high && leapt(win)) clean += win.y * LEAP[this.o.level][1]; if (this.drill?.me === win && win.act === ACT.jump) clean += .3;
    if (crowded) clean *= .5; clean = this.cleanly(win, clean, high, contested); if (this.shortKick(b.x, b.z)) return true; if (this.r.chance(clean)) { const kick = this.flightKick, prev = this.lastKick, from = this.flightFrom, wasKO = this.koTarget > 0; if (prev >= 0 && this.pl[prev].side !== win.side && !wasKO) this.stats[this.pl[prev].side].turnovers++; b.vx = b.vy = b.vz = 0; this.give(win); if (this.phase !== 'play') return true; if (high && win.act === ACT.jump) { win.wonKick++; this.sheet(win).catches++; } this.ev('catch', win.side, win.id, high ? 1 : 0, contested ? 'contest' : ''); for (const q of near) if (q.act === ACT.jump) q.cool = .4; if (kick) this.markCheck(win, from, wasKO); return true; }
    // a man lunging at a hand pass meant for somebody else more often gets nothing on it than a hand
    if ((this.foot || this.ir) && !this.flightKick && !this.shot && this.intended >= 0 && this.pl[this.intended].side !== win.side && this.r.chance(.65)) { win.noTouch = .4; return false; }
    this.lastTouch = win.id; if (this.shot) this.shot = this.shot.side === win.side ? { ...this.shot, two: false } : this.shot; const f = high ? .22 : .35; b.vx = b.vx * f + this.r.normal(2.2); b.vz = b.vz * f + this.r.normal(2.2); const out = Math.abs(b.z) / this.pitch.hw - .55; if (out > 0 && !this.ir && !this.afl && !this.drill) b.vz += Math.sign(b.z) * this.r.range(1, 5) * SP * Math.min(1, out * 4); b.vy = this.r.range(-1, 2.4); this.flightKick = false; this.intended = -1; this.pathAge = 99; for (const q of [win, ...near]) q.noTouch = .22 + this.r.next() * .25; this.spilled(win, sp, high, contested); return false;
  }
  /** A goalkeeper under a ball that drops short, or bounces in to him: a catch and not a shot to stop. On his own he holds it, and with men on top of him he may not. */
  protected gathers(p: Pl, foes: Pl[], sp: number): boolean {
    const b = this.ball, shot = this.shot, crowd = foes.filter(q => q.act === ACT.jump || Math.hypot(q.x - p.x, q.z - p.z) < 1.4).length, held = clamp(DROPS[this.o.level] + (p.at.gk - .75) * .12 - crowd * .13 - this.o.wet * .06, .4, .985); p.noTouch = .4;
    if (this.r.chance(held)) { if (shot) { this.stats[p.side].saves++; this.sheet(p).saves++; this.ended((1 - p.side) as Side, 'saved'); this.ev('save', p.side, p.id, sp); } else this.ev('catch', p.side, p.id, b.y > 2 ? 1 : 0, crowd ? 'contest' : ''); b.vx = b.vy = b.vz = 0; this.give(p); return true; }
    this.lastTouch = p.id; this.pathAge = 99; this.flightKick = false; this.intended = -1; if (this.r.chance(crowd ? .3 : .15)) { b.vx *= .5; b.vz = b.vz * .6 + this.r.normal(1); b.vy = Math.min(b.vy * .5, 0); return false; } // through his hands
    this.shot = null; b.vx = -Math.sign(p.x) * this.r.range(1, 4); b.vz = this.r.normal(2); b.vy = this.r.range(-1, 1.5); this.spilled(p, sp, true, crowd > 0); return false; // it comes down in front of him
  }
  /** How likely he is to hold on to it. */
  protected cleanly(_p: Pl, clean: number, _high: boolean, _contested: boolean) { return clean; }
  /** He got to it first and could not hold it. */
  protected spilled(p: Pl, sp: number, _high: boolean, _contested: boolean) { if (sp > 6) this.ev('bounce', p.side, p.id, 2); }
  markCheck(p: Pl, from: { x: number; z: number }, ko: boolean) {
    if (this.hurl) return; if (this.law.mark) return this.cleanMark(p, from); const s = p.side, u = this.u(s, p.x), L = this.pitch.hl, fu = this.u(s, from.x), kicker = this.lastKick; const koMark = ko && Math.abs(p.x) < L - LINES.l45, adv = !ko && kicker >= 0 && this.prevOwner === kicker && this.pl[kicker].side === s && kicker !== p.id && u >= L - LINES.l20 && fu <= L - LINES.l45;
    if (!koMark && !adv) return; this.ev('mark', s, p.id, adv ? 1 : 0); if (this.mine(p.id) ? adv : adv && brain.markFree(this, p)) { const x = p.x, z = p.z; this.award({ type: 'free', side: s, x: clamp(x, -(L - 13), L - 13), z }, 'Mark', .8); const S = this.next as SetPiece; if (S.side !== s) return; /* it went back for a free to the other side */ S.taker = p.id; S.pen = false; } else { this.immune = p.id; this.immuneT = 1.1; }
  }

  /** Compromise rules: a kick of fifteen metres or more, caught before it is touched or bounces. From a team mate it must have been kicked forward. He may stop and take his free, or play on at once. */
  protected cleanMark(p: Pl, from: { x: number; z: number }) {
    const s = p.side, k = this.lastKick >= 0 ? this.pl[this.lastKick] : null; if (!k || k === p || Math.hypot(p.x - from.x, p.z - from.z) < this.law.mark || (k.side === s && this.u(s, p.x) <= this.u(s, from.x))) return;
    this.ev('mark', s, p.id, 2); this.stats[s].marks++; if (this.drill) return; if (!this.mine(p.id) && !brain.takesMark(this, p)) { this.immune = p.id; this.immuneT = .8; return; }
    const L = this.pitch, x = clamp(p.x, -(L.hl - 6), L.hl - 6), z = p.z; this.award({ type: 'free', side: s, x, z }, 'Mark', .7); if ((this.next as SetPiece).side !== s) return; /* it went back for a free to the other side */ (this.next as SetPiece).taker = p.id; this.go = { p: p.id, side: s, t: 0, x, z, mark: true }; this.owner = p.id;
  }
  /** Compromise rules: the kick-out has to reach the 45 metre line before it bounces or anybody takes it. */
  protected shortKick(x: number, z: number): boolean {
    if (!this.ir || this.koTarget < 0 || this.drill) return false; const s = this.lastKickout, g = -this.dir[s]; if (this.pitch.hl - x * g >= LINES.l45 - .5) return false; this.koTarget = -1; const o = (1 - s) as Side; this.ev('foul', s, s * this.n, 0, 'short'); this.stats[s].frees++; this.award({ type: 'free', side: o, x: g * (this.pitch.hl - LINES.l45), z: clamp(z, -30, 30) }, 'Kick-out short of the 45'); return true;
  }

  // ---------- over the line
  outOfPlay(end: boolean, x: number, y: number, z: number) {
    const L = this.pitch, b = this.ball, lt = this.lastTouch >= 0 ? this.pl[this.lastTouch] : null;
    if (!end) { const side = (lt ? 1 - lt.side : 0) as Side; this.shot = null; this.award({ type: 'sideline', side, x: clamp(x, -L.hl + 1, L.hl - 1), z: Math.sign(z) * (L.hw - .04) /* on the line, not over it */ }, 'Sideline ball', .7); return; }
    const s = Math.sign(x), att = (this.dir[0] === s ? 0 : 1) as Side, def = (1 - att) as Side, sh = this.shot, inPosts = Math.abs(z) < GOAL.half, over = y > GOAL.bar, by = sh && sh.side === att ? sh.by : lt?.side === att ? lt.id : -1;
    if (this.ir) return this.overIr(att, by, s, y, z, lt, sh); const margin = Math.abs(Math.abs(z) - GOAL.half); if (over && sh && sh.side === att && margin < (this.hurl ? .26 : .42) && !sh.fist) { const truth = inPosts, call = this.r.chance(clamp(.62 + margin * 1.1, 0, .95)) ? truth : !truth; if (this.o.hawkeye) { this.hawk = { side: att, by, two: sh.two && !this.twoLost(sh), y, z, end: s, truth, call, t: 0 }; this.phase = 'hawk'; this.pt = -1.4; this.owner = -1; this.ev('hawk', att, by, margin); return; } if (call) return this.scoreIt(att, by, sh.two, false); return this.wide(att, by, s, z); }
    if (inPosts && over) return this.scoreIt(att, by, !!sh && sh.two && !this.twoLost(sh), false);
    if (inPosts && !over) { if (sh?.fist && lt?.id === sh.by) return this.wide(att, by, s, z); if (lt && this.lastKick === lt.id && !sh && !this.flightKick && lt.side === att && !this.hurl) return this.wide(att, by, s, z); return this.scoreIt(att, by, false, true); }
    if (lt && lt.side === def) { if (this.hurl) this.award({ type: '45', side: att, x: s * (L.hl - LINES.l65), z: clamp(z, -L.hw + 2, L.hw - 2) }, "65"); else this.award({ type: '45', side: att, x: s * (L.hl - LINES.l45), z: clamp(z, -L.hw + 2, L.hw - 2) }, "45"); return; }
    this.wide(att, by, s, z, sh); b.rest = false;
  }
  /** Compromise rules: six for a goal, three between the posts, one between a goalpost and a behind post. A ball carried or thrown over by the attack counts for nothing. */
  protected overIr(att: Side, by: number, s: number, y: number, z: number, lt: Pl | null, sh: Shot | null) {
    const a = Math.abs(z), inPosts = a < GOAL.half, over = y > GOAL.bar, def = (1 - att) as Side, off = lt?.side === def, kicked = off || (!!lt && this.lastKick === lt.id && this.hands === 0) || (!!sh && sh.side === att), margin = Math.abs(a - GOAL.half);
    if (over && sh && sh.side === att && margin < .42 && !off) { const call = this.r.chance(clamp(.62 + margin * 1.1, 0, .95)) ? inPosts : !inPosts; if (this.o.hawkeye) { this.hawk = { side: att, by, two: false, y, z, end: s, truth: inPosts, call, t: 0 }; this.phase = 'hawk'; this.pt = -1.4; this.owner = -1; this.ev('hawk', att, by, margin); return; } if (call) return this.scoreIt(att, by, false, false); return this.behindIt(att, by); }
    if (a < BEHIND.z && !kicked) return this.wide(att, by, s, z, null); if (inPosts) return this.scoreIt(att, by, false, !over); if (a < BEHIND.z) return this.behindIt(att, by);
    if (off) return this.award({ type: '45', side: att, x: s * (this.pitch.hl - LINES.l45), z: clamp(z, -this.pitch.hw + 2, this.pitch.hw - 2) }, 'Free from the 45'); this.wide(att, by, s, z, sh);
  }
  protected behindIt(side: Side, by: number) {
    const st = this.stats[side], p = by >= 0 ? this.pl[by] : null; if (this.adv?.side === side) this.adv = null; st.behinds++; this.score[side].p++; if (p && p.side === side) this.sheet(p).behinds++; if (this.shot) this.ended(side, 'behind');
    this.scorers.push({ side, p: p ? p.who.name : 'Rushed', kind: 'behind', min: this.min, half: this.half }); this.ev('behind', side, by, this.shot?.dist ?? 0, this.shot?.set ?? '', by >= 0 && this.shot?.by === by ? this.missOf(this.shot) : undefined); if (p && this.r.chance(.3)) this.start(p, ACT.woe); this.kickOut((1 - side) as Side, 1.1);
  }
  protected mark(p: Pl, x: number, z: number, res: ShotMark['res'], free: boolean, low: boolean) { const s = this.dir[p.side]; this.shots.push({ side: p.side, p: p.who.name, x: Math.round(x * s * 10) / 10, z: Math.round(z * s * 10) / 10, res, free, low, min: this.min, half: this.half }); }
  /** The last shot by this side turned out like this. */
  protected ended(side: Side, res: ShotMark['res']) { const q = this.shots.at(-1); if (q && q.side === side && (q.res === 'short' || (q.res === 'saved' && res !== 'saved'))) q.res = res; }
  twoLost(sh: Shot) { const lt = this.lastTouch; return lt >= 0 && lt !== sh.by && this.pl[lt].side === sh.side; }
  /** The back whose man this is, if a back marks him. */
  private backOn(p: Pl) { const q = this.n === 15 ? this.pl[(1 - p.side) * 15 + brain.MARKS[p.slot]] : null; return q && q.slot > 0 && q.slot < 7 && q.off <= 0 ? this.sheet(q) : null; }
  scoreIt(side: Side, by: number, two: boolean, goal: boolean) {
    if (this.pens?.spots) { if (goal || side !== this.pens.turn) return this.penOver(0); const pts = two ? 2 : 1, q = this.freeSpot(this.pens.log[side].length); if (two) this.score[side].two++; else this.score[side].p++; this.penOver(pts); this.ev(two ? 'two' : 'point', side, by, this.gd(side, q.x, q.z), 'free'); this.start(this.pl[by >= 0 ? by : side * this.n + 13], ACT.joy); return; }
    if (this.pens) { this.penOver(+(goal && side === this.pens.turn)); if (goal && side === this.pens.turn) { this.netT = 1; this.ev('goal', side, by, 0, 'pens'); this.start(this.pl[by >= 0 ? by : side * this.n + 13], ACT.joy); } return; }
    if (this.adv?.side === side) this.adv = null; const sc = this.score[side], st = this.stats[side], p = by >= 0 ? this.pl[by] : null; st.scores++; if (goal && this.law.keeper) this.sheet(this.pl[(1 - side) * this.n]).conceded++; if (p && p.side === side) { const l = this.sheet(p); if (goal) l.goals++; else l.points += two ? 2 : 1; const q = this.shot?.set ? null : this.backOn(p); if (q) { q.let += goal ? 3 : two ? 2 : 1; q.denied = Math.max(0, q.denied - 1); } } if (goal) sc.g++; else if (this.ir) sc.o!++; else if (two) { sc.two++; st.twoHit++; } else sc.p++; if (p) { if (goal) p.goals++; else if (two) p.twos++; else p.points++; }
    const kind = goal ? 'goal' : this.ir ? 'over' : two ? 'two' : 'point'; if (this.shot) this.ended(side, kind); this.scorers.push({ side, p: p ? p.who.name : 'Own score', kind, min: this.min, half: this.half }); this.ev(kind, side, by, this.shot?.dist ?? 0, this.shot?.set ?? ''); this.momentum = clamp(this.momentum + (side ? -1 : 1) * (goal ? .5 : .2), -1, 1);
    if (p && p.side === side) { const big = goal || two || this.r.chance(.25); if (big) this.start(p, ACT.joy); } if (this.law.throwUp && goal && !this.drill) this.centre(5.2); else this.kickOut((1 - side) as Side, goal ? 3.4 : 1.5); if (goal) { this.netT = 1; const g = this.pl[(1 - side) * this.n]; this.start(g, ACT.woe); }
  }
  /** Compromise rules: after a goal the ball is thrown up in the middle again. */
  protected centre(wait: number) { this.phase = 'dead'; this.pt = -wait; this.shot = null; this.go = null; this.set = null; this.held = null; this.owner = -1; this.next = 'throwin'; this.koTarget = -1; this.immune = -1; }
  /** What made a shot from play hard: 1 a man on him, 2 a long way out, 3 a tight angle, 4 nothing, he was only unlucky. Measured over 120 matches: a man close by costs more than anything else does. */
  protected missOf(sh: Shot | null) { if (!sh || sh.set || sh.press === undefined) return undefined; return sh.press >= .35 ? 1 : sh.dist >= FAR[this.o.code] ? 2 : Math.atan2(Math.abs(sh.z), this.pitch.hl - sh.x * this.dir[sh.side]) > .87 ? 3 : 4; }
  wide(att: Side, by: number, s: number, z: number, sh: Shot | null = this.shot) { if (sh) { this.stats[att].wides++; this.ended(att, 'wide'); if (by >= 0) this.sheet(this.pl[by]).wides++; if (by >= 0 && this.r.chance(.5)) this.start(this.pl[by], ACT.woe); } this.ev('wide', att, by, Math.abs(z), sh ? 'shot' : '', this.missOf(sh)); this.kickOut((1 - att) as Side, 1.2); }
  kickOut(side: Side, wait: number) { const s = -this.dir[side]; this.award({ type: 'kickout', side, x: s * (this.pitch.hl - this.law.kickOut), z: 0 }, this.hurl ? 'Puck-out' : 'Kick-out', wait); this.ev('kickout', side); }
  hawkResult() { const h = this.hawk!; this.ev('verdict', h.side, h.by, h.truth ? 1 : 0, h.truth === h.call ? 'stands' : 'overturned'); this.hawk = null; this.phase = 'play'; if (h.truth) this.scoreIt(h.side, h.by, h.two, false); else if (this.law.behinds) this.behindIt(h.side, h.by); else this.wide(h.side, h.by, h.end, h.z); }

  // ---------- rules watched all the time
  laws(dt: number) {
    if (!this.foot || this.tick % 6 || this.drill) return;
    for (const s of [0, 1] as Side[]) { let back = 0, up = 0, offend: Pl | null = null; const men = this.pl.filter(p => p.side === s && p.off <= 0), short = 15 - men.length; for (const p of men) { const u = this.u(s, p.x); if (u < 4) back++; if (u > -4 && p.slot) up++; } const needB = 4 - Math.min(2, short), needU = 3 - Math.min(2, Math.max(0, short - 0)); if (back < needB || up < needU) { this.breach[s] += dt * 6; /* the man named is the one nearest to being on the right side */ for (const p of men) { const u = this.u(s, p.x); if (p.slot && (up < needU ? p.slot >= 9 && u <= -4 && (!offend || u > this.u(s, offend.x)) : p.slot <= 6 && u >= 4 && (!offend || u < this.u(s, offend.x)))) offend = p; } offend ??= men[0]; } else this.breach[s] = 0;
      if (this.breach[s] > (this.o.human[s] ? 7 : .7) /* a person gets a second to put it right */ && this.owner >= 0) { this.breach[s] = 0; const o = (1 - s) as Side; this.ev('foul', s, offend!.id, 0, up < needU ? 'three up' : 'four back'); this.stats[s].frees++; this.award({ type: 'free', side: o, x: this.dir[o] * (this.pitch.hl - (this.o.trial2027 ? LINES.l13 : LINES.l20)), z: 0 }, up < needU ? 'Fewer than three players up' : 'Fewer than four players back'); return; } }
  }

  // ---------- substitutions and the clock
  /** A blow, or a muscle that goes. The odds are per match, so longer halves do not fill the treatment table. */
  knock(p: Pl, odds: number) {
    if (!this.o.injuries || this.half === 1 && this.clock < this.halfSecs * .25 /* nobody wants to lose a man before he has settled */ || this.drill || this.pens || p.hurt || p.off > 0 || !this.r.chance(odds * 3.6 * clamp(240 / this.o.halfSecs, .25, 2) * (p.stam < .4 ? 1.6 : 1))) return; p.hurt = true; this.sheet(p).hurt = true; if (this.owner !== p.id) this.start(p, ACT.fall); this.ev('injury', p.side, p.id);
  }
  /** Hurt men come off as soon as the ball is dead. With nobody left to bring on, they play on. */
  helpOff() { for (const p of this.pl) if (p.hurt && p.off <= 0) this.sub(p.side, p.slot); }
  /** Changes a person has asked for while the ball was in play. They are made when it next goes dead. */
  asked: { s: Side; slot: number; on: number }[] = [];
  ask(s: Side, slot: number, on: number) {
    if (this.phase !== 'play' && this.phase !== 'hawk' && this.phase !== 'throwin') return this.sub(s, slot, on);
    if (this.pl[s * this.n + slot]?.off > 0 || !this.bench[s].includes(on)) return false; this.asked = this.asked.filter(a => a.s !== s || (a.slot !== slot && a.on !== on)); if (this.subsUsed[s] + this.asked.filter(a => a.s === s).length >= this.maxSubs) return false; this.asked.push({ s, slot, on }); return true;
  }
  protected makeAsked() { for (const a of this.asked.splice(0)) this.sub(a.s, a.slot, a.on); }
  maybeSub() { this.makeAsked(); this.helpOff(); if (this.drill || !this.law.rolling && this.half < 2 && this.clock < this.halfSecs * .8) return; this.autoSubs(false); }
  autoSubs(half: boolean) {
    for (const s of [0, 1] as Side[]) { const max = this.maxSubs; if (this.o.boss === s && !this.law.rolling) continue; /* that is the manager's job */ if (this.o.human[s] && !half && !this.law.rolling) { if (this.half < 2) continue; } if (this.subsUsed[s] >= max || !this.bench[s].length) continue; const late = this.half >= 2 ? this.clock / this.halfSecs : 0, need = Math.floor(this.law.rolling ? (this.half - 1 + this.clock / this.halfSecs) * 2.2 : late * 5.4); if (!half && this.subsUsed[s] >= need) continue;
      const tired = this.pl.filter(p => p.side === s && p.slot > 0 && p.off <= 0 && (!p.subOn || this.law.rolling && p.legs < .8) && p.id !== this.hero(s) && p.id !== this.set?.taker).sort((a, b) => a.legs + a.who.ovr * .012 - b.legs - b.who.ovr * .012)[0]; if (!tired || (half && tired.legs > .66) || this.bench[s].every(i => this.panels[s][i].at.gk > .4)) continue; this.sub(s, tired.slot); }
  }
  sub(s: Side, slot: number, with_?: number) {
    const B = this.bench[s], p = this.pl[s * this.n + slot]; if (this.subsUsed[s] >= this.maxSubs || !B.length || p.off > 0) return false; let i = with_ !== undefined ? B.indexOf(with_) : -1; if (i < 0) { const need = (q: Person) => (slot === 0 ? q.at.gk * 3 : slot < 7 ? q.at.tac * 1.5 : slot < 9 ? q.at.str + q.at.sta * .5 : q.at.sho * 1.5) + q.ovr * .01 - (slot && q.at.gk > .4 ? 9 : 0); /* the reserve goalkeeper is kept for goal while anybody else is left */ i = 0; for (let j = 1; j < B.length; j++) if (need(this.panels[s][B[j]]) > need(this.panels[s][B[i]])) i = j; }
    const on = B.splice(i, 1)[0], off = p.who; if (this.law.rolling && !p.hurt) B.push(this.line[s][slot]); /* players come and go in compromise rules */ this.line[s][slot] = on; p.who = this.panels[s][on]; p.at = p.base = this.shaped(p.who, s); p.hurt = false; p.stam = p.legs = 1 - (p.who.tired ?? 0) * .3; p.yellow = 0; p.goals = p.points = p.twos = 0; p.subOn = true; this.subsUsed[s]++;
    // he runs on from the line in front of the dugouts, unless the play is waiting on this very man
    if (slot && this.phase !== 'break' && !this.pens && this.set?.taker !== p.id) Object.assign(p, { x: s ? 11 : -11, z: -this.pitch.hw - 1.1, vx: 0, vz: 0, spd: 0, face: Math.PI / 2, act: 0, t: 0, stun: 0, run: null });
     this.ev('sub', s, p.id, 0, `${p.who.name} for ${off.name}`); return true;
  }
  maybeEnd() {
    const near = (S: SetPiece) => this.gd(S.side, S.x, S.z) < (this.hurl ? 105 : 72) /* nobody waits for a kick that can't score */, inFlight = this.phase === 'play' && this.owner < 0 && this.shot && this.shot.t < 5, waiting = (this.phase === 'dead' && this.next && this.next !== 'throwin' && (this.next.type === 'free' || this.next.type === 'penalty' || this.next.type === '45') && near(this.next) && (this.pt < 0 || !!this.go)) || (this.phase === 'set' && this.set && this.set.type !== 'kickout' && this.set.type !== 'sideline' && near(this.set)), busyShot = this.owner >= 0 && [ACT.shoot, ACT.low, ACT.strike, ACT.punt, ACT.place, ACT.lift, ACT.fist].includes(this.pl[this.owner].act as never) && !this.pl[this.owner].hit;
    if (inFlight || waiting || busyShot || (this.phase === 'dead' && this.pt < 0)) return; this.ev('whistle', 0, -1, 2); this.shot = null; this.set = null; this.owner = -1; this.go = null; const [a, b] = this.score.map(total), lastHalf = this.law.parts === 4 ? this.half >= 4 && this.half % 2 === 0 /* Aussie rules finals: two short periods at a time until somebody wins */ : this.half === 2 || this.half === 4;
    if (this.law.parts === 2 && this.half === 4 && a === b && this.o.extraTime) return this.startPens();
    if (lastHalf && (this.law.parts === 4 && !this.law.extra || a !== b || !this.o.extraTime || this.law.parts === 2 && this.half === 4)) { this.phase = 'full'; this.pt = 0; this.ev('full', a >= b ? 0 : 1); for (const p of this.pl) if (a !== b) this.start(p, (p.side === 0) === a > b ? ACT.joy : ACT.woe); } else { this.phase = 'break'; this.pt = 0; this.ev('half', 0, -1, this.half); }
  }
}
export const teamRating = (id: string, code: Code) => rating(team(id), code);
