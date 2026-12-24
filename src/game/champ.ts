// The championship: provinces first, then the All-Ireland series in its 2026 shape. Pure data, so it can be saved and tested.
import { TEAMS, rating, team, teamsFor, type Code } from '../data/teams';
import { Rng } from '../sim/rng';
import type { Level } from '../sim/types';

export interface Fixture { a: string; b: string; ground: string; score?: [string, string]; win?: string }
export interface Round { name: string; fx: Fixture[] }
export interface Champ { v: 1; code: Code; me: string; level: Level; half: number; seed: number; n: number; stage: string; alive: Record<string, string[]>; champs: string[]; beaten: string[]; pools: Record<string, string[]>; round: Round; hist: Round[]; over: '' | 'won' | 'out'; winner: string }

const PROV = ['Connacht', 'Leinster', 'Munster', 'Ulster'], FINAL_AT: Record<string, string> = { Ulster: 'clones', Leinster: 'croke', Connacht: 'machale', Munster: 'semple' };
const steps = (n: number) => Math.ceil(Math.log2(n));
const rnd = (c: Champ) => new Rng(c.seed * 131 + c.n++ * 7919 + 17);
const shuffle = <T>(L: T[], r: Rng) => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
export const provinceOf = (id: string, code: Code) => { const t = team(id); if (code === 'hurling') return t.province === 'Munster' ? 'Munster' : 'Leinster'; return PROV.includes(t.province) ? t.province : 'Connacht'; };

export function newChamp(code: Code, me: string, level: Level, half: number, seed: number): Champ {
  const c: Champ = { v: 1, code, me, level, half, seed, n: 0, stage: 'province', alive: {}, champs: [], beaten: [], pools: {}, round: { name: '', fx: [] }, hist: [], over: '', winner: '' };
  for (const t of teamsFor(code)) { if (code === 'football' && t.id === 'kilkenny' && me !== 'kilkenny') continue; (c.alive[provinceOf(t.id, code)] ??= []).push(t.id); } draw(c); settle(c); return c;
}
export const myFixture = (c: Champ) => (c.over ? null : c.round.fx.find(f => !f.win && (f.a === c.me || f.b === c.me)) ?? null);
/** Put in the result of my match, play out everyone else's, and move on to my next one. */
export function record(c: Champ, win: string, score: [string, string]) { const f = myFixture(c); if (!f) return; f.win = win; f.score = score; if (win !== c.me && !secondChance(c)) c.over = 'out'; settle(c); }
const secondChance = (c: Champ) => c.stage === 'province' || c.stage === '1' || c.stage === '2';

/** Play every match that is not mine, round after round, until I have one to play or it is all over. */
function settle(c: Champ) {
  for (let guard = 0; guard < 24; guard++) { for (const f of c.round.fx) if (!f.win) { if (!c.over && (f.a === c.me || f.b === c.me)) return; quick(c, f); } c.hist.push(c.round); if (c.stage === 'F') { c.winner = c.round.fx[0].win!; if (c.winner === c.me) c.over = 'won'; else if (!c.over) c.over = 'out'; c.round = { name: '', fx: [] }; return; } advance(c); }
}
function quick(c: Champ, f: Fixture) {
  const r = rnd(c), A = rating(team(f.a), c.code), B = rating(team(f.b), c.code), base = c.code === 'hurling' ? 23 : 18; let d = Math.round((A - B) * .3 + 1 + r.normal(4.5)); if (!d) d = A >= B ? 1 : -1; const sum = Math.max(16, base * 2 + r.normal(6)), hi = Math.max(8, Math.round((sum + Math.abs(d)) / 2)), lo = Math.max(3, hi - Math.abs(d)); const w = (t: number) => { const g = Math.min(Math.floor(t / 5), [0, 1, 1, 2, 2, 3][Math.floor(r.next() * 6)]); return `${g}-${String(t - g * 3).padStart(2, '0')}`; }; f.score = d > 0 ? [w(hi), w(lo)] : [w(lo), w(hi)]; f.win = d > 0 ? f.a : f.b;
}
const loser = (f: Fixture) => (f.win === f.a ? f.b : f.a);
const at = (id: string) => team(id).ground;

/** Set the fixtures for the next step in the provinces: small ones wait for the big ones, so that all the finals fall together. */
function draw(c: Champ) {
  const left = Math.max(...Object.values(c.alive).map(L => steps(L.length))), r = rnd(c), fx: Fixture[] = []; for (const p of Object.keys(c.alive).sort()) { const L = c.alive[p]; if (L.length < 2 || steps(L.length) < left) continue; const full = 2 ** (steps(L.length) - 1), ties = L.length - full, by = L.slice().sort((x, y) => rating(team(x), c.code) - rating(team(y), c.code)); const inn = shuffle(ties * 2 < L.length ? by.slice(0, ties * 2) : by.slice(), r); for (let i = 0; i + 1 < inn.length; i += 2) fx.push({ a: inn[i], b: inn[i + 1], ground: L.length === 2 ? FINAL_AT[p] : at(inn[i]) }); }
  c.round = { name: left === 1 ? 'Provincial finals' : left === 2 ? 'Provincial semi-finals' : left === 3 ? 'Provincial quarter-finals' : 'Provincial first round', fx };
}
function pair(c: Champ, name: string, stage: string, H: string[], A: string[], croke = false) { c.stage = stage; c.round = { name, fx: H.map((h, i) => ({ a: h, b: A[i], ground: croke ? 'croke' : at(h) })) }; }
function advance(c: Champ) {
  const R = c.round, W = R.fx.map(f => f.win!), L = R.fx.map(loser), r = rnd(c);
  if (c.stage === 'province') {
    const fin = R.name === 'Provincial finals'; for (const f of R.fx) { const p = provinceOf(f.a, c.code); c.alive[p] = c.alive[p].filter(x => x !== loser(f)); } if (!fin) return draw(c); c.champs = W; c.beaten = L; const inn = [...W, ...L], pool = teamsFor(c.code).filter(t => !inn.includes(t.id) && (t.id !== 'kilkenny' || c.code === 'hurling' || c.me === t.id)).sort((x, y) => (y.id === c.me ? 999 : rating(y, c.code)) - (x.id === c.me ? 999 : rating(x, c.code))).map(t => t.id);
    if (c.code === 'hurling') return pair(c, 'All-Ireland quarter-finals', 'QF', L, shuffle(pool.slice(0, 2), r)); return pair(c, 'All-Ireland round 1', '1', shuffle(inn, r), shuffle(pool.slice(0, 8), r));
  }
  if (c.stage === '1') { const w = shuffle(W, r), l = shuffle(L, r); c.stage = '2'; c.round = { name: 'All-Ireland round 2', fx: [...[0, 2, 4, 6].map(i => ({ a: w[i], b: w[i + 1], ground: at(w[i]) })), ...[0, 2, 4, 6].map(i => ({ a: l[i], b: l[i + 1], ground: at(l[i]) }))] }; if (c.over === 'out') return; return; }
  if (c.stage === '2') { c.pools.q = W.slice(0, 4); if (L.slice(4).includes(c.me)) c.over = 'out'; return pair(c, 'All-Ireland round 3', '3', L.slice(0, 4), shuffle(W.slice(4), r)); }
  if (c.stage === '3') return pair(c, 'All-Ireland quarter-finals', 'QF', c.pools.q, shuffle(W, r), true);
  if (c.stage === 'QF') { if (c.code === 'hurling') return pair(c, 'All-Ireland semi-finals', 'SF', c.champs, shuffle(W, r), true); const w = shuffle(W, r); return pair(c, 'All-Ireland semi-finals', 'SF', [w[0], w[2]], [w[1], w[3]], true); }
  pair(c, 'All-Ireland final', 'F', [W[0]], [W[1]], true);
}
/** Where I stand, in one line. */
export function standing(c: Champ) {
  const f = myFixture(c); if (c.over === 'won') return `${team(c.me).name} are All-Ireland champions!`; if (c.over === 'out') return `${team(c.me).name} are out. ${team(c.winner).name} won the All-Ireland.`; if (!f) return ''; return `${c.round.name}: ${team(f.a).name} v ${team(f.b).name}`;
}
export const validChamp = (c: unknown): c is Champ => { const q = c as Champ; return !!q && q.v === 1 && TEAMS.some(t => t.id === q.me) && Array.isArray(q.hist) && !!q.round && Array.isArray(q.round.fx); };
