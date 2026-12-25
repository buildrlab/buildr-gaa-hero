import { expect, it } from 'vitest';
import { Bot } from '../tools/bots';
import { Match } from '../src/sim/match';

it('has something to defend on easy: the computer goes for scores instead of passing for ever', () => {
  let shots = 0;
  for (const seed of [1, 2, 3]) {
    const m = new Match({ code: 'football', home: 'kerry', away: 'dublin', seed, halfSecs: 150, level: 'easy', human: [true, false], simple: [true, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as ConstructorParameters<typeof Match>[0]);
    const b = new Bot('newcomer', 0, seed + 9);
    for (let n = 0; m.phase !== 'full' && n < 200000; n++) { m.step([b.read(m), m.inputs[1]]); if (m.phase === 'break') m.resume(); }
    shots += m.stats[1].shots;
  }
  expect(shots / 3).toBeGreaterThan(3.5);
}, 30000);
