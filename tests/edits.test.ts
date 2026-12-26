import { afterEach, describe, expect, it } from 'vitest';
import { asPublished, cleanMan, editOf, listProblem, setEdit } from '../src/data/edits';
import { panel } from '../src/data/teams';
import { enlistAll, everyone, fresh } from '../src/game/custom';
import { makePanel } from '../src/sim/people';
import { startMatch } from '../src/afl/match';
import { newMen, reunite, rollOf } from '../src/game/squad';
import { clubPanel, countyMen } from '../src/data/clubs';
enlistAll();
const full = (id = 'kerry') => { const p = panel(id, 'football'); return [...p.starters, ...p.subs]; };
afterEach(() => { setEdit('kerry', 'football', null); fresh(); });
describe('a county panel changed by the person', () => {
  it('is used everywhere, in that code only, and goes back to the published one', () => {
    const was = full(), L = [...was]; L[0] = 'Tom Walker'; [L[8], L[20]] = [L[20], L[8]]; setEdit('kerry', 'football', L); fresh();
    expect(full()).toEqual(L); const P = makePanel('kerry', 'football'); expect(P.map(p => p.name)).toEqual(L); expect(P[0].at.gk).toBeGreaterThan(.5); expect(everyone('football').some(s => s.name === 'Tom Walker' && s.county === 'kerry')).toBe(true);
    expect(panel('kerry', 'hurling').starters).not.toContain('Tom Walker'); expect(asPublished(() => full())).toEqual(was); expect(full()).toEqual(L);
    setEdit('kerry', 'football', null); expect(full()).toEqual(was); expect(editOf('kerry', 'football')).toBeUndefined();
  });
  it('plays a match, and the clubs still line out', () => {
    const men = countyMen('c:nowhere', 'football'); expect(men).toEqual([]); const L = full().map((_, i) => `Man ${String.fromCharCode(65 + i)}ar`); setEdit('kerry', 'football', L); fresh();
    const M = startMatch({ code: 'football', home: 'kerry', away: 'mayo', seed: 3, halfSecs: 60, level: 'medium', wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false, human: [false, false] } as never); for (let i = 0; i < 4000; i++) M.step(); expect(M.panels[0][3].name).toBe('Man Dar'); void clubPanel;
  });
  it('keeps the record of a man who changed places in a season, and of a starter who was renamed', () => {
    const was = full(), men = newMen('kerry', 'football'), roll = rollOf('kerry', 'football'); men[8].points = 7; men[13].points = 30; const L = [...was]; [L[8], L[20]] = [L[20], L[8]]; L[13] = 'Tom Walker'; setEdit('kerry', 'football', L); fresh(); reunite(men, 'kerry', 'football', roll);
    const now = full(), pts = (n: string) => men.find(m => m.i >= 0 && now[m.i] === n)?.points; expect(pts(was[8])).toBe(7); expect(pts('Tom Walker')).toBe(30); expect(new Set(men.map(m => m.i)).size).toBe(men.length);
  });
  it('takes real names and turns down what would confuse the game', () => {
    expect(cleanMan("  Seán  Óg <b>Ó hAilpín</b>, ")).toBe('Seán Óg bÓ hAilpínb'); expect(cleanMan('Dara O’Brien|x')).toBe("Dara O'Brienx"); expect(cleanMan(undefined)).toBe('');
    expect(listProblem(['Tom Walker', 'Bob'])?.[0]).toBe(2); expect(listProblem(['Tom Walker', 'tom walker'])?.[1]).toContain('Numbers 1 and 2'); expect(listProblem(full())).toBeNull();
  });
  it('accepts every published panel as it stands', () => { for (const c of ['football', 'hurling'] as const) for (const id of new Set(everyone(c).map(s => s.county))) { const p = panel(id, c), L = [...p.starters, ...p.subs]; expect(L.map(cleanMan), id).toEqual(L); expect(listProblem(L), id).toBeNull(); } });
});
