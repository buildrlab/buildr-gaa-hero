import { expect, it } from 'vitest';
import { noInput } from '../src/sim/types';
import { Match } from '../src/sim/match';

it('keeps the ring on one man at a kick-out, so that you can aim at him before you press', () => {
  let hops = 0, looks = 0;
  for (const seed of [1, 2, 3, 4]) {
    const m = new Match({ code: 'football', home: 'cork', away: 'galway', seed, halfSecs: 300, level: 'easy', human: [true, false], simple: [true, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as ConstructorParameters<typeof Match>[0]);
    m.award({ type: 'kickout', side: 0, x: -m.dir[0] * (m.pitch.hl - 13), z: 0 } as Parameters<Match['award']>[0]);
    let last = -1;
    for (let n = 0; n < 60 * 14; n++) { m.step([noInput(), noInput()]); const S = m.set; if (!S || S.type !== 'kickout' || !S.ready || S.to !== undefined) continue; const T = m.hs[0].target; if (T < 0) continue; looks++; if (last >= 0 && T !== last) hops++; last = T; }
  }
  expect(looks).toBeGreaterThan(400);
  expect(hops).toBeLessThanOrEqual(4); // it used to be about fifty
}, 30000);
