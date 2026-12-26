// A match that can be carried on after the page was closed. The engine plays the same match from the same buttons, so only what was pressed is
// kept: the match is rebuilt by playing it through again, as fast as the computer can.
import type { Match } from '../sim/match';
import type { Input, Level, Plan, Side, Standing } from '../sim/types';
import type { Setup } from './session';

const KEY = 'gaa-hero-tape', STEP = 32, WIDE = STEP * 2 + 1, NONE = -1;
/** So many ticks with the same buttons on both sides, a change asked for on the bench, the next half, or new settings and tactics. */
type Entry = [number, number, number] | { ask: [Side, number, number] } | { on: 1 } | { set: Settings };
interface Settings { human: [boolean, boolean]; plans?: [Plan, Plan]; simple?: [boolean, boolean]; runs?: [boolean, boolean]; manual: boolean; level?: Level; minded?: boolean }
export interface Saved { v: 1; /** Which season or career it belongs to, or '' for a match of its own. */ id: string; setup: Setup; log: Entry[]; /** How things stood, to be sure that the same match came back. */ mark: string; line: string; /** Where it stood, for when the game has been updated since and plays the same buttons differently. */ at?: Standing | null }

const q = (v: number) => Math.round(Math.max(-1, Math.min(1, v || 0)) * STEP) + STEP;
/** The stick in steps of a thirty-second, and six buttons, in one number. */
export const pack = (i: Input) => (q(i.x) * WIDE + q(i.z)) * 64 + (+i.sprint | +i.hand << 1 | +i.kick << 2 | +i.shoot << 3 | +i.low << 4 | +i.act << 5);
export const unpack = (n: number): Input => { const b = n % 64, s = (n - b) / 64, z = s % WIDE, x = (s - z) / WIDE; return { x: (x - STEP) / STEP, z: (z - STEP) / STEP, sprint: !!(b & 1), hand: !!(b & 2), kick: !!(b & 4), shoot: !!(b & 8), low: !!(b & 16), act: !!(b & 32) }; };
export const markOf = (m: Match) => [m.tick, m.half, m.phase, m.owner, m.ball.x.toFixed(4), m.ball.z.toFixed(4), JSON.stringify(m.score)].join(' ');
const settings = (m: Match): Settings => ({ human: [m.o.human[0], m.o.human[1]], plans: m.o.plans, simple: m.o.simple, ...(m.o.runs ? { runs: [m.o.runs[0], m.o.runs[1]] as [boolean, boolean] } : {}), manual: !!m.o.manualSolo, level: m.o.level, ...(m.o.minded ? { minded: true } : {}) });

/** `setup` is how the match started: a copy that the match itself can't change. */
export class Tape {
  private log: Entry[]; private set = ''; private inside = false; private setup: string;
  constructor(public m: Match, setup: Setup, public id = '', log: Entry[] = []) {
    this.setup = JSON.stringify(setup); this.log = log; this.set = log.length ? this.last(log) : JSON.stringify(settings(m));
    const step = m.step.bind(m), ask = m.ask.bind(m), resume = m.resume.bind(m);
    m.step = inp => { this.look(); const a = inp ? pack(inp[0]) : NONE, b = inp ? pack(inp[1]) : NONE, L = this.log[this.log.length - 1]; if (Array.isArray(L) && L[1] === a && L[2] === b) L[0]++; else this.log.push([1, a, b]); this.inside = true; try { step(inp && [unpack(a), unpack(b)]); } finally { this.inside = false; } };
    m.ask = (s, slot, on) => { if (!this.inside) { this.look(); this.log.push({ ask: [s, slot, on] }); } return ask(s, slot, on); };
    m.resume = () => { if (!this.inside && m.phase === 'break') { this.look(); this.log.push({ on: 1 }); } resume(); };
  }
  private last(log: Entry[]) { for (let i = log.length - 1; i >= 0; i--) { const e = log[i]; if (!Array.isArray(e) && 'set' in e) return JSON.stringify(e.set); } return JSON.stringify(settings(this.m)); }
  /** Tactics and controls can be changed from several screens, so they are looked at rather than reported. */
  private look() { const s = settings(this.m), k = JSON.stringify(s); if (k !== this.set) { this.set = k; this.log.push({ set: JSON.parse(k) as Settings }); } }
  /** Where the recording stands now, and back to such a place. */
  place(): [number, number] { this.look(); const L = this.log[this.log.length - 1]; return [this.log.length, Array.isArray(L) ? L[0] : 0]; }
  cut([n, ticks]: [number, number]) { this.log.length = n; const L = this.log[n - 1]; if (Array.isArray(L)) L[0] = ticks; this.set = this.last(this.log); }
  /** Nothing is kept before the match starts, once it is over, or while a career man watches from the bench. */
  keep(line: string) {
    const m = this.m; if (m.tick < 60 || m.phase === 'full' || !(m.o.human[0] || m.o.human[1])) return; this.look();
    try { localStorage.setItem(KEY, `{"v":1,"id":${JSON.stringify(this.id)},"line":${JSON.stringify(line)},"mark":${JSON.stringify(markOf(m))},"setup":${this.setup},"at":${JSON.stringify(m.standing())},"log":${JSON.stringify(this.log)}}`); } catch { /* private window, or no room */ }
  }
}
export function forgetTape() { try { localStorage.removeItem(KEY); } catch { /* private window */ } }
export function savedTape(): Saved | null { try { return checkTape(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return null; } }
export function checkTape(x: unknown): Saved | null {
  const t = x as Saved | null; if (!t || t.v !== 1 || typeof t.id !== 'string' || typeof t.mark !== 'string' || typeof t.line !== 'string' || !Array.isArray(t.log) || !t.setup || !['cpu', 'local'].includes(t.setup.mode)) return null;
  return t.log.every(e => (Array.isArray(e) ? e.length === 3 && e.every(Number.isInteger) && e[0] > 0 : !!e && ('ask' in e || 'on' in e || 'set' in e))) ? t : null;
}
const LADDER: Level[] = ['easy', 'medium', 'hard', 'advanced'];
/** The level a match was left on, and the lowest it was ever on, which is the one a win counts for. */
export function levelsOf(t: Saved): { now: Level; least: Level } { const all = [t.setup.level, ...t.log.flatMap(e => (!Array.isArray(e) && 'set' in e && e.set.level ? [e.set.level] : []))]; return { now: all[all.length - 1], least: lower(...all) }; }
export const lower = (...L: Level[]) => LADDER[Math.min(...L.map(l => LADDER.indexOf(l)))];
export const ticksOf = (log: Entry[]) => log.reduce((n, e) => n + (Array.isArray(e) ? e[0] : 0), 0);
/** Plays a saved match through again, a tick at a time. `each` sees every tick. It ends where the match was left. */
export function* playTape(m: Match, log: Entry[], each: () => void = () => {}): Generator<void> {
  for (const e of log) {
    if (Array.isArray(e)) { for (let i = 0; i < e[0]; i++) { m.step(e[1] === NONE ? undefined : [unpack(e[1]), unpack(e[2])]); each(); yield; } continue; }
    if ('ask' in e) m.ask(...e.ask); else if ('on' in e) m.resume();
    else { const S = e.set, o = m.o; o.human = [S.human[0], S.human[1]]; o.manualSolo = S.manual; o.minded = !!S.minded; o.runs = S.runs ? [S.runs[0], S.runs[1]] : undefined; if (S.level) m.relevel(S.level); if (S.simple) { if (o.simple) { o.simple[0] = S.simple[0]; o.simple[1] = S.simple[1]; } else o.simple = S.simple; } if (S.plans) { if (o.plans) { o.plans[0] = { ...S.plans[0] }; o.plans[1] = { ...S.plans[1] }; } else o.plans = S.plans; } }
  }
}
