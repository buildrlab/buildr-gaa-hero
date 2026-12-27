import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { noInput } from '../src/sim/types';

/** A thumb that never moves: every time play passes to another man, the stick is held for the one before him. */
function held(turn: number, seed = 3) {
  const m = startMatch({ code: 'football', home: 'kerry', away: 'mayo', seed, halfSecs: 120, level: 'medium', human: [true, false], simple: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as never);
  const h = m.hs[0], still = noInput(); let runs = 0, longest = 0, off = 0, all = 0, T = 0, way = 0, who = -1;
  for (let n = 0; n < 60000 && m.phase !== 'full'; n++) {
    if (m.phase === 'break') m.resume(); if (h.stale === null || h.active !== who) { T = 0; way = 0; who = h.active; } else if (T++ >= turn) way = 1.2;
    m.step([{ ...noInput(), x: Math.cos(way), z: Math.sin(way) }, still]); if (h.stale === null || m.phase !== 'play') continue; if (T === 0) runs++; longest = Math.max(longest, T + 1);
    const p = m.pl[h.active], t = m.owner >= 0 ? m.pl[m.owner] : m.ball, D = Math.hypot(t.x - p.x, t.z - p.z); if (D > 3 && p.spd > .5) { all++; if ((p.mx * (t.x - p.x) + p.mz * (t.z - p.z)) / D < -.5) off++; }
  }
  return { runs, longest, off: off / all };
}
describe('when play passes to another man', () => {
  it('he does not run off because the stick was held for somebody else', () => { const L = [1, 2, 3, 4, 5, 6].map(k => held(999, k)); for (const r of L) { expect(r.runs).toBeGreaterThan(12); expect(r.longest).toBeLessThanOrEqual(56); } expect(L.reduce((a, r) => a + r.off, 0) / L.length).toBeLessThan(.3); }, 240000);
  it('he obeys as soon as the stick moves', () => { const r = held(18); expect(r.runs).toBeGreaterThan(20); expect(r.longest).toBeLessThanOrEqual(22); });
});
