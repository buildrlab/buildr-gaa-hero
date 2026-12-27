// Faults found by playing, kept from coming back.
import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import { ACT, leadOf, noInput, penGoals, type MatchOpts } from '../src/sim/types';
import { capture, decode, encode, newFrame } from '../src/game/frame';
import { Bot } from '../tools/bots';
const opts = (o: Partial<MatchOpts>): MatchOpts => ({ code: 'football', home: 'kerry', away: 'mayo', seed: 5, halfSecs: 240, level: 'medium', human: [false, false], wind: { x: 0, z: 1 }, wet: 0, extraTime: false, hawkeye: true, ...o });
const play = (m: Match, bot?: Bot) => { let t = 0; while (m.phase !== 'full' && t++ < 90000) { if (bot) m.step([bot.read(m), m.inputs[1]]); else m.step(); if (m.phase === 'break') m.resume(); } return m; };

describe('found by playing', () => {
  it('spreads the scores round the team', () => { const by = new Map<string, number>(); let all = 0; for (let g = 0; g < 5; g++) for (const q of play(new Match(opts({ seed: 20 + g, home: ['kerry', 'dublin', 'cork', 'tyrone', 'galway'][g] }))).scorers) { all++; by.set(g + q.p, (by.get(g + q.p) ?? 0) + 1); } expect(all).toBeGreaterThan(25); expect(by.size).toBeGreaterThan(14); });
  it('gives a person a fair share of their own puck-outs', () => { let won = 0, n = 0; for (let g = 0; g < 14; g++) { const m = play(new Match(opts({ code: 'hurling', home: 'limerick', away: 'clare', seed: 9 + g * 5, human: [true, false] })), new Bot('decent', 0, g + 1)); won += m.stats[0].koWon; n += m.stats[0].koAll; } expect(n).toBeGreaterThan(20); expect(won / n).toBeGreaterThan(.25); });
  it('keeps setting up frees in practice, with no clock', () => { for (const code of ['football', 'hurling'] as const) { const m = new Match(opts({ code, home: 'cork', away: 'clare', human: [true, false], practice: true })), b = new Bot('decent', 0, 2); for (let t = 0; t < 60 * 90; t++) m.step([b.read(m), m.inputs[1]]); expect(m.stats[0].shots).toBeGreaterThan(5); expect(m.clock).toBe(0); expect(m.stats[1].shots).toBe(0); } });
  it('brings the winners to their captain', () => { let m = play(new Match(opts({ seed: 31 }))); for (let g = 0; m.score[0].p + m.score[0].g * 3 + m.score[0].two * 2 === m.score[1].p + m.score[1].g * 3 + m.score[1].two * 2 && g < 5; g++) m = play(new Match(opts({ seed: 40 + g }))); for (let i = 0; i < 60 * 14; i++) m.step(); const near = [0, 15].map(s => m.pl.filter(p => p.id >= s && p.id < s + 15 && m.dist(p, m.pl[s + 8]) < 5).length); expect(Math.max(...near)).toBeGreaterThan(10); });
});

describe('penalties', () => {
  const level = (o: Partial<MatchOpts>) => { const m = new Match(opts({ halfSecs: 20, extraTime: true, ...o })); let t = 0; while (m.phase !== 'full' && t++ < 60 * 600) { if (!m.pens) m.score = [{ g: 0, two: 0, p: 5 }, { g: 0, two: 0, p: 5 }]; m.step(); if (m.phase === 'break') m.resume(); } return m; };
  it('settle a match still level after extra time, in both codes', () => {
    let made = 0, all = 0; for (const code of ['football', 'hurling'] as const) for (let seed = 1; seed < 7; seed++) { const m = level({ code, seed, home: 'cork', away: 'clare' }), [a, b] = penGoals(m.pens!); expect(m.phase).toBe('full'); expect(a).not.toBe(b); expect(Math.abs(m.pens!.log[0].length - m.pens!.log[1].length)).toBeLessThan(2); expect(m.score).toEqual([{ g: 0, two: 0, p: 5 }, { g: 0, two: 0, p: 5 }]); expect(Math.sign(leadOf(m))).toBe(Math.sign(a - b)); made += a + b; all += m.pens!.log[0].length + m.pens!.log[1].length; }
    expect(made / all).toBeGreaterThan(.45); expect(made / all).toBeLessThan(.92);
  });
});

describe('a friend online', () => {
  it('sees the shoot-out exactly as the host does', () => { const m = new Match(opts({ seed: 3, extraTime: true })); m.half = 4; m.startPens(); for (let i = 0; i < 60 * 40; i++) m.step(); const f = capture(m, newFrame(), true), g = decode(encode(f))!; expect(m.pens!.log[0].length + m.pens!.log[1].length).toBeGreaterThan(1); expect(g.m.pens).toEqual(m.pens); expect(g.p[0]).toBeCloseTo(m.pl[0].x, 1); });
  it('can pick the side to dive for a penalty', () => { for (const z of [1, -1]) { const m = new Match(opts({ seed: 3, extraTime: true, human: [false, true] })); m.half = 4; m.startPens(); m.pens!.turn = 0; let dir = 0; for (let i = 0; i < 60 * 25 && !dir; i++) { m.step([m.inputs[0], { ...noInput(), z }]); if (m.pens!.turn === 0 && m.pl[15].act === ACT.dive) dir = m.pl[15].arg!.dir!; } expect(dir).toBe(z); } });
});

it('keeps a button pressed just before the catch', () => {
  let caught = 0, passed = 0; for (let seed = 0; seed < 42; seed++) { const m = new Match({ code: 'football', home: 'cork', away: 'clare', seed, halfSecs: 240, level: 'medium', human: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }), bot = new Bot('decent', 0, seed); let who = -1, at = 0, got = 0;
    for (let t = 0; t < 60 * 90 && m.phase !== 'break'; t++) { let i = bot.read(m); if (who < 0 && m.phase === 'play' && m.owner < 0 && m.intended >= 0 && m.intended < 15 && m.flight > .15) { who = m.intended; at = t; got = 0; } if (who >= 0) { i = noInput(); i.hand = t - at < 4; if (!got && m.owner === who) { got = t; if (t - at < 30) caught++; } if (got && m.owner !== who) { if (got - at < 30 && t - got < 30) passed++; who = -1; } else if (t - at > 80 || m.phase !== 'play') who = -1; } m.step([i, noInput()]); } }
  expect(caught).toBeGreaterThan(24); expect(passed / caught).toBeGreaterThan(.5);
});

it('lets a person pull on a loose ball in hurling, and never in football', () => {
  const count = (code: 'hurling' | 'football') => { let n = 0, off = 0; for (let seed = 0; seed < 14; seed++) { const m = new Match({ code, home: 'cork', away: 'clare', seed, halfSecs: 200, level: 'medium', human: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }), bot = new Bot('decent', 0, seed); for (let t = 0; t < 60 * 120 && m.phase !== 'break'; t++) { const i = bot.read(m); if (m.phase === 'play' && m.owner < 0 && m.intended < 0 && m.ball.y < .7) { i.kick = true; i.x = m.dir[0]; i.z = 0; } const e = m.evN; m.step([i, noInput()]); for (const v of m.evs) if (v.n > e && v.type === 'strike' && v.s === 'pull' && v.side === 0 && m.isHuman(v.p)) { n++; const clash = m.evs.some(w => w.n > e && w.type === 'strike' && w.side === 1); if (!clash && m.ball.vx * m.dir[0] < 8) off++; /* two men pulling at the same instant, as at a throw-in, is a clash */ } } } return [n, off]; };
  const [n, off] = count('hurling'); expect(n).toBeGreaterThan(3); expect(off).toBeLessThanOrEqual(n * .2); expect(count('football')[0]).toBe(0);
});

it('lets a hurler hook a man from behind, but not a footballer', () => {
  const tries = (code: 'hurling' | 'football') => { let n = 0; for (let seed = 0; seed < 40; seed++) { const m = new Match(opts({ code, home: 'cork', away: 'clare', seed })); for (let t = 0; t < 4000 && (m.phase !== 'play' || m.owner < 0 || m.owner === 0 || m.owner === 15 || m.busy(m.pl[m.owner])); t++) m.step(); const c = m.pl[m.owner], d = m.pl.find(p => p.side !== c.side && p.slot === 6)!; for (const q of m.pl) if (q.side !== c.side && q !== d) q.x = -m.dir[c.side] * 60; c.x = c.z = c.vx = c.vz = 0; m.shoot(c); const a = Math.atan2(c.arg!.z, c.arg!.x); c.face = a; d.act = 0; d.cool = d.stun = d.vx = d.vz = 0; d.x = -Math.cos(a) * 1.2; d.z = -Math.sin(a) * 1.2; m.block(d); const e = m.evN; for (let t = 0; t < 30; t++) m.step(); if (m.evs.some(v => v.n > e && v.type === 'block' && v.s === 'hook')) n++; } return n; };
  const n = tries('hurling'); expect(n).toBeGreaterThan(8); expect(n).toBeLessThan(38); expect(tries('football')).toBe(0);
});

it('sends a pass pressed while landing to the man he pointed at then, wherever he is running by the time he lands', () => {
  let asked = 0, went = 0; for (const code of ['football', 'hurling'] as const) for (let seed = 0; seed < 60; seed++) { const m = new Match({ code, home: 'cork', away: 'clare', seed, halfSecs: 240, level: 'medium', human: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }), bot = new Bot('decent', 0, seed); while (m.phase !== 'play' || m.owner < 0 || m.owner >= m.n || m.pl[m.owner].act || m.gk(m.pl[m.owner])) { m.step([bot.read(m), noInput()]); if (m.tick > 6000) break; }
    const p = m.pl[m.owner]; if (!p || p.side !== 0) continue; const q = m.pl.slice(1, m.n).filter(t => t !== p && t.off <= 0 && m.dist(t, p) > 6 && m.dist(t, p) < 15)[0]; if (!q) continue; m.start(p, ACT.jump); p.t = .5; asked++; const a = Math.atan2(q.z - p.z, q.x - p.x); m.step([{ ...noInput(), x: Math.cos(a), z: Math.sin(a), hand: true }, noInput()]); for (let t = 0; t < 30 && p.act !== ACT.hand; t++) m.step([{ ...noInput(), x: -Math.cos(a), z: -Math.sin(a) }, noInput()]);
    if (p.act === ACT.hand && p.arg && Math.cos(Math.atan2(p.arg.z - p.z, p.arg.x - p.x) - a) > .6) went++; }
  expect(asked).toBeGreaterThan(15); expect(went / asked).toBeGreaterThan(.8);
});

describe('the computer defending against a person', () => {
  const at = (level: 'medium' | 'advanced', human: [boolean, boolean], code: 'football' | 'hurling' = 'football') => new Match({ code, home: 'kerry', away: 'clare', seed: 4, halfSecs: 240, level, human, wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false });
  it('goes for the ball oftener than it wins it, so that he feels a man on him and wins frees', () => {
    for (const code of ['football', 'hurling'] as const) { const m = at('medium', [true, false], code); expect(m.nerve(1)).toBeGreaterThan(2); expect(m.nerve(0)).toBe(1); expect(m.nerve(1) * m.skill[1].tackle).toBeCloseTo(2.2); }
    expect(at('advanced', [true, false]).nerve(1)).toBeLessThan(at('medium', [true, false]).nerve(1));
  });
  it('changes nothing between two people or two computer teams', () => { for (const h of [[true, true], [false, false]] as [boolean, boolean][]) for (const s of [0, 1]) expect(at('medium', h).nerve(s)).toBe(1); });
});

describe('a missed tackle', () => {
  for (const code of ['football', 'hurling'] as const) it(`leaves your man near enough to go again: ${code}`, () => {
    let far = 0, n = 0;
    for (let k = 0; k < 30 && n < 60; k++) {
      const m = new Match({ code, home: k % 2 ? 'cork' : 'galway', away: k % 2 ? 'galway' : 'cork', seed: k + 1, halfSecs: 180, level: 'medium', human: [true, false], simple: [true, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false }), b = new Bot('newcomer', 0, k + 3);
      let T: { me: number; him: number; t: number } | null = null, was = 0;
      for (let t = 0; t < 60000 && m.phase !== 'full'; t++) {
        if (m.phase === 'break') { m.resume(); continue; } m.step([b.read(m), noInput()]); const A = m.pl[m.hs[0].active], o = m.owner >= 0 ? m.pl[m.owner] : null;
        if (A.act === ACT.tackle && was !== ACT.tackle && o?.side === 1) T = { me: A.id, him: o.id, t: 0 };
        was = A.act; if (T && (m.phase !== 'play' || m.owner !== T.him)) T = null; if (T && ++T.t === 60) { far += m.dist(m.pl[T.me], m.pl[T.him]); n++; T = null; }
      }
    }
    expect(n).toBeGreaterThan(40); expect(far / n).toBeLessThan(2.5); // it was 2.9 m, and he never got back
  }, 120000);
});

describe('blocking a kick', () => {
  const rate = (level: 'medium' | 'advanced') => { let n = 0, blocked = 0; for (let k = 0; k < 4; k++) { const m = new Match(opts({ seed: k + 1, level, human: [true, false], simple: [true, false] })); let T = 0, him = -1;
    for (let t = 0; t < 40000 && m.phase !== 'full'; t++) { if (m.phase === 'break') { m.resume(); continue; } const o = m.owner >= 0 ? m.pl[m.owner] : null, d = m.pl[m.hs[0].active];
      if (!T && m.phase === 'play' && o?.side === 1 && o.arg && (o.act === ACT.kick || o.act === ACT.shoot) && d.slot) { T = 1; him = o.id; }
      if (T) { const c = m.pl[him], g = c.arg; if (T < 9 && g) { const a = Math.atan2(g.z - c.z, g.x - c.x) + 1; d.x = c.x + Math.cos(a) * 1.2; d.z = c.z + Math.sin(a) * 1.2; d.stun = d.cool = 0; } if (T === 8) m.block(d); } // beside him, not straight in front
      const was = m.evN; m.step([noInput(), noInput()]); if (T && m.evs.some(e => e.n > was && e.type === 'block')) { blocked++; n++; T = 0; } else if (T && ++T > 60) { n++; T = 0; } } } return { n, r: blocked / n }; };
  it('works from beside the kicker, and less often against the best', () => { const a = rate('medium'), b = rate('advanced'); expect(a.n).toBeGreaterThan(60); expect(a.r).toBeGreaterThan(.2); expect(b.r).toBeLessThan(a.r); }, 120000);
});

describe('a high ball', () => {
  const won = (press: boolean) => { let n = 0, got = 0; for (let k = 0; k < 14; k++) { const m = new Match(opts({ code: 'hurling', home: k % 2 ? 'galway' : 'tipperary', away: k % 2 ? 'tipperary' : 'galway', seed: k + 1, halfSecs: 180, human: [true, false], simple: [true, false] })), b = new Bot('newcomer', 0, k + 3); let T: { id: number; t: number; hold: number } | null = null;
    for (let t = 0; t < 60000 && m.phase !== 'full'; t++) { if (m.phase === 'break') { m.resume(); continue; } const i = b.read(m), me = m.pl[m.hs[0].active], q = m.phase === 'play' && m.owner < 0 ? m.path.find(q => q.y < 2.2 && q.t > .1) : undefined, left = q ? q.t - Math.min(6, m.pathAge) / 60 : -1;
      if (!T && q && m.ball.y > 3.2 && left < .9 && me.slot && !m.shot && Math.hypot(me.x - q.x, me.z - q.z) < 3 && m.pl.some(p => p.side === 1 && p.off <= 0 && Math.hypot(p.x - q.x, p.z - q.z) < 2.6)) T = { id: me.id, t: 0, hold: -1 };
      if (T) { i.shoot = i.act = i.hand = i.low = i.kick = false; if (press && T.hold < 0 && left > 0 && left <= .52) T.hold = 5; if (T.hold > 0) { T.hold--; i.shoot = true; } } m.step([i, noInput()]);
      if (T && m.phase !== 'play') T = null; else if (T && (m.owner >= 0 || ++T.t > 100)) { n++; if (m.owner === T.id) got++; T = null; } } } return { n, r: got / n }; };
  it('goes far more often to the man who jumps at the right moment', () => { const yes = won(true), no = won(false); expect(yes.n).toBeGreaterThan(150); expect(yes.r).toBeGreaterThan(no.r + .12); }, 180000);
});
describe('a sidestep on Advanced', () => {
  const past = (at: number) => { let got = 0; const m = new Match(opts({ code: 'football', home: 'galway', away: 'mayo', level: 'advanced', seed: 7, halfSecs: 99999, human: [true, false], simple: [false, false] })); let read = 0;
    for (let i = 0; i < 700; i++) m.step([noInput(), noInput()]);
    for (let g = 0; g < 160; g++) { for (let i = 0; i < 1500 && m.phase !== 'play'; i++) { m.step([noInput(), noInput()]); if (m.phase === 'break') m.resume(); }
      const p = m.pl[8 + g % 7], d = m.pl[m.n + 2 + g % 5], D = m.dir[0], x = D * 5, z = (g % 5 - 2) * 6; m.set = null; m.shot = null; m.adv = null;
      for (const q of m.pl) if (q.slot && q !== p && q !== d) { const own = q.side === 0, back = q.slot < 7; q.x = D * (own ? back ? -30 : 2 : back ? 58 : -20); q.z = own || !back ? (q.slot - 7) * 4 + (q.slot > 7 ? 14 : -14) : (q.slot % 2 ? 1 : -1) * 38; q.act = 0; }
      for (const q of [p, d]) { q.act = q.stun = q.cool = q.off = q.noTouch = 0; q.stam = .9; q.step = q.stepT = 0; } p.x = x; p.z = z; p.face = Math.atan2(0, D); p.vx = D * 6; p.vz = 0; d.x = x + D * 9; d.z = z + (g % 3 - 1) * .6; d.vx = d.vz = 0; d.face = Math.atan2(0, -D); m.give(p); m.hs[0].active = p.id;
      let done = false, hold = 0, told = false;
      for (let i = 0; i < 150; i++) { const k = noInput(), o = m.dist(p, d); k.x = D; k.sprint = true; if (!done && o < at) { done = true; hold = 4; } if (hold-- > 0) k.act = true; m.step([k, noInput()]); if (m.hs[0].tackle === 7) told = true; if (m.phase !== 'play' || m.owner !== p.id) break; if ((p.x - d.x) * D > 1.5 && o > 1.6) { got++; break; } }
      if (told) read++; }
    return { r: got / 160, read }; };
  it('works best a couple of metres away, and is read when it comes too soon', () => { const good = past(2), soon = past(3); expect(good.r).toBeGreaterThan(.65); expect(soon.r).toBeLessThan(good.r - .05); expect(soon.read).toBeGreaterThan(40); expect(good.read).toBe(0); }, 60000);
});
describe('a long run with the ball', () => {
  // he runs straight at goal from the middle, and his marker is left behind him
  const run = (level: 'easy' | 'advanced') => { let second = 0, n = 0; const m = new Match(opts({ code: 'football', home: 'galway', away: 'mayo', level, seed: 3, halfSecs: 99999, human: [true, false], simple: [false, false] })); for (let i = 0; i < 700; i++) m.step([noInput(), noInput()]);
    for (let g = 0; g < 40; g++) { for (let i = 0; i < 1500 && m.phase !== 'play'; i++) { m.step([noInput(), noInput()]); if (m.phase === 'break') m.resume(); }
      const D = m.dir[0], p = m.pl[8 + g % 2]; m.set = null; m.shot = null; m.adv = null; p.x = D * 8; p.z = (g % 5 - 2) * 5; p.vx = D * 6; p.vz = 0; p.act = p.stun = p.off = 0; p.stam = .9; m.give(p); m.hs[0].active = p.id; let at = 99;
      for (let i = 0; i < 180 && m.phase === 'play' && m.owner === p.id; i++) { const k = noInput(); k.x = D; k.sprint = true; m.step([k, noInput()]); if (i > 90) { const d = m.pl.filter(q => q.side === 1 && q.off <= 0).map(q => m.dist(q, p)).sort((a, b) => a - b); at = Math.min(at, d[1]); } }
      if (at < 99) { n++; if (at < 4) second++; } for (let i = 0; i < 90; i++) m.step([noInput(), noInput()]); }
    return { n, r: second / Math.max(1, n) }; };
  it('is met by a second man on Advanced, and seldom on Easy', () => { const hard = run('advanced'), easy = run('easy'); expect(hard.n).toBeGreaterThan(15); expect(hard.r).toBeGreaterThan(easy.r + .2); }, 90000);
});
describe('the man left free when a second defender steps out', () => {
  it('runs into the space instead of standing where he was', () => {
    let steps = 0, ran = 0; const m = new Match(opts({ code: 'football', home: 'galway', away: 'mayo', level: 'advanced', seed: 5, halfSecs: 99999, human: [true, false], simple: [false, false] })); for (let i = 0; i < 700; i++) m.step([noInput(), noInput()]);
    for (let g = 0; g < 30; g++) { for (let i = 0; i < 1500 && m.phase !== 'play'; i++) { m.step([noInput(), noInput()]); if (m.phase === 'break') m.resume(); }
      const D = m.dir[0], p = m.pl[8 + g % 2]; m.set = null; m.shot = null; m.adv = null; p.x = D * 8; p.z = (g % 5 - 2) * 5; p.vx = D * 6; p.vz = 0; p.act = p.stun = p.off = 0; p.stam = .9; m.give(p); m.hs[0].active = p.id; let done = false;
      for (let i = 0; i < 220 && m.phase === 'play' && m.owner === p.id && !done; i++) { const k = noInput(); k.x = D; k.sprint = true; m.step([k, noInput()]); const met = m.pl.filter(q => q.side === 1 && m.dist(q, p) < 5 && m.gd(0, q.x, q.z) < m.gd(0, p.x, p.z)); if (i > 60 && met.length) { done = true; steps++; const near = m.pl.filter(q => q.side === 0 && q !== p && q.slot && m.dist(q, met[0]) < 16); if (near.some(q => q.run?.kind === 'cut' && Math.hypot(q.vx, q.vz) > 3)) ran++; } }
      for (let i = 0; i < 90; i++) m.step([noInput(), noInput()]); }
    expect(steps).toBeGreaterThan(12); expect(ran / steps).toBeGreaterThan(.5); }, 60000);
});
