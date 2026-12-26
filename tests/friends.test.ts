import { describe, expect, it } from 'vitest';
import { champion, draw, enter, nextTie, roundName, validCup, wordFor } from '../src/game/friends';

const base = { code: 'football' as const, level: 'medium' as const, half: 4, even: true }, spare = 'kerry mayo galway dublin tyrone cork meath derry'.split(' ');
const mates = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `P${i + 1}`, team: spare[i] }));

describe('the friends’ cup', () => {
  it('gives everybody one place and every place a different team, for two to eight friends', () => {
    for (let n = 2; n <= 8; n++) for (let seed = 1; seed < 30; seed++) { const c = draw({ ...base, seed }, mates(n), [...spare, 'clare', 'sligo']); expect(c.entries).toHaveLength(n > 4 ? 8 : 4); expect(c.entries.filter(e => e.name).map(e => e.name).sort()).toEqual(mates(n).map(m => m.name).sort()); expect(new Set(c.entries.map(e => e.team)).size).toBe(c.entries.length); expect(c.entries.every(e => e.team)).toBe(true); expect(validCup(JSON.parse(JSON.stringify(c)))).toBe(true); }
  });
  it('keeps friends apart as long as there is room', () => { for (let seed = 1; seed < 40; seed++) { const met = (n: number) => draw({ ...base, seed }, mates(n), [...spare, 'clare', 'sligo']).rounds[0].filter((_, i, R) => R.length && [i * 2, i * 2 + 1].every(k => draw({ ...base, seed }, mates(n), [...spare, 'clare', 'sligo']).entries[k].name)).length; expect(met(2)).toBe(0); expect(met(4)).toBe(2); expect(met(5)).toBe(1); } });
  it('gives each of three or four friends a match of his own first where only one can play at a time', () => { for (let seed = 1; seed < 40; seed++) for (const n of [3, 4]) { const c = draw({ ...base, seed }, mates(n), [...spare, 'clare', 'sligo'], true); expect(c.entries).toHaveLength(8); expect(new Set(c.entries.map(e => e.team)).size).toBe(8); expect(c.rounds[0].some(t => c.entries[t.a].name && c.entries[t.b].name)).toBe(false); } expect(draw({ ...base, seed: 1 }, mates(2), spare, true).entries).toHaveLength(4); });
  it('does not always give the same person the same place', () => { const at = new Set(Array.from({ length: 30 }, (_, i) => draw({ ...base, seed: i * 7919 }, mates(4), spare).entries.findIndex(e => e.name === 'P1'))); expect(at.size).toBe(4); });
  it('runs from the first round to a champion, and counts each match once', () => {
    const c = draw({ ...base, seed: 5 }, mates(5), [...spare, 'clare', 'sligo']); let n = 0, x; const names: string[] = []; while ((x = nextTie(c))) { expect(Math.min(x.tie.a, x.tie.b)).toBeGreaterThanOrEqual(0); names.push(roundName(c, x.round)); enter(c, x, ['1-10', '0-12'], n % 2 as 0 | 1); enter(c, x, ['0-00', '9-00'], 1); n++; }
    expect(n).toBe(7); expect(names).toEqual([...Array(4).fill('Quarter-final'), 'Semi-final', 'Semi-final', 'Final']); expect(champion(c)).toBe(c.entries[c.rounds[2][0].win!]);
  });
  it('says by name what each result means', () => {
    const c = draw({ ...base, seed: 5 }, mates(3), [...spare, 'clare', 'sligo']); let x; const said: string[] = [];
    while ((x = nextTie(c))) { const n = x, a = c.entries[n.tie.a].name, b = c.entries[n.tie.b].name; expect(wordFor(c, n)).toBe(''); enter(c, n, ['1-10', '0-12'], a ? 0 : 1); const w = wordFor(c, n); said.push(w); for (const y of [a, b]) if (y) expect(w).toContain(y); expect(w).toMatch(n.round ? /wins the cup/ : /goes through to the final/); expect(w).not.toMatch(/undefined|, and  /); }
    expect(said).toHaveLength(3); const d = draw({ ...base, seed: 5 }, mates(2), spare), n = nextTie(d)!, me = d.entries[n.tie.a].name ? 0 : 1; enter(d, n, ['0-01', '0-02'], me ? 0 : 1); expect(wordFor(d, n)).toMatch(/^P\d is out of the cup\.$/);
  });
  it('turns away what it can’t use', () => { for (const x of [null, {}, { v: 1 }, { ...draw({ ...base, seed: 1 }, mates(2), spare), rounds: [] }, { ...draw({ ...base, seed: 1 }, mates(2), spare), code: 'rules' }]) expect(validCup(x)).toBe(false); });
});
