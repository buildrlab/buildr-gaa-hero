// A full season for one county: the league, the provinces, then the race for Sam Maguire or Liam MacCarthy, year after year.
// Pure data in and out, so that it can be saved, loaded and tested without a screen.
import { DIVISIONS, DIV_NAMES, DRAW_2027, FINAL_GROUND, FIRST_YEAR, HURLING_GROUPS, TAILTEANN_HOLDER, type Tree } from '../data/formats';
import { club, clubsFor, isClub } from '../data/clubs';
import { homeOf } from '../data/grounds';
import { canPlay, rating, team, teamsFor, type Code } from '../data/teams';
import { Rng } from '../sim/rng';
import type { Level } from '../sim/types';
import { newMen, people, rest, type Man } from './squad';
import { elsewhere, lessBy, overDue, playAhead, sized, type Other } from './elsewhere';
import { tide, winter, type Winter } from './winter';

export type CompId = 'league' | 'leagueFinal' | 'province' | 'sam' | 'tailteann' | 'munster' | 'leinster' | 'mcdonagh' | 'liam' | 'county' | 'club';
/** Goals and points, with two-pointers already counted as two. */
export type Tally = [number, number];
export interface Fixture { comp: CompId; /** Division, or the round's own name inside its competition. */ tag: string; a: string; b: string; ground: string; score?: [Tally, Tally]; /** The winner, or 'draw'. */ win?: string; pens?: boolean; /** Played already, while my own match was on, and not told yet. */ due?: { score: [Tally, Tally]; win: string } }
export interface Week { name: string; fx: Fixture[] }
export type Stage = 'league' | 'leagueFinals' | 'province' | 'r1' | 'r2' | 'r3' | 'qf' | 'sf' | 'final' | 'groups' | 'mcSemi' | 'hurlingFinals' | 'cGroups' | 'cQf' | 'cSf' | 'cFinal' | 'cAiSf' | 'cAiFinal' | 'done';
export interface Honour { year: number; what: string }
export interface Season {
  v: 2; year: number; code: Code; me: string; level: Level; half: number; seed: number; draws: number; withLeague: boolean;
  /** By how much he won or lost the last two matches played by hand at this level. */ tried?: number[]; stage: Stage; step: number; week: Week; past: Week[];
  divisions: string[][]; groups: Record<string, string[]>; trees: Record<string, Tree>; holder: string;
  /** Who is still involved, kept between rounds. */ pool: Record<string, string[]>;
  /** The county that a dream team stands in for. */ takes?: string;
  /** This week's training, and how often each kind was done this year. */ train?: string; trained?: Record<string, number>;
  winners: Record<string, string>; honours: Honour[]; men: Man[]; /** The panel's names when this was saved. */ roll?: string[]; /** The first year, once there has been a second. */ began?: number; /** Men of the published panel who have stepped away. */ gone?: string[]; note: string; over: boolean;
}
export interface Row { id: string; p: number; w: number; d: number; l: number; f: number; a: number; pts: number }

const GROUP: CompId[] = ['league', 'munster', 'leinster', 'mcdonagh'];
/** A match that must have a winner on the day. */
export const knockout = (f: Fixture) => (f.comp === 'county' ? !f.tag.startsWith('Group') : !GROUP.includes(f.comp) || f.tag === 'Final' || f.tag === 'Semi-final');
export const points = (t: Tally) => t[0] * 3 + t[1];
export const tallyText = (t: Tally) => `${t[0]}-${String(t[1]).padStart(2, '0')}`;
const COMP_NAME: Record<CompId, string> = { league: 'National League', leagueFinal: 'League final', province: 'Provincial championship', sam: 'Sam Maguire', tailteann: 'Tailteann Cup', munster: 'Munster championship', leinster: 'Leinster championship', mcdonagh: 'Joe McDonagh Cup', liam: 'Liam MacCarthy', county: 'County championship', club: 'All-Ireland club championship' };
export const compName = (c: CompId) => COMP_NAME[c];
export const topCup = (code: Code) => (code === 'football' ? 'Sam Maguire' : 'Liam MacCarthy');

const rng = (s: Season) => new Rng(s.seed * 131 + s.year * 977 + s.draws++ * 7919 + 17);
function shuffle<T>(list: T[], r: Rng): T[] { const L = list.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }
const home = (id: string, code?: Code) => homeOf(team(id), code);
/** This season belongs to a club, not a county. */
export const clubSeason = (s: Season) => isClub(s.me);
export const topKey = (s: Season) => (clubSeason(s) ? 'club' : s.code === 'football' ? 'sam' : 'liam');
const loser = (f: Fixture) => (f.win === f.a ? f.b : f.a);
const strength = (id: string, code: Code) => rating(team(id), code);

// ---------- starting out
export function counties(code: Code) { return teamsFor(code); }
/** How a county stands among the others, for somebody who doesn't know the game. */
export function chances(id: string, code: Code): string {
  const L = counties(code), me = rating(team(id), code), at = L.filter(t => rating(team(t.id), code) > me).length / L.length, what = code === 'hurling' ? 'hurling' : 'football', name = team(id).name;
  return at < .2 ? `${name} are one of the strongest counties in ${what}.` : at < .6 ? `${name} are a good county in ${what}, with better ones to beat.` : `${name} are one of the weaker counties in ${what}, so this will be a hard season. For an easier one, press Change team.`;
}
/** New York and Kilkenny play no league football. */
export const inLeague = (id: string, code: Code) => DIVISIONS[code].some(d => d.includes(id));

export function newSeason(code: Code, me: string, level: Level, half: number, seed: number, withLeague: boolean, takes = '', year = FIRST_YEAR): Season {
  const groups = Object.fromEntries(Object.entries(HURLING_GROUPS).map(([k, v]) => [k, v.slice()]));
  // Kerry hurl a grade lower this year. If you pick them, they take the last place in the Joe McDonagh Cup.
  const place = takes || me; if (code === 'hurling' && !Object.values(groups).flat().includes(place)) groups.mcdonagh[groups.mcdonagh.length - 1] = place;
  const s: Season = { v: 2, year, code, me, level, half, seed, draws: 0, withLeague, stage: 'league', step: 0, week: { name: '', fx: [] }, past: [], divisions: DIVISIONS[code].map(d => d.map(x => (x === takes ? me : x))), groups: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.map(x => (x === takes ? me : x))])), trees: {}, holder: takes === TAILTEANN_HOLDER ? me : TAILTEANN_HOLDER, ...(takes ? { takes } : {}), pool: {}, winners: {}, honours: [], men: newMen(me, code), note: '', over: false };
  begin(s); return s;
}
function begin(s: Season) {
  s.step = 0; s.past = []; s.pool = {}; s.winners = {}; s.over = false; s.week = { name: '', fx: [] }; if (clubSeason(s)) { clubGroups(s); s.stage = 'cGroups'; schedule(s); settle(s); return; }
  s.trees = s.code === 'football' ? provincialTrees(s) : {};
  s.stage = s.withLeague && inLeague(s.takes ?? s.me, s.code) ? 'league' : s.code === 'football' ? 'province' : 'groups';
  schedule(s); settle(s);
}
/** Into the next year, with the divisions, the groups and the Tailteann Cup place as the last one left them. */
/** Into the new year. Returns what the winter changed. */
export function nextYear(s: Season): Winter | null {
  if (!s.over) return null; if (clubSeason(s)) { /* a new draw every year */ } else if (s.withLeague) promote(s); if (clubSeason(s)) { /* nothing goes up or down */ } else if (s.code === 'hurling') swapHurling(s); else s.holder = s.winners.tailteann ?? s.holder;
  s.began ??= s.year; s.year++; const w = winter(s, () => people(s.men, s.me, s.code)); s.men = s.men.map(m => ({ ...m, out: 0, what: '', ban: 0, tired: 0, form: m.form * .4, apps: 0, goals: 0, points: 0, reds: 0, rated: [] })); s.trained = {}; begin(s); return w;
}
function promote(s: Season) {
  const T = s.divisions.map((_, i) => table(s, 'league', DIV_NAMES[s.code][i]).map(r => r.id)); if (T.some(t => !t.length)) return;
  const next = T.map(t => t.slice()); for (let i = 0; i + 1 < T.length; i++) { const down = T[i].slice(-2), up = T[i + 1].slice(0, 2); next[i] = [...next[i].filter(x => !down.includes(x)), ...up]; next[i + 1] = [...down, ...next[i + 1].filter(x => !up.includes(x))]; } s.divisions = next;
}
function swapHurling(s: Season) {
  const up = s.winners.mcdonagh, G = s.groups; if (!up) return; const toMunster = team(up).province === 'Munster', K = toMunster ? 'munster' : 'leinster', last = table(s, K, '').at(-1)?.id; G.mcdonagh = G.mcdonagh.filter(x => x !== up); G[K].push(up);
  if (last && G[K].length > (toMunster ? 5 : 6) && !(toMunster && last !== 'kerry')) { G[K] = G[K].filter(x => x !== last); G.mcdonagh.push(last); } else if (G.mcdonagh.length < 6) { const spare = entrantsOf(s).find(x => !Object.values(G).flat().includes(x)); if (spare) G.mcdonagh.push(spare); }
}

// ---------- draws
/** Everyone in this championship. Kilkenny have no senior football team, so they are in only if you pick them. */
export const entrantsOf = (s: Season) => teamsFor(s.code).map(t => t.id).filter(x => s.code === 'hurling' || x !== 'kilkenny' || (s.takes ?? s.me) === x).map(x => (x === s.takes ? s.me : x));
const provinceOf = (id: string) => { const p = team(id).province; return ['Connacht', 'Leinster', 'Munster', 'Ulster'].includes(p) ? p : 'Connacht'; };
function provincialTrees(s: Season): Record<string, Tree> {
  const extra = (s.takes ?? s.me) === 'kilkenny', swap = (t: Tree): Tree => (typeof t === 'string' ? (t === s.takes ? s.me : t) : [swap(t[0]), swap(t[1])]); if (s.year === FIRST_YEAR) { const D = structuredClone(DRAW_2027); if (extra) ((D.Leinster as [Tree, Tree])[1] as [Tree, Tree])[1] = ['louth', ['wicklow', 'kilkenny']]; for (const p in D) D[p] = swap(D[p]); return D; }
  return treesOf(s, entrantsOf(s));
}
/** A knockout draw in each province, with the weakest meeting early where the numbers are uneven. */
function treesOf(s: Season, all: string[]): Record<string, Tree> {
  const out: Record<string, Tree> = {}; for (const p of ['Connacht', 'Leinster', 'Munster', 'Ulster']) {
    const r = rng(s), L = all.filter(id => provinceOf(id) === p); if (!L.length) continue; const full = 2 ** Math.floor(Math.log2(L.length)), ties = L.length - full;
    const byRank = L.slice().sort((x, y) => strength(x, s.code) - strength(y, s.code)), early = shuffle(byRank.slice(0, Math.max(ties * 2, 0)), r); let slots: Tree[] = [...Array(ties)].map((_, i) => [early[i * 2], early[i * 2 + 1]] as Tree); slots = shuffle([...slots, ...byRank.slice(ties * 2)], r);
    while (slots.length > 1) slots = slots.reduce<Tree[]>((a, _, i) => (i % 2 ? a : [...a, [slots[i], slots[i + 1]] as Tree]), []); out[p] = slots[0];
  } return out;
}
/** The county's senior clubs, in groups of four. A small county has one group, and a county with hardly any clubs goes straight to its final. */
function clubGroups(s: Season) {
  const c = club(s.me)!.county, all = clubsFor(s.code, c).map(q => q.id).sort((a, b) => strength(b, s.code) - strength(a, s.code)), n = all.length >= 16 ? 16 : all.length >= 8 ? 8 : Math.min(6, all.length), L = all.slice(0, n); if (!L.includes(s.me)) L[L.length - 1] = s.me;
  s.groups = {}; const k = n >= 16 ? 4 : n >= 8 ? 2 : n >= 4 ? 1 : 0; s.pool.entered = L; if (!k) return; const r = rng(s), pots: string[][] = []; for (let i = 0; i < L.length; i += k) pots.push(shuffle(L.slice(i, i + k), r)); for (let g = 0; g < k; g++) s.groups[`Group ${'ABCD'[g]}`] = pots.map(q => q[g]).filter(Boolean);
}
/** Who comes out of each of the other counties: usually one of the best few clubs. */
function countyChampion(s: Season, county: string): string | null { const r = rng(s), L = clubsFor(s.code, county).map(c => ({ id: c.id, v: strength(c.id, s.code) + r.normal(3.2) })).sort((a, b) => b.v - a.v); return L[0]?.id ?? null; }
const height = (t: Tree): number => (typeof t === 'string' ? 0 : 1 + Math.max(height(t[0]), height(t[1])));
/** The ties at this depth of a bracket: 0 is the final. */
function tiesAt(t: Tree, depth: number): [string, string][] { if (typeof t === 'string') return []; if (depth === 0) return typeof t[0] === 'string' && typeof t[1] === 'string' ? [[t[0], t[1]]] : []; return [...tiesAt(t[0], depth - 1), ...tiesAt(t[1], depth - 1)]; }
function resolve(t: Tree, won: Map<string, string>): Tree { if (typeof t === 'string') return t; if (typeof t[0] === 'string' && typeof t[1] === 'string') return won.get(t[0] + t[1]) ?? t; return [resolve(t[0], won), resolve(t[1], won)]; }

/** Everyone plays everyone once (or twice), one match a week each. */
export function roundRobin(ids: string[], twice = false): [string, string][][] {
  const L = ids.length % 2 ? [...ids, ''] : ids.slice(), n = L.length, out: [string, string][][] = [], odd = ids.length % 2; // home matches are shared out: nobody has more than one too many
  for (let w = 0; w < n - 1; w++) { const day: [string, string][] = []; for (let i = 0; i < n / 2; i++) { const a = L[i], b = L[n - 1 - i]; if (a && b) day.push((odd ? (ids.indexOf(b) - ids.indexOf(a) + n - 1) % (n - 1) : i || w) % 2 ? [a, b] : [b, a]); } out.push(day); L.splice(1, 0, L.pop()!); }
  return twice ? [...out, ...out.map(d => d.map(([a, b]) => [b, a] as [string, string]))] : out;
}
const met = (s: Season, a: string, b: string) => [...s.past, s.week].some(w => w.fx.some(f => f.comp !== 'league' && f.comp !== 'leagueFinal' && ((f.a === a && f.b === b) || (f.a === b && f.b === a))));
/** Pair two pots (or one pot with itself), avoiding a repeat where the draw allows it. */
function drawPairs(s: Season, H: string[], A?: string[]): [string, string][] {
  const r = rng(s); let best: [string, string][] = [], few = 99; for (let k = 0; k < 40 && few; k++) { const h = shuffle(H, r), a = A ? shuffle(A, r) : h.splice(h.length / 2), P = h.map((x, i) => [x, a[i]] as [string, string]), n = P.filter(([x, y]) => met(s, x, y)).length; if (n < few) { few = n; best = P; } } return best;
}
const ties = (comp: CompId, tag: string, P: [string, string][], ground?: string): Fixture[] => P.map(([a, b]) => ({ comp, tag, a, b, ground: ground ?? home(a) }));

/** Which 16 football counties race for Sam: the provincial finalists, the Tailteann Cup holders, then the best of the league. */
export function samField(s: Season): { finalists: string[]; rest: string[]; others: string[] } {
  const finalists = [...s.pool.champs, ...s.pool.beaten], order = leagueOrder(s).filter(x => !finalists.includes(x)), rest = finalists.includes(s.holder) || !order.includes(s.holder) ? [] : [s.holder];
  for (const x of order) if (rest.length < 16 - finalists.length && !rest.includes(x)) rest.push(x); const all = entrantsOf(s); return { finalists, rest, others: all.filter(x => !finalists.includes(x) && !rest.includes(x)) };
}
/** Every league county from first to last, by this year's tables, or by last year's when no league was played. */
export function leagueOrder(s: Season): string[] { return s.divisions.flatMap((d, i) => { const T = table(s, 'league', DIV_NAMES[s.code][i]); return T.length && T[0].p ? T.map(r => r.id) : d; }); }

// ---------- tables
export function table(s: Season, comp: CompId, tag: string): Row[] {
  const F = [...s.past, s.week].flatMap(w => w.fx).filter(f => f.comp === comp && f.tag !== 'Final' && f.tag !== 'Semi-final' && (!tag || f.tag === tag)), ids = comp === 'league' ? s.divisions[DIV_NAMES[s.code].indexOf(tag)] ?? [] : comp === 'county' ? s.groups[tag] ?? [] : s.groups[comp] ?? [], T = new Map<string, Row>(ids.map(id => [id, { id, p: 0, w: 0, d: 0, l: 0, f: 0, a: 0, pts: 0 }]));
  for (const f of F) { if (!f.win || !f.score) continue; const [x, y] = f.score.map(points); for (const [id, me, them] of [[f.a, x, y], [f.b, y, x]] as [string, number, number][]) { const r = T.get(id); if (!r) continue; r.p++; r.f += me; r.a += them; if (f.win === 'draw') { r.d++; r.pts++; } else if (f.win === id) { r.w++; r.pts += 2; } else r.l++; } }
  const L = [...T.values()].sort((x, y) => y.pts - x.pts || (y.f - y.a) - (x.f - x.a) || y.f - x.f);
  // two counties level on points are split by their own meeting; three or more by scoring difference
  for (let i = 0; i + 1 < L.length; i++) { const same = L.filter(r => r.pts === L[i].pts); if (same.length !== 2 || L[i].pts !== L[i + 1].pts) continue; const g = F.find(f => f.win && ((f.a === L[i].id && f.b === L[i + 1].id) || (f.b === L[i].id && f.a === L[i + 1].id))); if (g?.win === L[i + 1].id) [L[i], L[i + 1]] = [L[i + 1], L[i]]; }
  return L;
}
export function myTable(s: Season): { name: string; rows: Row[]; comp: CompId } | null {
  if (clubSeason(s)) { const g = Object.keys(s.groups).find(k => s.groups[k].includes(s.me)); return g ? { name: g, rows: table(s, 'county', g), comp: 'county' } : null; }
  if (s.stage === 'league' || s.stage === 'leagueFinals') { const i = s.divisions.findIndex(d => d.includes(s.me)); return { name: DIV_NAMES[s.code][i], rows: table(s, 'league', DIV_NAMES[s.code][i]), comp: 'league' }; }
  if (s.code === 'hurling') { const g = Object.keys(s.groups).find(k => s.groups[k].includes(s.me)) as CompId | undefined; if (g) return { name: compName(g), rows: table(s, g, ''), comp: g }; } return null;
}

// ---------- the calendar
const PROV_ROUND = ['Provincial finals', 'Provincial semi-finals', 'Provincial quarter-finals', 'Provincial first round', 'Provincial preliminary round'];
/** Set the fixtures for the stage and step that the season is at. */
function schedule(s: Season) {
  const N = DIV_NAMES[s.code]; s.week = { name: '', fx: [] };
  if (s.stage === 'league') { s.week.name = `League, round ${s.step + 1}`; s.divisions.forEach((d, i) => { for (const [a, b] of roundRobin(d, d.length === 4)[s.step] ?? []) s.week.fx.push({ comp: 'league', tag: N[i], a, b, ground: home(a, s.code) }); }); }
  else if (s.stage === 'leagueFinals') { s.week.name = 'League finals'; s.divisions.forEach((_, i) => { const [a, b] = table(s, 'league', N[i]); s.week.fx.push({ comp: 'leagueFinal', tag: N[i], a: a.id, b: b.id, ground: 'croke' }); }); }
  else if (s.stage === 'province') { const top = Math.max(...Object.values(s.trees).map(height)); s.step = top - 1; s.week.name = PROV_ROUND[s.step]; for (const p in s.trees) for (const [a, b] of tiesAt(s.trees[p], s.step)) s.week.fx.push({ comp: 'province', tag: p, a, b, ground: s.step === 0 ? FINAL_GROUND[p] : isClub(a) ? home(club(a)!.county, s.code) : home(a, s.code) }); }
  else if (s.stage === 'cGroups') { s.week.name = `County championship, round ${s.step + 1}`; for (const g in s.groups) for (const [a, b] of roundRobin(s.groups[g])[s.step] ?? []) s.week.fx.push({ comp: 'county', tag: g, a, b, ground: home(a, s.code) }); }
  else if (s.stage === 'groups') { s.week.name = `Championship, round ${s.step + 1}`; for (const g of ['munster', 'leinster', 'mcdonagh'] as const) for (const [a, b] of roundRobin(s.groups[g])[s.step] ?? []) s.week.fx.push({ comp: g, tag: `Round ${s.step + 1}`, a, b, ground: home(a, s.code) }); }
}
const LENGTH = (s: Season) => Math.max(...s.divisions.map(d => roundRobin(d, d.length === 4).length));

/** Everyone else's matches for this week, then on to the next, until there is one of mine to play or the year is over. */
function settle(s: Season) {
  for (let guard = 0; guard < 60 && s.stage !== 'done'; guard++) { if (myFixture(s)) return; for (const f of s.week.fx) if (!f.win) quick(s, f); if (s.week.fx.length) s.past.push(s.week); advance(s); }
}
export const myFixture = (s: Season): Fixture | null => (s.stage === 'done' ? null : s.week.fx.find(f => !f.win && (f.a === s.me || f.b === s.me)) ?? null);
/** The result of my match. A draw stands in the league and the groups; elsewhere the match engine always finds a winner. */
export function record(s: Season, score: [Tally, Tally], pensWinner = '') {
  const f = myFixture(s); if (!f) return false; const d = points(score[0]) - points(score[1]); if (!d && !pensWinner && knockout(f)) return false;
  f.score = score; f.win = pensWinner || (d > 0 ? f.a : d < 0 ? f.b : 'draw'); if (pensWinner) f.pens = true; return true;
}
/** After the match and its aftermath are dealt with: play the rest of the week and move on. */
export function moveOn(s: Season) { if (myFixture(s)) return; const weeks = s.past.length; settle(s); rest(s.men, Math.max(0, s.past.length - weeks - 1)); }

/** Somebody else's match. Margins, totals and goals are about those of 2026 in the GAA's reports: football is won by 6 or 7 points and hurling by 8 or 9, and hurling's best score far more than its smaller counties. */
function quick(s: Season, f: Fixture) {
  if (overDue(f)) return;
  const r = rng(s), A = strength(f.a, s.code) + tide(s, f.a), B = strength(f.b, s.code) + tide(s, f.b), hurl = s.code === 'hurling', local = clubSeason(s) ? .8 : 1, neutral = f.ground !== home(f.a, s.code), level = (A + B) / 2 - 75;
  let d = Math.round(((A - B) * .38 + (neutral ? 0 : 1.2) + r.normal(hurl ? 8.4 : 6.4)) * local); if (!d && knockout(f)) d = A >= B ? 1 : -1;
  const k = sized(s.half, 15); d = lessBy(d, k); /* as long as my own matches, so that scores and score difference compare fairly */
  const sum = Math.max(18 * k, Math.abs(d) + 10 * k, ((hurl ? 51 + level * .42 : 45 + level * .13) + r.normal(7)) * local * k), hi = Math.round((sum + Math.abs(d)) / 2), lo = hi - Math.abs(d);
  const split = (t: number): Tally => { let g = 0; const want = Math.max(.35, hurl ? t * .11 - 1.3 : t * .075 - .3); for (let k = 0; k < 6; k++) if (r.chance(want / 6)) g++; g = Math.min(g, Math.floor(t / 5)); return [g, t - g * 3]; };
  f.score = d >= 0 ? [split(hi), split(lo)] : [split(lo), split(hi)]; f.win = d > 0 ? f.a : d < 0 ? f.b : 'draw';
}
/** The rest of this week's matches, which go on while mine does. */
export function meanwhile(s: Season, f: Fixture): Other[] { playAhead(s.week.fx, f, g => quick(s, g)); return elsewhere(s.week.fx, f, g => (g.comp === f.comp ? (g.tag === f.tag ? 2 : 1) : f.comp === 'county' || f.comp === 'league' ? 0 : .5)); }
const of = (w: Week, comp: CompId, tag = '') => w.fx.filter(f => f.comp === comp && (!tag || f.tag === tag));
const won = (F: Fixture[]) => F.map(f => f.win!), lost = (F: Fixture[]) => F.map(loser);
function honour(s: Season, what: string, id: string, key: string) { s.winners[key] = id; if (id === s.me) s.honours.push({ year: s.year, what }); }

function advance(s: Season) {
  const w = s.past.at(-1) ?? { name: '', fx: [] }, P = s.pool, countyGround = clubSeason(s) ? home(club(s.me)!.county, s.code) : '', foot = s.code === 'football', go = (stage: Stage, name: string, fx: Fixture[]) => { s.stage = stage; s.step = 0; s.week = { name, fx }; };
  switch (s.stage) {
    case 'league': s.step++; if (s.step >= LENGTH(s)) s.stage = 'leagueFinals'; return schedule(s);
    case 'leagueFinals': for (const f of w.fx) honour(s, `National League ${f.tag}`, f.win!, 'league ' + f.tag); s.step = 0; s.stage = foot ? 'province' : 'groups'; return schedule(s);
    case 'province': {
      const map = new Map(w.fx.map(f => [f.a + f.b, f.win!])); for (const p in s.trees) s.trees[p] = resolve(s.trees[p], map); if (s.step > 0) return schedule(s);
      if (clubSeason(s)) { for (const f of w.fx) honour(s, `${f.tag} club champions`, f.win!, f.tag); const C = Object.values(s.trees).filter((t): t is string => typeof t === 'string'); if (C.length < 4) P.bye = C.splice(2); return go('cAiSf', 'All-Ireland club semi-finals', ties('club', 'Semi-final', drawPairs(s, C), 'semple')); }
      for (const f of w.fx) honour(s, `${f.tag} champions`, f.win!, f.tag); P.champs = won(w.fx); P.beaten = lost(w.fx); const q = samField(s), late = [...(q.others.includes('newyork') ? ['newyork'] : []), ...q.others.filter(x => x !== 'newyork').reverse()].slice(0, q.others.length - 16); P.late = late; P.sam = [...q.finalists, ...q.rest];
      return go('r1', 'All-Ireland series, round 1', [...ties('sam', 'Round 1', drawPairs(s, q.finalists, q.rest)), ...ties('tailteann', 'Round 1', drawPairs(s, q.others.filter(x => !late.includes(x))))]);
    }
    case 'r1': { const S = of(w, 'sam'), T = of(w, 'tailteann'); return go('r2', 'All-Ireland series, round 2', [...ties('sam', 'Round 2A', drawPairs(s, won(S))), ...ties('sam', 'Round 2B', drawPairs(s, lost(S))), ...ties('tailteann', 'Round 2A', drawPairs(s, won(T))), ...ties('tailteann', 'Round 2B', drawPairs(s, lost(T)))]); }
    case 'r2': {
      const fx: Fixture[] = []; for (const c of ['sam', 'tailteann'] as const) { const A = of(w, c, 'Round 2A'), B = of(w, c, 'Round 2B'); P[c + 'Q'] = won(A); fx.push(...ties(c, 'Round 3', drawPairs(s, lost(A), won(B)))); }
      const through = shuffle(P.tailteannQ, rng(s)), meet = through.splice(0, P.late.length); P.tailteannQ = through; for (let i = 0; i < meet.length; i++) fx.push(...ties('tailteann', 'Preliminary quarter-final', [[meet[i], P.late[i]]])); return go('r3', 'All-Ireland series, round 3', fx);
    }
    case 'r3': return go('qf', 'All-Ireland quarter-finals', [...ties('sam', 'Quarter-final', drawPairs(s, P.samQ, won(of(w, 'sam'))), 'croke'), ...ties('tailteann', 'Quarter-final', drawPairs(s, [...P.tailteannQ, ...won(of(w, 'tailteann', 'Preliminary quarter-final'))], won(of(w, 'tailteann', 'Round 3'))))]);
    case 'qf': if (foot) return go('sf', 'All-Ireland semi-finals', [...ties('sam', 'Semi-final', drawPairs(s, won(of(w, 'sam'))), 'croke'), ...ties('tailteann', 'Semi-final', drawPairs(s, won(of(w, 'tailteann'))), 'croke')]); return go('sf', 'All-Ireland semi-finals', ties('liam', 'Semi-final', drawPairs(s, P.champs, won(w.fx)), 'croke'));
    case 'sf': return go('final', 'All-Ireland final', foot ? [...ties('sam', 'Final', [won(of(w, 'sam')) as [string, string]], 'croke'), ...ties('tailteann', 'Final', [won(of(w, 'tailteann')) as [string, string]], 'croke')] : ties('liam', 'Final', [won(w.fx) as [string, string]], 'croke'));
    case 'final': for (const f of w.fx) honour(s, `${compName(f.comp)} ${f.comp === 'tailteann' ? 'winners' : 'and the All-Ireland'}`, f.win!, f.comp); s.stage = 'done'; s.over = true; s.week = { name: '', fx: [] }; return;
    // clubs
    case 'cGroups': {
      const G = Object.keys(s.groups), top = (g: string, i: number) => table(s, 'county', g)[i].id; s.step++; if (G.length && s.step < Math.max(...G.map(g => roundRobin(s.groups[g]).length))) return schedule(s);
      if (G.length === 4) return go('cQf', 'County quarter-finals', ties('county', 'Quarter-final', [[top(G[0], 0), top(G[1], 1)], [top(G[1], 0), top(G[0], 1)], [top(G[2], 0), top(G[3], 1)], [top(G[3], 0), top(G[2], 1)]], countyGround)); if (G.length === 2) return go('cSf', 'County semi-finals', ties('county', 'Semi-final', [[top(G[0], 0), top(G[1], 1)], [top(G[1], 0), top(G[0], 1)]], countyGround)); if (G.length === 1) return go('cFinal', 'County final', ties('county', 'Final', [[top(G[0], 0), top(G[0], 1)]], countyGround));
      const E = P.entered; if (E.length > 1) return go('cFinal', 'County final', ties('county', 'Final', [[s.me, E.find(x => x !== s.me)!]], countyGround)); return provinces(s, s.me);
    }
    case 'cQf': return go('cSf', 'County semi-finals', ties('county', 'Semi-final', drawPairs(s, won(w.fx)), countyGround));
    case 'cSf': return go('cFinal', 'County final', ties('county', 'Final', [won(w.fx) as [string, string]], countyGround));
    case 'cFinal': honour(s, `${team(club(s.me)!.county).name} champions`, w.fx[0].win!, 'county'); return provinces(s, w.fx[0].win!);
    case 'cAiSf': { const A = [...won(w.fx), ...(P.bye ?? [])].slice(0, 2); return go('cAiFinal', 'All-Ireland club final', ties('club', 'Final', [A as [string, string]], 'croke')); }
    case 'cAiFinal': honour(s, 'All-Ireland club champions', w.fx[0].win!, 'club'); s.stage = 'done'; s.over = true; s.week = { name: '', fx: [] }; return;
    // hurling
    case 'groups': s.step++; if (s.step < 5) return schedule(s); { const T = table(s, 'mcdonagh', ''); return go('mcSemi', 'Joe McDonagh Cup semi-final', ties('mcdonagh', 'Semi-final', [[T[1].id, T[2].id]], home(T[1].id, s.code))); }
    case 'mcSemi': { const M = table(s, 'munster', ''), L = table(s, 'leinster', ''), J = table(s, 'mcdonagh', ''); P.third = [L[2].id, M[2].id]; return go('hurlingFinals', 'Provincial finals', [...ties('munster', 'Final', [[M[0].id, M[1].id]], home(M[0].id, s.code)), ...ties('leinster', 'Final', [[L[0].id, L[1].id]], 'croke'), ...ties('mcdonagh', 'Final', [[J[0].id, w.fx[0].win!]], 'croke')]); }
    case 'hurlingFinals': { const [m, l, j] = (['munster', 'leinster', 'mcdonagh'] as const).map(c => of(w, c, 'Final')[0]); honour(s, 'Munster champions', m.win!, 'munster'); honour(s, 'Leinster champions', l.win!, 'leinster'); honour(s, 'Joe McDonagh Cup winners', j.win!, 'mcdonagh'); P.champs = [m.win!, l.win!]; return go('qf', 'All-Ireland quarter-finals', ties('liam', 'Quarter-final', [[loser(m), P.third[0]], [loser(l), P.third[1]]], 'semple')); }
  }
}
/** The counties whose champions play for the senior club hurling title, as in 2025. The others play in lower grades. Galway's go straight to the All-Ireland semi-finals. */
const SENIOR_CLUBS = new Set('waterford limerick cork clare tipperary kilkenny wexford dublin offaly laois westmeath carlow kildare antrim derry down donegal galway'.split(' '));
export const straightThrough = (s: Season) => clubSeason(s) && s.code === 'hurling' && club(s.me)!.county === 'galway';
/** The county champions go on to represent their county. */
function provinces(s: Season, mine: string) { const c = club(s.me)!.county, champs = [...new Set(teamsFor('football').map(t => t.id))].filter(id => s.code === 'football' || id === c || SENIOR_CLUBS.has(id)).map(id => (id === c ? mine : countyChampion(s, id))).filter((x): x is string => !!x); s.trees = treesOf(s, champs); for (const p in s.trees) if (typeof s.trees[p] === 'string') s.winners[p] = s.trees[p] as string; s.stage = 'province'; schedule(s); }
export const isFinal = (s: Season, f: Fixture) => f.comp === 'leagueFinal' || f.tag === 'Final' || (f.comp === 'province' && s.step === 0);

/** Where the county stands, in one plain line. */
export function standing(s: Season): string {
  const inWords = (L: string[]) => (L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L[0]);
  const n = team(s.me).name, f = myFixture(s), cup = topKey(s); if (f) return `${fixtureName(s, f)}: ${team(f.a).name} v ${team(f.b).name}`;
  const top = s.winners[cup]; if (top === s.me) return `${n} are All-Ireland champions!`; const mine = s.honours.filter(h => h.year === s.year).map(h => h.what); return `${n}${n.endsWith("'") ? '' : n.endsWith('s') ? "'" : "'s"} year is over.${mine.length ? ` You won ${inWords(mine.map(h => `the ${h.replace(/champions$/, 'championship').replace(/ winners$/, '')}`))}.` : ''} ${top ? `${team(top).name} won the ${clubSeason(s) ? 'All-Ireland club championship' : topCup(s.code)}.` : ''}`;
}
export const fixtureName = (s: Season, f: Fixture) => (f.comp === 'league' ? `${f.tag}, round ${s.step + 1}` : f.comp === 'leagueFinal' ? `${f.tag} final` : f.comp === 'county' ? `${team(club(f.a)!.county).name} championship, ${f.tag.startsWith('Group') ? `${f.tag.replace('G', 'g')}, round ${s.step + 1}` : f.tag.toLowerCase()}` : f.comp === 'province' ? `${f.tag} ${clubSeason(s) ? 'club ' : ''}${['final', 'semi-final', 'quarter-final', 'first round', 'preliminary round'][s.step]}` : `${compName(f.comp)}, ${f.tag.replace(/^[A-Z]/, c => c.toLowerCase())}`);
/** Where a match is, for the team in it: a final in Thurles is nobody's home match. */
export const venue = (s: Season, f: Fixture): 'home' | 'away' | 'neutral' => (f.ground === home(s.me, s.code) ? 'home' : f.ground === home(f.a === s.me ? f.b : f.a, s.code) ? 'away' : 'neutral');
/** What rides on a knock-out match, where the draw doesn't explain itself. */
export function stakes(s: Season, f: Fixture): string {
  if (straightThrough(s) && f.comp === 'county' && f.tag === 'Final') return 'Win and you go straight to the All-Ireland semi-finals, because no other Connacht county plays at this grade.';
  if (f.comp === 'sam' || f.comp === 'tailteann') return f.tag === 'Round 1' ? 'It takes two defeats to put you out.' : f.tag === 'Round 2A' ? `${f.comp === 'sam' ? 'Win and you go straight to the quarter-finals. ' : ''}Lose and you get one more chance.` : f.tag === 'Round 2B' || f.tag === 'Round 3' ? 'Lose this one and you are out.' : '';
  if (f.comp === 'province' && s.code === 'football' && !clubSeason(s)) return s.step === 0 ? 'Win or lose, both teams go on to the race for the Sam Maguire.' : 'Reach the final and you are sure of a place in the race for the Sam Maguire. Lose, and your place depends on your league.';
  return '';
}
/** The table that a team has just finished with, once the next stage has begun. */
export function justDone(s: Season): { name: string; rows: Row[] } | null {
  const f = s.past.flatMap(w => w.fx).filter(x => x.a === s.me || x.b === s.me).at(-1); /* the weeks since may have been played without him */ if (!f || !(GROUP.includes(f.comp) || f.comp === 'county') || knockout(f) || myFixture(s)?.comp === f.comp && !knockout(myFixture(s)!)) return null;
  return { name: f.comp === 'league' || f.comp === 'county' ? f.tag : `the ${compName(f.comp)}`, rows: table(s, f.comp, f.comp === 'league' || f.comp === 'county' ? f.tag : '') };
}
/** Where he finished in this year's tables, and where that puts him next year. The season itself is left as it is. */
export function placings(s: Season): { name: string; place: number; comp: 'league' | 'group'; next: string }[] {
  if (clubSeason(s)) return []; const out: ReturnType<typeof placings> = [], N = DIV_NAMES[s.code], at = s.divisions.findIndex(d => d.includes(s.me)), then = structuredClone(s), groupOf = (x: Season) => (Object.keys(x.groups) as CompId[]).find(k => x.groups[k].includes(s.me));
  const L = s.stage === 'league' || at < 0 ? [] : table(s, 'league', N[at]); if (L.length && L[0].p) { promote(then); const to = then.divisions.findIndex(d => d.includes(s.me)); out.push({ name: N[at], place: L.findIndex(r => r.id === s.me) + 1, comp: 'league', next: to < 0 || to === at ? '' : `${to < at ? 'up' : 'down'} to ${N[to]}` }); }
  const g = s.code === 'hurling' ? groupOf(s) : undefined, T = g && s.stage !== 'groups' ? table(s, g, '') : [];
  if (g && T.length && T[0].p) { if (s.over) swapHurling(then); const to = groupOf(then); out.push({ name: `the ${compName(g)}`, place: T.findIndex(r => r.id === s.me) + 1, comp: 'group', next: !to || to === g ? '' : `${g === 'mcdonagh' ? 'up' : 'down'} to the ${compName(to)}` }); }
  return out;
}
/** A round of the league or the groups that went by without him, because an odd number of teams leaves one out each time. */
export function satOut(s: Season): string {
  for (let i = s.past.length - 1; i >= 0; i--) { const w = s.past[i], G = w.fx.filter(f => (GROUP.includes(f.comp) || f.comp === 'county') && !knockout(f)); if (w.fx.some(f => f.a === s.me || f.b === s.me) || !G.length) return ''; if (/round \d+$/.test(w.name) && [...s.divisions, ...Object.values(s.groups)].some(d => d.includes(s.me) && d.length % 2 && G.some(f => d.includes(f.a)))) return `You had no match in round ${/\d+$/.exec(w.name)![0]}. With an odd number of teams, one rests each time.`; }
  return '';
}
export const validSeason = (x: unknown): x is Season => { const s = x as Season; return !!s && s.v === 2 && !!s.week && Array.isArray(s.week.fx) && Array.isArray(s.past) && Array.isArray(s.men) && ((isClub(s.me) && canPlay(s.me, s.code)) || teamsFor(s.code).some(t => t.id === s.me) || (s.me === 'dream' && teamsFor(s.code).some(t => t.id === s.takes))); };
