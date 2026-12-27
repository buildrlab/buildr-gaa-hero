import { VERSION } from './net';
/** Browsers keep a page for ten minutes, and a tab can stay open for days. Two friends with different copies can't play each other, so ask which one is the newest, and fetch it if this one is older. True when the page is about to load again. */
export async function renew(keep: Record<string, string> = {}): Promise<boolean> {
  if (!/^https?:$/.test(location.protocol)) return false;
  try {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 2500), r = await fetch(`version.json?${Date.now()}`, { cache: 'no-store', signal: stop.signal }); clearTimeout(t); const v = Number((await r.json() as { v?: unknown }).v); if (!(v > VERSION)) return false;
    const key = 'gaa-hero-renewed'; if (sessionStorage.getItem(key) === String(v)) return false; sessionStorage.setItem(key, String(v)); /* once only: a page that stays old must still open */
    const q = new URLSearchParams(location.search); q.set('new', String(v)); for (const k in keep) q.set(k, keep[k]); location.replace(`${location.pathname}?${q}`); return true;
  } catch { return false; /* no connection, or a place that has no such file: play what is here */ }
}
