import { afterEach, describe, expect, it } from 'vitest';
import { colourGap, kitGap, pickKits, sight, team, teamsFor } from '../src/data/teams';

describe('jerseys for people who see red and green alike', () => {
  afterEach(() => { sight.redGreen = false; });
  it('knows that red and green can look the same, and that blue and yellow do not', () => { const usual = colourGap('#c62828', '#5d7a1f'); sight.redGreen = true; expect(colourGap('#c62828', '#5d7a1f')).toBeLessThan(usual * .6); expect(colourGap('#1f4fa8', '#ffc93c')).toBeGreaterThan(.4); });
  it('leaves everything as it was when it is off', () => { const K = pickKits(team('cork'), team('kerry')); expect(K.away).toEqual(team('kerry').kit); });
  it('gives every pair of counties jerseys that can be told apart', () => { sight.redGreen = true; for (const c of ['football', 'hurling'] as const) for (const h of teamsFor(c)) for (const a of teamsFor(c)) if (h !== a) { const K = pickKits(h, a); expect(kitGap(K.home, K.away), `${h.name} v ${a.name}`).toBeGreaterThan(.25); } });
});
