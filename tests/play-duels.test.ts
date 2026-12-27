// Faults found by playing, kept from coming back.
import { describe, expect, it } from 'vitest';
import { Match } from '../src/sim/match';
import { ACT, leadOf, noInput, penGoals, type MatchOpts } from '../src/sim/types';
import { capture, decode, encode, newFrame } from '../src/game/frame';
import { Bot } from '../tools/bots';
const opts = (o: Partial<MatchOpts>): MatchOpts => ({ code: 'football', home: 'kerry', away: 'mayo', seed: 5, halfSecs: 240, level: 'medium', human: [false, false], wind: { x: 0, z: 1 }, wet: 0, extraTime: false, hawkeye: true, ...o });
const play = (m: Match, bot?: Bot) => { let t = 0; while (m.phase !== 'full' && t++ < 90000) { if (bot) m.step([bot.read(m), m.inputs[1]]); else m.step(); if (m.phase === 'break') m.resume(); } return m; };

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
