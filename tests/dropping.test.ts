import { expect, it } from 'vitest';
import { Match } from '../src/sim/match'; import { noInput } from '../src/sim/types';

/** Forty shots at the posts that drop short, with nobody near the goalkeeper: how many end in his hands, and how many in his net? */
function dropped(code: 'football' | 'hurling', from: number) {
  let held = 0, goals = 0;
  for (let k = 0; k < 40; k++) {
    const m = new Match({ seed: k * 7 + 3, code, home: 'kerry', away: 'cork', halfSecs: 600, level: 'medium', human: [false, false], simple: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as any) as any; const step = () => m.step([noInput(), noInput()]);
    for (let i = 0; i < 20; i++) step(); const dir = m.dir[0], gx = m.pitch.hl * dir, g = m.pl[m.n], p = m.pl[13]; m.set = null; m.phase = 'play'; m.owner = -1; m.shot = null; m.adv = null; m.clock = 30;
    for (const q of m.pl) if (q !== g && q !== p) { q.x = m.dir[q.side] * (q.slot < 8 ? -8 : 8); q.z = (q.slot - 7) * 5; q.act = 0; q.noTouch = 9; }
    g.act = g.noTouch = g.z = g.vx = g.vz = 0; g.x = gx - dir * 1.5; m.give(p); const sz = (k % 5 - 2) * 2;
    for (let i = 0; i < 40; i++) { m.phase = 'play'; m.set = null; if (m.owner !== p.id) { m.owner = -1; m.give(p); } p.x = gx - dir * from; p.z = sz; p.vx = p.vz = p.act = 0; p.think = 9; p.run = null; p.face = Math.atan2(-sz, dir * from); step(); }
    p.act = 0; m.shoot(p, { pow: .7 + k % 4 * .06, mis: 0 }); for (let i = 0; i < 90 && !m.shot; i++) step();
    for (let i = 0; i < 260; i++) { for (const q of m.pl) if (q !== g) q.noTouch = 9; step(); if (m.score[0].g) { goals++; break; } if (m.owner === g.id) { held++; break; } }
  }
  return { held, goals };
}

it('a goalkeeper on his own gathers a ball that drops short', () => {
  for (const [code, from] of [['football', 28], ['football', 38], ['hurling', 45], ['hurling', 60]] as const) { const r = dropped(code, from); expect(r.held, `${code} from ${from} m`).toBeGreaterThanOrEqual(36); expect(r.goals, `${code} from ${from} m`).toBeLessThanOrEqual(1); }
});
