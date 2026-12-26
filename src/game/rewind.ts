// "Take that back": the last seconds of a match against the computer can be played again. The whole match is copied once a second while the ball is in play, and put back as it was.
import { forgetTaker } from '../sim/brain';
import type { Match } from '../sim/match';
import type { Tape } from './tape';

const EVERY = 60, KEEP = 14;
/** How far back one goes: seconds with the ball in play, so that the celebrations after a goal don't count. */
export const BACK = 8;
/** What belongs to the match as it was set up, and is never copied. */
const SETUP = new Set(['o', 'law', 'pitch', 'kind', 'drill']);

/** A copy of everything reachable, with each object copied once, so that two names for one thing are still one thing. */
export function copy<T>(x: T, seen: Map<unknown, unknown>): T {
  if (typeof x !== 'object' || x === null) return x; const had = seen.get(x); if (had) return had as T;
  if (ArrayBuffer.isView(x)) { const c = (x as unknown as Float32Array).slice(); seen.set(x, c); return c as unknown as T; }
  if (Array.isArray(x)) { const c: unknown[] = new Array(x.length); seen.set(x, c); for (let i = 0; i < x.length; i++) c[i] = copy(x[i], seen); return c as unknown as T; }
  if (x instanceof Map) { const c = new Map(); seen.set(x, c); for (const [k, v] of x) c.set(copy(k, seen), copy(v, seen)); return c as unknown as T; }
  if (x instanceof Set) { const c = new Set(); seen.set(x, c); for (const v of x) c.add(copy(v, seen)); return c as unknown as T; }
  const c = Object.create(Object.getPrototypeOf(x)) as Record<string, unknown>; seen.set(x, c); for (const k of Object.keys(x)) c[k] = copy((x as Record<string, unknown>)[k], seen); return c as T;
}
interface Mark<X> { state: Record<string, unknown>; at: number; place: [number, number] | null; extra: X }

/** `X` is whatever else has to go back with the match, such as who has scored for the commentators. */
export class Rewind<X = null> {
  private marks: Mark<X>[] = []; private played = 0; private half = 0; private men: Map<unknown, unknown>;
  constructor(public m: Match, private extra: () => X) { this.men = new Map(); for (const L of m.panels) for (const p of L) this.men.set(p, p); /* the players themselves never change */ }
  private look() { const s: Record<string, unknown> = {}, m = this.m as unknown as Record<string, unknown>; for (const k of Object.keys(m)) if (!SETUP.has(k) && typeof m[k] !== 'function') s[k] = m[k]; return s; }
  /** Call after every tick. */
  note(tape: Tape | null) {
    const m = this.m; if (m.half !== this.half) { this.half = m.half; this.marks = []; this.played = 0; } if (m.phase !== 'play') return; if (this.played++ % EVERY) return;
    this.marks.push({ state: copy(this.look(), new Map(this.men)), at: this.played, place: tape?.place() ?? null, extra: this.extra() }); if (this.marks.length > KEEP) this.marks.shift();
  }
  get ready() { return !!this.marks.length && this.played - this.marks[0].at > EVERY * 3 && (this.m.phase === 'play' || this.m.phase === 'dead' || this.m.phase === 'set' || this.m.phase === 'throwin') && !this.m.pens; }
  /** Puts the match back, and says what went back with it. */
  back(tape: Tape | null): X | null {
    if (!this.ready) return null; const want = this.played - BACK * EVERY; let k = 0; this.marks.forEach((x, i) => { if (x.at <= want) k = i; }); const M = this.marks[k]; if (tape && !M.place) return null; this.marks.length = k + 1;
    const m = this.m as unknown as Record<string, unknown>, s = copy(M.state, new Map(this.men)); for (const x of Object.keys(m)) if (!SETUP.has(x) && typeof m[x] !== 'function' && !(x in s)) delete m[x]; Object.assign(m, s);
    this.played = M.at; forgetTaker(); if (tape && M.place) tape.cut(M.place); return M.extra;
  }
}
