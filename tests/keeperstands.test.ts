import { expect, test } from 'vitest'; import { Match } from '../src/sim/match'; import { noInput } from '../src/sim/types';
for (const code of ['football', 'hurling'] as const) test(`${code}: with the play far away the goalkeeper stands and watches it`, () => {
  const T = code === 'hurling' ? ['cork', 'limerick'] : ['kerry', 'mayo'], m = new Match({ code, home: T[0], away: T[1], seed: 4, halfSecs: 420, level: 'medium', human: [false, false], simple: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as any) as any; let ticks = 0, starts = 0, away = 0; const was = [0, 0];
  for (let i = 0; i < 30000 && m.phase !== 'full'; i++) { m.step([noInput(), noInput()]); if (m.phase === 'break') m.resume(); if (m.phase !== 'play') continue;
    for (const s of [0, 1]) { const g = m.pl[s * m.n], b = m.ball, v = Math.hypot(g.vx, g.vz); if (Math.hypot(b.x + m.pitch.hl * m.dir[s], b.z) > 50 && !g.act && m.owner !== g.id) { ticks++; if (v > .5 && was[s] <= .5) starts++; const a = Math.atan2(b.z - g.z, b.x - g.x) - g.face; if (Math.cos(a) < .54) away++; } was[s] = v; } }
  expect(ticks).toBeGreaterThan(9000); expect(starts / (ticks / 3600)).toBeLessThan(25); expect(away / ticks).toBeLessThan(.08);
}, 240000);
