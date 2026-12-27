// The competition of the week: a new one every Monday, made from the date and following the real calendar. Anybody can join by themselves, everybody gets the same five matches against the computer, and one table counts them all.
import { homeOf } from '../data/grounds';
import { canPlay, rating, team, teamsFor, type Code } from '../data/teams';
import type { Level } from '../sim/types';
import { cleanName, shuffled } from './comps';
import { seedOf } from './today';

const DAY = 864e5, WEEK = 7 * DAY, /** A Monday. */ FIRST = Date.UTC(2024, 0, 1);
/** Weeks run from Monday to Sunday, by the same clock for everybody. */
export const weekNo = (t: number) => Math.floor((t - FIRST) / WEEK), endOf = (n: number) => FIRST + (n + 1) * WEEK, roomOf = (n: number) => `week-${n}`;
/** Two by turns for each month, as the real year goes. */
const YEAR: [Code, string][][] = [
  [['football', 'Football League'], ['hurling', 'Hurling League']], [['football', 'Football League'], ['hurling', 'Hurling League']], [['football', 'Football League'], ['hurling', 'Hurling League']],
  [['football', 'Provincial Football'], ['hurling', 'Provincial Hurling']], [['football', 'Provincial Football'], ['hurling', 'Provincial Hurling']], [['football', 'Race for Sam'], ['hurling', 'Race for Liam']], [['football', 'Race for Sam'], ['hurling', 'Race for Liam']],
  [['afl', 'Aussie Rules'], ['hurling', 'Summer Hurling']], [['afl', 'Aussie Rules Finals'], ['football', 'Autumn Football']], [['rules', 'International Rules'], ['hurling', 'Autumn Hurling']], [['rules', 'International Rules'], ['football', 'Autumn Football']], [['football', 'Christmas Football'], ['hurling', 'Christmas Hurling']],
];
export const MATCHES = 5;
/** What a win is worth. A draw is half of it. */
export const WORTH: Record<Level, number> = { easy: 2, medium: 4, hard: 6, advanced: 8 };
export interface Week { n: number; code: Code; name: string; end: number; foes: string[]; seed: number }
export function weekOf(n: number): Week {
  /* The month its Thursday is in, as the calendar counts weeks. */ const month = new Date(FIRST + n * WEEK + 3 * DAY).getUTCMonth(), [code, name] = YEAR[month][((n % 2) + 2) % 2], seed = seedOf(`week ${n}`); let foes: string[];
  if (code === 'rules') foes = Array<string>(MATCHES).fill('');
  else { const T = teamsFor(code).filter(t => canPlay(t.id, code)).sort((a, b) => rating(b, code) - rating(a, code) || (a.id < b.id ? -1 : 1)).map(t => t.id), step = T.length / MATCHES; /* one from each fifth of the country, the weakest first */ foes = Array.from({ length: MATCHES }, (_, i) => shuffled(T.slice(Math.floor(i * step), Math.floor((i + 1) * step)), seed, `foe ${i}`)[0]).reverse(); }
  return { n, code, name: `${name} Week`, end: endOf(n), foes, seed };
}
/** Who you meet in match `i`, counted from 0. Nobody meets their own county. */
export function foeOf(w: Week, i: number, mine: string): string { if (w.code === 'rules') return mine === 'ireland' ? 'australia' : 'ireland'; const f = w.foes[i]; if (f !== mine) return f; return shuffled(teamsFor(w.code).filter(t => canPlay(t.id, w.code) && t.id !== mine && !w.foes.includes(t.id)).map(t => t.id).sort(), w.seed, `other ${i}`)[0]; }
/** At home in the first, third and fifth. */
export const homeIn = (i: number) => i % 2 === 0;
export const groundFor = (w: Week, i: number, mine: string) => (w.code === 'rules' ? (i % 2 ? 'chaoimh' : 'croke') : homeOf(team(homeIn(i) ? mine : foeOf(w, i, mine)), w.code));
export interface Res { level: Level; /** Yours, then theirs. */ text: [string, string]; pts: [number, number] }
export interface Card { name: string; team: string; at: number; res: Res[] }
const score = (x: unknown) => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < 400, words = (x: unknown) => typeof x === 'string' && /^[\d.\-() ]{1,14}$/.test(x);
export function cardIn(x: unknown, w: Week): Card | null { const c = x as Card; if (!c || typeof c !== 'object' || typeof c.team !== 'string' || !team(c.team) || !canPlay(c.team, w.code) || c.team === 'dream' || c.team === 'friend' || !Array.isArray(c.res) || c.res.length > MATCHES || !c.res.every(r => r && Object.hasOwn(WORTH, r.level) && Array.isArray(r.pts) && r.pts.length === 2 && r.pts.every(score) && Array.isArray(r.text) && r.text.length === 2 && r.text.every(words))) return null; return { name: cleanName(c.name), team: c.team, at: Number.isFinite(c.at) ? c.at : 0, res: c.res.map(r => ({ level: r.level, text: [r.text[0], r.text[1]], pts: [r.pts[0], r.pts[1]] })) }; }
export const worth = (r: Res) => (r.pts[0] > r.pts[1] ? WORTH[r.level] : r.pts[0] === r.pts[1] ? WORTH[r.level] / 2 : 0);
export interface Line { who: string; name: string; team: string; p: number; w: number; d: number; l: number; diff: number; pts: number; /** Level with somebody above counts as the same place. */ place: number }
export function ladder(L: { who: string; card: Card }[]): Line[] {
  const out = L.map(({ who, card: c }) => ({ who, name: c.name, team: c.team, p: c.res.length, w: c.res.filter(r => r.pts[0] > r.pts[1]).length, d: c.res.filter(r => r.pts[0] === r.pts[1]).length, l: c.res.filter(r => r.pts[0] < r.pts[1]).length, diff: c.res.reduce((n, r) => n + r.pts[0] - r.pts[1], 0), pts: c.res.reduce((n, r) => n + worth(r), 0), place: 0, at: c.at })).sort((a, b) => b.pts - a.pts || b.diff - a.diff || a.p - b.p || a.at - b.at || (a.who < b.who ? -1 : 1));
  return out.map(({ at: _, ...r }, i) => ({ ...r, place: i && out[i - 1].pts === r.pts && out[i - 1].diff === r.diff ? (out[i].place = out[i - 1].place) : (out[i].place = i + 1) }));
}
