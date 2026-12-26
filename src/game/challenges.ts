// Challenges: a match taken over in its last minutes. The matches are made up; nothing here says that they ever happened.
import type { Code } from '../data/teams';
import { startMatch } from '../afl/match';
import { leadOf, type Level, type Standing } from '../sim/types';
import type { Match } from '../sim/match';
import type { Setup } from './session';
import { matchOf } from './today';

/** A score as it is written: goals and points, or goals, overs and behinds in compromise rules. */
type Tally = [number, number] | [number, number, number];
export interface Challenge {
  id: string; code: Code; title: string; text: string; us: string; them: string; ground: string; /** Minutes to go. */ left: number; ours: Tally; theirs: Tally;
  /** Men of ours sent off already, by their place on the field. */ off?: number[]; weather?: Setup['weather']; /** Wind along the field, in metres a second. Above nought it is with us. */ wind?: number; /** How many times as long there is on Easy, where a beginner hardly ever won it. */ ease?: number;
}
const C = (code: Code, id: string, title: string, text: string, us: string, them: string, ground: string, left: number, ours: Tally, theirs: Tally, more: Partial<Challenge> = {}): Challenge => ({ id: `${code}-${id}`, code, title, text, us, them, ground, left, ours, theirs, ...more });

export const CHALLENGES: Challenge[] = [
  C('football', 'point', 'A point in it', 'You trail by a point. Win it.', 'mayo', 'galway', 'croke', 9, [0, 14], [0, 15]),
  C('football', 'hold', 'Hold what you have', 'You lead by two. Do not let it go.', 'donegal', 'armagh', 'croke', 7, [1, 13], [0, 14]),
  C('football', 'arc', 'From way out', 'Three points down, with the wind behind you. Two-pointers would do it.', 'kerry', 'dublin', 'croke', 13, [0, 13], [1, 13], { wind: 4, ease: 1.4 }),
  C('football', 'goal', 'Nothing but a goal', 'Three down, and only a goal will do it in one go.', 'tyrone', 'monaghan', 'croke', 11, [0, 15], [1, 15], { ease: 1.6 }),
  C('football', 'men', 'Fourteen men', 'All square, and your centre back has been sent off.', 'cork', 'meath', 'chaoimh', 10, [1, 11], [1, 11], { off: [5] }),
  C('football', 'climb', 'The mountain', 'Six down. It will take more than one score.', 'roscommon', 'derry', 'croke', 20, [0, 9], [1, 12], { weather: 'evening', ease: 1.6 }),
  C('hurling', 'point', 'A puck of the ball', 'You trail by a point. Win it.', 'clare', 'cork', 'croke', 6, [0, 22], [1, 20]),
  C('hurling', 'hold', 'Hold what you have', 'You lead by two. Do not let it go.', 'wexford', 'kilkenny', 'croke', 6, [1, 21], [0, 22]),
  C('hurling', 'rain', 'All square in the rain', 'Level, on a night when nothing will stick to the hand.', 'galway', 'dublin', 'semple', 7, [1, 15], [0, 18], { weather: 'rain' }),
  C('hurling', 'goal', 'Green flag wanted', 'Three down. A green flag would bring you level, and then you need one more.', 'tipperary', 'limerick', 'semple', 9, [1, 18], [2, 18], { ease: 1.7 }),
  C('hurling', 'men', 'Fourteen men', 'All square, and your centre back has been sent off.', 'waterford', 'clare', 'chaoimh', 9, [2, 14], [1, 17], { off: [5] }),
  C('hurling', 'climb', 'The mountain', 'Six down. Start with the next puck-out.', 'cork', 'tipperary', 'croke', 18, [0, 14], [1, 17], { weather: 'evening', ease: 1.6 }),
  C('rules', 'over', 'An over would do it', 'Two points down in the last quarter.', 'ireland', 'australia', 'croke', 5, [1, 12, 8], [2, 11, 7]),
  C('rules', 'hold', 'Hold the lead', 'You lead by a point, and Australia have the run of it.', 'ireland', 'australia', 'croke', 10, [2, 11, 6], [1, 12, 8]),
  C('rules', 'climb', 'The mountain', 'Ten down, with most of a quarter to play.', 'ireland', 'australia', 'croke', 14, [1, 11, 8], [2, 12, 9], { weather: 'night', ease: 1.5 }),
  C('afl', 'goal', 'A straight kick', 'Five points down. A goal wins it, and a behind is no use.', 'afl:collingwood', 'afl:carlton', 'afl:mcg', 6, [11, 8], [12, 7]),
  C('afl', 'hold', 'Hold the lead', 'You lead by four. Keep it away from them.', 'afl:geelong', 'afl:hawthorn', 'afl:mcg', 6, [12, 10], [12, 6]),
  C('afl', 'level', 'Anything will do', 'All square. One behind would win it.', 'afl:sydney', 'afl:brisbane', 'afl:scg', 5, [10, 10], [10, 10], { weather: 'night' }),
  C('afl', 'climb', 'The mountain', 'Two goals down, with most of a quarter to play.', 'afl:richmond', 'afl:essendon', 'afl:mcg', 15, [9, 9], [11, 9]),
];
export const challengesFor = (code: Code) => CHALLENGES.filter(c => c.code === code);
export const challenge = (id = '') => (id.startsWith('day-') ? matchOf(id.slice(4)) : CHALLENGES.find(c => c.id === id));

/** The match as it stood when it was handed over. `base` brings the controls and the settings of the person playing. */
export function takeOver(c: Challenge, base: Setup, level: Level, seed: number): Setup {
  const o: Setup = { ...base, mode: 'cpu', mySide: 0, code: c.code, home: c.us, away: c.them, ground: c.ground, level, seed, halfSecs: 420, weather: c.weather ?? 'sunny', wet: c.weather === 'rain' ? 1 : 0, wind: { x: 0, z: .4 }, extraTime: false, injuries: false, squads: undefined, from: undefined, trophy: undefined, title: c.title, challenge: c.id };
  const m = startMatch({ ...o, human: [true, false] }), S = m.standing()!, parts = m.law.parts, set = (t: Tally) => (c.code === 'rules' ? { g: t[0], o: t[1], p: t[2] } : { g: t[0], p: t[1] });
  Object.assign(S.score[0], set(c.ours)); Object.assign(S.score[1], set(c.theirs)); S.half = parts; S.clock = m.halfSecs * (1 - minsLeft(c, level) / m.law.mins); for (const i of c.off ?? []) S.men[i][0] = -1; for (const p of S.men) p[3] = .8;
  // the ends change every half, so the wind is set by the way we are kicking now
  const way = m.dir[0] * (parts % 2 ? 1 : -1); o.wind = { x: (c.wind ?? 0) * way, z: .4 }; o.from = S; return o;
}
/** Minutes to go when we take over. */
export const minsLeft = (c: Challenge, level: Level) => Math.round(c.left * (level === 'easy' ? c.ease ?? 1 : 1));
/** How far ahead we are when we take over; below nought we are behind. */
export const startLead = (c: Challenge) => { const w = (t: Tally) => t[0] * (c.code === 'rules' || c.code === 'afl' ? 6 : 3) + (t.length === 3 ? t[1] * 3 + t[2] : t[1]); return w(c.ours) - w(c.theirs); };
export const wonIt = (m: Match) => leadOf(m) > 0;

// ---------- what has been done: 1 for easy up to 4 for advanced
const KEY = 'gaa-hero-challenges', LEVELS: Level[] = ['easy', 'medium', 'hard', 'advanced'];
export function starsOf(): Record<string, number> { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, number>; return x && typeof x === 'object' ? x : {}; } catch { return {}; } }
/** Returns true the first time it is won at this level or above. */
export function keepStars(id: string, level: Level): boolean { const S = starsOf(), n = LEVELS.indexOf(level) + 1; if ((S[id] ?? 0) >= n) return false; S[id] = n; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private window */ } return true; }
