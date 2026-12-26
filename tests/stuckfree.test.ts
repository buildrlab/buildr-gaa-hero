import { expect, it } from 'vitest';
import { ACT, noInput } from '../src/sim/types';
import { Match } from '../src/sim/match';

it('gets a free away for somebody who chooses to pass it and keeps on pressing', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const m = new Match({ code: 'football', home: 'cork', away: 'galway', seed, halfSecs: 300, level: 'easy', human: [true, false], simple: [true, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as ConstructorParameters<typeof Match>[0]);
    m.award({ type: 'free', side: 0, x: m.dir[0] * (m.pitch.hl - 14), z: -16 } as Parameters<Match['award']>[0]);
    const step = (hand = false) => m.step([{ ...noInput(), hand }, noInput()]); while (m.phase !== 'set') step();
    const S = m.set!; S.shot = true; S.hands = false; m.owner = -1; while (!S.ready) step(); expect(m.dist(m.pl[S.taker], S as unknown as typeof m.pl[0])).toBeGreaterThan(2.5); // standing back for his run-up
let air = 0; const t = m.pl[S.taker];
    for (let k = 0; k < 60 * 20 && m.phase === 'set'; k++) { step(k % 25 === 0); if (m.phase === 'set' && t.act === ACT.hand && m.owner !== t.id) air++; }
    expect(m.phase, `seed ${seed}`).not.toBe('set'); expect(air, `seed ${seed}`).toBe(0); // from 3 metres back he used to hand-pass a ball he did not have, and in some spots he did that for ever
  }
});
