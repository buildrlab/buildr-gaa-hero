import { describe, expect, it } from 'vitest';
import { DIVISIONS, DRAW_2027, HURLING_GROUPS, type Tree } from '../src/data/formats';
import { TEAMS, teamsFor, team } from '../src/data/teams';
import { club, clubsFor } from '../src/data/clubs';
import { counties, fixtureName, isFinal, knockout, leagueOrder, moveOn, myFixture, newSeason, nextYear, placings, points, record, roundRobin, satOut, standing, table, validSeason, venue, type Season, type Tally } from '../src/game/season';
import { MATCHDAY, afterMatch, appeal, autoPick, available, calledUp, newMen, people, rest, reunite, rollOf, TRAINING } from '../src/game/squad';
import { awards } from '../src/game/awards';
import { ground, homeOf } from '../src/data/grounds';
import { newSheet } from '../src/sim/types';
import { makePanel } from '../src/sim/people';

const leaves = (t: Tree): string[] => (typeof t === 'string' ? [t] : [...leaves(t[0]), ...leaves(t[1])]);
/** Play a season, winning when told to. Returns the names of my fixtures. */
function play(s: Season, win: (n: number) => boolean) {
  const seen: string[] = []; for (let n = 0; n < 60 && !s.over; n++) { const f = myFixture(s); expect(f, `a match to play, or an ending, after ${seen.at(-1)}`).toBeTruthy(); seen.push(`${f!.comp} ${f!.tag}`); const w = win(n), home = f!.a === s.me, big: Tally = [2, 12], small: Tally = [0, 9]; expect(record(s, w === home ? [big, small] : [small, big])).toBe(true); moveOn(s); } expect(s.over).toBe(true); return seen;
}
const everyFixture = (s: Season) => s.past.flatMap(w => w.fx);

describe('the season on paper', () => {
  it('has every county in one place only', () => {
    for (const code of ['football', 'hurling'] as const) { const L = DIVISIONS[code].flat(); expect(new Set(L).size).toBe(L.length); for (const x of L) expect(team(x), x).toBeTruthy(); }
    const draw = Object.values(DRAW_2027).flatMap(leaves); expect(new Set(draw).size).toBe(draw.length); expect(draw.length).toBe(33); expect(TEAMS.filter(t => !draw.includes(t.id)).map(t => t.id)).toEqual(['kilkenny']); const h = Object.values(HURLING_GROUPS).flat(); expect(new Set(h).size).toBe(17);
  });
  it('shares out home matches, so that nobody plays a whole league at home', () => { for (const n of [4, 5, 6, 8]) { const ids = [...'abcdefgh'].slice(0, n), all = roundRobin(ids).flat(); for (const x of ids) { const h = all.filter(m => m[0] === x).length, a = all.filter(m => m[1] === x).length; expect(Math.abs(h - a), `${n} ${x}`).toBeLessThan(2); } } });
  it('makes round robins where everyone meets everyone once', () => { for (const n of [4, 5, 6, 7, 8]) { const ids = [...'abcdefgh'].slice(0, n), R = roundRobin(ids), all = R.flat().map(p => p.slice().sort().join('')); expect(new Set(all).size).toBe(n * (n - 1) / 2); expect(all.length).toBe(n * (n - 1) / 2); for (const d of R) expect(new Set(d.flat()).size).toBe(d.length * 2); } });
});
describe('a season', () => {
  for (const code of ['football', 'hurling'] as const) for (const t of counties(code)) it(`${t.name} can win everything open to them in ${code}`, () => { for (const lg of [true, false]) { const s = newSeason(code, t.id, 'medium', 4, 11, lg), names = play(s, () => true), top = code === 'football' ? 'sam' : 'liam'; if (names.some(n => n.startsWith('sam') || n.startsWith('liam') || n.startsWith('munster'))) { expect(s.winners[top]).toBe(t.id); expect(standing(s)).toContain('All-Ireland champions'); } else expect(names.some(n => n.startsWith('mcdonagh'))).toBe(true); } });
  it('sends 16 counties to Sam Maguire and the rest to the Tailteann Cup', () => {
    for (let seed = 1; seed < 25; seed++) { const s = newSeason('football', 'leitrim', 'easy', 2, seed, false); play(s, n => (n * 5 + seed) % 3 > 0); const r1 = s.past.find(w => w.name.endsWith('round 1'))!.fx, sam = r1.filter(f => f.comp === 'sam').flatMap(f => [f.a, f.b]), tail = r1.filter(f => f.comp === 'tailteann').flatMap(f => [f.a, f.b]); expect(new Set(sam).size).toBe(16); expect(new Set(tail).size).toBe(16); expect(sam.some(x => tail.includes(x))).toBe(false); expect(sam).toContain('wicklow'); for (const w of s.past) { const L = w.fx.flatMap(f => [f.a, f.b]); expect(new Set(L).size, w.name).toBe(L.length); expect(L.every(Boolean)).toBe(true); } for (const f of everyFixture(s)) { expect(f.win).toBeTruthy(); if (knockout(f)) expect(f.win).not.toBe('draw'); } }
  });
  it('gives a beaten county a second chance in the All-Ireland series and no third', () => { const s = newSeason('football', 'kerry', 'easy', 2, 4, false), n = play(s, () => false); expect(n).toEqual(['province Munster', 'sam Round 1', 'sam Round 2B']); });
  it('plays each hurling province as a round robin, with three to come out of each', () => { const s = newSeason('hurling', 'cork', 'easy', 2, 7, true); play(s, n => n % 2 === 0); expect(table(s, 'munster', '').every(r => r.p === 4)).toBe(true); expect(table(s, 'leinster', '').every(r => r.p === 5)).toBe(true); const qf = everyFixture(s).filter(f => f.comp === 'liam' && f.tag === 'Quarter-final'); expect(qf.length).toBe(2); expect(everyFixture(s).filter(f => f.comp === 'liam' && f.tag === 'Final').every(f => f.ground === 'croke')).toBe(true); });
  it('lets the league finish level, but not a final', () => { const s = newSeason('football', 'mayo', 'easy', 2, 3, true); expect(record(s, [[1, 5], [0, 8]])).toBe(true); moveOn(s); const c = newSeason('football', 'mayo', 'easy', 2, 3, false); expect(record(c, [[1, 5], [0, 8]])).toBe(false); expect(record(c, [[1, 5], [0, 8]], 'mayo')).toBe(true); });
  it('goes on for years, with promotion, relegation and the cup place carried over', () => {
    for (const code of ['football', 'hurling'] as const) for (const me of [code === 'football' ? 'leitrim' : 'carlow', code === 'football' ? 'mayo' : 'kerry', code === 'football' ? 'kilkenny' : 'galway']) { const s = newSeason(code, me, 'easy', 2, 21, true); for (let y = 0; y < 6; y++) { play(s, n => (n + y) % 4 > 0); const before = s.divisions.flat().sort(); nextYear(s); expect(s.divisions.flat().sort()).toEqual(before); expect(s.divisions.map(d => d.length)).toEqual(DIVISIONS[code].map(d => d.length)); if (code === 'hurling') { const G = Object.values(s.groups).flat(); expect(new Set(G).size).toBe(G.length); expect(G).toContain(me); expect(s.groups.munster.length).toBeGreaterThan(4); expect(s.groups.munster.length).toBeLessThan(7); expect(s.groups.leinster.length).toBe(6); expect(s.groups.mcdonagh.length).toBeGreaterThan(4); } } expect(s.year).toBe(2033); }
  });
  it('survives being saved, and rejects nonsense', () => { const s = JSON.parse(JSON.stringify(newSeason('hurling', 'offaly', 'hard', 4, 9, true))) as Season; expect(validSeason(s)).toBe(true); play(s, () => true); expect(validSeason(null)).toBe(false); expect(validSeason({ v: 1 })).toBe(false); });
  it('knows a final when it sees one', () => { const s = newSeason('football', 'galway', 'easy', 2, 5, false); const f = [] as boolean[]; while (!s.over) { const q = myFixture(s)!; f.push(isFinal(s, q)); record(s, q.a === s.me ? [[3, 9], [0, 1]] : [[0, 1], [3, 9]]); moveOn(s); } expect(f[0]).toBe(false); expect(f[1]).toBe(true); expect(f.at(-1)).toBe(true); expect(leagueOrder(s).length).toBe(32); void points; });
});
describe('the team of the year', () => {
  it('has fifteen different men in their own places, favours the champions, and never changes once picked', () => {
    let champs = 0; for (const code of ['football', 'hurling'] as const) for (let seed = 1; seed < 6; seed++) { const s = newSeason(code, 'cork', 'easy', 2, seed, false); play(s, n => n % 3 > 0); const A = awards(s)!, cup = s.winners[code === 'football' ? 'sam' : 'liam']; expect(A.team.map(x => x.slot)).toEqual([...Array(15).keys()]); expect(new Set(A.team.map(x => x.team + x.name)).size).toBe(15); expect(awards(JSON.parse(JSON.stringify(s)))).toEqual(A); champs += A.team.filter(x => x.team === cup).length / 10; }
    expect(champs).toBeGreaterThan(2.5); expect(champs).toBeLessThan(9);
  });
  it('rewards your own men for playing well', () => { const n = (v: number) => { const s = newSeason('football', 'mayo', 'easy', 2, 3, false); play(s, () => true); s.men.forEach(m => { m.rated = [v, v, v, v]; }); return awards(s)!.team.filter(x => x.mine).length; }; expect(n(8.4)).toBeGreaterThan(n(6)); });
});
describe('the panel', () => {
  for (const code of ['football', 'hurling'] as const) it(`picks a full ${code} team for every county, with a goalkeeper in goal`, () => { for (const t of teamsFor(code)) { const M = newMen(t.id, code), P = people(M, t.id, code), L = autoPick(M, P, [...Array(15).keys()]); expect(new Set(L).size).toBe(L.length); expect(L.length).toBeLessThanOrEqual(MATCHDAY); expect(L.length, t.id).toBeGreaterThan(15); expect(M[L[0]].slot).toBe(0); expect(L.slice(0, 15).filter((k, i) => M[k].i === i).length, t.id).toBe(15); const best = autoPick(M, P); expect(M[best[0]].slot).toBe(0); } });
  it('leaves out the injured and suspended, and keeps the rest of last week\'s team', () => { const M = newMen('kerry', 'football'), P = people(M, 'kerry', 'football'), a = autoPick(M, P); M[a[13]].ban = 1; M[a[0]].out = 2; const b = autoPick(M, P, a); expect(b).not.toContain(a[13]); expect(b).not.toContain(a[0]); expect(M[b[0]].slot).toBe(0); expect(b.slice(0, 15).filter((k, i) => k === a[i]).length).toBe(13); });
  it('gives hurlers their own home where it is not the footballers’', () => { for (const [id, at] of [['kerry', 'stack'], ['dublin', 'parnell'], ['waterford', 'walsh'], ['cork', 'chaoimh']]) { expect(homeOf(team(id), 'hurling')).toBe(at); expect(ground(at).id).toBe(at); } expect(homeOf(team('kerry'), 'football')).toBe('fitzgerald'); const s = newSeason('hurling', 'kerry', 'easy', 2, 5, true); let homes = 0; for (let n = 0; n < 7; n++) { const f = myFixture(s); if (f?.a === 'kerry') { homes++; expect(f.ground).toBe('stack'); expect(venue(s, f)).toBe('home'); } if (f) record(s, [[0, 9], [0, 4]]); moveOn(s); } expect(homes).toBeGreaterThan(1); });
  it('serves a ban in matches and heals in weeks', () => { const M = newMen('cork', 'hurling'), P = people(M, 'cork', 'hurling'), sent = autoPick(M, P), day = sent.map(() => ({ ...newSheet(), min: 70 })); day[3].red = 1; day[3].straight = true; day[5].hurt = true; afterMatch(M, P, sent, day, 3, 1); const banned = M[sent[3]], hurt = M[sent[5]]; expect(banned.ban).toBeGreaterThan(0); expect(hurt.out).toBeGreaterThan(0); expect(available(banned)).toBe(false); rest(M, 10); expect(hurt.out).toBe(0); expect(banned.ban).toBeGreaterThan(0); const nx = autoPick(M, P, sent); let g = 0; while (banned.ban && g++ < 5) afterMatch(M, P, nx, nx.map(() => ({ ...newSheet(), min: 70 })), 0, g); expect(banned.ban).toBe(0); expect(g).toBeLessThan(4); });
  it('hears an appeal once, and two yellow cards bring no ban', () => { let won = 0; for (let i = 0; i < 300; i++) { const m = newMen('down', 'football')[0]; m.ban = 1; if (appeal(m, i)) won++; expect(appeal(m, i)).toBe(false); } expect(won).toBeGreaterThan(50); expect(won).toBeLessThan(140); const M = newMen('down', 'football'), P = people(M, 'down', 'football'), sent = autoPick(M, P), day = sent.map(() => ({ ...newSheet(), min: 70 })); day[4].red = 1; day[4].yellow = 2; afterMatch(M, P, sent, day, 0, 3); expect(M[sent[4]].ban).toBe(0); });
});
describe('a club season', () => {
  const run = (code: 'football' | 'hurling', me: string, win: boolean, seed = 3) => { const s = newSeason(code, me, 'medium', 4, seed, true); const seen: string[] = []; for (let i = 0; i < 40 && !s.over; i++) { const f = myFixture(s)!; seen.push(fixtureName(s, f)); const mine = f.a === me; expect(record(s, (mine === win ? [[2, 15], [0, 9]] : [[0, 9], [2, 15]]) as [Tally, Tally])).toBe(true); moveOn(s); } return { s, seen }; };
  it('goes from the county to Croke Park', () => { for (const [c, id] of [['football', 'c:kerry:fossa'], ['hurling', 'c:waterford:ballygunner'], ['football', 'c:leitrim:' + clubsFor('football', 'leitrim')[0].id.split(':')[2]]] as const) { const { s, seen } = run(c, id, true); expect(s.over).toBe(true); expect(s.winners.club).toBe(id); expect(s.honours.length).toBeGreaterThanOrEqual(3); expect(seen.at(-1)).toContain('final'); expect(standing(s)).toContain('All-Ireland champions'); } });
  it('finishes for a club that loses every day', () => { const { s, seen } = run('football', 'c:kerry:fossa', false); expect(s.over).toBe(true); expect(seen.length).toBe(3); expect(s.winners.club).toBeTruthy(); nextYear(s); expect(s.year).toBe(2028); expect(myFixture(s)).toBeTruthy(); });
  it('only sends counties with a senior team to the senior hurling, and Galway straight to the semi-finals', () => {
    for (let k = 0; k < 12; k++) { const { s } = run('hurling', 'c:waterford:ballygunner', false, k); expect(club(s.winners.Ulster)!.county).toMatch(/antrim|derry|down|donegal/); expect(club(s.winners.Connacht)!.county).toBe('galway'); }
    const { seen } = run('hurling', clubsFor('hurling', 'galway')[0].id, true); expect(seen.some(x => x.startsWith('Connacht'))).toBe(false); expect(seen.at(-1)).toContain('All-Ireland');
  });
  it('works for one club in every county, in both codes', () => { for (const code of ['football', 'hurling'] as const) for (const t of teamsFor('football')) { const L = clubsFor(code, t.id); if (!L.length) continue; const { s } = run(code, L[L.length - 1].id, true, 7); expect(s.winners.club, t.id + code).toBe(L[L.length - 1].id); } });
});
describe('training', () => {
  it('helps the next match most, keeps a little, and never passes the limit', () => { const men = newMen('kerry', 'football'), A = people(men, 'kerry', 'football'), B = people(men, 'kerry', 'football', { train: 'shooting' }), C = people(men, 'kerry', 'football', { trained: { shooting: 30 } }); expect(B[4].at.sho).toBeGreaterThan(A[4].at.sho); expect(C[4].at.sho).toBeGreaterThan(A[4].at.sho); expect(C[4].at.sho).toBeLessThanOrEqual(B[4].at.sho + 1e-9); for (const t of TRAINING) for (const p of people(men, 'kerry', 'football', { train: t.id, trained: { [t.id]: 99 } })) for (const v of Object.values(p.at)) expect(v).toBeLessThanOrEqual(1); men[5].tired = .8; expect(people(men, 'kerry', 'football', { train: 'rest' })[5].tired).toBeCloseTo(.4); });
});
it('finds the same men again in a season that was saved before the panels changed', () => {
  const at = (name: string, id: string, code: 'football' | 'hurling') => makePanel(id, code).findIndex(p => p.name === name);
  // Limerick as saved by the old game: fifteen starters and five substitutes, with a club man called up
  const old = newMen('limerick', 'hurling').slice(0, 20); old.forEach((m, k) => { m.goals = k; }); old[16].out = 3; old.push(calledUp(makePanel('limerick', 'hurling')[3], 5, 'Na Piarsaigh'));
  reunite(old, 'limerick', 'hurling'); const names = old.map(m => m.who?.name ?? makePanel('limerick', 'hurling')[m.i].name);
  expect(names[15]).toBe('Tom Morrissey'); expect(old[15].goals).toBe(15); expect(names[16]).toBe('Dan Morrissey'); expect(old[16].out).toBe(3); expect(names[4]).toBe(makePanel('limerick', 'hurling')[4].name);
  expect(old[20].club).toBe('Na Piarsaigh'); expect(new Set(old.filter(m => m.i >= 0).map(m => m.i)).size).toBe(26); expect(old.find(m => m.i === 15)!.slot).toBe(0); expect(old[15].slot).not.toBe(0);
  // somebody who has left the panel gives way to a new man with a clean record
  const london = newMen('london', 'football').slice(0, 20); london[16].goals = 9; london[17].goals = 4; reunite(london, 'london', 'football'); expect(london[16].goals).toBe(0); expect(london[17].i).toBe(at('Liam Murphy', 'london', 'football')); expect(london[17].goals).toBe(4);
  // a season saved now is left exactly as it is
  const kerry = newMen('kerry', 'football'), copy = JSON.stringify(kerry); reunite(kerry, 'kerry', 'football', rollOf('kerry', 'football')); expect(JSON.stringify(kerry)).toBe(copy);
  // and a panel in a new order still gives every man his own record
  const roll = rollOf('mayo', 'football'), turned = [...roll].reverse(), mayo = newMen('mayo', 'football'); mayo.forEach((m, k) => { m.points = at(turned[k], 'mayo', 'football'); }); reunite(mayo, 'mayo', 'football', turned); for (const m of mayo) expect(m.points).toBe(m.i);
});

describe('what the tables mean', () => {
  it('the promised move up or down is the one that happens, and a rest week is explained', () => {
    let moves = 0, rests = 0;
    for (const [me, code] of [['kerry', 'hurling'], ['antrim', 'hurling'], ['offaly', 'hurling'], ['louth', 'football'], ['clare', 'football']] as const) {
      const s = newSeason(code, me, 'medium', 240, 5, true);
      for (let y = 0; y < 4; y++) {
        for (let i = 0; i < 40 && !s.over; i++) { if (satOut(s)) rests++; record(s, i % 3 ? [[0, 12], [0, 9]] : [[0, 8], [1, 11]], ''); moveOn(s); }
        const P = placings(s), league = P.find(p => p.comp === 'league')!, was = s.divisions.findIndex(d => d.includes(me)); expect(league.place).toBeGreaterThan(0);
        nextYear(s); const now = s.divisions.findIndex(d => d.includes(me)); if (now !== was) moves++;
        expect(league.next.split(' ')[0]).toBe(now < was ? 'up' : now > was ? 'down' : '');
      }
    }
    expect(moves).toBeGreaterThan(0); expect(rests).toBeGreaterThan(0);
  });
});
