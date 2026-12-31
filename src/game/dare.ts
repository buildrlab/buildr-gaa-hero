// "Beat my result": the same match for a friend, whenever it suits them, in a link. The link says everything, so there is nothing to keep anywhere.
import { ground, homeOf } from '../data/grounds';
import { canPlay, team, type Code } from '../data/teams';
import type { Level } from '../sim/types';
import type { Weather } from '../render/field';

export interface Dare { code: Code; home: string; away: string; side: 0 | 1; level: Level; /** Seconds in a half or a quarter. */ secs: number; ground: string; weather: Weather; seed: number; even: boolean; /** Yours and theirs, as written on the board. */ text: [string, string]; pts: [number, number] }
const CODES: Code[] = ['football', 'hurling', 'rules', 'afl'], LEVELS: Level[] = ['easy', 'medium', 'hard', 'advanced'], WX: Weather[] = ['sunny', 'cloudy', 'rain', 'evening', 'night'];
export const dareLink = (d: Dare) => [1, CODES.indexOf(d.code), d.home, d.away, d.side, LEVELS.indexOf(d.level), d.secs, d.ground, WX.indexOf(d.weather), d.seed.toString(36), +d.even, d.text[0], d.text[1], d.pts[0], d.pts[1]].join('~');
/** What a link asks for, or null if it makes no sense. */
export function dareIn(t: string | null): Dare | null {
  const x = (t ?? '').split('~'); if (x.length !== 15 || x[0] !== '1') return null; const n = (i: number) => (/^\d{1,4}(\.\d{1,2})?$/.test(x[i]) ? Number(x[i]) : NaN), code = CODES[n(1)], level = LEVELS[n(5)], weather = WX[n(8)], secs = n(6), seed = /^[0-9a-z]{1,7}$/.test(x[9]) ? parseInt(x[9], 36) : NaN, pts: [number, number] = [n(13), n(14)];
  if (!code || !level || !weather || !(secs >= 60 && secs <= 1200) || !Number.isFinite(seed) || !pts.every(p => Number.isInteger(p) && p < 400) || ![x[11], x[12]].every(s => /^[\d.\-]{1,12}$/.test(s)) || !/^[01]$/.test(x[4]) || x[2] === x[3]) return null;
  for (const id of [x[2], x[3]]) if (id === 'dream' || id === 'friend' || !/^[a-z0-9:_-]{1,60}$/i.test(id) || !team(id) || !canPlay(id, code)) return null; let g = homeOf(team(x[2]), code); try { if (ground(x[7]).id === x[7] && x[7].startsWith('afl:') === (code === 'afl')) g = x[7]; } catch { /* a ground we don't know: at home, then */ }
  return { code, home: x[2], away: x[3], side: +x[4] as 0 | 1, level, secs, ground: g, weather, seed: Math.floor(seed) % 1e9, even: x[10] === '1', text: [x[11], x[12]], pts };
}
/** By how much this result is better than theirs. Winning by more, or losing by less, is what counts. */
export const better = (d: Dare, mine: [number, number]) => mine[0] - mine[1] - (d.pts[0] - d.pts[1]);
const by = (n: number) => `${n} point${n === 1 ? '' : 's'}`;
export const how = (p: [number, number]) => (p[0] === p[1] ? 'drew' : p[0] > p[1] ? `won by ${by(p[0] - p[1])}` : `lost by ${by(p[1] - p[0])}`);
export const verdict = (d: Dare, mine: [number, number]) => { const b = better(d, mine); return b > 0 ? `You beat your friend’s result by ${by(b)}. They ${how(d.pts)}.` : b < 0 ? `Your friend’s result still stands. They ${how(d.pts)}, and you needed ${by(-b + 1)} more.` : `Exactly the same as your friend: they ${how(d.pts)} too.`; };
