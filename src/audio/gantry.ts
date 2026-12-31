// The two recorded voices. A sentence is put together from pieces: the words, which are recorded once, and the surnames and
// counties, which are recorded apart, calm and excited. How they were made: docs/SOUND.md.
import { turn, type Clip, type Deck } from './deck';
import { idOf } from './lines';
/** voice.json: every piece of speech in say.bin, and for each name the size of its two takes in who/<name>.bin. */
interface Voices { /** Changes whenever the recordings do, so that an old copy is never used. */ v: string; say: Record<string, Clip>; /** The same for lines that only some games need, each lot in a file of its own: say-rules.bin and so on. */ more?: Record<string, Record<string, Clip>>; who: Record<string, [calm: number, loud: number]>; same: Record<string, string> }
export type Part = { say: string; v: 0 | 1 } | { who: string };
/** How a name is filed: small letters, no accents. */
export const slug = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
export const countySlug = (s: string) => 'c-' + slug(s);

/** Files of which a match only needs a few pieces, so they are fetched a piece at a time: numbers, the names of the ovals and what to do in a drill. */
const PIECES = ['totals', 'sixes', 'school'];

export class Gantry {
  private V: Voices | null = null; private pack: ArrayBuffer | null = null; private few = false; private extras: string[] = []; private packs = new Map<string, Promise<ArrayBuffer>>(); private bufs = new Map<string, AudioBuffer>(); private names = new Map<string, [AudioBuffer, AudioBuffer]>(); private asked = new Set<string>(); private now: { s: AudioBufferSourceNode; g: GainNode }[] = []; private turn = 0;
  /** How many pieces stay unpacked. */ keep = 60;
  constructor(private d: Deck, private base = 'audio/') {}
  get ready() { return !!this.V; }
  /** On a phone each line is fetched when it is first said, so that a match costs about a megabyte. Otherwise they all come at once. */
  async load(few = false) {
    await turn.come; try { const V = await (await fetch(this.base + 'voice.json', { cache: 'no-cache' })).json() as Voices, url = `${this.base}say.bin?${V.v}`; if (!few) { const r = await fetch(url); if (!r.ok) return; this.pack = await r.arrayBuffer(); } this.few = few; this.V = V; this.extra(...this.extras); const w = [...this.asked]; this.asked.clear(); this.meet(w); } catch { /* the browser's own voice, then */ }
  }
  /** The lines this kind of match needs on top of the usual ones. */
  extra(...packs: string[]) { this.extras = packs; if (this.V && !this.few) for (const n of packs) if (this.V.more?.[n] && !PIECES.includes(n)) void this.whole(n).catch(() => {}); }
  private from(n: string) { return `${this.base}say${n && '-' + n}.bin?${this.V!.v}`; }
  private whole(n: string) { let p = this.packs.get(n); if (!p) { p = fetch(this.from(n)).then(r => { if (!r.ok) throw new Error('no voice'); return r.arrayBuffer(); }); p.catch(() => this.packs.delete(n)); this.packs.set(n, p); } return p; }
  /** Where a line is: the file and the place in it. What to do in each drill of the newer games is in say-school.bin. */
  private find(id: string): [string, Clip] | null { const V = this.V, q = V?.say[id]; if (q) return ['', q]; for (const n of [...this.extras, 'school']) { const c = V?.more?.[n]?.[id]; if (c) return [n, c]; } return null; }
  private file(k: string) { return this.V?.same[k] ?? k; }
  /** Fetch the names of the people in this match. */
  meet(slugs: string[]): Promise<unknown> {
    if (!this.V) { for (const s of slugs) this.asked.add(s); return Promise.resolve(); }
    return Promise.all(slugs.map(async s => { const k = this.file(s), n = this.V!.who[k]; if (!n || this.names.has(k) || this.asked.has(k)) return; this.asked.add(k); try { const r = await fetch(`${this.base}who/${k}.bin?${this.V!.v}`); if (!r.ok) return; const b = await r.arrayBuffer(); this.names.set(k, [await this.open(b.slice(0, n[0])), await this.open(b.slice(n[0], n[0] + n[1]))]); } catch { this.asked.delete(k); } }));
  }
  /** Drop everybody from the last match. */
  clear() { this.names.clear(); this.asked.clear(); }
  private async open(b: ArrayBuffer) { try { return await new OfflineAudioContext(1, 1, 24000).decodeAudioData(b.slice(0)); } catch { return this.d.c.decodeAudioData(b); } }
  knows(p: Part) { return 'who' in p ? this.names.has(this.file(p.who)) : !!this.find(idOf(p.v, p.say)); }
  /** Already unpacked, if it is. */
  private held(p: Part, loud: boolean): AudioBuffer | null { if ('who' in p) return this.names.get(this.file(p.who))?.[loud ? 1 : 0] ?? null; const id = idOf(p.v, p.say), b = this.bufs.get(id); if (b) { this.bufs.delete(id); this.bufs.set(id, b); } return b ?? null; }
  private async piece(p: Part, loud: boolean): Promise<AudioBuffer | null> {
    const have = this.held(p, loud); if (have || 'who' in p) return have; const id = idOf(p.v, p.say), q = this.find(id); if (!q) return null; const b = await this.open(await this.bytes(q[0], q[1][0], q[1][1])); this.bufs.set(id, b); while (this.bufs.size > this.keep) this.bufs.delete(this.bufs.keys().next().value!); return b;
  }
  private async bytes(n: string, at: number, len: number): Promise<ArrayBuffer> {
    if (!n && this.pack) return this.pack.slice(at, at + len); if (n && (!this.few && !PIECES.includes(n) || this.packs.has(n))) return (await this.whole(n)).slice(at, at + len);
    const r = await fetch(this.from(n), { headers: { Range: `bytes=${at}-${at + len - 1}` } }); if (!r.ok) throw new Error('no voice'); const b = await r.arrayBuffer(); if (r.status === 206) return b; if (n) this.packs.set(n, Promise.resolve(b)); else this.pack = b; /* this server sends the whole file or nothing */ return b.slice(at, at + len);
  }
  /** How long this will take to say. */
  secs(parts: Part[]) { let t = 0; for (const p of parts) t += .1 + ('who' in p ? this.names.get(this.file(p.who))?.[0].duration ?? .6 : this.find(idOf(p.v, p.say))?.[1][2] ?? 1); return t; }
  /** Say it, cutting off whatever is being said. */
  async speak(parts: Part[], loud: boolean, vol: number) {
    this.hush(); const my = ++this.turn, ready = parts.map(p => this.held(p, loud)); if (ready.every(b => b)) { this.line(parts, ready, loud, vol); return; }
    let B: (AudioBuffer | null)[]; try { B = await Promise.all(parts.map(p => this.piece(p, loud))); } catch { return; } if (my === this.turn) this.line(parts, B, loud, vol);
  }
  private line(parts: Part[], B: (AudioBuffer | null)[], loud: boolean, vol: number) {
    this.d.talking(this.secs(parts)); const second = parts.some(p => 'v' in p && p.v === 1); let at = .03;
    B.forEach((b, i) => { if (!b) return; const h = this.d.start(b, { v: vol * (loud ? 1.3 : 1.1), at, pan: second ? .12 : -.06, bus: this.d.voice }); if (h) this.now.push(h); const next = parts[i + 1]; at += b.duration + (next && 'who' in next ? .05 : loud ? .07 : .12); });
  }
  /** Unpack everything, for the listening desk. */
  async warm() { this.keep = 1e9; for (const k of [this.V?.say, ...this.extras.map(n => this.V?.more?.[n])].flatMap(q => Object.keys(q ?? {}))) await this.piece({ v: +k[0] as 0 | 1, say: k.slice(2) }, false); }
  /** Stop talking, without a click. */
  hush() { this.turn++; const t = this.d.c.currentTime; for (const { s, g } of this.now) { try { g.gain.setTargetAtTime(0, t, .03); s.stop(t + .2); } catch { /* it had already finished */ } } this.now = []; }
}
