import { expect, it } from 'vitest';
import { noInput, type Input } from '../src/sim/types';
import { Match } from '../src/sim/match';

it('keeps an ordinary penalty between the posts when a key is held all the way over', () => {
  let wide = 0; const N = 60;
  for (let k = 0; k < N; k++) {
    const m = new Match({ code: 'hurling', home: 'cork', away: 'limerick', seed: k + 1, halfSecs: 300, level: 'medium', human: [true, false], simple: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as ConstructorParameters<typeof Match>[0]);
    m.award({ type: 'penalty', side: 0, x: m.dir[0] * (m.pitch.hl - 20), z: 0 } as Parameters<Match['award']>[0]); let from = -1, seen = m.evs.at(-1)?.n ?? 0, res = '';
    for (let n = 0; n < 60 * 20 && !res; n++) { const h = m.hs[0], i: Input = noInput(); if (m.set?.ready) { if (from < 0) from = n; i.z = k % 2 ? 1 : -1; if (n > from + 10) i.shoot = !h.kind || h.charge < h.ideal; } m.step([i, noInput()]); for (const e of m.evs) if (e.n > seen) { seen = e.n; if (from >= 0 && ['goal', 'save', 'point', 'wide', 'post'].includes(e.type)) res ||= e.type; } }
    if (res === 'wide' || res === 'post') wide++;
  }
  expect(wide / N).toBeLessThan(.09); // it used to be about 12%
}, 240000);
