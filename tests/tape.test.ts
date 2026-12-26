import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { checkTape, markOf, pack, playTape, Tape, levelsOf, ticksOf, unpack, type Saved } from '../src/game/tape';
import { enlistAll } from '../src/game/custom';
import type { Setup } from '../src/game/session';
import { makePanel } from '../src/sim/people';
import { EVEN, noInput, type Input } from '../src/sim/types';
import { Bot } from '../tools/bots';

enlistAll();
const box = new Map<string, string>(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) };
const T = { football: ['kerry', 'mayo'], hurling: ['cork', 'clare'], rules: ['ireland', 'australia'], afl: ['afl:geelong', 'afl:sydney'] } as const;
const setup = (code: keyof typeof T, seed: number): Setup => ({ mode: 'cpu', mySide: 0, code, home: T[code][0], away: T[code][1], seed, halfSecs: 60, level: 'medium', wind: { x: 1, z: .4 }, wet: 0, extraTime: true, hawkeye: true, injuries: true, simple: [true, true], manualSolo: false, ground: 'croke', weather: 'sunny', plans: [{ ...EVEN }, { ...EVEN }], squads: [makePanel(T[code][0], code), makePanel(T[code][1], code)] });
const start = (s: Setup) => startMatch({ ...s, human: [true, false] });

describe('a match carried on after the page was closed', () => {
  it('keeps the stick and the buttons in one number', () => { const i: Input = { ...noInput(), x: -1, z: .5, kick: true, act: true }; expect(unpack(pack(i))).toEqual(i); expect(unpack(pack(noInput()))).toEqual(noInput()); expect(unpack(pack({ ...noInput(), x: 3, z: NaN })).x).toBe(1); });
  for (const code of Object.keys(T) as (keyof typeof T)[]) it(`comes back to the same moment in ${code}, and goes on the same way`, () => {
    const s = setup(code, 77), m = start(s), tape = new Tape(m, s, 'x'), bot = new Bot('newcomer', 0, 5); let n = 0; const go = () => { if (m.phase === 'break') { m.resume(); m.o.plans![1] = { attack: 1, defence: 1, kickouts: 0 }; } m.step([bot.read(m), noInput()]); n++; };
    while (n < 2400) { if (n === 700) m.ask(0, 11, m.bench[0][2]); if (n === 1100) m.o.plans![0].attack = 1; if (n === 1300) m.relevel('hard'); if (n === 1900) m.relevel('easy'); if (n === 1500) { m.o.simple![0] = false; m.o.manualSolo = true; } go(); } while (m.half < 2 && n < 9000) go(); for (let i = 0; i < 900; i++) go();
    tape.keep('line'); const t = checkTape(JSON.parse(box.get('gaa-hero-tape')!)) as Saved; expect(t).toBeTruthy(); expect(ticksOf(t.log)).toBe(n); expect(t.mark).toBe(markOf(m));
    const k = start(structuredClone(t.setup)); for (const _ of playTape(k, t.log)); expect(markOf(k)).toBe(t.mark); expect(k.line).toEqual(m.line); expect(k.o.plans).toEqual(m.o.plans); expect(k.skill).toEqual(m.skill); expect(levelsOf(t)).toEqual({ now: 'easy', least: 'easy' }); expect(k.stats).toEqual(m.stats); const again = new Tape(k, t.setup, t.id, t.log);
    const b2 = new Bot('newcomer', 0, 9), b3 = new Bot('newcomer', 0, 9); for (let i = 0; i < 600; i++) { for (const [x, b] of [[m, b2], [k, b3]] as const) { if (x.phase === 'break') x.resume(); x.step([b.read(x), noInput()]); } } expect(markOf(k)).toBe(markOf(m));
    again.keep('line'); const u = checkTape(JSON.parse(box.get('gaa-hero-tape')!))!, j = start(structuredClone(u.setup)); for (const _ of playTape(j, u.log)); expect(markOf(j)).toBe(markOf(m));
  });
  for (const code of Object.keys(T) as (keyof typeof T)[]) it(`is taken up from the same score and time in ${code} when the game has been updated since`, () => {
    const s = setup(code, 31), m = start(s), bot = new Bot('newcomer', 0, 5); for (let n = 0; n < 60000 && !(m.half === 2 && m.clock > 30); n++) { if (m.phase === 'break') m.resume(); m.step([bot.read(m), noInput()]); if (n === 900) { m.ask(0, 11, m.bench[0][2]); m.pl[m.n + 6].off = Infinity; m.pl[4].yellow = 1; } }
    const from = JSON.parse(JSON.stringify(m.standing())), k = start({ ...structuredClone(s), from }); expect(k.score).toEqual(m.score); expect([k.half, k.clock, k.dir]).toEqual([m.half, m.clock, m.dir]); expect(k.stats).toEqual(m.stats); expect(k.line).toEqual(m.line); expect(k.pl.map(p => [p.who.name, p.off === Infinity, p.yellow])).toEqual(m.pl.map(p => [p.who.name, p.off === Infinity, p.yellow])); expect(k.phase).toBe('throwin');
    const was = JSON.stringify(from); let n = 0; while (k.phase !== 'full' && n++ < 60000) { if (k.phase === 'break') k.resume(); k.step(); } expect(k.phase).toBe('full'); const held = (x: typeof m) => x.stats[0].poss + x.stats[1].poss; /* nobody plays for the home side here, so they may not see the ball again */ expect(held(k)).toBeGreaterThan(held(m)); expect(JSON.stringify(from)).toBe(was);
  });
  it('comes back the same after a career man has skipped ahead, with the computer minding his place', () => {
    for (const code of ['football', 'afl'] as const) { const s = { ...setup(code, 5) }, who = start(s).pl[5].who.name; s.hero = { side: 0, name: who, slot: 5 }; const m = start(s), tape = new Tape(m, s), bot = new Bot('newcomer', 0, 5); for (let n = 0; n < 3000; n++) { if (m.phase === 'break') m.resume(); m.o.minded = n % 900 > 500; const i = bot.read(m); if (m.o.minded) expect([m.mine(5), m.isHuman(5)]).toEqual([false, false]); m.step([i, noInput()]); }
      tape.keep('x'); const t = checkTape(JSON.parse(box.get('gaa-hero-tape')!))!, k = start(structuredClone(t.setup)); for (const _ of playTape(k, t.log)); expect(markOf(k)).toBe(markOf(m)); expect(m.pl[5].who.name).toBe(who); }
  });
  it('goes on with the next half when it was left at the break', () => { const m = start(setup('football', 8)); let n = 0; while (m.phase !== 'break' && n++ < 20000) m.step([noInput(), noInput()]); const at = m.standing()!, k = start({ ...setup('football', 8), from: at }); expect([at.half, at.clock]).toEqual([2, 0]); m.resume(); expect(k.dir).toEqual(m.dir); expect(k.score).toEqual(m.score); });
  it('is not kept before the start, or while nobody plays, and turns down what it does not know', () => { box.clear(); const s = setup('football', 3), m = start(s), tape = new Tape(m, s); tape.keep('x'); expect(box.size).toBe(0); m.o.human = [false, false]; for (let i = 0; i < 100; i++) m.step(); tape.keep('x'); expect(box.size).toBe(0); m.o.human = [true, false]; tape.keep('x'); expect(box.size).toBe(1); for (const bad of [null, {}, { v: 1, id: '', mark: '', line: '', log: [[0, 1, 2]], setup: { mode: 'cpu' } }, { v: 1, id: '', mark: '', line: '', log: [], setup: { mode: 'host' } }]) expect(checkTape(bad)).toBeNull(); });
});
