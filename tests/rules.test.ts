import { describe, expect, it } from 'vitest';
import { enlistAll } from '../src/game/custom';
import { carried, secondGround, seriesResult, standingOf } from '../src/game/tests';
import { ground } from '../src/data/grounds';
import { endgame } from '../src/sim/brain';
import { capture, decode, encode, newFrame } from '../src/game/frame';
import { canPlay, teamsFor } from '../src/data/teams';
import { Match } from '../src/sim/match';
import { BEHIND, GOAL } from '../src/sim/pitch';
import { ACT, scoreline, total, type Ev, type MatchOpts } from '../src/sim/types';
enlistAll();
const make = (o: Partial<MatchOpts> = {}) => new Match({ code: 'rules', home: 'ireland', away: 'australia', seed: 5, halfSecs: 200, level: 'medium', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: true, hawkeye: false, ...o });
/** Into open play, with the ball just struck by this man and about to cross the end line at this spot. */
const struck = (z: number, y: number, by = 13) => { const m = make(); while (m.phase !== 'play') m.step(); const d = m.dir[0], p = m.pl[by]; for (const q of m.pl) { q.x = -d * 60; q.z = 30; } m.owner = -1; m.intended = -1; m.lastTouch = m.lastKick = by; m.flight = 1; m.flightKick = true; m.shot = { by, side: 0, two: false, low: y < GOAL.bar, x: d * 50, z: 0, set: null, fist: false, t: 0, dist: 25 }; void p; Object.assign(m.ball, { x: d * (m.pitch.hl - .3), y, z, vx: d * 20, vy: 1, vz: 0, rest: false, curl: 0 }); const at = m.evN; for (let i = 0; i < 12; i++) m.step(); return { m, evs: m.evs.filter(e => e.n > at).map(e => e.type) }; };

describe('compromise rules', () => {
  it('is played by Ireland and Australia, who play nothing else', () => { expect(teamsFor('rules').map(t => t.id).sort()).toEqual(['australia', 'ireland']); for (const id of ['ireland', 'australia']) { expect(canPlay(id, 'rules')).toBe(true); expect(canPlay(id, 'football')).toBe(false); expect(canPlay(id, 'hurling')).toBe(false); } expect(canPlay('kerry', 'rules')).toBe(false); });
  it('gives six for a goal, three for an over, one for a behind and nothing outside', () => {
    for (const [z, y, type, line, worth] of [[0, 1, 'goal', '1.0.0', 6], [0, 5, 'over', '0.1.0', 3], [6, 5, 'behind', '0.0.1', 1], [-6, 1, 'behind', '0.0.1', 1], [14, 5, 'wide', '0.0.0', 0]] as const) { const { m, evs } = struck(z, y); expect(evs, `${z} ${y}`).toContain(type); expect(scoreline(m.score[0])).toBe(line); expect(total(m.score[0])).toBe(worth); }
    expect(BEHIND.z).toBeGreaterThan(9);
  });
  it('throws the ball up in the middle again after a goal, and kicks out after an over', () => { const a = struck(0, 1).m; for (let i = 0; i < 500 && a.phase === 'dead'; i++) a.step(); expect(a.phase).toBe('throwin'); const b = struck(0, 5).m; for (let i = 0; i < 500 && b.phase === 'dead'; i++) b.step(); expect(b.phase).toBe('set'); expect(b.set!.type).toBe('kickout'); });
  it('has four quarters, and a level match stays level', () => { const m = make({ halfSecs: 60 }); let t = 0, breaks = 0; while (m.phase !== 'full' && t++ < 40000) { m.step(); m.score = [{ g: 0, two: 0, p: 2, o: 1 }, { g: 0, two: 0, p: 2, o: 1 }]; if (m.phase === 'break') { breaks++; m.resume(); } } expect(m.phase).toBe('full'); expect(breaks).toBe(3); expect(m.half).toBe(4); expect(m.pens).toBeNull(); });
  it('gives a free against a man who is held and keeps the ball', () => {
    const m = make({ human: [true, false] }); while (m.phase !== 'play') m.step(); for (const q of m.pl) { q.x = -40; q.z = q.id * 2 - 30; q.act = 0; q.arg = null; } const c = m.pl[13], d = m.pl[17]; c.x = 0; c.z = 0; d.x = .9; d.z = 0; m.owner = c.id; m.hs[0].active = c.id; m.held = { c: c.id, d: d.id, t: 0, left: .8 }; const at = m.evN; const seen: Ev[] = []; for (let i = 0; i < 90 && !seen.length; i++) { m.held && (d.stun = 0); m.step(); seen.push(...m.evs.filter(e => e.n > at && (e.type === 'foul' || (e.type === 'step' && e.s === 'free')))); }
    expect(seen.length).toBe(1); if (seen[0].type === 'foul') { expect(seen[0].s).toBe('holding'); expect(c.act).toBe(ACT.fall); }
  });
  it('sends the tackle and the overs to a friend', () => { const m = make(); while (m.phase !== 'play') m.step(); m.held = { c: 3, d: 20, t: .25, left: 1.35 }; m.score[1].o = 4; const f = newFrame(); capture(m, f, true); const g = decode(encode(f))!; expect(g.m.held).toEqual({ c: 3, d: 20, t: .25, left: 1.35 }); expect(scoreline(g.m.score[1])).toBe('0.4.0'); });
  it('never lets a hand pass over the bar count', () => { const m = make(); while (m.phase !== 'play') m.step(); const d = m.dir[0]; for (const q of m.pl) { q.x = -d * 60; q.z = 30; } m.owner = -1; m.lastTouch = 13; m.lastKick = 13; m.shot = null; m.hands = 1; m.flight = 1; Object.assign(m.ball, { x: d * (m.pitch.hl - .3), y: 5, z: 0, vx: d * 15, vy: 0, vz: 0, rest: false }); for (let i = 0; i < 12; i++) m.step(); expect(total(m.score[0])).toBe(0); });
});

describe('a series of two tests', () => {
  const names = ['Ireland', 'Australia'] as const, sc = (g: number, o: number, p: number) => ({ g, two: 0, p, o });
  it('is decided on the points of both matches, whoever wins the second', () => { const f = { home: 'ireland', away: 'australia', ground: 'croke', score: [sc(1, 10, 4), sc(0, 9, 3)] as [ReturnType<typeof sc>, ReturnType<typeof sc>] }; expect(carried(f)).toBe(10); expect(standingOf(f, ...names)).toBe('Ireland lead by 10 points'); expect(seriesResult(f, [sc(0, 8, 0), sc(1, 8, 0)], ...names).title).toBe('Ireland win the series'); expect(seriesResult(f, [sc(0, 8, 0), sc(1, 9, 2)], ...names).title).toBe('Australia win the series'); expect(seriesResult(f, [sc(0, 8, 0), sc(1, 9, 1)], ...names).title).toBe('The series is drawn'); });
  it('moves to another ground for the second', () => { for (const g of ['croke', 'chaoimh', 'semple']) { expect(secondGround(g)).not.toBe(g); expect(ground(secondGround(g)).id).toBe(secondGround(g)); } });
  it('has a side that is behind over the two tests chase the match', () => { const m = make({ ahead: -9 }); m.half = 4; m.clock = m.halfSecs; expect(endgame(m, 0).chase).toBeGreaterThan(.9); expect(endgame(m, 1).keep).toBeGreaterThan(.9); });
});
