import { expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { leadOf, noInput, penGoals } from '../src/sim/types';

it('plays a shoot-out with no match before it, to a winner, in both codes', () => {
  for (const code of ['football', 'hurling'] as const) for (let seed = 1; seed < 7; seed++) {
    const M = startMatch({ code, home: 'cork', away: 'galway', seed, halfSecs: 240, level: 'medium', wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false, human: [false, false], shootout: true }); let n = 0; for (; n < 60 * 240 && M.phase !== 'full'; n++) M.step();
    expect(M.phase, `${code} ${seed}`).toBe('full'); const [a, b] = penGoals(M.pens!); expect(a).not.toBe(b); expect(Math.sign(leadOf(M))).toBe(Math.sign(a - b)); expect(M.score.map(s => s.g + s.p)).toEqual([0, 0]);
  }
});

it('plays a free-taking contest from the same places, further out each time, and the score is what went over', () => {
  for (const code of ['football', 'hurling'] as const) for (let seed = 1; seed < 7; seed++) {
    const M = startMatch({ code, home: 'cork', away: 'galway', seed, halfSecs: 240, level: 'medium', wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: true, human: [false, false], shootout: true, frees: true }); let n = 0; for (; n < 60 * 400 && M.phase !== 'full'; n++) M.step();
    expect(M.phase, `${code} ${seed}`).toBe('full'); const P = M.pens!, got = P.log.map(l => l.reduce((a, b) => a + b, 0)); expect(got[0]).not.toBe(got[1]); expect(M.score.map(s => s.p + s.two * 2)).toEqual(got); expect(M.score.map(s => s.g)).toEqual([0, 0]); expect(Math.sign(leadOf(M))).toBe(Math.sign(got[0] - got[1]));
    const far = P.spots!.slice(0, 5).map(q => Math.hypot(M.pitch.hl - q.x, q.z)); expect([...far].sort((a, b) => a - b)).toEqual(far); expect(P.spots!.slice(0, 5).map(q => q.pts)).toEqual(code === 'football' ? [1, 1, 1, 1, 2] : [1, 1, 1, 1, 1]);
  }
});

it('judges the bar as a friend online saw it when he let go', () => {
  const miss = (late: number) => { const M = startMatch({ code: 'football', home: 'cork', away: 'galway', seed: 3, halfSecs: 240, level: 'medium', wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false, human: [true, true], simple: [true, true], shootout: true, frees: true }); M.delay = [late, late]; let gone = 0;
    for (let n = 0; n < 60 * 60; n++) { const S = M.set, s = S?.side ?? 0, h = M.hs[s], i = noInput(); if (S?.ready) { if (!h.kind || h.charge < h.ideal) i.shoot = true; else { gone += 1 / 60; i.shoot = gone < .2; } } M.step(s ? [noInput(), i] : [i, noInput()]); if (h.judged) return h.judged; } return 0; };
  expect(miss(0)).toBe(-2); expect(miss(.2)).toBe(2);
});
