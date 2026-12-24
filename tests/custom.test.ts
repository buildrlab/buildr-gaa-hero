import { describe, expect, it } from 'vitest';
import { DREAM_SIZE, cleanDream, enlist, everyone, fill, loadDream, partners, provinceTeams } from '../src/game/custom';
import { lifted, makePanel, stoodDown, strengthOf } from '../src/sim/people';
import { ground, homeOf } from '../src/data/grounds';
import { team, teamsFor } from '../src/data/teams';
import { clubsFor } from '../src/data/clubs';
import { calledUp, newMen, people, scout } from '../src/game/squad';
import { Match } from '../src/sim/match';
import { newSeason, entrantsOf } from '../src/game/season';

const codes = ['football', 'hurling'] as const, none = () => Array(DREAM_SIZE).fill(null);
describe('dream team', () => {
  it('fills every place once, with a goalkeeper in goal', () => { for (const c of codes) { const L = fill(none(), c); expect(L.every(Boolean)).toBe(true); expect(new Set(L.map(x => x!.county + x!.name)).size).toBe(DREAM_SIZE); const all = everyone(c); expect(all.find(s => s.name === L[0]!.name && s.county === L[0]!.county)!.slot).toBe(0); } });
  it('keeps the players you picked', () => { const s = everyone('football').find(x => x.county === 'leitrim' && x.slot === 13)!, L = none(); L[13] = { county: s.county, name: s.name }; expect(fill(L, 'football')[13]).toEqual(L[13]); });
  it('can limit how many come from one county', () => { const n = new Map<string, number>(); for (const x of fill(none(), 'hurling', everyone('hurling'), 2)) n.set(x!.county, (n.get(x!.county) ?? 0) + 1); expect(Math.max(...n.values())).toBeLessThanOrEqual(2); });
  it('throws away nonsense from a friend', () => { const d = cleanDream({ name: '<b>x</b>'.repeat(20), a: 'red;}', pattern: 'nope', ground: 'moon', picks: { football: [{ county: 'mars', name: 'Zed' }, 7], hurling: 'no' } }); expect(d.name.length).toBeLessThanOrEqual(18); expect(d.a).toMatch(/^#[0-9a-f]{6}$/i); expect(d.picks.football).toHaveLength(DREAM_SIZE); expect(d.picks.football.every(x => x === null)).toBe(true); expect(d.picks.hurling).toHaveLength(DREAM_SIZE); expect(() => cleanDream(null)).not.toThrow(); });
  it('plays a match', () => { enlist(loadDream()); expect(makePanel('dream', 'football').length).toBeGreaterThanOrEqual(DREAM_SIZE); const m = new Match({ code: 'football', home: 'dream', away: 'kerry', seed: 1, halfSecs: 20, level: 'easy', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }); for (let i = 0; i < 1500; i++) m.step(); expect(m.min).toBeGreaterThan(0); });
  it('takes the place of the county it stands in for', () => { for (const c of codes) { const s = newSeason(c, 'dream', 'medium', 4, 7, true, 'cork'), L = entrantsOf(s); expect(L).toContain('dream'); expect(L).not.toContain('cork'); } });
});
describe('provinces', () => { it('field fifteen real county men each', () => { for (const c of codes) for (const t of provinceTeams(c)) expect(makePanel(t.id, c).length).toBeGreaterThanOrEqual(15); }); });
describe('clubs on the field', () => {
  it('keep a county man as good as he is for his county', () => { const c = makePanel('kerry', 'football').find(p => p.name === 'David Clifford')!, f = makePanel('c:kerry:fossa', 'football').find(p => p.name === 'David Clifford')!; expect(f.at).toEqual(c.at); expect(f.county).toBe('kerry'); });
  it('can be evened up with a county', () => { const a = makePanel('c:kerry:fossa', 'football'), b = makePanel('dublin', 'football'), d = strengthOf(b) - strengthOf(a); expect(d).toBeGreaterThan(8); expect(Math.abs(strengthOf(lifted(a, d / 100)) - strengthOf(b))).toBeLessThan(4); });
  it('keep their county men when they meet the county', () => { const P = stoodDown(makePanel('kerry', 'football'), ['David Clifford', 'Shane Ryan']); expect(P.some(p => p.name === 'David Clifford')).toBe(false); expect(P.slice(0, 15).every(p => p.starter)).toBe(true); expect(new Set(P.map(p => p.name)).size).toBe(P.length); });
  it('have a ground of their own', () => { expect(ground('c:kerry:fossa').name).toBeTruthy(); expect(homeOf(team('c:kerry:fossa'))).toBe('c:kerry:fossa'); expect(homeOf(team('kerry'))).toBe('fitzgerald'); });
});
describe('call-ups', () => {
  it('come from real clubs in the county, with names that are nobody on a county panel', () => { for (const c of codes) for (const t of teamsFor(c)) { const men = newMen(t.id, c), L = scout(t.id, c, 2027, 3, 11, men); if (!clubsFor(c, t.id).length) continue; expect(L.length, t.id + c).toBeGreaterThan(3); const names = new Set(everyone(c).map(s => s.name)); for (const q of L) { expect(names.has(q.name), q.name).toBe(false); expect(clubsFor(c, t.id).some(x => x.name === q.club)).toBe(true); } } });
  it('join the panel and are not offered twice', () => { const men = newMen('cork', 'hurling'), q = scout('cork', 'hurling', 2027, 1, 5, men)[0]; men.push(calledUp(q.p, q.slot, q.club)); expect(people(men, 'cork', 'hurling').at(-1)!.name).toBe(q.name); expect(scout('cork', 'hurling', 2027, 1, 5, men).some(x => x.name === q.name)).toBe(false); });
});
describe('partnerships', () => {
  it('counts neighbours from one county, and one club for more', () => { const K = everyone('football').filter(s => s.county === 'kerry'), L = Array(21).fill(null); expect(partners(L, 'football').every(v => v === 0)).toBe(true); for (let i = 0; i < 15; i++) L[i] = { county: 'kerry', name: K[i].name }; const v = partners(L, 'football'); expect(v.every(x => x >= 1)).toBe(true); L[13] = { county: 'dublin', name: everyone('football').find(s => s.county === 'dublin')!.name }; expect(partners(L, 'football').filter(x => !x).length).toBe(3); });
});
