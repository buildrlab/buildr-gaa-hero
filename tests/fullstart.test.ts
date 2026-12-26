import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import { offBy } from '../src/sim/human';
import { noInput, type Level, type MatchOpts } from '../src/sim/types';

const start = (level: Level, simple: [boolean, boolean]) => { const m = new Match({ code: 'football', home: 'kerry', away: 'mayo', seed: 4, halfSecs: 120, level, human: [true, false], simple, wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as MatchOpts); while (m.phase !== 'play') m.step([noInput(), noInput()]); return m; };
describe('help with the full controls on the two gentler levels', () => {
  it('is there on easy, on medium and with two buttons, and nowhere else', () => {
    expect(start('easy', [false, false]).aided(0)).toBe(true); expect(start('medium', [false, false]).aided(0)).toBe(true); for (const l of ['hard', 'advanced'] as Level[]) { expect(start(l, [false, false]).aided(0)).toBe(false); expect(start(l, [true, false]).aided(0)).toBe(true); }
  });
  it('forgives a kick that is a little off on easy, less so on medium, and nowhere else', () => {
    expect(offBy(start('easy', [false, false]), .2)).toBeCloseTo(.11); expect(offBy(start('medium', [false, false]), .2)).toBeCloseTo(.16); for (const l of ['hard', 'advanced'] as Level[]) expect(offBy(start(l, [false, false]), .2)).toBe(.2); const d = start('easy', [false, false]); (d as unknown as { drill: object }).drill = {}; expect(offBy(d, .2)).toBe(.2);
  });
});
