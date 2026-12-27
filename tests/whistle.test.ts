// After the last whistle: a hand for an opponent, and then the captain.
import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { noInput } from '../src/sim/types';

describe('after the last whistle', () => {
  it.each([['football', 0, 9], ['hurling', 4, 9], ['hurling', 4, 2], ['hurling', 4, 5], ['hurling', 4, 13]] as const)('%s, won by %d (%d): opponents meet face to face, two by two, and nobody runs through anybody', (code, lead, seed) => {
    const m = startMatch({ code, home: 'cork', away: 'dublin', seed, halfSecs: 60, level: 'medium', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false });
    for (let i = 0; i < 900; i++) m.step([noInput(), noInput()]);
    m.half = 2; for (let i = 0; i < 6000 && m.phase !== 'full'; i++) { m.score = [{ g: 0, two: 0, p: 5 + lead }, { g: 0, two: 0, p: 5 }]; m.clock = Math.max(m.clock, m.o.halfSecs + 99); m.step([noInput(), noInput()]); if (m.phase === 'break') m.resume(); }
    expect(m.phase).toBe('full'); const met = new Set<string>(); let least = 9;
    for (let i = 0; i < 390; i++) { m.step([noInput(), noInput()]); for (const a of m.pl) for (const b of m.pl) if (!a.side && b.side && a.off <= 0 && b.off <= 0 && !a.act && !b.act) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < 1.25 && Math.cos(a.face - b.face) < -.8) { met.add(`${a.id} ${b.id}`); least = Math.min(least, d); } } }
    expect(met.size).toBeGreaterThan(2); expect(least).toBeGreaterThan(.55);
  });
});
