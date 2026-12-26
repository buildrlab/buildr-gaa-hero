import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { ACT } from '../src/sim/types';

const o = { home: 'kerry', away: 'cork', halfSecs: 300, level: 'medium', human: [true, false], simple: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false };
/** One of ours shoots from a place, wildly, until one goes wide: the reason the game gives. */
function reason(code: 'football' | 'hurling', x: number, z: number, marked: boolean) {
  for (let seed = 1; seed < 40; seed++) {
    const m = startMatch({ ...o, code, seed } as never), p = m.pl[12], s = m.dir[0]; m.phase = 'play'; m.live = true;
    for (const q of m.pl) if (q !== p) { q.x = -s * (20 + q.slot); q.z = q.side * 20 - 10 + q.slot % 5; } Object.assign(p, { x: s * (m.pitch.hl - x), z, vx: 0, vz: 0, face: s > 0 ? 0 : Math.PI }); if (marked) Object.assign(m.pl[m.n + 3], { x: p.x + s * .9, z: p.z + .5 }); m.give(p); m.shoot(p, { mis: 4, pow: 1, aim: 0 }); expect([ACT.shoot, ACT.strike]).toContain(p.act);
    for (let n = 0; n < 400; n++) { const at = m.evN; m.step(); const e = m.evs.find(q => q.n > at && q.type === 'wide' && q.side === 0); if (e) return e.q; if (m.evs.some(q => q.n > at && ['point', 'goal', 'save', 'two'].includes(q.type))) break; }
  }
  return -1;
}
describe('why a shot missed', () => {
  it('a man on him comes first', () => { expect(reason('football', 25, 0, true)).toBe(1); });
  it('then a long way out', () => { expect(reason('hurling', 55, 0, false)).toBe(2); });
  it('then a tight angle', () => { expect(reason('football', 12, 24, false)).toBe(3); });
  it('and otherwise he was only unlucky', () => { expect(reason('football', 24, 0, false)).toBe(4); });
});
