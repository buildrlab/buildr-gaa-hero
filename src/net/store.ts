// Where online competitions are kept: free public stores (Nostr relays) that anybody may write to without an account. Every entry is signed by the device that made it, so nobody can write in somebody else's name. Each one goes to several stores, everybody keeps a copy, and whoever looks in puts back whatever a store has lost.
import * as secp from '@noble/secp256k1';
export interface Ev { id: string; pubkey: string; created_at: number; kind: number; tags: string[][]; content: string; sig: string }
/** Each answered, took an entry from a new player and gave it back when this was written. They are run by different people. */
const STORES = ['wss://relay.primal.net', 'wss://nos.lol', 'wss://relay.snort.social', 'wss://nostr.mom', 'wss://offchain.pub'], KIND = 30078, KEEP_DAYS = 200;
export const stores = () => { const q = new URLSearchParams(location.search).get('store'); return q ? q.split(',').map(x => 'ws://' + x) : STORES; };
const enc = new TextEncoder(), hex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, '0')).join(''), raw = (h: string) => new Uint8Array(h.match(/../g)!.map(x => parseInt(x, 16)));
export const sha = async (t: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(t))));
const digest = (e: Omit<Ev, 'id' | 'sig'>) => sha(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]));
export const nameIn = (e: Ev) => e.tags.find(t => t[0] === 'd')?.[1] ?? '';
const slot = (e: Ev) => e.pubkey + '|' + nameIn(e), newer = (a: Ev, b?: Ev) => !b || a.created_at > b.created_at || a.created_at === b.created_at && a.id < b.id;

/** This device's own signature, made the first time it is needed. */
export class Pen {
  readonly me: string; private last = 0;
  constructor(private secret: string) { this.me = hex(secp.schnorr.getPublicKey(raw(secret))); }
  static mine(S: Storage): Pen { let k = ''; try { k = S.getItem('gaa-hero-key') ?? ''; } catch { /* a private window */ } if (!/^[0-9a-f]{64}$/.test(k)) { k = hex(secp.utils.randomSecretKey()); try { S.setItem('gaa-hero-key', k); } catch { /* then it lasts as long as the page */ } } return new Pen(k); }
  /** `room` is the competition it belongs to, and `name` what it is: the same name again takes the place of the old one. */
  async write(room: string, name: string, body: unknown, also: string[] = []): Promise<Ev> {
    const at = Math.max(Math.floor(Date.now() / 1000), this.last + 1); this.last = at; const e = { pubkey: this.me, created_at: at, kind: KIND, tags: [['d', name], ['t', room], ...also.map(t => ['t', t]), ['expiration', String(at + KEEP_DAYS * 86400)]], content: JSON.stringify(body) }, id = await digest(e); return { ...e, id, sig: hex(await secp.schnorr.signAsync(raw(id), raw(this.secret))) };
  }
}
const H64 = /^[0-9a-f]{64}$/;
/** Is it whole, and did whoever it names really sign it? */
export async function genuine(x: unknown): Promise<boolean> { const e = x as Ev; try { return !!e && H64.test(e.id) && H64.test(e.pubkey) && /^[0-9a-f]{128}$/.test(e.sig) && e.kind === KIND && Number.isInteger(e.created_at) && e.created_at < Date.now() / 1000 + 900 && typeof e.content === 'string' && e.content.length < 20000 && Array.isArray(e.tags) && e.tags.length < 12 && e.tags.every(t => Array.isArray(t) && t.every(s => typeof s === 'string' && s.length < 200)) && await digest(e) === e.id && await secp.schnorr.verifyAsync(raw(e.sig), raw(e.id), raw(e.pubkey)); } catch { return false; } }

/** Everything about one room, kept up to date from all the stores at once. */
export class Room {
  /** The newest of each entry. */ private all = new Map<string, Ev>(); private lines: { url: string; ws: WebSocket | null; tries: number; has: Set<string>; done: boolean; again: number }[] = []; private shut = false; /** At least one store has told all it knows. */ ready = false;
  /** `watch`: only looking, as in the list of open competitions, so nothing is put back. */
  constructor(readonly room: string, known: Ev[], private onChange: () => void, private onReady: () => void = () => {}, private watch = false) { for (const e of known) this.all.set(slot(e), e); for (const url of stores()) { const L = { url, ws: null, tries: 0, has: new Set<string>(), done: false, again: 0 }; this.lines.push(L); this.open(L); } if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.wake); }
  get events() { return [...this.all.values()]; }
  /** How many stores are answering. */ get up() { return this.lines.filter(l => l.done).length; }
  private slept = 0; private wake = () => { if (document.hidden) this.slept = Date.now(); else if (this.slept && Date.now() - this.slept > 3000) this.fresh(); };
  /** After a sleep the lines may be dead without knowing it. */ fresh() { for (const L of this.lines) { const w = L.ws; L.ws = null; L.done = false; L.tries = 0; clearTimeout(L.again); try { w?.close(); } catch { /* gone */ } this.open(L); } }
  private open(L: Room['lines'][number]) {
    if (this.shut) return; let w: WebSocket; try { w = new WebSocket(L.url); } catch { return; } L.ws = w; L.done = false; L.has.clear(); const slow = window.setTimeout(() => { if (L.ws === w && !L.done) w.close(); }, 12000);
    w.onopen = () => w.send(JSON.stringify(['REQ', 'gh', { kinds: [KIND], '#t': [this.room], limit: 500 }]));
    w.onmessage = m => { if (L.ws !== w) return; let d: unknown; try { d = JSON.parse(String(m.data)); } catch { return; } if (!Array.isArray(d)) return; if (d[0] === 'EVENT') void this.take(d[2] as Ev, L); else if (d[0] === 'OK') { const f = this.waits.get(String(d[1])); if (d[2]) { L.has.add(String(d[1])); f?.(true); } } else if (d[0] === 'EOSE') { L.done = true; L.tries = 0; clearTimeout(slow); void this.busy.then(() => { if (L.ws !== w) return; if (!this.watch) for (const e of this.all.values()) if (!L.has.has(e.id)) this.put(L, e); if (!this.ready) { this.ready = true; this.onReady(); } }); } };
    w.onerror = () => { /* it closes next, and that is where it tries again */ };
    w.onclose = () => { clearTimeout(slow); if (L.ws !== w) return; L.ws = null; L.done = false; if (!this.shut) L.again = window.setTimeout(() => this.open(L), Math.min(20000, 1000 * 2 ** L.tries++)); };
  }
  private busy: Promise<void> = Promise.resolve();
  private take(e: Ev, L: Room['lines'][number]) { return this.busy = this.busy.then(async () => { if (!e || typeof e !== 'object' || !Array.isArray(e.tags)) return; const old = this.all.get(slot(e)); if (old?.id === e.id) { L.has.add(e.id); return; } if (this.shut || !newer(e, old) || !e.tags.some(t => t[0] === 't' && t[1] === this.room) || !await genuine(e)) return; L.has.add(e.id); this.all.set(slot(e), e); this.onChange(); }).catch(() => {}); }
  private put(L: Room['lines'][number], e: Ev) { if (L.ws?.readyState === 1) L.ws.send(JSON.stringify(['EVENT', e])); }
  private waits = new Map<string, (ok: boolean) => void>();
  /** Sends it to every store. True once one of them has it. If none answers now it goes out when one does, for as long as the page is open, and again the next time this room is opened. */
  add(e: Ev): Promise<boolean> { const old = this.all.get(slot(e)); if (newer(e, old)) this.all.set(slot(e), e); this.onChange(); return new Promise(ok => { const t = setTimeout(() => { this.waits.delete(e.id); ok(false); }, 8000); this.waits.set(e.id, () => { clearTimeout(t); this.waits.delete(e.id); ok(true); }); for (const L of this.lines) if (L.done) this.put(L, e); }); }
  /** Signs it and sends it in one go. */ async add2(pen: Pen, name: string, body: unknown, also: string[] = []) { return this.add(await pen.write(this.room, name, body, also)); }
  close() { if (this.shut) return; this.shut = true; if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.wake); for (const L of this.lines) { clearTimeout(L.again); const w = L.ws; setTimeout(() => { try { w?.close(); } catch { /* gone */ } }, 1500 /* what was just sent may still be on its way */); } }
}
