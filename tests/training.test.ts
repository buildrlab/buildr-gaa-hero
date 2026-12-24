import { describe, expect, it } from 'vitest';
import { attempt } from '../tools/pupil';
import { drillsFor } from '../src/sim/drills';
import { toPitch } from '../src/game/input';
import { Match } from '../src/sim/match';
import { angDiff } from '../src/sim/rng';
import { noInput } from '../src/sim/types';

describe('training', () => {
  for (const code of ['football', 'hurling'] as const) {
    it(`can be passed drill by drill in ${code}, by pressing what the card says`, () => { for (const s of drillsFor(code)) { let ok = false; for (let k = 0; k < 6 && !ok; k++) { const r = attempt(s, code, 100 + k * 7, .04); expect(r.stuck, s.id).toBe(false); ok = r.passed; } expect(ok, s.id).toBe(true); } });
    it(`is not passed in ${code} by doing nothing`, () => { for (const s of drillsFor(code)) { const r = attempt(s, code, 5, 0, 'still'); expect(r.stuck, s.id).toBe(false); expect(r.passed, s.id).toBe(false); } });
  }
  it('explains every miss', () => { for (const s of drillsFor('football')) for (const n of attempt(s, 'football', 9, .3).notes) expect(n.length).toBeGreaterThan(5); });
});

describe('the body follows the ball', () => {
  for (const code of ['football', 'hurling'] as const) it(`squares up before every kick and puck in ${code}`, () => {
    const all: number[] = []; for (let g = 0; g < 2; g++) { const m = new Match({ code, home: 'cork', away: 'galway', seed: g + 1, halfSecs: 240, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }); let t = 0; while (m.phase !== 'full' && t++ < 60000) { const was = m.evN; m.step(); if (m.phase === 'break') m.resume(); const hits = m.evs.filter(e => e.n > was && (e.type === 'kick' || e.type === 'strike')); if (hits.length === 1) for (const e of hits) /* when two men pull at the same instant the ball can only go one way */ all.push(Math.abs(angDiff(Math.atan2(m.ball.vz, m.ball.vx), m.pl[e.p].face)) * 57.3); } }
    all.sort((a, b) => a - b); expect(all.length).toBeGreaterThan(40); expect(all[Math.floor(all.length * .9)]).toBeLessThan(18); expect(all[Math.floor(all.length * .98)]).toBeLessThan(35);
  });
  it('sends a goalkeeper facing a penalty the way you see on the screen', () => { for (const dir of [1, -1]) { const right = toPitch({ ...noInput(), x: 1, any: true }, true, dir); expect(right.z).toBe(dir); expect(Math.abs(right.x)).toBe(0); } });
});
