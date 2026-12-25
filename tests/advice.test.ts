import { expect, test } from 'vitest';
import { newStats } from '../src/sim/types';
import { tryThis } from '../src/ui/advice';
const B = { pass: 'Pass', shoot: 'Shoot' }, st = (o: object) => ({ ...newStats(), ...o });
test('half-time advice picks the biggest fault, and names the buttons in hand', () => {
  expect(tryThis(st({ shots: 6, scores: 1 }), st({ shots: 5 }), 'football', -4, B)).toMatch(/1 of your 6 shots/);
  expect(tryThis(st({ shots: 6, scores: 4, turnovers: 12 }), st({ shots: 6, turnovers: 4 }), 'hurling', -2, B)).toMatch(/lost the ball 12 times.*press Pass to pass/);
  expect(tryThis(st({ shots: 3, scores: 2 }), st({ shots: 10 }), 'afl', -20, B, 'Switch')).toMatch(/press Switch to change to a player/);
  expect(tryThis(st({ shots: 3, scores: 2 }), st({ shots: 10 }), 'afl', -20, null)).toMatch(/have the ball, change to a player/);
  expect(tryThis(st({ frees: 7 }), st({ frees: 1 }), 'football', 0, null)).toMatch(/gave away 7 frees/);
  expect(tryThis(st({ shots: 6, scores: 5 }), st({ shots: 2 }), 'football', 5, B)).toBe('');
});
