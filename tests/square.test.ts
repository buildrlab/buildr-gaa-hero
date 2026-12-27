import { expect, it } from 'vitest';
import { Match } from '../src/sim/match'; import { noInput } from '../src/sim/types';

/** Of forty low shots from 14 m that go `across` metres to the goalkeeper's side, how many go in? */
function scored(code: 'football' | 'hurling', across: number) {
  let goals = 0;
  for (let k = 0; k < 40; k++) {
    const m = new Match({ seed: k * 7 + 3, code, home: 'kerry', away: 'cork', halfSecs: 600, level: 'medium', human: [false, false], simple: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as any) as any; const step = () => m.step([noInput(), noInput()]);
    for (let i = 0; i < 20; i++) step(); const dir = m.dir[0], gx = m.pitch.hl * dir, g = m.pl[m.n], p = m.pl[13]; m.set = null; m.phase = 'play'; m.owner = -1; m.shot = null; m.adv = null; m.clock = 30;
    for (const q of m.pl) if (q !== g && q !== p) { q.x = m.dir[q.side] * (q.slot < 8 ? -8 : 8); q.z = (q.slot - 7) * 5; q.act = 0; q.noTouch = 9; }
    g.act = g.noTouch = g.z = g.vx = g.vz = 0; g.x = gx - dir * 1.5; m.give(p);
    for (let i = 0; i < 40; i++) { m.phase = 'play'; m.set = null; if (m.owner !== p.id) { m.owner = -1; m.give(p); } p.x = gx - dir * 14; p.z = p.vx = p.vz = p.act = 0; p.think = 9; p.run = null; p.face = dir > 0 ? 0 : Math.PI; step(); }
    p.act = 0; m.shootLow(p, 0, .8, 0); p.arg.z = g.z + across * (k % 2 ? 1 : -1); p.arg.y = 1.1; for (let i = 0; i < 150 && !m.score[0].g; i++) step(); goals += m.score[0].g;
  }
  return goals;
}

for (const code of ['football', 'hurling'] as const) it(`${code}: a shot straight at the goalkeeper is nearly always stopped, and one to his side often isn't`, () => {
  expect(scored(code, 0)).toBeLessThanOrEqual(8); expect(scored(code, 1.9)).toBeGreaterThanOrEqual(12);
});
