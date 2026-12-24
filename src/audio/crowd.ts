// The supporters: chants, horns, drums, clapping, whistles and the sound a crowd makes when a ball drifts wide. All made here in code.
import type { Ev, Side } from '../sim/types';
import type { Sound } from './sound';

export const RATE = 22050;
type Vowel = 'a' | 'e' | 'i' | 'o' | 'u';
/** Where each vowel rings: two resonances and how strong the second is. */
const FORM: Record<Vowel, [number, number, number]> = { a: [720, 1200, .6], e: [520, 1800, .4], i: [330, 2200, .28], o: [500, 880, .6], u: [350, 760, .4] };
/** Seconds in, how long, pitch, and the vowel. A second pitch slides to it. */
export interface Note { t: number; d: number; f: number; to?: number; v: Vowel; k?: number }

/** The vowels a crowd would sing in a name, one for each beat of it. */
export function beats(name: string): Vowel[] {
  const s = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z ]/g, '').replace(/([^aeiou ])e\b/g, '$1'), out: Vowel[] = [];
  for (const g of s.match(/[aeiou]+|(?<=[^aeiou ])y/g) ?? []) out.push(/^(ay|ai|ei|ea)/.test(g) ? 'e' : /^(ee|ie|y|i)/.test(g) ? 'i' : /^(oo|u|ou)/.test(g) ? 'u' : (g[0] as Vowel)); return out.length ? out.slice(0, 4) : ['o'];
}
/** Many untrained voices singing the same notes, none of them quite together. */
export function voices(notes: Note[], n = 22, seed = 1): Float32Array {
  let r = seed * 7919 + 1; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; }, end = Math.max(...notes.map(q => q.t + q.d)) + .5, out = new Float32Array(Math.ceil(end * RATE)), men = [...Array(n)].map(() => ({ det: 1 + (rnd() - .5) * .07, oct: rnd() < .62 ? .5 : rnd() < .8 ? 1 : 1.5, lag: rnd() * .085, k: .6 + rnd() * .6, w: 4 + rnd() * 2.5, ph: rnd() }));
  for (const q of notes) {
    const L = Math.ceil((q.d + .2) * RATE), raw = new Float32Array(L);
    for (const m of men) { let ph = rnd(), a = Math.floor(m.lag * RATE); const D = Math.floor(q.d * RATE), at = .035 * RATE, rel = .12 * RATE; for (let i = 0; i + a < L && i < D + rel; i++) { const u = Math.min(1, i / D), f = (q.to ? q.f + (q.to - q.f) * u : q.f) * m.det * m.oct * (1 + .012 * Math.sin(m.w * 6.28 * i / RATE + m.ph * 6)); ph += f / RATE; ph -= Math.floor(ph); const env = Math.min(1, i / at) * (i > D ? Math.max(0, 1 - (i - D) / rel) : 1); raw[i + a] += ((2 * ph - 1) * .8 + (rnd() - .5) * .7) * env * m.k; } }
    const [f1, f2, g2] = FORM[q.v], start = Math.floor(q.t * RATE); for (const [f, g, bw] of [[f1, 1, 130], [f2, g2, 190], [2900, .1, 420]]) { const R = Math.exp(-Math.PI * bw / RATE), c1 = 2 * R * Math.cos(6.2832 * f / RATE), c2 = -R * R, norm = (1 - R) * 1.6; let y1 = 0, y2 = 0; for (let i = 0; i < L; i++) { const y = raw[i] * norm + c1 * y1 + c2 * y2; y2 = y1; y1 = y; if (start + i < out.length) out[start + i] += y * g * (q.k ?? 1); } }
  }
  let top = 0; for (const x of out) top = Math.max(top, Math.abs(x)); if (top) for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] / top * 1.5) / 1.1; return out;
}
/** Scattered hands coming down on each beat. */
export function claps(at: number[], n = 30, seed = 3): Float32Array {
  let r = seed * 104729; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; }, out = new Float32Array(Math.ceil((Math.max(...at) + .3) * RATE)); for (const t of at) for (let j = 0; j < n; j++) { const s = Math.floor((t + rnd() * .038) * RATE), len = Math.floor((.012 + rnd() * .02) * RATE), k = .3 + rnd() * .7, tone = .25 + rnd() * .5; let y = 0; for (let i = 0; i < len * 3 && s + i < out.length; i++) { y += ((rnd() * 2 - 1) - y) * tone; out[s + i] += y * k * Math.exp(-i / len * 1.6); } }
  let top = 0; for (const x of out) top = Math.max(top, Math.abs(x)); for (let i = 0; i < out.length; i++) out[i] /= top || 1; return out;
}
/** The name twice over and a clap to finish, as it comes down off a terrace. */
export function chantOf(name: string): Note[] { const B = beats(name), one = B.length > 2 ? .24 : .32, N: Note[] = []; for (const rep of [0, 1]) B.forEach((v, i) => { const last = i === B.length - 1; N.push({ t: rep * (one * B.length + .42) + i * one, d: last ? one + .12 : one * .82, f: last ? 294 : 349, v }); }); return N; }

interface Scene { /** How full of noise the place is, 0 to 1. */ size: number; /** How much of the crowd is the home side's. */ share: number }
export class Crowd {
  B = new Map<string, AudioBuffer>(); names: [string, string] = ['', '']; scene: Scene = { size: 1, share: .5 }; next = 9; streak = 0; side: Side = 0; busy = 0; now = 0; making: (() => void)[] = [];
  constructor(public snd: Sound) {}
  /** Learn the songs for this match. They are made one at a time, so that nothing stutters. */
  meet(home: string, away: string, scene: Scene) {
    this.names = [home, away]; this.scene = scene; this.next = 8 + Math.random() * 8; this.streak = 0; this.busy = 0; for (const k of [...this.B.keys()]) if (k.startsWith('sing')) this.B.delete(k); const put = (k: string, f: () => Float32Array) => { if (!this.B.has(k)) this.making.push(() => { if (!this.snd.c) return; const d = f(), b = this.snd.c.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); this.B.set(k, b); }); };
    this.making = []; put('sing0', () => voices(chantOf(home), 20, 5)); put('sing1', () => voices(chantOf(away), 16, 9)); put('ooh', () => voices([{ t: 0, d: 1.15, f: 392, to: 262, v: 'o' }], 26, 2)); put('yes', () => voices([{ t: 0, d: .22, f: 330, to: 440, v: 'e' }, { t: .2, d: 1.3, f: 440, to: 392, v: 'a' }], 26, 4)); put('clap3', () => claps([0, .3, .6])); put('clap5', () => claps([0, .36, .72, .9, 1.08])); put('jeer', () => voices([{ t: 0, d: 1.5, f: 247, to: 220, v: 'u' }], 22, 7)); put('ole', () => voices([{ t: 0, d: .3, f: 330, v: 'o' }, { t: .34, d: .8, f: 392, v: 'e' }], 24, 8));
  }
  private play(k: string, v: number, at = 0, pan = 0, rate = 1) { const c = this.snd.c, b = this.B.get(k); if (!c || !b || v < .004) return; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v * this.scene.size; p.pan.value = pan; s.connect(g).connect(p).connect(this.snd.out); s.start(c.currentTime + at); }
  private part(s: Side) { return s === 0 ? this.scene.share : 1 - this.scene.share; }
  /** An air horn from somewhere in the stand. */
  horn(s: Side, at = 0, d = .5, v = 1) { const c = this.snd.c; if (!c) return; const t = c.currentTime + at, g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner(), base = (s ? 392 : 415) * (.97 + Math.random() * .06), k = .05 * v * this.scene.size * (.5 + this.part(s)); f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = .7; p.pan.value = (s ? .5 : -.5) + (Math.random() - .5) * .6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + .025); g.gain.setValueAtTime(k, t + d); g.gain.linearRampToValueAtTime(0, t + d + .07); for (const m of [1, 1.26, 1.502]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * m * .96, t); o.frequency.linearRampToValueAtTime(base * m, t + .05); o.connect(f); o.start(t); o.stop(t + d + .1); } f.connect(g).connect(p).connect(this.snd.out); }
  drum(at: number, v: number) { const c = this.snd.c; if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(128, t); o.frequency.exponentialRampToValueAtTime(58, t + .16); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * this.scene.size, t + .004); g.gain.exponentialRampToValueAtTime(.0006, t + .24); o.connect(g).connect(this.snd.out); o.start(t); o.stop(t + .26); }
  /** Whistles from the terrace while the other side stand over a free. */
  jeer(s: Side) { const c = this.snd.c; if (!c) return; const n = Math.round(9 * this.part(s) * this.scene.size); for (let i = 0; i < n; i++) { const t = c.currentTime + Math.random() * 2.2, f = 1900 + Math.random() * 900, d = .3 + Math.random() * .6, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.frequency.setValueAtTime(f * .8, t); o.frequency.linearRampToValueAtTime(f, t + d * .4); o.frequency.linearRampToValueAtTime(f * .72, t + d); p.pan.value = Math.random() * 1.6 - .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.011 + Math.random() * .012, t + .05); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(p).connect(this.snd.out); o.start(t); o.stop(t + d + .02); } this.play('jeer', .16 * this.part(s), .1); }
  /** One side finds its voice. */
  sing(s: Side, v = 1) { const k = this.part(s) * v, pan = s ? .3 : -.3, len = this.B.get('sing' + s)?.duration ?? 2; this.busy = this.now + len + 1.4; this.play('sing' + s, .55 * k, 0, pan); this.play('clap3', .42 * k, len - .35, pan); for (const q of [0, .3, .6]) this.drum(len - .35 + q, .2 * k); if (Math.random() < .5) { this.play('sing' + s, .62 * k, len + .7, pan); this.play('clap3', .46 * k, len * 2 + .35, pan); this.busy += len + 1; } }
  private clapping(s: Side) { const k = this.part(s), pan = s ? .3 : -.3; for (const r of [0, 1, 2]) { this.play('clap5', (.26 + r * .1) * k, r * 1.62, pan); for (const q of [0, .36, .72, .9, 1.08]) this.drum(r * 1.62 + q, (.13 + r * .05) * k); } this.busy = this.now + 5; }
  /** Between big moments: whoever is on top makes the noise. */
  tick(dt: number, live: boolean) {
    this.now += dt; if (this.snd.ok) this.making.shift()?.(); if (!live || (this.next -= dt) > 0 || this.now < this.busy) return; this.next = 10 + Math.random() * 15; const s: Side = Math.random() < (Math.abs(this.streak) > 1 ? .8 : .5) ? this.side : Math.random() < this.scene.share ? 0 : 1, x = Math.random(); if (x < .45) this.sing(s); else if (x < .72) this.clapping(s); else for (let i = 0, t = 0; i < 2 + Math.floor(Math.random() * 3); i++) { const d = .16 + Math.random() * .4; this.horn(s, t, d); t += d + .14; }
  }
  event(e: Ev) {
    if (!this.snd.ok) return; const s = e.side, o = (1 - s) as Side, scored = e.type === 'goal' || e.type === 'two' || e.type === 'point'; if (scored) { this.streak = this.side === s ? this.streak + 1 : 1; this.side = s; }
    switch (e.type) {
      case 'goal': this.play('yes', .95 * (.35 + this.part(s)), .02); for (let i = 0; i < 5; i++) this.horn(s, .5 + i * .42 + Math.random() * .2, .25 + Math.random() * .5, 1.2); this.next = 0; this.busy = this.now + 4.2; break;
      case 'two': this.play('yes', .7 * (.35 + this.part(s)), .02); this.horn(s, .7, .6); this.horn(s, 1.45, .3); this.next = Math.min(this.next, 4); break;
      case 'point': this.play('yes', .36 * (.3 + this.part(s)), .02, 0, 1.04); if (Math.random() < .3) this.horn(s, .6, .4, .8); if (this.streak >= 3) { this.next = Math.min(this.next, 2.5); } break;
      case 'wide': if (e.s === 'shot') this.play('ooh', .5 * (.3 + this.part(s)), .05); break;
      case 'save': case 'post': this.play('ooh', .75, 0, 0, 1.08); break;
      case 'block': this.play('ooh', .3, 0, 0, 1.16); break;
      case 'catch': if (e.v === 1 && e.s === 'contest') this.play('ooh', .24 * (.4 + this.part(s)), 0, 0, 1.2); break;
      case 'penalty': this.play('yes', .5 * (.3 + this.part(s))); break;
      case 'free': if (e.v) this.jeer(o); break;
      case 'card': this.play('jeer', (e.s === 'red' ? .6 : .32) * (.25 + this.part(s)), .3); break;
      case 'full': for (let i = 0; i < 9; i++) this.horn(i % 3 ? this.side : (1 - this.side) as Side, .8 + i * .5 + Math.random() * .4, .2 + Math.random() * .8, 1.1); this.next = 3.5; break;
      case 'throwin': this.play('yes', .5, .1); this.horn(0, .4, .7); this.horn(1, 1.3, .5); break;
    }
  }
}
