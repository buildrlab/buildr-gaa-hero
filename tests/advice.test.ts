import { expect, test } from 'vitest';
import { newStats } from '../src/sim/types';
import { fromTheLine, tryThis } from '../src/ui/advice';
const B = { pass: 'Pass', shoot: 'Shoot' }, st = (o: object) => ({ ...newStats(), ...o });
test('half-time advice picks the biggest fault, and names the buttons in hand', () => {
  expect(tryThis(st({ shots: 6, scores: 1 }), st({ shots: 5 }), 'football', -4, B)).toMatch(/1 of your 6 shots/);
  expect(tryThis(st({ shots: 6, scores: 4, turnovers: 12 }), st({ shots: 6, turnovers: 4 }), 'hurling', -2, B)).toMatch(/lost the ball 12 times.*press Pass before/);
  expect(tryThis(st({ shots: 3, scores: 2 }), st({ shots: 10 }), 'afl', -20, B, 'Switch')).toMatch(/press Switch to change to a player/);
  expect(tryThis(st({ shots: 3, scores: 2 }), st({ shots: 10 }), 'afl', -20, null)).toMatch(/have the ball, change to a player/);
  expect(tryThis(st({ frees: 7 }), st({ frees: 1 }), 'football', 0, null)).toMatch(/gave away 7 frees/);
  expect(tryThis(st({ shots: 6, scores: 5 }), st({ shots: 2 }), 'football', 5, B)).toBe('');
});
test('a manager is told which change to make, and only one he has not made', () => {
  const even = { attack: 0, defence: 0, kickouts: 0 } as const;
  expect(fromTheLine(st({}), st({ goalTry: 3 }), 'football', -1, even)).toMatch(/Sit back/);
  expect(fromTheLine(st({}), st({ goalTry: 3 }), 'football', -1, { ...even, defence: -1 })).toMatch(/Substitutions/);
  expect(fromTheLine(st({ shots: 2 }), st({ shots: 6 }), 'football', -1, even)).toMatch(/Patient/); expect(fromTheLine(st({ shots: 2 }), st({ shots: 6 }), 'hurling', -1, even)).toMatch(/Direct to get/);
  expect(fromTheLine(st({ shots: 4 }), st({ shots: 4 }), 'hurling', -9, even)).toMatch(/Direct and Press high/);
  expect(fromTheLine(st({ koAll: 5, koWon: 1 }), st({}), 'hurling', 0, even)).toMatch(/1 of your 5 puck-outs.*Short/);
});
