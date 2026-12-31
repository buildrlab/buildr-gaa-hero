// Runs a match for the screen: steps the engine (or listens to a friend's), keeps a short memory for replays, and feeds sound and commentary.
import type { Dare } from './dare';
import { Review } from './review';
import * as THREE from 'three';
import type { Match } from '../sim/match';
import { startMatch } from '../afl/match';
import { pitchAt } from '../afl/grounds';
import { LAWS } from '../sim/laws';
import type { FirstTest } from './tests';
import type { Other } from './elsewhere';
import { Rewind } from './rewind';
import type { Tape } from './tape';
import { leadOf, noInput, scoreline, type Ev, type Input, type MatchOpts, type Score, ACT } from '../sim/types';
import { PITCH, STAGE, TRIAL_PITCH, setStage } from '../sim/pitch';
import { firstSteps } from '../sim/basics';
import { drillsFor, Drill } from '../sim/drills';
import { makePanel } from '../sim/people';
import { team } from '../data/teams';
import { ground, homeOf } from '../data/grounds';
import { World, type Assets, type CamMode, type WorldOpts } from '../render/world';
import { HawkView } from '../render/hawk';
import { PN, capture, copyFrame, encode, lerpFrame, newFrame, runOn, type Frame } from './frame';
import { ANTHEM, frontOf, lineCam, lineUp, march, marchCam, PARADE, present } from './lineup';
import { toPitch, type Controls } from './input';
import type { Sound } from '../audio/sound';
import type { Commentary, Talk } from '../audio/commentary';
import type { Net } from '../net/net';
import { Smooth } from '../net/smooth';
import { Lead } from '../net/lead';
import { HandsIn, HandsOut } from '../net/hands';

export type Mode = 'cpu' | 'local' | 'host' | 'guest' | 'demo';
export interface Setup extends Omit<MatchOpts, 'human'> { mode: Mode; /** Whose buttons these are. When two people hand one phone over and back, it is whoever's turn it is. */ mySide: 0 | 1; /** Two people take penalties or frees in turn on one phone. */ turns?: boolean; ground: string; weather: WorldOpts['weather']; /** A cup for the winners. */ trophy?: boolean; /** What the match is, such as a final. */ title?: string; /** A friend's result in the same match, to beat. */ beat?: Dare; /** A drill: goes at it that have failed so far. */ failed?: number; /** The two people, when friends share a computer. */ names?: [string, string]; /** One of two tests, decided on the points of both. The second carries what happened in the first. */ tests?: { first?: FirstTest }; /** In a season: the matches going on at the other grounds. */ others?: Other[]; /** A training drill, by its id. */ drill?: string; /** A challenge, by its id. */ challenge?: string }
/** Part of the field, from the distance up it towards goal and the distance across. */
export const whereabouts = (u: number, z: number) => (Math.abs(z) > 33 && u < 48 ? 'side' : u < -24 ? 'back' : u < 20 ? 'mid' : u < 48 ? 'near' : 'close');
/** How fast a slower match goes. */
export const CALM = .72;
export interface Clip { kind: string; rank: number; title: string; min: number; half: number; score: [Score, Score]; frames: Frame[]; slow: number }
const far = (f: Frame) => Math.min(60, Math.hypot(STAGE.hl - Math.abs(f.ball[0]), f.ball[2]));
interface Back { tally: Map<number, number>; run: { side: number; n: number }; tick: number }
export interface Hooks { event(e: Ev, s: Session): void; ended(s: Session): void; breakTime(s: Session): void; /** Play has started again after a break. */ breakOver?(s: Session): void }

export class Session {
  /** What player 2 is pressing, with two on one computer. */ second: Input = noInput();
  /** When the last goal was shown again. */ private shownAt = -99; match: Match | null = null; world: World; /** Men on each side. */ men = 15; /** A match in an online competition. */ comp = false; /** A match in a friends' cup. */ mates = false; a: Frame; b: Frame; f: Frame; acc = 0; t = 0; seen = 0; paused = false; /** Online, and one of the two has lost the connection: nothing moves until they are back. */ waiting = false; /** Online, and one of the two has paused. */ still = false; /** Came back to a match that was under way, so what has already happened isn't told again. */ late = false; /** The friend's screen has the ground ready. The host waits for that, but not for ever. */ here = false; hereFrom = 0; private told = false; names: [string[], string[]]; panels; intro = 0; replay: null | { i: number; from: number; to: number; cam: number; kind: string; f: Frame; /** The recording: the rolling one, or a clip kept for the highlights. */ src: Frame[]; /** The frame at which the shot is struck, and how fast to play up to it and from it. */ struck: number; pace: [number, number] } = null; wantReplay: null | { at: number; from: number; kind: string } = null; ring: Frame[] = []; ringN = 0; ringT = 0; hawk: HawkView | null = null; hawkT = 0; shotAt = 0; queue: Frame[] = []; clock = -1; private smooth: Smooth | null = null; /** What a friend's screen keeps in hand, in seconds, when they have said. */ held = 0; stopped = false; mine: Input = noInput(); /** What the friend who joined is pressing. */ hands = new HandsIn(); friend: Input = noInput(); private mineOut = new HandsOut(); friendAt = 0; replays = true; /** In a career, quiet spells are skipped without being asked. */ skips = false; ended = false; /** Added to the tally between two friends. */ tallied = false; inBreak = false; netT = 0; slow = 0; statsF: Frame | null = null; seats: (0 | 1)[]; talk: Talk; lineKey = ''; bot: { read(m: Match): Input } | null = null; // tests can hand the controls to a script
  constructor(public s: Setup, A: Assets, public ctl: Controls, public snd: Sound, public com: Commentary, public hooks: Hooks, public net: Net | null, quality: 0 | 1 | 2) {
    this.men = LAWS[s.code].men; [this.a, this.b, this.f] = [0, 1, 2].map(() => newFrame(this.men)); const oval = pitchAt(ground(s.ground)); setStage(s.code === 'afl' && oval ? oval : s.code === 'football' && s.trial2027 ? TRIAL_PITCH : PITCH); const human: [boolean, boolean] = s.mode === 'demo' || s.boss !== undefined ? [false, false] : (s.mode === 'cpu' || s.pair !== undefined) && !s.turns ? [s.mySide === 0, s.mySide === 1] : [true, true]; this.seats = s.pair === 1 ? [1, 0] /* the first person first */ : s.mode === 'local' || s.pair === 0 ? [0, 1] : [s.mySide]; this.panels = [s.squads?.[0] ?? makePanel(s.home, s.code), s.squads?.[1] ?? makePanel(s.away, s.code)]; if (s.mode !== 'guest') this.match = startMatch({ ...s, human, ...(s.code === 'afl' && oval ? { pitch: oval } : {}) }); if (this.match && s.drill) this.match.drill = new Drill(this.match, [...firstSteps(s.code), ...drillsFor(s.code)].find(d => d.id === s.drill)!, s.failed); this.names = [0, 1].map(k => this.panels[k].slice(0, this.men).map(p => p.name)) as [string[], string[]]; this.world = new World(A, { home: s.home, away: s.away, ground: s.ground, weather: s.weather, code: s.code, quality, names: [this.names[0].slice(), this.names[1].slice()], ...(s.code === 'afl' ? { nums: this.panels.map(P => P.slice(0, 18).map(p => p.num)) as [number[], number[]] } : {}), seed: s.seed, wind: s.wind, training: !!s.drill }); if (s.mode !== 'demo' && s.boss === undefined) this.world.duet = s.pair !== undefined && !this.two; this.world.mine = s.pair === undefined ? this.seats : this.two ? [s.pair, s.pair] : [s.pair] /* online each has a picture of his own */; this.world.mates = s.pair !== undefined; for (let i = 0; i < 330; i++) this.ring.push(newFrame(this.men));
    if (this.match) { capture(this.match, this.a, true); copyFrame(this.a, this.b); copyFrame(this.a, this.f); } snd.code = s.code; snd.rain(s.weather === 'rain'); const G = ground(s.ground), T = [team(s.home), team(s.away)];
    this.talk = { name: i => this.who(i), last: i => { const s = (k: number) => this.who(k).split(' ').slice(1).join(' '), l = s(i); for (let k = 0; k < this.men * 2; k++) if (k !== i && s(k) === l) return this.who(i); return l || this.who(i); }, /* the whole name when two men on the field share a surname */ county: k => T[k].name, score: () => { const m = this.b.m; return `${T[0].name} ${say(m.score[0])}, ${T[1].name} ${say(m.score[1])}`; }, lead: () => leadOf(this.b.m), totals: () => { const m = this.b.m; return [m.score[0], m.score[1]]; }, ir: s.code === 'rules', afl: s.code === 'afl', men: this.men, min: () => this.b.m?.min ?? 0, half: () => this.b.m?.half ?? 1, ground: G.name, hurl: s.code === 'hurling', num: i => this.num(i), title: s.title ?? '', cup: !!s.trophy, rain: s.weather === 'rain', taken: !!s.from, stats: () => this.match?.stats ?? this.b.m?.stats ?? this.statsF?.m?.stats ?? null, scorers: () => [...this.com.tally].sort((x, y) => y[1] - x[1]), where: i => { const P = this.f.p, x = P[i * PN], z = P[i * PN + 1], u = x * (this.b.m?.dir[i < this.men ? 0 : 1] ?? 1); return whereabouts(u, z); } };
    com.snd = snd; if (s.mode !== 'demo' && !s.drill) { com.fresh(this.talk); const own = s.ground === homeOf(T[0], s.code) || T[0].ground === s.ground, theirs = homeOf(T[1], s.code) === s.ground; snd.fans.meet(T[0].name, T[1].name, { size: Math.max(.35, Math.min(1, .45 + Math.log10(G.cap / 3000) * .4)), share: G.id === 'croke' || s.trophy ? .5 : own && !theirs ? .68 : theirs && !own ? .32 : .5, big: !!s.trophy || G.id === 'croke', parade: this.parades }); }
  }
  who(i: number) { const s = i < this.men ? 0 : 1, l = this.b.m?.line?.[s]; return this.panels[s][l ? l[i % this.men] : i % this.men]?.name ?? ''; }
  num(i: number) { return this.s.code === 'afl' ? this.ovr(i)?.num ?? 0 : (this.b.m?.line?.[i < this.men ? 0 : 1]?.[i % this.men] ?? i % this.men) + 1; }
  ovr(i: number) { const s = i < this.men ? 0 : 1, l = this.b.m?.line?.[s]; return this.panels[s][l ? l[i % this.men] : i % this.men]; }
  get focus(): 0 | 1 { return this.s.mode === 'cpu' || this.s.mode === 'host' || this.s.mode === 'guest' ? this.s.mySide : this.f.m?.poss ?? 0; }
  /** How far up the field the picture looks in the drills about kicking, so that what you aim at is in it. */
  private static AHEAD: Record<string, number> = { kick: 12, mark: 12, point: 11, two: 11, goal: 14, running: 11, snap: 8, dive: 8, step: 7, go: 7 };
  setCam(m: CamMode) { if (m !== this.world.mode) this.world.turned(); this.world.mode = m; }

  /** Which way is "up" for this seat right now. */
  /** Its figures have gone into the record of how the person is getting on. */
  noted = false; lately = '';
  /** Which way the stick or the arrows are being pushed on the screen, by whoever has the controls: across and down. */
  pushed(): [number, number] { const { behind, dir } = this.view(this.s.mySide), i = this.mine; return behind ? [i.z * dir, -i.x * dir] : [i.x, i.z]; }
  /** Two people on this one computer, against each other or together. */
  get two() { return this.s.mode === 'local' || this.s.mode === 'cpu' && this.s.pair !== undefined; }
  /** The friend beside him has gone, and he has the team to himself. */
  alone() { if (this.s.pair === undefined) return; this.s.pair = undefined; this.seats = this.world.mine = [this.s.mySide]; this.world.mates = this.world.duet = false; }
  private view(side: 0 | 1) { const m = this.f.m, S = m?.set, shot = !!(S && S.shot && (S.side === side || S.type === 'penalty' || m!.pens)), ko = this.world.koT > 0; return { behind: shot || ko || this.world.mode === 'behind', dir: ko ? this.world.koDir : shot ? m.dir[S!.side] : this.world.mode === 'behind' ? m?.dir[this.focus] ?? 1 : m?.dir[side] ?? 1 }; /* the camera stands behind whoever is taking it, also when you are the goalkeeper */ }
  private input(seat: 0 | 1, side: 0 | 1, slot = side): Input { const raw = this.ctl.read(seat, this.two, !!this.s.simple?.[slot]), { behind, dir } = this.view(side); return toPitch(raw, behind, dir); }

  update(dt: number) {
    this.world.drilling = !!this.s.drill; this.world.ahead = Session.AHEAD[this.s.drill ?? ''] ?? 0; this.world.room = ['hand', 'quick'].includes(this.s.drill ?? '') ? 7.6 : 0; this.world.find = ['kick', 'mark'].includes(this.s.drill ?? '') && this.match?.drill?.state === 'live' ? this.match.drill.want : -1;
    this.t += dt; this.com.tick(dt); if (this.stopped) return; const M = this.match; if (M?.drill) this.com.coach(M.drill);
    if (this.review) return; if (this.replay) { this.playReplay(dt); return; }
    if (this.intro > 0) { this.intro -= dt; if (this.intro <= 0) { this.world.override = null; this.world.snap(this.f, this.focus); } }
    if (this.s.turns && M?.pens && !M.pens.pending && this.s.mySide !== M.pens.turn) { this.s.mySide = M.pens.turn; this.seats = this.world.mine = [M.pens.turn]; }
    const holding = this.paused || this.waiting || this.still || this.awaited || this.intro > 0 || !this.world.ready /* the ground is still being got ready */; if (!holding) { this.mine = this.bot && M ? this.bot.read(M) : this.input(0, this.s.mode === 'local' ? 0 : this.s.mySide); }
    if (M) {
      if (!holding || this.s.mode === 'host' && !this.waiting && !this.still && !this.awaited) {
        const slow = this.slow > 0 ? .45 : 1; this.slow -= dt; this.hurry(dt); const quick = this.speed * (this.ahead ? 5 : this.rush ? 3 : this.calm && this.speed === 1 && this.s.boss === undefined && (this.s.mode === 'cpu' || this.s.mode === 'local') ? CALM : 1); this.lookAhead(dt); this.acc += Math.min(dt, .1) * slow * quick; const inp: [Input, Input] = this.s.mode === 'local' ? [this.mine, this.second = this.input(1, 1)] : this.two && this.s.pair === 0 ? [this.mine, this.second = this.input(1, 0, 1)] : this.two && this.s.pair === 1 ? [this.second = this.input(1, 1, 0), this.mine] : this.s.mode === 'host' ? (this.s.mySide === 0 ? [this.mine, noInput()] : [noInput(), this.mine]) : this.s.mySide === 0 ? [this.mine, noInput()] : [noInput(), this.mine];
        if (this.s.mode === 'host') M.delay[1 - this.s.mySide] = this.net ? Math.min(.6, this.net.rtt / 1000 + (this.held || (this.net.relayed ? .19 : .09)) /* what his screen keeps in hand to run smoothly */) : 0;
        if (this.intro > 0) this.acc = 0; let n = 0; while (this.acc >= 1 / 60 && n++ < 8 * quick) { this.acc -= 1 / 60; copyFrame(this.b, this.a); if (this.s.mode === 'host') inp[1 - this.s.mySide] = this.friendIn(); M.step(inp); if (this.canTake) this.rewind!.note(this.tapeOf()); if (this.ahead && this.nearNow()) this.stopAhead(); capture(M, this.b, M.tick % 30 === 0 || M.phase === 'break' || M.phase === 'full'); if (this.b.m.stats) this.statsF = { ...this.b }; this.events(M.evs.filter(e => e.n > this.seen)); if (M.tick % 2 === 0) this.remember(this.b); if (this.net?.host && M.tick % 2 === 0) { this.b.evs = M.evs.slice(-14); this.net.frame(encode(this.b)); } }
        if (n >= 8 * quick) this.acc = 0;
      } else if ((this.awaited || this.still) && this.net && (this.netT += dt) > .2) { this.netT = 0; this.b.evs = []; this.net.frame(encode(this.b)); /* a still picture: their ground only begins to load once there is something to show */ }
      lerpFrame(this.a, this.b, Math.min(1, this.acc * 60), this.f);
    } else this.guest(dt, holding);
    if (this.lining && this.b.m) { const C: [number, number] = [this.captain(0), this.captain(1)], t = PARADE + ANTHEM - this.intro; if (t < PARADE) { march(this.f, this.men, C, t); this.world.parade({ x: frontOf(t), z: 0, t }, this.paused ? 0 : dt); this.marched = true; const beat = Math.floor(t * 4); if (beat !== this.beat && !this.paused) { this.beat = beat; this.snd.fans.drum(0, beat % 8 === 0 ? .9 : beat % 2 ? .28 : .55); } } else { lineUp(this.f, this.men, C); this.offParade(); } } else this.offParade();
    if (this.b.m) { const ph = this.b.m.phase; if (ph === 'break' && !this.inBreak) { this.inBreak = true; this.hooks.breakTime(this); } if (ph !== 'break' && this.inBreak) { this.inBreak = false; this.hooks.breakOver?.(this); } if (ph === 'full' && !this.ended) { this.ended = true; this.hooks.ended(this); } const lk = JSON.stringify(this.b.m.line); if (lk !== this.lineKey) { if (this.lineKey) this.world.setLine([0, 1].map(s => this.b.m.line[s].map(i => this.panels[s][i].name)) as [string[], string[]], this.b.m.line.map((l, s) => l.map(i => (this.s.code === 'afl' ? this.panels[s][i].num : i + 1))) as [number[], number[]], this.b.m.phase !== 'break' && this.b.m.phase !== 'full' && !this.replay); this.lineKey = lk; } }
    if (this.wantReplay && this.t > this.wantReplay.at) { const w = this.wantReplay; this.wantReplay = null; if (this.replays && !this.paused && this.s.mode !== 'host' && this.s.mode !== 'guest') this.startReplay(w.from, w.kind); }
    this.crowd(dt);
  }
  /** Nothing for the person to do until the ball is back in play, against the computer. */
  get idle() { const m = this.b.m, S = m?.set; return this.s.mode === 'cpu' && !this.s.drill && this.s.boss === undefined && !!m && !m.go && (m.phase === 'dead' || m.phase === 'hawk' || !!S && S.side !== this.s.mySide && S.type !== 'penalty' || m.phase === 'throwin' && this.s.code === 'afl' && !m.stop?.up); }
  /** The pass button hurries a wait along, until there is something to do again. */
  rush = false; private idleT = 0; get dull() { return this.idle && !this.rush && this.idleT > 1.2; } private wasHand = false;
  private hurry(dt: number) { const hand = this.mine.hand; if (!this.idle) { this.rush = false; this.idleT = 0; } else if ((this.idleT += dt) > .5 && hand && !this.wasHand) this.rush = true; this.wasHand = hand; }
  /** In a career: the match runs on, with the computer minding his place, until the play comes near him again. */
  ahead = false; private aheadT = 0; private seenKey = false; /** Counts the times it has brought him back into play. */ backs = 0;
  private get him() { const M = this.match, h = this.s.hero; return M && h && this.s.mode === 'cpu' && !this.s.drill && this.men > 0 && M.half > 0 && !M.pens ? M.hero(h.side) : -1; }
  /** Whether there is something for him to do: the ball in his hands, coming to him or close by, or a ball that is his to take. */
  private nearNow(room = 0) {
    const M = this.match!, i = this.him; if (i < 0 || M.phase === 'break' || M.phase === 'full' || M.phase === 'throwin') return true; const p = M.pl[i], S = M.set, b = M.ball; if (M.owner === i || S?.taker === i || M.owner < 0 && M.intended === i) return true; if (M.phase !== 'play') return false;
    const keeper = !p.slot && M.law.keeper, far = Math.hypot(b.x + b.vx * (M.owner < 0 ? .8 : 0) - p.x, b.z + b.vz * (M.owner < 0 ? .8 : 0) - p.z); return far < (keeper ? M.poss === p.side && M.owner >= 0 ? 12 : 38 : 24) + room;
  }
  /** Offered while the play is well away from him. */
  get canAhead() { return !this.ahead && !this.paused && !this.replay && !this.hawk && this.intro <= 0 && this.him >= 0 && this.match!.phase !== 'hawk' && !this.nearNow(9); }
  private quietT = 0;
  goAhead() { if (!this.canAhead) return false; this.ahead = true; this.aheadT = 0; this.seenKey = true; return true; }
  stopAhead(near = true) { if (!this.ahead) return; this.ahead = false; this.quietT = 0; if (near) this.backs++; this.acc = 0; if (this.match) this.match.o.minded = false; }
  private lookAhead(dt: number) { const M = this.match; if (!M || !this.s.hero) return; if (!this.ahead) { const i = this.mine, busy = i.hand || i.shoot || i.kick || i.low || i.act || Math.hypot(i.x, i.z) > .3; this.quietT = this.skips && !busy && this.canAhead ? this.quietT + dt : 0; if (this.quietT > 2) this.goAhead(); /* not while he is still steering */ } else { const i = this.mine, any = i.hand || i.shoot || i.kick || i.low || i.act || Math.hypot(i.x, i.z) > .5; this.aheadT += dt; if (!any) this.seenKey = false; if (any && !this.seenKey || this.him < 0) this.stopAhead(this.him < 0 || !!this.nearNow(9)); else if (this.aheadT > 14) { if (this.skips) this.aheadT = 0; else this.stopAhead(false); } } M.o.minded = this.ahead; }
  /** The sheets as they stand now: who is on, who is on the bench, and what each man has done. */
  sheetsNow() { if (this.match) { const f = newFrame(this.men); capture(this.match, f, true); this.statsF = f; } return this.statsF?.m; }
  /** The first half goes by quickly, with both sides thinking for themselves, while a career man watches from the bench. Call until it returns true. */
  watchHalf(ms = 14) {
    const M = this.match!, was = M.o.human, t = performance.now(); this.intro = 0; this.world.override = null; M.o.human = [false, false]; while (M.half === 1 && M.phase !== 'break' && performance.now() - t < ms) M.step(); M.o.human = was;
    capture(M, this.b, true); copyFrame(this.b, this.a); copyFrame(this.b, this.f); this.statsF = this.b; this.seen = M.evN; this.acc = 0; return M.phase === 'break';
  }
  /** Back to where a match was left, by playing it through again. Call until it returns true. The last seconds are kept for replays. */
  rebuild(run: Generator<void>, left: () => number, ms = 30) {
    const M = this.match!, t = performance.now(); this.intro = 0; this.world.override = null; this.acc = 0;
    for (;;) { if (run.next().done) break; for (const e of M.evs) if (e.n > this.seen) { this.seen = e.n; this.com.recall(e); } if (M.tick % 2 === 0 && left() < 660) { capture(M, this.b, false); this.remember(this.b); } if (M.tick % 60 === 0 && performance.now() - t > ms) return false; }
    capture(M, this.b, true); copyFrame(this.b, this.a); copyFrame(this.b, this.f); this.statsF = { ...this.b }; this.seen = M.evN; const L = this.b.m.line; this.world.setLine([0, 1].map(s => L[s].map(i => this.panels[s][i].name)) as [string[], string[]], L.map((l, s) => l.map(i => (this.s.code === 'afl' ? this.panels[s][i].num : i + 1))) as [number[], number[]]); this.lineKey = JSON.stringify(L); this.world.snap(this.f, this.focus); return true;
  }
  // ---------- "Take that back": on easy and medium against the computer, three times a match
  takes = 3; private rewind: Rewind<Back> | null = null; /** The recording of the match, which has to go back with it. */ tapeOf: () => Tape | null = () => null;
  private get canTake() { const s = this.s, M = this.match; if (!M || s.mode !== 'cpu' || s.drill || s.practice || s.turns || s.shootout || s.frees || s.challenge || s.boss !== undefined || this.takes < 1 || M.o.level !== 'easy' && M.o.level !== 'medium') return false; this.rewind ??= new Rewind<Back>(M, () => ({ tally: new Map(this.com.tally), run: { ...this.com.run }, tick: M.tick })); return true; }
  get canBack() { return this.canTake && !this.ended && !this.inBreak && this.rewind!.ready; }
  /** Puts the match back a few seconds, and lets it start again slowly while the person finds their feet. */
  takeBack(): boolean {
    if (!this.canBack) return false; const M = this.match!, X = this.rewind!.back(this.tapeOf()); if (!X) return false; this.takes--; this.stopAhead(false); this.com.stop(); this.com.tally = new Map(X.tally); this.com.run = { ...X.run }; this.hawk?.dispose(); this.hawk = null; this.hawkT = 0; this.replay = this.wantReplay = null; this.review = null; this.rush = false; this.clips = this.clips.filter(c => c.frames[c.frames.length - 1].m.tick <= X.tick); this.keeping = []; this.ringN = this.shotAt = 0; this.acc = 0;
    capture(M, this.b, true); copyFrame(this.b, this.a); copyFrame(this.b, this.f); this.statsF = { ...this.b }; this.seen = M.evN; this.world.override = null; this.world.tp.length = 0; this.world.joyH = this.world.joyA = 0; this.world.snap(this.f, this.focus); this.slow = 2.2; return true;
  }
  /** The friend is still loading, and the match can't start without them. */
  get awaited() { return this.s.mode === 'host' && !this.here && this.t - this.hereFrom < 20; }
  private friendIn(): Input { const i = this.hands.read(); if (!i || this.t - this.friendAt >= 1.2) return this.friend = noInput(); const l = Math.max(1, Math.hypot(i[0], i[1])); return this.friend = { x: i[0] / l, z: i[1] / l, sprint: !!i[2], hand: !!i[3], kick: !!i[4], shoot: !!i[5], low: !!i[6], act: !!i[7] }; }
  private pressed = '';
  /** Listening to the host: play their frames a fraction late so the motion stays smooth. */
  private guest(dt: number, holding: boolean) {
    if (!this.told && this.world.ready && this.net?.open) { this.told = true; this.net.send({ t: 'here' }); } this.netT += dt; if (this.netT > 1 / 40 && this.net) { const i = holding ? noInput() : this.mine, v = [+i.x.toFixed(2), +i.z.toFixed(2), +i.sprint, +i.hand, +i.kick, +i.shoot, +i.low, +i.act], key = v.slice(2).join(''); if (key !== this.pressed || this.netT >= this.net.beat) { this.netT = 0; this.pressed = key; this.net.send({ t: 'in', e: this.mineOut.look(v, performance.now()), h: +(this.smooth?.hold ?? 0).toFixed(2) }); } }
    const Q = this.queue; if (!Q.length) return; this.clock = (this.smooth ??= this.evened()).tick(dt, performance.now() / 1000); while (Q.length > 2 && Q[1].time <= this.clock) Q.shift(); const A = Q[0], B = Q[1] ?? Q[0], k = B === A ? 1 : Math.max(0, Math.min(1, (this.clock - A.time) / (B.time - A.time || 1))); if (this.b !== B) { copyFrame(this.b, this.a); this.b = B; if (B.m.stats) this.statsF = B; } if (this.clock > B.time) runOn(B, this.clock - B.time, this.f); else lerpFrame(A, B, k, this.f); this.leadHim(dt, holding); this.events(B.evs.filter(e => e.n > this.seen)); this.ringT += dt; if (this.ringT > 1 / 30) { this.ringT = 0; this.remember(this.f); }
  }
  private lead = new Lead();
  /** His own man, and the ball in his hands, answer the stick before the news of it has been to the host and back. */
  private leadHim(dt: number, holding: boolean) {
    const f = this.f, m = f.m, id = m.hud?.[this.s.pair !== undefined ? 0 : this.s.mySide]?.active ?? -1, o = id * PN; if (id < 0) { this.lead.tick(dt, noInput(), false, .1, -1, false); return; } const own = m.owner === id, free = !holding && m.phase === 'play' && f.p[o + 6] === ACT.none && f.p[o + 2] < .05 && !f.p[o + 11] && m.held?.c !== id && m.held?.d !== id && !m.ruck?.includes(id);
    const L = this.lead; L.tick(dt, holding ? noInput() : this.mine, !!this.s.simple?.[this.s.pair !== undefined ? 0 : this.s.mySide], (this.net?.rtt ?? 0) / 1000 + (this.smooth?.hold ?? 0), id, free); f.p[o] += L.x; f.p[o + 1] += L.z; f.p[o + 3] += L.vx; f.p[o + 4] += L.vz; if (own) { f.ball[0] += L.x; f.ball[2] += L.z; }
  }
  private evened() { return new Smooth(this.net?.relayed ? .17 : .09); }
  receive(f: Frame) { const Q = this.queue; if (f.m && this.s.pair !== undefined) f.m.hud = [f.m.hud[1], f.m.hud[0]]; /* on his own screen each is the first */ if (this.late && f.m) { this.late = false; for (const e of f.evs) this.seen = Math.max(this.seen, e.n); } if (Q.length && f.time <= Q[Q.length - 1].time) { if (f.m.tick < 5 || Q[Q.length - 1].time - f.time > 5) Q.length = 0; else return; } Q.push(f); (this.smooth ??= this.evened()).arrive(f.time, performance.now() / 1000); if (Q.length > 40) Q.splice(0, 20); }
  private events(evs: Ev[]) {
    if (evs.length) { const b = this.world.ball.position; this.snd.ear = { pan: Math.max(-1, Math.min(1, b.clone().project(this.world.cam).x)) || 0, far: b.distanceTo(this.world.cam.position) }; }
    for (const e of evs) { this.seen = Math.max(this.seen, e.n); this.snd.event(e); if (this.s.mode !== 'demo' && !this.s.drill) { this.com.event(e, this.talk); this.snd.fans.event(e); } const W = this.world, m = this.b.m; this.keep(e);
      const cheer = (s: number, v: number) => { if (s === 0) W.joyH = Math.max(W.joyH, v); else W.joyA = Math.max(W.joyA, v); }; if (e.type === 'goal') { cheer(e.side, 1.5); W.signal(m.dir[e.side], 'goal'); W.shake = .25; /* in Aussie rules, where the goals keep coming, only now and then */ if (!m.pens && !this.s.drill && (this.s.code !== 'afl' || this.t - this.shownAt > 100)) { this.shownAt = this.t; this.wantReplay = { at: this.t + 2.6, from: 3.4, kind: 'goal' }; } this.snd.fans.erupt(); } else if (e.type === 'two') { cheer(e.side, 1.1); W.signal(m.dir[e.side], 'two'); if (this.half2() && !this.s.drill) this.wantReplay = { at: this.t + 1.1, from: 3.2, kind: 'two' }; } else if (e.type === 'point') { const cut = e.s === 'sideline'; /* a sideline cut over the bar brings the house down */ cheer(e.side, cut ? 1.1 : .65); W.signal(m.dir[e.side], 'point'); if (cut && !this.s.drill) this.wantReplay = { at: this.t + 1.1, from: 3.2, kind: 'two' }; } else if (e.type === 'over') { cheer(e.side, .8); W.signal(m.dir[e.side], 'over'); if (Math.random() < .2 && !this.s.drill) this.wantReplay = { at: this.t + 1.1, from: 3.2, kind: 'over' }; } else if (e.type === 'behind') W.signal(m.dir[e.side], 'behind'); else if (e.type === 'wide') { if (e.s === 'shot') W.signal(m.dir[e.side], 'wide'); } else if (e.type === '45') W.signal(m.dir[e.side], '45'); else if (e.type === 'injury') W.treat(e.p); else if (e.type === 'full') { const d = leadOf(m); cheer(d >= 0 ? 0 : 1, 2); } else if (e.type === 'shot') this.shotAt = this.ringN; else if (e.type === 'save' || e.type === 'penalty') cheer(e.side, .7);
      if (e.type === 'hawk') this.startHawk(); if (e.type === 'verdict') { this.hawk?.dispose(); this.hawk = null; if (e.v === 0 && this.s.code !== 'rules') W.signal(m.dir[e.side], 'wide'); } this.hooks.event(e, this); }
  }
  private half2() { return Math.random() < .5; }
  private remember(f: Frame) { const r = this.ring[this.ringN % this.ring.length]; copyFrame(f, r); this.ringN++; if (this.keeping.length) this.cutClips(); }
  // No replay when little is recorded, as for a friend who has just joined.
  private startReplay(back: number, kind: string) { const to = this.ringN - 1 - (kind === 'goal' ? 42 : 0), n = Math.round((back + .4) * 30); const from = Math.max(0, this.ringN - this.ring.length + 2, this.shotAt - 34, to - n); if (to - from < 12) return; this.replay = { i: from, from, to, cam: Math.floor(Math.random() * 3), kind, f: newFrame(this.men), src: this.ring, struck: this.shotAt, pace: [.5, .5] }; copyFrame(this.ring[from % this.ring.length], this.replay.f); this.snd.ambience(.2, 1); this.world.tp.length = 0; }
  /** Who the person is playing as in a career, or -1 while he is off the field. */
  hero() { const H = this.s.hero; if (!H) return -1; for (let i = H.side * this.men; i < (H.side + 1) * this.men; i++) if (this.who(i) === H.name && this.f.p[i * PN + 11] < .5) return i; return -1; }
  /** After the final whistle: straight on to the result. */ onward: (() => void) | null = null;
  skip() { if (this.reel) { this.clip(this.reel.k + 1); return true; } if (this.replay) { this.replay = null; this.replayAt = ''; this.world.override = null; this.world.tp.length = 0; this.world.snap(this.f, this.focus); return true; } if (this.intro > 0) { this.intro = .01; return true; } if (this.onward) { this.onward(); return true; } return false; }
  private playReplay(dt: number) { const r = this.replay!; r.i += dt * 30 * r.pace[r.i < r.struck ? 0 : 1]; if (r.i >= r.to) { this.skip(); return; } const L = r.src.length, a = r.src[Math.floor(r.i) % L], b = r.src[(Math.floor(r.i) + 1) % L]; lerpFrame(a, b, r.i % 1, r.f); }
  /** Watching the last seconds again from the pause menu. */
  review: Review | null = null; /** What the person last called in from the sideline: -1 sit back, 0 the plan, 1 push up. */ word: -1 | 0 | 1 = 0; /** How fast a managed match goes by. */ speed = 1; /** Everything on the pitch goes slower, for somebody who wants more time to think. Never online, where the two must keep step. */ calm = false;
  get canReview() { return !this.net && !this.replay && !this.hawk && this.ringN > 60; }
  startReview() { const L = this.ring.length, from = Math.max(0, this.ringN - L + 2), l: Frame[] = []; for (let i = from; i < this.ringN; i++) { const f = newFrame(this.men); copyFrame(this.ring[i % L], f); l.push(f); } this.world.tp.length = 0; return this.review = new Review(l, this.men, Math.sign(this.f.ball[0]) || 1); }
  endReview() { if (!this.review) return; this.review = null; this.world.override = null; this.world.tp.length = 0; this.world.snap(this.f, this.focus); }
  // ---------- highlights: the best moments are copied out of the rolling recording as they happen
  clips: Clip[] = []; private keeping: (Clip & { at: number })[] = []; reel: null | { list: Clip[]; k: number; done: () => void } = null;
  private keep(e: Ev) {
    const m = this.b.m; if (this.s.mode === 'demo' || this.s.drill || this.s.practice || m.pens) return; const rank = e.type === 'goal' ? 5 : e.type === 'two' ? 3.5 : e.type === 'save' ? 3 : e.type === 'point' && e.s === 'sideline' ? 3.2 : e.type === 'point' || e.type === 'over' ? 1 + (this.shotAt > 0 ? far(this.ring[this.shotAt % this.ring.length]) / 100 : 0) : 0; if (!rank) return;
    if (e.type === 'goal') this.keeping = this.keeping.filter(c => c.kind !== 'save'); // saved, and then put away: the goal tells the story
    const what = e.type === 'goal' ? 'Goal' : e.type === 'two' ? 'Two-pointer' : e.type === 'save' ? 'Save' : e.type === 'over' ? 'Over' : 'Point'; this.keeping.push({ at: this.ringN + (e.type === 'save' ? 34 : 44), kind: e.type, rank, title: `${what}, ${this.who(e.p)}`, min: m.min, half: m.half, score: m.score.map(s => ({ ...s })) as Clip['score'], frames: [], slow: this.shotAt });
  }
  private cutClips() {
    for (const c of this.keeping) if (this.ringN >= c.at) { const L = this.ring.length, shot = Math.max(c.slow, this.ringN - 200), from = Math.max(0, this.ringN - L + 2, shot - 66); if (this.ringN - from < 30) continue; c.frames = []; for (let i = from; i < this.ringN; i++) { const f = newFrame(this.men); copyFrame(this.ring[i % L], f); c.frames.push(f); } c.slow = Math.max(0, shot - from - 6); this.clips.push(c); if (this.clips.length > 9) this.clips.splice(this.clips.indexOf(this.clips.reduce((a, b) => (b.rank < a.rank ? b : a))), 1); }
    this.keeping = this.keeping.filter(c => this.ringN < c.at);
  }
  /** Plays the kept clips one after another, then calls back. */
  highlights(done: () => void) { this.reel = { list: this.clips.slice(), k: -1, done }; this.clip(0); }
  clip(k: number) {
    const R = this.reel; if (!R) return; const c = R.list[k]; this.world.tp.length = 0; if (!c) { this.reel = null; this.replay = null; this.world.override = null; this.world.snap(this.f, this.focus); R.done(); return; }
    R.k = k; this.replay = { i: 0, from: 0, to: c.frames.length - 2, cam: c.kind === 'goal' ? k % 3 : 1 + (k % 2), kind: c.kind, f: newFrame(this.men), src: c.frames, struck: c.slow, pace: [1, c.kind === 'point' || c.kind === 'over' ? .9 : .5] }; copyFrame(c.frames[0], this.replay.f); this.world.eye.y = 400; // far off, so that the camera cuts instead of gliding
  }
  private startHawk() { const h = this.b.m.hawk; if (!h) return; const p: THREE.Vector3[] = [], n = Math.min(this.ring.length - 2, this.ringN, Math.max(8, this.ringN - this.shotAt)); for (let i = this.ringN - n; i < this.ringN; i++) { const f = this.ring[i % this.ring.length]; if (f.m && f.m.owner < 0) p.push(new THREE.Vector3(f.ball[0], f.ball[1], f.ball[2])); } this.hawk?.dispose(); this.hawk = new HawkView(p, { ...h, hurl: this.s.code === 'hurling', rules: this.s.code === 'rules' }); this.hawkT = -1.2; }
  /** How loud and restless the crowd should be. */
  private crowd(dt: number) {
    const m = this.f.m; if (!m) return; if (this.s.mode !== 'demo' && !this.s.drill) { const live = !this.paused && !this.replay && this.hawkT <= 0 && this.intro <= 0 && m.phase === 'play'; this.snd.fans.tick(this.paused ? 0 : dt, live); if (!this.paused) this.snd.fans.watch(m); }
    if (!this.paused) { if (this.s.mode === 'demo' || this.s.drill) this.snd.ambience(.12, dt); else this.snd.fans.feel(m, this.f.ball[0], dt); } this.world.stadium.flagU.uWind.value = 1;
  }

  draw(R: THREE.WebGLRenderer, dt: number, aspect: number) {
    if (this.hawk) { this.hawkT += dt * (this.rush ? 3 : 1); if (this.hawkT > 0) { this.hawk.render(R, this.hawkT, aspect); return; } } const W = this.world; if (this.review) { const r = this.review, lived = r.step(dt); W.markers(r.f, [], false); W.override = () => r.look(W, dt); W.render(R, r.f, lived, this.focus); return; } if (this.replay) { const r = this.replay; W.markers(r.f, [], false); W.override = () => this.replayCam(r, dt); W.render(R, r.f, dt * .5, this.focus); return; } W.hero = this.hero() >= 0; W.markers(this.f, this.seats, this.s.mode !== 'demo' && this.intro <= 0); if (this.s.drill) W.rings(this.match!.drill!.marks); if (this.intro > 0) { const t = this.intro; W.override = () => this.introCam(t); } if (this.b.m?.phase === 'full') this.finale(dt); W.render(R, this.f, this.paused ? 0 : dt, this.focus);
  }
  /** The tips already given at earlier breaks. */ advised: number[] = []; /** The tip shown at each break, so that it is still there after a look at the substitutions. */ tips: Record<number, string> = {};
  fin = 0; counted = false; /** The season has this result. */ settled = false; /** The series of tests has this result. */ tested = false;
  /** The place on the field of the man who lifts the cup. */
  /** Two opponents with their hands out, close up: for two seconds before the winners' captain, and to the end when nobody has won. */
  private shook: [number, number] | null = null;
  private shaking(lead: number) {
    const P = this.f.p, W = this.world; if (lead && this.fin > 4) return false;
    if (!this.shook) { if (lead && this.fin > 2.6) return false; const cap = lead ? (lead > 0 ? 0 : this.men) + this.captain(lead > 0 ? 0 : 1) : -1; let best = 0; for (let i = 0; i < this.men; i++) for (let j = this.men; j < this.men * 2; j++) { const a = i * PN, b = j * PN, d = Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1]); if (d > 1.25 || d < .6 || P[a + 6] || P[b + 6] || P[a + 11] > 0 || P[b + 11] > 0 || Math.cos(P[a + 5] - P[b + 5]) > -.8) continue; const far = cap < 0 ? 40 - Math.abs(P[a]) * .3 : Math.hypot(P[a] - P[cap * PN], P[a + 1] - P[cap * PN + 1]); if (far > best) { best = far; this.shook = [i, j]; } } if (!this.shook) return !lead; this.shookAt = this.clearView(this.shook[0], P[this.shook[0] * PN], P[this.shook[0] * PN + 1]); }
    const [i, j] = this.shook, a = i * PN, b = j * PN, x = (P[a] + P[b]) / 2, z = (P[a + 1] + P[b + 1]) / 2; /* side on to them, whichever side is clearer */ const line = Math.atan2(P[b + 1] - P[a + 1], P[b] - P[a]) + Math.PI / 2, side = this.sideOf ??= Math.cos(line - this.shookAt) > 0 ? 0 : Math.PI, q = line + side + .22 - (this.fin - 1.6) * .05;
    W.override = () => { const tall = W.cam.aspect < 1, r = tall ? 5.4 : 4.6; W.eye.set(x + Math.cos(q) * r, 1.55, z + Math.sin(q) * r); W.look.set(x, 1.12, z); W.fov = tall ? 50 : 36 * Math.max(1, 1.2 / W.cam.aspect); W.apply(); }; return true;
  }
  private shookAt = 0; private sideOf: number | undefined;
  private captain(s: 0 | 1) { const l = this.b.m.line[s], k = l.findIndex(i => this.panels[s][i]?.cap); return k < 0 ? 8 : k; }
  /** After the last whistle the camera goes down to the winners. */
  private finale(dt: number) {
    const W = this.world, d = leadOf(this.f.m) + (this.s.trophy ? this.s.ahead ?? 0 : 0); this.fin += dt; if (this.fin < 1.6 || !this.s.trophy && this.shaking(d)) return; if (!d) return; const i = (d > 0 ? 0 : this.men) + this.captain(d > 0 ? 0 : 1), t = this.fin - 1.6; W.cup = this.s.trophy && t > 1.2 ? i : -1; W.joyH = Math.max(W.joyH, d > 0 ? 1.2 : .1); W.joyA = Math.max(W.joyA, d < 0 ? 1.2 : .1);
    if (this.s.trophy && t > .9) { /* a cut to the presentation, in front of the stand */ const [x, z] = present(this.f, this.men, d > 0 ? 0 : 1, this.captain(d > 0 ? 0 : 1), -STAGE.hw + 7, t - .9), q = t - .9; W.ticker(d > 0 ? 0 : 1, x, z, q); W.override = () => { const tall = W.cam.aspect < 1, r = (tall ? 9.2 : 8.2) + (this.men > 15 ? 1.6 : 0) - Math.min(2.2, q * .35), a = Math.PI / 2 + .42 - q * .07; W.eye.set(x + Math.cos(a) * r, 1.45 + Math.min(1, q * .1), z + Math.sin(a) * r); W.look.set(x, 1.62, z - .6); W.fov = tall ? 54 : 40 * Math.max(1, 1.2 / W.cam.aspect); W.apply(); }; return; }
    W.override = () => { const x = this.f.p[i * PN], z = this.f.p[i * PN + 1], r = 8.4 - Math.min(2, t * .25); this.finAt ??= this.clearView(i, x, z); const a = this.finAt + t * .09; W.eye.set(x + Math.cos(a) * r, 1.5 + t * .05, z + Math.sin(a) * r); W.look.set(x, 1.55, z); W.fov = W.cam.aspect < 1 ? 52 /* an upright phone: the captain, head to toe, and the stand behind him */ : 40 * Math.max(1, 1.2 / W.cam.aspect); W.apply(); };
  }
  private finAt?: number;
  /** Where to stand to see the captain with nobody in front of him: the angle with the most room along the line to him. */
  private clearView(i: number, x: number, z: number) {
    let best = Math.PI / 2 - .55, most = -1;
    for (const off of [0, .3, -.3, .6, -.6, .9, -.9]) {
      const a = Math.PI / 2 - .55 + off, ux = Math.cos(a), uz = Math.sin(a); let room = 2.2;
      for (let k = 0; k < this.men * 2; k++) if (k !== i) { const dx = this.f.p[k * PN] - x, dz = this.f.p[k * PN + 1] - z, along = dx * ux + dz * uz; if (along > .8 && along < 11) room = Math.min(room, Math.abs(dx * uz - dz * ux)); }
      if (room > most + .05) { most = room; best = a; }
    }
    return best;
  }
  private replayAt = '';
  private replayCam(r: NonNullable<Session['replay']>, dt: number) { const f = r.f, over = r.kind === 'two' || r.kind === 'point' || r.kind === 'over' || (r.kind === 'goal' && this.s.code === 'afl'), k = r.i < r.struck - 8 ? (r.src === this.ring ? r.cam : 1) : over ? 3 : r.cam, kind = r.kind; const W = this.world, b = W.ball.position, e = Math.sign(b.x) || 1; const L = new THREE.Vector3(b.x, b.y * .85 + .4, b.z), E = new THREE.Vector3(); let fov = 34; if (kind === 'goal' && k === 0) { E.set(e * (STAGE.hl + 6), 3.4, b.z * .3 - 2.5); fov = 44; } else if (k === 3) { // behind the man who struck it, watching it go over
      const s = r.src[r.struck % r.src.length].ball, g = Math.sign(s[0]) || 1, dx = g * STAGE.hl - s[0], dz = -s[2], D = Math.hypot(dx, dz) || 1, t = Math.min(1, Math.hypot(b.x - s[0], b.z - s[2]) / D); E.set(s[0] - dx / D * (11 - 6 * t), 4.2 + 1.5 * t, s[2] - dz / D * (11 - 6 * t)); L.set(b.x + (g * STAGE.hl - b.x) * .5 * t, Math.min(b.y * .55 + 1, 7), b.z * (1 - .5 * t)); fov = 38 - 16 * t; } else if (k === 1) { E.set(b.x - e * 9, 2.1, b.z + 7); fov = 40; } else { E.set(e * 58, 5.5, 40); fov = 17; } const q = 1 - Math.exp(-dt * 5), jump = this.replayAt !== `${r.from} ${k}` || W.eye.distanceTo(E) > 30; /* every new angle is a cut: gliding there could go through the stand */ this.replayAt = `${r.from} ${k}`; W.eye.lerp(E, jump ? 1 : q); W.look.lerp(L, jump ? 1 : q * 1.6 > 1 ? 1 : q * 1.6); W.fov = fov; W.apply(); void f; }
  private marched = false; private beat = -1;
  /** The band has gone, and the last lines of the anthem begin. */
  private offParade() { if (!this.marched) return; this.marched = false; this.world.parade(null); if (this.intro > 1) this.snd.fans.anthem(); }
  /** Before a final the teams go round behind the band first. */
  get parades() { return !!this.s.trophy && this.s.code !== 'afl' && !this.s.drill && !this.s.practice && !this.s.shootout && !this.s.from; }
  /** The teams are standing for the anthem: finals, and days at Croke Park. */
  private get lining() { const s = this.s; return this.intro > 0 && (!!s.trophy || s.ground === 'croke') && s.mode !== 'demo' && s.code !== 'afl' && !s.drill && !s.practice && !s.shootout && !s.from; }
  private introCam(t: number) { const W = this.world, k = 1 - t / 7; if (this.lining) { const tall = innerHeight > innerWidth, c = t > ANTHEM ? marchCam(PARADE + ANTHEM - t, tall) : lineCam(1 - Math.max(0, t / ANTHEM), tall); W.eye.set(...c.eye); W.look.set(...c.look); W.fov = c.fov; W.apply(); return; } const a = -2.2 + k * 1.25, r = 118 - k * 40; W.eye.set(Math.cos(a) * r * .72, 40 - k * 24, Math.sin(a) * r * -.62); if (W.eye.z > 58) W.eye.z = 58; W.eye.x = Math.max(-74, Math.min(74, W.eye.x)); W.look.set(0, 2 + k * 2, -8 * (1 - k)); W.fov = 52 - k * 14; W.apply(); }
  dispose() { this.stopped = true; this.hawk?.dispose(); this.world.dispose(); this.com.stop(); this.snd.quiet(); }
}
const say = (s: Score) => s.six ? `${s.g} goals ${s.p}, ${s.g * 6 + s.p}` : s.o !== undefined ? scoreline(s) : `${s.g ? `${s.g} goal${s.g > 1 ? 's' : ''} and ` : ''}${s.p + s.two * 2} point${s.p + s.two * 2 === 1 ? '' : 's'}`;
export { scoreline };
