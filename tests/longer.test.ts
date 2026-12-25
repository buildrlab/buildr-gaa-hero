import { describe, expect, it } from 'vitest';
import type { Code } from '../src/data/teams';
import { levelSkill } from '../src/sim/types';

const CODES: Code[] = ['football', 'hurling', 'rules', 'afl'];
describe('a level in a longer match', () => {
  it('never makes the computer slower to react or worse in the tackle', () => {
    for (const c of CODES) for (const l of ['easy', 'medium', 'hard', 'advanced'] as const) {
      const a = levelSkill(l, c, 180), b = levelSkill(l, c, 900); expect(b.react).toBeLessThanOrEqual(a.react); expect(b.tackle).toBeGreaterThanOrEqual(a.tackle); expect(b.speed).toBeLessThanOrEqual(Math.max(a.speed, 1.1)); expect(b.react).toBeGreaterThan(0);
    }
  });
  it('leaves Easy and the shortest matches as they were', () => { for (const c of CODES) { expect(levelSkill('easy', c, 900)).toEqual(levelSkill('easy', c, 180)); expect(levelSkill('medium', c, 120)).toEqual(levelSkill('medium', c, 180)); } });
  it('keeps Medium well short of Hard', () => { for (const c of CODES) expect(levelSkill('medium', c, 900).react).toBeGreaterThan(levelSkill('hard', c, 180).react); });
});
