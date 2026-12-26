import { describe, expect, it } from 'vitest';
import { latest, soFar } from '../src/game/elsewhere';
import { meanwhile, moveOn, myFixture, newSeason, record, table } from '../src/game/season';

describe('scores from the other grounds', () => {
  it('only ever go up, and end on the result', () => {
    let was = [0, 0]; for (let t = 0; t <= 1.001; t += .1) { const [g, p] = soFar([3, 17], 'x', t); expect(g).toBeGreaterThanOrEqual(was[0]); expect(p).toBeGreaterThanOrEqual(was[1]); was = [g, p]; }
    expect(was).toEqual([3, 17]);
  });
  for (const code of ['football', 'hurling'] as const) it(`stay out of the ${code} tables until the week is over, and come out as they would have`, () => {
    const id = code === 'football' ? 'kerry' : 'cork', a = newSeason(code, id, 'medium', 4, 5, true), b = newSeason(code, id, 'medium', 4, 5, true);
    for (let k = 0; k < 14 && myFixture(a); k++) {
      const f = myFixture(a)!, before = JSON.stringify(table(a, f.comp, f.tag)), L = meanwhile(a, f), n = a.week.fx.length; expect(L.length).toBeLessThanOrEqual(6); if (f.comp === 'league') expect(L.length).toBeGreaterThan(0);
      expect(JSON.stringify(table(a, f.comp, f.tag))).toBe(before); expect(a.week.fx.filter(x => x.win).length).toBeLessThan(n); expect(meanwhile(a, f)).toEqual(L); /* once is enough, however often it is asked */
      for (const s of [a, b]) { record(s, [[2, 10], [0, 9]]); moveOn(s); } for (const o of L) { const r = a.past.flatMap(w => w.fx).find(x => x.a === o.a && x.b === o.b && x.score && String(x.score) === String(latest(o, 1))); expect(r).toBeTruthy(); }
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    }
  });
  it('are the size of the matches you play, and the same counties win', () => {
    const all = (half: number) => { const s = newSeason('football', 'kerry', 'medium', half, 5, true); for (let k = 0; k < 7 && myFixture(s); k++) { record(s, [[0, 5], [0, 3]]); moveOn(s); } return s.past.flatMap(w => w.fx).filter(f => f.a !== 'kerry' && f.b !== 'kerry' && f.comp === 'league'); };
    const mean = (L: ReturnType<typeof all>) => L.reduce((n, f) => n + f.score!.reduce((x, t) => x + t[0] * 3 + t[1], 0), 0) / L.length, short = all(2), long = all(15);
    expect(short.map(f => f.win)).toEqual(long.map(f => f.win)); expect(mean(long)).toBeGreaterThan(38); expect(mean(short)).toBeGreaterThan(5); expect(mean(short)).toBeLessThan(13); for (const f of short) for (const t of f.score!) { expect(t[0]).toBeGreaterThanOrEqual(0); expect(t[1]).toBeGreaterThanOrEqual(0); }
  });
});
