/** What is happening at the other grounds while a season match is on. The scores are made up by the season, like all its results. */
import { hash, Rng } from '../sim/rng';

export type Pair = [number, number];
/** A match somewhere else, with how it will end. */
export interface Other { a: string; b: string; score: [Pair, Pair] }

/** How a side that ends on `end` stood after part `t` of the match, from 0 to 1. The same match always unfolds the same way. */
export function soFar(end: Pair, key: string, t: number): Pair {
  if (t >= 1) return [...end]; const r = new Rng(hash('elsewhere' + key)); return end.map(n => { let k = 0; for (let i = 0; i < n; i++) if (r.next() < t) k++; return k; }) as Pair;
}
export const latest = (o: Other, t: number): [Pair, Pair] => [soFar(o.score[0], `${o.a}/${o.b}/a`, t), soFar(o.score[1], `${o.a}/${o.b}/b`, t)];

interface Fx { a: string; b: string; score?: [Pair, Pair]; win?: string; due?: { score: [Pair, Pair]; win: string } }
/** Plays the rest of the week early and keeps the results back until it is settled, so that no table shows them too soon. */
export function playAhead<F extends Fx>(week: F[], mine: F, play: (f: F) => void): void {
  for (const f of week) { if (f === mine || f.win || f.due) continue; const g = { ...f }; play(g); f.due = { score: g.score!, win: g.win! }; }
}
/** Hands over a result that was kept back. */
export function overDue(f: Fx): boolean { if (!f.due) return false; f.score = f.due.score; f.win = f.due.win; delete f.due; return true; }
/** The other matches worth hearing about, those that touch my own table or competition first. */
export function elsewhere<F extends Fx>(week: F[], mine: F, near: (f: F) => number, max = 6): Other[] {
  return week.filter(f => f !== mine && f.due && near(f) > 0).sort((x, y) => near(y) - near(x)).slice(0, max).map(f => ({ a: f.a, b: f.b, score: f.due!.score }));
}

/** How much of a full-length score fits in a match of this many minutes. Measured: scoring grows almost in step with the clock. */
export const sized = (minutes: number, full: number) => Math.min(1, Math.max(.12, minutes / full)) ** .9;
/** A winning margin for a shorter match. Margins shrink less than scores do, and whoever won still wins. */
export const lessBy = (d: number, k: number) => Math.sign(d) * (d ? Math.max(1, Math.round(Math.abs(d) * k ** .6)) : 0);
