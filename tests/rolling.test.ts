// A ball rolling away is run onto and picked up, not followed just out of reach; and nobody bends for one that is flying past him.
import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match'; import { ACT, noInput } from '../src/sim/types';
const LIMIT = { football: 1.1, hurling: .95 };
const make = (code: 'football' | 'hurling', seed: number) => { const T = code === 'football' ? ['kerry', 'dublin'] : ['cork', 'limerick'], m = new Match({ code, home: T[0], away: T[1], seed, halfSecs: 9999, level: 'medium', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as any) as any; for (let i = 0; i < 260; i++) m.step([noInput(), noInput()]); return m; };
// everyone is far away but one man, 2.5 m behind a ball that is rolling away from him
const set = (code: 'football' | 'hurling', seed: number, v: number, behind = 2.5) => { const m = make(code, seed), p = m.pl[9]; for (const q of m.pl) if (q !== p) { q.x = q.x > 0 ? 60 : -60; q.z = 35 * (q.id % 2 ? 1 : -1); q.vx = q.vz = 0; } m.phase = 'play'; m.set = m.shot = m.adv = null; m.owner = m.intended = -1; p.x = 0; p.z = 0; p.vx = 5; p.vz = 0; p.act = p.stun = p.noTouch = 0; p.face = 0; Object.assign(m.ball, { x: behind, y: .11, z: 0, vx: v, vy: 0, vz: 0 }); m.lastKick = -1; m.flight = 1; m.predict?.(); return [m, p]; };
describe('a rolling ball', () => {
  for (const code of ['football', 'hurling'] as const) {
    it(`is run onto in ${code}`, () => { const T: number[] = []; for (let k = 1; k < 9; k++) { const [m, p] = set(code, k, 6); let i = 0; while (m.owner !== p.id && i++ < 300) m.step([noInput(), noInput()]); T.push(i / 60); } T.sort((a, b) => a - b); expect(T[4]).toBeLessThan(LIMIT[code]); });
    it(`is not bent for when it flies past in ${code}`, () => { const [m, p] = set(code, 1, 17, -.9); p.vx = 0; let bent = false; for (let i = 0; i < 8; i++) { m.step([noInput(), noInput()]); bent ||= p.act === ACT.pickup; } expect(bent).toBe(false); });
  }
});
