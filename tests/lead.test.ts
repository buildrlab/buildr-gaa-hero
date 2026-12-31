import { expect, it } from 'vitest';
import { Lead } from '../src/net/lead';
import { trial } from '../tools/lead';
it('the one who joined sees his man set off at once, and never far from where he is', () => { for (const lag of [120, 300]) { const r = trial(lag, 3, 80); expect(r.turns).toBeGreaterThan(10); expect(r.first[1] / r.turns).toBeLessThan(130); expect(r.first[1]).toBeLessThan(r.first[0] * .55); expect(r.most).toBeLessThanOrEqual(.81); expect(r.off / r.n).toBeLessThan(.7); expect(r.back - r.back0).toBeLessThan(r.n * .01); } });
it('standing still, or with another man, he is shown exactly where he is', () => { const L = new Lead(), go = { x: 1, z: 0, sprint: true }, no = { x: 0, z: 0, sprint: false }; for (let i = 0; i < 30; i++) L.tick(1 / 60, go, true, .2, 4, true); expect(L.x).toBeGreaterThan(.3); L.tick(1 / 60, go, true, .2, 5, true); expect(L.x).toBe(0); for (let i = 0; i < 300; i++) L.tick(1 / 60, no, true, .2, 5, true); expect(Math.hypot(L.x, L.z)).toBeLessThan(.01); });
