import { describe, expect, it } from 'vitest';
import type { Store } from '../src/game/backup';
import { cabinet, collect, measure, remember, type Played } from '../src/game/trophies';

const box = (): Store => { const m = new Map<string, string>(); return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k) }; };
const day = (mine: 0 | 1, a: [number, number, number], b: [number, number, number], scorers: Played['scorers'] = []): Played => ({ code: 'football', mine, score: [a, b].map(([g, two, p]) => ({ g, two, p })) as Played['score'], scorers, names: ['Kerry', 'Mayo'], level: 'medium' });

describe('the trophy cabinet', () => {
  it('keeps each title once, however often the season is saved', () => { const S = box(), s = { me: 'kerry', code: 'football' as const, seed: 4, honours: [{ year: 2027, what: 'Munster champions' }] }; collect(S, s); collect(S, s); s.honours.push({ year: 2028, what: 'Munster champions' }); collect(S, s); expect(cabinet(S).cups.map(c => c.year)).toEqual([2027, 2028]); });
  it('does not count a career title again when he changes team', () => { const S = box(), honours = [{ year: 2027, what: 'All-Ireland club champions' }], hero = { name: 'Fionn Test' }; collect(S, { me: 'c:kerry:fossa', code: 'football', seed: 1, honours, hero }); collect(S, { me: 'kerry', code: 'football', seed: 2, honours, hero }); expect(cabinet(S).cups).toHaveLength(1); expect(cabinet(S).cups[0].who).toBe('Fionn Test'); });
  it('sets the first marks quietly, then says what was beaten', () => { const S = box(); expect(measure(S, day(0, [1, 0, 12], [0, 0, 10]))).toEqual([]); expect(measure(S, day(1, [0, 0, 9], [1, 1, 9], [{ side: 1, p: 'A Man', kind: 'goal', min: 3, half: 1 }, { side: 0, p: 'B Man', kind: 'goal', min: 3, half: 1 }]))).toEqual(['man']); expect(measure(S, day(0, [4, 0, 20], [0, 0, 5]))).toEqual(['win', 'score']); expect(cabinet(S).best.football!.win!.n).toBe(27); });
  it('never counts a defeat as a win, and starts again if what is saved is broken', () => { const S = box(); measure(S, day(0, [0, 0, 5], [0, 0, 15])); expect(cabinet(S).best.football!.win).toBeUndefined(); S.setItem('gaa-hero-trophies', '{"v":1,"cups":[{"id":3}],"best":{"football":{"win":{"n":"x"}}}}'); expect(cabinet(S)).toEqual({ v: 1, cups: [], best: {} }); S.setItem('gaa-hero-trophies', 'nonsense'); expect(cabinet(S).cups).toEqual([]); });
  it('remembers a career that has ended, once, and leaves out a man who never played', () => {
    const S = box(), y = (year: number, apps: number) => ({ year, team: 'kerry', apps, goals: 1, points: 10 }), L = { name: 'Fionn Test', log: [y(2027, 3), y(2028, 5)] }; expect(remember(S, L, 'football', 2)).toMatchObject({ from: 2027, to: 2028, apps: 8, goals: 2, points: 20, medals: 2 }); remember(S, L, 'football', 2); remember(S, L, 'hurling', 0); expect(cabinet(S).past).toHaveLength(2);
    expect(remember(S, { name: 'B', log: [y(2027, 0)] }, 'afl', 0)).toBeNull(); collect(S, { me: 'kerry', seed: 1, honours: [{ year: 2027, what: 'X' }] }); measure(S, day(0, [1, 0, 1], [0, 0, 0])); expect(cabinet(S).past).toHaveLength(2); S.setItem('gaa-hero-trophies', '{"v":1,"cups":[],"best":{},"past":[{"name":"x"}]}'); expect(cabinet(S).past).toBeUndefined();
  });
});
