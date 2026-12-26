import { expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import { noInput, type MatchOpts } from '../src/sim/types';

/** A man running straight at an opponent two metres in front of him. */
function facing(o: Partial<MatchOpts> = {}, z = 0) {
  const m = new Match({ code: 'football', home: 'kerry', away: 'mayo', seed: 4, halfSecs: 120, level: 'medium', human: [true, false], simple: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false, ...o } as MatchOpts); while (m.phase !== 'play') m.step([noInput(), noInput()]);
  const p = m.pl[9], d = m.pl[m.n + 6], dir = m.dir[0]; for (const q of m.pl) if (q !== p && q !== d) { q.x = -dir * 60; } m.owner = p.id; m.hs[0].active = p.id; Object.assign(p, { x: 0, z, vx: dir * 6, vz: 0, act: 0, carry: 0, stun: 0, stepT: 0, face: dir > 0 ? 0 : Math.PI }); Object.assign(d, { x: dir * 2, z, vx: 0, vz: 0, act: 0 }); return { m, p, d, dir };
}
it('goes round the man in front on the Solo button, the way the stick leans', () => {
  for (const lean of [-1, 1]) { const { m, p, dir } = facing(); m.step([{ ...noInput(), x: dir * .7, z: lean * .7, act: true }, noInput()]); expect(Math.sign(p.vz)).toBe(lean); expect(p.carry).toBe(0); expect(p.stepT).toBeGreaterThan(2); }
});
it('is a solo when nobody is there, straight after one, or for somebody who presses for his own solos', () => {
  const a = facing(); a.d.x = a.dir * 20; a.m.step([{ ...noInput(), x: a.dir, act: true }, noInput()]); expect(a.p.carry).toBeGreaterThan(0);
  const b = facing(); b.p.stepT = 1; b.m.step([{ ...noInput(), x: b.dir, act: true }, noInput()]); expect(b.p.carry).toBeGreaterThan(0);
  const c = facing({ manualSolo: true }); c.m.step([{ ...noInput(), x: c.dir, act: true }, noInput()]); expect(c.p.carry).toBeGreaterThan(0);
});
