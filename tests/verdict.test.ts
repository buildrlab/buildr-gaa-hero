import { describe, expect, it } from 'vitest';
import { shotLine, verdict } from '../src/ui/report';
import { PITCH as GAELIC } from '../src/sim/pitch';
import { newStats, type Score, type Stats } from '../src/sim/types';
import type { Meta } from '../src/game/frame';

const say = (score: [Score, Score], a: Partial<Stats> = {}, b: Partial<Stats> = {}, code: 'football' | 'rules' = 'football') => verdict([{ ...newStats(), poss: 50, ...a }, { ...newStats(), poss: 50, ...b }], { score } as unknown as Meta, code, ['Kerry', 'Mayo'], true).join(' ');
describe('the words over the numbers', () => {
  it('credits the goals only when they cover the gap', () => {
    expect(say([{ g: 2, two: 0, p: 9 }, { g: 0, two: 0, p: 10 }])).toContain('The 2 goals made the difference.');
    expect(say([{ g: 1, two: 0, p: 20 }, { g: 0, two: 0, p: 8 }])).not.toContain('made the difference');
    expect(say([{ g: 2, two: 0, p: 5 }, { g: 0, two: 0, p: 20 }])).not.toContain('made the difference');
    expect(say([{ g: 3, two: 0, p: 0, o: 9 }, { g: 0, two: 0, p: 0, o: 0 }], {}, {}, 'rules')).not.toContain('made the difference');
  });
  it('blames the wides only on a team that did not win', () => {
    expect(say([{ g: 0, two: 0, p: 15 }, { g: 0, two: 0, p: 9 }], { wides: 9 })).toContain('got away with it');
    expect(say([{ g: 0, two: 0, p: 9 }, { g: 0, two: 0, p: 15 }], { wides: 9 })).toContain('cost them');
  });
});
describe('a mark on the shot map', () => {
  it('says who, what, from how far and when', () => {
    const q = { side: 0, p: 'Tom Walker', x: 40, z: 0, res: 'two', free: false, low: false, min: 11.5, half: 1 } as const, from = Math.round(GAELIC.hl - 40);
    expect(shotLine(q, 'football')).toBe(`Tom Walker: two points from ${from} metres, 12'`);
    expect(shotLine({ ...q, x: GAELIC.hl - 1, res: 'goal' }, 'football')).toContain('a goal from 1 metre,');
    expect(shotLine({ ...q, res: 'wide', free: true }, 'hurling')).toContain('metres, from a free,');
  });
});
