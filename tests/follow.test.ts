import { describe, expect, it } from 'vitest';
import { Crowd, type View } from '../src/audio/crowd';
import type { Sound } from '../src/audio/sound';
const score = (p: number) => ({ g: 0, two: 0, p });
const view = (o: Partial<View> = {}): View => ({ phase: 'play', poss: 0, dir: [1, -1], score: [score(9), score(8)], half: 1, min: 10, shot: null, set: null, ...o });
/** How loud, and how hushed, once it has settled. */
const settle = (m: View, x: number) => { let out = [0, 0]; const c = new Crowd({ ambience: (k: number, _dt: number, hush: number) => { out = [k, hush]; } } as unknown as Sound); for (let i = 0; i < 300; i++) c.feel(m, x, 1 / 60); return out; };
describe('the crowd', () => {
  it('rises as an attack comes, whichever end it is at, and again when the ball is in the air', () => { const own = settle(view(), -40)[0], mid = settle(view(), 25)[0], near = settle(view(), 50)[0], shot = settle(view({ shot: { side: 0 } }), 50)[0]; expect(own).toBeLessThan(mid); expect(mid).toBeLessThan(near); expect(near).toBeLessThan(shot); expect(settle(view({ poss: 1 }), -50)[0]).toBeCloseTo(near); });
  it('does not get excited by a kick-out', () => { expect(settle(view({ phase: 'set', set: { type: 'kickout', side: 1, shot: false, x: 60 } }), 60)).toEqual([.25, 1]); });
  it('holds its breath over a free that matters', () => { const set = { type: 'free' as const, side: 0 as const, shot: true, x: 40 }, early = settle(view({ phase: 'set', set }), 40)[1], late = settle(view({ phase: 'set', set, half: 2, min: 33 }), 40)[1]; expect(early).toBeLessThan(1); expect(late).toBeLessThan(early); });
});
