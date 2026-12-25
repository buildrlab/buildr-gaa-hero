import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { enlistAll } from '../src/game/custom';
import type { Match } from '../src/sim/match';
import type { MatchOpts, Side } from '../src/sim/types';

enlistAll();
const game = (o: Partial<MatchOpts>) => startMatch({ code: 'afl', home: 'afl:geelong', away: 'afl:sydney', seed: 12, halfSecs: 150, level: 'hard', human: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: true, hawkeye: true, ...o } as MatchOpts);
const wait = (m: Match, secs: number, until: () => boolean) => { let n = 0; while (!until() && n++ < secs * 60) m.step(); return n / 60; };
const free = (m: Match, side: Side, x: number, z: number) => { m.award({ type: 'free', side, x, z }, 'Out on the full', .5); wait(m, 20, () => m.phase === 'set'); expect(m.phase).toBe('set'); };

describe('a match never stops for good', () => {
  it('when a free is on the kicker\'s own goal line, with no room behind it', () => {
    const m = game({}); wait(m, 8, () => m.phase === 'play'); free(m, 0, m.dir[0] * -(m.pitch.hl - .7), 4);
    expect(wait(m, 60, () => m.phase !== 'set')).toBeLessThan(25);
  });
  it('when time runs out over a kick that can\'t score', () => {
    for (const code of ['afl', 'football', 'rules'] as const) {
      const m = game({ code, home: { afl: 'afl:geelong', football: 'kerry', rules: 'ireland' }[code], away: { afl: 'afl:sydney', football: 'mayo', rules: 'australia' }[code] }); wait(m, 8, () => m.phase === 'play');
      free(m, 1, m.dir[1] * -(m.pitch.hl - 3), 9); m.clock = m.halfSecs; m.step(); m.step(); expect(m.phase, code).toBe('break');
    }
  });
  it('and still waits for one that can', () => {
    const m = game({ code: 'football', home: 'kerry', away: 'mayo' }); wait(m, 8, () => m.phase === 'play'); free(m, 0, m.dir[0] * (m.pitch.hl - 30), 5); m.clock = m.halfSecs; m.step(); m.step(); expect(m.hooter).toBe(true); expect(m.phase).toBe('set'); expect(wait(m, 60, () => m.phase === 'break')).toBeLessThan(40);
  });
  it('from first to last', () => { const m = game({}); let still = 0, n = 0; while (m.phase !== 'full' && n++ < 60000) { if (m.phase === 'break') m.resume(); m.step(); still = m.phase === 'play' ? 0 : still + 1; if (still > 2700) break; } expect(m.phase).toBe('full'); }, 30000);
});
