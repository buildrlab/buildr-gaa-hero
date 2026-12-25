import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom'; import type { MatchOpts } from '../src/sim/types';
describe('two people in one match', () => {
  it('points each of them at a man on their own side from the start', () => {
    enlistAll(); for (const [code, home, away] of [['football', 'kerry', 'mayo'], ['hurling', 'cork', 'clare'], ['rules', 'ireland', 'australia'], ['afl', 'afl:geelong', 'afl:sydney']]) {
      const m = startMatch({ code, home, away, seed: 2, halfSecs: 60, level: 'easy', human: [true, true], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: true } as unknown as MatchOpts); for (const s of [0, 1]) expect(m.pl[m.hs[s].active].side, code).toBe(s);
    }
  });
});
