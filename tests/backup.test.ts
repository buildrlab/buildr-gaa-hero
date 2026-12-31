import { describe, expect, it } from 'vitest';
import { SHELF, open, pack, restore, roomOn, shelved, swap, type Store } from '../src/game/backup';

class Fake implements Store { m = new Map<string, string>(); constructor(public room = Infinity) {} get length() { return this.m.size; } key(i: number) { return [...this.m.keys()][i] ?? null; } getItem(k: string) { return this.m.get(k) ?? null; } removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { const used = [...this.m].reduce((n, [a, b]) => n + (a === k ? 0 : b.length), 0); if (used + v.length > this.room) throw new Error('full'); this.m.set(k, v); } }

describe('the shelf', () => {
  it('changes seasons over and gets the first one back as it was', () => {
    const S = new Fake(); S.setItem('gaa-hero-season', '{"me":"kerry"}'); expect(swap(S, 'gaa-hero-season', roomOn(S, 'gaa-hero-season'))).toBe(true); expect(S.getItem('gaa-hero-season')).toBeNull(); S.setItem('gaa-hero-season', '{"me":"mayo"}');
    expect(swap(S, 'gaa-hero-season', 1)).toBe(true); expect(S.getItem('gaa-hero-season')).toBe('{"me":"kerry"}'); expect(shelved(S, 'gaa-hero-season')).toEqual([{ i: 1, x: { me: 'mayo' } }]);
  });
  it('has so many places and no more', () => { const S = new Fake(); for (let n = 0; n < SHELF; n++) { S.setItem('gaa-hero-career', String(n)); expect(swap(S, 'gaa-hero-career', roomOn(S, 'gaa-hero-career'))).toBe(true); } expect(roomOn(S, 'gaa-hero-career')).toBe(0); expect(shelved(S, 'gaa-hero-career')).toHaveLength(SHELF); });
});
describe('a backup file', () => {
  const full = () => { const S = new Fake(); S.setItem('gaa-hero', '{"vol":1}'); S.setItem('gaa-hero-season', '{"a":1}'); S.setItem('gaa-hero-season~2', '{"b":2}'); S.setItem('gaa-hero-tape', '{}'); S.setItem('another-site', 'mine'); return S; };
  it('carries every season but not other people’s data or a half-played match', () => { const f = open(pack(full(), new Date(0)))!; expect(Object.keys(f.data)).toEqual(['gaa-hero', 'gaa-hero-season', 'gaa-hero-season~2']); const T = new Fake(); T.setItem('another-site', 'theirs'); T.setItem('gaa-hero-career', '{"old":1}'); expect(restore(T, f)).toBe(true); expect(T.getItem('gaa-hero-season~2')).toBe('{"b":2}'); expect(T.getItem('gaa-hero-career')).toBeNull(); expect(T.getItem('another-site')).toBe('theirs'); });
  it('opens for somebody who has been in an online competition, whose signature is not written like the rest', () => { const S = full(), k = 'ab'.repeat(32); S.setItem('gaa-hero-key', k); expect(open(pack(S, new Date(0)))?.data['gaa-hero-key']).toBe(k); });
  it('turns away anything else', () => { for (const t of ['', 'hello', '{}', '[]', 'null', '{"game":"GAA Hero","v":1,"data":{}}', '{"game":"GAA Hero","v":1,"data":{"token":"{}"}}', '{"game":"GAA Hero","v":1,"data":{"gaa-hero":"broken{"}}']) expect(open(t), t).toBeNull(); });
  it('leaves things as they were when there is no room', () => { const f = open(pack(full(), new Date(0)))!, T = new Fake(12); T.setItem('gaa-hero-career', '{"old":1}'); expect(restore(T, f)).toBe(false); expect([...T.m]).toEqual([['gaa-hero-career', '{"old":1}']]); });
});
