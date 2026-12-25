import { describe, expect, it } from 'vitest';
import { nudgeOf, nudged, tried } from '../src/ui/season';
import type { Level } from '../src/sim/types';

const run = (level: Level, ...margins: number[]) => { const s: { level: Level; tried?: number[] } = { level }; for (const m of margins) tried(s, m); return s; };

describe('a word about the level in a season', () => {
  it('offers the next level after two easy wins, and only then', () => {
    expect(nudgeOf(run('easy', 12), 'football')).toBeNull(); expect(nudgeOf(run('easy', 12, 2), 'football')).toBeNull();
    const s = run('easy', -20, 12, 15); expect(nudgeOf(s, 'football')).toMatchObject({ level: 'medium', up: true }); nudged(s, 'football'); expect(s).toEqual({ level: 'medium', tried: [] }); expect(nudgeOf(s, 'football')).toBeNull();
  });
  it('offers an easier one after two heavy defeats, and never a level that is not there', () => {
    expect(nudgeOf(run('medium', -9, -7), 'football')).toMatchObject({ level: 'easy', up: false }); expect(nudgeOf(run('medium', -1, -2), 'football')).toBeNull();
    expect(nudgeOf(run('easy', -30, -30), 'afl')).toBeNull(); expect(nudgeOf(run('advanced', 40, 50), 'afl')).toBeNull();
  });
});
