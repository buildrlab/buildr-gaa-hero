// The instructions have to match the buttons, for every device and game.
import { describe, expect, it } from 'vitest';
import type { Code } from '../src/data/teams';
import { EASY, KEYS } from '../src/game/input';
import { moves, posts, worth, type Device } from '../src/ui/howto';
import { Match } from '../src/sim/match';
import { startMatch } from '../src/afl/match';
import type { MatchOpts } from '../src/sim/types';

const CODES: Code[] = ['football', 'hurling', 'rules', 'afl'], DEVS: Device[] = ['touch', 'keys', 'pad'];
describe('how to play', () => {
  it('needs only three lines with the simple controls, and never shows a key to somebody with a phone', () => {
    for (const c of CODES) for (const d of DEVS) { const L = moves(d, true, c), t = L.map(x => x.join(' ')).join(' '); expect(L).toHaveLength(3); if (d === 'touch') expect(t).not.toContain('<kbd'); else { expect(t).toContain(EASY[d].pass); expect(t).toContain(EASY[d].shoot); } }
  });
  it('lists every button of the full controls', () => { for (const c of CODES) { const t = moves('keys', false, c).map(x => x[0]).join(' '); for (const k of ['move', 'sprint', 'hand', 'kick', 'shoot', 'low', 'act'] as const) expect(t).toContain(KEYS.solo[k]); expect(moves('touch', false, c)).toHaveLength(6); } });
  it('speaks of wrapping a man up only where that is the tackle', () => { for (const c of CODES) expect(/wrap up/.test(moves('keys', true, c)[2][1])).toBe(c === 'rules' || c === 'afl'); });
  it('gives the right worth to each score', () => { expect(worth('football')).toMatch(/1 point, or 2 .* 3\./); expect(worth('hurling')).not.toMatch(/2/); expect(worth('rules')).toMatch(/6.*3.*1/); expect(worth('afl')).toMatch(/6.*1/); for (const c of CODES) expect((posts(c).match(/behind<\/text>/g) ?? []).length).toBe(c === 'rules' || c === 'afl' ? 2 : 0); });
});
describe('legs over a match', () => {
  const o = (x: Partial<MatchOpts> = {}): MatchOpts => ({ code: 'football', home: 'kerry', away: 'dublin', seed: 5, halfSecs: 60, level: 'medium', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false, ...x });
  const out = (m: Match) => { let n = 0; while (m.phase !== 'full' && n++ < 60000) { if (m.phase === 'break') m.resume(); m.step(); } return m; };
  it('go slowly, and a fresh man plays above himself beside tired ones', () => {
    const m = out(new Match(o({ boss: 0 }))), mine = m.pl.filter(p => p.side === 0 && p.slot); expect(m.subsUsed[0]).toBe(0); expect(m.subsUsed[1]).toBeGreaterThan(0); for (const p of mine) { expect(p.legs).toBeLessThan(.85); expect(p.legs).toBeGreaterThan(.2); }
    const on = m.pl.find(p => p.side === 1 && p.subOn && p.slot)!; expect(m.fresher(on)).toBeGreaterThan(0); expect(on.at.sho).toBeGreaterThan(on.base.sho); expect(m.fresher(m.pl[0])).toBe(0);
  });
  it('are kept when a match is put away', () => { const m = new Match(o({ halfSecs: 240 })); for (let i = 0; i < 9000 && m.phase !== 'break'; i++) m.step(); const S = m.standing()!, n = startMatch(o({ halfSecs: 240, from: S })); expect(n.pl.map(p => Math.round(p.legs * 100))).toEqual(m.pl.map(p => Math.round(p.legs * 100))); });
  it('names the right thumb for a left-handed player', () => { expect(moves('touch', true, 'football')[0][1]).toMatch(/left thumb/); expect(moves('touch', true, 'football', true)[0][1]).toMatch(/right thumb/); });
});
