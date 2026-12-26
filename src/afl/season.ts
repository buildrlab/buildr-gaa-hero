// A season for one Australian Football League club: 23 matches over 24 rounds, the ladder, the wildcard round, the finals and the Grand Final, year after year.
// Pure data in and out, like the county season. The format is the AFL's for 2027. Results, injuries and form are made up.
import { team } from '../data/teams';
import { ground } from '../data/grounds';
import { afterMatch, available, diagnose, people, rest, type Man, type News, type Work } from '../game/squad';
import { elsewhere, lessBy, overDue, playAhead, sized, type Other } from '../game/elsewhere';
import { grown, type Winter } from '../game/winter';
import { Rng, clamp, hash } from '../sim/rng';
import type { Level, Person, Sheet } from '../sim/types';
import { AFL_CLUBS } from './clubs';
import { BYES, FIXTURE_2027, GATHER } from './fixture';
import { AFL_SQUAD, JOB, outOfJob, aflId, clubList } from './league';

/** Goals and behinds. */
export type Score = [number, number];
export const pointsOf = (s: Score) => s[0] * 6 + s[1];
export const scoreOf = (s: Score) => `${s[0]}.${s[1]} (${pointsOf(s)})`;
export interface Fix { a: string; b: string; ground: string; score?: [Score, Score]; /** The winner, or 'draw'. */ win?: string; /** Played already, while my own match was on, and not told yet. */ due?: { score: [Score, Score]; win: string } }
export interface Round { name: string; fx: Fix[] }
export type Stage = 'rounds' | 'wild' | 'week1' | 'semi' | 'prelim' | 'grand' | 'done';
export interface AflSeason {
  /** By how much he won or lost the last two matches played by hand at this level. */ tried?: number[]; v: 1; year: number; me: string; level: Level; half: number; seed: number; draws: number; stage: Stage; /** Counted from 0. */ round: number; week: Round; past: Round[];
  /** The top ten when the home and away rounds end, best first. */ ten: string[]; premier: string; minor: string; honours: { year: number; what: string }[]; men: Man[]; train?: string; trained?: Record<string, number>;
}
export interface Place { id: string; p: number; w: number; l: number; d: number; f: number; a: number; pts: number; /** Points for as a percentage of points against. */ pc: number }
export const FIRST = 2027, ROUNDS = 24;
const rng = (s: AflSeason) => new Rng(s.seed * 131 + s.year * 977 + s.draws++ * 7919 + 29);
const strength = (id: string) => team(id).au ?? 75;
/** Clubs have good years and bad ones that nobody saw coming. The same season always gives the same year. */
const yearOf = (s: AflSeason, id: string) => strength(id) + new Rng(hash(`form${s.seed}/${s.year}/${id}`)).normal(4.5);
const home = (id: string) => team(id).ground;
const victorian = (id: string) => ground(home(id)).town === 'Melbourne' || ground(home(id)).town === 'Geelong';

/** The rounds of a year. 2027 is the real fixture. After that the clubs that hosted go away, and the order of the rounds is drawn again. */
export function fixtureOf(year: number, seed: number): Fix[][] {
  const real = FIXTURE_2027.map(l => l.split('; ').map(m => { const [a, b, g] = m.split(' '); return { a: aflId(a), b: aflId(b), ground: 'afl:' + g }; })); if (year === FIRST) return real;
  const r = new Rng(hash(`fixture${seed}/${year}`)), swap = (year - FIRST) % 2 === 1, free = [...Array(ROUNDS).keys()].filter(i => i !== GATHER && !BYES.includes(i)), mixed = free.slice(), byes = BYES.slice();
  for (const L of [mixed, byes]) for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
  return real.map((_, i) => { const from = i === GATHER ? GATHER : BYES.includes(i) ? byes[BYES.indexOf(i)] : mixed[free.indexOf(i)]; return real[from].map(f => (swap ? { a: f.b, b: f.a, ground: i === GATHER ? f.ground : home(f.b) } : { ...f })); });
}
const newMan = (i: number, p: Person): Man => ({ i, slot: i < 18 ? i : Math.max(0, JOB.indexOf(p.role ?? 'M')), out: 0, what: '', ban: 0, form: 0, tired: 0, apps: 0, goals: 0, points: 0, reds: 0, rated: [] });
export function newAfl(me: string, level: Level, half: number, seed: number, year = FIRST): AflSeason {
  const s: AflSeason = { v: 1, year, me, level, half, seed, draws: 0, stage: 'rounds', round: 0, week: { name: '', fx: [] }, past: [], ten: [], premier: '', minor: '', honours: [], men: clubList(me).map((p, i) => newMan(i, p)) }; draw(s); settle(s); return s;
}
/** How far a club is above or below its published strength on the field. Nobody has moved in the first year. */
export const tideAfl = (s: AflSeason, id: string) => (s.year === FIRST || id === s.me ? 0 : Math.round(clamp(yearOf(s, id) - strength(id), -7, 7)));
/** Into the new year. Returns what the summer changed. */
export function nextAfl(s: AflSeason): Winter {
  const was = { ...s }, W = grown(s.men, new Rng(hash(`winter${s.seed}/${s.year}`)), () => people(s.men, s.me, 'afl', {}, clubList(s.me)));
  s.year++; s.stage = 'rounds'; s.round = 0; s.past = []; s.ten = []; s.premier = s.minor = ''; s.train = undefined; s.trained = undefined;
  for (const m of s.men) Object.assign(m, { out: 0, what: '', form: 0, tired: 0, apps: 0, goals: 0, points: 0, rated: [] }); draw(s); settle(s);
  const move = AFL_CLUBS.map(c => aflId(c.id)).filter(x => x !== s.me).map(x => ({ x, d: tideAfl(s, x) - tideAfl(was, x) })).sort((a, b) => b.d - a.d); W.rising = move.filter(q => q.d > 3).slice(0, 3).map(q => team(q.x).name); W.falling = move.filter(q => q.d < -3).reverse().slice(0, 3).map(q => team(q.x).name); return W;
}
export function validAfl(x: unknown): x is AflSeason {
  const s = x as AflSeason; return !!s && typeof s === 'object' && s.v === 1 && AFL_CLUBS.some(c => aflId(c.id) === s.me) && Array.isArray(s.past) && Array.isArray(s.week?.fx) && Array.isArray(s.honours) && Array.isArray(s.ten) && ['rounds', 'wild', 'week1', 'semi', 'prelim', 'grand', 'done'].includes(s.stage) && Array.isArray(s.men) && s.men.filter(m => m.i >= 0).length === clubList(s.me).length;
}
function draw(s: AflSeason) { s.week = { name: s.round === GATHER ? `Round ${s.round + 1}, Gather Round` : `Round ${s.round + 1}`, fx: fixtureOf(s.year, s.seed)[s.round].map(f => ({ ...f })) }; }

// ---------- the ladder
/** Four points for a win and two for a draw. Percentage splits sides who are level. Finals don't count. */
export function ladder(s: AflSeason): Place[] {
  const T = new Map<string, Place>(AFL_CLUBS.map(c => [aflId(c.id), { id: aflId(c.id), p: 0, w: 0, l: 0, d: 0, f: 0, a: 0, pts: 0, pc: 0 }]));
  for (const f of [...new Set([...s.past, s.week]) /* a round that has just ended is in both */].filter(w => w.name.startsWith('Round')).flatMap(w => w.fx)) if (f.score && f.win) [f.a, f.b].forEach((id, i) => { const q = T.get(id)!; q.p++; q.f += pointsOf(f.score![i]); q.a += pointsOf(f.score![1 - i]); if (f.win === 'draw') { q.d++; q.pts += 2; } else if (f.win === id) { q.w++; q.pts += 4; } else q.l++; });
  for (const q of T.values()) q.pc = q.a ? q.f / q.a * 100 : q.f ? 999 : 0; return [...T.values()].sort((x, y) => y.pts - x.pts || y.pc - x.pc || y.f - x.f || strength(y.id) - strength(x.id));
}
export const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
export const isFinals = (s: AflSeason) => s.stage !== 'rounds' && s.stage !== 'done';
export const mine = (s: AflSeason): Fix | null => (s.stage === 'done' ? null : s.week.fx.find(f => !f.win && (f.a === s.me || f.b === s.me)) ?? null);
/** What this match is: the round, or which final. */
export function matchName(s: AflSeason, f: Fix) { if (s.stage === 'week1') { const i = s.week.fx.indexOf(f); return i < 2 ? 'Qualifying final' : 'Elimination final'; } return { rounds: s.week.name, wild: 'Wildcard final', semi: 'Semi-final', prelim: 'Preliminary final', grand: 'Grand Final', done: '' }[s.stage]; }

// ---------- playing the weeks
/** The result of my match. A final can't end level. */
export function recordAfl(s: AflSeason, score: [Score, Score]) { const f = mine(s); if (!f) return false; const d = pointsOf(score[0]) - pointsOf(score[1]); if (!d && isFinals(s)) return false; f.score = score; f.win = d > 0 ? f.a : d < 0 ? f.b : 'draw'; return true; }
/** The rest of the round, and on to my next match. The panel rests in the weeks between. */
export function moveOnAfl(s: AflSeason) { if (mine(s)) return; const n = s.past.length; settle(s); rest(s.men, Math.max(0, s.past.length - n - 1)); }
function settle(s: AflSeason) { for (let guard = 0; guard < 60 && s.stage !== 'done'; guard++) { if (mine(s)) return; for (const f of s.week.fx) if (!f.win) quick(s, f); s.past.push(s.week); advance(s); } }
/** Somebody else's match. The spread of scores and margins is about that of the AFL's 2026 season. */
function quick(s: AflSeason, f: Fix) {
  if (overDue(f)) return;
  const r = rng(s), host = f.ground === home(f.a) && home(f.b) !== f.ground ? 9 : 0; let d = Math.round((yearOf(s, f.a) - yearOf(s, f.b)) * 2.2 + host + r.normal(30)); if (!d && isFinals(s)) d = 1; const k = sized(s.half, 17.5); d = lessBy(d, k); /* as long as my own matches */ const sum = clamp((178 + r.normal(25)) * k, Math.abs(d) + 40 * k, 290);
  const split = (t: number): Score => { const n = Math.max(1, Math.round(t)), g = clamp(Math.round(n / 6.74 + r.normal(1)), Math.max(0, Math.ceil((n - 22) / 6)), Math.floor(n / 6)); return [g, n - g * 6]; }, hi = Math.round((sum + Math.abs(d)) / 2), lo = hi - Math.abs(d);
  f.score = d >= 0 ? [split(hi), split(lo)] : [split(lo), split(hi)]; f.win = d > 0 ? f.a : d < 0 ? f.b : 'draw';
}
/** The rest of this round, which goes on while my match does. */
export function meanwhile(s: AflSeason, f: Fix): Other[] { playAhead(s.week.fx, f, g => quick(s, g)); return elsewhere(s.week.fx, f, () => 1, 8); }
const loser = (f: Fix) => (f.win === f.a ? f.b : f.a);
/** Finals belong to the higher side's city. Every Victorian club's final is put at the Melbourne Cricket Ground. */
const final = (a: string, b: string): Fix => ({ a, b, ground: victorian(a) ? 'afl:mcg' : home(a) });
function advance(s: AflSeason) {
  const w = s.past.at(-1)!, T = s.ten, high = (x: string, y: string): [string, string] => (T.indexOf(x) < T.indexOf(y) ? [x, y] : [y, x]), go = (stage: Stage, name: string, fx: Fix[]) => { s.stage = stage; s.week = { name, fx }; };
  switch (s.stage) {
    case 'rounds': if (++s.round < ROUNDS) return draw(s); s.ten = ladder(s).slice(0, 10).map(q => q.id); s.minor = s.ten[0]; if (s.minor === s.me) s.honours.push({ year: s.year, what: 'Minor premiers' }); return go('wild', 'Wildcard round', [final(s.ten[6], s.ten[9]), final(s.ten[7], s.ten[8])]);
    // The better placed of the two winners goes to the side in sixth, and the other to the side in fifth.
    case 'wild': { const [up, down] = high(w.fx[0].win!, w.fx[1].win!); return go('week1', 'Finals, week one', [final(T[0], T[3]), final(T[1], T[2]), final(T[4], down), final(T[5], up)]); }
    case 'week1': return go('semi', 'Semi-finals', [final(loser(w.fx[0]), w.fx[2].win!), final(loser(w.fx[1]), w.fx[3].win!)]);
    case 'semi': { const Q = s.past.at(-2)!.fx; return go('prelim', 'Preliminary finals', [final(Q[0].win!, w.fx[1].win!), final(Q[1].win!, w.fx[0].win!)]); }
    case 'prelim': return go('grand', 'Grand Final', [{ ...final(...high(w.fx[0].win!, w.fx[1].win!)), ground: 'afl:mcg' }]);
    case 'grand': s.premier = w.fx[0].win!; if (s.premier === s.me) s.honours.push({ year: s.year, what: 'Premiers' }); s.stage = 'done'; s.week = { name: '', fx: [] };
  }
}
/** Where the year left my club, in a sentence or two. */
export function standingAfl(s: AflSeason): string {
  const at = ladder(s).findIndex(q => q.id === s.me) + 1, me = team(s.me).name, place = `${me} finished ${ordinal(at)} on the ladder`; if (s.premier === s.me) return `${place}, and won the Grand Final. ${me} are the premiers.`; if (at > 10) return `${place} and missed the finals.`;
  const last = s.past.filter(w => !w.name.startsWith('Round')).findLast(w => w.fx.some(f => f.a === s.me || f.b === s.me)); return `${place}. ${last?.name === 'Grand Final' ? 'They lost the Grand Final' : `Their year ended in the ${last?.name === 'Finals, week one' ? 'first week of the finals' : (last?.name ?? 'finals').toLowerCase()}`}, and ${team(s.premier).name} are the premiers.`;
}

// ---------- the men
export const folkOf = (s: AflSeason): Person[] => people(s.men, s.me, 'afl', { train: s.train ?? 'rest', trained: s.trained }, clubList(s.me));
/** What a man is worth today in a job: his rating, less if it isn't his own, with his form and his legs. */
const worth = (p: Person, m: Man, job: string) => p.ovr - outOfJob(p, job) + m.form * 3 - m.tired * 7;
/** The eighteen in their places and five on the bench: last week's side where it can still stand, then the best man for each gap. */
export function pickAfl(men: Man[], P: Person[], last: number[] = []): number[] {
  const free = new Set(men.map((_, k) => k).filter(k => available(men[k]))), side: number[] = Array(AFL_SQUAD).fill(-1); last.slice(0, AFL_SQUAD).forEach((k, i) => { if (free.has(k)) { side[i] = k; free.delete(k); } });
  const best = (job: string, own = -1) => { let b = -1, v = -1e9; for (const k of free) { const w = worth(P[k], men[k], job) + (men[k].i === own ? 3 : 0); if (w > v) { v = w; b = k; } } if (b >= 0) free.delete(b); return b; };
  // the second ruckman steps up from the bench when the first is out
  if (side[15] < 0) { const up = side.findIndex((k, i) => i >= 18 && k >= 0 && P[k].role === 'R'), k = side[up]; if (up > 0 && ![...free].some(q => P[q].role === 'R' && worth(P[q], men[q], 'R') > worth(P[k], men[k], 'R'))) { side[15] = k; side[up] = -1; } }
  for (const i of [15, 4, 1, 10, 13, 7, 16, 17, 3, 5, 9, 11, 6, 8, 0, 2, 12, 14]) if (side[i] < 0) side[i] = best(JOB[i], i);
  // one ruckman on the bench if the side has no other, and then whoever is best
  const cover = side.filter(k => k >= 0 && P[k].role === 'R').length < 2; for (let i = 18; i < AFL_SQUAD; i++) if (side[i] < 0) { let b = -1, v = -1e9; for (const k of free) { const w = worth(P[k], men[k], P[k].role ?? 'M') + (cover && i === 18 && P[k].role === 'R' ? 12 : 0); if (w > v) { v = w; b = k; } } if (b >= 0) { side[i] = b; free.delete(b); } }
  return side;
}
/** What a man did for each minute he was on, weighed as the AFL's own fantasy points weigh it. */
const deeds = (l: Sheet) => (l.kicks * 3 + l.hands * 2 + l.marks * 3 + l.tackles * 4 + l.taps + l.goals * 6 + l.behinds - l.fouls * 3) / Math.max(20, l.min);
/** How much of that each job usually brings, measured over whole seasons of the game: a ruckman is at every stoppage and a full back may wait an hour for the ball. */
const USUAL: Record<string, number> = { D: .5, K: .5, M: 1.35, F: .95, T: 1.1, R: 1.85 };
/** Marks out of ten against the rest of his own side and the job he does, because a short match has far fewer kicks to go round than a real one. An ordinary day in a level match is 6.5. */
export function marksOf(sheets: Sheet[], roles: string[], /** The one man a person is playing as. */ person = -1) {
  // a person follows the ball all day and sees far more of it than the job would bring, so more is asked of him
  const job = new Map(sheets.map((l, i) => [l, i === person ? Math.max(1.5, (USUAL[roles[i]] ?? 1) * 1.6) : USUAL[roles[i]] ?? 1])), on = sheets.filter(l => l.min >= 10), usual = on.reduce((n, l) => n + deeds(l), 0) / (on.reduce((n, l) => n + job.get(l)!, 0) || 1);
  // one good kick says little in a short match, so a mark moves from the middle only as far as there was football to judge
  const sure = (l: Sheet) => { const seen = usual * job.get(l)! * Math.max(20, l.min); return seen / (seen + 4); };
  return (l: Sheet, margin: number) => (l.min < 10 ? 0 : clamp(Math.round((6.5 + (usual > 0 ? (deeds(l) / usual / job.get(l)! - 1) * 1.4 * sure(l) : 0) + clamp(margin, -50, 50) * .012) * 10) / 10, 3, 10));
}
/** Everything that a match leaves behind. */
export function dayAfter(s: AflSeason, pick: number[], sheets: Sheet[], margin: number): News[] { const did = s.train ?? 'rest'; s.trained = { ...s.trained, [did]: (s.trained?.[did] ?? 0) + 1 }; const P = folkOf(s), seed = s.seed + s.year * 37 + s.past.length * 101, news = afterMatch(s.men, P, pick, sheets, margin, seed, marksOf(sheets, pick.map(k => P[k].role ?? 'M')));
  // a week of training costs a club somebody too, now and then, and tired men most of all
  const r = new Rng(hash(`track${seed}`)); for (const k of pick) { const m = s.men[k]; if (available(m) && r.chance(.008 + m.tired * .02)) { const [what, weeks] = diagnose(r); m.out = weeks; m.what = what; news.push({ k, text: `${what.toLowerCase()} at training, out for ${weeks} week${weeks > 1 ? 's' : ''}`, bad: true }); } }
  return news;
}
export const AFL_TRAINING: { id: string; name: string; note: string }[] = [
  { id: 'rest', name: 'Recovery', note: 'Tired legs come back twice as fresh.' }, { id: 'shooting', name: 'Goalkicking', note: 'Set shots and snaps are more accurate.' }, { id: 'passing', name: 'Ball use', note: 'Kicks go where they are aimed, and players pick better options.' },
  { id: 'defence', name: 'Pressure', note: 'Tackles stick, and players are stronger in the contest.' }, { id: 'highball', name: 'Marking', note: 'Better in the air, for marks and in the ruck.' }, { id: 'fitness', name: 'Fitness', note: 'More running late in the match, but heavier legs to start.' },
];
export type { Work };

// ---------- the team of the year
export interface Star { slot: number; name: string; team: string; mine: boolean; v: number }
/** The best side of the year, made up by the game from how good each man is, how his club went and, for my own men, how they played. */
export function teamOfYear(s: AflSeason): { team: Star[]; best: Star } {
  const r = new Rng(hash(`stars${s.seed}/${s.year}`)), W = new Map(ladder(s).map(q => [q.id, q.w])), all: { job: string; x: Omit<Star, 'slot'> }[] = [];
  for (const c of AFL_CLUBS) { const id = aflId(c.id), lift = (W.get(id) ?? 0) * .16; if (id !== s.me) for (const p of clubList(id).slice(0, AFL_SQUAD)) all.push({ job: p.role ?? 'M', x: { name: p.name, team: id, mine: false, v: p.ovr * .5 + lift + r.normal(1.9) } }); else { const P = folkOf(s); s.men.forEach((m, k) => { if (m.rated.length < 8) return; all.push({ job: P[k].role ?? 'M', x: { name: P[k].name, team: id, mine: true, v: P[k].ovr * .5 + lift + (averageOf(m) - 6.6) * 4 } }); }); } }
  all.sort((a, b) => b.x.v - a.x.v); const used = new Set<unknown>(), best18 = [...JOB].map((job, slot) => { const q = all.find(a => a.job === job && !used.has(a)) ?? all.find(a => !used.has(a))!; used.add(q); return { ...q.x, slot }; }); return { team: best18, best: best18.slice().sort((a, b) => b.v - a.v)[0] };
}
export const averageOf = (m: Man) => (m.rated.length ? m.rated.reduce((a, b) => a + b, 0) / m.rated.length : 0);
