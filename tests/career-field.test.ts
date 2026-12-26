import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import { levelSkill, matesSkill, noInput, type Level, type MatchOpts } from '../src/sim/types';

const start = (code: 'football' | 'hurling', slot = 14) => {
  const o = { code, home: 'kerry', away: 'cork', seed: 4, halfSecs: 240, level: 'medium', human: [true, false], simple: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as MatchOpts, name = new Match({ ...o }).pl[slot].who.name, m = new Match({ ...o, hero: { side: 0, name, slot } });
  while (m.phase !== 'play') m.step([noInput(), noInput()]); return m;
};
/** Holds the ball with a midfielder while the career man stands `out` metres from their goal line. */
const wait = (m: Match, out: number, secs: number, slot = 14) => { const p = m.pl[slot], c = m.pl[8]; for (let i = 0; i < secs * 60; i++) { p.x = (m.pitch.hl - out) * m.dir[0]; p.z = 0; c.x = c.z = 0; m.owner = c.id; m.phase = 'play'; c.hold = 0; m.step([noInput(), noInput()]); } m.phase = 'play'; return p; };

describe('a career man near their goal', () => {
  for (const code of ['football', 'hurling'] as const) {
    it(`${code}: waiting in the small rectangle for the ball is a free out`, () => {
      const m = start(code), p = wait(m, 3, 1), n = m.evN; m.give(p); expect(m.evs.some(e => e.n > n && e.type === 'foul' && e.s === 'square' && e.p === p.id)).toBe(true); expect(m.phase).not.toBe('play');
    });
    it(`${code}: outside it he may take the ball`, () => { const m = start(code), p = wait(m, 7, 1), n = m.evN; m.give(p); expect(m.evs.some(e => e.n > n && e.type === 'foul' && e.s === 'square')).toBe(false); expect(m.owner).toBe(p.id); });
  }
  it('a back who goes and stands there is picked up by a defender', () => { const m = start('football', 3), p = wait(m, 9, 8, 3); expect(Math.min(...m.pl.filter(q => q.side === 1 && q.slot > 0 && q.off <= 0).map(q => m.dist(q, p)))).toBeLessThan(4); });
});
describe('the men around him', () => {
  it('are a little better on easy and medium, and exactly level on hard and advanced', () => {
    for (const code of ['football', 'hurling'] as const) { for (const l of ['easy', 'medium'] as Level[]) for (const slot of [3, 8, 13]) expect(matesSkill(l, code, 240, slot).err).toBeLessThan(levelSkill(l, code, 240).err); for (const l of ['hard', 'advanced'] as Level[]) expect(matesSkill(l, code, 240, 3)).toEqual(levelSkill(l, code, 240)); }
    expect(matesSkill('easy', 'afl', 240, 3).err).toBeLessThan(levelSkill('easy', 'afl', 240).err); expect(matesSkill('medium', 'afl', 240, 3)).toEqual(levelSkill('medium', 'afl', 240));
  });
});
