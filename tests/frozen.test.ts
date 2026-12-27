import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { enlistAll } from '../src/game/custom';
import type { Match } from '../src/sim/match';
import { noInput, type MatchOpts, type Side } from '../src/sim/types';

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
  it('or keeps everybody waiting over a kick-out', () => {
    const m = game({ code: 'football', home: 'cork', away: 'kerry', halfSecs: 300 }), T: number[] = []; let since = -1, n = 0;
    while (m.phase !== 'full' && n++ < 60000) { if (m.phase === 'break') m.resume(); m.step(); const S = m.set; if (S?.type !== 'kickout') { since = -1; continue; } if (since < 0 && S.to !== undefined) since = m.tick; else if (since > 0 && m.pl[S.taker].act) { T.push((m.tick - since) / 60); since = -1e9; } }
    expect(T.length).toBeGreaterThan(8); expect(T.sort((a, b) => a - b)[T.length >> 1]).toBeLessThan(1.8); // it was always 2.5, the most he is allowed
  }, 240000);
  it('when a person keeps changing his mind over a free', () => {
    const m = game({ code: 'football', home: 'kerry', away: 'mayo', human: [true, false], halfSecs: 600 }); wait(m, 10, () => m.phase === 'play'); free(m, 0, m.dir[0] * (m.pitch.hl - 45), 4); let n = 0;
    while (m.phase === 'set' && n++ < 60 * 60) m.step([{ ...noInput(), shoot: n % 60 < 3, kick: n % 60 > 30 && n % 60 < 33 }, noInput()]); expect(n / 60).toBeLessThan(45);
  });
  it('when a person presses anything at all', () => {
    const m = game({ code: 'football', home: 'kerry', away: 'mayo', human: [true, false], halfSecs: 600 }); wait(m, 10, () => m.phase === 'play'); free(m, 0, m.dir[0] * (m.pitch.hl - 45), 4); let n = 0, r = 3;
    const S = m.set!; while (m.phase === 'set' && n++ < 60 * 60) { if (S.t < 34) { S.ready = false; S.to = undefined; } r = (r * 48271) % 2147483647; m.step([{ ...noInput(), x: (r % 3) - 1, z: (r % 5 >> 1) - 1 }, noInput()]); } expect(n / 60).toBeLessThan(45);
  });
  it('from first to last', () => { const m = game({}); let still = 0, n = 0; while (m.phase !== 'full' && n++ < 60000) { if (m.phase === 'break') m.resume(); m.step(); still = m.phase === 'play' ? 0 : still + 1; if (still > 2700) break; } expect(m.phase).toBe('full'); }, 240000);
});
describe('a sideline ball', () => {
  it('is never called out as it is struck in', () => {
    for (const code of ['hurling', 'football', 'rules'] as const) for (let k = 0; k < 24; k++) {
      const m = game({ code, home: code === 'rules' ? 'ireland' : 'cork', away: code === 'rules' ? 'australia' : 'tipperary', seed: k + 1, halfSecs: 600, level: 'medium' }); wait(m, 10, () => m.phase === 'play');
      m.outOfPlay(false, -45 + k * 4, 0, (k % 2 ? 1 : -1) * (m.pitch.hw + .2)); wait(m, 10, () => m.phase === 'set'); wait(m, 40, () => m.phase !== 'set'); expect(m.phase, `${code} ${k}`).toBe('play');
    }
  }, 240000);
  it('is still out when it goes over the line', () => { const m = game({ code: 'hurling', home: 'cork', away: 'tipperary' }); wait(m, 10, () => m.phase === 'play'); m.owner = -1; m.pl.forEach(p => { p.noTouch = 9; }); Object.assign(m.ball, { x: 0, z: m.pitch.hw - 1, y: .5, vx: 0, vy: 1, vz: 9 }); wait(m, 2, () => m.phase === 'dead'); expect((m.next as { type: string }).type).toBe('sideline'); });
});
