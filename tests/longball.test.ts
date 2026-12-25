import { expect, test } from 'vitest';
import { startMatch } from '../src/afl/match';
import { canShoot } from '../src/sim/human';
import { noInput } from '../src/sim/types';

test('somebody who only ever presses Shoot keeps about half of his long balls in football', () => {
  let all = 0, kept = 0;
  for (let seed = 1; seed < 7; seed++) {
    const m = startMatch({ code: 'football', home: seed % 2 ? 'kerry' : 'cavan', away: seed % 2 ? 'mayo' : 'sligo', seed, halfSecs: 120, level: 'easy', human: [true, false], simple: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false });
    let by = -1;
    for (let n = 0; n < 60000 && m.phase !== 'full'; n++) {
      if (m.phase === 'break') m.resume(); const i = noInput(), o = m.owner, far = o >= 0 && o < m.n && m.phase === 'play' && !canShoot(m, m.pl[o]); i.x = m.dir[0] * .8; i.shoot = n % 30 < 6; m.step([i, noInput()]);
      if (by < 0) { if (far && m.owner < 0 && !m.shot && m.phase === 'play') by = o; } else if (m.owner === by) by = -1; else if (m.owner >= 0 || m.phase !== 'play') { all++; if (m.owner >= 0 && m.owner < m.n) kept++; by = -1; }
    }
  }
  expect(all).toBeGreaterThan(30); expect(kept / all).toBeGreaterThan(.46);
});
