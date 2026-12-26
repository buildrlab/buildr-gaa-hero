// How somebody is getting on: a few figures from each match played against the computer, and what has changed lately.
import type { Code } from '../data/teams';
import type { Stats } from '../sim/types';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
/** One match: when, what was played, how it ended for the person (1 won, 0 drawn, -1 lost), and their side's figures. */
export interface Day { code: Code; level: string; won: 1 | 0 | -1; shots: number; scores: number; lost: number; frees: number }
const KEY = 'gaa-hero-form', KEEP = 40;
const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : 0);
export function daysOf(S: Store): Day[] {
  try { const L = JSON.parse(S.getItem(KEY) ?? '[]') as Day[]; return Array.isArray(L) ? L.filter(d => d && ['football', 'hurling', 'rules', 'afl'].includes(d.code)).map(d => ({ code: d.code, level: String(d.level), won: d.won > 0 ? 1 : d.won < 0 ? -1 : 0, shots: num(d.shots), scores: num(d.scores), lost: num(d.lost), frees: num(d.frees) })) : []; } catch { return []; }
}
export function jotDown(S: Store, code: Code, level: string, lead: number, me: Stats) {
  const L = daysOf(S), of = L.filter(d => d.code === code), d: Day = { code, level, won: lead > 0 ? 1 : lead < 0 ? -1 : 0, shots: me.shots, scores: me.scores, lost: me.turnovers, frees: me.frees }; if (of.length >= KEEP) L.splice(L.indexOf(of[0]), 1); L.push(d);
  try { S.setItem(KEY, JSON.stringify(L)); } catch { /* private window */ }
}
const sum = (L: Day[], k: 'shots' | 'scores' | 'lost' | 'frees') => L.reduce((n, d) => n + d[k], 0), won = (L: Day[]) => L.filter(d => d.won > 0).length;
export interface Form { played: number; won: number; /** The last few results, oldest first. */ last: Day[]; shooting: number | null; /** Shots scored out of a hundred in the matches before those, once there are enough to compare. */ before: number | null; word: string }
/** The last five matches beside the five before them. A change is only spoken of when it is too big to be luck. */
export function form(L: Day[], code: Code): Form | null {
  const A = L.filter(d => d.code === code); if (!A.length) return null; const last = A.slice(-5), old = A.slice(-10, -5), pc = (X: Day[]) => (sum(X, 'shots') >= 5 ? Math.round(sum(X, 'scores') / sum(X, 'shots') * 100) : null), now = pc(last), was = old.length >= 3 ? pc(old) : null, per = (X: Day[], k: 'lost' | 'frees') => sum(X, k) / X.length; let word = '';
  if (old.length >= 3) {
    if (now !== null && was !== null && now - was >= 12) word = 'Your shooting has got a lot better.';
    else if (per(old, 'lost') - per(last, 'lost') >= Math.max(1.5, per(old, 'lost') * .2)) word = 'You are losing the ball less often.';
    else if (per(old, 'frees') >= 2 && per(last, 'frees') <= per(old, 'frees') * .65) word = 'You are giving away fewer frees.';
    else if (won(last) / last.length - won(old) / old.length >= .35) word = 'You are winning more often.';
    else if (now !== null && was !== null && was - now >= 15) word = 'Your shots are going astray lately. Get closer before you shoot.';
  }
  if (!word && last.length >= 5 && won(last) === 5) word = 'Five wins out of five. You may be ready for a harder level.';
  return { played: A.length, won: won(A), last, shooting: now, before: was, word };
}
/** What there is to say after the match just played, unless it was said after the one before. */
export function news(L: Day[], code: Code): string { const w = form(L, code)?.word ?? '', k = L.map(d => d.code).lastIndexOf(code); return w && w !== form(L.filter((_, i) => i !== k), code)?.word ? w : ''; }
