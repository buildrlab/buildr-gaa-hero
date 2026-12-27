import { expect, test } from 'vitest';
import { PN, capture, newFrame, runOn } from '../src/game/frame';
import { Match } from '../src/sim/match';
test('for a moment without news everybody runs on, close to where they really go', () => {
  const m = new Match({ code: 'football', home: 'kerry', away: 'mayo', seed: 5, halfSecs: 120, level: 'medium', human: [false, false], wind: { x: 0, z: 0 }, wet: 0 } as unknown as ConstructorParameters<typeof Match>[0]); const f = newFrame(15), g = newFrame(15), o = newFrame(15); let n = 0, off = 0, stood = 0;
  for (let t = 0; t < 3000; t++) { m.step(); if (m.phase !== 'play' || t % 40) continue; capture(m, f, false); for (let k = 0; k < 9; k++) m.step(); if (m.phase !== 'play') continue; capture(m, g, false); runOn(f, .15, o); for (let i = 0; i < 30 * PN; i += PN) { off += Math.hypot(o.p[i] - g.p[i], o.p[i + 1] - g.p[i + 1]); stood += Math.hypot(f.p[i] - g.p[i], f.p[i + 1] - g.p[i + 1]); n++; } }
  expect(n).toBeGreaterThan(300); expect(off / n).toBeLessThan(stood / n * .35); expect(off / n).toBeLessThan(.12);
});
