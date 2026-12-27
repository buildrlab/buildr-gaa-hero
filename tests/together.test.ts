// Two people on the same side against the computer.
import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import type { Match } from '../src/sim/match';
import { Bot } from '../src/sim/bots';
import { noInput, type Side } from '../src/sim/types';

type Two = Match & { swap(s: Side): void };
const begin = (code: 'football' | 'hurling', pair?: Side, more = {}) => startMatch({ code, home: 'kerry', away: 'cork', seed: 5, halfSecs: 60, level: 'medium', human: [pair !== 1, pair === 1], pair, simple: [true, true], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false, ...more }) as Two;
function play(m: Two, s: Side, each: (p: number, q: number) => void) {
  const A = new Bot('newcomer', s, 3), B = new Bot('newcomer', s, 9); let n = 0;
  while (m.phase !== 'full' && n++ < 60000) { const x = A.read(m); m.swap(s); const y = B.read(m); m.swap(s); m.step(s ? [y, x] : [x, y]); if (m.phase === 'break') m.resume(); each(m.hs[s].active, m.hs[1 - s].active); }
  return n;
}
describe('two people on one team', () => {
  it.each([['football', 0], ['hurling', 1]] as const)('%s: each has a man of his own on side %d, and both get the ball', (code, s) => {
    const had = [0, 0]; let same = 0, wrong = 0; // over four short matches: in any single one a man can be unlucky
    for (let k = 0; k < 4; k++) { const m = begin(code, s, { seed: 40 + k });
    expect(play(m, s, (p, q) => { if (m.phase !== 'play') return; if (p === q) same++; if (m.pl[p].side !== s || m.pl[q].side !== s) wrong++; if (m.owner === p) had[0]++; if (m.owner === q) had[1]++; })).toBeLessThan(60000); }
    expect(same).toBe(0); expect(wrong).toBe(0); expect(Math.min(...had)).toBeGreaterThan(240); expect(Math.min(...had) / Math.max(...had)).toBeGreaterThan(.25);
  });
  it('the same buttons give the same match', () => { const end = () => { const m = begin('football', 0); play(m, 0, () => {}); return JSON.stringify([m.score, m.tick, m.ball.x]); }; expect(end()).toBe(end()); });
  it('each keeps the controls he chose, and the one who is left carries on alone', () => {
    const m = begin('football', 0, { simple: [true, false] }), P = m.o.simple!; for (let i = 0; i < 600; i++) { m.step([noInput(), noInput()]); expect([...P]).toEqual([true, false]); }
    m.takeOver(1); expect(m.o.pair).toBeUndefined(); expect(m.o.human).toEqual([true, false]); for (let i = 0; i < 3000; i++) m.step([noInput(), noInput()]);
    expect(m.isHuman(m.hs[0].active)).toBe(true); expect(m.pl.filter(p => m.isHuman(p.id)).length).toBe(1);
  });
  it('in a shoot-out they take turns at the kicks', () => {
    const m = begin('football', 0, { shootout: true }), by: number[] = []; let kicks = 0, n = 0; const A = new Bot('newcomer', 0, 3), B = new Bot('newcomer', 0, 9);
    while (m.phase !== 'full' && n++ < 60000) { const x = A.read(m); m.swap(0); const y = B.read(m); m.swap(0); m.step([x, y]); if (m.pens && m.pens.log[0].length > kicks) { kicks = m.pens.log[0].length; by.push(m.onBall); } else if (m.set?.side === 0 && m.pens) by[kicks] = m.onBall; }
    expect(m.phase).toBe('full'); expect(by.slice(0, 4)).toEqual([0, 1, 0, 1]);
  });
});
