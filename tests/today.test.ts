import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match';
import { ground } from '../src/data/grounds';
import { canPlay } from '../src/data/teams';
import type { Store } from '../src/game/backup';
import { challenge, takeOver } from '../src/game/challenges';
import { enlistAll } from '../src/game/custom';
import type { Setup } from '../src/game/session';
import { dayKey, days, jot, matchOf, seedOf, streak } from '../src/game/today';

enlistAll(); const box = (): Store => { const m = new Map<string, string>(); return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k) }; };
const from = (n: number) => dayKey(new Date(2026, 11, 25 + n));

describe('the match of the day', () => {
  it('is the same for everybody on the same day, and can be found by its id', () => { expect(matchOf('2026-12-25')).toEqual(matchOf('2026-12-25')); expect(challenge('day-2026-12-25')).toEqual(matchOf('2026-12-25')); expect(seedOf('2026-12-25')).not.toBe(seedOf('2026-12-26')); });
  it('makes a match that can be played on every day of the year', () => { const seen = new Set<string>(); for (let i = 0; i < 366; i++) { const c = matchOf(from(i)); seen.add(c.code); expect(c.us).not.toBe(c.them); expect(canPlay(c.us, c.code) && canPlay(c.them, c.code), c.id).toBe(true); expect(ground(c.ground).id).toBe(c.ground); expect([...c.ours, ...c.theirs].every(v => v >= 0), c.id).toBe(true); } expect(seen.size).toBe(4); });
  it('starts from the score it shows, and ends', () => { for (let i = 0; i < 14; i++) { const c = matchOf(from(i)), m = startMatch({ ...takeOver(c, {} as Setup, 'medium', seedOf(from(i))), human: [false, false] }); expect(m.score[0].g).toBe(c.ours[0]); expect(m.last).toBe(true); let n = 0; while (m.phase !== 'full' && n++ < 60000) m.step(); expect(m.phase, c.id).toBe('full'); } });
  it('counts tries up to the first win, and days won in a row', () => { const S = box(); jot(S, from(0), false, 'easy', 'a'); jot(S, from(0), true, 'easy', 'b'); expect(jot(S, from(0), false, 'hard', 'c')).toEqual({ won: true, level: 'easy', tries: 2, line: 'b' }); jot(S, from(1), true, 'easy', 'd'); expect(streak(S, from(1))).toBe(2); expect(streak(S, from(2))).toBe(2); expect(streak(S, from(3))).toBe(0); });
  it('starts again if what is kept is broken', () => { const S = box(); S.setItem('gaa-hero-today', '{"2026-12-25":{"won":1},"x":{}}'); expect(days(S)).toEqual({}); S.setItem('gaa-hero-today', 'no'); expect(days(S)).toEqual({}); });
});
