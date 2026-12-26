import { expect, it } from 'vitest';
import { makePanel, placeOf } from '../src/sim/people';
import { Match } from '../src/sim/match';
import { teamsFor } from '../src/data/teams';
import { FOOTBALL_CLUBMEN, HURLING_CLUBMEN } from '../src/data/clubmen';
import { placed, startsAt } from '../src/data/places';
import { enlistAll } from '../src/game/custom';
enlistAll();
const CODES = ['football', 'hurling'] as const;

it('has a reserve goalkeeper at 16 in a full panel and an outfield player there in a short one', () => {
  for (const code of CODES) for (const t of teamsFor(code)) { const P = makePanel(t.id, code), full = P.length >= 24; expect(P[15].at.gk > .4, `${t.name} ${code}`).toBe(full); expect(placeOf(P[15], 15) === 0, `${t.name} ${code}`).toBe(full); }
});
it('never sends a goalkeeper on for an outfield player who is only tired', () => {
  for (const code of CODES) {
    const m = new Match({ code, home: 'limerick', away: 'cork', seed: 5, halfSecs: 90, level: 'medium', human: [false, false], wind: { x: 0, z: 0 }, wet: 0 } as ConstructorParameters<typeof Match>[0]);
    m.half = 2; m.clock = m.halfSecs; for (let k = 0; k < 40; k++) m.autoSubs(false);
    expect(m.subsUsed[0]).toBeGreaterThan(0);
    for (const p of m.pl) if (p.slot > 0) expect(p.who.at.gk, `${p.who.name} ${code}`).toBeLessThanOrEqual(.4);
  }
});
it('lists 26 different men for every county, by their full names, and finds each club man in his panel', () => {
  const plain = (s: string) => s.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase();
  for (const code of CODES) {
    for (const t of teamsFor(code)) { const names = makePanel(t.id, code).map(p => p.name); expect(names.length, `${t.name} ${code}`).toBeGreaterThanOrEqual(26); expect(new Set(names.map(plain)).size, `${t.name} ${code}`).toBe(names.length); expect(names.filter(n => /^[A-Z]\.? /.test(n)), `${t.name} ${code}`).toEqual([]); }
    const clubs = code === 'football' ? FOOTBALL_CLUBMEN : HURLING_CLUBMEN;
    for (const id in clubs) { const names = makePanel(id, code).map(p => p.name); for (const part of clubs[id].split(';')) for (const n of part.split('=')[1].split(',')) expect(names, `${id} ${code}`).toContain(n.trim()); }
  }
});
it('gives substitutes the position they start in, and only names men who are on a bench', () => {
  for (const k of placed()) { const [, id, code, name] = /^(\S+) (\S+) (.+)$/.exec(k)!, P = makePanel(id, code as 'football'), i = P.findIndex(p => p.name === name); expect(i, k).toBeGreaterThan(15); expect(placeOf(P[i], i), k).toBe(startsAt(id, code, name)); expect(placeOf(P[i], i), k).toBeGreaterThan(0); }
  const L = makePanel('limerick', 'hurling'), at = (n: string) => { const i = L.findIndex(p => p.name === n); return placeOf(L[i], i); }; expect(at('David Reidy')).toBe(9); expect(at('Dan Morrissey')).toBe(2);
});
it('rates two men of the same name each as himself', () => {
  const at = (id: string, code: 'football' | 'hurling', n: string) => makePanel(id, code).find(p => p.name === n)!.ovr;
  expect(at('cork', 'hurling', 'Brian Hayes')).toBeGreaterThan(at('dublin', 'hurling', 'Brian Hayes') + 8);
});
