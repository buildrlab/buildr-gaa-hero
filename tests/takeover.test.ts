import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match'; import { noInput, type MatchOpts } from '../src/sim/types';
describe('a friend who has to go', () => {
  for (const code of ['football', 'hurling'] as const) it(`leaves his ${code} side to the computer, which plays on to the end`, () => {
    const m = startMatch({ code, home: 'kerry', away: 'cork', seed: 4, halfSecs: 60, level: 'hard', human: [true, true], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: true } as MatchOpts), still = JSON.stringify(m.skill[1]);
    for (let i = 0; i < 900; i++) m.step([noInput(), noInput()]); m.takeOver(1); expect(m.o.human).toEqual([true, false]); expect(JSON.stringify(m.skill[1])).not.toBe(still); const played = () => m.stats[1].passes + m.stats[1].shots, from = played(); // against men standing still, hurlers can win a match without a pass
    for (let i = 0; i < 60000 && m.phase !== 'full'; i++) { if (m.phase === 'break') m.resume(); m.step([noInput(), noInput()]); } expect(m.phase).toBe('full'); expect(played()).toBeGreaterThan(from + 3);
  });
});
