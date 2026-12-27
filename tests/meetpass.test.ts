// A hand pass to a man on his own, on the run, is met: he does not slow down short of it and let it go past him.
import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match'; import { noInput } from '../src/sim/types';
const NEED = { football: .96, hurling: .85 };
describe('a hand pass to a free man', () => {
  for (const code of ['football', 'hurling'] as const) it(`reaches him in ${code}`, () => {
    let n = 0, ok = 0; for (let k = 0; k < 40; k++) { const T = code === 'football' ? ['kerry', 'dublin'] : ['cork', 'limerick'], m = new Match({ code, home: T[0], away: T[1], seed: k + 1, halfSecs: 9999, level: 'medium', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as any) as any; for (let i = 0; i < 260; i++) m.step([noInput(), noInput()]);
      const p = m.pl[8], q = m.pl[11], a = Math.PI + (k % 9 - 4) * .22 /* running in to meet it */; for (const o of m.pl) if (o !== p && o !== q) { o.x = o.x > 0 ? 60 : -60; o.z = 35 * (o.id % 2 ? 1 : -1); o.vx = o.vz = 0; } m.phase = 'play'; m.set = m.shot = m.adv = null; for (const o of [p, q]) o.act = o.stun = o.noTouch = 0; p.x = p.z = 0; q.x = 12 + k % 6; q.z = 0; q.vx = Math.cos(a) * 8.2; q.vz = Math.sin(a) * 8.2; p.face = 0; m.give(p); m.handpass(p, q); let i = 0; while (m.owner !== q.id && i++ < 200) { m.step([noInput(), noInput()]); if (m.owner < 0 && m.ball.y < .2) break; } n++; if (m.owner === q.id) ok++; }
    expect(ok / n).toBeGreaterThan(NEED[code]); });
});
