// Everybody's results in the match of the day, in order.
import type { Level } from '../sim/types';
import { cleanName } from './comps';
import type { Day } from './today';

export const LEVELS: Level[] = ['easy', 'medium', 'hard', 'advanced'];
export interface DayCard { name: string; won: boolean; level: Level; tries: number; at: number }
export function dayCardIn(x: unknown): DayCard | null { const c = x as DayCard; if (!c || typeof c !== 'object' || typeof c.won !== 'boolean' || !LEVELS.includes(c.level) || !Number.isInteger(c.tries) || c.tries < 1 || c.tries > 999) return null; return { name: cleanName(c.name), won: c.won, level: c.level, tries: c.tries, at: Number.isFinite(c.at) ? c.at : 0 }; }
export const cardOf = (name: string, d: Day, at: number): DayCard => ({ name, won: d.won, level: d.level, tries: Math.min(999, d.tries), at });
export interface DayLine extends DayCard { who: string; place: number }
/** Won before not won, the harder level first, then the fewest tries. Those level on all of it share a place. */
export function dayLadder(L: { who: string; card: DayCard }[]): DayLine[] {
  const by = (a: DayCard, b: DayCard) => +b.won - +a.won || (a.won ? LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level) || a.tries - b.tries : 0), out: DayLine[] = L.map(({ who, card }) => ({ ...card, who, place: 0 })).sort((a, b) => by(a, b) || a.at - b.at || (a.who < b.who ? -1 : 1)); out.forEach((l, i) => { l.place = i && !by(out[i - 1], l) ? out[i - 1].place : i + 1; }); return out;
}
