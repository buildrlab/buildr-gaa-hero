import { outsideArc } from '../src/sim/pitch';
import { clubsFor } from '../src/data/clubs';
import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import { ACT, total, noInput, type MatchOpts, type Side } from '../src/sim/types';
import { capture, decode, encode, newFrame, PN } from '../src/game/frame';
import { teamsFor, panel, pickKits, colourGap } from '../src/data/teams';
import { GROUNDS } from '../src/data/grounds';
import { Bot, type BotKind } from '../tools/bots';
import { enlistAll } from '../src/game/custom';
enlistAll();
const opts = (o: Partial<MatchOpts> = {}): MatchOpts => ({ code: 'football', home: 'kerry', away: 'mayo', seed: 7, halfSecs: 90, level: 'medium', human: [false, false], wind: { x: 1, z: -1 }, wet: 0, extraTime: false, hawkeye: true, ...o });
const play = (m: Match, a?: Bot, b?: Bot, max = 900) => { let t = 0; const seen = new Set<string>(); while (m.phase !== 'full' && t++ < max * 60) { m.step([a ? a.read(m) : noInput(), b ? b.read(m) : noInput()]); if (m.phase === 'break') m.resume(); seen.add(m.phase); if (t % 30 === 0) { expect(Number.isFinite(m.ball.x + m.ball.y + m.ball.z)).toBe(true); for (const p of m.pl) if (p.off <= 0 && !(Math.abs(p.x) < 95 && Math.abs(p.z) < 65)) throw new Error(`player ${p.id} left the ground at ${p.x},${p.z} in ${m.phase}`); } } expect(m.phase).toBe('full'); return { secs: t / 60, seen }; };

describe('matches always finish', () => {
  for (const code of ['football', 'hurling'] as const) for (const kind of ['decent', 'random', 'still', 'masher'] as BotKind[]) it(`${code}, ${kind} player against the computer`, () => { for (let s = 0; s < 2; s++) { const m = new Match(opts({ code, home: 'galway', away: 'cork', seed: s + 1, human: [s === 0, s === 1] })); play(m, s === 0 ? new Bot(kind, 0, s) : undefined, s === 1 ? new Bot(kind, 1, s) : undefined); } });
  for (const kind of ['decent', 'random', 'still'] as BotKind[]) it(`compromise rules, ${kind} player against the computer`, () => { play(new Match(opts({ code: 'rules', home: 'ireland', away: 'australia', human: [true, false] })), new Bot(kind, 0, 3)); });
  it('two people on one screen', () => { play(new Match(opts({ human: [true, true] })), new Bot('decent', 0, 1), new Bot('random', 1, 2)); });
  it('extra time when level', () => { const m = new Match(opts({ extraTime: true, halfSecs: 20 })); m.score[0] = { g: 0, two: 0, p: 3 }; let halves = 0, t = 0; while (m.phase !== 'full' && t++ < 60 * 600) { m.step([noInput(), noInput()]); if (m.half === 2 && m.phase === 'play') m.score = [{ g: 0, two: 0, p: 3 }, { g: 0, two: 0, p: 3 }]; if (m.phase === 'break') { m.resume(); halves = m.half; } } expect(m.phase).toBe('full'); expect(halves).toBeGreaterThanOrEqual(2); });
});
describe('simple controls', () => {
  const run = (code: 'football' | 'hurling', simple: boolean, level: MatchOpts['level'] = 'easy') => { let won = 0, scored = 0; for (let s = 1; s <= 6; s++) { const m = new Match(opts({ code, level, seed: s, halfSecs: 120, human: [true, false], simple: [simple, false] })); play(m, new Bot('newcomer', 0, s)); if (total(m.score[0]) > total(m.score[1])) won++; if (total(m.score[0])) scored++; } return { won, scored }; };
  for (const code of ['football', 'hurling'] as const) it(`${code}: a newcomer with two buttons scores every time on easy and mostly wins`, () => { const r = run(code, true); expect(r.scored).toBeGreaterThanOrEqual(5); expect(r.won).toBeGreaterThanOrEqual(4); });
  it('advanced stays hard', () => { expect(run('football', true, 'advanced').won).toBeLessThanOrEqual(2); });
  it('one press passes and one press shoots', () => { for (const b of ['hand', 'shoot'] as const) { const m = new Match(opts({ human: [true, false], simple: [true, false] })); for (let i = 0; i < 240; i++) m.step([noInput(), noInput()]); let hit = false; for (let i = 0; i < 60 * 90 && !hit; i++) { const p = m.pl[m.hs[0].active], own = m.phase === 'play' && m.owner === p.id; const n = m.evs.length ? m.evs[m.evs.length - 1].n : 0; if (!own) { m.owner = m.phase === 'play' ? m.hs[0].active : m.owner; m.step([noInput(), noInput()]); continue; } p.x = m.dir[0] * 45; p.z = 0; for (let k = 0; k < 60; k++) m.step([k === 5 ? { ...noInput(), [b]: true } : noInput(), noInput()]); hit = m.evs.some(e => e.n > n && e.side === 0 && ['hand', 'kick', 'shot'].includes(e.type)); } expect(hit, b).toBe(true); } });
});
describe('the same start gives the same match', () => { it('repeats exactly', () => { const a = new Match(opts()), b = new Match(opts()); play(a); play(b); expect(b.score).toEqual(a.score); expect(b.stats).toEqual(a.stats); }); });
describe('scoring', () => {
  const put = (y: number, z: number, two: boolean, hawkeye = false, code: 'football' | 'hurling' = 'football') => { const m = new Match(opts({ hawkeye, code, home: 'galway', away: 'cork' })); for (let i = 0; i < 240; i++) m.step([noInput(), noInput()]); m.phase = 'play'; m.owner = -1; m.score = [{ g: 0, two: 0, p: 0 }, { g: 0, two: 0, p: 0 }]; const s = (m.dir[0] > 0 ? 0 : 1) as Side, by = s * 15 + 13; m.lastTouch = m.lastKick = by; m.shot = { by, side: s, two, low: false, t: 1, dist: 45, set: '' } as unknown as Match['shot']; m.outOfPlay(true, m.pitch.hl, y, z); return { m, s, n: total(m.score[s]) }; };
  it('one over the bar, two from outside the arc, three for a goal', () => { expect(put(5, 0, false).n).toBe(1); expect(put(5, 0, true).n).toBe(2); expect(put(1, 0, false).n).toBe(3); });
  it('nothing for a wide', () => { expect(put(5, 6, true).n).toBe(0); });
  it('Hawk-Eye decides the close ones by where the ball really went', () => { for (const [z, want] of [[3.2, 1], [3.3, 0]] as const) { const { m, s } = put(6, z, false, true); expect(m.phase).toBe('hawk'); expect(total(m.score[s])).toBe(0); for (let i = 0; i < 60 * 12 && m.phase === 'hawk'; i++) m.step([noInput(), noInput()]); expect(total(m.score[s])).toBe(want); } });
});
describe('players and grounds', () => {
  it('every county has fifteen different starters and some subs', () => { for (const code of ['football', 'hurling'] as const) for (const t of teamsFor(code)) { const P = panel(t.id, code); expect(P.starters.length, t.name).toBe(15); expect(new Set([...P.starters, ...P.subs]).size, t.name).toBe(P.starters.length + P.subs.length); expect(P.subs.length, t.name).toBeGreaterThan(0); expect(GROUNDS.some(g => g.id === t.ground), t.name).toBe(true); } });
  it('no two counties ever line out in jerseys that look alike', () => { const T = teamsFor('football'); for (const a of T) for (const b of T) if (a !== b) { const { home: x, away: y } = pickKits(a, b); expect(colourGap(x.a, y.a), `${a.name} v ${b.name}`).toBeGreaterThan(.3); } });
});
describe('the online picture', () => {
  it('comes out of the wire as it went in', () => { const m = new Match(opts()); for (let i = 0; i < 1500; i++) m.step([noInput(), noInput()]); const f = newFrame(); capture(m, f, true); f.evs = m.evs.slice(-10); const g = decode(encode(f))!; expect(g.m.score).toEqual(f.m.score); expect(g.m.phase).toBe(f.m.phase); for (let i = 0; i < 30; i++) expect(Math.abs(g.p[i * PN] - f.p[i * PN])).toBeLessThan(.02); });
  it('ignores rubbish', () => { expect(decode(new ArrayBuffer(3))).toBeNull(); expect(decode(new Uint8Array(400).fill(255).buffer)).toBeNull(); });
});

describe('a goalkeeper diving', () => {
  it('stands still until he has read the shot, then goes towards the ball and not past it', () => {
    for (const z of [-2.4, -.9, 1.2, 2.6]) {
      const m = new Match({ code: 'football', home: 'kerry', away: 'cork', seed: 5, halfSecs: 120, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: true }), k = m.pl[0]; m.phase = 'play'; k.z = 0; k.vz = 0; const from = k.z;
      m.ball.x = k.x + 6; m.ball.z = z; m.ball.vx = -20; m.ball.vz = 0; m.start(k, ACT.dive, { x: 0, y: 0, z: 0, dir: -Math.sign(z) }); m.shot = { side: 1, low: true } as unknown as Match['shot']; k.t = -.1; m.move(k, 1 / 60); expect(k.z).toBeCloseTo(from, 3);
      for (k.t = .01; k.t < .7; k.t += 1 / 60) m.move(k, 1 / 60); expect(Math.sign(k.z), `ball at ${z}`).toBe(Math.sign(z)); expect(Math.abs(k.z)).toBeLessThan(Math.abs(z) + .8);
    }
  });
});

describe('room at a dead ball', () => {
  it('sends the other side back 13 metres, or 20 from a free puck', () => {
    for (const code of ['football', 'hurling'] as const) { let n = 0, close = 0; for (let seed = 1; seed < 7; seed++) { const m = new Match(opts({ code, seed, halfSecs: 200 })); let was: { x: number; z: number; side: Side; type: string } | null = null, t = 0; while (m.phase !== 'full' && t++ < 60000) { const S = m.phase === 'set' ? m.set : null; if (was && !S && was.type === 'free') { n++; const w = was; if (m.pl.some(p => p.side !== w.side && p.slot > 0 && p.off <= 0 && Math.hypot(p.x - w.x, p.z - w.z) < (code === 'hurling' ? 18.5 : 11.5))) close++; } was = S ? { x: S.x, z: S.z, side: S.side, type: S.type } : null; m.step(); if (m.phase === 'break') m.resume(); } } expect(n, code).toBeGreaterThan(5); expect(close / n, code).toBeLessThan(.15); }
  });
});

describe('a substitution', () => {
  const until = (m: Match, ok: () => boolean) => { let n = 0; while (!ok() && n++ < 60000) m.step(); return ok(); };
  const start = () => new Match({ home: 'kerry', away: 'mayo', code: 'football', level: 'medium', seed: 8, halfSecs: 240, human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: true });
  it('asked for in open play waits until the ball is dead', () => {
    const m = start(); expect(until(m, () => m.phase === 'play' && m.owner >= 0)).toBe(true); const on = m.bench[0][3], slot = 10; expect(m.ask(0, slot, on)).toBe(true); expect(m.line[0][slot]).not.toBe(on); expect(m.asked).toHaveLength(1);
    expect(until(m, () => m.line[0][slot] === on)).toBe(true); expect(m.phase).not.toBe('play'); expect(m.asked).toHaveLength(0);
  });
  it('leaves a sideline cut within range to the specialist, who goes for a point', () => {
    const m = new Match({ code: 'hurling', home: 'cork', away: 'clare', seed: 5, halfSecs: 480, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false });
    let k = 0; while (m.phase !== 'play' && k++ < 6000) m.step();
    const cut = (back: number) => { m.award({ type: 'sideline', side: 0, x: m.dir[0] * (m.pitch.hl - back), z: m.pitch.hw + .3 }, 'Sideline ball', .7); k = 0; while (m.phase !== 'set' && k++ < 1200) m.step(); return m.set!; };
    const near = cut(25), best = Math.max(...m.pl.filter(p => p.side === 0 && p.off <= 0 && p.slot > 3).map(p => p.at.free));
    expect(near.shot).toBe(true); expect(m.pl[near.taker].at.free).toBeGreaterThan(best - .2);
    expect(cut(100).shot).toBe(false);
  });
  it('brings the new man on from the sideline, and never the man about to take the kick', () => {
    const m = start(); expect(until(m, () => m.phase === 'set' && m.set!.type !== 'penalty')).toBe(true); const taker = m.set!.taker, slot = [9, 10, 11].find(k => k !== taker)!; expect(m.sub(0, slot)).toBe(true); expect(m.pl[slot].z).toBeLessThan(-m.pitch.hw); for (let i = 0; i < 240; i++) m.step(); expect(m.pl[slot].z).toBeGreaterThan(-m.pitch.hw);
    const t = m.set?.taker ?? -1; if (t % 15 > 0 && m.phase === 'set') { const z = m.pl[t].z; m.sub(t < 15 ? 0 : 1, t % 15); expect(Math.abs(m.pl[t].z - z)).toBeLessThan(.5); }
  });
});

describe('a weaker county', () => {
  const game = (home: string, away: string, seed = 8) => new Match({ home, away, code: 'football', level: 'hard', seed, halfSecs: 300, human: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false });
  it('judges a chance by its own standard, not by a top county’s', () => {
    const top = game('kerry', 'mayo').bar(0), low = game('leitrim', 'carlow').bar(0); expect(top).toBeGreaterThan(.95); expect(low).toBeLessThan(.85); expect(low).toBeGreaterThan(.65);
  });
  it('shoots for points instead of working everything in to the goal', () => {
    let shots = 0, tries = 0; for (const seed of [500, 501, 502, 503]) { const m = game('leitrim', 'carlow', seed); let n = 0; while (m.phase !== 'full' && n++ < 90000) { m.step(); if (m.phase === 'break') m.resume(); } for (const s of m.stats) { shots += s.shots; tries += s.goalTry; } }
    expect(shots / 4).toBeGreaterThan(10.5); expect(tries / shots).toBeLessThan(.2);
  }, 240000);
});

describe('a hand pass', () => {
  it('to a man on his own is hardly ever lost', () => {
    let all = 0, lost = 0; for (const seed of [700, 701, 702]) {
      const m = new Match({ home: 'kerry', away: 'armagh', code: 'football', level: 'hard', seed, halfSecs: 300, human: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false }); let n = 0, seen = 0, by = -1;
      while (m.phase !== 'full' && n++ < 90000) {
        m.step(); if (m.phase === 'break') m.resume(); if (by >= 0 && m.owner >= 0) { all++; if (m.pl[m.owner].side !== by) lost++; by = -1; }
        for (const e of m.evs) if (e.n > seen) { seen = e.n; if (e.type === 'whistle') by = -1; if (e.type === 'hand' && m.phase === 'play' && !m.shot && m.intended >= 0) { const q = m.pl[m.intended]; by = m.pl.some(x => x.side !== q.side && x.off <= 0 && Math.hypot(x.x - q.x, x.z - q.z) < 3) ? -1 : e.side; } }
      }
    }
    expect(all).toBeGreaterThan(200); expect(lost / all).toBeLessThan(.085);
  }, 240000);
});
it('lets a kicker who starts outside the arc strike the ball from outside it', () => {
  let two = 0, n = 0; for (let k = 0; k < 40; k++) {
    const m = new Match(opts({ seed: k + 1 })); while (m.phase !== 'play' || m.owner < 0) m.step();
    for (const q of m.pl) { q.x = -30 * m.dir[0]; q.z = 30; q.vx = q.vz = 0; q.act = 0; }
    const p = m.pl[13], s = m.dir[0], d = 40.1 + (k % 8) * .2; p.x = (m.pitch.hl - d) * s; p.z = 0; p.vx = 5 * s; p.face = s > 0 ? 0 : Math.PI; p.stun = 0; m.owner = p.id; m.shoot(p); let t = 0; while (!m.shot && t++ < 120) m.step(); if (m.shot) { n++; if (m.shot.two) two++; }
  }
  expect(n).toBeGreaterThan(30); expect(two).toBe(n);
});

describe('hurling rule 5.45: stopping a goal chance with a foul', () => {
  /** A man with the ball and only the goalkeeper in front of him, dragged down from behind. */
  const drag = (o: { code?: 'football' | 'hurling'; home?: string; away?: string; out?: number; cover?: number }) => {
    const m = new Match({ code: o.code ?? 'hurling', home: o.home ?? 'cork', away: o.away ?? 'clare', seed: 3, halfSecs: 300, level: 'medium', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }); while (m.phase !== 'play') m.step();
    const s = m.dir[0], c = m.pl[13], d = m.pl[18]; for (const p of m.pl) if (p.side === 1 && p.slot) p.x = -s * 20; c.x = s * (m.pitch.hl - (o.out ?? 16)); c.z = 2; d.x = c.x - s; d.z = 2; for (let i = 0; i < (o.cover ?? 0); i++) { m.pl[21 + i].x = s * (m.pitch.hl - 8); m.pl[21 + i].z = i; } m.foul(d, c, 'pull'); return { m, d, set: m.next as { type: string } };
  };
  it('is a penalty, a black card and ten minutes off between counties', () => { const { m, d, set } = drag({}); expect(set.type).toBe('penalty'); expect(m.cards.at(-1)!.kind).toBe('black'); expect(d.off).toBeGreaterThan(0); expect(d.off).toBeLessThan(Infinity); });
  it('sends off a man who already had a yellow', () => { const { d } = drag({}); expect(d.off).not.toBe(Infinity); const m = drag({}).m; const c = m.pl[13], e = m.pl[19]; e.yellow = 1; e.x = c.x - m.dir[0]; e.z = c.z; m.foul(e, c, 'pull'); expect(e.off).toBe(Infinity); });
  it('is only a free further out, or with men back, or in a club match', () => { expect(drag({ out: 45 }).set.type).toBe('free'); expect(drag({ cover: 3 }).set.type).toBe('free'); const C = clubsFor('hurling', 'cork'); expect(drag({ home: C[0].id, away: C[1].id }).set.type).toBe('free'); });
});

describe('the football league of 2027 tries out new rules', () => {
  const start = (trial2027: boolean) => { const m = new Match({ code: 'football', home: 'kerry', away: 'mayo', seed: 3, halfSecs: 300, level: 'medium', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false, trial2027 }); while (m.phase !== 'play') m.step(); return m; };
  it('runs the arc out to the end line, so a kick from near the corner is worth two', () => { for (const t of [true, false]) { const m = start(t), x = m.pitch.hl - 8; expect(outsideArc(m.pitch, x, 42, 1)).toBe(t); expect(outsideArc(m.pitch, x, 30, 1)).toBe(false); expect(outsideArc(m.pitch, m.pitch.hl - 41, 0, 1)).toBe(true); } });
  it('makes a rough foul that stops a goal chance a penalty and a black card', () => {
    const push = (trial: boolean, cover = 0) => { const m = start(trial), s = m.dir[0], c = m.pl[13], d = m.pl[18]; for (const p of m.pl) if (p.side === 1 && p.slot) p.x = -s * 20; c.x = s * (m.pitch.hl - 16); c.z = 2; d.x = c.x - s; d.z = 2; for (let i = 0; i < cover; i++) { m.pl[21 + i].x = s * (m.pitch.hl - 8); m.pl[21 + i].z = i; } m.foul(d, c, 'push'); return { type: (m.next as { type: string } | null)?.type, off: d.off }; };
    expect(push(true).type).toBe('penalty'); expect(push(true).off).toBeGreaterThan(0); expect(push(false).type).not.toBe('penalty'); expect(push(true, 3).type).not.toBe('penalty');
  });
});
