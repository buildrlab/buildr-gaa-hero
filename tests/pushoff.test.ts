// Nobody changes direction in no time at all: a sidestep and a goalkeeper's dive are pushed off the ground.
import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom'; import { ACT } from '../src/sim/types';
describe('pushing off', () => {
  for (const [code, home, away] of [['football', 'kerry', 'mayo'], ['hurling', 'cork', 'limerick']] as const) it(`takes a moment in ${code}`, () => {
    enlistAll(); let steps = 0, dives = 0; for (let k = 1; k < 4; k++) { const m = startMatch({ code, home, away, seed: k, halfSecs: 240, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]);
      for (let g = 0; g < 6e4 && m.phase !== 'full'; g++) { const old = m.pl.map(p => [p.vx, p.vz, p.step]), ph = m.phase; m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') { m.resume(); continue; } if (m.phase !== 'play' || ph !== 'play') continue;
        for (const p of m.pl) { const o = old[p.id], jolt = Math.hypot(p.vx - o[0], p.vz - o[1]), alone = m.pl.every(q => q === p || Math.hypot(q.x - p.x, q.z - p.z) > 1.5); if (p.step > 0 && o[2] <= 0) steps++; if (p.act === ACT.dive && p.t > 0 && p.t < .02) dives++; if (alone && p.stun <= 0 && (p.step > 0 || p.act === ACT.dive)) expect(jolt).toBeLessThan(1.3); } } }
    expect(steps).toBeGreaterThan(5); expect(dives).toBeGreaterThan(0); }, 240000);
});
