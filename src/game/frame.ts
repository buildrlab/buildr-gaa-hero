// One moment of a match, as the screen, the sound and an online friend see it. Nothing here points back into the engine.
import { canShoot, setShot } from '../sim/human';
import type { Match } from '../sim/match';
import type { Ev, Pens, Score, SetType, Side, Stats } from '../sim/types';
import type { Attr } from '../sim/types';

export const PF = { x: 0, z: 1, y: 2, vx: 3, vz: 4, face: 5, act: 6, t: 7, carry: 8, ct: 9, dir: 10, off: 11, stam: 12, aimX: 13, aimZ: 14, /** Seconds left of a sidestep. */ step: 15 } as const;
export const PN = 16;
const SCALE = [200, 200, 400, 300, 300, 8000, 1, 1000, 1, 1000, 1, 1, 30000, 200, 200, 1000];

/** Compromise rules: `c` is held by `d`, `t` seconds so far, and has until `left` to get rid of the ball. */
export interface Held { c: number; d: number; t: number; left: number }
export interface HudSide { active: number; charge: number; ideal: number; kind: string; judged: number; two: boolean; target: number; aim: number; tackle: number; /** Simple controls: the button is a shot from here, and not a long ball. */ can: boolean; /** A pass is on its way to him: 1 from the hands, 2 kicked. */ due: 0 | 1 | 2; /** A press that is still waiting for its moment: a tackle until he is near enough, a pass until the ball is in his hands. */ soon: '' | 'hand' | 'kick' | 'shoot' | 'low' }
export interface Meta {
  tick: number; phase: string; pt: number; half: number; min: number; hooter: boolean; added: number; score: [Score, Score]; dir: [number, number]; owner: number; intended: number; poss: Side; shot: null | { by: number; side: Side; two: boolean; low: boolean }; land: [number, number, number] | null;
  set: null | { type: SetType; side: Side; x: number; z: number; taker: number; ready: boolean; hands: boolean; shot: boolean; aim: number; note: string; dist: number };
  next: null | { type: string; side: Side; note: string }; hawk: null | { side: Side; by: number; two: boolean; y: number; z: number; end: number; truth: boolean; call: boolean };
  go: null | { p: number; t: number }; held: Held | null; /** Hurling: a ruck, and who is in it. */ ruck?: number[]; /** Aussie rules: where the umpire is starting play again, where a throw-in from the boundary will come down (`cx`, `cz`), and whether the ball is up. Read it while the phase is `throwin`, or `dead` with nothing next. */ stop?: { kind: 'centre' | 'ballup' | 'boundary'; x: number; z: number; cx: number; cz: number; up: boolean }; /** Hand passes in a row, which only compromise rules counts. */ hands: number; hud: [HudSide, HudSide]; immune: number; line: [number[], number[]]; momentum: number; pens?: Pens; stats?: [Stats, Stats]; men?: number[][]; scorers?: Match['scorers']; shots?: Match['shots']; cards?: Match['cards']; sheets?: Match['sheets']; bench?: [number[], number[]]; subs?: number[];
}
export interface Frame { p: Float32Array; ball: Float32Array; m: Meta; evs: Ev[]; time: number }
/** `men` on each side: fifteen, or eighteen in Aussie rules. */
export const newFrame = (men = 15): Frame => ({ p: new Float32Array(2 * men * PN), ball: new Float32Array(6), m: null as unknown as Meta, evs: [], time: 0 });

const r3 = (x: number) => Math.round(x * 1000) / 1000;
export function capture(m: Match, f: Frame, full = false): Frame {
  for (let i = 0; i < m.pl.length; i++) { const p = m.pl[i], o = i * PN, a = f.p; a[o] = p.x; a[o + 1] = p.z; a[o + 2] = p.y; a[o + 3] = p.vx; a[o + 4] = p.vz; a[o + 5] = p.face; a[o + 6] = p.act; a[o + 7] = p.t; a[o + 8] = p.carry; a[o + 9] = p.ct; a[o + 10] = p.arg?.dir ?? 0; a[o + 11] = p.off > 0 ? 1 : 0; a[o + 12] = p.stam; a[o + 13] = p.arg?.x ?? 0; a[o + 14] = p.arg?.z ?? 0; a[o + 15] = Math.max(0, p.step); }
  const b = m.ball; f.ball.set([b.x, b.y, b.z, b.vx, b.vy, b.vz]); f.time = m.tick / 60;
  const hud = (k: 0 | 1): HudSide => { const h = m.hs[k], s = m.o.pair ?? k /* both people are on that side, and the second stands in the computer's place */, due = m.o.human[s] && m.phase === 'play' && m.owner < 0 && !m.shot && h.active === m.intended ? m.flightKick ? 2 : 1 : 0; return { active: m.o.human[s] ? h.active : -1, charge: h.kind || h.charge > 0 ? r3(h.charge) : 0, ideal: r3(h.ideal), kind: h.hint ? 'kick' : h.kind, judged: h.judgedT > 0 ? h.judged : 0, two: h.two, target: h.target, aim: r3(h.aim), tackle: h.tackleT > 0 ? h.tackle : 0, can: !!m.o.simple?.[k] && (h.active === m.owner || due > 0) && canShoot(m, m.pl[h.active]) || !!m.o.simple?.[k] && m.set?.side === s && m.set.taker === h.active && setShot(m, m.set, m.pl[h.active]), due, soon: m.phase !== 'play' ? '' : h.early || (h.wantT > 0 && m.owner !== h.active ? 'shoot' : '') }; };
  const S = m.set, n = m.next; let land: Meta['land'] = null; if (m.owner < 0 && m.phase === 'play' && m.path.length && m.ball.y > 2.4) { const q = m.path.find(q => q.y < 2.2 && q.t > .1); if (q) land = [r3(q.x), r3(q.z), r3(Math.max(0, q.t - Math.min(6, m.pathAge) / 60))]; }
  f.m = { tick: m.tick, phase: m.phase, pt: r3(m.pt), half: m.half, min: r3(m.min), hooter: m.hooter, added: m.added, score: m.score.map(s => ({ ...s })) as [Score, Score], dir: [m.dir[0], m.dir[1]], owner: m.owner, intended: m.intended, poss: m.poss, shot: m.shot ? { by: m.shot.by, side: m.shot.side, two: m.shot.two, low: m.shot.low } : null, land,
    set: S && m.phase === 'set' ? { type: S.type, side: S.side, x: r3(S.x), z: r3(S.z), taker: S.taker, ready: S.ready, hands: S.hands, shot: S.shot, aim: r3(S.aim), note: S.note ?? '', dist: r3(m.gd(S.side, S.x, S.z)) } : null, next: n && n !== 'throwin' ? { type: n.type, side: n.side, note: n.note ?? '' } : null,
    hawk: m.hawk ? { side: m.hawk.side, by: m.hawk.by, two: m.hawk.two, y: m.hawk.y, z: m.hawk.z, end: m.hawk.end, truth: m.hawk.truth, call: m.hawk.call } : null, go: m.go ? { p: m.go.p, t: r3(m.go.t) } : null, held: m.held ? { ...m.held, t: r3(m.held.t) } : null, ...(m.ruck ? { ruck: [...m.inRuck(0), ...m.inRuck(1)].map(p => p.id) } : {}), hands: m.law.handPasses < 99 ? m.hands : 0, ...(m.stop ? { stop: { ...m.stop, up: m.contest } } : {}), hud: [hud(0), hud(1)], immune: m.immune, line: [m.line[0].slice(), m.line[1].slice()], momentum: r3(m.momentum), ...(m.pens ? { pens: { ...m.pens, log: [m.pens.log[0].slice(), m.pens.log[1].slice()] as Pens['log'] } } : {}) };
  if (full) { f.m.stats = m.stats.map(s => ({ ...s })) as [Stats, Stats]; f.m.men = m.pl.map(p => [p.goals, p.twos, p.points, p.tackles, p.yellow, p.off > 1e6 ? 2 : p.off > 0 ? 1 : 0, Math.round(p.legs * 100), Math.round(p.ran)]); f.m.scorers = m.scorers.slice(); f.m.shots = m.shots.slice(); f.m.cards = m.cards.slice(); f.m.sheets = m.sheets.map(L => L.map(l => ({ ...l, min: Math.round(l.min) }))) as Match['sheets']; f.m.bench = [m.bench[0].slice(), m.bench[1].slice()]; f.m.subs = m.subsUsed.slice(); }
  return f;
}
export function copyFrame(a: Frame, o: Frame) { o.p.set(a.p); o.ball.set(a.ball); o.m = a.m; o.evs = a.evs; o.time = a.time; }
const wrap = (d: number) => { d %= Math.PI * 2; return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };
export function lerpFrame(a: Frame, b: Frame, k: number, o: Frame) {
  for (let i = 0; i < o.p.length / PN; i++) { const s = i * PN, A = a.p, B = b.p, O = o.p, jump = Math.abs(A[s] - B[s]) + Math.abs(A[s + 1] - B[s + 1]) > 4; for (let j = 0; j < 5; j++) O[s + j] = jump ? B[s + j] : A[s + j] + (B[s + j] - A[s + j]) * k; O[s + 5] = A[s + 5] + wrap(B[s + 5] - A[s + 5]) * k; const same = A[s + 6] === B[s + 6] && B[s + 7] >= A[s + 7]; O[s + 6] = B[s + 6]; O[s + 7] = same ? A[s + 7] + (B[s + 7] - A[s + 7]) * k : B[s + 7]; O[s + 8] = B[s + 8]; O[s + 9] = A[s + 8] === B[s + 8] && B[s + 9] >= A[s + 9] ? A[s + 9] + (B[s + 9] - A[s + 9]) * k : B[s + 9]; for (let j = 10; j < PN; j++) O[s + j] = B[s + j]; }
  const far = Math.hypot(a.ball[0] - b.ball[0], a.ball[2] - b.ball[2]) > 5; for (let j = 0; j < 6; j++) o.ball[j] = far ? b.ball[j] : a.ball[j] + (b.ball[j] - a.ball[j]) * k; o.m = b.m; o.time = a.time + (b.time - a.time) * k;
}

/** Nothing newer has come yet. Everybody runs on the way they were going for a moment, so that the match doesn't stop dead. */
export function runOn(b: Frame, secs: number, o: Frame) {
  copyFrame(b, o); if (secs <= 0 || b.m.phase !== 'play') return; for (let i = 0; i < o.p.length; i += PN) { o.p[i] += b.p[i + 3] * secs; o.p[i + 1] += b.p[i + 4] * secs; o.p[i + 7] += secs; o.p[i + 9] += secs; }
  o.ball[0] += b.ball[3] * secs; o.ball[2] += b.ball[5] * secs; if (b.ball[1] > .3 && b.m.owner < 0) { o.ball[1] = Math.max(.11, b.ball[1] + b.ball[4] * secs - 4.9 * secs * secs); o.ball[4] -= 9.8 * secs; } o.time = b.time + secs;
}

// ---------- compact form for the network: about 1.5 KB a frame
export function encode(f: Frame): ArrayBuffer {
  const js = new TextEncoder().encode(JSON.stringify([f.m, f.evs])), n = f.p.length, buf = new ArrayBuffer(4 + (n + 6) * 2 + 4 + js.length), v = new DataView(buf); v.setUint32(0, 0x47414148); v.setUint8(3, n / PN / 2); let o = 4; const q = (x: number) => { v.setInt16(o, Math.max(-32767, Math.min(32767, Math.round(x)))); o += 2; };
  for (let i = 0; i < n; i++) { const j = i % PN; q((j === 5 ? wrap(f.p[i]) : f.p[i]) * SCALE[j]); } for (let i = 0; i < 6; i++) q(f.ball[i] * 300); v.setFloat32(o, f.time); o += 4; new Uint8Array(buf, o).set(js); return buf;
}
export function decode(buf: ArrayBuffer): Frame | null {
  const v = new DataView(buf); if (buf.byteLength < 900 || v.getUint32(0) >>> 8 !== 0x474141) return null; const men = v.getUint8(3); if (men !== 15 && men !== 18) return null; const f = newFrame(men), n = f.p.length; let o = 4; for (let i = 0; i < n; i++, o += 2) f.p[i] = v.getInt16(o) / SCALE[i % PN]; for (let i = 0; i < 6; i++, o += 2) f.ball[i] = v.getInt16(o) / 300; f.time = v.getFloat32(o); o += 4;
  try { const [m, e] = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o))); f.m = m; f.evs = e; } catch { return null; } return f;
}
export type { Attr };
