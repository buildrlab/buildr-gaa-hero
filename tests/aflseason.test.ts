import { describe, expect, it } from 'vitest';
import { AFL_CLUBS } from '../src/afl/clubs';
import { FIXTURE_2027 } from '../src/afl/fixture';
import { AFL_SQUAD, aflId, clubList } from '../src/afl/league';
import { startMatch, type AflMatch } from '../src/afl/match';
import { averageOf, dayAfter, fixtureOf, folkOf, isFinals, ladder, marksOf, matchName, mine, moveOnAfl, newAfl, nextAfl, pickAfl, pointsOf, recordAfl, standingAfl, teamOfYear, validAfl, type AflSeason, type Score } from '../src/afl/season';
import { ground } from '../src/data/grounds';
import { enlistAll } from '../src/game/custom';
import { newSheet, total } from '../src/sim/types';
enlistAll();
const WIN: Score = [14, 8], LOSE: Score = [9, 9], ids = AFL_CLUBS.map(c => aflId(c.id));
/** Plays a year, with me winning when told to. Gives the names of my matches. */
const play = (s: AflSeason, wins: (n: number, final: boolean) => boolean) => { const seen: string[] = []; let pick: number[] = []; for (let n = 0; n < 40; n++) { const f = mine(s); if (!f) break; seen.push(matchName(s, f)); const w = wins(n, isFinals(s)), at = f.a === s.me; pick = pickAfl(s.men, folkOf(s), pick); expect(recordAfl(s, w === at ? [WIN, LOSE] : [LOSE, WIN])).toBe(true); dayAfter(s, pick, pick.map(() => ({ ...newSheet(), min: 78, kicks: 9, hands: 6, marks: 4, tackles: 2 })), w ? 29 : -29); moveOnAfl(s); } return seen; };

describe('the AFL fixture', () => {
  it('is the real one for 2027: 207 matches, 23 for every club, on grounds the game has', () => {
    const F = fixtureOf(2027, 1); expect(FIXTURE_2027.length).toBe(24); expect(F.flat().length).toBe(207); for (const id of ids) { expect(F.flat().filter(f => f.a === id || f.b === id).length, id).toBe(23); expect(new Set(F.flat().filter(f => f.a === id || f.b === id).map(f => (f.a === id ? f.b : f.a))).size, id).toBe(17); }
    for (const R of F) expect(new Set(R.flatMap(f => [f.a, f.b])).size).toBe(R.length * 2); for (const f of F.flat()) expect(ground(f.ground).id).toBe(f.ground); expect(F[0]).toContainEqual({ a: 'afl:sydney', b: 'afl:geelong', ground: 'afl:scg' });
  });
  it('makes a fair one for the years after, the same each time it is asked', () => { for (const y of [2028, 2029, 2033]) { const F = fixtureOf(y, 5); expect(fixtureOf(y, 5)).toEqual(F); expect(F).not.toEqual(fixtureOf(2027, 5)); for (const id of ids) expect(F.flat().filter(f => f.a === id || f.b === id).length).toBe(23); for (const f of F.flat()) expect(ground(f.ground).id).toBe(f.ground); } });
});

describe('a year in the AFL', () => {
  it('can be won by every club, through the finals to the Melbourne Cricket Ground', () => { for (const id of ids) { const s = newAfl(id, 'easy', 3.5, 7), seen = play(s, () => true); expect(seen.length).toBe(26); expect(seen.slice(-3)).toEqual(['Qualifying final', 'Preliminary final', 'Grand Final']); expect(s.premier).toBe(id); expect(s.minor).toBe(id); expect(standingAfl(s)).toContain('are the premiers'); expect(s.past.at(-1)!.fx[0].ground).toBe('afl:mcg'); expect(s.honours.map(h => h.what)).toEqual(['Minor premiers', 'Premiers']); } });
  it('goes on without you if you miss out', () => { const s = newAfl('afl:essendon', 'easy', 3.5, 9), seen = play(s, () => false); expect(seen.length).toBe(23); expect(s.stage).toBe('done'); expect(s.premier).not.toBe(s.me); expect(standingAfl(s)).toContain('18th on the ladder and missed the finals'); });
  it('gives four points for a win and two for a draw, and splits level sides on percentage', () => { const s = newAfl('afl:geelong', 'easy', 3.5, 3); recordAfl(s, [[10, 10], [10, 10]]); moveOnAfl(s); const T = ladder(s); expect(T.find(q => q.id === s.me)).toMatchObject({ p: 1, d: 1, pts: 2, pc: 100 }); expect(T.reduce((n, q) => n + q.pts, 0)).toBe(36); for (let i = 1; i < 18; i++) expect(T[i - 1].pts > T[i].pts || (T[i - 1].pts === T[i].pts && T[i - 1].pc >= T[i].pc)).toBe(true); });
  it('runs the finals as the AFL does', () => { for (let seed = 1; seed < 25; seed++) { const s = newAfl('afl:richmond', 'easy', 3.5, seed); play(s, () => false); const T = s.ten; expect(T).toEqual(ladder(s).slice(0, 10).map(q => q.id)); expect(ladder(s).every(q => q.p === 23)).toBe(true); const W = s.past.slice(24).map(w => w.fx), pair = (f: { a: string; b: string }) => [f.a, f.b].map(x => T.indexOf(x) + 1).sort((a, b) => a - b), lost = (f: { a: string; b: string; win?: string }) => (f.win === f.a ? f.b : f.a);
    expect(W.map(w => w.length)).toEqual([2, 4, 2, 2, 1]); expect(W[0].map(pair)).toEqual([[7, 10], [8, 9]]); expect(W[1].slice(0, 2).map(pair)).toEqual([[1, 4], [2, 3]]); const up = W[0].map(f => T.indexOf(f.win!) + 1).sort((a, b) => a - b); expect(pair(W[1][2])).toEqual([5, up[1]]); expect(pair(W[1][3])).toEqual([6, up[0]]);
    expect([W[2][0].a, W[2][0].b]).toEqual([lost(W[1][0]), W[1][2].win]); expect([W[2][1].a, W[2][1].b]).toEqual([lost(W[1][1]), W[1][3].win]); expect([W[3][0].a, W[3][0].b]).toEqual([W[1][0].win, W[2][1].win]); expect([W[3][1].a, W[3][1].b]).toEqual([W[1][1].win, W[2][0].win]); expect(W.flat().every(f => f.win && f.win !== 'draw')).toBe(true); } });
  it('looks like the real thing: scores, margins, and a ladder that the strong clubs lead but do not own', () => {
    let pts = 0, n = 0, big = 0, close = 0, top = 0, wins1 = 0, wins18 = 0; const P = new Set<string>(); for (let seed = 1; seed < 41; seed++) { const s = newAfl('afl:richmond', 'easy', 17.5 /* real-length quarters */, seed * 13); play(s, () => false); for (const f of s.past.slice(0, 24).flatMap(w => w.fx).filter(f => f.a !== s.me && f.b !== s.me)) { const [a, b] = f.score!.map(pointsOf); n++; pts += a + b; if (Math.abs(a - b) > 60) big++; if (Math.abs(a - b) <= 12) close++; expect(Math.min(...f.score!.flat())).toBeGreaterThanOrEqual(0); } const T = ladder(s); wins1 += T[0].w; wins18 += T[16].w; P.add(s.premier); if (['afl:brisbane', 'afl:fremantle', 'afl:sydney', 'afl:hawthorn'].includes(s.premier)) top++; }
    expect(pts / n / 2).toBeGreaterThan(80); expect(pts / n / 2).toBeLessThan(95); expect(close / n).toBeGreaterThan(.15); expect(close / n).toBeLessThan(.4); expect(big / n).toBeGreaterThan(.04); expect(big / n).toBeLessThan(.25); expect(wins1 / 40).toBeGreaterThan(16); expect(wins1 / 40).toBeLessThan(21.5); expect(wins18 / 40).toBeLessThan(8); expect(P.size).toBeGreaterThan(4); expect(top).toBeGreaterThan(12); });
  it('is the same after it is saved and loaded, and turns down what it does not know', () => { const s = newAfl('afl:north', 'medium', 5.25, 4); play(s, n => n % 2 === 0); const t = JSON.parse(JSON.stringify(s)); expect(validAfl(t)).toBe(true); expect(teamOfYear(t)).toEqual(teamOfYear(s)); nextAfl(s); nextAfl(t); expect(t).toEqual(s); expect(s.year).toBe(2028); expect(mine(s)).toBeTruthy(); for (const bad of [null, {}, { v: 1 }, { ...s, me: 'kerry' }, { ...s, men: [] }]) expect(validAfl(bad)).toBe(false); expect(JSON.stringify(s).length).toBeLessThan(60000); });
  it('picks a team of the year of eighteen different men, best clubs first', () => { const s = newAfl('afl:hawthorn', 'easy', 3.5, 6); play(s, () => true); const Y = teamOfYear(s); expect(new Set(Y.team.map(x => x.team + x.name)).size).toBe(18); expect(Y.team.every((x, i) => x.slot === i)).toBe(true); expect(averageOf(s.men[0])).toBeGreaterThan(0); });
});

describe('the list through a season', () => {
  it('sends out eighteen and five, in their own jobs, without the injured', () => { for (const id of ids) { const s = newAfl(id, 'easy', 3.5, 2); s.men[15].out = 3; s.men[0].out = 1; const P = folkOf(s), side = pickAfl(s.men, P); expect(side.length).toBe(AFL_SQUAD); expect(new Set(side).size).toBe(AFL_SQUAD); expect(side).not.toContain(15); expect(side).not.toContain(0); expect(side.every(k => k >= 0 && k < clubList(id).length)).toBe(true); expect(P[side[15]].role, `${id} ruck`).toBe('R'); } });
  it('keeps last week\'s side and fills only the gaps', () => { const s = newAfl('afl:geelong', 'easy', 3.5, 2), P = folkOf(s), a = pickAfl(s.men, P); s.men[a[7]].out = 2; const b = pickAfl(s.men, P, a); expect(b.filter((k, i) => k !== a[i]).length).toBe(1); });
});

describe('marks out of ten', () => {
  it('judge a man against his own job, whatever the length of the match', () => { for (const k of [1, 6]) { const roles = [...Array(6).fill('D'), ...Array(6).fill('M')], day = roles.map((r, i) => ({ ...newSheet(), min: 80, kicks: (r === 'M' ? 5 : 2) * k + (i === 0 ? 3 * k : 0) })), rate = marksOf(day, roles), v = day.map(l => rate(l, 0)); expect(v[0]).toBeGreaterThan(v[1] + 1); expect(Math.abs(v[1] - v[7])).toBeLessThan(.6); expect(v[1]).toBeGreaterThan(5.5); expect(v[1]).toBeLessThan(7.2); expect(rate({ ...newSheet(), min: 4, kicks: 3 }, 0)).toBe(0); } });
});

describe('extra time in a final', () => {
  const level = (extraTime: boolean) => { const m = startMatch({ code: 'afl', home: 'afl:geelong', away: 'afl:sydney', seed: 8, halfSecs: 105, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime, hawkeye: false }) as AflMatch; let n = 0, seen = 1; while (m.phase !== 'full' && n++ < 400000) { if (m.half === 4 && m.clock > m.halfSecs - .1) { m.score[0] = { ...m.score[1] }; } m.step(); if (m.phase === 'break') m.resume(); seen = Math.max(seen, m.half); } return { m, seen }; };
  it('plays short periods in pairs until somebody wins', () => { const { m, seen } = level(true); expect(m.phase).toBe('full'); expect(seen).toBeGreaterThanOrEqual(6); expect(seen % 2).toBe(0); expect(total(m.score[0])).not.toBe(total(m.score[1])); expect(m.mins).toBe(3); });
  it('leaves a draw in the home and away rounds', () => { const { m, seen } = level(false); expect(m.phase).toBe('full'); expect(seen).toBe(4); });
});
