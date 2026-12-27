// Faults found by playing, kept from coming back.
import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import { ACT, leadOf, noInput, penGoals, type MatchOpts } from '../src/sim/types';
import { capture, decode, encode, newFrame } from '../src/game/frame';
import { Bot } from '../tools/bots';
const opts = (o: Partial<MatchOpts>): MatchOpts => ({ code: 'football', home: 'kerry', away: 'mayo', seed: 5, halfSecs: 240, level: 'medium', human: [false, false], wind: { x: 0, z: 1 }, wet: 0, extraTime: false, hawkeye: true, ...o });
const play = (m: Match, bot?: Bot) => { let t = 0; while (m.phase !== 'full' && t++ < 90000) { if (bot) m.step([bot.read(m), m.inputs[1]]); else m.step(); if (m.phase === 'break') m.resume(); } return m; };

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
  it('works best a couple of metres away, and is read when it comes too soon', () => { const good = past(2), soon = past(3); expect(good.r).toBeGreaterThan(.65); expect(soon.r).toBeLessThan(good.r - .05); expect(soon.read).toBeGreaterThan(40); expect(good.read).toBe(0); }, 240000);
});
describe('a long run with the ball', () => {
  // he runs straight at goal from the middle, and his marker is left behind him
  const run = (level: 'easy' | 'advanced') => { let second = 0, n = 0; const m = new Match(opts({ code: 'football', home: 'galway', away: 'mayo', level, seed: 3, halfSecs: 99999, human: [true, false], simple: [false, false] })); for (let i = 0; i < 700; i++) m.step([noInput(), noInput()]);
    for (let g = 0; g < 40; g++) { for (let i = 0; i < 1500 && m.phase !== 'play'; i++) { m.step([noInput(), noInput()]); if (m.phase === 'break') m.resume(); }
      const D = m.dir[0], p = m.pl[8 + g % 2]; m.set = null; m.shot = null; m.adv = null; p.x = D * 8; p.z = (g % 5 - 2) * 5; p.vx = D * 6; p.vz = 0; p.act = p.stun = p.off = 0; p.stam = .9; m.give(p); m.hs[0].active = p.id; let at = 99;
      for (let i = 0; i < 180 && m.phase === 'play' && m.owner === p.id; i++) { const k = noInput(); k.x = D; k.sprint = true; m.step([k, noInput()]); if (i > 90) { const d = m.pl.filter(q => q.side === 1 && q.off <= 0).map(q => m.dist(q, p)).sort((a, b) => a - b); at = Math.min(at, d[1]); } }
      if (at < 99) { n++; if (at < 4) second++; } for (let i = 0; i < 90; i++) m.step([noInput(), noInput()]); }
    return { n, r: second / Math.max(1, n) }; };
  it('is met by a second man on Advanced, and seldom on Easy', () => { const hard = run('advanced'), easy = run('easy'); expect(hard.n).toBeGreaterThan(15); expect(hard.r).toBeGreaterThan(easy.r + .2); }, 240000);
});
describe('the man left free when a second defender steps out', () => {
  it('runs into the space instead of standing where he was', () => {
    let steps = 0, ran = 0; const m = new Match(opts({ code: 'football', home: 'galway', away: 'mayo', level: 'advanced', seed: 5, halfSecs: 99999, human: [true, false], simple: [false, false] })); for (let i = 0; i < 700; i++) m.step([noInput(), noInput()]);
    for (let g = 0; g < 30; g++) { for (let i = 0; i < 1500 && m.phase !== 'play'; i++) { m.step([noInput(), noInput()]); if (m.phase === 'break') m.resume(); }
      const D = m.dir[0], p = m.pl[8 + g % 2]; m.set = null; m.shot = null; m.adv = null; p.x = D * 8; p.z = (g % 5 - 2) * 5; p.vx = D * 6; p.vz = 0; p.act = p.stun = p.off = 0; p.stam = .9; m.give(p); m.hs[0].active = p.id; let done = false;
      for (let i = 0; i < 220 && m.phase === 'play' && m.owner === p.id && !done; i++) { const k = noInput(); k.x = D; k.sprint = true; m.step([k, noInput()]); const met = m.pl.filter(q => q.side === 1 && m.dist(q, p) < 5 && m.gd(0, q.x, q.z) < m.gd(0, p.x, p.z)); if (i > 60 && met.length) { done = true; steps++; const near = m.pl.filter(q => q.side === 0 && q !== p && q.slot && m.dist(q, met[0]) < 16); if (near.some(q => q.run?.kind === 'cut' && Math.hypot(q.vx, q.vz) > 3)) ran++; } }
      for (let i = 0; i < 90; i++) m.step([noInput(), noInput()]); }
    expect(steps).toBeGreaterThan(12); expect(ran / steps).toBeGreaterThan(.5); }, 240000);
});
