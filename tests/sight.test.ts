import { afterEach, describe, expect, it } from 'vitest';
import { FIELD, mapColours, colourGap, kitGap, pickKits, sight, team, teamsFor } from '../src/data/teams';

describe('jerseys for people who see red and green alike', () => {
  afterEach(() => { sight.redGreen = false; });
  it('knows that red and green can look the same, and that blue and yellow do not', () => { const usual = colourGap('#c62828', '#5d7a1f'); sight.redGreen = true; expect(colourGap('#c62828', '#5d7a1f')).toBeLessThan(usual * .6); expect(colourGap('#1f4fa8', '#ffc93c')).toBeGreaterThan(.4); });
  it('leaves everything as it was when it is off', () => { const K = pickKits(team('cork'), team('kerry')); expect(K.away).toEqual(team('kerry').kit); });
  it('gives every pair of counties jerseys that can be told apart', () => { sight.redGreen = true; for (const c of ['football', 'hurling'] as const) for (const h of teamsFor(c)) for (const a of teamsFor(c)) if (h !== a) { const K = pickKits(h, a); expect(kitGap(K.home, K.away), `${h.name} v ${a.name}`).toBeGreaterThan(.25); } });
});

it('shows both teams on the small map, whoever plays', () => {
  for (const code of ['football', 'hurling'] as const) for (const h of teamsFor(code)) for (const a of teamsFor(code)) { if (h === a) continue; const K = pickKits(h, a), [x, y] = mapColours(K.home, K.away); expect(colourGap(x[0], y[0]), `${h.name} v ${a.name}`).toBeGreaterThan(.2); for (const [fill, ring] of [x, y]) expect(Math.max(colourGap(fill, FIELD), colourGap(ring, FIELD)), `${h.name} v ${a.name}`).toBeGreaterThan(.4); }
});
