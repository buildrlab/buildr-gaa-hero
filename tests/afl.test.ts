import { describe, expect, it } from 'vitest';
import { attempt } from '../tools/pupil';
import { Bot } from '../tools/bots';
import { AFL_CLUBS } from '../src/afl/clubs';
import { AFL_GROUNDS, pitchAt } from '../src/afl/grounds';
import { AFL_SQUAD, aflId, clubList } from '../src/afl/league';
import { startMatch, type AflMatch } from '../src/afl/match';
import { canPlay, chartColours, colourGap, ovalGap, pickKits, teamsFor, rating, team } from '../src/data/teams';
import { ground } from '../src/data/grounds';
import { capture, decode, encode, newFrame } from '../src/game/frame';
import { enlistAll } from '../src/game/custom';
import { drillsFor } from '../src/sim/drills';
import { makePanel } from '../src/sim/people';
import { noInput, scoreline, total, type EvType, type MatchOpts } from '../src/sim/types';
enlistAll();
const make = (o: Partial<MatchOpts> = {}) => startMatch({ code: 'afl', home: 'afl:geelong', away: 'afl:sydney', seed: 3, halfSecs: 210, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false, ...o }) as AflMatch;
/** Puts everybody far away and the ball in play. */
const quiet = (m: AflMatch) => { m.phase = 'play'; m.contest = false; for (const p of m.pl) { p.x = -45 + (p.id % 6) * 2; p.z = -42 + Math.floor(p.id / 6) * 2; } };

describe('the AFL clubs', () => {
  it('has all eighteen, each with a side, a bench and the rest of its list', () => {
    expect(AFL_CLUBS.length).toBe(18); expect(teamsFor('afl').length).toBe(18); const all = new Set<string>();
    for (const c of AFL_CLUBS) { const L = clubList(aflId(c.id)); expect(L.length, c.name).toBeGreaterThan(34); expect(L.slice(0, AFL_SQUAD).every(p => p.role), c.name).toBe(true); expect(new Set(L.map(p => p.num)).size, `${c.name} numbers`).toBe(L.length); expect(L.filter(p => p.cap).length, `${c.name} captain`).toBe(1); for (const p of L) { expect(p.name, c.name).toMatch(/^\S+ \S/); all.add(p.name); } expect(makePanel(aflId(c.id), 'afl').length).toBe(AFL_SQUAD); }
    expect(all.size).toBeGreaterThan(700);
  });
  it('keeps the games apart', () => { expect(canPlay('kerry', 'afl')).toBe(false); expect(canPlay('afl:geelong', 'football')).toBe(false); expect(teamsFor('football').some(t => t.id.startsWith('afl:'))).toBe(false); expect(rating(team('afl:geelong'), 'afl')).toBeGreaterThan(70); });
  it('dresses every pair of clubs so that they can be told apart, on the field and in the charts', () => { for (const h of AFL_CLUBS) for (const a of AFL_CLUBS) if (h !== a) { const K = pickKits(team(aflId(h.id)), team(aflId(a.id))), n = `${h.name} v ${a.name}`; expect(ovalGap(K.home, K.away), n).toBeGreaterThan(.33); const [x, y] = chartColours(K.home, K.away); expect(colourGap(x, y), n).toBeGreaterThan(.2); expect(colourGap(x, '#0a1410'), n).toBeGreaterThan(.08); } const K = pickKits(team('afl:collingwood'), team('afl:carlton')); expect(K.away.a).toBe(team('afl:carlton').kit.a); });
  it('gives every club a real oval to play on', () => { for (const c of AFL_CLUBS) { const g = ground(team(aflId(c.id)).ground), p = pitchAt(g); expect(p?.oval, c.name).toBe(true); } for (const g of AFL_GROUNDS) { expect(g.oval![0], g.name).toBeGreaterThanOrEqual(150); expect(g.oval![0]).toBeLessThanOrEqual(185); expect(g.oval![1]).toBeGreaterThanOrEqual(110); expect(g.oval![1]).toBeLessThanOrEqual(155); } });
});

describe('the laws', () => {
  it('counts six for a goal and one for a behind', () => { expect(total({ g: 10, two: 0, p: 8, six: true })).toBe(68); expect(scoreline({ g: 10, two: 0, p: 8, six: true })).toBe('10.8 (68)'); });
  const over = (z: number, kicker = 13, touched = -1) => { const m = make(), s = m.dir[0]; quiet(m); m.lastTouch = touched >= 0 ? touched : kicker; m.lastKick = kicker; m.flightKick = true; m.flight = 1; Object.assign(m.ball, { x: s * (m.pitch.hl - .5), y: 4, z, vx: s * 20, vy: 1, vz: 0, rest: false }); for (let i = 0; i < 12 && m.phase === 'play'; i++) m.step(); return m; };
  it('gives a goal between the tall posts and a behind outside them', () => { expect(over(0).score[0]).toMatchObject({ g: 1, p: 0 }); expect(over(6).score[0]).toMatchObject({ g: 0, p: 1 }); expect(over(-6).score[0]).toMatchObject({ g: 0, p: 1 }); });
  it('gives only a behind if a defender touched it on the way', () => { expect(over(0, 13, 19).score[0]).toMatchObject({ g: 0, p: 1 }); });
  it('is out on the full, a free to the other side, when a kick crosses the boundary in the air', () => { const m = over(14); expect(total(m.score[0])).toBe(0); expect(m.next).toMatchObject({ type: 'free', side: 1, note: 'Out on the full' }); });
  it('starts again in the middle after a goal, and from the goal square after a behind', () => { const g = over(0); expect(g.next).toBe('throwin'); expect(g.stop.kind).toBe('centre'); const b = over(6); expect(b.next).toMatchObject({ type: 'kickout', side: 1 }); });
  it('blows a man who runs more than fifteen metres without a bounce', () => { const m = make({ human: [true, false], manualSolo: true }); quiet(m); const p = m.pl[9]; Object.assign(p, { off: 0, x: -30, z: 0, face: 0 }); m.owner = 9; m.gotAt = m.tick; m.hs[0].active = 9; const d = m.dir[0]; p.x = -30 * d; for (let i = 0; i < 400 && m.phase === 'play'; i++) m.step([{ ...noInput(), x: d }, noInput()]); expect(m.next).toMatchObject({ side: 1, note: 'Running too far' }); });
  it('puts six men from each side inside each fifty at the centre ball-up', () => { const m = make(); for (const s of [0, 1]) for (const e of [-1, 1]) expect(m.pl.filter(p => p.side === s && m.pitch.hl - p.x * e < 50).length).toBe(6); });
});

describe('a whole match', () => {
  const play = (seed: number, o: Partial<MatchOpts> = {}, bot?: Bot) => { const m = make({ seed, ...o }), n: Partial<Record<EvType, number>> = {}, away: number[] = []; let seen = 0, t = 0, still = 0, longest = 0; while (m.phase !== 'full' && t++ < 200000) { m.step(bot ? [bot.read(m), noInput()] : undefined); if (m.phase === 'break' && m.pt > 1) m.resume(); if (m.phase === 'play' || m.phase === 'break') { longest = Math.max(longest, still); still = 0; } else still++; for (const e of m.evs) if (e.n > seen) { seen = e.n; n[e.type] = (n[e.type] ?? 0) + 1; } if (t % 60 === 0) for (const p of m.pl) if (p.off <= 0 && (!Number.isFinite(p.x + p.z) || m.outside(p.x, p.z, 6))) away.push(p.id); } return { m, n, away, longest, t }; };
  it('goes four quarters to the siren, with everything in it', () => { const n: Partial<Record<EvType, number>> = {}; for (const seed of [11, 12, 13, 14, 15]) { const { m, n: one, away, longest } = play(seed); for (const [k, v] of Object.entries(one)) n[k as EvType] = (n[k as EvType] ?? 0) + v; expect(m.phase).toBe('full'); expect(m.half).toBe(4); expect(away.length).toBe(0); expect(longest / 60).toBeLessThan(25); expect(m.pl.length).toBe(36); } /* a throw-in is rare enough that one short match may have none */ for (const k of ['goal', 'behind', 'mark', 'tap', 'spoil', 'held', 'boundary', 'ballup', 'hop', 'sub', 'foul'] as const) expect(n[k] ?? 0, k).toBeGreaterThan(0); });
  it('looks like the real thing in the numbers', () => { const K = { kicks: 0, hands: 0, marks: 0, goals: 0, behinds: 0, tackles: 0 }; for (const seed of [2, 3, 4, 5, 6, 7]) { const { m } = play(seed, { halfSecs: 420 }); for (const s of [0, 1]) { const q = m.stats[s]; K.kicks += q.kicks; K.hands += q.hands; K.marks += q.marks; K.tackles += q.tackles; K.goals += m.score[s].g; K.behinds += m.score[s].p; } } expect(K.hands / K.kicks).toBeGreaterThan(.45); expect(K.hands / K.kicks).toBeLessThan(1.1); expect(K.tackles / (K.kicks + K.hands)).toBeGreaterThan(.1); expect(K.tackles / (K.kicks + K.hands)).toBeLessThan(.23); expect(K.marks / K.kicks).toBeGreaterThan(.27); expect(K.marks / K.kicks).toBeLessThan(.55); expect(K.goals / (K.goals + K.behinds)).toBeGreaterThan(.42); expect(K.goals / (K.goals + K.behinds)).toBeLessThan(.72); }, 240000);
  it('can be played with two buttons', () => { const { m } = play(5, { human: [true, false], simple: [true, false], level: 'easy', halfSecs: 105 }, new Bot('newcomer', 0, 4)); expect(m.phase).toBe('full'); expect(m.stats[0].kicks + m.stats[0].hands).toBeGreaterThan(8); });
  it('travels to a friend\'s screen whole', () => { const m = make(); for (let i = 0; i < 900; i++) m.step(); const f = newFrame(18); capture(m, f, true); const g = decode(encode(f))!; expect(g.p.length).toBe(f.p.length); expect(Math.abs(g.p[35 * (f.p.length / 36)] - f.p[35 * (f.p.length / 36)])).toBeLessThan(.05); expect(g.m.stop?.kind).toBe(f.m.stop?.kind); });
});

describe('Aussie rules training', () => {
  it('can be passed drill by drill, by pressing what the card says', () => { for (const s of drillsFor('afl')) { let ok = false; for (let k = 0; k < 6 && !ok; k++) { const r = attempt(s, 'afl', 100 + k * 7, .04); expect(r.stuck, s.id).toBe(false); ok = r.passed; } expect(ok, s.id).toBe(true); } });
  it('is not passed by doing nothing, and explains every miss', () => { for (const s of drillsFor('afl')) { const r = attempt(s, 'afl', 5, 0, 'still'); expect(r.stuck, s.id).toBe(false); expect(r.passed, s.id).toBe(false); for (const n of r.notes) expect(n.length).toBeGreaterThan(5); } });
  it('never speaks of the other games', () => { for (const s of drillsFor('afl')) expect([s.name, s.goal(false, false), s.tip?.(false, false) ?? '', ...s.how(false, false).map(x => x[1])].join(' '), s.id).not.toMatch(/goalkeeper|solo|hop\b|hurl|puck|referee|over the bar|hand pass/i); });
});
it('has the computer\'s men tackling one another in an easy career match, though it is gentle with the person playing', () => {
  let n = 0; for (const seed of [3, 4]) {
    const m = startMatch({ code: 'afl', home: 'afl:geelong', away: 'afl:sydney', seed, halfSecs: 120, level: 'easy', human: [true, false], simple: [true, false], hero: { side: 0, name: '', slot: 11 }, wind: { x: 0, z: 0 }, wet: 0 } as unknown as Parameters<typeof startMatch>[0]);
    while (m.phase !== 'full') { if (m.phase === 'break') m.resume(); m.step([noInput(), noInput()]); } n += m.stats[0].tackles + m.stats[1].tackles;
  }
  expect(n).toBeGreaterThan(5);
}, 240000);
