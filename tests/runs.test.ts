// Two buttons and nothing else: the man runs by himself when he is asked to, and stops asking for a thumb on the stick.
import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { enlistAll } from '../src/game/custom';
import { noInput } from '../src/sim/types';
import { moves } from '../src/ui/howto';
import type { Code } from '../src/data/teams';
enlistAll();
const PAIR: Record<Code, [string, string]> = { football: ['kerry', 'mayo'], hurling: ['cork', 'clare'], rules: ['ireland', 'australia'], afl: ['afl:geelong', 'afl:sydney'] };
/** How far he gets with the ball in the first second and a half, and in the one after it, with nobody touching anything. */
function carry(code: Code, level: 'easy' | 'medium', runs: boolean, stick = 0, slot = 11) {
  const m = startMatch({ code, home: PAIR[code][0], away: PAIR[code][1], seed: 4, halfSecs: 300, level, human: [true, false], simple: [true, false], runs: runs ? [true, false] : undefined, wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }); while (m.phase !== 'play') m.step([noInput(), noInput()]);
  const d = m.dir[0], p = m.pl[slot]; p.x = slot ? 0 : -d * (m.pitch.hl - 4); p.z = 0; p.vx = p.vz = 0; for (const q of m.pl) { q.act = 0; if (q !== p) { q.x = (q.id % 2 ? d : -d) * 45; q.z = q.slot * 3 - 22; } } m.give(p); m.hs[0].active = p.id; m.set = null; const at = [p.x]; for (let i = 0; i < 180; i++) { if (i === 80) at.push(p.x); m.step([{ ...noInput(), x: -d * stick }, noInput()]); if (m.owner !== p.id) break; } at.push(p.x); return [(at[1] - at[0]) * d, (at[2] - at[1]) * d];
}
describe('playing with two buttons', () => {
  for (const code of ['football', 'hurling', 'rules', 'afl'] as Code[]) it(`${code}: he carries the ball forward by himself`, () => { expect(carry(code, 'medium', true)[0]).toBeGreaterThan(2); });
  it('stands still on medium unless he is asked to run', () => { const [a, b] = carry('football', 'medium', false); expect(Math.abs(a) + Math.abs(b)).toBeLessThan(1); });
  it('sets off after a moment on easy, because nobody gains by standing there', () => { const [a, b] = carry('football', 'easy', false); expect(Math.abs(a)).toBeLessThan(1); expect(b).toBeGreaterThan(1); });
  it('goes the way he is steered', () => { expect(carry('football', 'medium', true, 1)[0]).toBeLessThan(-1); });
  it('says so on the How to play page', () => { expect(moves('touch', true, 'football', false, '', true)[0][1]).toMatch(/by himself.*thumb/); expect(moves('keys', true, 'football')[0][1]).not.toMatch(/runs by himself/); });
});
