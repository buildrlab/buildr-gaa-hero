// The body stays with a hand pass until the arm has come through, and nobody hits a man who is still in the air with the ball.
import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom'; import { ACT, TIMING } from '../src/sim/types';
describe('following through', () => {
  for (const [code, home, away] of [['football', 'kerry', 'mayo'], ['hurling', 'cork', 'limerick']] as const) it(`looks right in ${code}`, () => {
    enlistAll(); const off: number[] = []; let air = 0, hits = 0; for (let k = 1; k < 4; k++) { const m = startMatch({ code, home, away, seed: k, halfSecs: 240, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]); const way = new Map<number, number>();
      for (let g = 0; g < 6e4 && m.phase !== 'full'; g++) { const own = m.owner, acts = m.pl.map(p => p.act); m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') { m.resume(); continue; }
        if (own >= 0 && m.owner < 0 && m.pl[own].act === ACT.hand && m.pl[own].hit) way.set(own, Math.atan2(m.ball.vz, m.ball.vx));
        for (const [id, w] of way) { const p = m.pl[id]; if (p.act !== ACT.hand) { way.delete(id); continue; } if (p.t > TIMING[ACT.hand].m + .1) { const d = p.face - w; off.push(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 57.3); way.delete(id); } }
        for (const p of m.pl) if (p.act !== acts[p.id] && (p.act === ACT.shoulder || p.act === ACT.tackle)) { hits++; if (m.owner >= 0 && m.pl[m.owner].side !== p.side && m.pl[m.owner].y > .3) air++; } } }
    off.sort((a, b) => a - b); expect(off.length).toBeGreaterThan(30); expect(off[Math.floor(off.length * .9)]).toBeLessThan(25); expect(hits).toBeGreaterThan(20); expect(air).toBe(0); }, 240000);
});
