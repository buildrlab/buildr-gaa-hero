import type { Code } from '../data/teams';
export type Side = 0 | 1;
export type Level = 'easy' | 'medium' | 'hard' | 'advanced';
export type Phase = 'throwin' | 'play' | 'dead' | 'set' | 'hawk' | 'break' | 'full';
export type SetType = 'kickout' | 'free' | '45' | 'sideline' | 'penalty';

/** What a player's body is doing. The renderer plays the matching movement; `m` is the moment of contact, `d` the full length in seconds. */
export const ACT = { none: 0, hand: 1, kick: 2, shoot: 3, low: 4, place: 5, jump: 6, dive: 7, tackle: 8, shoulder: 9, pickup: 10, fall: 11, joy: 12, block: 13, fist: 14, woe: 15, punt: 16, strike: 17 } as const;
export const TIMING: Record<number, { m: number; d: number }> = {
  1: { m: .18, d: .42 }, 2: { m: .32, d: .78 }, 3: { m: .36, d: .95 }, 4: { m: .32, d: .85 }, 5: { m: 1.15, d: 1.95 }, 6: { m: .36, d: .86 }, 7: { m: .3, d: 1.25 }, 8: { m: .17, d: .5 }, 9: { m: .16, d: .5 },
  10: { m: .2, d: .4 }, 11: { m: .3, d: 2.1 }, 12: { m: .5, d: 2.6 }, 13: { m: .2, d: .6 }, 14: { m: .2, d: .5 }, 15: { m: .5, d: 2.2 }, 16: { m: .85, d: 1.5 }, 17: { m: .3, d: .75 },
};

export interface Attr { spd: number; acc: number; sta: number; str: number; jmp: number; hands: number; kick: number; sho: number; free: number; tac: number; awr: number; gk: number }
export interface Person { name: string; num: number; ovr: number; at: Attr; starter: boolean }

export interface Pl {
  id: number; side: Side; slot: number; who: Person; at: Attr;
  x: number; z: number; vx: number; vz: number; face: number; y: number;
  stam: number; act: number; t: number; hit: boolean; arg: Arg | null;
  // movement wishes, set by the brain or a human each step
  mx: number; mz: number; spd: number; look: number | null;
  slow?: number; steps: number; carry: 0 | 1 | 2; ct: number; lastHop: boolean; hold: number; idle: number;
  cool: number; noTouch: number; stun: number; think: number; off: number; // off: seconds left in the sin bin, Infinity when sent off
  yellow: number; black: boolean; run: Run | null; lagX: number; lagZ: number; gain: number; tx: number; tz: number;
  goals: number; twos: number; points: number; tackles: number; wonKick: number; ran: number; cx: number; cz: number; subOn: boolean;
}
export interface Run { kind: 'cut' | 'show' | 'loop'; x: number; z: number; t: number }
export interface Arg { x: number; y: number; z: number; loft?: number; err?: number; curl?: number; to?: number; pow?: number; kind?: string; dir?: number; two?: boolean }

export interface SetPiece { type: SetType; side: Side; x: number; z: number; taker: number; t: number; ready: boolean; hands: boolean; think: number; aim: number; note?: string; shot: boolean; pen?: boolean; moved?: boolean; to?: number; since?: number }
export interface Input { x: number; z: number; sprint: boolean; hand: boolean; kick: boolean; shoot: boolean; low: boolean; act: boolean }
export const noInput = (): Input => ({ x: 0, z: 0, sprint: false, hand: false, kick: false, shoot: false, low: false, act: false });

export type EvType = 'whistle' | 'throwin' | 'kick' | 'hand' | 'catch' | 'pickup' | 'bounce' | 'post' | 'point' | 'two' | 'goal' | 'wide' | '45' | 'save' | 'block' | 'tackle' | 'steal' | 'foul' | 'card' | 'kickout' | 'free' | 'sideline' | 'penalty' | 'mark' | 'hawk' | 'verdict' | 'half' | 'full' | 'hooter' | 'sub' | 'hit' | 'fall' | 'solo' | 'hop' | 'shot' | 'go' | 'short' | 'back' | 'sin' | 'advance' | 'strike' | 'adv' | 'advback' | 'pens' | 'pen';
export interface Ev { n: number; type: EvType; side: Side; p: number; q?: number; v?: number; s?: string }

export interface Stats { shots: number; scores: number; wides: number; poss: number; frees: number; turnovers: number; koWon: number; koAll: number; tackles: number; twoTry: number; twoHit: number; goalTry: number; passes: number; passOk: number; saves: number; short: number }
export const newStats = (): Stats => ({ shots: 0, scores: 0, wides: 0, poss: 0, frees: 0, turnovers: 0, koWon: 0, koAll: 0, tackles: 0, twoTry: 0, twoHit: 0, goalTry: 0, passes: 0, passOk: 0, saves: 0, short: 0 });

export interface Score { g: number; two: number; p: number }
export const total = (s: Score) => s.g * 3 + s.two * 2 + s.p;
/** A penalty shoot-out: five each, then one each until somebody misses. */
export interface Pens { turn: Side; log: [boolean[], boolean[]]; order: [number[], number[]]; done: boolean; pending: boolean }
export const penGoals = (p: Pens) => p.log.map(l => l.filter(Boolean).length) as [number, number];
/** How far the home side is ahead; if they finished level, by the penalties. */
export const leadOf = (m: { score: [Score, Score]; pens?: Pens | null }) => { const d = total(m.score[0]) - total(m.score[1]); if (d || !m.pens) return d; const [a, b] = penGoals(m.pens); return a - b; };
/** GAA scorelines are written goals-points, with two-pointers counted inside the points. */
export const scoreline = (s: Score) => `${s.g}-${String(s.p + s.two * 2).padStart(2, '0')}`;

export interface MatchOpts {
  code: Code; home: string; away: string; seed: number; halfSecs: number; level: Level; human: [boolean, boolean];
  wind: { x: number; z: number }; wet: number; extraTime: boolean; hawkeye: boolean; manualSolo?: boolean; trial2027?: boolean; neutral?: boolean; /** No match, just one free after another. */ practice?: boolean;
}
export interface Skill { speed: number; react: number; err: number; tackle: number; think: number; vision: number; foul: number }
export const LEVELS: Record<Level, Skill> = {
  easy: { speed: .82, react: .8, err: 3.24, tackle: 0.24, think: 1.03, vision: .28, foul: 1.3 },
  medium: { speed: .92, react: .46, err: 1.55, tackle: .62, think: .46, vision: .68, foul: 1.1 },
  hard: { speed: .99, react: .28, err: 1.03, tackle: 1.02, think: .29, vision: 1, foul: 1 },
  advanced: { speed: 1.055, react: .15, err: .68, tackle: 1.35, think: .18, vision: 1.22, foul: .85 },
};
