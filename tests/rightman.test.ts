// When the other side kicks it long, the person is given the man best placed for where it comes down. And a penalty follows the level.
import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match'; import { noInput } from '../src/sim/types';
const make = (code: 'football' | 'hurling', level: string, seed: number) => { const T = code === 'football' ? ['kerry', 'dublin'] : ['cork', 'limerick'], m = new Match({ code, home: T[0], away: T[1], seed, halfSecs: 9999, level, human: [true, false], simple: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as any) as any; for (let i = 0; i < 260; i++) m.step([noInput(), noInput()]); return m; };
const d = (p: any, b: any) => Math.hypot(p.x - b.x, p.z - b.z);
describe('the man you are given', () => {
  for (const code of ['football', 'hurling'] as const) it(`is the one nearest to where a long ball will land in ${code}`, () => {
    let n = 0, good = 0, near = 0; for (let k = 0; k < 24; k++) {
      const m = make(code, 'medium', k + 1), S = m.dir[1]; m.phase = 'play'; m.set = m.shot = m.adv = null; for (const p of m.pl) p.act = p.stun = 0; const p = m.pl[m.n + 3 + k % 4], q = m.pl.slice(m.n + 8, m.n * 2).sort((a: any, b: any) => Math.abs(d(a, p) - 38) - Math.abs(d(b, p) - 38))[0]; p.face = S > 0 ? 0 : Math.PI; m.give(p); m.step([noInput(), noInput()]); if (m.owner !== p.id) continue; m.kickpass(p, q);
      let i = 0; while (m.owner >= 0 && i++ < 90) m.step([noInput(), noInput()]); for (i = 0; i < 45 && m.owner < 0; i++) m.step([noInput(), noInput()]); if (m.owner >= 0 || m.phase !== 'play' || m.ball.y < 2.5) continue;
      const L = m.path.find((o: any) => o.t > m.pathAge / 60 + .15 && o.y < 2.1); if (!L || Math.abs(L.x) > m.pitch.hl || Math.abs(L.z) > m.pitch.hw || d(L, m.ball) < 8) continue; const men = m.pl.slice(1, m.n).filter((o: any) => o.off <= 0), a = m.pl[m.hs[0].active]; n++; if (d(a, L) < Math.min(...men.map((o: any) => d(o, L))) + 5) good++; near += d(a, L); }
    expect(n).toBeGreaterThan(8); expect(good / n).toBeGreaterThan(.85); });
});
describe('a penalty', () => {
  it('is easier to score on Easy than on Advanced', () => {
    const goals = (level: string) => { let g = 0; for (let k = 0; k < 60; k++) { const m = make('football', level, k + 1); m.award({ type: 'penalty', side: 0, x: m.dir[0] * (m.pitch.hl - 11), z: 0 }); let seen = m.evN, from = -1, done = ''; for (let i = 0; i < 1500 && !done; i++) { const h = noInput(); if (m.set?.ready) { if (from < 0) from = i; h.z = k % 2 ? .7 : -.7; h.shoot = i > from + 20 && i < from + 25; } m.step([h, noInput()]); for (const e of m.evs) if (e.n > seen) { seen = e.n; if (from >= 0 && ['goal', 'save', 'wide', 'post', 'point'].includes(e.type)) done ||= e.type; } } if (done === 'goal') g++; } return g; };
    const easy = goals('easy'), top = goals('advanced'); expect(easy).toBeGreaterThan(top + 4); expect(top).toBeGreaterThan(18); }, 240000);
});
