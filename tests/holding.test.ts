// A good tackle is rewarded: the computer's men are sometimes caught holding the ball, and mostly are not.
import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom';
describe('holding the ball', () => {
  for (const [code, home, away] of [['rules', 'ireland', 'australia'], ['afl', 'afl:geelong', 'afl:sydney']] as const) it(`is given against the computer in ${code}`, () => {
    enlistAll(); let held = 0, holding = 0; for (let k = 1; k < 9; k++) { const m = startMatch({ code, home, away, seed: k, halfSecs: 180, level: 'hard', human: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]); let seen = 0; for (let g = 0; g < 6e4 && m.phase !== 'full'; g++) { m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') m.resume(); for (const e of m.evs) if (e.n > seen) { seen = e.n; if (e.type === 'held') held++; if (e.type === 'foul' && e.s === 'holding') holding++; } } }
    expect(holding).toBeGreaterThan(1); expect(holding / held).toBeLessThan(.35); }, 240000);
});
