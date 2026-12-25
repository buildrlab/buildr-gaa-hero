import { expect, test } from 'vitest';
import { startMatch } from '../src/afl/match';
import { ACT, noInput } from '../src/sim/types';

test('with the simple controls, pressing Tackle again and again beside a man makes a tackle at once', () => {
  let tried = 0, made = 0;
  for (let seed = 1; seed < 6; seed++) {
    const m = startMatch({ code: 'football', home: 'cavan', away: 'sligo', seed, halfSecs: 120, level: 'medium', human: [true, false], simple: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false });
    let left = 0, was = false;
    for (let n = 0; n < 40000 && m.phase !== 'full'; n++) {
      if (m.phase === 'break') m.resume(); const i = noInput(), o = m.owner, foe = m.phase === 'play' && o >= m.n, c = foe ? m.pl[o] : null, p = m.pl[m.hs[0].active], D = c ? m.dist(p, c) : 99;
      if (c && D > .3) { i.x = (c.x - p.x) / D; i.z = (c.z - p.z) / D; }
      if (!left && c && !was && D < 1.3 && !m.busy(p) && !m.busy(c) && p.cool <= 0 && p.stun <= 0 && m.immune !== o) { left = 48; tried++; was = true; } if (!c || D > 4) was = false;
      if (left) { left--; i.shoot = n % 12 < 5; } m.step([i, noInput()]);
      if (left && m.pl.some(q => q.side === 0 && (q.act === ACT.tackle || q.act === ACT.block) && q.t < .1)) { made++; left = 0; }
    }
  }
  expect(tried).toBeGreaterThan(20); expect(made / tried).toBeGreaterThan(.8);
});
