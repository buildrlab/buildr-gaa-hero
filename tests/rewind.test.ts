// "Take that back" must put the match exactly where it was, and the recording of it must still lead to the same place.
import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { enlistAll } from '../src/game/custom';
import { Rewind } from '../src/game/rewind';
import type { Setup } from '../src/game/session';
import { Tape, markOf, playTape } from '../src/game/tape';
import type { Match } from '../src/sim/match';
import type { Code } from '../src/data/teams';
import { Bot } from '../tools/bots';
enlistAll();
const PAIR: Record<Code, [string, string]> = { football: ['kerry', 'mayo'], hurling: ['cork', 'clare'], rules: ['ireland', 'australia'], afl: ['afl:geelong', 'afl:sydney'] };
const setup = (code: Code) => ({ mode: 'cpu', mySide: 0, code, home: PAIR[code][0], away: PAIR[code][1], seed: 9, halfSecs: 90, level: 'medium', simple: [true, false], wind: { x: 1, z: 0 }, wet: 0, extraTime: false, hawkeye: true, ground: 'croke', weather: 'sunny', human: [true, false] }) as unknown as Setup;
const all = (m: Match) => JSON.stringify([m.tick, m.clock, m.phase, m.owner, m.score, m.stats, m.r.s, m.ball, m.pl.map(p => [p.x, p.z, p.vx, p.vz, p.act, p.t, p.stam, p.legs, p.off, p.think, p.who.name]), m.hs, m.sheets, m.scorers, m.shots.length, m.evN]);
describe('take that back', () => {
  for (const code of ['football', 'hurling', 'rules', 'afl'] as Code[]) it(`${code}: goes back exactly, and the recording follows`, () => {
    const S = setup(code), m = startMatch(S as never), tape = new Tape(m, structuredClone(S)), R = new Rewind(m, () => all(m)), b = new Bot('newcomer', 0, 3); let took = 0, n = 0;
    while (m.phase !== 'full' && n++ < 9e4) { m.step([b.read(m), m.inputs[1]]); R.note(tape); if (m.phase === 'break') m.resume(); if (n % 1700 === 0 && R.ready) { const at = m.tick, was = R.back(tape); expect(was).toBe(all(m)); expect(at - m.tick).toBeGreaterThan(150); took++; } }
    expect(took).toBeGreaterThan(1); expect(m.phase).toBe('full'); const again = startMatch(structuredClone(S) as never), log = (tape as unknown as { log: Parameters<typeof playTape>[1] }).log; for (const _ of playTape(again, structuredClone(log))) void _; expect(markOf(again)).toBe(markOf(m)); expect(again.tick).toBe(m.tick);
  });
  it('has nothing to offer in the first seconds, or during a break', () => { const m = startMatch(setup('football') as never), R = new Rewind(m, () => 1), b = new Bot('decent', 0, 2); expect(R.ready).toBe(false); let n = 0; while (m.phase !== 'break' && n++ < 2e4) { m.step([b.read(m), m.inputs[1]]); R.note(null); } expect(m.phase).toBe('break'); expect(R.ready).toBe(false); });
  it('is quick enough to do every second', () => { const m = startMatch(setup('afl') as never), R = new Rewind(m, () => 0), b = new Bot('decent', 0, 2); for (let i = 0; i < 900; i++) m.step([b.read(m), m.inputs[1]]); const t = performance.now(); let k = 0; for (let i = 0; i < 1200; i++) { m.step([b.read(m), m.inputs[1]]); const s = performance.now(); R.note(null); k += performance.now() - s; } void t; expect(k / 20).toBeLessThan(12); });
});
