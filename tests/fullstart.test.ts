import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import { noInput, type Level, type MatchOpts } from '../src/sim/types';

const start = (level: Level, simple: [boolean, boolean]) => { const m = new Match({ code: 'football', home: 'kerry', away: 'mayo', seed: 4, halfSecs: 120, level, human: [true, false], simple, wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as MatchOpts); while (m.phase !== 'play') m.step([noInput(), noInput()]); return m; };
describe('help on easy with the full controls', () => {
  it('is there on easy and with two buttons, and nowhere else', () => {
    expect(start('easy', [false, false]).aided(0)).toBe(true); for (const l of ['medium', 'hard', 'advanced'] as Level[]) { expect(start(l, [false, false]).aided(0)).toBe(false); expect(start(l, [true, false]).aided(0)).toBe(true); }
  });
});
