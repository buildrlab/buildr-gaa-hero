// The two recorded voices. A sentence is put together from pieces: the words, which are recorded once, and the surnames and
// counties, which are recorded apart, calm and excited. How they were made: docs/SOUND.md.
import type { Clip, Deck } from './deck';
import { idOf } from './lines';
/** voice.json: every piece of speech in say.bin, and for each name the size of its two takes in who/<name>.bin. */
interface Voices { /** Changes whenever the recordings do, so that an old copy is never used. */ v: string; say: Record<string, Clip>; who: Record<string, [calm: number, loud: number]>; same: Record<string, string> }
export type Part = { say: string; v: 0 | 1 } | { who: string };
/** How a name is filed: small letters, no accents. */
export const slug = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
export const countySlug = (s: string) => 'c-' + slug(s);

export class Gantry {
  private V: Voices | null = null; private pack: ArrayBuffer | null = null; private url = ''; private bufs = new Map<string, AudioBuffer>(); private names = new Map<string, [AudioBuffer, AudioBuffer]>(); private asked = new Set<string>(); private now: { s: AudioBufferSourceNode; g: GainNode }[] = []; private turn = 0;
  /** How many pieces stay unpacked. */ keep = 60;
  constructor(private d: Deck, private base = 'audio/') {}
  get ready() { return !!this.V; }
  /** On a phone each line is fetched when it is first said, so that a match costs about a megabyte. Otherwise they all come at once. */
  async load(few = false) {
    try { const V = await (await fetch(this.base + 'voice.json', { cache: 'no-cache' })).json() as Voices, url = `${this.base}say.bin?${V.v}`; if (!few) { const r = await fetch(url); if (!r.ok) return; this.pack = await r.arrayBuffer(); } this.url = url; this.V = V; const w = [...this.asked]; this.asked.clear(); this.meet(w); } catch { /* the browser's own voice, then */ }
  }
  private file(k: string) { return this.V?.same[k] ?? k; }
  /** Fetch the names of the people in this match. */
  meet(slugs: string[]): Promise<unknown> {
    if (!this.V) { for (const s of slugs) this.asked.add(s); return Promise.resolve(); }
    return Promise.all(slugs.map(async s => { const k = this.file(s), n = this.V!.who[k]; if (!n || this.names.has(k) || this.asked.has(k)) return; this.asked.add(k); try { const r = await fetch(`${this.base}who/${k}.bin?${this.V!.v}`); if (!r.ok) return; const b = await r.arrayBuffer(); this.names.set(k, [await this.open(b.slice(0, n[0])), await this.open(b.slice(n[0], n[0] + n[1]))]); } catch { this.asked.delete(k); } }));
  }
  /** Drop everybody from the last match. */
  clear() { this.names.clear(); this.asked.clear(); }
  private async open(b: ArrayBuffer) { try { return await new OfflineAudioContext(1, 1, 24000).decodeAudioData(b.slice(0)); } catch { return this.d.c.decodeAudioData(b); } }
  knows(p: Part) { return 'who' in p ? this.names.has(this.file(p.who)) : !!this.V?.say[idOf(p.v, p.say)]; }
  /** Already unpacked, if it is. */
  private held(p: Part, loud: boolean): AudioBuffer | null { if ('who' in p) return this.names.get(this.file(p.who))?.[loud ? 1 : 0] ?? null; const id = idOf(p.v, p.say), b = this.bufs.get(id); if (b) { this.bufs.delete(id); this.bufs.set(id, b); } return b ?? null; }
  private async piece(p: Part, loud: boolean): Promise<AudioBuffer | null> {
    const have = this.held(p, loud); if (have || 'who' in p) return have; const id = idOf(p.v, p.say), q = this.V?.say[id]; if (!q) return null; const b = await this.open(await this.bytes(q[0], q[1])); this.bufs.set(id, b); while (this.bufs.size > this.keep) this.bufs.delete(this.bufs.keys().next().value!); return b;
  }
  private async bytes(at: number, n: number): Promise<ArrayBuffer> {
    if (this.pack) return this.pack.slice(at, at + n); const r = await fetch(this.url, { headers: { Range: `bytes=${at}-${at + n - 1}` } }); if (!r.ok) throw new Error('no voice'); const b = await r.arrayBuffer(); if (r.status === 206) return b; this.pack = b; /* this server sends the whole file or nothing */ return b.slice(at, at + n);
  }
  /** How long this will take to say. */
  secs(parts: Part[]) { let t = 0; for (const p of parts) t += .1 + ('who' in p ? this.names.get(this.file(p.who))?.[0].duration ?? .6 : this.V?.say[idOf(p.v, p.say)]?.[2] ?? 1); return t; }
  /** Say it, cutting off whatever is being said. */
  async speak(parts: Part[], loud: boolean, vol: number) {
    this.hush(); const my = ++this.turn, ready = parts.map(p => this.held(p, loud)); if (ready.every(b => b)) { this.line(parts, ready, loud, vol); return; }
    const B: (AudioBuffer | null)[] = []; try { for (const p of parts) B.push(await this.piece(p, loud)); } catch { return; } if (my === this.turn) this.line(parts, B, loud, vol);
  }
  private line(parts: Part[], B: (AudioBuffer | null)[], loud: boolean, vol: number) {
    this.d.talking(this.secs(parts)); const second = parts.some(p => 'v' in p && p.v === 1); let at = .03;
    B.forEach((b, i) => { if (!b) return; const h = this.d.start(b, { v: vol * (loud ? 1.3 : 1.1), at, pan: second ? .12 : -.06, bus: this.d.voice }); if (h) this.now.push(h); const next = parts[i + 1]; at += b.duration + (next && 'who' in next ? .05 : loud ? .07 : .12); });
  }
  /** Unpack everything, for the listening desk. */
  async warm() { this.keep = 1e9; for (const k of Object.keys(this.V?.say ?? {})) await this.piece({ v: +k[0] as 0 | 1, say: k.slice(2) }, false); }
  /** Stop talking, without a click. */
  hush() { this.turn++; const t = this.d.c.currentTime; for (const { s, g } of this.now) { try { g.gain.setTargetAtTime(0, t, .03); s.stop(t + .2); } catch { /* it had already finished */ } } this.now = []; }
}
