/** Some browsers refuse to keep anything: cookies blocked, a page inside another page, or storage that is full. The game then keeps it in memory, so everything works until the page is closed. */
export class Memory implements Storage {
  private m = new Map<string, string>();
  constructor(from: [string, string][] = []) { for (const [k, v] of from) this.m.set(k, v); }
  get length() { return this.m.size; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
/** Is this visit forgotten when the page closes? */
export let forgets = false;
/** Room for a season or two. A browser with less than this left would lose the next one. */
const ROOM = 'x'.repeat(60000), TRY = 'gaa-hero-try';
export function secure(w: { localStorage: Storage }) {
  let has: [string, string][] = [];
  try { const L = w.localStorage; for (let i = 0; i < L.length; i++) { const k = L.key(i)!; has.push([k, L.getItem(k)!]); } L.setItem(TRY, ROOM); L.removeItem(TRY); return; } catch { /* blocked or full */ }
  forgets = true; Object.defineProperty(w, 'localStorage', { value: new Memory(has), configurable: true });
}
if (typeof window !== 'undefined') secure(window);
