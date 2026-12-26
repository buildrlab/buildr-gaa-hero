import { expect, test } from 'vitest';
import { daysOf, form, jotDown, news } from '../src/game/form';
import { newStats } from '../src/sim/types';

const store = () => { const M = new Map<string, string>(); return { getItem: (k: string) => M.get(k) ?? null, setItem: (k: string, v: string) => void M.set(k, v) }; };
const st = (shots: number, scores: number, turnovers = 6, frees = 1) => ({ ...newStats(), shots, scores, turnovers, frees });

test('says what has got better, and nothing when nothing has', () => {
  const S = store(); expect(form(daysOf(S), 'football')).toBeNull();
  for (let k = 0; k < 5; k++) jotDown(S, 'football', 'easy', -2, st(10, 3)); expect(form(daysOf(S), 'football')).toMatchObject({ played: 5, won: 0, shooting: 30, before: null, word: '' });
  for (let k = 0; k < 5; k++) jotDown(S, 'football', 'easy', 3, st(10, 6)); expect(form(daysOf(S), 'football')).toMatchObject({ won: 5, shooting: 60, before: 30, word: 'Your shooting has got a lot better.' });
  for (let k = 0; k < 5; k++) jotDown(S, 'football', 'easy', 0, st(10, 6)); expect(form(daysOf(S), 'football')!.word).toBe('');
  expect(form(daysOf(S), 'hurling')).toBeNull();
});
test('keeps only the last forty of each game, and survives rubbish', () => {
  const S = store(); jotDown(S, 'hurling', 'hard', 1, st(4, 2)); for (let k = 0; k < 60; k++) jotDown(S, 'afl', 'easy', 1, st(4, 2)); expect(daysOf(S).length).toBe(41); expect(form(daysOf(S), 'hurling')!.played).toBe(1);
  S.setItem('gaa-hero-form', '[{"code":"x"},null,{"code":"football","shots":"a"}]'); expect(daysOf(S)).toEqual([{ code: 'football', level: 'undefined', won: 0, shots: 0, scores: 0, lost: 0, frees: 0 }]); S.setItem('gaa-hero-form', '{'); expect(daysOf(S)).toEqual([]);
});
test('says it once, not after every match', () => {
  const S = store(), said: string[] = []; for (let k = 0; k < 12; k++) { jotDown(S, 'hurling', 'easy', k < 5 ? -1 : 1, st(10, k < 5 ? 3 : 7)); said.push(news(daysOf(S), 'hurling')); }
  expect(said.filter(Boolean)).toEqual([...new Set(said.filter(Boolean))]); expect(said).toContain('Your shooting has got a lot better.');
});
