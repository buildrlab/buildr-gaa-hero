// The sound of the ground. Recordings (deck.ts) once they have arrived; until then, or without them, everything is made here in code.
import type { Ev } from '../sim/types';
import { Deck, type Play } from './deck';
import { Gantry } from './gantry';
import { Crowd } from './crowd';
export class Sound {
  fans = new Crowd(this);
  c: AudioContext | null = null; out!: GainNode; crowd!: GainNode; roarG!: GainNode; private standsG!: GainNode; private mix: [number, number] = [1, 1]; hum!: GainNode; noise!: AudioBuffer; vol = .8; level = .12; ok = false; hurl = false; /** Aussie rules: a siren, no horns or drums, and a crowd that shouts at the umpire. */ afl = false; /** The next bounce opens a quarter, so the siren goes first. */ private begin = true; musicG!: GainNode; musicT = 0; musicOn = false; rainG!: GainNode;
  /** The recordings, and the two beds of crowd noise that run all match. */ deck: Deck | null = null; /** The recorded commentary. */ gantry: Gantry | null = null; private calm: GainNode | null = null; private lively: GainNode | null = null; /** Where the ball is heard: -1 left to 1 right, and how far off in metres. */ ear = { pan: 0, far: 45 };
  private last: GainNode | null = null; private tapN: MediaStreamAudioDestinationNode | null = null;
  /** Everything that is heard, for the film of the highlights. */
  tap(): MediaStream | null { if (!this.c || !this.last) return null; if (!this.tapN) { this.tapN = this.c.createMediaStreamDestination(); this.last.connect(this.tapN); } return this.tapN.stream; }
  set code(c: string) { this.hurl = c === 'hurling'; this.afl = c === 'afl'; this.begin = true; }
  /** Whether anything can be heard yet. A browser holds it back until somebody taps. */
  get awake() { return this.c?.state === 'running'; }
  start() {
    /* an iPhone switched to silent mutes a web page unless it says that it is playing something, as a film does. With the volume at nothing, leave whatever else is playing alone */
    try { const A = (navigator as Navigator & { audioSession?: { type: string } }).audioSession; if (A) A.type = this.vol > 0 ? 'playback' : 'ambient'; } catch { /* an older one */ }
    if (this.c) { if (!document.hidden) void this.c.resume(); return; } const AC = window.AudioContext ?? (window as never as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!AC) return; const c = this.c = new AC(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; this.out = c.createGain(); this.out.gain.value = this.vol; const lim = c.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .12; const trim = c.createGain(); trim.gain.value = .85; this.out.connect(comp).connect(lim).connect(trim).connect(c.destination); this.last = trim; this.standsG = c.createGain(); this.standsG.connect(this.out); this.deck = new Deck(c, this.out, undefined, this.standsG); this.setMix(...this.mix); const g = this.gantry = new Gantry(this.deck), net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection, few = matchMedia('(pointer: coarse)').matches || net?.effectiveType === '3g'; void this.deck.load('fx', 'crowd').then(async () => { if (net?.saveData || net?.effectiveType?.includes('2g')) return; await g.load(few); if (!few) await this.deck?.load('shout'); });
    const n = this.noise = c.createBuffer(2, c.sampleRate * 6, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = n.getChannelData(ch); let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a = .985 * a + .1 * w; b = .75 * b + .25 * w; d[i] = a * .55 + b * .35; } }
    this.crowd = c.createGain(); this.crowd.gain.value = 0; this.crowd.connect(this.standsG); this.roarG = c.createGain(); this.roarG.gain.value = 0; this.roarG.connect(this.standsG); this.hum = c.createGain(); this.hum.gain.value = 0; this.hum.connect(this.standsG); this.rainG = c.createGain(); this.rainG.gain.value = 0; this.rainG.connect(this.out); this.musicG = c.createGain(); this.musicG.gain.value = 0; this.musicG.connect(this.out);
    const loop = (g: AudioNode, f: number, q: number, k: number, type: BiquadFilterType = 'bandpass', rate = 1) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; s.playbackRate.value = rate; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const v = c.createGain(); v.gain.value = k; s.connect(b).connect(v).connect(g); s.start(0, Math.random() * 5); return v; };
    loop(this.crowd, 420, .7, 1); loop(this.crowd, 900, 1.1, .5); loop(this.crowd, 220, .8, .7); loop(this.roarG, 620, .8, 1.5); loop(this.roarG, 1150, 1.2, 1.1); loop(this.roarG, 2300, 1.6, .4); loop(this.rainG, 3200, .4, .5, 'highpass');
    // a hundred-voice murmur: detuned voices through vowel shapes, each drifting on its own
    const vow = c.createBiquadFilter(); vow.type = 'bandpass'; vow.frequency.value = 640; vow.Q.value = 1.4; vow.connect(this.hum); for (let i = 0; i < 14; i++) { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), v = c.createOscillator(), vg = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 130 * 2 ** (Math.random() * 1.3); l.frequency.value = .1 + Math.random() * .5; lg.gain.value = .02; g.gain.value = .022; v.frequency.value = 3 + Math.random() * 3; vg.gain.value = 5; v.connect(vg).connect(o.frequency); l.connect(lg).connect(g.gain); o.connect(g).connect(vow); o.start(); l.start(); v.start(); }
    this.ok = true;
  }
  /** Silent while the page is out of sight, such as when a phone call comes in. */
  rest(on: boolean) { if (this.c) void (on ? this.c.suspend() : this.c.resume()); }
  /** How loud the crowd and the commentary are, next to everything else. */
  setMix(crowd: number, talk: number) { this.mix = [crowd, talk]; if (!this.c || !this.deck) return; const t = this.c.currentTime; this.standsG.gain.setTargetAtTime(crowd, t, .05); this.deck.voice.gain.setTargetAtTime(talk, t, .05); }
  setVol(v: number) { this.vol = v; if (this.c) this.out.gain.setTargetAtTime(v, this.c.currentTime, .05); }
  private still = 1;
  /** Base crowd noise 0..1; swells follow the play. With hush below 1 the ground holds its breath. */
  ambience(k: number, dt: number, hush = 1) {
    if (!this.ok) return; this.pulling(dt); this.level += (k - this.level) * Math.min(1, dt * (k > this.level ? 4 : .9)); this.still += (hush - this.still) * Math.min(1, dt * (hush > this.still ? 6 : 1.6)); const t = this.c!.currentTime, real = this.beds();
    this.crowd.gain.setTargetAtTime(real ? 0 : .24 + this.level * .8, t, .15); this.hum.gain.setTargetAtTime(real ? 0 : this.level * .7, t, .2);
    if (real) { const L = this.level, n = this.fans.scene.size; this.calm!.gain.setTargetAtTime((.68 + .35 * L) * (.5 + .5 * n) * this.still, t, .3); this.lively!.gain.setTargetAtTime(1.5 * Math.max(0, L - .16) * n * this.still, t, .22); }
  }
  /** Seconds that a ruck may still go on, in hurling. */ ruck = 0; private pull = 0;
  /** Hurleys against each other, and now and then a shoulder or a grunt, for as long as several men are over the ball. */
  private pulling(dt: number) {
    if (this.ruck <= 0) return; this.ruck -= dt; if ((this.pull -= dt) > 0) return; this.pull = .13 + Math.random() * .24; const x = Math.random();
    if (!this.deck?.has('clash')) { this.strike(.12 + Math.random() * .14); return; } this.hit(x < .72 ? 'clash' : 'ash', .3 + Math.random() * .28, { rate: .88 + Math.random() * .24 }); if (x < .22) this.hit('body', .32, { at: .03 }); else if (x > .88) this.hit('grunt', .24, { at: .05 });
  }
  /** The real crowd takes over from the made-up one as soon as it has arrived. */
  private beds() { if (!this.calm && this.deck?.has('bed')) { this.calm = this.deck.bed('bed0'); this.lively = this.deck.bed('bed1'); } return !!this.calm && !!this.lively; }
  quiet() { if (!this.ok) return; this.fans.hushBand(.6); const t = this.c!.currentTime; for (const g of [this.crowd, this.hum, this.calm, this.lively]) g?.gain.setTargetAtTime(0, t, .4); this.rainG.gain.setTargetAtTime(0, t, .3); }
  /** A recording of something on the field, from where the ball is. False if there is none. */
  private hit(k: string, v = 1, o: Play = {}) { const d = this.deck, near = Math.max(.45, Math.min(1.1, 48 / (this.ear.far + 8))); return !!d?.has(k) && d.play(k, { pan: this.ear.pan * .7, rate: .95 + Math.random() * .1, echo: .12, ...o, v: v * near * (.88 + Math.random() * .24) }); }
  rain(on: boolean) { if (this.ok) this.rainG.gain.setTargetAtTime(on ? .12 : 0, this.c!.currentTime, .6); }
  roar(k: number, len = 2.2, attack = .12) { if (!this.ok) return; const t = this.c!.currentTime, g = this.roarG.gain; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(.0001, g.value), t); g.linearRampToValueAtTime(k, t + attack); g.setTargetAtTime(0, t + attack + len * .35, len * .4); }
  private tone(f0: number, f1: number, d: number, v: number, type: OscillatorType = 'sine', delay = 0, to: AudioNode = this.out) { const c = this.c!, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + d + .02); }
  private hiss(f: number, q: number, d: number, v: number, type: BiquadFilterType = 'bandpass', delay = 0) { const c = this.c!, t = c.currentTime + delay, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(this.out); s.start(t, Math.random() * 5, d + .05); }
  whistle(kind = 0) {
    if (!this.ok) return; const w = { rate: 1, echo: .4 }; if (this.deck?.has('whistle')) { if (kind === 2) { this.hit('whistle0', .5, w); this.hit('whistle0', .5, { ...w, at: .52 }); this.hit('whistle3', .55, { ...w, at: 1.02 }); } else this.hit(kind === 1 ? 'whistle1' : Math.random() < .5 ? 'whistle0' : 'whistle2', .5, w); return; }
    const c = this.c!, one = (at: number, d: number) => { const t = c.currentTime + at, g = c.createGain(), am = c.createOscillator(), ag = c.createGain(); am.frequency.value = 34; ag.gain.value = .045; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.085, t + .015); g.gain.setValueAtTime(.085, t + d - .03); g.gain.linearRampToValueAtTime(0, t + d); am.connect(ag).connect(g.gain); for (const f of [2870, 3060]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * .94, t); o.frequency.linearRampToValueAtTime(f, t + .04); o.connect(g); o.start(t); o.stop(t + d); } am.start(t); am.stop(t + d); g.connect(this.out); }; if (kind === 2) { one(0, .35); one(.5, .35); one(1, 1.1); } else one(0, kind === 1 ? .7 : .38); }
  /** A long blast to start and end each quarter. */
  siren(v = .6) { if (!this.ok || this.deck?.play('siren', { v, echo: .5 })) return; for (const f of [311, 370, 466]) this.tone(f, f * .995, 3, .09, 'sawtooth'); }
  /** The restarts and stops of Aussie rules, which are not marked by the whistle alone. True if that is all there is to hear. */
  private oval(e: Ev) { if (e.type === 'hooter') { this.begin = true; this.siren(); return true; } if (e.type === 'throwin') { if (this.begin) this.siren(.5); else this.hit('tap', .3); this.begin = false; return true; } return e.type === 'whistle' && e.v === 2 || e.type === 'goal'; /* there is no net to hit */ }
  hooter() { if (!this.ok || this.deck?.play('hooter', { v: .55, echo: .5 })) return; for (const f of [233, 294, 349]) this.tone(f, f * .995, 1.7, .09, 'sawtooth'); }
  kick(v = 1) { if (!this.ok) return; this.tone(150, 52, .14, .5 * v); this.hiss(1100, .8, .05, .32 * v); }
  strike(v = 1) { if (!this.ok) return; this.hiss(1700, 3, .045, .7 * v); this.tone(980, 620, .06, .3 * v, 'triangle'); this.tone(420, 300, .08, .22 * v); }
  hand() { if (this.ok) { this.tone(210, 95, .07, .26); this.hiss(700, 1, .035, .16); } }
  thud(v: number) { if (this.ok) { this.tone(120, 60, .09, Math.min(.34, v)); this.hiss(420, .8, .05, Math.min(.12, v * .4)); } }
  clang() { if (!this.ok) return; for (const [f, v] of [[512, .2], [1370, .13], [2210, .07]]) this.tone(f, f * .99, .7, v, 'triangle'); }
  net() { if (this.ok) this.hiss(3600, .7, .4, .35, 'bandpass'); }
  click() { if (this.ok) this.tone(620, 480, .05, .06, 'triangle'); }
  event(e: Ev) { if (!this.ok) return; if (e.type === 'ruck') { this.ruck = 2.6; this.pull = 0; return; } if (['pickup', 'foul', 'whistle', 'throwin', 'half', 'full'].includes(e.type)) this.ruck = 0; if (this.afl && this.oval(e)) { if (!this.deck?.has('goal')) this.stir(e); return; } if (this.deck?.has('kick')) this.field(e); else this.made(e); if (!this.deck?.has('goal')) this.stir(e); }
  /** What is heard from the grass, from recordings. */
  private field(e: Ev) {
    const h = this.hurl, v = Math.abs(e.v ?? 0), hit = (k: string, g?: number, o?: Play) => this.hit(k, g, o);
    switch (e.type) {
      case 'whistle': this.whistle(e.v ?? 0); break; case 'throwin': this.whistle(); break; case 'hooter': this.hooter(); break; case 'full': if (e.s === 'pens') this.whistle(2); break;
      case 'kick': { const p = (e.v ?? 15) / 24; if (p < .45) hit('tap', .5 + p * .6); else hit('kick', Math.min(1.1, .32 + p * .6), { rate: .93 + Math.random() * .1 - Math.min(.06, p * .05) }); break; }
      case 'strike': hit('hurl', Math.min(1.05, .3 + (e.v ?? 20) / 42)); if (e.s === 'pull') { hit('clash', .5, { at: .01 }); hit('tap', .5, { at: .015 }); } break;
      case 'hand': hit('slap', h ? .38 : .5, { rate: h ? 1.2 : .95 + Math.random() * .1 }); break;
      case 'catch': hit('catch', e.v ? .75 : .5, { rate: h ? 1.3 : .95 + Math.random() * .1 }); if (e.s === 'contest') { hit('body', .55, { at: .03 }); if (h) hit('clash', .5, { at: .02 }); if (Math.random() < .5) hit('grunt', .3, { at: .06 }); } if (e.v) hit('fall', .22, { at: .5 }); break;
      case 'pickup': if (h) hit('ash', .4); else hit('tap', .35); break;
      case 'bounce': hit('bounce', Math.min(h ? .4 : .75, v * (h ? .03 : .06)), { rate: (h ? 1.6 : 1) * (.94 + Math.random() * .12) }); break;
      case 'hop': if (h) hit('ash', .32); else hit('bounce', .42); break;
      case 'solo': if (h) hit('ash', .3); else hit('tap', .5); break;
      case 'post': hit('post', 1, { echo: .4 }); break;
      case 'hit': hit('body', Math.min(1, .5 + v * .1)); if (v > 2) hit('grunt', .38, { at: .02 }); if (v > 3.5) hit('fall', .5, { at: .35 }); break;
      case 'fall': hit('fall', .6); break;
      case 'spoil': hit('slap', .6, { rate: .9 }); hit('body', .5, { at: .03 }); if (Math.random() < .5) hit('fall', .35, { at: .5 }); break; case 'tap': hit('slap', .5); hit('body', .35, { at: .03 }); break; case 'mark': if (e.v === 1) { hit('body', .6, { at: .02 }); hit('fall', .4, { at: .55 }); } break;
      case 'held': hit('body', .75); hit('slap', .3, { at: .02 }); if (Math.random() < .5) hit('grunt', .35, { at: .06 }); break;
      case 'tackle': case 'steal': if (h) { hit('clash', .6); hit('body', .35); } else { hit('slap', .45); hit('body', .45, { at: .015 }); } break;
      case 'foul': if (e.s !== 'steps' && e.s !== 'square' && e.p >= 0) { hit('body', .6); hit('fall', .5, { at: .3 }); if (Math.random() < .6) hit('grunt', .42, { at: .05 }); if (h) hit('clash', .45); } break;
      case 'injury': hit('grunt', .5); break;
      case 'block': if (h || e.s === 'hook') hit('clash', .85); else hit('slap', .8, { rate: .85 }); hit('body', .4, { at: .04 }); break;
      case 'save': if (h) hit('hurl', .5, { rate: .8 }); else hit('catch', .9, { rate: .85 }); hit('fall', .6, { at: .28 }); break;
      case 'goal': hit('net', .85, { at: .02 }); break;
    }
  }
  /** The same, made in code. */
  private made(e: Ev) { switch (e.type) { case 'whistle': this.whistle(e.v ?? 0); break; case 'hooter': this.hooter(); break; case 'kick': this.kick(Math.min(1.2, (e.v ?? 15) / 20)); break; case 'strike': this.strike(Math.min(1.1, (e.v ?? 20) / 28)); break; case 'hand': case 'catch': case 'pickup': this.hand(); break; case 'bounce': this.thud(Math.abs(e.v ?? 2) * .05); break; case 'hop': this.thud(.2); break; case 'solo': if (!this.hurl) this.kick(.3); break; case 'post': this.clang(); break; case 'hit': case 'fall': case 'held': case 'tackle': case 'steal': this.thud(.3); break; case 'block': this.kick(.7); break; case 'save': this.kick(.6); break; case 'goal': this.net(); break; case 'full': if (e.s === 'pens') this.whistle(2); break; case 'throwin': this.whistle(); break; } }
  /** The made-up crowd's roar for each thing that happens. */
  private stir(e: Ev) { const R: Partial<Record<Ev['type'], [number, number, number?]>> = { post: [.5, 1.2], block: [.35, .9], save: [.8, 1.8], goal: [1.35, 5.5, .08], two: [1.05, 3.6], point: [.62, 2], wide: [.28, 1.6, .35], penalty: [.8, 2.4], card: [.5, 2, .3], hawk: [.4, 2.5, .5], verdict: [e.v ? 1 : .55, 2.6], full: [1.2, 7, .3], throwin: [.8, 3] }, r = R[e.type]; if (r) this.roar(...r); }
  // ----- a small original jig for the menus, plucked in D
  music(on: boolean) { this.musicOn = on; if (!this.ok) return; const t = this.c!.currentTime; this.musicG.gain.setTargetAtTime(on ? .5 : 0, t, on ? .8 : .3); if (on && this.musicT < t) { this.musicT = t + .2; this.bar = 0; } }
  bar = 0;
  tickMusic() {
    if (!this.ok || !this.musicOn) return; const c = this.c!, E = .178, D = 293.66, N: Record<string, number> = { d: 0, e: 2, f: 4, g: 5, a: 7, b: 9, c: 11, D: 12, E: 14, F: 16, G: 17, A: 19, B: 21, A_: -5, B_: -3 }; const A = ['f a D | b a f', 'g f e | f d A_', 'f a D | E F D', 'b a f | e - -', 'f a D | b a f', 'g b a | g f e', 'd f a | b a f', 'e d c | d - -'], B = ['F - D | D b a', 'b D b | a f d', 'F - D | D E F', 'E D b | a - -', 'F E D | b D b', 'a f d | e f g', 'f a D | b a f', 'e d c | d - -']; const tune = [...A, ...A, ...B, ...B];
    while (this.musicT < c.currentTime + .5) { const notes = tune[this.bar % 32].replace(' | ', ' ').split(' '); notes.forEach((n, i) => { const at = this.musicT + i * E + (i % 3 === 1 ? -.012 : i % 3 === 2 ? .012 : 0); if (n !== '-') { const f = D * 2 ** (N[n] / 12); this.pluck(f, at, i % 3 === 0 ? .17 : .115); } if (i % 3 === 0) this.drum(at, i ? .2 : .32); else this.drum(at, .07); }); const root = [0, 0, 0, -5, 0, 5, 0, 7][this.bar % 8]; for (const k of [0, 7, 12]) this.pluck(D / 2 * 2 ** ((root + k) / 12), this.musicT, .07); this.bar++; this.musicT += E * 6; }
  }
  private pluck(f: number, t: number, v: number) { const c = this.c!; for (const [m, k] of [[1, 1], [2.001, .45], [3.003, .2]]) { const o = c.createOscillator(), g = c.createGain(); o.type = m === 1 ? 'triangle' : 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * k, t + .004); g.gain.exponentialRampToValueAtTime(.0006, t + .9 / m); o.connect(g).connect(this.musicG); o.start(t); o.stop(t + 1); } }
  private drum(t: number, v: number) { const c = this.c!; if (this.deck?.play(v > .1 ? 'bodhran0' : 'bodhran1', { v: v * 1.6, at: Math.max(0, t - c.currentTime), rate: v > .1 ? 1 : 1.15, bus: this.musicG })) return; const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(112, t); o.frequency.exponentialRampToValueAtTime(62, t + .13); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + .18); o.connect(g).connect(this.musicG); o.start(t); o.stop(t + .2); }
}
