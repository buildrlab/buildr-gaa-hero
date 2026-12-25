import { describe, expect, it } from 'vitest';
import { FLOOR, FULL, paceOf, sharpen, START, TOP, type Sharp } from '../src/render/sharp';

/** A phone whose frame takes `fixed` ms plus `each` ms for every unit of picture, on a 60 Hz screen, over a match of ten minutes. */
const play = (fixed: number, each: number, wait = 1000 / 60) => {
  let s: Sharp = { ratio: START[0], cap: 9 }, drops = 0, last = 0; const N = 240;
  for (let i = 0; i < N; i++) { const work = fixed + each * s.ratio ** 2, n = sharpen(s, Math.max(wait, work), TOP[0]); if (n.ratio < s.ratio) drops++; if (n.ratio !== s.ratio) last = i; s = n; }
  return { ratio: s.ratio, drops, last };
};
describe('how sharp a phone draws', () => {
  it('lets a fast phone reach the top', () => { const r = play(3, 2); expect(r.ratio).toBe(TOP[0]); expect(r.drops).toBe(0); });
  it('settles a middling phone after a drop or two', () => { for (const each of [6, 7, 8, 9, 10, 12]) { const r = play(4, each); expect(r.drops, `${each}`).toBeLessThanOrEqual(2); expect(r.last, `${each}`).toBeLessThan(24); expect(r.ratio, `${each}`).toBeGreaterThan(.9); } });
  it('settles on a screen that only shows whole steps', () => { let s: Sharp = { ratio: START[0], cap: 9 }, drops = 0; for (let i = 0; i < 240; i++) { const n = sharpen(s, 4 + 7 * s.ratio ** 2 > 16.7 ? 33.3 : 16.7, TOP[0]); if (n.ratio < s.ratio) drops++; s = n; } expect(drops).toBeLessThanOrEqual(2); expect(4 + 7 * s.ratio ** 2).toBeLessThan(16.8); });
  it('takes a slow phone down to the floor', () => { const r = play(24, 10); expect(r.ratio).toBe(FLOOR); });
  it('does not blur the picture when the phone only saves its battery', () => {
    let s: Sharp = { ratio: START[0], cap: 9, pace: paceOf(Array(20).fill(33.3)) }; for (let i = 0; i < 100; i++) s = sharpen(s, 33.4, TOP[0]); expect(s.ratio).toBe(TOP[0]); expect(s.lean).toBeFalsy();
    s = { ratio: 1.6, cap: 9 }; for (let i = 0; i < 60; i++) s = sharpen(s, 33.4, TOP[0]); expect(s.ratio).toBe(1.6); // the saving came on in the middle of a match
  });
  it('knows the pace of the screen', () => { expect(paceOf([33, 34, 33])).toBe(FULL); expect(paceOf([...Array(20).fill(45), 17])).toBe(FULL); expect(paceOf(Array(12).fill(8.3))).toBe(FULL); });
  it('saves on shadows before sharpness', () => { const s = sharpen({ ratio: 1.25, cap: 9 }, 30, TOP[0]); expect(s.lean).toBe(true); expect(s.ratio).toBe(1.25); });
});
