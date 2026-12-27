// How the computer players think: team shape, marking, runs, and what to do on the ball.
import { BEHIND, GOAL, LINES, inLarge, outsideArc } from './pitch';
import { angDiff, clamp, hash, lerp } from './rng';
import type { Match } from './match';
import { EVEN, ACT, total, type Pl, type SetPiece, type Side } from './types';

type XZ = [number, number];
// Spots per jersey (u = metres up the pitch from halfway, z = across), when the ball is deep / at midfield / in the scoring zone
const ATT: XZ[][] = [
  [[-66, 0], [-46, 0], [-24, 0]],
  [[-52, 24], [-26, 22], [-9, 16]], [[-50, 0], [-30, 0], [-13, 0]], [[-52, -24], [-26, -22], [-9, -16]],
  [[-34, 34], [-6, 34], [27, 33]], [[-36, 4], [-14, 0], [21, -3]], [[-34, -34], [-6, -34], [27, -33]],
  [[-18, 14], [4, 16], [30, 14]], [[-18, -14], [4, -16], [31, -16]],
  [[-2, 31], [22, 32], [41, 27]], [[0, 0], [22, 2], [39, 1]], [[-2, -31], [22, -32], [41, -27]],
  [[30, 18], [48, 19], [53, 20]], [[36, 0], [49, -3], [50, -4]], [[30, -18], [48, -19], [52, -21]],
];
// Hurling keeps its lines: the ball does the travelling
const ATT_H: XZ[][] = [
  [[-68, 0], [-64, 0], [-58, 0]],
  [[-54, 18], [-46, 18], [-36, 17]], [[-56, 0], [-48, 0], [-38, 0]], [[-54, -18], [-46, -18], [-36, -17]],
  [[-34, 26], [-24, 26], [-10, 25]], [[-36, 0], [-26, 0], [-12, 0]], [[-34, -26], [-24, -26], [-10, -25]],
  [[-12, 11], [0, 14], [18, 15]], [[-12, -11], [0, -14], [18, -15]],
  [[8, 26], [22, 27], [36, 26]], [[6, 0], [20, 0], [34, 0]], [[8, -26], [22, -27], [36, -26]],
  [[36, 18], [46, 18], [55, 17]], [[38, 0], [47, 0], [52, 0]], [[36, -18], [46, -18], [55, -17]],
];
/** Which of the other side each man marks, by where they play. */
export const MARKS = [0, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

/** Where a man stands for the throw-in. Everyone but the midfielders waits behind a 45. In hurling both midfielders line up, one behind the other; in football the second one starts on the sideline. */
export function throwInSpot(slot: number, hurl: boolean, ir = false): XZ { if (ir && slot === 8) return [-3.2, -4.5]; const T: XZ[] = [[-70, 0], [-50, 17], [-52, 0], [-50, -17], [-28, 26], [-30, 0], [-28, -26], [-1.1, hurl ? .5 : 1], hurl ? [-1.15, -1.1] : [-1, 43], [28.5, 26], [29, 0], [28.5, -26], [44, 17], [48, 0], [44, -17]]; return T[slot]; }

export function shape(m: Match, slot: number, bu: number, bz: number): XZ {
  const A = (m.hurl ? ATT_H : ATT)[slot], k = clamp((bu + 50) / 50, 0, 1), q = clamp(bu / 38, 0, 1); const a = bu < 0 ? lerp(A[0][0], A[1][0], k) : lerp(A[1][0], A[2][0], q), z = bu < 0 ? lerp(A[0][1], A[1][1], k) : lerp(A[1][1], A[2][1], q); return [a, clamp(z * (m.ir ? 1 : bu < 25 ? WD : 1) + bz * (slot === 0 ? .1 : .17), -41, 41)];
}
/** Who fills which place in attack. The six forwards change over every so often, and now and then a half-back or a midfielder goes up while a forward covers for him. */
const swap = (m: Match, slot: number, s: Side) => {
  if (slot < 4) return slot; const T = m.tick / 60 + s * 9, k = Math.floor(T / (m.hurl ? 34 : 24)), up = ((Math.imul(Math.floor(T / 29) + s * 7 + 1, 2654435761) >>> 9) % (m.hurl ? 9 : 7)) + 4, down = 9 + (up * 5 + Math.floor(T / 29)) % (m.hurl ? 3 : 6);
  const turn = (q: number) => { if (q < 9) return q; if (!m.hurl) return 9 + (q - 9 + k) % 6; const line = q < 12 ? 9 : 12, far = Math.floor(k / 2) % 3 === q - line; return (far ? 21 - line : line) + (q - line + k) % 3; };
  if (up < 9) { if (slot === up) return turn(down); if (slot === down) return up; } return turn(slot);
};
export const go = (p: Pl, x: number, z: number, speed: number, stop = .5) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < stop) { p.mx = p.mz = 0; p.spd = 0; return d; } p.mx = dx / d; p.mz = dz / d; p.spd = Math.min(speed, 1 + d * 1.6); return d; };

/** Fraction of shots expected to go over from here, from the same error model the ball uses. */
export function chance(m: Match, p: Pl, x: number, z: number, press: number, set = false) {
  const d = m.gd(p.side, x, z), s = m.dir[p.side], ang = Math.abs(Math.atan2(z, m.pitch.hl - x * s)); const far = m.range(p, set); if (d > far * .98) return .02; const sk = m.skill[p.side].err, sd = m.spread(p, d, set) * (.35 + .65 * sk) * (1 + press * .8) * d, half = GOAL.half * Math.cos(ang) - .15; if (half < .2) return .02;
  const t = half / (sd * 1.414), erf = Math.tanh(1.2 * t), k = m.foot ? d > far * .95 ? .85 : .97 : d > far * .88 ? .8 : .97; if (!m.law.behinds) return erf * k; const w = Math.tanh(1.2 * (BEHIND.z * Math.cos(ang) - .15) / (sd * 1.414)); return (erf + Math.max(0, w - erf) / 3) * k; // a behind is a third of an over
}
/** Rough worth, in points, of having the ball here with this much room. */
/** Far from goal, a team would sooner play it down the wing: how much sooner, and how wide the forwards stand while it does. */
const PW = .11, WD = 1.2;
function worth(m: Match, q: Pl, x: number, z: number, room: number) {
  const u = m.u(q.side, x), press = clamp(1 - room / 4, 0, 1), d = m.gd(q.side, x, z), base = .3 + .42 * clamp((u + 60) / 110, 0, 1); let v = base; if (d < m.range(q)) { const c = chance(m, q, x, z, press * .8); v = Math.max(v, c * (outsideArc(m.pitch, x, z, m.dir[q.side]) && m.foot ? 1.85 : 1) * .94); } if (d < 17 && Math.abs(z) < 11) v += .64 * (1 - press) * (1 - d / 24); if (d > 45 && !m.ir) v += PW * clamp((Math.abs(z) / m.pitch.hw - .35) * 2.5, 0, 1); return v - Math.min(.42, m.fed[q.id] * .14);
}
export function lane(m: Match, p: Pl, q: Pl, kick: boolean) { // how safely a pass gets there
  const dx = q.x - p.x, dz = q.z - p.z, D = Math.hypot(dx, dz) || 1, ux = dx / D, uz = dz / D; let risk = 0; for (const o of m.pl) { if (o.side === p.side || o.off > 0) continue; const ox = o.x - p.x, oz = o.z - p.z, a = ox * ux + oz * uz; if (a < .4 || a > D + 1.5) continue; const l = Math.abs(-ox * uz + oz * ux), f = a / D, high = kick && f < .82 && D > 16 ? .12 : 1, w = kick ? 1 + 2.6 * f : .9 + 1.5 * f; if (l < w) risk += (1 - l / w) * high * (a < 1.5 && !kick ? .4 : 1) * (m.foot && !kick ? 1 : .75); }
  return clamp((kick ? .93 - D * .004 : .97 - D * .007) - risk, .02, .98);
}
export function roomOf(m: Match, q: Pl) { let r = 9; for (const o of m.pl) if (o.side !== q.side && o.off <= 0) { const d = Math.hypot(o.x - q.x, o.z - q.z); if (d < r) r = d; } return r; }

/** A shoot-out: everybody else waits in two rows well back from the spot, facing the goal. */
function pensThink(m: Match, dt: number) {
  for (const p of m.pl) { if (p.off > 0 || !p.slot || p.id === m.set?.taker) continue; const x = m.pitch.hl - (m.pens!.spots ? m.hurl ? 88 : 60 : 44), z = (p.slot - 7.5) * 1.35 + (p.side ? 13 : -13); if (go(p, x, z, m.dist(p, { x, z } as Pl) > 20 ? 7 : 3.6, .5) < .5) p.look = 0; }
  if (m.phase === 'set') setMoves(m, dt); keepers(m);
}
export function think(m: Match, dt: number) {
  if (m.pens) return pensThink(m, dt); if (m.drill && !m.drill.full && m.phase !== 'set' && m.phase !== 'dead') return m.drill.think(dt); if (m.drill && m.phase === 'set' && !m.drill.full) { m.drill.think(dt); return setMoves(m, dt); }
  if (m.phase === 'dead') { deadTime(m); if (m.next && m.next !== 'throwin' && !m.go) giveRoom(m, m.next); return; } if (m.phase === 'hawk') { for (const p of m.pl) { p.mx = p.mz = 0; p.spd = 0; p.look = Math.atan2(m.ball.z - p.z, m.ball.x - p.x); } return; }
  if (m.phase === 'throwin' && m.pt < 1.75) { for (const p of m.pl) { p.mx = p.mz = 0; p.look = Math.atan2(-p.z, -p.x); p.spd = 0; if (m.hurl) { if (p.slot === 7 || p.slot === 8) p.look = Math.PI / 2; /* facing the referee */ continue; } if (p.slot === 7) { const s = m.dir[p.side]; go(p, -s * .75, s * .25, 3, .15); } } return; }
  const sideBall: Side = m.phase === 'set' ? m.set!.side : m.owner >= 0 ? m.pl[m.owner].side : m.intended >= 0 ? m.pl[m.intended].side : m.poss;
  for (const s of [0, 1] as Side[]) if (s === sideBall) attack(m, s, dt); else defend(m, s, dt);
  if (m.owner < 0 && m.phase === 'play') chase(m);
  if (m.phase === 'set') { setMoves(m, dt); if (m.set) giveRoom(m, m.set); }
  keepers(m);
}
function deadTime(m: Match) {
  const n = m.next, S = n && n !== 'throwin' ? n : null; const T = S && S.type !== 'kickout' ? pickTakerLite(m, S) : -1;
  for (const p of m.pl) { if (p.off > 0) continue; p.look = Math.atan2(m.ball.z - p.z, m.ball.x - p.x); if (m.go && m.go.p === p.id) { p.spd *= .985; continue; } if (S) { if (p.id === T && m.pt > -.8) { go(p, S.x, S.z, 6.5, 1.2); continue; } const [u, z] = S.type === 'kickout' ? koSpot(m, p, S) : p.side === S.side ? shape(m, p.slot, m.u(p.side, S.x), S.z * m.dir[p.side]) : [0, 0]; if (S.type === 'kickout' || p.side === S.side) go(p, u * m.dir[p.side], z * m.dir[p.side], S.type === 'kickout' ? 5.8 : 4.4, 2); else { const man = m.pl[(1 - p.side) * m.n + MARKS[p.slot]]; const g = -m.dir[p.side] * m.pitch.hl; go(p, lerp(man.x, g, .06), man.z * .95, 4.4, 2); } } else { p.mx = p.mz = 0; } }
}
/** How far the other side must stand from a dead ball: 20 metres from a free puck or a 65 in hurling, 13 from everything else. */
export const roomFor = (m: Match, S: SetPiece) => (m.hurl && (S.type === 'free' || S.type === '45') ? 20 : m.ir ? 9 : 13);
/** Nobody but the goalkeeper stays inside it, and nobody just stops at the edge of it in a heap. */
function giveRoom(m: Match, S: SetPiece) {
  if (S.type === 'kickout' || S.type === 'penalty' || m.pens) return; const R = roomFor(m, S) + .4, s = (1 - S.side) as Side, L = m.pitch;
  for (let i = s * m.n + 1; i < (s + 1) * m.n; i++) {
    const p = m.pl[i]; if (p.off > 0) continue; let dx = p.x - S.x, dz = p.z - S.z, D = Math.hypot(dx, dz); if (D > R + 1.5) continue; if (D < .5) { dx = -m.dir[s]; dz = 0; D = 1; }
    let a = Math.atan2(dz, dx) + ((p.slot % 3) - 1) * .12, x = S.x + Math.cos(a) * R, z = S.z + Math.sin(a) * R; for (let k = 1; k < 12 && (Math.abs(x) > L.hl - .3 || Math.abs(z) > L.hw - .5); k++) { a += (k % 2 ? 1 : -1) * k * .22; x = S.x + Math.cos(a) * R; z = S.z + Math.sin(a) * R; }
    go(p, x, z, D < R - .4 ? m.top(p) * .8 : 3, .3); p.look = Math.atan2(S.z - p.z, S.x - p.x);
  }
}
/** Has everybody gone back far enough for it to be taken? */
const clearOf = (m: Match, S: SetPiece) => S.type === 'kickout' || S.type === 'penalty' || !m.pl.some(p => p.side !== S.side && p.slot > 0 && p.off <= 0 && Math.hypot(p.x - S.x, p.z - S.z) < roomFor(m, S) - .3);
let liteKey = -1, lite = -1;
/** The match has been put back to an earlier moment, so what was worked out since then no longer holds. */
export const forgetTaker = () => { liteKey = lite = -1; };
function pickTakerLite(m: Match, S: SetPiece) { if (S.taker >= 0) return S.taker; const k = m.evN; if (k !== liteKey) { liteKey = k; lite = pickTaker(m, S); } return lite; }

/** The closing minutes of the match: how late it is, from 0 to 1, and how far in front this side is. */
/** How far football teams play like county sides without the ball and near goal: hardly at all on easy and medium against a person, for either team, and fully on the harder levels and between counties. */
/** A poor side backs itself all the same: it takes shots on that it will often miss, where weighing them up fairly would have it pass for ever. */
export const bold = (m: Match, s: Side, err: number) => m.o.human[s] && !m.o.hero ? 1 : m.afl ? 1 - .7 * clamp((err - 2) / 1.2, 0, 1) : 1 - (m.hurl ? .25 : m.ir ? .6 : .65) * clamp((err - 1.7) / (m.foot ? .6 : 1.5), 0, 1);
const savvy = (m: Match) => m.foot ? clamp((Math.min(m.skill[0].vision, m.skill[1].vision) - .75) / .25, 0, 1) : 0;
export function endgame(m: Match, s: Side) {
  const late = m.hooter ? 1 : m.last ? clamp((m.clock / m.halfSecs - .9) * 10, 0, 1) : 0, gap = total(m.score[s]) - total(m.score[(1 - s) as Side]) + (m.o.ahead ?? 0) * (s ? -1 : 1), lead = m.ir ? Math.trunc(gap / 3 + Math.sign(gap) * .67) : gap; // in compromise rules, counted in overs
  return { late, lead, chase: lead < 0 ? late : 0, keep: lead > 0 ? late : 0 };
}

/** What this side's manager has asked for. */
const planOf = (m: Match, s: Side) => m.o.plans?.[s] ?? EVEN;

// ---------- in possession
function attack(m: Match, s: Side, dt: number) {
  const dir = m.dir[s], own = m.owner >= 0 && m.pl[m.owner].side === s ? m.pl[m.owner] : null, S = m.set, bx = S ? S.x : own ? own.x : m.ball.x, bz = S ? S.z : own ? own.z : m.ball.z, bu = bx * dir, sk = m.skill[s], bzz = bz * dir, { chase } = endgame(m, s), push = planOf(m, s).attack * 4, L = loner(m, s);
  for (let i = s * m.n; i < (s + 1) * m.n; i++) {
    const p = m.pl[i]; if (p.off > 0) continue; if (p === own) { carrier(m, p, dt); continue; } if (L && L.by === i) { p.run = null; p.look = Math.atan2(bz - p.z, bx - p.x); go(p, L.x, L.z, m.top(p) * (Math.hypot(L.x - p.x, L.z - p.z) > 3 ? .85 : .5), 1); continue; } if (p.slot === 0 && m.u(s, p.x) < 0) continue;
    let [u, z] = shape(m, swap(m, p.slot, s), bu, bzz); let speed = m.top(p) * (.62 + .24 * chase); p.think -= dt;
    // little shifts so nobody is ever a statue
    m.fed[p.id] *= 1 - dt * .012; const w = m.tick / 60 + p.id * 1.7; u += Math.sin(w * .5) * 1.8 + (p.slot > 6 ? push : 0); z += Math.cos(w * .37) * 2.6;
    if (own && m.phase === 'play' && p.slot > 3 && p.think <= 0) { p.think = 1 + m.r.next() * 3.2; const D = m.dist(p, own), r = m.r.next(), room = roomOf(m, p); p.run = null;
      // a half-back or a midfielder comes late off the shoulder, one at a time, when the attack is set
      if (p.slot >= 4 && p.slot <= 8 && bu > (m.hurl ? -2 : 16) && r < (p.slot > 6 ? .5 : .36) && !m.pl.some(q => q.side === s && q !== p && q.slot >= 4 && q.slot <= 8 && q.run?.late)) p.run = { kind: 'cut', x: (m.pitch.hl - (m.hurl ? m.r.range(40, 58) : m.r.range(17, 33))) * dir, z: clamp(p.z * .6 + m.r.normal(8), -20, 20), t: 2.8, late: true };
      else if (bu > 8 && r < (p.slot > 6 ? .3 : .2) && (p.slot > 6 || !m.hurl) && D < 34) p.run = { kind: 'cut', x: (m.pitch.hl - m.r.range(9, 19)) * dir, z: clamp(p.z * .35 + m.r.normal(6), -15, 15), t: 2 }; else if (r < .66 && D < 30 && room < 5) { const k = clamp(9 / D, .25, .75); p.run = { kind: 'show', x: lerp(own.x, p.x, k) + m.r.normal(3) - dir * 2, z: lerp(own.z, p.z, k) + m.r.normal(4), t: 1.5 }; } else if (r < .82 && D < 17 && m.u(s, p.x) < bu + 6) p.run = { kind: 'loop', x: own.x + dir * m.r.range(7, 14), z: own.z + Math.sign(p.z - own.z || 1) * m.r.range(4, 9), t: 1.9 }; }
    if (p.run && (p.run.t -= dt) > 0 && m.phase === 'play') { u = p.run.x * dir; z = p.run.z * dir; speed = m.top(p) * (p.run.kind === 'show' ? .85 : .97); } else p.run = null;
    // keep clear of the carrier and of each other
    let x = u * dir, zz = z * dir; if (own) { const D = Math.hypot(x - own.x, zz - own.z); if (D < 6.5) { x = own.x + (x - own.x) / (D || 1) * 6.5; zz = own.z + ((zz - own.z) / (D || 1)) * 6.5; } }
    for (let j = s * m.n; j < (s + 1) * m.n; j++) { const q = m.pl[j]; if (q === p || q === own || q.off > 0) continue; const dx = p.x - q.x, dz = p.z - q.z, D = Math.hypot(dx, dz); if (D < 6 && D > .01) { x += dx / D * (6 - D) * .8; zz += dz / D * (6 - D) * .8; } }
    const far = Math.hypot(x - p.x, zz - p.z); if (far > 14) speed = Math.max(speed, m.top(p) * (m.live ? .9 : .78)); if (m.foot) keepShape(m, p, s, true, (nx) => { x = nx; }, x); if (x * dir > m.pitch.hl - 5.3 && Math.abs(zz) < 7.8 && !m.ir) x = (m.pitch.hl - 5.3) * dir; // out of the small rectangle until the ball is in it
    p.look = Math.atan2(bz - p.z, bx - p.x); go(p, clamp(x, -m.pitch.hl + 1, m.pitch.hl - 3), clamp(zz, -m.pitch.hw + 2, m.pitch.hw - 2), speed * (.9 + .1 * sk.speed), 1);
  }
}
/** Football's structure rule: at least four (keeper included) in your own half and three outfield players in the other. */
function keepShape(m: Match, p: Pl, s: Side, _att: boolean, set: (x: number) => void, x: number) {
  const d = m.dir[s], u = x * d; if ((p.slot >= 1 && p.slot <= 3 || holds(m, p, s, true)) && u > -5) set(-5 * d); if ((p.slot >= 12 || holds(m, p, s, false)) && u < 5) set(5 * d);
}
/** When a man played by hand leaves his own line and crosses halfway, the nearest man from the next line stays in his place, or every run he made would cost a free. */
function holds(m: Match, p: Pl, s: Side, back: boolean) {
  const H = m.hero(s);
  if (H < 0 && m.o.human[s]) { /* the same for whoever is being played by hand, and for the men he has just let go of: one man from the next line for each that is missing */
    const me = m.hs[s].active, too = m.o.pair === s ? m.hs[1 - s].active : me; if (p.id === me || p.id === too || (back ? p.slot < 4 || p.slot > 6 : p.slot < 9 || p.slot > 11)) return false; let gone = 0; for (const k of back ? [1, 2, 3] : [12, 13, 14]) { const q = m.pl[s * m.n + k], u = m.u(s, q.x); if (q.off > 0 || (back ? u > -3 : u < 3)) gone++; } if (!gone) return false;
    const D = (q: Pl) => m.u(s, q.x) * (back ? 1 : -1), mine = D(p); let nearer = 0; for (const k of back ? [4, 5, 6] : [9, 10, 11]) { const q = m.pl[s * m.n + k]; if (q !== p && q.off <= 0 && q.id !== m.owner && q.id !== me && q.id !== too && (D(q) < mine || D(q) === mine && q.id < p.id)) nearer++; } return nearer < gone;
  }
  if (H < 0 || p.id === H) return false; const h = m.pl[H], u = m.u(s, h.x); if (back ? h.slot > 3 || u < -9 : h.slot < 12 || u > 9) return false;
  let best = -1, v = 1e9; for (const k of back ? [4, 5, 6] : [9, 10, 11]) { const q = m.pl[s * m.n + k]; if (q.off > 0 || q.id === m.owner) continue; const D = m.u(s, q.x) * (back ? 1 : -1); if (D < v) { v = D; best = q.id; } } return best === p.id;
}

function carrier(m: Match, p: Pl, dt: number) {
  const s = p.side, dir = m.dir[s], sk = m.skill[s]; if (m.phase !== 'play') { p.mx = p.mz = 0; return; }
  const d = m.gd(s, p.x, p.z), u = m.u(s, p.x), press = m.pressure(p), top = m.top(p); p.look = null;
  if (m.busy(p)) { steer(m, p, top * .8); return; }
  steer(m, p, top); if (m.mine(p.id)) return; // the player decides, from the very first moment he has it
  p.think -= dt; if (p.think > 0) return; p.think = sk.think * (.7 + .6 * m.r.next()) * (press > .6 ? .7 : 1);
  const kindOut = m.r.normal(.05) / sk.vision, inZone = d < m.range(p); const T = m.possT, { late, lead, chase, keep } = endgame(m, s); p.think *= 1 - .3 * chase; const needGoal = (m.ir ? lead === -2 : lead <= -3 && lead >= -6) && late > .5, held = m.held?.c === p.id;
  if (held) { // wrapped up: get it to anybody in green, or boot it away
    if (m.held!.pin) return;
    let q: Pl | null = null, v = .3; for (let i = s * m.n; i < (s + 1) * m.n; i++) { const o = m.pl[i]; if (o === p || o.off > 0 || o.act === ACT.fall) continue; const D = m.dist(p, o); if (D < 3 || D > 16) continue; const c = lane(m, p, o, false) + Math.min(3, roomOf(m, o)) * .06; if (c > v) { v = c; q = o; } }
    if (d < m.range(p) * .8 && chance(m, p, p.x, p.z, 1) > .45 && Math.cos(angDiff(Math.atan2(-p.z, m.pitch.hl * dir - p.x), p.face)) > .3) m.shoot(p); else if (q && m.hands < 6) m.handpass(p, q); else m.kickpass(p, null, p.x + dir * 26, p.z * .8); return;
  }
  // goal chance: close, reasonably central, with nobody but the goalkeeper in front
  const ahead = m.pl.filter(o => o.side !== s && o.off <= 0 && o.slot !== 0 && m.gd(s, o.x, o.z) < d - .5 && Math.abs(angDiff(Math.atan2(o.z - p.z, o.x - p.x), Math.atan2(-p.z, m.pitch.hl * dir - p.x))) < .42 && m.dist(o, p) < 9).length;
  const facing = Math.cos(angDiff(Math.atan2(-p.z, m.pitch.hl * dir - p.x), p.face)); const ang = Math.abs(Math.atan2(p.z, m.pitch.hl - u));
  if (d < (m.hurl ? 21 : 15.5) && ang < .95 && ahead <= (needGoal ? 1 : 0) && facing > .1) { const want = (lead <= -3 || late < .5 ? lead <= -3 && late > .5 ? 1.1 : .85 : .55) * lerp(1, m.foot ? .82 : .66, clamp((m.o.halfSecs - 240) / 660, 0, 1)) * m.bar(s); /* a goal chance is rarer in a match of full length */ if (d < 11 || m.r.chance(.6 * want)) { if (m.r.chance(want * (.55 + .45 * sk.vision))) { const k = m.pl[(1 - s) * m.n], a = k.z > p.z * .25 ? -1 : 1; m.shootLow(p, a * m.r.range(.55, .98), m.r.next()); return; } } }
  // the way is open: some men take their point, others put the head down and go for goal
  if (d >= (m.hurl ? 17 : 13) && d < (m.hurl ? 34 : 27) && ang < .75 && ahead === 0 && press < .75 && facing > .3 && (needGoal || late < .5 && (m.gotAt * 7 + p.id * 13) % 100 < (m.hurl ? 62 : 48) * lerp(1, m.foot ? .68 : .45, clamp((m.o.halfSecs - 240) / 660, 0, 1)) * Math.min(1, sk.vision ** 3))) { p.think = Math.min(p.think, .2); return; }
  // a point, or two
  const { attack: way } = planOf(m, s); let shot = 0; if (inZone && facing > -.2) { const c = chance(m, p, p.x, p.z, press); shot = c * (m.foot && outsideArc(m.pitch, p.x, p.z, dir) ? lerp(1.62, 1.26, clamp((m.bar(s) - .75) / .25, 0, 1)) + late * .3 : 1); if (d < 6 && ang > 1.1) shot *= .3; if (m.hurl && d > 34) shot *= 1 - .35 * press * clamp((d - 34) / 12, 0, 1); /* a hurried shot from far out is better given to a free man */
    // two down, a man looks for the two-pointer; three or more down at the death, a point is no good
    if (lead === -2 && m.foot && outsideArc(m.pitch, p.x, p.z, dir)) shot *= 1 + .25 * chase; if (needGoal) shot *= m.hooter ? .5 : .7; }
  const patience = m.hurl ? .52 : lerp(.76, .48, clamp((T - 4) / 24, 0, 1)) - (keep ? 0 : late * .12) - chase * (lead > -3 ? .14 : .08) + keep * (m.hurl ? .04 : .2) - way * .03; if (shot + kindOut > patience * m.bar(s) * bold(m, s, sk.err) && p.hold + p.ct > .15) { const over = m.r.normal(.05 * sk.err); if (m.foot && d < 14 && ang < .8 && press > .5 && m.r.chance(.5)) { m.fist(p); return; } m.shoot(p, { pow: 1 + over * .5 }); return; }
  // look for a pass
  let best: Pl | null = null, bv = 0, bk = false; const here = Math.max(shot, worth(m, p, p.x, p.z, 4 * (1 - press)) - .02), lossCost = u < -30 ? .85 : m.foot ? lerp(.45, 1.6, savvy(m)) /* near goal a county team keeps the ball until a shot is on */ : .45;
  for (let i = s * m.n; i < (s + 1) * m.n; i++) { const q = m.pl[i]; if (q === p || q.off > 0 || q.act === ACT.fall) continue; const D = m.dist(p, q); if (D < 3) continue; if (q.slot === 0 && m.foot && m.u(s, q.x) < 1) { const g = -dir; if (!(inLarge(m.pitch, p.x, p.z, g) && inLarge(m.pitch, q.x, q.z, g))) continue; }
    const kick = D > (m.hurl ? 14 : 17), R = m.range(p) * .92; if (D > R || (!kick && m.hands >= m.law.handPasses)) continue; if (kick && press > .85 && D > 30) continue; const back = Math.cos(angDiff(Math.atan2(q.z - p.z, q.x - p.x), p.face)); const c = lane(m, p, q, kick) * (back < -.5 ? .9 : 1), T2 = D / 16, rm = roomOf(m, q), qx = q.x + q.vx * T2, qz = q.z + q.vz * T2; if (Math.abs(qz) > m.pitch.hw - 2) continue;
    const v = c * worth(m, q, qx, qz, rm) - (1 - c) * lossCost * (kick && m.foot ? way < 0 ? .5 : .4 : 1) /* a kick that is lost is lost far from your own goal */ - (rm < 1.6 ? .07 : 0) + (q.run ? q.run.late ? .16 : q.run.kind !== 'show' ? .05 : 0 : 0) + (m.call?.p === q.id ? (c > .4 ? .95 : .3) : c > .5 ? m.keen(q.id) : 0) + (q.slot <= 3 && u > 10 ? -.05 : 0) - (q.id === m.prevOwner && T < 60 ? .05 : 0) + (m.hurl ? (kick ? -1 : 1) * .04 : m.ir ? (kick ? (D >= 15.5 && (qx - p.x) * dir > 0 ? -.15 + Math.min(4, rm) * .02 : -.37) : .13 - m.hands * .025) : kick ? -.22 - clamp((3.4 - rm) * .15, 0, .4) + clamp((rm - 3.4) * .02, 0, .12) /* about one kick for every four hand passes, as in 2026 */ : .15) + way * (kick ? (m.hurl ? .03 : .04) : m.hurl ? -.02 : -.03) + way * (qx - p.x) * dir * (m.hurl ? .0012 : .0025) + m.r.normal(.055 / sk.vision); if (!best || v > bv) { best = q; bv = v; bk = kick; } }
  if (!best) return; const settled = p.hold + p.ct > .25 + (sk.think - .15), hurry = press > .55 ? .13 : 0, stale = clamp((p.hold + (p.carry ? .5 : 0) - .7) * .03, 0, .06) + clamp(((m.tick - m.gotAt) / 60 - 3.5) * .06, 0, .5), gain = bv - here + hurry + stale;
  if (settled && gain > (m.hurl ? -.02 : .02) - (m.call?.p === best.id ? .5 : m.keen(best.id) * .6)) { m.fed[best.id]++; if (bk) m.kickpass(p, best); else m.handpass(p, best); }
}
/** Pick the emptiest useful direction to run in. */
function steer(m: Match, p: Pl, top: number) {
  if (m.tick % 6 !== p.id % 6 && (p.mx || p.mz) && p.spd > 0) return; const dir = m.dir[p.side], gx = m.pitch.hl * dir, d = m.gd(p.side, p.x, p.z), base = Math.atan2(-p.z * (d < 40 ? 1 : .35), gx - p.x), cur = Math.atan2(p.mz, p.mx); let bs = -9, bh = base, bc = 9;
  for (let k = -5; k <= 5; k++) { const h = base + k * .42, c = Math.cos(h), z = Math.sin(h); let clear = 9; for (const o of m.pl) { if (o.side === p.side || o.off > 0) continue; const ox = o.x + o.vx * .3 - p.x, oz = o.z + o.vz * .3 - p.z, D = Math.hypot(ox, oz); if (D > 9) continue; const a = ox * c + oz * z, l = Math.abs(-ox * z + oz * c); if (a > -.3 && l < 1.8) clear = Math.min(clear, Math.max(.2, a)); }
    const ex = p.x + c * 6, ez = p.z + z * 6, edge = Math.abs(ez) > m.pitch.hw - 2.5 || Math.abs(ex) > m.pitch.hl - 1.5 ? 1.4 : 0; const inside = d < 12 ? .3 : 0, sc = Math.cos(k * .42) * (.75 - inside) + Math.min(clear, 8) * .13 - edge - (p.mx || p.mz ? Math.abs(angDiff(h, cur)) * .1 : 0); if (sc > bs) { bs = sc; bh = h; bc = clear; } }
  p.mx = Math.cos(bh); p.mz = Math.sin(bh); const jog = bc > 7 && m.u(p.side, p.x) > 28 ? .62 : bc < 2.4 ? .7 : .97; p.spd = top * jog * (m.gd(p.side, p.x, p.z) < 5 ? .5 : 1);
}

// ---------- out of possession
/** How long a person can run with the ball before a second man comes to meet him (seconds), and from how far away (metres). */
export const STEPS_OUT: Record<string, [number, number]> = { easy: [4, 8], medium: [2.4, 12], hard: [1.7, 16], advanced: [1.3, 20] };
function defend(m: Match, s: Side, dt: number) {
  const dir = m.dir[s], o = (1 - s) as Side, own = m.owner >= 0 && m.pl[m.owner].side === o ? m.pl[m.owner] : null, S = m.set, bx = S ? S.x : own ? own.x : m.ball.x, bz = S ? S.z : own ? own.z : m.ball.z, gx = -m.pitch.hl * dir, sk = m.skill[s], bu = bx * dir;
  // who closes down the player on the ball: whoever is best placed, with a second man when the danger is near
  // a career man may be nearest and still get there late, so a team mate goes as well until he is within reach
  const me = m.hero(s); let first: Pl | null = null, second: Pl | null = null; if (own && m.phase === 'play') { let a = 1e9, b = 1e9; for (let i = s * m.n + 1; i < (s + 1) * m.n; i++) { const p = m.pl[i]; if (p.off > 0 || p.act === ACT.fall || (i === me && m.dist(p, own) > 1.8)) continue; if (m.foot && p.slot >= 12 && m.u(s, own.x) < -2) continue; const gs = m.gd(o, p.x, p.z) < m.gd(o, own.x, own.z) ? 0 : 3.5, D = m.dist(p, own) + gs - (p.tx === own.id ? 1.2 : 0); if (D < a) { second = first; b = a; first = p; a = D; } else if (D < b) { second = p; b = D; } } }
  const danger = own ? m.gd(o, own.x, own.z) : 99, lag = Math.min(1, dt / (.12 + sk.react * .55)), hunt = planOf(m, s).defence, chase = Math.max(endgame(m, s).chase, hunt > 0 ? .4 : 0);
  // a person running a long way with the ball is met: the best placed man between him and the goal leaves his own man and steps out, so somebody is free for a pass
  const longRun = own && m.phase === 'play' && m.isHuman(own.id) && !m.isHuman(s * m.n + 1) && !m.drill && danger < (m.hurl ? 80 : 62) ? (m.tick - m.gotAt) / 60 - STEPS_OUT[m.o.level][0] * (m.hurl ? .65 : 1) /* they score from further out in hurling */ : -1; let meets: Pl | null = null; if (longRun > 0) { const t = .9, ax = own!.x + own!.vx * t, az = own!.z + own!.vz * t; let b = Math.min(STEPS_OUT[m.o.level][1], 6 + longRun * 9); for (let i = s * m.n + 1; i < (s + 1) * m.n; i++) { const p = m.pl[i]; if (p === first || p.off > 0 || p.stun > 0 || p.act === ACT.fall || m.gd(o, p.x, p.z) > danger - 1) continue; const D = Math.hypot(p.x - ax, p.z - az) - (p.tx === own!.id ? 2 : 0); if (D < b) { b = D; meets = p; } } if (meets) { second = meets; let f: Pl | null = null, v = 10; for (let i = o * m.n + 1; i < (o + 1) * m.n; i++) { const q = m.pl[i]; if (q === own || q.off > 0 || m.isHuman(i) || q.act === ACT.fall) continue; const D = m.dist(q, meets) + (MARKS[q.slot] === meets.slot ? -3 : 0); if (D < v) { v = D; f = q; } }
    // and the man he left goes into the space, towards goal and away from the crowd round the ball
    if (f && !f.run && m.dist(meets, own!) < 12) { f.run = { kind: 'cut', x: clamp((f.x + m.dir[o] * 9) * m.dir[o], -60, m.pitch.hl - 9) * m.dir[o], z: clamp(f.z + (Math.sign(f.z - own!.z) || 1) * 5, -m.pitch.hw + 5, m.pitch.hw - 5), t: 1.7 }; f.think = 1.7; } } }
  // a career man who has gone after the ball leaves somebody free: the team mate with the least to do takes that man over
  const H = me, left = H >= 0 && m.pl[H].slot ? m.pl[o * 15 + MARKS[m.pl[H].slot]] : null; let cover = -1; if (left && left !== own && left.off <= 0 && m.dist(m.pl[H], left) > 6 && m.gd(o, left.x, left.z) < 60) { let b = 1e9; for (let i = s * m.n + 1; i < (s + 1) * m.n; i++) { const p = m.pl[i]; if (i === H || p.off > 0 || p === first || p === second) continue; const q = m.pl[o * 15 + MARKS[p.slot]], v = m.dist(p, left) - Math.min(70, q.off > 0 ? 70 : m.gd(o, q.x, q.z)) * .8 - (m.covers[s] === i ? 6 : 0); if (v < b) { b = v; cover = i; } } } m.covers[s] = cover; const L = loner(m, s);
  for (let i = s * m.n + 1; i < (s + 1) * m.n; i++) {
    const p = m.pl[i]; if (p.off > 0) continue; const top = m.top(p); p.run = null;
    if (own && (p === first || p === meets || (p === second && (m.dist(p, own) < (hunt < 0 ? 11 : 5) && danger < (hunt < 0 ? 38 : 45) || m.dist(p, own) < 16 * chase || (own.idle > 1.5 && m.dist(p, own) < 22))))) { p.tx = own.id; press(m, p, own, p === second, dt); continue; } p.tx = -1;
    if (L && L.by === i) { p.lagX = m.pl[m.hero(o)].x; p.lagZ = m.pl[m.hero(o)].z; p.look = Math.atan2(bz - p.z, bx - p.x); go(p, L.x, L.z, top * (Math.hypot(L.x - p.x, L.z - p.z) > 3 ? .95 : .6), .5); continue; }
    const man = i === cover ? left! : m.pl[o * 15 + MARKS[p.slot]]; let mx = man.x, mz = man.z; p.lagX += (mx - p.lagX) * lag; p.lagZ += (mz - p.lagZ) * lag; if (man.off > 0 || (man === own)) { const [u, z] = shape(m, 6, -bu, 0); p.lagX = lerp(p.lagX, (bx + gx) / 2, .05); p.lagZ = lerp(p.lagZ, bz * .4, .05); void u; void z; }
    const Dg = Math.hypot(gx - p.lagX, p.lagZ) || 1, Db = Math.hypot(bx - p.lagX, bz - p.lagZ), goalSide = clamp(1 + Db * .085, 1, 4.2) * (m.hurl ? .8 : 1) * (hunt < 0 && Db > 6 ? 1.4 : 1); let x = p.lagX + (gx - p.lagX) / Dg * goalSide, z = p.lagZ + (-p.lagZ / Dg) * goalSide; const lean = clamp(.9 / Math.max(3, Db), 0, .3); x += (bx - x) * lean * .6; z += (bz - z) * lean;
    // drop off men who are too far out to hurt you and crowd the scoring zone. Football teams all but give up the outfield and wait on their own 45
    const off = hunt < 0 ? 41 : 46; if ((!m.hurl || hunt < 0) && Dg > off && Db > (hunt < 0 ? 13 : lerp(16, 8, savvy(m))) && p.slot < 12 && chase < .3) { const k = clamp((Dg - off) / (hunt < 0 ? 12 : lerp(25, 14, savvy(m))), 0, hunt < 0 ? .92 : lerp(.55, .85, savvy(m))); x = lerp(x, gx + dir * (m.hurl ? 48 : hunt < 0 ? 33 : 37), k); }
    if (S && S.type !== 'kickout') { const d = Math.hypot(x - S.x, z - S.z); if (d < 14) { x = S.x + (x - S.x) / (d || 1) * 14; z = S.z + (z - S.z) / (d || 1) * 14; } }
    if (m.foot) keepShape(m, p, s, false, nx => { x = nx; }, x); const far = Math.hypot(x - p.x, z - p.z); p.look = Math.atan2(bz - p.z, bx - p.x); go(p, x, z, top * (far > 9 ? .96 : far > 3 ? .8 : .55), .5);
  }
}
/** A career man left on his own near the goal: the nearest spare defender goes to him, because the man who should be marking him is a whole pitch away. */
function loner(m: Match, s: Side): { by: number; x: number; z: number } | null {
  const o = (1 - s) as Side, H = m.hero(o); if (H < 0 || H === m.owner) return null; const h = m.pl[H], mark = m.pl[s * 15 + MARKS[h.slot]]; if (!h.slot || m.gd(o, h.x, h.z) > 45 || mark.off <= 0 && m.dist(mark, h) < 7) { m.minder[s] = -1; return null; }
  let by = -1, b = 1e9; for (let k = 1; k <= 6; k++) { const p = m.pl[s * 15 + k]; if (p.off > 0 || p.id === m.owner || p.act === ACT.fall) continue; const v = m.dist(p, h) - (m.minder[s] === p.id ? 8 : 0) + (k > 3 ? 4 : 0); if (v < b) { b = v; by = p.id; } } m.minder[s] = by;
  const gx = -m.pitch.hl * m.dir[s], D = Math.hypot(gx - h.x, h.z) || 1; return { by, x: h.x + (gx - h.x) / D * Math.min(1.3, D * .4), z: h.z - h.z / D * Math.min(1.3, D * .4) };
}
export function press(m: Match, d: Pl, c: Pl, helper: boolean, dt: number) {
  const s = d.side, sk = m.skill[s], gx = m.pitch.hl * m.dir[c.side], gd = Math.hypot(gx - c.x, c.z) || 1, D = m.dist(d, c), lead = helper && D > 4 ? Math.min(.8, D / 13) /* he goes to where the man will be */ : .22; const imm = m.immune === c.id, gap = imm ? 4.6 : helper ? 1.5 : D > 5 ? .9 : .95; const px = c.x + c.vx * lead, pz = c.z + c.vz * lead; let x = px + (gx - c.x) / gd * gap, z = pz + (-c.z / gd) * gap; if (helper) { x += -c.vz * .12; z += c.vx * .12; }
  p_look(d, c); go(d, x, z, m.top(d) * (D > 2.2 ? 1 : .93), .25); if (imm || D > 1.5) return; d.think -= dt;
  if (c.act === ACT.shoot || c.act === ACT.kick || c.act === ACT.strike || c.act === ACT.low) { if (c.t < .3 && !d.act && m.r.chance((m.canHook(d) ? .012 : .1) * sk.tackle)) m.block(d); return; }
  if (c.y > .12) { d.think = Math.max(d.think, .06); return; } /* he is still in the air with it: wait for him to come down */
  if (d.think > 0) return; d.think = sk.react * (.8 + m.r.next()); const keen = sk.tackle * m.nerve(d.side, c) * (1 + Math.min(2, c.idle * .5)); const eager = m.afl ? clamp(sk.tackle - 1.02, 0, 1) : 0; /* in Aussie rules a man can be wrapped up at any moment, and the sharper sides know it */ if (c.idle > 1.2 && m.r.chance(Math.min(.8, .25 * c.idle * (.4 + sk.tackle * m.nerve(d.side, c))))) m.tackle(d); /* a man standing on the ball is robbed, whichever way he is facing */ else if (c.carry && m.r.chance(.62 * keen) && (Math.cos(angDiff(Math.atan2(d.z - c.z, d.x - c.x), c.face)) > -.4 || m.r.chance(.2))) m.tackle(d); else if (Math.cos(angDiff(Math.atan2(d.z - c.z, d.x - c.x), c.face)) > -.2 && m.r.chance((.12 + eager * .6) * keen)) m.tackle(d); else if (m.afl && D < 1.3 && m.r.chance(.24 * keen)) m.tackle(d); /* there he can be caught from any side */ else if (Math.abs(Math.sin(angDiff(Math.atan2(d.z - c.z, d.x - c.x), c.face))) > .75 && m.r.chance(.13)) m.shoulder(d);
}
const p_look = (d: Pl, c: Pl) => { d.look = Math.atan2(c.z - d.z, c.x - d.x); };

// ---------- loose ball
/** How near to where a high ball comes down a man has to be to go up for it, metres. */
const RISE = 1.1;
/** `late`: how much longer the side that didn't kick it takes to read where it is going. */
export function chase(m: Match, late = 0) {
  const b = m.ball, P = m.path; if (!P.length) return; const top2: { p: Pl; t: number; x: number; z: number; y: number; at: number }[][] = [[], []];
  for (const p of m.pl) { if (p.off > 0 || p.act === ACT.fall || p.stun > .3 || (m.drill?.alone && p === m.drill.me)) continue; if (m.gk(p) && (m.gd((1 - p.side) as Side, P[Math.min(P.length - 1, 12)].x, P[Math.min(P.length - 1, 12)].z) > 20)) continue; if ((m.foot || m.ir || m.afl && m.intended >= 0 && m.gd(m.pl[m.intended].side, m.pl[m.intended].x, m.pl[m.intended].z) > 50) && !m.drill && m.flightKick && m.koTarget < 0 && m.intended >= 0 && !m.shot && m.pl[m.intended].side !== p.side && m.flight < .25 + m.skill[p.side].react * (m.foot ? 2.2 : m.afl ? Math.min(3, 1.2 / m.skill[p.side].react) : .8)) continue; /* a defender has to see where a kick is going before he can run there */ const v = m.top(p) * .92, react = p.id === m.intended ? 0 : (m.flight < m.skill[p.side].react ? .15 : 0) + (late && m.lastKick >= 0 && m.pl[m.lastKick].side !== p.side ? late : 0); let hit = P[P.length - 1], T = hit.t + 9; const alone = m.flightKick && p.id === m.intended && !m.pl.some(q => q.side !== p.side && q.off <= 0 && Math.abs(q.x - p.x) < 6 && Math.abs(q.z - p.z) < 6), reach = m.owner < 0 && (!m.flightKick || alone) && m.intended >= 0 && m.pl[m.intended].side === p.side ? 2 : 2.5; /* a hand pass is met where it can be caught, not stood under as it goes over, and so is a kick to a man on his own */ for (const q of P) { if (q.y > reach || Math.abs(q.x) > m.pitch.hl + 1 || Math.abs(q.z) > m.pitch.hw + 1) continue; const D = Math.hypot(q.x - p.x, q.z - p.z) - .7; if (D <= v * Math.max(0, q.t - react - .1)) { hit = q; T = q.t; break; } } if (T > 50) T = 50; if (T > hit.t) T = Math.hypot(hit.x - p.x, hit.z - p.z) / v + hit.t * .2; const bias = p.id === m.intended ? -.5 : 0, slot = m.foot && ((p.slot >= 12 && m.u(p.side, hit.x) < 0) || (p.slot <= 3 && p.slot > 0 && m.u(p.side, hit.x) > 0)) ? 6 : 0; top2[p.side].push({ p, t: T + bias + slot, x: hit.x, z: hit.z, y: hit.y, at: hit.t - m.pathAge / 60 }); }
  const shotOver = m.shot && !m.shot.low && b.vy > -4 && b.y > 3; for (const s of [0, 1] as Side[]) { const L = top2[s].sort((a, c) => a.t - c.t), H = m.hero(s); let n = m.owner < 0 && m.flight < 9 ? (m.koTarget < 0 && m.intended >= 0 && m.pl[m.intended].side === s ? 1 : 2) : 1; const to = L.findIndex(l => l.p.id === m.intended); if (to >= n) { L.splice(n++, 0, L.splice(to, 1)[0]); } /* somebody else may be nearer to where it passes, but the man it was meant for never stands and watches */ if (H >= 0 && m.intended !== H && L.slice(0, n).some(l => l.p.id === H)) n++; /* nobody stands off a loose ball because a career man might get it */ for (let i = 0; i < Math.min(n, L.length); i++) { const { p, x, z, y, t, at } = L[i]; if (shotOver) continue; if (m.busy(p) && p.act !== ACT.jump) continue; p.run = null; p.look = Math.atan2(b.z - p.z, b.x - p.x); const D = go(p, x, z, m.top(p), .12); if (b.y < 1.1 && D > .12) p.spd = Math.min(m.top(p), p.spd + Math.max(0, b.vx * p.mx + b.vz * p.mz)); /* a ball rolling away is run onto, not followed at its own pace just out of reach */ else if (D > .25 && (m.intended < 0 || p.id === m.intended)) p.spd = Math.max(p.spd, Math.min(m.top(p), (D - .1) / Math.max(at, .08))); /* and he keeps running until he is where he will meet it, instead of slowing down and letting it past him */ if (i === 1 && D < 2) { p.spd *= .5; } void t; void y;
      const fall = b.vy * b.vy + 19.6 * (b.y - 2.8), tt = fall > 0 ? (b.vy + Math.sqrt(fall)) / 9.8 : 9, hd = Math.hypot(b.x + b.vx * tt * .95 - p.x - p.vx * tt * .5, b.z + b.vz * tt * .95 - p.z - p.vz * tt * .5); if (b.y > 2.4 && hd < 1.3 && tt < .44 && tt > .24 && !m.busy(p)) { const foe = m.pl.some(q => q.side !== p.side && q.off <= 0 && Math.hypot(q.x - b.x, q.z - b.z) < 3); if (foe || m.r.chance(.06)) m.jump(p); } } }
  if (!shotOver && b.y > 2.4 && m.phase === 'play' && !m.drill) { // nobody stands underneath a high ball and watches an opponent take it
    const k = P.findIndex((q, i) => i > 0 && q.y <= 2.8 && P[i - 1].y > q.y && q.t >= m.pathAge / 60), at = k < 0 ? 9 : P[k].t - m.pathAge / 60;
    if (at < .4 && at > .2) { const under = m.pl.filter(p => p.off <= 0 && p.act !== ACT.fall && Math.hypot(P[k].x - p.x - p.vx * at * .5, P[k].z - p.z - p.vz * at * .5) < RISE);
      for (const p of under) if (!m.isHuman(p.id) && !m.gk(p) && !m.busy(p) && p.stun <= 0 && under.some(q => q.side !== p.side)) m.jump(p); }
  }
}

// ---------- goalkeepers
export function keepers(m: Match) {
  for (const s of [0, 1] as Side[]) { const g = m.pl[s * m.n]; if (m.pens && (m.pens.spots || s === m.pens.turn || m.pens.pending) && !g.act) { if (m.pens.spots) go(g, m.pitch.hl - 4, s ? 24 : -24, 5, .5); else if (s === m.pens.turn) go(g, m.pitch.hl - 9, 17, 4, .5); continue; } if (g.off > 0 || m.owner === g.id || (m.set && m.set.taker === g.id)) continue; const dir = m.dir[s], gx = -m.pitch.hl * dir, b = m.ball, dx = b.x - gx, dz = b.z, D = Math.hypot(dx, dz); if (g.act === ACT.dive) continue; if (m.owner < 0 && m.phase === 'play' && g.run) { g.run = null; } const danger = D < 45 || m.owner < 0; g.look = Math.atan2(dz - g.z, b.x - g.x);
    // anything else that comes straight at him, off a boot, a hand or the ground: his hands go up to meet it
    if (m.phase === 'play' && m.owner < 0 && !g.act && D < 14 && !m.mine(g.id) && Math.hypot(b.vx, b.vz) > 2.5 && (m.shot?.side === 1 - s || m.lastTouch >= 0 && m.pl[m.lastTouch].side !== s)) { const r = m.crossing(g); if (r && r.t < .3 && Math.abs(r.off) < .8 && r.y < 2.45) { if (r.y > 2.1) m.start(g, ACT.jump); else m.start(g, ACT.save, { x: r.y, y: 0, z: r.off, dir: 0 }); continue; } }
    // a point attempt dropping short under the bar: get under it, and jump for a high one
    if (m.phase === 'play' && m.owner < 0 && !m.shot?.low && D < 40) { const hit = m.path.find(q => Math.abs(q.x - gx) < .9 && q.y > .15); if (hit && hit.y < 3.1 && Math.abs(hit.z) < 4) { const left = hit.t - m.pathAge / 60; go(g, gx + dir * .5, clamp(hit.z, -3.1, 3.1), m.top(g), .05); if (hit.y > 2 && left < .32 && !g.act) m.start(g, ACT.jump); continue; } }
    if (m.phase === 'play' && m.owner < 0 && D < 20 && (g.mx || g.mz) && !m.shot && Math.hypot(b.x - g.x, b.z - g.z) < 9) continue; // already going for it
    const out = m.phase === 'set' && m.set!.type === 'penalty' ? .2 : clamp(D * .09, .7, m.hurl ? 3.5 : danger ? 4 : 14); let x = gx + dx / (D || 1) * out, z = dz / (D || 1) * out; const c = m.owner >= 0 && m.pl[m.owner].side !== s ? m.pl[m.owner] : null; if (c && D < 13 && Math.abs(c.z) < 9) { x = lerp(x, c.x, .32); z = lerp(z, c.z, .32); if (D < 5 && m.dist(g, c) < 1.4) m.tackle(g); } let pace = .75, near = D < 45 && Math.hypot(g.vx, g.vz) < .4 ? .45 : .15; /* set, he stays set until it is worth moving his feet */
    if (c && m.phase === 'play' && !m.drill) { const G = Math.hypot(gx - c.x, c.z), winds = c.arg?.kind === 'low' && !c.hit;
      if (winds && G < 34) { const off = c.z * Math.abs(gx - g.x) / (Math.abs(gx - c.x) || 1) - g.z; if (G < 13 && Math.abs(off) > .12) { g.mx = 0; g.mz = Math.sign(off); g.spd = Math.min(3.6 - m.skill[s].react * 3, Math.abs(off) * 8); } else { g.mx = g.mz = 0; g.spd = 0; } continue; } // the boot is going back: he stops where he is and gets his feet under him, and close in he only shuffles across to stay between the man and the goal
      if (G < 21 && Math.abs(c.z) < 12 && !m.pl.some(q => q.side === s && q !== g && q.off <= 0 && q.act !== ACT.fall && Math.hypot(gx - q.x, q.z) < G - .5 && Math.hypot(q.x - c.x, q.z - c.z) < 7)) { /* through on his own: out to him, on the line to the middle of the goal, to leave less of it to aim at */ const f = clamp(Math.min(G * .4, G - 2.2), .8, G < 13 ? 3.1 : 6) /* a few steps out, and no further once the man is near: too far and he is gone past */ / (G || 1); x = gx + (c.x - gx) * f; z = c.z * f; pace = 1; if (m.dist(g, c) < 1.7) m.tackle(g); } } if (!m.hurl && D > 55 && m.phase === 'play') x = lerp(x, gx + dir * 24, clamp((D - 55) / 45, 0, 1)); /* up behind his backs as the play goes away, and back again in good time */
    if (pace < 1 && D > 30 && m.phase === 'play') { const far = Math.hypot(x - g.x, z - g.z); if (Math.hypot(g.vx, g.vz) < .4) near = clamp(D * .04 - .6, .45, 3); /* with the play a long way off he stands, and moves once it has really shifted */ pace = Math.min(pace, .16 + far * .05); /* and then he walks it, unless he is badly out of his ground */ }
    go(g, x, z, m.top(g) * pace, near); }
}
/** The goalkeeper reads a shot as it is struck, after a human reaction time. */
export function keeperReact(m: Match) {
  const sh = m.shot; if (!sh) return; const g = m.pl[(1 - sh.side) * m.n], b = m.ball; if (g.off > 0 || !sh.low) return;
  // a person facing a penalty picks the side: whichever way the stick is held as it is struck
  if (sh.set === 'penalty' && m.mine(g.id) && Math.abs(m.pressed(g).z) > .3) { m.start(g, ACT.dive, { x: 0, y: 0, z: 0, dir: Math.sign(m.pressed(g).z) }); g.t = -.08; return; } if (m.drill && sh.side === 1) return; const gx = m.pitch.hl * m.dir[sh.side], t = Math.abs((g.x - b.x) / (b.vx || 1)); const z = b.z + b.vz * t, off = z - g.z; void gx; if (Math.abs(b.z + b.vz * Math.abs((gx - b.x) / (b.vx || 1))) > 4.2) return; {
    // at the striker's feet there is nothing to read: he is spreading himself as the boot comes through, and it hits him or it doesn't
    const gap = Math.hypot(g.x - b.x, g.z - b.z); if (sh.set !== 'penalty' && gap < 3.8 && !m.mine(g.id) && Math.abs(off) < 1.7 && m.r.chance(clamp(.92 - m.skill[g.side].react * .8 + (g.at.gk - .75) * .5, .2, .92))) { m.start(g, ACT.dive, { x: 0, y: 0, z: 0, dir: Math.sign(off) || 1, early: true }); g.t = .1; return; }
    const human = m.o.human[g.side] ? m.skill[g.side].react * .8 : m.skill[g.side].react, wait = Math.max(.06, clamp(.1 + human * .32 + (m.foot && m.hero(g.side) === g.id ? .08 /* in a career the dive is yours to call */ : 0) + m.r.normal(.03), .06, .46) - (g.at.gk - .7) * .12), guess = sh.set === 'penalty' && m.r.chance(m.o.human[sh.side] ? { easy: .85, medium: .55, hard: .36, advanced: .24 }[m.o.level] : .36) /* an easier goalkeeper picks a side before he has seen anything */ ? Math.sign(m.r.next() - .5) : Math.sign(off) || 1;
    if (sh.set === 'penalty') { if (Math.abs(off) > .75) { m.start(g, ACT.dive, { x: 0, y: 0, z: 0, dir: guess }); g.t = -Math.max(.02, wait - .1); } return; } m.start(g, ACT.dive, { x: 0, y: 0, z: 0, dir: Math.sign(off) || 1, see: m.tick + Math.round(wait * clamp(Math.hypot(g.x - b.x, g.z - b.z) / 11, .45, 1) /* close in he goes with the swing of the boot */ * 60) }); g.t = -1;
  }
}

// ---------- set pieces
/** From how far a hurler will try to cut a sideline ball over the bar, in metres. */
const CUT = 66;
export function pickTaker(m: Match, S: SetPiece): number {
  if (m.pens) { const o = m.pens.order[S.side]; return o[m.pens.log[S.side].length % o.length]; }
  const T = m.pl.filter(p => p.side === S.side && p.off <= 0); if (S.taker >= 0 && m.pl[S.taker].off <= 0) return S.taker; if (S.type === 'kickout') return S.side * 15; const d = m.gd(S.side, S.x, S.z), D = (p: Pl) => Math.hypot(p.x - S.x, p.z - S.z);
  if (S.type === 'penalty' || S.type === '45' || (S.type === 'free' && d < (m.hurl ? 80 : 56))) { const far = d > 42 && !m.hurl; return T.filter(p => p.slot > 3 || (p.slot === 0 && (p.at.free > .8 || far) && p.at.kick > .85 && d > 40)).sort((a, b) => (b.at.free + (far ? b.at.kick * .7 : 0)) - D(b) * .0022 - (a.at.free + (far ? a.at.kick * .7 : 0)) + D(a) * .0022)[0].id; }
  if (m.hurl && S.type === 'sideline' && d < CUT) return T.filter(p => p.slot > 3).sort((a, b) => b.at.free - D(b) * .005 - a.at.free + D(a) * .005)[0].id; // a cut near enough to score from is left to the man who has the knack of it
  return T.filter(p => p.slot > 0).sort((a, b) => D(a) - D(b))[0].id;
}
export function worthShot(m: Match, S: SetPiece, t: Pl) { if (m.hooter) return true; /* time is up, so nobody else may touch it */ if (S.type === 'sideline') return m.hurl && m.gd(S.side, S.x, S.z) < CUT && t.at.free > .7 && chance(m, t, S.x, S.z, 0, true) > .36; const d = m.gd(S.side, S.x, S.z); if (S.type === '45') return d < m.range(t, true) * 1.02; return d < m.range(t, true) * .99 && chance(m, t, S.x, S.z, 0, true) * (outsideArc(m.pitch, S.x, S.z, m.dir[S.side]) && m.foot ? 2 : 1) > (m.ir ? .42 : .5); }
export const markFree = (m: Match, p: Pl) => chance(m, p, p.x, p.z, 0, true) > .7 && roomOf(m, p) < 2.6;
/** Compromise rules: stop for the free kick, or keep going? A man who can score from here, or who is hemmed in, stops. */
export const takesMark = (m: Match, p: Pl) => (m.gd(p.side, p.x, p.z) < m.range(p) * .95 && chance(m, p, p.x, p.z, 0, true) > .42 && m.gd(p.side, p.x, p.z) > 13) || (roomOf(m, p) < 4 ? m.r.chance(.6) : m.r.chance(.15));
/** Solo and go: take it quickly when there is grass ahead. */
export function wantsGo(m: Match, c: Pl): boolean { if (!m.go || m.go.t < .16) return false; if (m.mine(c.id)) { const i = m.pressed(c); return m.go.t > .2 && (i.sprint && (i.x !== 0 || i.z !== 0)) && m.hand(c).fresh; } if (m.go.mark) return false; if (m.go.t > .18 && m.go.t < .22) { const d = m.gd(c.side, c.x, c.z); return m.r.chance(d < 45 ? .12 : .5 * m.skill[c.side].vision); } return false; }

/** Real goalkeepers send nearly half of their football kick-outs out to midfield or beyond. */
const LONG = .85;
function koSpot(m: Match, p: Pl, S: SetPiece): XZ {
  const mine = p.side === S.side; if (m.hurl) { const A = ATT_H[p.slot][mine ? 1 : 1]; const u = mine ? A[0] - 2 : A[0]; return [u, A[1]]; }
  if (m.ir) { const K: XZ[] = [[-61, 0], [-40, 20], [-38, 0], [-40, -20], [-20, 33], [-19, 11], [-20, -33], [-12, 24], [-8, -8], [2, 30], [6, 6], [2, -28], [28, 15], [32, 0], [28, -15]]; if (mine) return K[p.slot]; const [u, z] = K[MARKS[p.slot]]; return p.slot ? [-u - 2, -z * .94] : [-66, 0]; }
  const K: XZ[] = [[-52.5, 0], [-30, 15], [-29, -4], [-30, -20], [-22, 36], [-20, 4], [-22, -36], [-4, 12], [-3, -12], [6, 33], [9, 2], [6, -33], [34, 15], [38, 0], [34, -15]]; if (mine) return K[p.slot]; const [u, z] = K[MARKS[p.slot]]; const back = p.slot === 0 ? 0 : 2.2; if (p.slot === 0) return [-66, 0]; return [-u - back, -z * .94];
}
function setMoves(m: Match, dt: number) {
  const S = m.set!; const t = m.pl[S.taker];
  for (const p of m.pl) { if (p.off > 0 || p === t || m.pens?.spots) continue;
    if (S.type === 'kickout' && t.act && t.arg?.to === p.id) { // the man it is meant for breaks away from his marker as the kicker starts his run
      const man = nearestFoe(m, p), dx = p.x - man.x, dz = p.z - man.z, D = Math.hypot(dx, dz) || 1, w = m.pitch.hw - 6; let ax = dx / D, az = dz / D; if (Math.abs(p.z + az * 7) > w) { az = -az * .3; ax = -Math.sign(S.x) * .9; } const far = m.hurl && Math.hypot(p.x - S.x, p.z - S.z) > 42 ? 2 : 7 /* a long puck-out comes down on two men, and either may win it */, x = p.x + ax * far, e = goalD(m, x, p.z, S.x); go(p, m.foot && e < 43 ? p.x : m.ir && Math.abs(S.x) - Math.abs(x) < 38 && Math.sign(x) === Math.sign(S.x) ? p.x : x, clamp(p.z + az * far, -w, w), m.top(p), .3); p.look = null; continue; }
    if (S.type === 'kickout') { let [u, z] = koSpot(m, p, S); const w = m.tick / 60 + p.id; if (S.t > 1.2 && p.side === S.side && p.slot) { const c = Math.sin(w * 1.3 + p.slot) * 5; u += Math.cos(w * .9) * 2.5; z += c; } if (p.slot === 0) { continue; } let x = u * m.dir[p.side], zz = z * m.dir[p.side]; if (p.side !== S.side && S.t > 1) { const man = m.pl[S.side * 15 + MARKS[p.slot]]; const tight = m.hurl && man.slot >= 4 ? .95 : .75; x = lerp(x, man.x + (man.x - S.x) * (m.hurl ? .012 : .03), tight); zz = lerp(zz, man.z * (m.hurl ? .98 : .95), tight); /* some kick-outs are let go short, to a half-back with nobody near him, so that the rest can get back */ if (m.foot && man.slot >= 4 && man.slot <= 6 && hash(`short${S.side}${m.stats[S.side].koAll}`) % 5 < 2) x += Math.sign(man.x - S.x || 1) * 11; /* in hurling the full backs are the ones left alone, and a short puck-out to one of them is nearly always kept */ if (m.hurl && man.slot >= 1 && man.slot <= 3 && hash(`short${S.side}${m.stats[S.side].koAll}`) % 5 < 2) x += Math.sign(man.x - S.x || 1) * 15; } const e = goalD(m, x, zz, S.x); if (m.foot && e < 41) { const gx = Math.sign(S.x) * m.pitch.hl; x = gx + (x - gx) / e * 41; zz = zz / e * 41; } go(p, x, zz, m.top(p) * .85, .8); p.look = Math.atan2(S.z - p.z, S.x - p.x); }
    else if (S.type === 'penalty') { if (m.pens && (p.slot || p.side === S.side)) continue; if (p.slot === 0 && p.side !== S.side) { go(p, m.dir[S.side] * (m.pitch.hl - .25), 0, 5, .1); p.look = m.dir[S.side] > 0 ? Math.PI : 0; continue; } if (m.foot) { // both sides still have to keep men back and men up
        if (p.side === S.side && p.slot >= 2 && p.slot <= 4) { go(p, -m.dir[S.side] * 9, (p.slot - 3) * 15, m.top(p) * .8, .6); continue; }
        if (p.side !== S.side && p.slot >= 12) { go(p, m.dir[p.side] * 9, (p.slot - 13) * 15, m.top(p) * .8, .6); continue; } }
      const k = hash('pen' + p.id) % 20; go(p, S.x - m.dir[S.side] * (13.3 + (k % 5) * 1.2), (k - 9.5) * 1.9, m.top(p) * .8, .6); p.look = m.dir[S.side] > 0 ? 0 : Math.PI; } }
  takerMoves(m, S, t, dt);
}
/** The man with the free: he walks back, lines it up and takes it. */
export function takerMoves(m: Match, S: SetPiece, t: Pl, dt: number) {
  const [hx, hz] = m.setStance(S, t), run = m.top(t) * .9;
  if (!t.act) { go(t, hx, hz, m.dist(t, S) > 12 ? run : 5.2, .3); t.look = S.ready || m.dist(t, S) < 4 ? m.setHeading(S) : null; if (S.ready && m.owner !== t.id) t.look = Math.atan2(S.z - t.z, S.x - t.x); }
  else if (t.act === ACT.place) { const k = t.t; if (k > .28 && k < 1.12) { const D = Math.hypot(S.x - t.x, S.z - t.z); t.mx = (S.x - t.x) / (D || 1); t.mz = (S.z - t.z) / (D || 1); t.spd = D > .55 ? Math.min(5.4, (D - .42) / Math.max(.06, 1.1 - k)) : .6; } else t.spd = k < .3 ? 0 : 2; }
  else if (t.act === ACT.lift) { // he steps up, bends, rolls it onto the hurley and throws it up, and it is falling when he meets it
    const k = t.t, D = Math.hypot(S.x - t.x, S.z - t.z); t.mx = (S.x - t.x) / (D || 1); t.mz = (S.z - t.z) / (D || 1); t.spd = D > .62 && k < .9 ? 1.5 : 0;
    if (!t.hit) { const u = Math.max(0, k - .42); Object.assign(m.ball, { x: S.x, z: S.z, y: Math.max(m.kind.r, m.kind.r + (4.38 * u - 4.9 * u * u)) }); } }
  else if (t.act === ACT.punt) { t.mx = Math.cos(m.setHeading(S)); t.mz = Math.sin(m.setHeading(S)); t.spd = 2.6; }
  if (S.to !== undefined && !t.act) { // a man is picked: walk round behind the ball until lined up with him, then take it
    const q = m.pl[S.to]; S.since = (S.since ?? 0) + dt; if (q.off > 0) { S.to = undefined; return; } S.aim = angDiff(Math.atan2(q.z - S.z, q.x - S.x), m.setHeading({ ...S, aim: 0 })); const [x, z] = m.setStance(S, t); const own = m.owner === t.id; if (S.since > .4 && (S.hands && !m.hurl ? own || S.since > 2.5 : S.hands || Math.hypot(t.x - x, t.z - z) < .45) && Math.abs(angDiff(own ? m.setHeading(S) : Math.atan2(S.z - t.z, S.x - t.x) /* he has his eye on the ball */, t.face)) < .2 || S.since > 2.5) { S.to = undefined; setPass(m, S, t, q); } return; }
  if (!m.mine(t.id) && S.ready && !t.act && S.t > S.think && (S.t > S.think + 3 || clearOf(m, S))) takeSet(m, S, t);
}
const nearestFoe = (m: Match, p: Pl) => { let b = m.pl[(1 - p.side) * m.n + 7], v = 1e9; for (const q of m.pl) if (q.side !== p.side && q.off <= 0) { const d = m.dist(p, q); if (d < v) { v = d; b = q; } } return b; };
const goalD = (m: Match, x: number, z: number, ref: number) => Math.hypot(Math.sign(ref) * m.pitch.hl - x, z);
export function takeSet(m: Match, S: SetPiece, t: Pl) {
  if (t.act) return; S.ready = true;
  if (S.type === 'penalty') { m.shootLow(t, m.r.chance(.5) ? m.r.range(.62, .98) : -m.r.range(.62, .98), m.r.next()); return; }
  if (S.shot) { m.shoot(t, { pow: 1 + m.r.normal(.02 * m.skill[t.side].err) }); return; }
  const q = bestTarget(m, S, t); if (!q) { m.shoot(t); return; } S.to = q.id; S.since = 0;
}
/** Teammate choice for a kick-out, sideline or long free. */
const STAY = .6;
export function bestTarget(m: Match, S: SetPiece, t: Pl, dirX?: number, dirZ?: number, now = -1 /* the man already in the ring: only somebody clearly better takes it from him */): Pl | null {
  let best: Pl | null = null, bv = -9; const R = m.reach(t) * (S.type === 'kickout' ? 1.05 : .95); for (let i = S.side * m.n; i < (S.side + 1) * m.n; i++) { const q = m.pl[i]; if (q === t || q.off > 0 || m.gk(q)) continue; const D = Math.hypot(q.x - S.x, q.z - S.z); if (D > R + 4 || D < 5 || (m.ir && S.type === 'kickout' && m.pitch.hl - q.x * Math.sign(S.x) < LINES.l45 + 3)) continue; let v: number;
    if (dirX !== undefined) { const c = ((q.x - S.x) * dirX + (q.z - S.z) * dirZ!) / D; const ko = S.type === 'kickout'; v = c * 3 - Math.abs(D - (ko && m.hurl ? 55 : 32)) * .012 + Math.min(roomOf(m, q), 6) * (ko ? .1 : .06) + (ko && c > .3 ? lane(m, { ...t, x: S.x, z: S.z }, q, D > 17) * .5 : 0); } else { const rm = roomOf(m, q), c = lane(m, { ...t, x: S.x, z: S.z }, q, D > 17); v = c * (worth(m, q, q.x, q.z, rm) + .3) + Math.min(rm, 7) * .05 - (1 - c) * .5 + (D > 30 ? q.at.jmp * .12 : 0) + (S.type === 'kickout' ? Math.min(rm, 8) * .15 + planOf(m, S.side).kickouts * clamp((D - (m.hurl ? 50 : 36)) / 18, -1, 1) * .6 + (m.foot && D > 42 && !m.o.human[S.side] ? LONG : 0) /* somebody new is shown the safe man */ : 0) + m.r.normal(.09) + (q.id === now ? STAY : 0); } if (v > bv) { bv = v; best = q; } } return best;
}
export function setPass(m: Match, S: SetPiece, t: Pl, q: Pl) {
  const D = Math.hypot(q.x - S.x, q.z - S.z), sk = m.skill[t.side], T = (S.hands ? .85 : 1.15) + D / (m.hurl ? 24 : 17); const err = (.035 + .05 * (1 - t.at.kick)) * (.45 + .55 * sk.err), x = q.x + q.vx * T * .3, z = q.z + q.vz * T * .3;
  if (S.hands && D < (m.afl ? 13 : 18) && !m.hurl) { m.start(t, ACT.hand, { x: q.x + q.vx * .8, y: 1.25, z: q.z + q.vz * .8, loft: .1 + D * .017, err: .04, to: q.id, kind: 'hand' }); return; }
  m.start(t, S.hands && !m.hurl ? ACT.punt : m.liftsIt(S) ? ACT.lift : m.hurl && S.type !== 'sideline' ? ACT.strike : ACT.place, { x, y: 1.9, z, loft: clamp(.42 + D * .005, .4, .78), err, to: q.id, kind: 'pass', pow: 1 });
}
