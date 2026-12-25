import { describe, expect, it } from 'vitest';
import { swingTo, turnTo } from '../src/render/world';
describe('looking at the man in the ring at a kick-out', () => {
  it('stays straight when he is already in the picture', () => expect(turnTo(40, 5, 50, 1.78)).toBeCloseTo(0));
  it('turns towards him on either side when he is not', () => { expect(turnTo(20, 30, 50, 1.78)).toBeGreaterThan(.1); expect(turnTo(20, -30, 50, 1.78)).toBeCloseTo(-turnTo(20, 30, 50, 1.78)); });
  it('never turns so far that the kicker leaves the picture', () => { for (const a of [.46, 1, 1.78, 2.2]) expect(Math.atan(turnTo(1, 60, 50, a))).toBeLessThan(Math.atan(Math.tan(25 / 57.3) * a)); });
  it('swings round behind the kicker on an upright phone, but never past him', () => { expect(swingTo(40, 2)).toBeCloseTo(0); expect(swingTo(20, 20)).toBeGreaterThan(.6); expect(swingTo(20, -20)).toBeCloseTo(-swingTo(20, 20)); expect(swingTo(-10, 40)).toBeLessThan(1.1); });
});
