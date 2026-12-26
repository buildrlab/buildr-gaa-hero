// A knock-out cup for a group of friends on one device. The computer's teams fill the empty places.
import type { Code } from '../data/teams';
import type { Level } from '../sim/types';

export interface Entry { /** Empty for the computer. */ name: string; team: string }
/** Two places in the draw, by number, or -1 while nobody has got there yet. */
export interface Tie { a: number; b: number; score?: [string, string]; win?: number; pens?: boolean }
export interface FriendsCup { v: 1; code: Code; level: Level; half: number; /** Bring the weaker team up to the stronger. */ even: boolean; seed: number; entries: Entry[]; /** The first round, and so on to the final. */ rounds: Tie[][] }
export const MOST_FRIENDS = 8;

/** Small, repeatable and good enough to draw names from a hat. */
const hat = (seed: number) => { let s = seed >>> 0 || 1; return (n: number) => { s = Math.imul(s ^ s >>> 15, 2246822519) + 1831565813 >>> 0; return Math.floor((s >>> 8) / 16777216 * n); }; };
export function shuffled<T>(L: T[], seed: number): T[] { const r = hat(seed), out = [...L]; for (let i = out.length - 1; i > 0; i--) { const j = r(i + 1); [out[i], out[j]] = [out[j], out[i]]; } return out; }
/** `one`: only one person can play at a time, as on a phone. Then three or four friends get a bigger draw, so that each of them starts with a match of his own. */
export const sizeFor = (friends: number, one = false) => (friends > (one ? 2 : 4) ? 8 : 4);
/** The places friends are drawn into first, so that they stay apart for as long as they can. */
const APART: Record<number, number[]> = { 4: [0, 2, 1, 3], 8: [0, 4, 2, 6, 1, 5, 3, 7] };

/** Draws the cup. `spare` are teams for the computer, the ones to use first at the front. */
export function draw(o: Pick<FriendsCup, 'code' | 'level' | 'half' | 'even' | 'seed'>, friends: Entry[], spare: string[], one = false): FriendsCup {
  const size = sizeFor(friends.length, one), entries: Entry[] = Array(size), taken = new Set(friends.map(f => f.team)), rest = spare.filter(t => !taken.has(t)), F = shuffled(friends, o.seed);
  APART[size].forEach((at, i) => { entries[at] = F[i] ? { ...F[i] } : { name: '', team: rest.shift()! }; });
  const rounds: Tie[][] = [Array.from({ length: size / 2 }, (_, i) => ({ a: i * 2, b: i * 2 + 1 }))]; for (let n = size / 4; n >= 1; n /= 2) rounds.push(Array.from({ length: n }, () => ({ a: -1, b: -1 }))); return { v: 1, ...o, entries, rounds };
}
export interface Next { round: number; at: number; tie: Tie }
export function nextTie(c: FriendsCup): Next | null { for (let r = 0; r < c.rounds.length; r++) for (let i = 0; i < c.rounds[r].length; i++) if (c.rounds[r][i].win === undefined) return { round: r, at: i, tie: c.rounds[r][i] }; return null; }
/** Puts a result in the book and sends the winner on. */
export function enter(c: FriendsCup, n: Next, score: [string, string], win: 0 | 1, pens = false) {
  const t = c.rounds[n.round][n.at]; if (t.win !== undefined) return; t.score = score; t.win = win ? t.b : t.a; if (pens) t.pens = true; const on = c.rounds[n.round + 1]?.[n.at >> 1]; if (on) on[n.at % 2 ? 'b' : 'a'] = t.win;
}
export const champion = (c: FriendsCup): Entry | null => { const w = c.rounds[c.rounds.length - 1][0].win; return w === undefined ? null : c.entries[w]; };
export const roundName = (c: FriendsCup, r: number) => ['Final', 'Semi-final', 'Quarter-final'][c.rounds.length - 1 - r];
export function validCup(x: unknown): x is FriendsCup {
  const c = x as FriendsCup; if (!c || c.v !== 1 || !['football', 'hurling', 'afl'].includes(c.code) || !['easy', 'medium', 'hard', 'advanced'].includes(c.level) || !Number.isFinite(c.half) || !Number.isFinite(c.seed) || !Array.isArray(c.entries) || !Array.isArray(c.rounds)) return false; const n = c.entries.length;
  return (n === 4 || n === 8) && c.entries.every(e => e && typeof e.name === 'string' && typeof e.team === 'string') && c.rounds.length === (n === 8 ? 3 : 2) && c.rounds.every((R, r) => Array.isArray(R) && R.length === n / 2 ** (r + 1) && R.every(t => t && [t.a, t.b].every(k => Number.isInteger(k) && k >= -1 && k < n)));
}
/** What a match that has just been played means for the people in it, by name. */
export function wordFor(c: FriendsCup, n: Next): string {
  const t = c.rounds[n.round][n.at]; if (t.win === undefined) return ''; const won = c.entries[t.win].name, lost = c.entries[t.win === t.a ? t.b : t.a].name;
  if (n.round === c.rounds.length - 1) return won ? `${won} wins the cup${lost ? `, and ${lost} is the runner-up` : ''}.` : `${lost} is the runner-up. The computer takes the cup.`;
  const on = `the ${roundName(c, n.round + 1).toLowerCase()}${c.rounds[n.round + 1].length > 1 ? 's' : ''}`; return won ? `${won} goes through to ${on}${lost ? `, and ${lost} is out` : ''}.` : `${lost} is out of the cup.`;
}
