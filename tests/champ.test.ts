import { describe, expect, it } from 'vitest';
import { myFixture, newChamp, record, type Champ } from '../src/game/champ';
import { teamsFor } from '../src/data/teams';
const run = (c: Champ, wins: (n: number) => boolean) => { let n = 0; const names: string[] = []; while (!c.over && n < 30) { const f = myFixture(c)!; expect(f, `a match to play after ${names.join()}`).toBeTruthy(); names.push(c.round.name); const w = wins(n++), other = f.a === c.me ? f.b : f.a; record(c, w ? c.me : other, ['1-10', '0-10']); } return names; };
describe('championship', () => {
  for (const code of ['football', 'hurling'] as const) for (const t of teamsFor(code)) it(`${t.name} can win the ${code}`, () => { for (let s = 1; s < 4; s++) { const c = newChamp(code, t.id, 'medium', 4, s), names = run(c, () => true); expect(c.over).toBe('won'); expect(c.winner).toBe(t.id); expect(names.at(-1)).toBe('All-Ireland final'); expect(names).toContain('Provincial finals'); } });
  it('gives a second chance after losing in the province, then none', () => { const c = newChamp('football', 'leitrim', 'easy', 2, 5), names = run(c, () => false); expect(names.length).toBe(3); expect(c.over).toBe('out'); expect(c.winner).not.toBe('leitrim'); });
  it('never has a county twice in one round or alive after two late defeats', () => { for (let s = 1; s < 40; s++) { const c = newChamp('football', 'louth', 'easy', 2, s); run(c, n => (n * 7 + s) % 3 > 0); for (const r of c.hist) { const L = r.fx.flatMap(f => [f.a, f.b]); expect(new Set(L).size).toBe(L.length); expect(L.every(Boolean)).toBe(true); } expect(c.hist.at(-1)!.name).toBe('All-Ireland final'); } });
  it('survives being saved and loaded', () => { const c = JSON.parse(JSON.stringify(newChamp('hurling', 'offaly', 'hard', 4, 9))); run(c, () => true); expect(c.over).toBe('won'); });
});
