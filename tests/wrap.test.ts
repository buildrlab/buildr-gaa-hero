// Two men locked in a tackle struggle where they are: they do not skate along the grass, and neither is ever moved in a jump.
import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom';
describe('a man wrapped up in a tackle', () => {
  for (const [code, home, away] of [['rules', 'ireland', 'australia'], ['afl', 'afl:geelong', 'afl:sydney']] as const) it(`stays about where he was caught in ${code}`, () => {
    enlistAll(); let holds = 0; for (let k = 1; k < 5; k++) { const m = startMatch({ code, home, away, seed: k, halfSecs: 120, level: 'hard', human: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]); let at: { c: number; d: number; x: number; z: number } | null = null;
      for (let g = 0; g < 6e4 && m.phase !== 'full'; g++) { const old = m.pl.map(p => [p.x, p.z]); m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') m.resume(); const H = m.held; if (!H) { at = null; continue; } const c = m.pl[H.c]; if (!at || at.c !== H.c || at.d !== H.d) { at = { c: H.c, d: H.d, x: c.x, z: c.z }; holds++; }
        for (const j of [H.c, H.d]) expect(Math.hypot(m.pl[j].x - old[j][0], m.pl[j].z - old[j][1])).toBeLessThan(.15); expect(Math.hypot(c.x - at.x, c.z - at.z)).toBeLessThan(3.5); } }
    expect(holds).toBeGreaterThan(5); }, 240000);
});
