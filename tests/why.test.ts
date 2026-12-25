// What the calls and the words mean has to agree with the rules the match is played by.
import { describe, expect, it } from 'vitest';
import type { Code } from '../src/data/teams';
import { LAWS } from '../src/sim/laws';
import { scoreline, total, type Score } from '../src/sim/types';
import { why, words } from '../src/ui/why';

const CODES: Code[] = ['football', 'hurling', 'rules', 'afl'];
describe('what the words mean', () => {
  it('adds up the scores it gives as examples', () => {
    for (const [c, s] of [['football', { g: 1, two: 0, p: 9 }], ['rules', { g: 1, two: 0, o: 2, p: 3 }], ['afl', { g: 2, two: 0, p: 5, six: true }]] as [Code, Score][]) { const [w, t] = words(c)[0]; expect(scoreline(s).startsWith(w), c).toBe(true); expect(t, c).toContain(`${total(s)} in all`); }
  });
  it('agrees with the laws', () => { expect(LAWS.rules.handPasses).toBe(6); expect(why('rules', 'foul', 'hands')).toContain('six'); expect(LAWS.rules.sinBin).toBe(true); expect(LAWS.football.behinds).toBe(false); expect(why('football', 'behind')).toBe(''); expect(why('hurling', '45')).toContain('65'); });
  it('is short enough to read in the middle of a match', () => { for (const c of CODES) for (const t of ['45', 'two', 'mark', 'go', 'advance', 'adv', 'advback', 'penalty', 'back', 'behind', 'ballup', 'boundary', 'fifty', 'wide', ...['steps', 'pull', 'push', 'charge', 'three up', 'four back', 'hands', 'short', 'holding', 'high'].map(h => 'foul|' + h), 'card|yellow', 'card|red']) expect(why(c, ...(t.split('|') as [string, string])).length, `${c} ${t}`).toBeLessThan(74); });
});
