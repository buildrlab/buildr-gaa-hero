// A high ball is fought for: with men of both sides underneath it, nobody stands and watches the other man take it.
import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom'; import { ACT } from '../src/sim/types';
describe('a high ball', () => {
  for (const [code, home, away] of [['football', 'kerry', 'mayo'], ['hurling', 'cork', 'limerick']] as const) it(`is contested by both sides in ${code}`, () => {
    enlistAll(); let both = 0, two = 0; for (let k = 1; k < 6; k++) { const m = startMatch({ code, home, away, seed: k, halfSecs: 240, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]); let was = 9, peak = 0;
      for (let i = 0; i < 9e4 && m.phase !== 'full'; i++) { m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') { m.resume(); continue; } const b = m.ball; if (m.owner >= 0) { peak = 0; was = 9; continue; } peak = Math.max(peak, b.y);
        if (m.phase === 'play' && peak > 5 && !m.shot && b.vy < 0 && was > 2.7 && b.y <= 2.7) { const s = [0, 1].map(x => m.pl.filter(p => p.side === x && p.off <= 0 && Math.hypot(p.x - b.x, p.z - b.z) < 2.2)); if (s[0].length && s[1].length) { both++; if (s.every(L => L.some(p => p.act === ACT.jump))) two++; } }
        was = b.y; } }
    expect(both).toBeGreaterThan(20); expect(two / both).toBeGreaterThan(.55); }, 240000);
});
