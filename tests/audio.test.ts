import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { families, type Index } from '../src/audio/deck';
import { Sound } from '../src/audio/sound';
import type { Ev } from '../src/sim/types';
const dir = new URL('../public/audio/', import.meta.url), index = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8')) as Index;
describe('the recordings', () => {
  it('has everything the match asks for', () => { const F = families(Object.keys(index.fx)), C = families(Object.keys(index.crowd)); for (const k of ['kick', 'tap', 'bounce', 'slap', 'catch', 'hurl', 'clash', 'ash', 'body', 'fall', 'grunt', 'net', 'post', 'whistle', 'horn', 'hooter', 'drum', 'bodhran']) expect(F.has(k), k).toBe(true); for (const k of ['bed', 'goal', 'cheer', 'ooh', 'boo', 'whistles', 'clap']) expect(C.has(k), k).toBe(true); expect(F.get('whistle')).toHaveLength(4); expect(C.get('ooh')).toHaveLength(5); });
  it('lists each sound where it really is', () => { for (const p of Object.keys(index)) { const f = readFileSync(new URL(p + '.bin', dir)); let at = 0; for (const [k, [a, n, s]] of Object.entries(index[p])) { expect(a, k).toBe(at); at += n; expect(s, k).toBeGreaterThan(.1); expect(f[a], k).toBe(0xff); expect(f[a + 1] & 0xe0, k).toBe(0xe0); } expect(at).toBe(f.length); } });
  it('credits everyone whose recording is used', () => { const src = JSON.parse(readFileSync(new URL('../tools/audio/sources.json', import.meta.url), 'utf8')) as { id: number; by: string }[], doc = readFileSync(new URL('../docs/SOUND.md', import.meta.url), 'utf8'), used = new Set((readFileSync(new URL('../tools/audio/build.py', import.meta.url), 'utf8').match(/\b\d{5,6}\b/g) ?? []).map(Number).filter(n => n > 12000)); for (const n of used) expect(src.some(q => q.id === n), `${n}`).toBe(true); for (const q of src) expect(doc.includes(`${q.by}/sounds/${q.id}/`), q.by).toBe(true); });
  it('has hurleys clashing for as long as a ruck lasts, and no longer than one can', () => {
    let roll = 7; const dice = vi.spyOn(Math, 'random').mockImplementation(() => (roll = roll * 16807 % 2147483647) / 2147483647); // the same luck every time
    const s = new Sound(), heard: string[] = [], inside = s as unknown as { pulling(dt: number): void }; s.ok = true; s.hurl = true; s.deck = { has: () => true, play: (k: string) => { heard.push(k); return true; } } as unknown as Sound['deck']; const go = (secs: number) => { const n = heard.length; for (let i = 0; i < secs * 60; i++) inside.pulling(1 / 60); return heard.slice(n); }, ev = (type: string, o = {}) => s.event({ n: 1, type, side: 0, p: 3, ...o } as unknown as Ev);
    expect(go(2)).toEqual([]); ev('ruck'); const c = go(1.5); expect(c.filter(k => k === 'clash').length).toBeGreaterThan(1); expect(c.length).toBeLessThan(25); ev('pickup', { s: 'ruck' }); expect(go(2)).toEqual([]); ev('ruck'); go(3); expect(go(2)).toEqual([]); dice.mockRestore();
  });
});
