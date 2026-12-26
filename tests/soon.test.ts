// A press that has to wait for its moment is shown as waiting, so that no button ever seems dead.
import { describe, expect, it } from 'vitest';
import { capture, newFrame } from '../src/game/frame';
import { Match } from '../src/sim/match';
import { noInput } from '../src/sim/types';
const start = () => { const m = new Match({ code: 'football', home: 'kerry', away: 'mayo', seed: 4, halfSecs: 300, level: 'medium', human: [true, false], simple: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }); while (m.phase !== 'play') m.step([noInput(), noInput()]); for (const p of m.pl) { p.act = 0; p.x = (p.id % 2 ? 1 : -1) * 45; p.z = p.slot * 3 - 22; } return m; };
const seen = (m: Match) => capture(m, newFrame()).m.hud[0].soon;
describe('a press that is waiting', () => {
  it('shows from the press until the tackle', () => {
    const m = start(), c = m.pl[26], d = m.pl[6]; c.x = 0; c.z = 0; d.x = -4 * m.dir[1]; d.z = 0; m.give(c); m.hs[0].active = d.id; m.hs[0].lock = 9; m.step([noInput(), noInput()]); expect(seen(m)).toBe('');
    m.step([{ ...noInput(), shoot: true }, noInput()]); expect(seen(m)).toBe('shoot'); let n = 0; while (seen(m) && n++ < 200) m.step([noInput(), noInput()]); expect(n).toBeLessThan(90);
  });
  it('shows nothing for a man who has the ball', () => { const m = start(), p = m.pl[11]; p.x = p.z = 0; m.give(p); m.hs[0].active = p.id; m.step([{ ...noInput(), hand: true }, noInput()]); expect(seen(m)).toBe(''); });
});
