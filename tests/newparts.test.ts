import { describe, expect, it } from 'vitest';
import { enlistAll } from '../src/game/custom';
import { better, dareIn, dareLink, verdict, type Dare } from '../src/game/dare';
import { dayCardIn, dayLadder } from '../src/game/daytable';
import { moveCode, newCode, showCode, unwrap, wrap } from '../src/game/parcel';
import { judge, quality, type Found } from '../src/net/checkup';

enlistAll();
const D: Dare = { code: 'hurling', home: 'limerick', away: 'clare', side: 1, level: 'hard', secs: 240, ground: 'croke', weather: 'rain', seed: 987654321, even: true, text: ['1-12', '0-13'], pts: [15, 13] };
describe('beat my result', () => {
  it('a link brings the very same match', () => { const t = dareLink(D); expect(t).toMatch(/^[\w~:.\-]+$/); expect(dareIn(t)).toEqual(D); expect(dareIn(dareLink({ ...D, code: 'afl', home: 'afl:geelong', away: 'afl:carlton', ground: 'afl:mcg', secs: 105, text: ['9.6', '8.8'], pts: [60, 56] }))?.secs).toBe(105); });
  it('a link that makes no sense is refused', () => { const t = dareLink(D); for (const x of [null, '', 'hello', t.replace('limerick', 'narnia'), t.replace('clare', 'limerick'), t.replace('1-12', '<b>'), t.replace('~240~', '~9~'), t + '~1', t.replace('limerick', 'dream')]) expect(dareIn(x)).toBeNull(); expect(dareIn(t.replace('croke', 'moon'))?.ground).not.toBe('moon'); });
  it('winning by more is what counts', () => { expect(better(D, [20, 15])).toBe(3); expect(verdict(D, [20, 15])).toMatch(/^You beat your friend’s result by 3 points. They won by 2 points/); expect(verdict(D, [14, 14])).toMatch(/you needed 3 points more/); expect(verdict(D, [4, 2])).toMatch(/^Exactly/); });
});
describe('the table for the day', () => {
  it('a win on a harder level comes first, then the fewest tries, and equals share a place', () => { const c = (name: string, won: boolean, level: 'easy' | 'hard', tries: number, at = 0) => ({ who: name, card: { name, won, level, tries, at } }); const T = dayLadder([c('a', false, 'hard', 1), c('b', true, 'easy', 1), c('c', true, 'hard', 4), c('d', true, 'hard', 2, 5), c('e', true, 'hard', 2, 3)]); expect(T.map(l => l.who + l.place)).toEqual(['e1', 'd1', 'c3', 'b4', 'a5']); });
  it('believes nothing odd', () => { for (const x of [null, {}, { name: 'x', won: 1, level: 'easy', tries: 1 }, { name: 'x', won: true, level: 'god', tries: 1 }, { name: 'x', won: true, level: 'easy', tries: 0 }]) expect(dayCardIn(x)).toBeNull(); expect(dayCardIn({ name: '<b>Al</b>', won: true, level: 'easy', tries: 2, at: 1 })?.name).toBe('bAlb'); });
});
describe('moving to another phone', () => {
  it('comes out as it went in, and only with the right code', async () => { const c = newCode(), text = JSON.stringify({ a: 'Ó Sé ⚽', L: Array.from({ length: 20000 }, (_, i) => Math.floor(Math.random() * 1e9)) }), P = await wrap(text, c); expect(P.length).toBeGreaterThan(1); expect(P.join('')).not.toContain('Sé'); expect(await unwrap(P, c)).toBe(text); expect(await unwrap(P, newCode())).toBeNull(); expect(await unwrap(P.slice(1), c)).toBeNull(); });
  it('reads a code however it is typed', () => { const c = newCode(); expect(c).toHaveLength(12); for (const t of [c, showCode(c), c.toLowerCase(), showCode(c).replace(/ /g, '-'), `https://x.y/z/#move=${c}`]) expect(moveCode(t)).toBe(c); expect(moveCode('ABC')).toBe(''); expect(moveCode('ABCDEFGHIJKL')).toBe(''); });
});
describe('the check', () => {
  const ok = { up: true, sent: 30, back: 30, ms: 60 }, no = { up: false, sent: 0, back: 0, ms: 0 }, F: Found = { online: true, lines: [ok, no, no], straight: false, stores: 5, of: 5, fps: 60 };
  it('one good server is enough', () => { expect(judge(F).grade).toBe('good'); expect(judge({ ...F, lines: [no, { ...ok, back: 26, ms: 300 }, no] }).grade).toBe('fair'); expect(quality({ ...ok, back: 12 })).toBe('poor'); });
  it('says so when it won’t work, and what to do', () => { const j = judge({ ...F, lines: [no, no, no] }); expect(j.grade).toBe('none'); expect(j.tips[0]).toMatch(/mobile data/); expect(judge({ ...F, lines: [no, no, no], straight: true }).grade).toBe('poor'); expect(judge({ online: false, lines: [no, no, no], straight: false, stores: 0, of: 5, fps: 60 }).head).toBe('You are offline'); expect(judge({ ...F, fps: 14 }).tips[0]).toMatch(/quality/); });
});
