import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { ground } from '../src/data/grounds';
import { team } from '../src/data/teams';
import { CHALLENGES, minsLeft, startLead, takeOver, wonIt } from '../src/game/challenges';
import { enlistAll } from '../src/game/custom';
import type { Setup } from '../src/game/session';
import { leadOf, newStats, type Stats } from '../src/sim/types';
import { nextGo } from '../src/ui/advice';

enlistAll();
describe('challenges', () => {
  it('have their own names, real teams and grounds, and a score that fits what they say', () => {
    expect(new Set(CHALLENGES.map(c => c.id)).size).toBe(CHALLENGES.length);
    for (const c of CHALLENGES) { expect(team(c.us).id).toBe(c.us); expect(team(c.them).id).toBe(c.them); expect(ground(c.ground).id).toBe(c.ground); }
    const lead = (id: string) => leadOf(startMatch({ ...takeOver(CHALLENGES.find(c => c.id === id)!, {} as Setup, 'easy', 1), human: [true, false] }));
    expect(['football-point', 'football-hold', 'football-arc', 'football-goal', 'football-men', 'football-climb'].map(lead)).toEqual([-1, 2, -3, -3, 0, -6]); expect(['hurling-point', 'hurling-hold', 'hurling-rain', 'hurling-goal', 'hurling-men', 'hurling-climb'].map(lead)).toEqual([-1, 2, 0, -3, 0, -6]);
    expect(['rules-over', 'rules-hold', 'rules-climb', 'afl-goal', 'afl-hold', 'afl-level', 'afl-climb'].map(lead)).toEqual([-2, 1, -10, -5, 4, 0, -12]);
  });
  it('start in the last part with the time that is left, and end', () => {
    for (const c of CHALLENGES) { const m = startMatch({ ...takeOver(c, {} as Setup, 'medium', 5), human: [false, false] }); expect(m.last).toBe(true); expect(m.mins - m.min).toBeCloseTo(c.left, 5); expect(m.pl.filter(p => p.off === Infinity).length).toBe(c.off?.length ?? 0); let n = 0; while (m.phase !== 'full' && n++ < 40000) m.step(); expect(m.phase).toBe('full'); expect(typeof wonIt(m)).toBe('boolean'); }
  }, 240000);
  it('puts the wind at our backs when it says so', () => { const c = CHALLENGES.find(x => x.id === 'football-arc')!, o = takeOver(c, {} as Setup, 'easy', 2), m = startMatch({ ...o, human: [true, false] }); expect(o.wind.x * m.dir[0]).toBeGreaterThan(3); });
  it('give more time on easy where a goal or a comeback is asked for, and know the score at the start', () => {
    const g = CHALLENGES.find(c => c.id === 'hurling-goal')!; expect(minsLeft(g, 'easy')).toBeGreaterThan(minsLeft(g, 'medium')); expect(minsLeft(g, 'hard')).toBe(g.left);
    for (const c of CHALLENGES) expect(startLead(c)).toBe(leadOf(startMatch({ ...takeOver(c, {} as Setup, 'easy', 1), human: [true, false] })));
  });
  it('end with a tip that fits what was asked', () => {
    const st = (o: Partial<Stats>) => ({ ...newStats(), ...o }) as Stats, B = { pass: '<kbd>Space</kbd>', shoot: '<kbd>L</kbd>' };
    expect(nextGo(st({ shots: 2 }), 2, 'football', B)).toMatch(/in front/); expect(nextGo(st({ shots: 0 }), -3, 'hurling', B)).toMatch(/no shots/); expect(nextGo(st({ shots: 3, scores: 3 }), -6, 'rules', B)).toMatch(/worth 6/);
    expect(nextGo(st({ shots: 3, scores: 1 }), -1, 'football', B)).toMatch(/1 of your 3/); expect(nextGo(st({ shots: 1, scores: 1 }), 0, 'afl', { pass: 'Pass', shoot: 'Shoot' })).toMatch(/press Tackle\./);
  });
});
