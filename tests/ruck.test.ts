import { expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import { noInput } from '../src/sim/types';
const play = (code: 'football' | 'hurling', seed: number, tap: boolean) => {
  const m = new Match({ code, home: 'cork', away: 'limerick', seed, halfSecs: 240, level: 'medium', human: [tap, false], simple: [tap, false], wind: { x: 0, z: 0 }, wet: 0 } as ConstructorParameters<typeof Match>[0]); let t = 0, n = 0, over = 0, mine = false, was = false, won = 0, in_ = 0, long = 0, now = 0;
  while (m.phase !== 'full' && t++ < 60000) {
    const r = !!m.ruck, k = m.evN; if (r && !was) n++; now = r ? now + 1 : 0; long = Math.max(long, now); if (r) mine = tap && m.inRuck(0).some(q => q.id === m.hs[0].active);
    m.step([{ ...noInput(), shoot: r && tap && t % 14 < 7 }, noInput()]); if (m.phase === 'break') m.resume();
    for (const e of m.evs) if (e.n > k && e.s === 'ruck') { over++; if (mine) { in_++; if (!e.side) won++; } } was = r;
  }
  expect(m.phase).toBe('full'); return { n, over, won, in_, long };
};
it('has rucks in hurling that always end, and none in football', () => {
  let n = 0, over = 0; for (let s = 1; s < 7; s++) { const r = play('hurling', s, false); n += r.n; over += r.over; expect(r.long).toBeLessThan(180); }
  expect(n).toBeGreaterThan(6); expect(over).toBeGreaterThan(n * .55); expect(play('football', 1, false).n).toBe(0);
}, 180000); // it takes about 20 s alone, and far longer beside the whole suite
it('is usually won by a person who keeps tapping', () => {
  let won = 0, all = 0; for (let s = 1; s < 20; s++) { const r = play('hurling', s, true); won += r.won; all += r.in_; } expect(all).toBeGreaterThan(8); expect(won / all).toBeGreaterThan(.6);
}, 180000); // it takes about 20 s alone, and far longer beside the whole suite
it('gives no free moved on for tackling a man who has just come out of a ruck, as there is no solo and go in hurling', () => {
  for (const code of ['hurling', 'football'] as const) {
    const m = new Match({ code, home: 'cork', away: 'limerick', seed: 3, halfSecs: 240, level: 'medium', human: [false, false], wind: { x: 0, z: 0 }, wet: 0 } as ConstructorParameters<typeof Match>[0]);
    while (m.phase !== 'play' || m.owner < 0) m.step([noInput(), noInput()]);
    const c = m.pl[m.owner], d = m.pl.find(p => p.side !== c.side && p.slot === 5)!, k = m.evN; Object.assign(d, { x: c.x + .8, z: c.z, off: 0, stun: 0 }); m.immune = c.id; m.immuneT = .5; m.shoulderHit(d);
    expect(m.evs.some(e => e.n > k && e.type === 'advance')).toBe(code === 'football');
  }
});
