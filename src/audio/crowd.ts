// The supporters: cheers, groans, horns, drums, clapping, whistles and chants. Recordings when they have arrived (deck.ts), and made here in code when they have not.
import { total, type Ev, type Score, type SetType, type Side } from '../sim/types';
import { slug } from './gantry';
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

interface Scene { /** How full of noise the place is, 0 to 1. */ size: number; /** How much of the crowd is the home side's. */ share: number; /** A final, or a day in Croke Park. */ big?: boolean; /** The teams go round behind a band first. */ parade?: boolean }
/** What the crowd can see of the match. */
export interface View { phase: string; poss: Side; dir: [number, number]; score: [Score, Score]; half: number; min: number; shot: { side: Side } | null; set: { type: SetType; side: Side; shot: boolean; x: number } | null }
/** How much of a roar each thing brings, and for how many seconds, so that the commentary can be heard over it. */
const ROAR: Partial<Record<Ev['type'], [k: number, secs: number]>> = { goal: [1, 7], full: [1, 7], two: [.8, 4], save: [.6, 3], post: [.6, 2.5], penalty: [.6, 3], point: [.6, 3], over: [.7, 3.5], wide: [.4, 2.5], card: [.4, 3], throwin: [.4, 3] };
/** The shouts from the stand that would be heard at an Australian ground too. */
const OZ = [1, 3, 6, 7, 8, 9, 10];
export class Crowd {
  B = new Map<string, AudioBuffer>(); names: [string, string] = ['', '']; scene: Scene = { size: 1, share: .5 }; next = 9; streak = 0; side: Side = 0; busy = 0; now = 0; making: (() => void)[] = [];
  constructor(public snd: Sound) {}
  /** The end of the anthem and the roar that follows it, before the big days. Nobody in the gantry talks over it. */
  private band: { g: GainNode; end: number } | null = null;
  get solemn() { return !!this.band && !!this.snd.c && this.snd.c.currentTime < this.band.end; }
  anthem() { const d = this.real, n = d?.pick('anthem'); if (!d || !n || !d.has('anthem')) return; const h = d.once(n, { v: .95, from: 5.2, echo: .1, bus: d.crowd }); if (h) this.band = { g: h.g, end: this.snd.c!.currentTime + 6.3 }; }
  /** Learn the songs for this match. They are made one at a time, so that nothing stutters. */
  meet(home: string, away: string, scene: Scene) {
    this.names = [home, away]; this.scene = scene; this.next = 8 + Math.random() * 8; this.streak = 0; this.busy = 0; this.quarter = true; this.hushBand(.3); if (scene.big && !scene.parade) this.anthem(); /* before a final, the drums of the parade come first */ for (const k of [...this.B.keys()]) if (k.startsWith('sing')) this.B.delete(k); const put = (k: string, f: () => Float32Array) => { if (!this.B.has(k)) this.making.push(() => { if (!this.snd.c) return; const d = f(), b = this.snd.c.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); this.B.set(k, b); }); };
    this.making = []; put('sing0', () => voices(chantOf(home), 20, 5)); put('sing1', () => voices(chantOf(away), 16, 9)); put('ooh', () => voices([{ t: 0, d: 1.15, f: 392, to: 262, v: 'o' }], 26, 2)); put('yes', () => voices([{ t: 0, d: .22, f: 330, to: 440, v: 'e' }, { t: .2, d: 1.3, f: 440, to: 392, v: 'a' }], 26, 4)); put('clap3', () => claps([0, .3, .6])); put('clap5', () => claps([0, .36, .72, .9, 1.08])); put('jeer', () => voices([{ t: 0, d: 1.5, f: 247, to: 220, v: 'u' }], 22, 7)); put('ole', () => voices([{ t: 0, d: .3, f: 330, v: 'o' }, { t: .34, d: .8, f: 392, v: 'e' }], 24, 8));
  }
  private play(k: string, v: number, at = 0, pan = 0, rate = 1) { const c = this.snd.c, b = this.B.get(k); if (!c || !b || v < .004) return; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v * this.scene.size; p.pan.value = pan; s.connect(g).connect(p).connect(this.snd.out); s.start(c.currentTime + at); }
  /** The recordings of supporters, once they are here. */
  private get real() { const d = this.snd.deck; return d?.has('goal') ? d : null; }
  /** One recorded reaction from one side's supporters: louder the more of them there are, and from their end of the ground. */
  private cry(k: string, s: Side, v: number, at = 0, len?: number) { const d = this.real; if (!d) return; const p = this.part(s); d.play(k, { v: v * (.35 + .75 * p) * (.35 + .65 * this.scene.size), pan: (s ? .35 : -.35) * (1 - p) * 1.4, rate: .96 + Math.random() * .08, at, len, bus: d.crowd }); }
  /** Thrown in before the band had finished. */
  hushBand(secs: number) { const b = this.band; if (b && this.snd.c) b.g.gain.setTargetAtTime(0, this.snd.c.currentTime, secs / 3); this.band = null; }
  private part(s: Side) { return s === 0 ? this.scene.share : 1 - this.scene.share; }
  /** An air horn from somewhere in the stand. */
  horn(s: Side, at = 0, d = .5, v = 1) { if (this.snd.afl) return; const c = this.snd.c, D = this.real; if (!c) return; if (D) { const n = d > .5 ? ['horn0', 'horn1', 'horn2'] : ['horn3', 'horn4', 'horn0']; D.play(n[Math.floor(Math.random() * 3)], { v: .13 * v * this.scene.size * (.5 + this.part(s)), pan: (s ? .5 : -.5) + (Math.random() - .5) * .6, rate: .92 + Math.random() * .14, at, len: d, echo: .25, bus: D.crowd }); return; } const t = c.currentTime + at, g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner(), base = (s ? 392 : 415) * (.97 + Math.random() * .06), k = .05 * v * this.scene.size * (.5 + this.part(s)); f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = .7; p.pan.value = (s ? .5 : -.5) + (Math.random() - .5) * .6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k, t + .025); g.gain.setValueAtTime(k, t + d); g.gain.linearRampToValueAtTime(0, t + d + .07); for (const m of [1, 1.26, 1.502]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * m * .96, t); o.frequency.linearRampToValueAtTime(base * m, t + .05); o.connect(f); o.start(t); o.stop(t + d + .1); } f.connect(g).connect(p).connect(this.snd.out); }
  drum(at: number, v: number) { if (this.snd.afl) return; const c = this.snd.c, D = this.real; if (!c) return; if (D) { D.play('drum', { v: v * 1.5 * this.scene.size, at, rate: .97 + Math.random() * .06, echo: .2, bus: D.crowd }); return; } const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(128, t); o.frequency.exponentialRampToValueAtTime(58, t + .16); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * this.scene.size, t + .004); g.gain.exponentialRampToValueAtTime(.0006, t + .24); o.connect(g).connect(this.snd.out); o.start(t); o.stop(t + .26); }
  /** Whistles from the terrace while the other side stand over a free. */
  jeer(s: Side, brief = false) { const c = this.snd.c; if (!c) return; if (this.real) { this.cry('whistles', s, brief ? .4 : .6, 0, brief ? 1.6 : 3 + Math.random() * 2.5); if (!brief && Math.random() < .4) this.cry('boo', s, .3, .3); return; } const n = Math.round(9 * this.part(s) * this.scene.size); for (let i = 0; i < n; i++) { const t = c.currentTime + Math.random() * 2.2, f = 1900 + Math.random() * 900, d = .3 + Math.random() * .6, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.frequency.setValueAtTime(f * .8, t); o.frequency.linearRampToValueAtTime(f, t + d * .4); o.frequency.linearRampToValueAtTime(f * .72, t + d); p.pan.value = Math.random() * 1.6 - .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.011 + Math.random() * .012, t + .05); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(p).connect(this.snd.out); o.start(t); o.stop(t + d + .02); } this.play('jeer', .16 * this.part(s), .1); }
  /** One side finds its voice. */
  sing(s: Side, v = 1) { if (this.real) { this.rally(s, v); return; } const k = this.part(s) * v, pan = s ? .3 : -.3, len = this.B.get('sing' + s)?.duration ?? 2; this.busy = this.now + len + 1.4; this.play('sing' + s, .55 * k, 0, pan); this.play('clap3', .42 * k, len - .35, pan); for (const q of [0, .3, .6]) this.drum(len - .35 + q, .2 * k); if (Math.random() < .5) { this.play('sing' + s, .62 * k, len + .7, pan); this.play('clap3', .46 * k, len * 2 + .35, pan); this.busy += len + 1; } }
  /** Drums and hands from one end, building. */
  private rally(s: Side, v = 1) { const k = this.part(s) * v, beat = .5 + Math.random() * .08, x = Math.random(), pat = x < .5 ? [0, 1, 2, 2.5, 3] : x < .8 ? [0, 1, 1.5, 2, 3] : [0, .5, 1, 2, 2.5, 3]; const bars = 3 + Math.floor(Math.random() * 3); for (let b = 0; b < bars; b++) for (const q of pat) this.drum((b * 4 + q) * beat + Math.random() * .012, (.13 + .05 * b / bars) * k); this.urge(s, bars * 4 * beat - .4); this.cry('clap', s, .5 * v, beat * 4); this.busy = this.now + bars * 4 * beat + 2; }
  private clapping(s: Side) { if (this.real) { this.cry('clap', s, .75); this.busy = this.now + 7; return; } const k = this.part(s), pan = s ? .3 : -.3; for (const r of [0, 1, 2]) { this.play('clap5', (.26 + r * .1) * k, r * 1.62, pan); for (const q of [0, .36, .72, .9, 1.08]) this.drum(r * 1.62 + q, (.13 + r * .05) * k); } this.busy = this.now + 5; }
  private pulse = 0; private stood = '';
  /** A close match with little time left. */
  private tense(m: View) { const d = Math.abs(total(m.score[0]) - total(m.score[1])); return m.score[0].six ? d < 10 && m.half === 4 && m.min > 14 : m.score[0].o === undefined ? d < 4 && m.half % 2 === 0 && m.min > 26 : d < 7 && m.half === 4 && m.min > 13; }
  /** How the ground sounds between the cheers: rising as an attack comes, louder again with the ball in the air, and holding its breath over a free that matters. */
  feel(m: View, ballX: number, dt: number) {
    const late = this.tense(m), S = m.set?.shot ? m.set : null, on = m.shot?.side ?? m.poss, up = m.phase === 'play' ? Math.max(0, Math.min(1, (ballX * m.dir[on] - 10) / 36)) : 0;
    const k = S ? 0 : up * .5 + (m.shot ? .45 : 0) + (late ? .15 : 0) + (this.snd.ruck > 0 ? .45 : 0); this.pulse += (k - this.pulse) * Math.min(1, dt * (k > this.pulse ? 4 : 1.5)); this.snd.ambience(.25 + this.pulse * .75, dt, S ? late ? .35 : .75 : 1);
  }
  /** The net has moved. */
  erupt() { this.pulse = 1; }
  /** A free at the posts: the other side's supporters whistle at the man over it, once. */
  watch(m: View) { const S = m.set, k = S?.shot && S.type !== '45' ? `${S.type}${S.side}${Math.round(S.x)}` : ''; if (k && k !== this.stood) this.jeer((1 - S!.side) as Side, this.tense(m)); this.stood = k; }
  private shoutIn = 6; private callIn = 4;
  /** One person near the microphone, who says what one person in the stand would. */
  private heckle(which: number[], at = 0, v = 1) { if (this.snd.afl) which = which.filter(n => OZ.includes(n)); if (!which.length) return; const d = this.snd.deck, n = 'fan' + which[Math.floor(Math.random() * which.length)]; if (d?.has('fan')) { d.play(n, { v: .2 * v * (.6 + Math.random() * .5), pan: Math.random() * 1.6 - .8, rate: .93 + Math.random() * .13, at, echo: .2, bus: d.crowd }); this.shoutIn = 9 + Math.random() * 14; } }
  /** The supporters calling for their county, and the players calling for the ball. */
  private urge(s: Side, at = 0) { if (this.snd.afl) return; const d = this.snd.deck, k = `up-${slug(this.names[s])}-`; if (d?.has(k)) d.play(k, { v: .24 * (.4 + this.part(s)), pan: (s ? .5 : -.5) + Math.random() * .4 - .2, rate: .94 + Math.random() * .12, at, echo: .22, bus: d.crowd }); }
  private chatter(dt: number) {
    const d = this.snd.deck, near = this.snd.level > .5; if ((this.shoutIn -= dt) <= 0) { if (Math.random() < .35) { this.urge(Math.random() < this.scene.share ? 0 : 1); this.shoutIn = 8 + Math.random() * 14; } else this.heckle(near ? [2, 3, 5, 9] : [1, 6, 7, 9, 12]); }
    if ((this.callIn -= dt) <= 0) { this.callIn = 5 + Math.random() * 9; if (d?.has('call')) d.play(Math.random() < .8 ? 'call' : 'keep', { v: .17 + Math.random() * .1, pan: this.snd.ear.pan * .7 + Math.random() * .5 - .25, rate: .93 + Math.random() * .14, echo: .25 }); }
  }
  /** Between big moments: whoever is on top makes the noise. */
  tick(dt: number, live: boolean) {
    this.now += dt; if (this.snd.ok) this.making.shift()?.(); if (live) this.chatter(dt); if (!live || (this.next -= dt) > 0 || this.now < this.busy) return; this.next = 10 + Math.random() * 15; if (this.snd.afl && this.real) { const w: Side = Math.random() < this.scene.share ? 0 : 1; if (Math.random() < .55) this.clapping(w); else this.cry('cheer', w, .35, 0, 3); return; } const s: Side = Math.random() < (Math.abs(this.streak) > 1 ? .8 : .5) ? this.side : Math.random() < this.scene.share ? 0 : 1, x = Math.random(); if (x < .45) this.sing(s); else if (x < .72) this.clapping(s); else for (let i = 0, t = 0; i < 2 + Math.floor(Math.random() * 3); i++) { const d = .16 + Math.random() * .4; this.horn(s, t, d); t += d + .14; }
  }
  event(e: Ev) {
    if (!this.snd.ok) return; const s = e.side, o = (1 - s) as Side, scored = e.type === 'goal' || e.type === 'two' || e.type === 'point' || e.type === 'over'; if (scored) { this.streak = this.side === s ? this.streak + 1 : 1; this.side = s; }
    if (this.snd.afl && this.oval(e, s, o)) return; if (this.real) { this.react(e, s, o); return; }
    switch (e.type) {
      case 'goal': this.play('yes', .95 * (.35 + this.part(s)), .02); for (let i = 0; i < 5; i++) this.horn(s, .5 + i * .42 + Math.random() * .2, .25 + Math.random() * .5, 1.2); this.next = 0; this.busy = this.now + 4.2; break;
      case 'two': this.play('yes', .7 * (.35 + this.part(s)), .02); this.horn(s, .7, .6); this.horn(s, 1.45, .3); this.next = Math.min(this.next, 4); break;
      case 'over': case 'point': this.play('yes', .36 * (.3 + this.part(s)), .02, 0, 1.04); if (Math.random() < .3) this.horn(s, .6, .4, .8); if (this.streak >= 3) { this.next = Math.min(this.next, 2.5); } break;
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
  /** What an Australian crowd does that an Irish one doesn't. True if that is the whole of it. */
  private oval(e: Ev, s: Side, o: Side): boolean {
    const d = this.real, cry = (k: string, w: Side, v: number, at = 0, len?: number) => this.cry(k, w, v, at, len);
    switch (e.type) {
      case 'throwin': if (!this.quarter) return true; this.quarter = false; cry('cheer', 0, .8, .3); cry('cheer', 1, .7, .4); d?.roaring(.5, 3); return true;
      case 'half': this.quarter = true; return false;
      case 'mark': if (e.v === 1) { cry('cheer', s, .7, .05, 3); cry('ooh', o, .25, .05, 2); d?.roaring(.4, 2.5); } else if (Math.random() < .25) cry('clap', s, .25, .1, 1.6); return true;
      case 'held': d?.roaring(.5, 2); this.ball(s); return true;
      case 'foul': if (e.s === 'holding') { d?.roaring(.6, 3); cry('cheer', o, .6, .05, 2.6); } else if (Math.random() < .4) cry('boo', s, .35, .3, 2.6); return true;
      case 'fifty': cry('boo', o, .7, .3); cry('cheer', s, .5, .1, 3); return true;
      case 'spoil': if (Math.random() < .3) cry('ooh', o, .25, 0, 1.4); return true;
      case 'hop': if (Math.random() < .4) cry('cheer', s, .22, 0, 1.6); return true;
      case 'behind': d?.roaring(.7, 3); cry('ooh', s, .4, .05, 2.2); cry('clap', s, .3, .7, 2); if (e.p >= 0) cry('cheer', o, .22, .4, 2.2); return true;
      case 'post': d?.roaring(.6, 2.5); cry('ooh', s, .7); return true;
      case 'wide': d?.roaring(.4, 2.5); cry('ooh', s, .5); cry('cheer', o, .35, .4, 2.2); return true;
      case 'free': return false;
    } return false;
  }
  private quarter = true;
  /** "Ball!" from thousands of people at once, when a man is caught with it. */
  private ball(s: Side) { const d = this.real; if (!d) return; if (this.snd.deck?.has('ball')) d.play('ball', { v: .55 * (.35 + .75 * this.part(s)) * (.35 + .65 * this.scene.size), pan: (s ? .35 : -.35) * (1 - this.part(s)), rate: .94 + Math.random() * .1, at: .25 + Math.random() * .2, echo: .3, bus: d.crowd }); this.cry('cheer', s, .22, .3, 1.8); }
  /** How recorded supporters take each thing that happens. The same act pleases one end and sickens the other. */
  private react(e: Ev, s: Side, o: Side) {
    const cry = (k: string, w: Side, v: number, at = 0, len?: number) => this.cry(k, w, v, at, len), big = ROAR[e.type]; if (big && (e.type !== 'wide' || e.s === 'shot')) this.real?.roaring(...big);
    switch (e.type) {
      case 'goal': cry('goal', s, 1.1, .05); cry('ooh', o, .25, .15); for (let i = 0; i < 4; i++) this.horn(s, 1.1 + i * .5 + Math.random() * .3, .3 + Math.random() * .6, 1.1); if (this.part(s) > .4) for (let i = 0; i < 8; i++) this.drum(2.4 + i * .3, .15 * this.part(s)); this.next = 3; this.busy = this.now + 8; break;
      case 'two': cry('cheer', s, .95, .04); cry('goal', s, .4, .1, 4); this.horn(s, .9, .6); this.horn(s, 1.7, .3); this.next = Math.min(this.next, 6); break;
      case 'behind': cry('clap', s, .4, .1, 2); if (Math.random() < .4) cry('ooh', s, .3); break;
      case 'held': cry('cheer', s, .3, .05, 1.8); break;
      case 'over': case 'point': cry('cheer', s, (e.s === 'free' ? .42 : .55) + Math.min(.2, this.streak * .05), .06, 3 + Math.random() * 2); if (Math.random() < .3) this.horn(s, .8, .4, .8); if (this.streak >= 3) this.next = Math.min(this.next, 5); break;
      case 'wide': if (e.s === 'shot') { if (Math.random() < .3) this.heckle([10], .5); cry('ooh', s, .6, .02); if (Math.random() < .4) cry('cheer', o, .22, .5, 2); } break;
      case 'short': cry('ooh', s, .3); break;
      case 'save': cry('ooh', o, .85); cry('cheer', s, .5, .5, 3); break;
      case 'post': cry('ooh', 0, .75); cry('ooh', 1, .75, .05); break;
      case 'block': cry('ooh', s, .4, 0, 1.6); break;
      case 'steal': case 'tackle': if (Math.random() < .35) cry('cheer', s, .26, .1, 1.6); break;
      case 'pickup': if (e.s === 'ruck') cry('cheer', s, .36, .1, 2); break;
      case 'step': cry('cheer', s, .32, .1, 1.8); break;
      case 'hit': if ((e.v ?? 0) > 3) cry('ooh', s, .4, .05, 1.5); break;
      case 'catch': if (e.v === 1 && e.s === 'contest') cry('cheer', s, .36, .08, 2); break;
      case 'foul': if (e.p >= 0 && Math.random() < .55) cry('ooh4', o, .4, .1, 2.4); if (Math.random() < .5) this.heckle([0, 4, 11, 13], .4 + Math.random() * .8, 1.2); break;
      case 'penalty': cry('cheer', s, .9); cry('boo', o, .5, .4); break;
      case 'card': cry(e.s === 'red' ? 'boo' : 'ooh4', s, e.s === 'red' ? .8 : .45, .3); if (e.s === 'red') cry('cheer', o, .5, .2, 3); break;
      case 'hawk': cry('ooh', 0, .3); break;
      case 'verdict': if (e.v) cry('cheer', s, .8); else cry('cheer', o, .6); break;
      case 'pen': if (!e.v && e.s !== 'frees') { cry('ooh', s, .7); cry('goal', o, .7, .15, 5); } break;
      case 'free': if (e.v) this.jeer(o); break;
      case 'half': cry('clap', 0, .8, .8); cry('clap', 1, .6, 1.1); break;
      case 'full': { const w = e.side; cry('goal', w, 1.05, .6); cry('cheer', w, .8, 3); cry('clap', o, .5, 5); for (let i = 0; i < 6; i++) this.horn(w, 1.4 + i * .7 + Math.random() * .4, .3 + Math.random() * .7, 1.1); this.next = 9; break; }
      case 'throwin': if (this.solemn) this.hushBand(1); cry('cheer', 0, .75, .1); cry('cheer', 1, .7, .2); this.horn(0, .6, .7); this.horn(1, 1.6, .5); break;
    }
  }
}
