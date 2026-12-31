// Finds somebody to play among whoever is looking right now. Everybody looking says so every couple of seconds in one public place (the same free message servers that carry a match), and two of them settle between themselves to play each other. No names go out: only which games they would play, and a number made up for this visit.
import type { Code } from '../data/teams';
import { VERSION, relays } from './net';
import { Relay } from './relay';

const CODES: Code[] = ['football', 'hurling', 'rules', 'afl'], EVERY = 2000, /** Without a word for this long, somebody has gone. */ GONE = 7000, /** How long to wait for an answer. */ ANSWER = 6000, SHY = 20000;
export type Step = 'look' | 'ask' | 'ok' | 'set';
export interface Word { k: string; s: Step; c: Code[]; /** To whom, about which match, and in which game. */ to?: string; r?: string; g?: Code }
export interface Match { host: boolean; room: string; code: Code; who: string }
const ID = /^[a-z0-9]{12}$/;
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), x => (x % 36).toString(36)).join('');
/** What came, if it makes sense. Anybody at all can write there. */
export function wordIn(x: unknown): Word | null { const w = x as Word; if (!w || typeof w !== 'object' || typeof w.k !== 'string' || !ID.test(w.k) || !['look', 'ask', 'ok', 'set'].includes(w.s) || !Array.isArray(w.c) || !w.c.length || w.c.length > 4 || !w.c.every(c => CODES.includes(c))) return null; if (w.s === 'look') return { k: w.k, s: w.s, c: w.c }; return typeof w.to === 'string' && ID.test(w.to) && typeof w.r === 'string' && ID.test(w.r) && CODES.includes(w.g as Code) ? { k: w.k, s: w.s, c: w.c, to: w.to, r: w.r, g: w.g } : null; }

/** The settling, without any network in it. Of two people looking, the one whose number comes first asks. */
export class Pairing {
  private seen = new Map<string, { w: Word; at: number; from: number }>(); private shy = new Map<string, number>(); private s: Step = 'look'; private to = ''; private r = ''; private g: Code = 'football'; private since = 0; private lastly = -1e9; done: Match | null = null;
  constructor(readonly me: string, public codes: Code[], private say: (w: Word) => void, private room = newId) {}
  /** How many others are looking, and for which games. */
  others(now: number) { const n: Record<Code, number> = { football: 0, hurling: 0, rules: 0, afl: 0 }; let all = 0; for (const o of this.seen.values()) if (now - o.at < GONE && o.w.s !== 'set') { all++; for (const c of o.w.c) n[c]++; } return { all, by: n }; }
  get step() { return this.s; }
  private word(): Word { return this.s === 'look' ? { k: this.me, s: 'look', c: this.codes } : { k: this.me, s: this.s, c: this.codes, to: this.to, r: this.r, g: this.g }; }
  private turn(now: number, s: Step, to = '', r = '', g: Code = 'football') { this.s = s; this.to = to; this.r = r; this.g = g; this.since = now; this.lastly = now; this.say(this.word()); }
  private free(now: number, w: { k: string }) { return now > (this.shy.get(w.k) ?? -1); }
  /** That one didn't work out: leave them alone for a while. */
  avoid(who: string, now: number) { this.shy.set(who, now + SHY); this.seen.delete(who); this.done = null; this.turn(now, 'look'); }
  hear(w: Word, now: number) {
    if (w.k === this.me) return; const old = this.seen.get(w.k); this.seen.set(w.k, { w, at: now, from: old?.from ?? now }); if (this.done) { /* they may have missed that it is settled */ if (this.done.host && w.s === 'ok' && w.to === this.me && w.r === this.r) this.say(this.word()); return; }
    if (w.to === this.me) {
      if (w.s === 'ask' && this.free(now, w) && this.codes.includes(w.g!) && (this.s === 'look' || this.s === 'ok' && this.to === w.k)) { if (this.s !== 'ok' || this.r !== w.r) this.turn(now, 'ok', w.k, w.r, w.g); }
      else if (w.s === 'ok' && this.s === 'ask' && this.to === w.k && w.r === this.r) { this.done = { host: true, room: this.r, code: this.g, who: w.k }; this.turn(now, 'set', this.to, this.r, this.g); }
      else if (w.s === 'set' && this.s === 'ok' && this.to === w.k && w.r === this.r) this.done = { host: false, room: this.r, code: this.g, who: w.k };
    } else if (this.s === 'ask' && w.k === this.to && w.s !== 'look') this.turn(now, 'look'); /* somebody else got there first */
  }
  tick(now: number) {
    for (const [k, o] of this.seen) if (now - o.at > GONE) this.seen.delete(k); if (this.done) { if (this.done.host && now - this.since < 10000 && now - this.lastly > 700) { this.lastly = now; this.say(this.word()); } return; }
    if (this.s !== 'look' && now - this.since > ANSWER) { this.shy.set(this.to, now + SHY / 2); this.turn(now, 'look'); return; }
    if (this.s === 'look') { /* whoever has waited longest first */ const o = [...this.seen.values()].filter(o => o.w.s === 'look' && this.me < o.w.k && this.free(now, o.w) && o.w.c.some(c => this.codes.includes(c))).sort((a, b) => a.from - b.from || (a.w.k < b.w.k ? -1 : 1))[0]; if (o) return this.turn(now, 'ask', o.w.k, this.room(), this.codes.find(c => o.w.c.includes(c))!); }
    if (now - this.lastly > (this.s === 'look' ? EVERY : 1000)) { this.lastly = now; this.say(this.word()); }
  }
}

/** The settling, over the real servers. */
export class Lounge {
  readonly pair: Pairing; private lines: Relay[]; private timer: number; private topic = `gaa-hero/1/lounge/${VERSION}`; private from = performance.now();
  constructor(codes: Code[], private onDone: (m: Match) => void, private onChange: () => void = () => {}) {
    this.pair = new Pairing(newId(), codes, w => { const b = new TextEncoder().encode(JSON.stringify(w)); for (const l of this.lines) l.send(this.topic, b, 4000); });
    this.lines = relays().map(u => new Relay(u, [this.topic], (_t, b) => { if (b.length > 400) return; let w: Word | null = null; try { w = wordIn(JSON.parse(new TextDecoder().decode(b))); } catch { return; } if (w) { this.pair.hear(w, performance.now()); this.look(); } }));
    this.timer = window.setInterval(() => { if (document.hidden) return; /* somebody who isn't looking at the page can't play */ this.pair.tick(performance.now()); this.look(); }, 500);
    document.addEventListener('visibilitychange', this.wake);
  }
  private told: Match | null = null; private look() { const d = this.pair.done; if (d && d !== this.told) { this.told = d; this.onDone(d); } this.onChange(); }
  private slept = 0; private wake = () => { if (document.hidden) this.slept = Date.now(); else if (Date.now() - this.slept > 3000) for (const l of this.lines) l.fresh(); };
  /** Connected to at least one server. */ get up() { return this.lines.some(l => l.up); }
  get waited() { return performance.now() - this.from; }
  get others() { return this.pair.others(performance.now()); }
  avoid(who: string) { this.told = null; this.pair.avoid(who, performance.now()); }
  close() { clearInterval(this.timer); document.removeEventListener('visibilitychange', this.wake); for (const l of this.lines) l.close(); }
}
