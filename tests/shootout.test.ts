import { expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { leadOf, penGoals } from '../src/sim/types';

it('plays a shoot-out with no match before it, to a winner, in both codes', () => {
  for (const code of ['football', 'hurling'] as const) for (let seed = 1; seed < 7; seed++) {
    const M = startMatch({ code, home: 'cork', away: 'galway', seed, halfSecs: 240, level: 'medium', wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false, human: [false, false], shootout: true }); let n = 0; for (; n < 60 * 240 && M.phase !== 'full'; n++) M.step();
    expect(M.phase, `${code} ${seed}`).toBe('full'); const [a, b] = penGoals(M.pens!); expect(a).not.toBe(b); expect(Math.sign(leadOf(M))).toBe(Math.sign(a - b)); expect(M.score.map(s => s.g + s.p)).toEqual([0, 0]);
  }
});
