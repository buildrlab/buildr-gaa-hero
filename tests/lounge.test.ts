import { describe, expect, it } from 'vitest';
import { Pairing, wordIn, type Match, type Word } from '../src/net/lounge';
import type { Code } from '../src/data/teams';
import { Rng } from '../src/sim/rng';

/** A server in between: what is said arrives late, sometimes twice, and sometimes not at all. */
function crowd(want: Code[][], lost: number, seed: number, secs = 40) {
  const r = new Rng(seed); let now = 0, n = 0; const post: { at: number; from: number; w: Word }[] = [], P: Pairing[] = want.map((c, i) => new Pairing(`${'abcdefghijklmnop'[Math.floor(r.next() * 16)]}${String(i).padStart(11, '0')}`, c, w => { for (let k = 0; k < 2; k++) post.push({ at: now + 40 + r.next() * 300, from: i, w: structuredClone(w) }); }, () => `r${String(n++).padStart(11, '0')}`)), when: number[] = [];
  for (; now < secs * 1000; now += 50) { for (const m of post.filter(m => m.at <= now)) { post.splice(post.indexOf(m), 1); P.forEach((p, i) => { if (i !== m.from && !r.chance(lost)) p.hear(m.w, now); }); } if (now % 500 === 0) P.forEach(p => p.tick(now)); P.forEach((p, i) => { if (p.done && when[i] === undefined) when[i] = now; }); }
  return { P, when };
}
const sound = (P: Pairing[]) => { for (const p of P) { const d = p.done as Match | null; if (!d) continue; const o = P.find(q => q.me === d.who)!; if (!o.done) continue; expect(o.done.who).toBe(p.me); expect(o.done.room).toBe(d.room); expect(o.done.host).toBe(!d.host); expect(o.done.code).toBe(d.code); } };

describe('finding somebody to play', () => {
  it('two people looking are playing each other within a few seconds', () => { for (let s = 0; s < 30; s++) { const { P, when } = crowd([['football'], ['football']], 0, s); expect(P.every(p => p.done)).toBe(true); expect(Math.max(...when)).toBeLessThan(4000); sound(P); } });
  it('on a server that loses a third of what is said they still meet', () => { let met = 0; for (let s = 0; s < 40; s++) { const { P } = crowd([['hurling'], ['hurling']], .33, s); met += +P.every(p => p.done); sound(P); } expect(met).toBe(40); });
  it('of seven, six are paired and nobody twice', () => { for (let s = 0; s < 20; s++) { const { P } = crowd(Array.from({ length: 7 }, () => ['football'] as Code[]), .05, s); expect(P.filter(p => p.done).length).toBeGreaterThanOrEqual(6); sound(P); expect(new Set(P.filter(p => p.done).map(p => p.done!.room)).size).toBe(3); } });
  it('people who want different games are left waiting, and somebody who plays any of them suits both', () => {
    expect(crowd([['football'], ['hurling']], 0, 1).P.some(p => p.done)).toBe(false); const { P } = crowd([['hurling'], ['football', 'hurling', 'rules', 'afl']], 0, 2); expect(P.every(p => p.done?.code === 'hurling')).toBe(true);
  });
  it('somebody who asked and left is not waited for', () => { const said: Word[] = [], p = new Pairing('b00000000000', ['football'], w => said.push(w)); p.hear({ k: 'a00000000000', s: 'ask', c: ['football'], to: 'b00000000000', r: 'r00000000000', g: 'football' }, 0); expect(p.step).toBe('ok'); p.tick(7000); expect(p.step).toBe('look'); expect(p.others(7100).all).toBe(0); });
  it('believes nothing that makes no sense', () => { for (const x of [null, 5, {}, { k: 'x', s: 'look', c: ['football'] }, { k: 'a00000000000', s: 'look', c: ['chess'] }, { k: 'a00000000000', s: 'ask', c: ['football'] }, { k: '<b>0000000000', s: 'look', c: ['football'] }]) expect(wordIn(x)).toBeNull(); expect(wordIn({ k: 'a00000000000', s: 'look', c: ['afl'], name: 'x' })).toEqual({ k: 'a00000000000', s: 'look', c: ['afl'] }); });
});
