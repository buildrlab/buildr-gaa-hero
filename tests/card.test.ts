import { expect, test } from 'vitest';
import type { Scorer } from '../src/sim/types';
import { tallies } from '../src/ui/card';

const s = (side: 0 | 1, p: string, kind: Scorer['kind']): Scorer => ({ side, p, kind, min: 1, half: 1 });
test('adds up what each man scored, the way each game writes it', () => {
  const L = [s(0, 'Ann A', 'point'), s(0, 'Bob B', 'goal'), s(0, 'Bob B', 'two'), s(1, 'Cat C', 'point'), s(0, 'Ann A', 'point')]; expect(tallies(L, 0, 'football')).toEqual([{ who: 'Bob B', what: '1-02', n: 5 }, { who: 'Ann A', what: '0-02', n: 2 }]); expect(tallies(L, 1, 'football')).toEqual([{ who: 'Cat C', what: '0-01', n: 1 }]);
  expect(tallies([s(0, 'Ann A', 'goal'), s(0, 'Ann A', 'behind')], 0, 'afl')).toEqual([{ who: 'Ann A', what: '1.1', n: 7 }]); expect(tallies([s(0, 'Ann A', 'over'), s(0, 'Ann A', 'behind'), s(0, 'Ann A', 'goal')], 0, 'rules')).toEqual([{ who: 'Ann A', what: '1.1.1', n: 10 }]);
});
