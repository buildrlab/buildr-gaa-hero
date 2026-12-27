// Turns the signed entries of one competition into who is in it, the draw and the results, believing only what each of them may say. Also this device's own copy of the competitions it is in.
import { cleanName, validComp, validDraw, validReport, type Comp, type Draw, type Entry, type Report } from '../game/comps';
import { nameIn, type Ev } from './store';

export const ROOM = (id: string) => `gaahero-${id}`, OPEN = 'gaahero-open', AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** The code belongs to the organiser's signature and the moment it was made, so an entry by anybody else under that code is not taken for the real one. */
export function idFor(by: string, made: number): string { let a = 2166136261, b = 3735928559; for (const ch of `${by}|${made}`) { a = Math.imul(a ^ ch.charCodeAt(0), 16777619) >>> 0; b = Math.imul(b ^ a, 2246822507) >>> 0; b = (b ^ b >>> 13) >>> 0; } let out = ''; for (let i = 0; i < 6; i++) { const v = i < 3 ? a : b; out += AB[Math.floor(v / 31 ** (i % 3)) % 31]; } return out; }
const RUDE = /fuck|shit|nigg|fagg|wank|hitler|nazi|porn|\b(cunts?|rape|rapist|sex|paki|dick|cock|pussy|slut|whore|penis|vagina)\b/i;
export const decent = (n: string) => !RUDE.test(n.replace(/[.\-'’ ]+/g, ' ')) && !RUDE.test(n.replace(/[^\p{L}]/gu, ''));
/** A name as others will see it, or a plain stand-in for one that isn't fit to show. */
const shown = (n: unknown) => { const c = cleanName(n); return c && decent(c) ? c : 'Player'; };
export interface Book { c: Comp; people: Entry[]; draw: Draw | null; reports: Report[]; moved: Map<number, number> }

export function compIn(e: Ev): Comp | null { let c: Comp; try { c = JSON.parse(e.content) as Comp; } catch { return null; } return validComp(c) && c.by === e.pubkey && nameIn(e) === `${ROOM(c.id)}-c` && c.id === idFor(c.by, c.made) ? { ...c, name: decent(c.name) ? c.name : 'Competition' } : null; }
export function bookOf(id: string, evs: Ev[], known: (team: string, c: Comp) => boolean): Book | null {
  const R = ROOM(id), c = evs.map(e => (nameIn(e) === `${R}-c` ? compIn(e) : null)).find(x => x?.id === id); if (!c) return null; const B: Book = { c, people: [], draw: null, reports: [], moved: new Map() }, out = new Set(c.out);
  for (const e of evs) { const n = nameIn(e); if (!n.startsWith(R + '-')) continue; let x: unknown; try { x = JSON.parse(e.content); } catch { continue; } const k = n.slice(R.length + 1), at = e.created_at * 1000;
    if (k === 'e') { const p = x as { name: string; team: string; at: number; out?: boolean }; if (p && !p.out && !out.has(e.pubkey) && typeof p.team === 'string' && known(p.team, c)) B.people.push({ who: e.pubkey, name: shown(p.name), team: p.team, at: Number.isFinite(p.at) ? Math.min(p.at, at) : at }); }
    else if (k === 'd') { if (e.pubkey === c.by && validDraw(x, c, t => known(t, c))) B.draw = { ...x, field: x.field.map(p => ({ ...p, name: p.who ? shown(p.name) : '' })) }; }
    else if (/^m\d{1,2}$/.test(k)) { if (e.pubkey === c.by) B.moved.set(+k.slice(1), at); }
    else if (k[0] === 'r' && validReport(x) && k === `r${x.fx}`) B.reports.push({ fx: x.fx, text: x.text, pts: x.pts, win: x.win, ...(x.pens ? { pens: true } : {}), who: e.pubkey, at }); }
  B.people.sort((a, b) => a.at - b.at || (a.who < b.who ? -1 : 1)); return B;
}

const KEY = 'gaa-hero-comps', MOST = 12;
export interface Kept { id: string; at: number; ev: Ev[] }
export interface Shelf { v: 1; /** The name last used. */ nick: string; list: Kept[] }
export function shelf(S: Storage): Shelf { try { const x = JSON.parse(S.getItem(KEY) ?? 'null') as Shelf; if (x?.v === 1 && Array.isArray(x.list)) return { v: 1, nick: cleanName(x.nick), list: x.list.filter(k => k && /^[A-Z0-9]{6}$/.test(k.id) && Array.isArray(k.ev) && k.ev.every(e => e && typeof e.id === 'string' && Array.isArray(e.tags) && typeof e.content === 'string')) }; } catch { /* starts afresh */ } return { v: 1, nick: '', list: [] }; }
export function putShelf(S: Storage, x: Shelf) { x.list = x.list.sort((a, b) => b.at - a.at).slice(0, MOST); for (;;) try { S.setItem(KEY, JSON.stringify(x)); return; } catch { if (x.list.length < 2) return; x.list.pop(); /* no room: the oldest goes, and it is still in the stores */ } }
