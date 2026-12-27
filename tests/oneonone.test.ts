// Through on the goalkeeper: he comes out, stays between the striker and the goal, and a hard shot at the corner is not a certain goal.
import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match'; import { noInput } from '../src/sim/types'; import type { Code } from '../src/data/teams';

function through(code: Code, goes: number) {
  const T = code === 'football' ? ['galway', 'mayo'] : ['clare', 'galway'], idle = () => [noInput(), noInput()] as [ReturnType<typeof noInput>, ReturnType<typeof noInput>];
  const m = new Match({ code, home: T[0], away: T[1], seed: 9, halfSecs: 99999, level: 'medium', human: [true, false], simple: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as any) as any;
  for (let i = 0; i < 700; i++) m.step(idle()); let goals = 0, saves = 0; const out: number[] = [];
  for (let g = 0; g < goes; g++) {
    for (let i = 0; i < 1800 && m.phase !== 'play'; i++) { m.step(idle()); if (m.phase === 'break') m.resume(); }
    const p = m.pl[10 + g % 5], S = m.dir[0], G = m.pl[m.n], n0 = m.evN; m.set = m.shot = m.adv = null;
    for (const q of m.pl) if (q.slot && q !== p) { q.x = S * (q.side ? q.slot < 7 ? -20 : 20 : q.slot < 7 ? -30 : 20) /* three stay up, or it is a free */; q.z = (q.slot - 7) * 5; q.act = 0; }
    G.x = S * (m.pitch.hl - 2); G.z = G.act = G.stun = G.vx = G.vz = 0; p.x = S * (m.pitch.hl - 14); p.z = 0; p.vx = S * 6; p.vz = p.act = p.stun = p.cool = p.off = p.noTouch = 0; p.stam = .9; m.give(p); Object.assign(m.hs[0], { active: p.id, kind: '', charge: 0, early: '' });
    let on = 0, done = ''; for (let i = 0; i < 260 && !done; i++) { const k = noInput(); if (on || m.gd(0, p.x, p.z) < 9.5) on++; k.x = S; if (on) { k.z = g % 2 ? 1 : -1; k.low = on < 48; } const had = !!m.shot; m.step([k, noInput()]); if (!had && m.shot) out.push(m.pitch.hl - Math.abs(G.x)); for (const e of m.evs) if (e.n > n0 && (e.type === 'goal' || e.type === 'save')) done = e.type; if (i > 40 && m.owner === G.id) done ||= 'save'; }
    if (done === 'goal') goals++; else if (done === 'save') saves++; for (let i = 0; i < 40; i++) m.step(idle());
  }
  return { goals, saves, out: out.reduce((a, b) => a + b, 0) / (out.length || 1) };
}
describe('through on the goalkeeper', () => {
  for (const code of ['football', 'hurling'] as Code[]) it(`he narrows the angle and stops some of the good ones in ${code}`, () => { const r = through(code, 40); expect(r.out).toBeGreaterThan(2); expect(r.out).toBeLessThan(4.2); expect(r.goals).toBeGreaterThan(12); expect(r.saves).toBeGreaterThan(5); });
});
