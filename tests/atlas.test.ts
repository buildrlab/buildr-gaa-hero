import { expect, test } from 'vitest';
import { TEAMS } from '../src/data/teams';
import { atlas, colourIn, filled, ROWS } from '../src/game/atlas';

const store = () => { const M = new Map<string, string>(); return { getItem: (k: string) => M.get(k) ?? null, setItem: (k: string, v: string) => void M.set(k, v) }; };

test('every county has one square on the map', () => {
  const L = ROWS.flat().filter(x => x !== '.'); expect(L.slice().sort()).toEqual(TEAMS.map(t => t.id).sort()); expect(new Set(ROWS.map(r => r.length))).toEqual(new Set([6]));
});
test('fills in with a win, and keeps the hardest level', () => {
  const S = store(); expect(colourIn(S, 'football', 'hard', 'mayo', 'kerry')).toEqual({ with: 'mayo', over: 'kerry' }); expect(colourIn(S, 'football', 'easy', 'mayo', 'cork')).toEqual({ with: null, over: 'cork' });
  expect(atlas(S).football).toEqual({ with: { mayo: 'hard' }, over: { kerry: 'hard', cork: 'easy' } }); colourIn(S, 'football', 'advanced', 'mayo', 'cork'); expect(atlas(S).football.with.mayo).toBe('advanced'); expect(filled(atlas(S), 'football', 'over').n).toBe(2); expect(filled(atlas(S), 'hurling', 'with').n).toBe(0);
});
test('leaves out clubs, dream teams and the other two games, and survives rubbish', () => {
  const S = store(); expect(colourIn(S, 'football', 'easy', 'dream', 'c:nobody')).toEqual({ with: null, over: null }); expect(colourIn(S, 'afl', 'easy', 'mayo', 'kerry')).toEqual({ with: null, over: null });
  for (const t of ['{', '7', '{"football":{"with":{"mayo":"x","nowhere":"easy","cork":"easy"},"over":5}}']) { S.setItem('gaa-hero-map', t); expect(atlas(S).hurling).toEqual({ with: {}, over: {} }); } expect(atlas(S).football).toEqual({ with: { cork: 'easy' }, over: {} });
});
