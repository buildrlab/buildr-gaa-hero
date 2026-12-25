import { describe, expect, it } from 'vitest';
import { Review, stand } from '../src/game/review';
import { newFrame } from '../src/game/frame';

const strip = (n: number) => Array.from({ length: n }, (_, i) => { const f = newFrame(15); f.ball[0] = i; f.time = i / 30; return f; });
describe('watching it again', () => {
  it('starts four seconds back, plays to the end and stops there', () => { const r = new Review(strip(300), 15, 1); expect(r.i).toBe(179); r.pace = 1; for (let k = 0; k < 400; k++) r.step(1 / 60); expect(r.i).toBe(r.length); expect(r.playing).toBe(false); expect(r.f.ball[0]).toBeCloseTo(299, 3); });
  it('starts again from the beginning when it has run out', () => { const r = new Review(strip(90), 15, 1); r.seek(1e9); r.play(); expect(r.i).toBe(0); expect(r.playing).toBe(true); });
  it('holds still while the slider is moved, and lives no time while it stands still', () => { const r = new Review(strip(90), 15, 1); r.seek(20.5); r.step(1 / 60); expect(r.f.ball[0]).toBeCloseTo(20.5, 3); expect(r.step(1 / 60)).toBe(0); expect(r.playing).toBe(false); });
  it('never goes under the grass or upside down', () => { const r = new Review(strip(90), 15, 1); r.turn(9, -50); expect(r.tilt).toBeGreaterThan(0); r.turn(0, 99); expect(r.tilt).toBeLessThan(Math.PI / 2); r.zoom(0); expect(r.far).toBeGreaterThan(1); });
  it('stands behind the attack and beyond the goal at either end', () => { for (const e of [1, -1]) { expect(Math.cos(stand('behind', e).yaw) * e).toBeLessThan(0); expect(Math.cos(stand('goal', e).yaw) * e).toBeGreaterThan(0); } });
});
