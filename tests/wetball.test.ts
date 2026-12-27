// Where players think a ball will go is where it goes, on dry grass and on wet. And a spoiled mark in Aussie rules drops near the pack.
import { describe, expect, it } from 'vitest';
import { FOOTBALL, SLIOTAR, newBall, predict, stepBall } from '../src/sim/ball'; import { PITCH } from '../src/sim/pitch'; import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom';
describe('a bouncing ball', () => {
  for (const [name, kind] of [['a football', FOOTBALL], ['a sliotar', SLIOTAR]] as const) for (const wet of [0, 1]) it(`${name} is read right on ${wet ? 'wet' : 'dry'} grass`, () => {
    const b = newBall(), out: { x: number; z: number; t: number; y: number }[] = []; Object.assign(b, { x: 0, y: 1.5, z: 0, vx: 15, vy: 4, vz: 0, rest: false }); predict(b, kind, { x: 0, z: 0 }, wet, out); for (let i = 0; i < 120; i++) stepBall(b, kind, { x: 0, z: 0 }, PITCH, 1 / 60, wet); expect(Math.abs(b.x - out[29].x)).toBeLessThan(.4); });
});
describe('a spoiled mark', () => {
  it('drops near the pack, away from the line', () => {
    enlistAll(); const V: number[] = []; for (let k = 1; k < 4; k++) { const m = startMatch({ code: 'afl', home: 'afl:geelong', away: 'afl:sydney', seed: k, halfSecs: 120, level: 'hard', human: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]); let seen = 0; for (let g = 0; g < 4e4 && m.phase !== 'full'; g++) { m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') m.resume(); for (const e of m.evs) if (e.n > seen) { seen = e.n; if (e.type === 'spoil' && Math.hypot(m.ball.x / m.pitch.hl, m.ball.z / m.pitch.hw) < .5) V.push(Math.hypot(m.ball.vx, m.ball.vz)); } } }
    expect(V.length).toBeGreaterThan(3); expect(Math.max(...V)).toBeLessThan(8); });
});
