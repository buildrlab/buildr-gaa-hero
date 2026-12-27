import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { enlistAll } from '../src/game/custom';
import { Bot } from '../src/sim/bots';
import { total } from '../src/sim/types';
import type { Code } from '../src/data/teams';

enlistAll();
const play = (code: Code, hand?: 0 | 1, seed = 1, secs = 100) => { const m = startMatch({ code, home: 'kerry', away: 'cork', seed, halfSecs: secs, level: 'easy', human: [true, true], simple: [true, true], hand, wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as never); return m; };
describe('a helping hand between friends', () => {
  it('sharpens one side and slows the other', () => {
    const a = play('football'), b = play('football', 1); expect(a.skill[0]).toEqual(a.skill[1]);
    expect(b.skill[1].speed).toBeGreaterThan(b.skill[0].speed); expect(b.skill[1].err).toBeLessThan(b.skill[0].err); expect(b.skill[1].tackle).toBeGreaterThan(b.skill[0].tackle);
  });
  it('ends when a friend leaves and the computer takes over', () => { const m = play('football', 1); m.takeOver(1); const n = play('football'); n.takeOver(1); expect(m.skill).toEqual(n.skill); });
  it('swings a match between two of the same standard', () => {
    let d = 0; for (let k = 0; k < 20; k++) for (const h of [0, 1] as const) { const m = play('hurling', h, k + 1), B = [new Bot('newcomer', 0, k + 3), new Bot('newcomer', 1, k + 4)]; for (let t = 0; t < 90000 && m.phase !== 'full'; t++) { m.step([B[0].read(m), B[1].read(m)]); if (m.phase === 'break') m.resume(); } d += (total(m.score[h]) - total(m.score[1 - h])); }
    expect(d / 40).toBeGreaterThan(.5); // about two points, and one match swings by five either way
  }, 120000);
});
