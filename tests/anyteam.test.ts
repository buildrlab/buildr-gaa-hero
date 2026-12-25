import { describe, expect, it } from 'vitest';
import { anyTeam } from '../src/ui/picker';
import { rating, team } from '../src/data/teams';

describe('choose a team for me', () => {
  it('gives a strong club of the right game, never one already playing', () => {
    for (const code of ['football', 'hurling'] as const) for (const roll of [0, .3, .7, .999]) {
      const first = anyTeam(code, 'club', [], roll), second = anyTeam(code, 'club', [first], roll);
      expect(second).not.toBe(first);
      expect(rating(team(first), code)).toBeGreaterThan(50);
    }
  });
  it('gives a county when counties are being chosen', () => {
    expect(anyTeam('football', 'county', ['kerry'], 0)).not.toBe('kerry');
    expect(anyTeam('hurling', 'county', [], .5)).toMatch(/^[a-z]+$/);
  });
});
