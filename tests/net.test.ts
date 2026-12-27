// Two friends who can only meet through a message server, as on two mobile networks.
// @ts-expect-error a plain script
import { relay } from '../tools/lib/relay.mjs'; import { afterAll, beforeAll, expect, test, vi } from 'vitest'; import { Net, Tally, type NetMsg } from '../src/net/net';
const PORT = 9147, S = relay(PORT); const wait = (ms: number) => new Promise(r => setTimeout(r, ms)), until = async (f: () => boolean, ms = 9000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('waited too long: ' + f); await wait(20); } };
let store: Record<string, string> = {}; const everyone: Net[] = []; const someone = () => { store = {}; const n = new Net(); everyone.push(n); const got: NetMsg[] = [], pics: number[] = [], log: string[] = []; n.onMsg = m => got.push(m); n.onFrame = b => pics.push(new Uint8Array(b)[0]); n.onOpen = () => log.push('open'); n.onAway = () => log.push('away'); n.onBack = () => log.push('back'); n.onClose = w => log.push('closed ' + w); return { n, got, pics, log }; };
beforeAll(() => { vi.stubGlobal('window', globalThis); vi.stubGlobal('location', { search: `?road=relay&relay=127.0.0.1:${PORT}` }); vi.stubGlobal('sessionStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } }); }); afterAll(async () => { for (const n of everyone) { n.closed = false; n.close(false); } await wait(100); S.close(); vi.unstubAllGlobals(); });
test('they meet, and everything said arrives once and in order', async () => {
  const H = someone(), G = someone(), code = await H.n.create(); await G.n.join(code); await until(() => H.n.open); expect([H.n.relayed, G.n.relayed]).toEqual([true, true]);
  for (let i = 0; i < 40; i++) { H.n.send({ t: 'a', i }); G.n.send({ t: 'b', i }); } await until(() => H.got.length === 40 && G.got.length === 40); expect(G.got.map(m => m.i)).toEqual([...Array(40).keys()]); expect(H.got.map(m => m.i)).toEqual([...Array(40).keys()]);
  for (let i = 0; i < 10; i++) { H.n.frame(new Uint8Array([i, 1, 2]).buffer); await wait(35); } await until(() => G.pics.length >= 5); expect(G.pics.length).toBeLessThan(8); G.n.send({ t: 'in', i: 1 }); await until(() => H.got.length === 41);
  // a third person with the same code is told so, and disturbs nobody
  const X = someone(); await expect(X.n.join(code)).rejects.toMatchObject({ type: 'full' }); H.n.send({ t: 'c' }); await until(() => G.got.length === 41); expect(X.got).toEqual([]);
  G.n.close(); await until(() => H.log.length === 2); expect(H.log).toEqual(['open', 'closed Your friend left the match.']);
}, 240000);
test('the server goes down in the middle, and what was said meanwhile arrives when it is back', async () => {
  const H = someone(), G = someone(); await G.n.join(await H.n.create()); await until(() => H.n.open); S.stop(); for (let i = 0; i < 5; i++) H.n.send({ t: 'a', i }); await wait(300); expect(G.got).toEqual([]); S.start(); await until(() => G.got.length === 5, 15000); expect(G.got.map(m => m.i)).toEqual([0, 1, 2, 3, 4]); H.n.close(); G.n.close();
}, 240000);
test('the friend loads the page again, or opens the link in a new tab, and is let back in', async () => {
  const H = someone(), G = someone(), code = await H.n.create(); await G.n.join(code); await until(() => H.n.open); G.n.slip(); await until(() => H.log.includes('away')); G.n.closed = true;
  const again = someone(); await again.n.join(code); await until(() => H.log.includes('back')); H.n.send({ t: 'hello again' }); again.n.send({ t: 'me too' }); await until(() => again.got.length === 1 && H.got.length === 1); H.n.close(); again.n.close();
}, 240000);
test('the friend can knock before anybody is there', async () => { const G = someone(), H = someone(); let waits = 0; G.n.onWait = () => waits++; const p = G.n.join('ABCDE'); await wait(6000); expect(waits).toBeGreaterThan(0); vi.spyOn(crypto, 'getRandomValues').mockImplementationOnce((a: any) => { a.set([0, 1, 2, 3, 4]); return a; }); expect(await H.n.create()).toBe('ABCDE'); await p; expect(G.n.open).toBe(true); H.n.close(); G.n.close(); }, 240000);
test('of several servers the quickest is used, and a slow one only when the others fall silent', async () => {
  const n = someone().n as any, now = performance.now(), road = (name: string, rtt: number, direct = false, quiet = 0) => ({ name, rtt, direct, bad: 0, open: true, last: now - quiet, who: '', msg: () => true, frame: () => true, shut: () => {} }); const far = road('far', 330), near = road('near', 57), other = road('other', 45), line = road('line', 60, true);
  n.roads = [far, near]; expect(n.best().name).toBe('near'); n.roads.push(other); expect(n.best().name, 'no hopping for the sake of a few milliseconds').toBe('near'); near.last -= 4000; expect(n.best().name).toBe('other'); n.roads.push(line); expect(n.best().name).toBe('line'); line.last -= 4000; expect(n.best().direct).toBe(false);
});
const LIMITED = 9148, search = (ports: number[]) => vi.stubGlobal('location', { search: `?road=relay&relay=${ports.map(p => '127.0.0.1:' + p).join(',')}` });
/** Plays for a while: thirty pictures a second one way and the buttons the other way. */
const play = async (H: ReturnType<typeof someone>, G: ReturnType<typeof someone>, secs: number) => { const at: number[] = []; G.n.onFrame = () => at.push(performance.now()); const T = setInterval(() => H.n.frame(new Uint8Array([1, 2, 3]).buffer), 33); let last = 0; const B = setInterval(() => { const now = performance.now(); if (now - last >= G.n.beat * 1000) { last = now; G.n.send({ t: 'in' }); } }, 10); await wait(secs * 1000); clearInterval(T); clearInterval(B); const late = at.filter(t => t > performance.now() - 6000); let gap = 0; for (let i = 1; i < late.length; i++) gap = Math.max(gap, late[i] - late[i - 1]); return { rate: late.length / 6, gap }; };
test('a server that passes on only ten messages a second is noticed, and the match goes by another', async () => {
  const L = relay(LIMITED, { most: 10 }); try { search([LIMITED, PORT]); const H = someone(), G = someone(); await G.n.join(await H.n.create()); await until(() => H.n.open); const q = await play(H, G, 16); expect(q.rate).toBeGreaterThan(12); expect(q.gap).toBeLessThan(250); H.n.close(); G.n.close(); await wait(400); } finally { L.close(); search([PORT]); }
}, 240000);
test('and when there is no other, it is sent only as much as it takes, evenly', async () => {
  const L = relay(LIMITED, { most: 10 }); try { search([LIMITED]); const H = someone(), G = someone(); await G.n.join(await H.n.create()); await until(() => H.n.open); const q = await play(H, G, 20); expect(q.rate).toBeGreaterThan(4.5); expect(q.gap).toBeLessThan(420); const d = L.dropped; await play(H, G, 6); expect(L.dropped - d).toBeLessThan(8); H.n.close(); G.n.close(); await wait(400); } finally { L.close(); search([PORT]); }
}, 240000);
test('a line that only stalls is not taken for one that drops messages', () => { const T = new Tally(); let got = 0, caught = 0; for (let s = 1; s < 60; s++) { if (s % 9 > 1) got = s * 15 - 2; if (T.report(s * 15, got)) caught++; } expect(caught).toBe(0); const U = new Tally(); let bad = 0; for (let s = 1; s < 10; s++) if (U.report(s * 15, s * 10)) bad++; expect(bad).toBeGreaterThan(1); });
test('a phone that is busy for twelve seconds does not take the friend for gone', async () => {
  const H = someone(), G = someone(); await G.n.join(await H.n.create()); await until(() => H.n.open); await wait(1200); const real = performance.now.bind(performance); let skip = 0; const spy = vi.spyOn(performance, 'now').mockImplementation(() => real() + skip); skip = 12000; await wait(2500); spy.mockRestore(); expect(H.log).toEqual(['open']); expect(G.log).toEqual(['open']); H.n.close(); G.n.close();
}, 240000);
