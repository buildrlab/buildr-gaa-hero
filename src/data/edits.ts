// Panels the person has changed: a county's names in jersey order, the first fifteen and then the substitutes. Kept in this browser only.
const KEY = 'gaa-hero-panels';
type Shelf = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
let ALL: Record<string, string[]> | null = null, off = 0;
const shelf = (): Shelf | null => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };
export const LONGEST = 26, LEAST = 15;
/** Letters, spaces and the marks that names have. Nothing else, because names are kept in lists parted by commas. */
export const cleanMan = (s: unknown) => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{M}' .’-]/gu, '').replace(/’/g, "'").replace(/\s+/g, ' ').trim().slice(0, LONGEST).trim();
/** What is wrong with this list, if anything: the number of the jersey, from 1, and why. */
export function listProblem(L: string[]): [number, string] | null {
  const seen = new Map<string, number>(); for (const [i, n] of L.entries()) {
    if (n.split(' ').length < 2) return [i + 1, `Number ${i + 1} needs a first name and a surname.`]; const k = n.toLowerCase(), at = seen.get(k);
    if (at !== undefined) return [i + 1, `Numbers ${at} and ${i + 1} have the same name.`]; seen.set(k, i + 1);
  } return null;
}
function all() {
  if (ALL) return ALL; ALL = {}; try { const x = JSON.parse(shelf()?.getItem(KEY) ?? '{}') as Record<string, unknown>; for (const k in x) { const L = Array.isArray(x[k]) ? (x[k] as unknown[]).map(cleanMan) : []; if (L.length >= LEAST && L.length <= 40 && !listProblem(L)) ALL[k] = L; } } catch { /* nothing usable was saved */ } return ALL;
}
/** This county's changed panel, or nothing if it is as published. */
export const editOf = (id: string, code: string): string[] | undefined => (off ? undefined : all()[`${code} ${id}`]);
/** Keeps a changed panel, or with no list goes back to the published one. */
export function setEdit(id: string, code: string, L: string[] | null) {
  const A = all(), k = `${code} ${id}`; if (L) A[k] = L.map(cleanMan); else delete A[k];
  try { if (Object.keys(A).length) shelf()?.setItem(KEY, JSON.stringify(A)); else shelf()?.removeItem(KEY); } catch { /* private window: it lasts until the page closes */ }
}
/** Does something with the panels as published, for matches that must be the same for everybody. */
export function asPublished<T>(f: () => T): T { off++; try { return f(); } finally { off--; } }
/** Forgets what was read, so that a restored file is taken up. */
export const rereadEdits = () => { ALL = null; };
