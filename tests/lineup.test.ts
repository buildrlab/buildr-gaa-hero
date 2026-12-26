import { expect, it } from 'vitest';
import { newFrame, PF, PN } from '../src/game/frame';
import { frontOf, lineCam, lineUp, march, PARADE, placeOf, present } from '../src/game/lineup';
it('stands thirty men in a line, each in his own place, with the captains in the middle', () => {
  const f = newFrame(15); f.m = { phase: 'throwin', owner: 3 } as typeof f.m; lineUp(f, 15, [8, 5]);
  const xs = Array.from({ length: 30 }, (_, i) => f.p[i * PN + PF.x]).sort((a, b) => a - b); for (let i = 1; i < 30; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThan(.6);
  expect(xs.filter(x => x < 0).length).toBe(15); expect(Math.abs(placeOf(8, 15, 8)[0])).toBeCloseTo(1.9); expect(Math.abs(placeOf(20, 15, 5)[0])).toBeCloseTo(1.9); expect(f.m.owner).toBe(-1);
});
it('goes past every man, and never through one', () => { for (const tall of [true, false]) { let lo = 9, hi = -9; for (let k = 0; k <= 1; k += .01) { const c = lineCam(k, tall); lo = Math.min(lo, c.eye[0]); hi = Math.max(hi, c.eye[0]); expect(c.eye[2]).toBeGreaterThan(2.5); } expect(lo).toBeLessThan(-11); expect(hi).toBeGreaterThan(11); } });
it('marches both teams behind the band, nobody on top of anybody', () => {
  const f = newFrame(15); f.m = { phase: 'throwin' } as typeof f.m; for (const t of [0, 4, PARADE]) { march(f, 15, [8, 5], t); for (let i = 0; i < 30; i++) { expect(f.p[i * PN + PF.x]).toBeLessThan(frontOf(t) - 5); for (let j = 0; j < i; j++) expect(Math.hypot(f.p[i * PN] - f.p[j * PN], f.p[i * PN + 1] - f.p[j * PN + 1])).toBeGreaterThan(1.2); } }
});
it('gathers the winners round the captain with the cup, with nobody in front of him', () => {
  for (const men of [15, 18]) for (const side of [0, 1] as const) { const f = newFrame(men); f.m = { phase: 'full' } as typeof f.m; const [x, z] = present(f, men, side, 8, -36, 3), c = side * men + 8; expect(f.p[c * PN]).toBe(x);
    for (let i = 0; i < men * 2; i++) { const px = f.p[i * PN], pz = f.p[i * PN + 1]; if (Math.floor(i / men) !== side) { expect(Math.abs(px)).toBeGreaterThan(20); continue; } if (i !== c) expect(pz).toBeLessThan(z + .5); for (let j = side * men; j < i; j++) expect(Math.hypot(px - f.p[j * PN], pz - f.p[j * PN + 1])).toBeGreaterThan(.6); } }
});
