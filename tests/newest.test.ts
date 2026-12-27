import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { VERSION } from '../src/net/net';
import { renew } from '../src/net/newest';
afterEach(() => vi.unstubAllGlobals());
const page = (v: unknown, search = '') => { const went: string[] = [], S: Record<string, string> = {}; vi.stubGlobal('location', { protocol: 'https:', pathname: '/g/', search, replace: (u: string) => went.push(u) }); vi.stubGlobal('sessionStorage', { getItem: (k: string) => S[k] ?? null, setItem: (k: string, x: string) => { S[k] = x; } }); vi.stubGlobal('fetch', async () => { if (v instanceof Error) throw v; return { json: async () => v }; }); return went; };
test('the file on the site says the same as the game', () => expect(JSON.parse(readFileSync('public/version.json', 'utf8')).v).toBe(VERSION));
test('an old copy fetches the newest one, once, and keeps the way to the friend', async () => { const w = page({ v: VERSION + 1 }, '?join=ABCDE'); expect(await renew()).toBe(true); expect(w).toEqual([`/g/?join=ABCDE&new=${VERSION + 1}`]); expect(await renew()).toBe(false); });
test('the newest copy, no connection, or rubbish: it just plays', async () => { for (const v of [{ v: VERSION }, { v: VERSION - 1 }, {}, 'x', new Error('offline')]) { const w = page(v); expect(await renew()).toBe(false); expect(w).toEqual([]); } });
