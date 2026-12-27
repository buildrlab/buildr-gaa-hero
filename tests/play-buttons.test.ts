// Faults found by playing, kept from coming back.
import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import { ACT, leadOf, noInput, penGoals, type MatchOpts } from '../src/sim/types';
import { capture, decode, encode, newFrame } from '../src/game/frame';
import { Bot } from '../tools/bots';
const opts = (o: Partial<MatchOpts>): MatchOpts => ({ code: 'football', home: 'kerry', away: 'mayo', seed: 5, halfSecs: 240, level: 'medium', human: [false, false], wind: { x: 0, z: 1 }, wet: 0, extraTime: false, hawkeye: true, ...o });
const play = (m: Match, bot?: Bot) => { let t = 0; while (m.phase !== 'full' && t++ < 90000) { if (bot) m.step([bot.read(m), m.inputs[1]]); else m.step(); if (m.phase === 'break') m.resume(); } return m; };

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

it('goes up for a high ball whichever of the shooting buttons is pressed', () => {
  for (const button of ['shoot', 'low', 'act'] as const) { const m = new Match(opts({ human: [true, false], simple: [false, false], halfSecs: 99999 })); for (let i = 0; i < 900 && m.phase !== 'play'; i++) m.step([noInput(), noInput()]);
    const p = m.pl[m.hs[0].active]; m.owner = -1; m.shot = null; m.adv = null; m.intended = -1; Object.assign(m.ball, { x: p.x + 1, y: 6, z: p.z, vx: 0, vy: 0, vz: 0 }); m.step([noInput(), noInput()]); m.step([{ ...noInput(), [button]: true }, noInput()]); expect(m.pl[m.hs[0].active].act, button).toBe(ACT.jump); }
});
