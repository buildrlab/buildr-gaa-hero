import { describe, expect, it } from 'vitest';
import { levelSkill, type Level } from '../src/sim/types'; import type { Code } from '../src/data/teams';

const CODES: Code[] = ['football', 'hurling', 'rules', 'afl'], ORDER: Level[] = ['easy', 'medium', 'hard', 'advanced'];
describe('the four levels', () => {
  for (const code of CODES) for (const secs of [90, 180, 360, 600, 900]) it(`get harder one after another in ${code}, at ${secs} seconds a half`, () => {
    for (let i = 1; i < ORDER.length; i++) { const lo = levelSkill(ORDER[i - 1], code, secs), hi = levelSkill(ORDER[i], code, secs); expect(hi.err, `${ORDER[i]} misses less`).toBeLessThan(lo.err); expect(hi.react, `${ORDER[i]} reacts sooner`).toBeLessThan(lo.react); expect(hi.tackle, `${ORDER[i]} tackles better`).toBeGreaterThan(lo.tackle); expect(hi.speed, `${ORDER[i]} is as quick`).toBeGreaterThanOrEqual(lo.speed); }
  });
});
