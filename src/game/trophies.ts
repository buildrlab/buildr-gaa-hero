// The cabinet: every title won in any season or career, and the records set in matches. It outlives the seasons themselves.
import type { Code } from '../data/teams';
import type { Store } from './backup';
import { scoreline, total, type Score, type Scorer } from '../sim/types';

const KEY = 'gaa-hero-trophies', MOST = 400;
export interface Cup { id: string; what: string; team: string; year: number; code: Code; /** The player, in a career. */ who?: string }
/** What stands: the figure to beat, and the match it came in. */
export interface Best { n: number; text: string }
export type Kind = 'win' | 'score' | 'man';
export interface Cabinet { v: 1; cups: Cup[]; best: Partial<Record<Code, Partial<Record<Kind, Best>>>>; /** Players whose careers are over. */ past?: Past[] }
/** All that is left of a career once it has ended. */
export interface Past { name: string; code: Code; team: string; from: number; to: number; apps: number; goals: number; points: number; medals: number }
const CODES: Code[] = ['football', 'hurling', 'rules', 'afl'];

export function cabinet(S: Store): Cabinet {
  const none: Cabinet = { v: 1, cups: [], best: {} }; let x: Cabinet; try { x = JSON.parse(S.getItem(KEY) ?? 'null') as Cabinet; } catch { return none; } if (!x || x.v !== 1 || !Array.isArray(x.cups) || !x.best || typeof x.best !== 'object') return none;
  const cups = x.cups.filter(c => c && typeof c.id === 'string' && typeof c.what === 'string' && typeof c.team === 'string' && Number.isInteger(c.year) && CODES.includes(c.code) && (c.who === undefined || typeof c.who === 'string')), best: Cabinet['best'] = {};
  for (const c of CODES) for (const k of ['win', 'score', 'man'] as const) { const b = x.best[c]?.[k]; if (b && Number.isFinite(b.n) && typeof b.text === 'string') (best[c] ??= {})[k] = { n: b.n, text: b.text }; }
  const past = (Array.isArray(x.past) ? x.past : []).filter(p => p && typeof p.name === 'string' && typeof p.team === 'string' && CODES.includes(p.code) && [p.from, p.to, p.apps, p.goals, p.points, p.medals].every(n => Number.isInteger(n) && n >= 0)); return { v: 1, cups, best, ...(past.length ? { past } : {}) };
}
const put = (S: Store, C: Cabinet) => { try { S.setItem(KEY, JSON.stringify(C)); } catch { /* private window, or no room */ } };
interface Won { me: string; code?: Code; seed: number; honours: { year: number; what: string }[]; hero?: { name: string }; /** Each of these is a title of its own, as a friends' cup is. */ once?: boolean }
/** Puts a season's titles in the cabinet, each of them once. A career keeps its titles when he changes team, so there they go by his name. */
export function collect(S: Store, s: Won) {
  if (!s.honours.length) return; const C = cabinet(S), have = new Set(C.cups.map(c => c.id)), code = s.code ?? 'afl', add = s.honours.map(h => ({ id: `${s.hero ? `man ${s.hero.name}${s.once ? ` ${s.seed}` : ''}` : `${s.me} ${s.seed}`}|${code}|${h.year}|${h.what}`, what: h.what, team: s.me, year: h.year, code, ...(s.hero ? { who: s.hero.name } : {}) })).filter(c => !have.has(c.id)); if (!add.length) return; C.cups = [...C.cups, ...add].slice(-MOST); put(S, C);
}
/** Keeps a career that has ended, once. Somebody who never played a match leaves nothing behind. */
export function remember(S: Store, L: { name: string; log: { year: number; team: string; apps: number; goals: number; points: number }[] }, code: Code, medals: number): Past | null {
  const sum = (k: 'apps' | 'goals' | 'points') => L.log.reduce((n, y) => n + y[k], 0), end = L.log.at(-1); if (!end || !sum('apps')) return null;
  const p: Past = { name: L.name, code, team: end.team, from: L.log[0].year, to: end.year, apps: sum('apps'), goals: sum('goals'), points: sum('points'), medals }, C = cabinet(S), old = (C.past ?? []).filter(q => !(q.name === p.name && q.code === code && q.from === p.from)); C.past = [...old, p].slice(-60); put(S, C); return p;
}
export interface Played { code: Code; mine: 0 | 1; score: [Score, Score]; scorers: Scorer[]; names: [string, string]; level: string }
/** After a match against the computer. Returns what was beaten; a first match sets the marks without any fuss. */
export function measure(S: Store, m: Played): Kind[] {
  const C = cabinet(S), B = C.best[m.code] ??= {}, first = !Object.keys(B).length, me = m.score[m.mine], them = m.score[1 - m.mine as 0 | 1], line = `${m.names[m.mine]} ${scoreline(me)}, ${m.names[1 - m.mine]} ${scoreline(them)}, on ${m.level}`, out: Kind[] = [], by = new Map<string, number>();
  for (const q of m.scorers) if (q.side === m.mine) by.set(q.p, (by.get(q.p) ?? 0) + VALUE[m.code][q.kind]); const top = [...by].sort((a, b) => b[1] - a[1])[0];
  const go = (k: Kind, n: number, text: string) => { if (n > 0 && n > (B[k]?.n ?? 0)) { B[k] = { n, text }; out.push(k); } }; go('win', total(me) - total(them), line); go('score', total(me), line); if (top) go('man', top[1], `${top[0]} for ${line}`); if (out.length) put(S, C); return first ? [] : out;
}
const G = { goal: 3, two: 2, point: 1, over: 3, behind: 1 }, VALUE: Record<Code, Record<Scorer['kind'], number>> = { football: G, hurling: G, rules: { ...G, goal: 6 }, afl: { ...G, goal: 6 } };
