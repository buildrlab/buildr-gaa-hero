import { expect, describe, it } from 'vitest';
import { Match } from '../src/sim/match'; import { Bot } from '../src/sim/bots'; import { ACT, noInput } from '../src/sim/types';

describe('a missed tackle', () => {
  for (const code of ['football', 'hurling'] as const) it(`leaves your man near enough to go again: ${code}`, () => {
    let far = 0, n = 0;
    for (let k = 0; k < 60 && n < (code === 'hurling' ? 150 : 60) /* fewer tell nothing: one miss leaves him a yard away, the next ten */; k++) {
      const m = new Match({ code, home: k % 2 ? 'cork' : 'galway', away: k % 2 ? 'galway' : 'cork', seed: k + 1, halfSecs: 180, level: 'medium', human: [true, false], simple: [true, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false }), b = new Bot('newcomer', 0, k + 3);
      let T: { me: number; him: number; t: number } | null = null, was = 0;
      for (let t = 0; t < 60000 && m.phase !== 'full'; t++) {
        if (m.phase === 'break') { m.resume(); continue; } m.step([b.read(m), noInput()]); const A = m.pl[m.hs[0].active], o = m.owner >= 0 ? m.pl[m.owner] : null;
        if (A.act === ACT.tackle && was !== ACT.tackle && o?.side === 1) T = { me: A.id, him: o.id, t: 0 };
        was = A.act; if (T && (m.phase !== 'play' || m.owner !== T.him)) T = null; if (T && ++T.t === 60) { far += m.dist(m.pl[T.me], m.pl[T.him]); n++; T = null; }
      }
    }
    expect(n).toBeGreaterThan(40); expect(far / n).toBeLessThan(2.5); // it was 2.9 m, and he never got back
  }, 240000);
});
