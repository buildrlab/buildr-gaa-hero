// Everything the game remembers lives in this browser. Here it is put in a file, read back from one, and shelved so that several seasons can go on at once.
/** Just enough of the browser's storage to be tried without a browser. */
export interface Store { readonly length: number; key(i: number): string | null; getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
/** What belongs to this device only: a half-played match, and who this is in an online match. */
const HERE = new Set(['gaa-hero-tape', 'gaa-hero-me']), OURS = /^gaa-hero(-[a-z-]+(~[1-9])?)?$/;
interface File { game: 'GAA Hero'; v: 1; saved: string; data: Record<string, string> }

const keysOf = (S: Store) => Array.from({ length: S.length }, (_, i) => S.key(i)!).filter(k => OURS.test(k) && !HERE.has(k)).sort();
export function pack(S: Store, when: Date): string { const data: Record<string, string> = {}; for (const k of keysOf(S)) data[k] = S.getItem(k)!; return JSON.stringify({ game: 'GAA Hero', v: 1, saved: when.toISOString(), data } satisfies File); }
/** The file's contents, or null if it isn't one of ours. Each part is checked again when the game reads it. */
export function open(text: string): File | null {
  let f: File; try { f = JSON.parse(text) as File; } catch { return null; } if (!f || f.game !== 'GAA Hero' || f.v !== 1 || !f.data || typeof f.data !== 'object') return null; const L = Object.entries(f.data);
  if (!L.length || !L.every(([k, v]) => OURS.test(k) && !HERE.has(k) && typeof v === 'string')) return null; try { for (const [k, v] of L) if (k !== 'gaa-hero-key' || !/^[0-9a-f]{64}$/.test(v) /* who this is in online competitions, which is not written like the rest */) JSON.parse(v); } catch { return null; } return f;
}
/** Puts the file in place of what is here. If it doesn't fit, everything goes back as it was. */
export function restore(S: Store, f: File): boolean {
  const was = keysOf(S).map(k => [k, S.getItem(k)!] as const), half = S.getItem('gaa-hero-tape'); try { for (const [k] of was) S.removeItem(k); S.removeItem('gaa-hero-tape'); for (const k in f.data) S.setItem(k, f.data[k]); return true; }
  catch { for (const k in f.data) S.removeItem(k); for (const [k, v] of was) S.setItem(k, v); if (half !== null) S.setItem('gaa-hero-tape', half); return false; }
}

/** How many can be put away besides the one being played. */
export const SHELF = 3;
const spot = (key: string, i: number) => `${key}~${i}`;
export function shelved(S: Store, key: string): { i: number; x: unknown }[] { const out: { i: number; x: unknown }[] = []; for (let i = 1; i <= SHELF; i++) { const t = S.getItem(spot(key, i)); if (t) try { out.push({ i, x: JSON.parse(t) }); } catch { /* not ours to mend */ } } return out; }
export const roomOn = (S: Store, key: string) => { for (let i = 1; i <= SHELF; i++) if (S.getItem(spot(key, i)) === null) return i; return 0; };
/** Changes the one being played for the one in place `i`, which may be empty. Nothing is lost if the browser runs out of room. */
export function swap(S: Store, key: string, i: number): boolean {
  const now = S.getItem(key), then = S.getItem(spot(key, i)); try { if (then !== null) S.removeItem(spot(key, i)); if (now !== null) S.removeItem(key); if (now !== null) S.setItem(spot(key, i), now); if (then !== null) S.setItem(key, then); return true; }
  catch { S.removeItem(key); S.removeItem(spot(key, i)); if (now !== null) S.setItem(key, now); if (then !== null) S.setItem(spot(key, i), then); return false; }
}
export const drop = (S: Store, key: string, i: number) => S.removeItem(i ? spot(key, i) : key);
