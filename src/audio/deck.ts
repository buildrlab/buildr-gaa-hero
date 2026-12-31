// Plays the recordings in public/audio. They are fetched after the game has started, and until they arrive (or if they
// never do) the sounds made in code are used instead. Who recorded what, and the licences: docs/SOUND.md.

/** Where a sound sits in its file: first byte, how many bytes, and how long it lasts. */
export type Clip = [at: number, bytes: number, secs: number];
export type Index = Record<string, Record<string, Clip>>;
export interface Play { v?: number; pan?: number; rate?: number; /** Seconds from now. */ at?: number; /** Seconds into the recording. */ from?: number; /** Cut it off after this long, with a short fade. */ len?: number; /** How much of the ground's echo it picks up. */ echo?: number; bus?: AudioNode }
/** The extra at each end of a bed that loops. */
const PAD = .25;

/** Recordings of the same thing, "kick0", "kick1" and on, gathered under "kick". */
export function families(names: Iterable<string>): Map<string, string[]> { const m = new Map<string, string[]>(); for (const n of names) { const k = n.replace(/\d+$/, ''); m.set(k, [...(m.get(k) ?? []), n]); } return m; }

/** The sounds wait until the players and the ground have come down the line. */
export const turn = { come: Promise.resolve() as Promise<unknown> };
export class Deck {
  /** What everything goes through: the ground's noise, the pitch, and the two people in the gantry. */
  crowd: GainNode; fx: GainNode; voice: GainNode; private echo: GainNode; /** The crowd and its echo, after it has dropped back for the commentary. */ stands: GainNode; private room: BiquadFilterNode;
  index: Index = {}; private files = new Map<string, Promise<ArrayBuffer | null>>(); private bufs = new Map<string, AudioBuffer>(); private fam = new Map<string, string[]>(); private last = new Map<string, string>(); private mid = new Map<string, Promise<AudioBuffer | null>>();
  constructor(public c: BaseAudioContext, out: AudioNode, private base = 'audio/', fans: AudioNode = out) {
    this.stands = c.createGain(); this.room = c.createBiquadFilter(); this.room.type = 'peaking'; this.room.frequency.value = 1500; this.room.Q.value = .5; this.room.gain.value = 0; this.stands.connect(this.room).connect(fans); this.crowd = c.createGain(); this.crowd.connect(this.stands); this.fx = c.createGain(); this.fx.connect(out); this.voice = c.createGain(); this.voice.connect(out);
    const v = c.createConvolver(); v.buffer = bowl(c); this.echo = c.createGain(); this.echo.gain.value = .9; this.echo.connect(v).connect(this.stands);
  }
  /** Fetch the list, then the pitch sounds, then the supporters. */
  async load(...packs: string[]) {
    await turn.come; try { this.index = await (await fetch(this.base + 'index.json', { cache: 'no-cache' })).json() as Index; } catch { return; }
    for (const p of packs) { const names = Object.keys(this.index[p] ?? {}); for (const n of names) await this.get(p, n); for (const [k, a] of families(names.filter(n => this.bufs.has(n)))) this.fam.set(k, a); }
  }
  private file(p: string) { let f = this.files.get(p); if (!f) { const all = Object.values(this.index[p] ?? {}).reduce((a, q) => a + q[1], 0); /* a new recording means a new address, so an old copy is never read with a new list */ f = fetch(`${this.base}${p}.bin?${all}`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null); this.files.set(p, f); } return f; }
  /** Unpack one sound. Kept at a lower rate than the speakers run at, which halves the memory. */
  get(p: string, n: string, keep = true): Promise<AudioBuffer | null> {
    const have = this.bufs.get(n); if (have) return Promise.resolve(have); const w = this.mid.get(n); if (w) return w;
    const job = (async () => { const q = this.index[p]?.[n], f = q && await this.file(p); if (!f) return null; const bit = () => f.slice(q[0], q[0] + q[1]); let b: AudioBuffer | null = null; try { b = await new OfflineAudioContext(1, 1, p === 'fx' ? 32000 : 24000).decodeAudioData(bit()); } catch { try { b = await this.c.decodeAudioData(bit()); } catch { return null; } } if (keep) this.bufs.set(n, b); return b; })();
    this.mid.set(n, job); void job.then(() => this.mid.delete(n)); return job;
  }
  /** Is there a recording of this, ready to play? */
  has(k: string) { return this.fam.has(k); }
  /** One of the recordings of this thing, and not the one played last time. */
  pick(k: string): string { const a = this.fam.get(k) ?? [], b = a.length > 1 ? a.filter(x => x !== this.last.get(k)) : a, n = b[Math.floor(Math.random() * b.length)] ?? ''; this.last.set(k, n); return n; }
  secs(n: string) { return this.bufs.get(n)?.duration ?? 0; }
  /** Play one of a family ("kick"), or one by its full name ("kick2"). False when there is none. */
  play(k: string, o: Play = {}): boolean { const n = this.bufs.has(k) ? k : this.pick(k), b = this.bufs.get(n); if (!b) return false; this.start(b, o); return true; }
  /** The same, handing back its gain, so that it can be faded. */
  once(n: string, o: Play) { const b = this.bufs.get(n); return b ? this.start(b, o) : null; }
  start(b: AudioBuffer, { v = 1, pan = 0, rate = 1, at = 0, from = 0, len, echo = 0, bus = this.fx }: Play): { s: AudioBufferSourceNode; g: GainNode } | null {
    if (v < .004) return null; const c = this.c, t = c.currentTime + at, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; let end: AudioNode = s.connect(g);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); end = g.connect(p); } end.connect(bus); if (echo) { const e = c.createGain(); e.gain.value = echo; end.connect(e).connect(this.echo); }
    if (len) { g.gain.setValueAtTime(v, t + len); g.gain.linearRampToValueAtTime(0, t + len + .25); s.start(t, from); s.stop(t + len + .3); } else s.start(t, from); return { s, g };
  }
  /** A bed that goes round and round. Its level is the gain that comes back. */
  bed(n: string): GainNode | null { const b = this.bufs.get(n); if (!b) return null; const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = b.duration - PAD; g.gain.value = 0; s.connect(g).connect(this.crowd); s.start(0, PAD + Math.random() * (b.duration - 2 * PAD)); return g; }
  private speech = -1; private roar = { k: 0, end: -1 };
  /** The crowd drops back while someone in the gantry is talking, most of all where words are heard, and swells again after. */
  talking(secs: number) { this.speech = this.c.currentTime + secs; this.dip(); }
  /** A big reaction is starting, 0 to 1, and lasts this long: whoever is talking needs more room to be heard over it. */
  roaring(k: number, secs: number) { const t = this.c.currentTime; if (k < this.roar.k && t < this.roar.end) return; this.roar = { k, end: t + secs }; if (t < this.speech) this.dip(); }
  private dip() { const t = this.c.currentTime, k = t < this.roar.end ? this.roar.k : 0, set = (p: AudioParam, to: number, rest: number) => { p.cancelScheduledValues(t); p.setTargetAtTime(to, t, .08); p.setTargetAtTime(rest, this.speech, .45); }; set(this.stands.gain, .6 - .27 * k, 1); set(this.room.gain, -4 - 5 * k, 0); }
}

/** The way an open ground answers a whistle: a slap off each stand, then a short wash. */
function bowl(c: BaseAudioContext): AudioBuffer {
  const n = Math.floor(c.sampleRate * 1.4), b = c.createBuffer(2, n, c.sampleRate); let r = 7; const rnd = () => { r = r * 16807 % 2147483647; return r / 1073741823.5 - 1; };
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, k = .16 + .3 * Math.exp(-t * 3); y += (rnd() - y) * k; d[i] = t < .07 ? 0 : y * Math.exp(-(t - .07) * 5) * .35 * Math.min(1, (t - .07) / .05); } for (const [t, g] of [[.093, .5], [.141, .4], [.212, .34], [.305, .2], [.42, .12]]) { const s = Math.floor((t + ch * .011) * c.sampleRate); let z = 0; for (let i = 0; i < 400; i++) { z += (rnd() - z) * .4; d[s + i] += z * g * Math.exp(-i / 90); } } }
  return b;
}
