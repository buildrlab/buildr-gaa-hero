import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import type { MatchOpts } from '../src/sim/types';
import { clockAt } from '../src/ui/report';

/** Plays a match and notes when each part ended, in match minutes. */
const run = (code: 'football' | 'hurling', seed: number) => {
  const m = new Match({ code, home: 'cork', away: 'clare', seed, halfSecs: 150, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as MatchOpts);
  const ends: number[] = [], added: number[] = []; let hooters = 0, seen = 0, n = 0;
  while (m.phase !== 'full' && n++ < 60000) { m.step(); for (const e of m.evs) if (e.n > seen) { seen = e.n; if (e.type === 'hooter') hooters++; if (e.type === 'added') added.push(e.v!); } if (m.phase === 'break') { ends.push(m.min); m.resume(); } } ends.push(m.min);
  return { m, ends, added, hooters };
};
describe('the clock', () => {
  it('ends each half of football on the hooter', () => { const { ends, added, hooters } = run('football', 3); expect(hooters).toBe(2); expect(added).toEqual([]); for (const e of ends) expect(e).toBe(35); });
  it('gives hurling added time and no hooter', () => {
    for (const seed of [1, 2, 3]) { const { m, ends, added, hooters } = run('hurling', seed); expect(m.phase).toBe('full'); expect(hooters).toBe(0); expect(added.length).toBe(2); expect(added[0]).toBeGreaterThanOrEqual(1); expect(added[0]).toBeLessThanOrEqual(4); expect(added[1]).toBeGreaterThanOrEqual(2); expect(added[1]).toBeLessThanOrEqual(7); ends.forEach((e, i) => expect(e).toBeCloseTo(35 + added[i], 1)); }
  });
  it('lets a free that was already given be taken after the hooter, but only as a shot', () => {
    for (const x of [30, 62]) { const m = new Match({ code: 'football', home: 'kerry', away: 'mayo', seed: 4, halfSecs: 200, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as MatchOpts); while (m.phase !== 'play') m.step();
      const s = m.dir[0]; m.awardFree(0, s * (m.pitch.hl - x), 4, 'Foul'); m.clock = m.halfSecs - .1; const was = m.evN; let n = 0; while ((m.phase as string) !== 'break' && n++ < 3000) m.step(); const E = m.evs.filter(e => e.n > was); expect(m.phase).toBe('break'); expect(E.find(e => e.type === 'hooter')!.v).toBe(1); expect(E.some(e => e.type === 'shot' && e.side === 0)).toBe(true); }
  });
  it('writes minutes past the end as 35+2', () => { expect(clockAt(1, 36.4, 'hurling')).toBe("35+2'"); expect(clockAt(2, 12.2, 'football')).toBe("48'"); expect(clockAt(2, 35, 'football')).toBe("70+1'"); expect(clockAt(3, 4, 'hurling')).toBe("75'"); });
});
