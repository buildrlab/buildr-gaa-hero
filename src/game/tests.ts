// Ireland against Australia over two tests, decided on the points of both, for the Cormac McAnallen Cup.
import { scoreline, total, type Score } from '../sim/types';
export const CUP = 'Cormac McAnallen Cup';
/** What a finished first test leaves behind, kept in this browser until the second is played. */
export interface FirstTest { home: string; away: string; ground: string; score: [Score, Score] }
/** The second test is in another city: Cork, or Dublin if the first was not there. */
export const secondGround = (first: string) => (first === 'croke' ? 'chaoimh' : 'croke');
export const carried = (f: FirstTest) => total(f.score[0]) - total(f.score[1]);
const points = (n: number) => (n === 1 ? '1 point' : `${n} points`);
/** Where the series stands after the first test. */
export function standingOf(f: FirstTest, H: string, A: string) { const d = carried(f); return d ? `${d > 0 ? H : A} lead by ${points(Math.abs(d))}` : 'It is level'; }
/** Both tests added together. */
export function seriesResult(f: FirstTest, now: [Score, Score], H: string, A: string) {
  const h = total(f.score[0]) + total(now[0]), a = total(f.score[1]) + total(now[1]), d = h - a;
  return { d, title: d ? `${d > 0 ? H : A} win the series` : 'The series is drawn', line: `${H} ${h}, ${A} ${a} over the two tests. The first finished ${scoreline(f.score[0])} to ${scoreline(f.score[1])}. ${d ? `The ${CUP} goes to ${d > 0 ? H : A}.` : `Neither side takes the ${CUP}.`}` };
}
export const validFirst = (x: unknown): x is FirstTest => { const f = x as FirstTest; return !!f && typeof f.home === 'string' && typeof f.away === 'string' && Array.isArray(f.score) && f.score.length === 2 && f.score.every(s => Number.isFinite(total(s))); };
