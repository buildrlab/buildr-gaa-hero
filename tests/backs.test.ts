// A back's day is judged by the man he marks, and a goalkeeper's by his kick-outs as well as his saves.
import { describe, expect, it } from 'vitest';
import { countsFor, newHero, tasksFor } from '../src/game/career';
import { mark } from '../src/game/squad';
import { MARKS } from '../src/sim/brain';
import { Match } from '../src/sim/match';
import { newSheet } from '../src/sim/types';

describe('a back and his own man', () => {
  const m = new Match({ code: 'football', home: 'kerry', away: 'mayo', seed: 4, halfSecs: 240, level: 'medium', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false });
  while (m.phase !== 'full') { if (m.phase === 'break') m.resume(); m.step(); }
  it('pairs every man with the one who marks him', () => { for (let s = 1; s < 15; s++) expect(MARKS[MARKS[s]]).toBe(s); });
  it('charges only backs, and never with more than the other side scored', () => {
    for (const s of [0, 1] as const) { const L = m.sheets[s], O = m.score[1 - s], let_ = L.reduce((a, l) => a + l.let, 0); expect(let_).toBeLessThanOrEqual(O.g * 3 + O.two * 2 + O.p); for (const l of L) { expect(l.denied).toBeGreaterThanOrEqual(0); if (!l.back) expect(l.let + l.denied).toBe(0); } }
    expect(m.sheets.flat().reduce((a, l) => a + l.let + l.denied, 0)).toBeGreaterThan(0);
  });
  it('counts the kick-outs a goalkeeper sent and found', () => { for (const s of [0, 1] as const) { const k = m.sheets[s].reduce((a, l) => ({ sent: a.sent + l.sent, found: a.found + l.found }), { sent: 0, found: 0 }); expect(k).toEqual({ sent: m.stats[s].koAll, found: m.stats[s].koWon }); } });
  it('marks him higher for a quiet forward than for a busy one', () => { const day = (o: object) => mark({ ...newSheet(), min: 70, back: 70, ...o }, 0); expect(day({ denied: 2 })).toBeGreaterThan(day({})); expect(day({ let: 4 })).toBeLessThan(day({})); });
  it('has a task for it that says how he got on', () => { const h = newHero('Sean Test', 'football', 3, 'c:kerry:fossa'); h.ask = 1; const T = tasksFor(h).find(t => /own man/.test(t.text))!; expect(T.done({ ...newSheet(), let: 1 })).toBe(true); expect(T.done({ ...newSheet(), let: 2 })).toBe(false); expect(T.so({ ...newSheet(), let: 2 })).toBe('your man scored 2 points'); });
  it('tells him truly what his mark counts', () => {
    const base = { ...newSheet(), min: 70 }, up = (o: object, b: object = {}) => mark({ ...base, ...b, ...o }, 0) - mark({ ...base, ...b }, 0), say = (slot: number) => countsFor({ slot, code: 'football' });
    expect(say(0)).toMatch(/saves.*kick-outs.*down for goals/); expect(up({ saves: 2 })).toBeGreaterThan(0); expect(up({ sent: 6, found: 6 })).toBeGreaterThan(0); expect(up({ conceded: 2 })).toBeLessThan(0);
    expect(say(3)).toMatch(/own man/); expect(up({ tackles: 1 })).toBeGreaterThan(0); expect(up({ denied: 2 }, { back: 70 })).toBeGreaterThan(0); expect(up({ let: 2 }, { back: 70 })).toBeLessThan(0);
    expect(say(13)).toMatch(/scores first/); expect(up({ points: 1 })).toBeGreaterThan(up({ tackles: 1 })); expect(up({ wides: 1 })).toBeLessThan(0); expect(up({ fouls: 2 })).toBeLessThan(0); expect(up({ catches: 1 })).toBeGreaterThan(0);
  });
});
