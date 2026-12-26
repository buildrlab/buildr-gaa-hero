import { describe, expect, it } from 'vitest';
import { attempt, drillMatch } from '../tools/pupil';
import { firstSteps } from '../src/sim/basics';
import { Drill, drillsFor, needOf } from '../src/sim/drills';
import { toPitch } from '../src/game/input';
import { Match } from '../src/sim/match';
import { angDiff } from '../src/sim/rng';
import { noInput } from '../src/sim/types';
import { startMatch } from '../src/afl/match';
import { rehearse, teacher } from '../src/sim/teacher';

describe('training', () => {
  for (const code of ['football', 'hurling', 'rules'] as const) {
    it(`can be passed drill by drill in ${code}, by pressing what the card says`, () => { for (const s of drillsFor(code)) { let ok = false; for (let k = 0; k < 6 && !ok; k++) { const r = attempt(s, code, 100 + k * 7, .04); expect(r.stuck, s.id).toBe(false); ok = r.passed; } expect(ok, s.id).toBe(true); } });
    it(`is not passed in ${code} by doing nothing`, () => { for (const s of drillsFor(code)) { const r = attempt(s, code, 5, 0, 'still'); expect(r.stuck, s.id).toBe(false); expect(r.passed, s.id).toBe(false); } });
  }
  for (const code of ['football', 'hurling', 'rules', 'afl'] as const) it(`teaches ${code} with two buttons first: easy to pass, but not by doing nothing`, () => { for (const s of firstSteps(code)) { let n = 0; for (let k = 0; k < 6; k++) { const r = attempt(s, code, 40 + k * 7); expect(r.stuck, s.id).toBe(false); if (r.passed) n++; } expect(n, s.id).toBeGreaterThan(3); const r = attempt(s, code, 5, 0, 'still'); expect(r.stuck, s.id).toBe(false); expect(r.passed, s.id).toBe(false); } });
  it('sends the other man at you, or away from you', () => { for (const [id, code] of [['tackle', 'football'], ['tackle', 'hurling'], ['wrap', 'rules'], ['held', 'rules'], ['step', 'football'], ['shoulder', 'football']] as const) { const m = drillMatch(code, 3), d = m.drill = new Drill(m, drillsFor(code).find(s => s.id === id)!), f = m.pl[d.foe], x = f.x; for (let i = 0; i < 50; i++) m.step([noInput(), noInput()]); expect(Math.abs(f.x - x), id).toBeGreaterThan(1.5); } });
  it('has a free man go to meet a well aimed kick', () => { const S = drillsFor('football').find(s => s.id === 'kick')!; let good = 0, all = 0; for (let k = 0; k < 8; k++) { const r = attempt(S, 'football', k * 13 + 1, .02); good += r.hits; all += r.tries; } expect(good / all).toBeGreaterThan(.85); });
  it('explains every miss', () => { for (const s of drillsFor('football')) for (const n of attempt(s, 'football', 9, .3).notes) expect(n.length).toBeGreaterThan(5); });
});

describe('the body follows the ball', () => {
  for (const code of ['football', 'hurling'] as const) it(`squares up before every kick and puck in ${code}`, () => {
    const all: number[] = []; for (let g = 0; g < 2; g++) { const m = new Match({ code, home: 'cork', away: 'galway', seed: g + 1, halfSecs: 240, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }); let t = 0; while (m.phase !== 'full' && t++ < 60000) { const was = m.evN; m.step(); if (m.phase === 'break') m.resume(); const hits = m.evs.filter(e => e.n > was && (e.type === 'kick' || e.type === 'strike')); if (hits.length === 1) for (const e of hits) /* when two men pull at the same instant the ball can only go one way */ all.push(Math.abs(angDiff(Math.atan2(m.ball.vz, m.ball.vx), m.pl[e.p].face)) * 57.3); } }
    all.sort((a, b) => a - b); expect(all.length).toBeGreaterThan(40); expect(all[Math.floor(all.length * .9)]).toBeLessThan(18); expect(all[Math.floor(all.length * .98)]).toBeLessThan(35);
  });
  it('sends a goalkeeper facing a penalty the way you see on the screen', () => { for (const dir of [1, -1]) { const right = toPitch({ ...noInput(), x: 1, any: true }, true, dir); expect(right.z).toBe(dir); expect(Math.abs(right.x)).toBe(0); } });
});

describe('the two simple buttons', () => {
  for (const code of ['football', 'hurling'] as const) it(`drops a long ball in front of the goal in ${code}, never over the end line`, () => {
    let n = 0; for (let k = 0; k < 8; k++) { const m = drillMatch(code, 60 + k); m.o.simple = [true, false]; const d = m.drill = new Drill(m, drillsFor(code).find(s => s.id === 'attack')!), p = d.me; d.put(p, m.pitch.hl - (code === 'hurling' ? 84 : 56), (k - 4) * 6); d.give(p); for (let t = 0; t < 40 && !n; t++) { const i = noInput(); i.shoot = t > 2 && t < 6; m.step([i, noInput()]); } const a = m.pl.find(q => q.arg && q.side === 0 && q.act)?.arg; if (a) { n++; expect(a.x).toBeLessThan(m.pitch.hl - 4); } n = 0; }
  });
  it('asks for a little less after two failed goes, but never for nothing', () => {
    for (const c of ['football', 'hurling', 'rules', 'afl'] as const) for (const s of drillsFor(c)) { expect(needOf(s, 1)).toBe(s.need); expect(needOf(s, 2)).toBe(Math.max(1, s.need - 1)); expect(needOf(s, 9)).toBeGreaterThanOrEqual(1); }
    const s = drillsFor('football').find(x => x.id === 'pen')!, m = drillMatch('football', 5), d = m.drill = new Drill(m, s, 2); expect(d.need).toBe(s.need - 1); expect(d.astray).toBe(2);
  });
});

describe('Show me', () => {
  it('does every drill right at the first go, in all four games', () => {
    const bad: string[] = [];
    for (const code of ['football', 'hurling', 'rules', 'afl'] as const) for (const s of [...firstSteps(code), ...drillsFor(code)]) { const o = { ...drillMatch(code, 40).o, level: s.easy ? 'easy' as const : 'medium' as const, simple: s.easy ? [true, false] as [boolean, boolean] : undefined }, m = startMatch({ ...o, seed: rehearse(o, s), human: [true, false] }), d = m.drill = new Drill(m, s), T = teacher(d, 5); let t = 0; while (!d.log.length && t++ < 1500) m.step([T.read(m), noInput()]); if (!d.hits) bad.push(`${code} ${s.id}`); }
    expect(bad).toEqual([]);
  });
});
