import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import { noInput, type MatchOpts } from '../src/sim/types';

describe('a goalkeeper who is put off', () => {
  for (const code of ['football', 'hurling'] as const) it(`${code}: always has somebody in goal after him, whoever else is off`, () => {
    const m = new Match({ code, home: 'cork', away: 'clare', seed: 3, halfSecs: 240, level: 'hard', human: [false, false], simple: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as MatchOpts);
    while (m.phase !== 'play') m.step([noInput(), noInput()]); const G = m.pl[15], gone = G.who.name; for (const k of [2, 3]) m.pl[15 + k].off = 600; G.off = 600; G.yellow = 1; m.pl[16].yellow = 0;
    m.coverKeeper(G); expect(m.pl[15].off).toBeLessThanOrEqual(0); expect(m.pl[15].who.name).not.toBe(gone); expect(m.pl[15].yellow).toBe(0);
    const sent = m.pl.find(p => p.side === 1 && p.who.name === gone)!; expect(sent.off).toBeGreaterThan(0); expect(sent.yellow).toBe(1);
    // and the next kick-out is taken
    m.award({ type: 'kickout', side: 1, x: -m.dir[1] * (m.pitch.hl - 4), z: 0 }, 'Kick-out'); let t = 0; while (m.phase !== 'play' && t++ < 60 * 25) m.step([noInput(), noInput()]); expect(m.phase).toBe('play');
  });
});
