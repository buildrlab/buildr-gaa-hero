// The match of the day: one challenge made from the date, so everybody who plays gets the same one.
import { homeOf } from '../data/grounds';
import { canPlay, rating, team, teamsFor, type Code } from '../data/teams';
import { Rng } from '../sim/rng';
import type { Level } from '../sim/types';
import type { Store } from './backup';
import type { Challenge } from './challenges';

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const isDay = (k: string) => /^\d{4}-\d\d-\d\d$/.test(k), dayNo = (k: string) => Math.round(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8)) / 864e5);
export const seedOf = (key: string) => { let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h % 1e9; };
/** From Sunday. Compromise rules take every other Thursday. */
const WEEK: Code[] = ['hurling', 'football', 'hurling', 'football', 'afl', 'hurling', 'football'];
/** How far ahead you are, minutes to go, and what to say. */
const SITS: Record<Code, [number, number, string][]> = {
  football: [[-1, 9, 'You trail by a point. Win it.'], [-2, 11, 'Two points down. One good kick from outside the arc would bring you level.'], [0, 8, 'All square. The next score could settle it.'], [1, 8, 'You lead by the smallest margin there is. Hold on.'], [-3, 14, 'Three down, with time to do something about it.']],
  hurling: [[-1, 6, 'You trail by a point. Win it.'], [-2, 8, 'Two points down, and the ball travels fast.'], [0, 6, 'All square. The next score could settle it.'], [1, 7, 'You lead by a point. Hold on.'], [-3, 10, 'Three down. A green flag would bring you level.']],
  rules: [[-2, 6, 'Two points down. An over would do it.'], [1, 9, 'You lead by a point. Hold on.'], [0, 7, 'All square. Anything at all would win it.']],
  afl: [[-5, 7, 'Five points down. A goal wins it.'], [0, 6, 'All square. One behind would win it.'], [3, 6, 'You lead by three. Keep it away from them.'], [-9, 12, 'Nine points down. You need to score twice.']],
};
export function matchOf(key: string): Challenge {
  const n = dayNo(key), wd = (n + 4) % 7, code: Code = wd === 4 && Math.floor(n / 7) % 2 ? 'rules' : WEEK[wd], r = new Rng(seedOf(key)), pick = (k: number) => Math.min(k - 1, Math.floor(r.next() * k)); let us = 'ireland', them = 'australia';
  if (code !== 'rules') { const T = teamsFor(code).filter(t => canPlay(t.id, code)).sort((a, b) => rating(b, code) - rating(a, code) || (a.id < b.id ? -1 : 1)), i = pick(T.length), j = Math.max(0, Math.min(T.length - 1, i + (r.chance(.5) ? 1 : -1) * (1 + pick(2)))); us = T[i].id; them = T[j === i ? (i ? i - 1 : 1) : j].id; }
  const S = SITS[code], [lead, left, text] = S[pick(S.length)], home = r.chance(.5) ? us : them, weather = (['sunny', 'cloudy', 'evening', 'rain', 'night', 'sunny'] as const)[pick(6)];
  const [a, b] = code === 'football' || code === 'hurling' ? (() => { const base = code === 'football' ? 15 + pick(5) : 21 + pick(6), g = [pick(3), pick(3)], w = (v: number, x: number): [number, number] => [x, v - x * 3]; return [w(base + lead, g[0]), w(base, g[1])]; })()
    : (() => { const goals = code === 'afl' ? 9 + pick(3) : 1 + pick(2), bs = 6 + pick(4) + (lead < 0 ? -lead : 0), o = 10 + pick(3); return code === 'afl' ? [[goals, bs + lead], [goals, bs]] as [[number, number], [number, number]] : [[goals, o, bs + lead], [goals, o, bs]] as [[number, number, number], [number, number, number]]; })();
  return { id: `day-${key}`, code, title: 'Match of the day', text, us, them, ground: code === 'rules' ? 'croke' : homeOf(team(home), code), left, ours: a, theirs: b, weather };
}

/** How a day went. `tries` counts up to and including the first win. */
export interface Day { won: boolean; level: Level; tries: number; line: string }
const KEY = 'gaa-hero-today', KEEP = 120;
export function days(S: Store): Record<string, Day> { try { const x = JSON.parse(S.getItem(KEY) ?? '{}') as Record<string, Day>, out: Record<string, Day> = {}; if (x && typeof x === 'object') for (const k in x) if (isDay(k) && x[k] && typeof x[k].won === 'boolean' && Number.isInteger(x[k].tries) && typeof x[k].line === 'string') out[k] = x[k]; return out; } catch { return {}; } }
/** Writes down a result. Once a day is won, later goes at it change nothing. */
export function jot(S: Store, key: string, won: boolean, level: Level, line: string): Day {
  const D = days(S), old = D[key]; if (old?.won) return old; const d = D[key] = { won, level, tries: (old?.tries ?? 0) + 1, line }; const L = Object.keys(D).sort().slice(-KEEP); try { S.setItem(KEY, JSON.stringify(Object.fromEntries(L.map(k => [k, D[k]])))); } catch { /* private window */ } return d;
}
/** Days won one after another, up to today. A day not played yet doesn't break the run until it is over. */
export function streak(S: Store, today: string): number { const won = new Set(Object.entries(days(S)).filter(([, d]) => d.won).map(([k]) => dayNo(k))); let n = dayNo(today), c = 0; if (!won.has(n)) n--; while (won.has(n--)) c++; return c; }
