import type { Code } from '../data/teams';
import type { Pitch } from './pitch';
export type Side = 0 | 1;
export type Level = 'easy' | 'medium' | 'hard' | 'advanced';
export type Phase = 'throwin' | 'play' | 'dead' | 'set' | 'hawk' | 'break' | 'full';
export type SetType = 'kickout' | 'free' | '45' | 'sideline' | 'penalty';

/** What a player's body is doing. The renderer plays the matching movement; `m` is the moment of contact, `d` the full length in seconds. */
export const ACT = { none: 0, hand: 1, kick: 2, shoot: 3, low: 4, place: 5, jump: 6, dive: 7, tackle: 8, shoulder: 9, pickup: 10, fall: 11, joy: 12, block: 13, fist: 14, woe: 15, punt: 16, strike: 17, /** Hurling: a free lifted off the ground with the hurley and struck as it drops. */ lift: 18, /** A goalkeeper who stops a shot on his feet: down on a knee, into the chest or over his head. */ save: 19 } as const;
export const TIMING: Record<number, { m: number; d: number }> = {
  1: { m: .18, d: .42 }, 2: { m: .32, d: .78 }, 3: { m: .36, d: .95 }, 4: { m: .32, d: .85 }, 5: { m: 1.15, d: 1.95 }, 6: { m: .36, d: .86 }, 7: { m: .3, d: 1.25 }, 8: { m: .17, d: .5 }, 9: { m: .16, d: .5 },
  10: { m: .2, d: .4 }, 11: { m: .3, d: 2.1 }, 12: { m: .5, d: 2.6 }, 13: { m: .2, d: .6 }, 14: { m: .2, d: .5 }, 15: { m: .5, d: 2.2 }, 16: { m: .85, d: 1.5 }, 17: { m: .3, d: .75 }, 18: { m: 1.05, d: 1.55 }, 19: { m: .3, d: .8 },
};

export interface Attr { spd: number; acc: number; sta: number; str: number; jmp: number; hands: number; kick: number; sho: number; free: number; tac: number; awr: number; gk: number }
export interface Person { /** Set on a county man who is playing for his club. */ county?: string; name: string; num: number; ovr: number; at: Attr; starter: boolean; /** For a substitute: the jersey place, from 0, where he starts when he is picked. */ place?: number; /** In a season: how he is playing, -1 to 1, and how tired he starts, 0 to 1. */ form?: number; tired?: number; /** Aussie rules: D and K small and tall defenders, M midfielder, F and T small and tall forwards, R ruckman. */ role?: string; /** Captain. */ cap?: boolean }
/** One player's day, for the match report. Points count a two-pointer as two; in compromise rules they are his overs. */
export interface Sheet { min: number; goals: number; points: number; behinds: number; shots: number; wides: number; tackles: number; catches: number; saves: number; /** Goals let in, for a goalkeeper. */ conceded: number; /** For a back: his minutes there, what his own man scored from play, and his man's shots that came to nothing. */ back: number; let: number; denied: number; /** For a goalkeeper: his kick-outs, and how many his own side won. */ sent: number; found: number; fouls: number; yellow: number; black: number; red: number; straight: boolean; hurt: boolean; /** Aussie rules. */ kicks: number; hands: number; marks: number; taps: number }
export const newSheet = (): Sheet => ({ min: 0, goals: 0, points: 0, behinds: 0, shots: 0, wides: 0, tackles: 0, catches: 0, saves: 0, conceded: 0, back: 0, let: 0, denied: 0, sent: 0, found: 0, fouls: 0, yellow: 0, black: 0, red: 0, straight: false, hurt: false, kicks: 0, hands: 0, marks: 0, taps: 0 });

/** Every shot at the posts and what became of it. x is measured towards the goal being attacked, z across the pitch as that team sees it. */
export interface ShotMark { side: Side; p: string; x: number; z: number; res: 'goal' | 'two' | 'point' | 'over' | 'behind' | 'wide' | 'saved' | 'short' | 'blocked'; free: boolean; low: boolean; min: number; half: number }
export interface Scorer { side: Side; p: string; kind: 'goal' | 'two' | 'point' | 'over' | 'behind'; min: number; half: number }
export interface CardMark { side: Side; p: string; kind: 'yellow' | 'black' | 'red'; min: number; half: number }

export interface Pl {
  id: number; side: Side; slot: number; who: Person; at: Attr;
  x: number; z: number; vx: number; vz: number; face: number; y: number;
  /** Breath, which comes back in a quieter spell. */ stam: number; /** What is left in his legs, which does not come back during a match. */ legs: number; /** His skills when he is as fresh as the others; `at` is what he has just now. */ base: Attr; act: number; t: number; hit: boolean; arg: Arg | null;
  // movement wishes, set by the brain or a human each step
  mx: number; mz: number; spd: number; look: number | null;
  /** He has read a sidestep and goes across with the man: for how much longer, and which way. */ read?: { t: number; x: number; z: number }; /** He is pushing off his outside foot in a sidestep: the way he will be going, for how much longer, and how hard. */ push?: { x: number; z: number; t: number; a: number };
  slow?: number; steps: number; carry: 0 | 1 | 2; ct: number; lastHop: boolean; hold: number; idle: number;
  cool: number; noTouch: number; stun: number; think: number; off: number; // off: seconds left in the sin bin, Infinity when sent off
  yellow: number; black: boolean; run: Run | null; lagX: number; lagZ: number; gain: number; tx: number; tz: number;
  goals: number; twos: number; points: number; tackles: number; wonKick: number; /** Compromise rules: bounces since he got the ball. */ hops: number; ran: number; cx: number; cz: number; subOn: boolean; /** How well timed the tackle he is making was, 0 to 1. Only for a man under a person's control. */ timed: number; /** Seconds left in which a sidestep still has his man wrong-footed, and until he can do it again. */ step: number; stepT: number; /** Hurt, and playing on until the ball goes dead. */ hurt: boolean;
}
export interface Run { kind: 'cut' | 'show' | 'loop'; x: number; z: number; t: number; /** From deep, off the shoulder. */ late?: boolean }
export interface Arg { x: number; y: number; z: number; loft?: number; err?: number; curl?: number; to?: number; pow?: number; kind?: string; dir?: number; two?: boolean; /** A goalkeeper facing a shot: the ticks at which he has read it and at which it reaches him. For him `x` is how high the ball will be, and `z` how far across it is from him. */ see?: number; /** He went before the ball was struck. */ early?: boolean; meet?: number }

export interface SetPiece { /** What a person has already asked for while the taker was still getting ready: he does it without being asked again. */ asked?: 'shoot' | 'pass'; wait?: number; type: SetType; side: Side; x: number; z: number; taker: number; t: number; ready: boolean; hands: boolean; think: number; aim: number; note?: string; shot: boolean; pen?: boolean; moved?: boolean; to?: number; since?: number }
export interface Input { x: number; z: number; sprint: boolean; hand: boolean; kick: boolean; shoot: boolean; low: boolean; act: boolean }
export const noInput = (): Input => ({ x: 0, z: 0, sprint: false, hand: false, kick: false, shoot: false, low: false, act: false });

export type EvType = 'whistle' | /** Hurling: men of both sides over a ball on the ground. */ 'ruck' | 'throwin' | 'kick' | 'hand' | 'catch' | 'pickup' | 'bounce' | 'post' | 'point' | 'two' | 'goal' | 'over' | 'behind' | 'held' | /** Aussie rules: a hit-out by a ruckman. */ 'tap' | /** A fist to the ball in a marking contest. */ 'spoil' | /** Fifty metres more. */ 'fifty' | 'ballup' | 'boundary' | 'wide' | '45' | 'save' | 'block' | 'tackle' | 'steal' | 'step' | 'foul' | 'card' | 'kickout' | 'free' | 'sideline' | 'penalty' | 'mark' | 'hawk' | 'verdict' | 'half' | 'full' | 'hooter' | /** The referee's added time, in minutes. */ 'added' | 'sub' | 'hit' | 'fall' | 'solo' | 'hop' | 'shot' | 'go' | 'short' | 'back' | 'sin' | 'advance' | 'strike' | 'adv' | 'advback' | 'pens' | 'pen' | 'injury';
export interface Ev { n: number; type: EvType; side: Side; p: number; q?: number; v?: number; s?: string }

export interface Stats { shots: number; scores: number; wides: number; behinds: number; marks: number; poss: number; frees: number; turnovers: number; koWon: number; koAll: number; tackles: number; twoTry: number; twoHit: number; goalTry: number; passes: number; passOk: number; saves: number; short: number; /** Aussie rules: hit-outs, clearances, entries inside 50, contested marks, handballs, kicks and running bounces. */ taps: number; clear: number; in50: number; cm: number; hands: number; kicks: number; runs: number }
export const newStats = (): Stats => ({ shots: 0, scores: 0, wides: 0, behinds: 0, marks: 0, poss: 0, frees: 0, turnovers: 0, koWon: 0, koAll: 0, tackles: 0, twoTry: 0, twoHit: 0, goalTry: 0, passes: 0, passOk: 0, saves: 0, short: 0, taps: 0, clear: 0, in50: 0, cm: 0, hands: 0, kicks: 0, runs: 0 });

/** Goals, two-pointers and points. In compromise rules `o` is there too: goals are worth six, overs three, and `p` counts the behinds. */
export interface Score { g: number; two: number; p: number; o?: number; /** Aussie rules: goals are worth six and `p` counts the behinds. */ six?: boolean }
export const total = (s: Score) => (s.six ? s.g * 6 + s.p : s.o === undefined ? s.g * 3 + s.two * 2 + s.p : s.g * 6 + s.o * 3 + s.p);
/** A penalty shoot-out: five each, then one each until somebody misses. */
export interface Pens { turn: Side; log: [number[], number[]]; order: [number[], number[]]; done: boolean; pending: boolean; /** A free-taking contest: where each round is taken from, how far out and how far to the side of the posts, and what it is worth. */ spots?: { x: number; z: number; pts: number }[] }
export const penGoals = (p: Pens) => p.log.map(l => l.filter(Boolean).length) as [number, number];
/** How far the home side is ahead; if they finished level, by the penalties. */
export const leadOf = (m: { score: [Score, Score]; pens?: Pens | null }) => { const d = total(m.score[0]) - total(m.score[1]); if (d || !m.pens) return d; const [a, b] = penGoals(m.pens); return a - b; };
/** GAA scorelines are written goals-points, with two-pointers counted inside the points. Compromise rules are written goals.overs.behinds. */
export const scoreline = (s: Score) => (s.six ? `${s.g}.${s.p} (${s.g * 6 + s.p})` : s.o === undefined ? `${s.g}-${String(s.p + s.two * 2).padStart(2, '0')}` : `${s.g}.${s.o}.${s.p}`);

/** Where a match stands, for taking it up again with a throw-in when it can't be played through from its start. Plain data, so that it can be kept. */
export interface Standing { half: number; clock: number; score: [Score, Score]; stats: [Stats, Stats]; sheets: [Sheet[], Sheet[]]; shots: ShotMark[]; cards: CardMark[]; scorers: Scorer[]; line: [number[], number[]]; bench: [number[], number[]]; subsUsed: number[]; /** Each man: minutes left off the field (-1 for good), yellow cards, hurt, and breath and legs. */ men: [number, number, 0 | 1, number, number?][] }
export interface MatchOpts {
  /** Takes up a match that had got this far. */ from?: Standing;
  /** The side whose manager is a person. Both teams play by themselves, and he makes the changes and the calls. */ boss?: 0 | 1;
  code: Code; home: string; away: string; seed: number; halfSecs: number; level: Level; human: [boolean, boolean];
  wind: { x: number; z: number }; wet: number; extraTime: boolean; hawkeye: boolean; /** Two people play together on this side against the computer. */ pair?: Side; manualSolo?: boolean; /** Which people play with two buttons: one passes or switches, the other shoots or tackles. */ simple?: [boolean, boolean]; /** With two buttons: whose man runs by himself with the ball until the stick is pushed. */ runs?: [boolean, boolean]; /** Two people of different standards: the side that gets a hand, its players sharper and the other side's slower. */ hand?: Side; /** The football league's trial rules for 2027. */ trial2027?: boolean; /** Match-day squads from a season or a dream team, in jersey order. */ squads?: [Person[] | null, Person[] | null]; /** Players can be hurt. */ injuries?: boolean; neutral?: boolean; /** Played by the computer while nobody watches: the better side wins as often in a short match as it would in a real one. */ skipped?: boolean; /** The second test of a series: how many points the home side brought from the first. */ ahead?: number; /** Each side's tactics, which can be changed during the match. */ plans?: [Plan, Plan]; /** The size of this ground, where grounds differ. */ pitch?: Pitch; /** No match, just one free after another. */ practice?: boolean; /** No match, just a penalty shoot-out. */ shootout?: boolean; /** No match, just a free-taking contest: five each from the same places, further out each time. */ frees?: boolean; /** The computer minds the career man's place for a while, as it does everybody else's. */ minded?: boolean; /** A career: the person plays as this one man, and the rest of his team think for themselves. */ hero?: { side: Side; name: string; /** His position. */ slot: number; /** What the manager asked of him, to be read out at the start. */ want?: string };
}
/** How a team sets out to play. Each part runs from -1 (patient, sit back, short) through 0 to 1 (direct, press high, long). */
export interface Plan { attack: -1 | 0 | 1; defence: -1 | 0 | 1; kickouts: -1 | 0 | 1 }
export const EVEN: Plan = { attack: 0, defence: 0, kickouts: 0 };
export interface Skill { speed: number; react: number; err: number; tackle: number; think: number; vision: number; foul: number }
/** The best level in football, where holding on to the ball gives a good player more help than it does in hurling. */
export const TOP_FOOTBALL: Partial<Skill> = { speed: 1.138, react: .046, err: .288, tackle: 2.33, think: .038, vision: 1.52, foul: .77 };
/** The best level in compromise rules, clear of hard. */
export const TOP_RULES: Partial<Skill> = { speed: 1.096, react: .112, err: .44, tackle: 1.98, think: .146, vision: 1.3, foul: .86 };
/** The best level in Aussie rules, with TOP_AFL on top. */
export const TOP_MARKS: Partial<Skill> = { speed: 1.095, react: .11, err: .45, tackle: 1.8, think: .14, vision: 1.32 };
/** Medium in football: a shade sharper, so that somebody new wins about half the time. */
export const MID_FOOTBALL: Partial<Skill> = { speed: 1.02, react: .2, err: .64, tackle: 1.02, think: .2, vision: 1.1 };
/** Medium in hurling: a shade kinder, for the same reason. */
export const MID_HURLING: Partial<Skill> = { err: 1.08, tackle: .84, think: .33, react: .38 };
/** Hard in the county games, for somebody who plays well: about six wins in ten. */
export const HARD_FOOTBALL: Partial<Skill> = { speed: 1.1, react: .075, err: .43, tackle: 1.95, think: .11, vision: 1.35, foul: .845 };
export const HARD_HURLING: Partial<Skill> = { speed: 1.053, react: .165, err: .64, tackle: 1.45, think: .205, vision: 1.17, foul: .905 };
/** The best level in hurling, set against a good player with even counties. */
export const TOP_HURLING: Partial<Skill> = { speed: 1.075, react: .124, err: .49, tackle: 1.65, think: .138, vision: 1.31, foul: .83 };
/** Hard in compromise rules: sharper, because marks give the person playing more time on the ball there. */
export const HARD_RULES: Partial<Skill> = { speed: 1.091, react: 0.119, err: 0.469, think: 0.148, tackle: 1.936, vision: 1.284, foul: 0.88 };
/** Medium in compromise rules: a touch sharper, now that one press of the button is enough to hold a man. */
export const MID_RULES: Partial<Skill> = { speed: 1.025, react: .21, err: .63, think: .22, tackle: 1.52, vision: 1.1 };
/** Medium in Aussie rules: sharpened with compromise rules once a person's man stayed with the man he had missed, so that somebody new wins about half the time. */
export const MID_AFL: Partial<Skill> = { speed: .965, react: .32, err: 1.0, tackle: .92, think: .3, vision: .92 };
/** Hard and advanced in Aussie rules, where a man can be wrapped up at any time, so a sharp side has to tackle more. */
export const HARD_AFL: Partial<Skill> = { speed: 1.107, react: .094, err: .435, think: .12, vision: 1.29, tackle: 1.97 }, TOP_AFL: Partial<Skill> = { speed: 1.115, react: .085, err: .4, tackle: 2.05, think: .11 };
/** How well a real county player plays: used for a person's team mates, and when two computer teams meet. */
export const COUNTY: Skill = { speed: .99, react: .28, err: 1.03, tackle: 1.02, think: .29, vision: 1, foul: 1 };
export const LEVELS: Record<Level, Skill> = {
  easy: { speed: .82, react: .8, err: 3.24, tackle: 0.24, think: 1.03, vision: .28, foul: 1.3 },
  medium: { speed: .92, react: .46, err: 1.55, tackle: .62, think: .46, vision: .68, foul: 1.1 },
  hard: { speed: 1.015, react: .24, err: .9, tackle: 1.12, think: .25, vision: 1.07, foul: .95 },
  advanced: { speed: 1.055, react: .15, err: .68, tackle: 1.35, think: .18, vision: 1.22, foul: .85 },
};
const TUNED: Record<Level, Partial<Record<Code, Partial<Skill>>>> = {
  easy: { football: { err: 2.2 } }, medium: { football: MID_FOOTBALL, hurling: MID_HURLING, rules: MID_RULES, afl: MID_AFL }, hard: { football: HARD_FOOTBALL, hurling: HARD_HURLING, rules: HARD_RULES, afl: HARD_AFL }, advanced: { football: TOP_FOOTBALL, hurling: TOP_HURLING, rules: TOP_RULES, afl: { ...TOP_MARKS, ...TOP_AFL } },
};
const UP: Record<Level, Level> = { easy: 'medium', medium: 'hard', hard: 'advanced', advanced: 'advanced' };
/** How much sharper the computer gets, as a share of the step to the next level, each time a match is twice as long. */
const LONGER: Record<Level, Record<Code, number>> = {
  easy: { football: 0, hurling: 0, rules: 0, afl: 0 }, medium: { football: .17, hurling: .13, rules: .12, afl: .15 }, hard: { football: .35, hurling: .74, rules: .25, afl: .4 }, advanced: { football: .08, hurling: .36, rules: 0, afl: 0 },
};
/** How well the computer plays. A small edge decides few short matches and nearly every long one, so the same level is a little sharper in a longer match, and as hard to beat. */
/** How far a career man's team mates are towards the next level: when he is a back, a midfielder, and a forward, whose own scores make up for more. */
/** How far a helping hand goes, measured with tools/twofriends.ts so that somebody new wins about half against somebody good. */
export const HAND: Record<Code, number> = { football: 1.05, hurling: .75, rules: .55, afl: 1.2 };
/** Part of the way from one way of playing to another. */
export const leaned = (a: Skill, b: Skill, k: number): Skill => Object.fromEntries(Object.entries(a).map(([n, v]) => [n, v + (b[n as keyof Skill] - v) * k])) as unknown as Skill;
const MATES: Partial<Record<Code, Record<'easy' | 'medium', [number, number, number]>>> = { football: { easy: [1.2, 1, .5], medium: [.45, .4, .35] }, hurling: { easy: [1.3, .8, .4], medium: [.9, .3, .15] }, afl: { easy: [1.2, .8, 1], medium: [0, 0, 0] } };
/** How well a career man's own team mates play. On easy and medium they are part of the way to the next level, because somebody new is worth little to a team at first, least of all at the back. */
export function matesSkill(level: Level, code: Code, halfSecs: number, slot: number): Skill {
  const a = levelSkill(level, code, halfSecs), L = MATES[code], afl = code === 'afl', k = !L || !slot && !afl || level !== 'easy' && level !== 'medium' ? 0 : L[level][slot < (afl ? 6 : 7) ? 0 : slot < 9 || afl && slot > 14 ? 1 : 2]; if (!k) return a;
  const b = levelSkill(UP[level], code, halfSecs), out = { ...a }; for (const q of Object.keys(a) as (keyof Skill)[]) out[q] = a[q] + (b[q] - a[q]) * k; return out;
}
export function levelSkill(level: Level, code: Code, halfSecs: number): Skill {
  const at = (l: Level): Skill => ({ ...LEVELS[l], ...TUNED[l][code] }), a = at(level), top = level === 'advanced', b = at(top ? 'hard' : UP[level]), k = LONGER[level][code] * Math.max(0, Math.log2(halfSecs / 180)) * (top ? -1 : 1), out = { ...a };
  for (const q of Object.keys(a) as (keyof Skill)[]) out[q] = q === 'speed' ? Math.min(Math.max(a[q], 1.1), a[q] + (b[q] - a[q]) * k) : Math.max(.03, a[q] + (b[q] - a[q]) * k); return out;
}
