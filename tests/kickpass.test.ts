import { expect, test } from 'vitest';
import { Match } from '../src/sim/match';

// The GAA's 2026 figures: about four hand passes for every kick pass. It once drifted to nearly nine without anybody noticing.
test('football is not all hand passing, and not all kicking', () => {
  let hand = 0, kick = 0;
  for (const [home, away, seed] of [['kerry', 'mayo', 1], ['derry', 'clare', 2]] as const) {
    const m = new Match({ code: 'football', home, away, seed, halfSecs: 400, level: 'hard', human: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false }); let seen = 0, n = 0;
    while (m.phase !== 'full' && n++ < 200000) { m.step(); if (m.phase === 'break') m.resume(); for (const e of m.evs) if (e.n > seen) { seen = e.n; if (e.type === 'hand') hand++; else if (e.type === 'kick' && !e.s && !m.shot) kick++; } }
  }
  expect(hand / kick).toBeGreaterThan(2.4); expect(hand / kick).toBeLessThan(6.5);
});
