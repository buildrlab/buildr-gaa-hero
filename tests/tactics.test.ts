import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import { EVEN, type Plan } from '../src/sim/types';
import { calling, wordOf, cleanPlan, inWords, secondHalf, theirPlan } from '../src/ui/tactics';

/** Plays short matches with this plan for the home side, and measures what the plan is about. */
function watch(code: 'football' | 'hurling', plan: Partial<Plan>) {
  let len = 0, kicks = 0, hand = 0, foot = 0, line = 0, n = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const m = new Match({ code, home: 'galway', away: 'cork', seed, halfSecs: 120, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false, plans: [{ ...EVEN, ...plan }, { ...EVEN }] }); let was: unknown = null, t = 0;
    const h = m.handpass.bind(m), k = m.kickpass.bind(m); m.handpass = (p, q) => { if (p.side === 0) hand++; return h(p, q); }; m.kickpass = (p, ...a) => { if (p.side === 0) foot++; return k(p, ...a); };
    while (m.phase !== 'full' && t++ < 60000) { m.step(); if (m.phase === 'break') m.resume(); const S = m.set; if (S && S !== was && S.type === 'kickout' && S.side === 0 && S.to !== undefined) { was = S; const q = m.pl[S.to]; len += Math.hypot(q.x - S.x, q.z - S.z); kicks++; } if (t % 30 === 0 && m.owner >= 15) { for (let i = 4; i < 15; i++) line += m.pl[i].x * m.dir[0] / 11; n++; } }
  }
  return { length: len / kicks, long: foot / (hand + foot), line: line / n };
}
describe('tactics', () => {
  for (const code of ['football', 'hurling'] as const) {
    it(`${code}: long kick-outs go further than short ones`, () => { expect(watch(code, { kickouts: 1 }).length).toBeGreaterThan(watch(code, { kickouts: -1 }).length + 10); });
    it(`${code}: a direct team plays more long passes than a patient one`, () => { expect(watch(code, { attack: 1 }).long).toBeGreaterThan(watch(code, { attack: -1 }).long + .08); });
    it(`${code}: a pressing team defends further up the field than one sitting back`, () => { expect(watch(code, { defence: 1 }).line).toBeGreaterThan(watch(code, { defence: -1 }).line + 2); });
  }
  it('puts right a broken plan', () => { expect(cleanPlan({ attack: 5, defence: '1', kickouts: -1 })).toEqual({ attack: 0, defence: 0, kickouts: -1 }); expect(cleanPlan(null)).toEqual(EVEN); });
  it('keeps the computer simple on easy, and gives it different plans above that', () => { const seen = new Set<string>(); for (let s = 0; s < 60; s++) { expect(theirPlan(s, 'easy')).toEqual(EVEN); seen.add(JSON.stringify(theirPlan(s, 'hard'))); } expect(seen.size).toBeGreaterThan(10); });
  it('changes its plan at half-time when well behind or well ahead', () => { expect(secondHalf(EVEN, -5, 'hard')).toMatchObject({ attack: 1, defence: 1 }); expect(secondHalf(EVEN, 8, 'hard')).toMatchObject({ attack: -1, defence: -1 }); expect(secondHalf(EVEN, 2, 'hard')).toBe(EVEN); expect(secondHalf(EVEN, -9, 'easy')).toBe(EVEN); });
  it('says a plan in a sentence', () => { expect(inWords('Cork', { attack: 0, defence: 1, kickouts: -1 }, 'hurling')).toBe('Cork are pressing high and going short with puck-outs.'); });
});
describe('a man standing on the ball', () => {
  for (const code of ['football', 'hurling'] as const) for (const level of ['easy', 'hard'] as const) it(`${code}, ${level}: is robbed or fouled before long`, () => {
    const spells: number[] = []; for (let seed = 1; seed <= 5; seed++) { let longest = 0; const m = new Match({ code, home: 'galway', away: 'cork', seed, halfSecs: 90, level, human: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }); let who = -1, n = 0, t = 0; while (m.phase !== 'full' && t++ < 40000) { m.step(); if (m.phase === 'break') m.resume(); if (m.phase === 'play' && m.owner >= 0 && m.owner < 15) { n = who === m.owner ? n + 1 : 0; who = m.owner; longest = Math.max(longest, n / 60); } else who = -1; } spells.push(longest); }
    spells.sort((a, b) => a - b); expect(spells[2]).toBeLessThan(level === 'easy' ? 17 : 11); /* most days */ expect(spells[4]).toBeLessThan(level === 'easy' ? 25 : 16); // his luckiest
  });
});

describe('a word from the sideline', () => {
  const base = { attack: 0, defence: -1, kickouts: 1 } as const;
  it('pushes everybody up or back, leaves the kick-outs alone, and never changes the plan itself', () => {
    expect(calling(base, 1)).toEqual({ attack: 1, defence: 1, kickouts: 1 }); expect(calling(base, -1)).toEqual({ attack: -1, defence: -1, kickouts: 1 });
    const same = calling(base, 0); expect(same).toEqual(base); expect(same).not.toBe(base); expect(base).toEqual({ attack: 0, defence: -1, kickouts: 1 });
  });
  it('knows which word a match was left on', () => { for (const w of [-1, 0, 1] as const) expect(wordOf(base, calling(base, w))).toBe(w); expect(wordOf(base)).toBe(0); });
});
