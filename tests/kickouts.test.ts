import { expect, it } from 'vitest';
import { Match } from '../src/sim/match';

it('lets football kick-outs break loose about as often as real ones, with some frees for a push', () => {
  let all = 0, clean = 0, pushed = 0; const C = ['cork', 'galway', 'dublin', 'clare', 'tipperary', 'kerry', 'mayo', 'donegal'];
  for (let g = 0; g < 32; g++) {
    const m = new Match({ code: 'football', home: C[g % 8], away: C[(g + 1 + (g >> 3) * 2) % 8], seed: g + 1, halfSecs: 300, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0 } as ConstructorParameters<typeof Match>[0]); let t = 0, live = false;
    while (m.phase !== 'full' && t++ < 60000) {
      const was = m.evN; m.step(); if (m.phase === 'break') m.resume();
      for (const e of m.evs) if (e.n > was) { if (e.type === 'kick' && e.s === 'kickout') { live = true; all++; } else if (live && ['catch', 'bounce', 'pickup', 'foul', 'whistle', 'sideline'].includes(e.type)) { if (e.type === 'catch') clean++; if (e.type === 'foul' && e.s === 'push') pushed++; live = false; } }
    }
  }
  expect(all).toBeGreaterThan(80); expect(clean / all).toBeGreaterThan(.33); expect(clean / all).toBeLessThan(.57); expect(pushed).toBeGreaterThan(0);
}, 150000);
