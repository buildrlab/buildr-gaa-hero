import { expect, it } from 'vitest';
import { noInput } from '../src/sim/types';
import { Match } from '../src/sim/match';

for (const simple of [true, false]) it(`changes to the next nearest man while the other team has the ball, ${simple ? 'simple' : 'full'} controls`, () => {
  let tries = 0, done = 0; for (const seed of [1, 3, 4, 5, 6]) {
  const m = new Match({ code: 'football', home: 'cork', away: 'galway', seed, halfSecs: 300, level: 'easy', human: [true, false], simple: [simple, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as ConstructorParameters<typeof Match>[0]);
  let wait = 0; const stop = tries + 15, near = (skip = -1) => m.pl.slice(1, m.n).filter(q => q.id !== skip && q.off <= 0).sort((a, b) => m.dist(a, m.pl[m.owner]) - m.dist(b, m.pl[m.owner])).slice(0, 3).map(q => q.id);
  for (let n = 0; n < 60 * 240 && tries < stop; n++) {
    const press = m.phase === 'play' && m.owner >= m.n && wait-- < 0 && m.pl[m.hs[0].active].off <= 0, was = m.hs[0].active; m.step([{ ...noInput(), hand: press }, noInput()]);
    if (press && m.phase === 'play' && m.owner >= m.n) { wait = 90; tries++; const now = m.hs[0].active; if (now !== was && near(was).includes(now)) done++; for (let k = 0; k < 30 && m.phase === 'play' && m.owner >= m.n; k++) m.step([noInput(), noInput()]); }
  }
  }
  expect(tries).toBeGreaterThan(20); expect(done / tries).toBeGreaterThan(.8); // it used to do nothing at all
}, 240000);
