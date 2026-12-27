// How the computer plays Aussie rules: eighteen men on an oval, leading for marks, crowding the ruck contest, and kicking long into the forward fifty.
import { bold, chance, chase, endgame, go, lane, press, roomOf, STEPS_OUT, takerMoves, takeSet } from '../sim/brain';
import { AFL } from '../sim/pitch';
import { angDiff, clamp, lerp } from '../sim/rng';
import { ACT, EVEN, type Pl, type SetPiece, type Side } from '../sim/types';
import type { AflMatch } from './match';

type XZ = [number, number];
// Where each man belongs, as parts of the ground's half-length and half-width, for a ball deep in his own half, in the middle, and deep in attack.
const SHAPE: XZ[][] = [
  [[-.9, .2], [-.52, .24], [-.16, .24]], [[-.88, 0], [-.58, 0], [-.22, 0]], [[-.9, -.2], [-.52, -.24], [-.16, -.24]],
  [[-.6, .46], [-.26, .46], [.18, .46]], [[-.6, 0], [-.28, 0], [.14, 0]], [[-.6, -.46], [-.26, -.46], [.18, -.46]],
  [[-.36, .7], [0, .7], [.44, .66]], [[-.42, .1], [.02, .08], [.5, .1]], [[-.36, -.7], [0, -.7], [.44, -.66]],
  [[-.08, .44], [.34, .46], [.66, .46]], [[-.06, 0], [.36, 0], [.64, 0]], [[-.08, -.44], [.34, -.46], [.66, -.46]],
  [[.28, .2], [.62, .24], [.84, .26]], [[.32, 0], [.68, 0], [.8, 0]], [[.28, -.2], [.62, -.24], [.84, -.26]],
  [[-.52, -.14], [-.04, -.12], [.42, -.14]], [[-.56, .16], [.08, .2], [.56, .24]], [[-.5, -.06], [.1, -.22], [.58, -.28]],
];
/** Whose man each place picks up. */
export const AGAINST = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 15, 16, 17];
/** The men who contest a ball-up: the ruckman, the centre and the two followers. */
export const BALLERS = [15, 7, 16, 17];

export function aflShape(m: AflMatch, slot: number, bu: number, bz: number): XZ {
  const { hl, hw } = m.pitch, A = SHAPE[slot], k = clamp(bu / (hl * .72), -1, 1), a = k < 0 ? lerp(A[1][0], A[0][0], -k) : lerp(A[1][0], A[2][0], k), z = k < 0 ? lerp(A[1][1], A[0][1], -k) : lerp(A[1][1], A[2][1], k);
  return m.within(a * hl, z * hw + bz * (slot < 3 || slot > 11 && slot < 15 ? .2 : .38), 5);
}
/** Centre ball-up: six men inside each fifty, one of them in the goal square, four in the centre square and a wingman on each side. */
export function centreSpot(m: AflMatch, slot: number): XZ {
  const { hl, hw } = m.pitch, B: XZ[] = [[-hl + 19, 13], [-hl + 6, 0], [-hl + 19, -13], [-hl + 38, 23], [-hl + 42, 0], [-hl + 38, -23]];
  if (slot < 6) return B[slot]; if (slot > 8 && slot < 15) { const [u, z] = B[AGAINST[slot]]; return [-u - 1.3, -z]; }
  return ({ 6: [-1, Math.min(hw - 8, 40)], 8: [1, -Math.min(hw - 8, 40)], 7: [-6.5, .8], 15: [-2.6, 0], 16: [-3.5, 5.5], 17: [-4, -5.5] } as Record<number, XZ>)[slot];
}
const planOf = (m: AflMatch, s: Side) => m.o.plans?.[s] ?? EVEN;

export function think(m: AflMatch, dt: number) {
  if (m.drill && !m.drill.full && m.contest) return rucks(m);
  if (m.drill && !m.drill.full && m.phase !== 'set' && m.phase !== 'dead' && m.phase !== 'throwin') return m.drill.think(dt);
  if (m.drill && !m.drill.full && m.phase === 'set') { m.drill.think(dt); return setMoves(m, dt); }
  if (m.phase === 'dead') return deadTime(m); if (m.phase === 'throwin') return stoppage(m);
  const side: Side = m.phase === 'set' ? m.set!.side : m.owner >= 0 ? m.pl[m.owner].side : m.intended >= 0 ? m.pl[m.intended].side : m.poss;
  attack(m, side, dt); defend(m, (1 - side) as Side, dt);
  if (m.contest) rucks(m); else if (m.owner < 0 && m.phase === 'play') { chase(m, m.flightKick ? .3 : 0); crumb(m); }
  if (m.phase === 'set') setMoves(m, dt);
}
/** Between the whistle and the restart. */
function deadTime(m: AflMatch) {
  if (m.next === 'throwin') return stoppage(m); const S = m.next as SetPiece | null; if (!S) { for (const p of m.pl) p.mx = p.mz = p.spd = 0; return; }
  places(m, S, 5.4); if (m.go) { const c = m.pl[m.go.p]; c.spd *= .9; } else if (S.taker >= 0) go(m.pl[S.taker], S.x, S.z, 5.5, 1);
}
/** Everybody walks to a ball-up or a throw-in and finds his man. */
function stoppage(m: AflMatch) {
  const T = m.stop, c = T.kind === 'centre', bu = [T.x * m.dir[0], T.x * m.dir[1]]; if (m.phase === 'throwin' && m.pt > 1.55 && m.ball.vy) return rucks(m);
  for (const p of m.pl) {
    if (p.off > 0) continue; const d = m.dir[p.side], k = BALLERS.indexOf(p.slot); let x: number, z: number;
    if (c) { const [u, w] = centreSpot(m, p.slot); x = u * d; z = w * d; }
    else if (!k) { x = T.cx - d * 1.1; z = T.cz; } else if (k > 0) { const a = [0, 2.6, 1.2, -1.2][k] + (p.side ? .35 : 0), r = p.slot === 7 ? 6 : 4.6; x = T.cx - d * Math.cos(a) * r * (k === 1 ? -1 : 1); z = T.cz + Math.sin(a) * r * (Math.abs(T.cz) > m.pitch.hw - 16 && Math.sign(Math.sin(a)) === Math.sign(T.cz) ? .5 : 1); }
    else { const [u, w] = aflShape(m, p.slot, bu[p.side], T.z * d); x = u * d; z = w * d; if (p.slot < 6) { const man = m.pl[(1 - p.side) * 18 + AGAINST[p.slot]]; x = lerp(x, man.x - d * 1.5, .6); z = lerp(z, man.z, .6); } }
    [x, z] = m.within(x, z, 1.5); const D = Math.hypot(x - p.x, z - p.z); go(p, x, z, c ? clamp(D * .4, 3.5, m.top(p) * .95) : k >= 0 ? clamp(D * .8, 2.4, m.top(p) * .85) : clamp(D * .3, 2, 5.6), .4); p.look = D < 4 ? Math.atan2(T.cz - p.z, T.cx - p.x) : null;
  }
}
/** The ball is up: the ruckmen go for it and everybody else waits on his toes. */
function rucks(m: AflMatch) {
  const T = m.stop, b = m.ball, tt = m.fallTo(2.9);
  for (const p of m.pl) { if (p.off > 0 || m.busy(p) && p.act !== ACT.jump) continue; if (p.slot === 15) { const d = m.dir[p.side]; go(p, T.cx - d * .42, T.cz, 4.6, .1); p.look = Math.atan2(b.z - p.z, b.x - p.x); if (tt < .34 && b.vy < 0 && !p.act && m.dist(p, { x: T.cx, z: T.cz }) < 2.6) m.jump(p); } else if (BALLERS.includes(p.slot)) { p.spd = Math.min(p.spd, 1.4); p.look = Math.atan2(b.z - p.z, b.x - p.x); } }
}
/** A small forward and his man wait at the front of a pack for whatever falls out of it. */
function crumb(m: AflMatch) {
  const b = m.ball; if (!m.flightKick || b.y < 3) return; const q = m.path.find(o => o.y < 2.4 && o.t > .2); if (!q) return;
  for (const s of [0, 1] as Side[]) { const L = m.pl.filter(p => p.side === s && p.off <= 0 && p.id !== m.intended && !m.busy(p) && p.slot !== 15).sort((a, c) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(c.x - q.x, c.z - q.z)).slice(2, 4); L.forEach((p, i) => { if (Math.hypot(p.x - q.x, p.z - q.z) < 22) go(p, q.x + m.dir[s] * (i ? -4 : 3.4), q.z + (i ? 2.5 : -2.5), m.top(p) * .9, .6); }); }
}

/** What having the ball here is worth, as the chance that a goal comes of it. */
export function spotWorth(m: AflMatch, s: Side, x: number, z: number) { const k = clamp((m.u(s, x) + m.pitch.hl) / (2 * m.pitch.hl), 0, 1); return .1 + .24 * k * k - .05 * Math.min(1, Math.abs(z) / m.pitch.hw) * (k < .5 ? 0 : 1); }
/** Who to give it to from here, and what it is worth. */
/** The boundary is a friend when you are far from goal: a ball spilled there goes out, not straight back over your head. */
const WIDE = .07;
export function bestPass(m: AflMatch, p: Pl, x: number, z: number, press_: number, set: boolean): { q: Pl | null; v: number; kick: boolean } {
  const s = p.side, dir = m.dir[s], sk = m.skill[s], way = planOf(m, s).attack, from = { ...p, x, z } as Pl, R = m.range(p) * .94, { chase: hurry, keep } = endgame(m, s); let q: Pl | null = null, bv = -9, bk = false;
  for (let i = s * 18; i < s * 18 + 18; i++) {
    const o = m.pl[i]; if (o === p || o.off > 0 || o.act === ACT.fall) continue; const D = Math.hypot(o.x - x, o.z - z); if (D < 3 || D > R || D > 13.5 && D < 16.5) continue; const kick = D > 15; if (kick && press_ > .8 && D > 35) continue;
    const T = kick ? .4 + D / 17 : .2 + D / 14, qx = o.x + o.vx * T * .8, qz = o.z + o.vz * T * .8; if (m.outside(qx, qz, -.5)) continue; const rm = roomOf(m, o), back = Math.cos(angDiff(Math.atan2(o.z - z, o.x - x), p.face)), lead = o.run?.kind === 'show' ? .1 : 0;
    let c = lane(m, from, o, kick) * (back < -.4 && !set ? .85 : 1); if (kick) c *= clamp(.02 + (rm - Math.max(0, D - 22) * .16) * .17 + lead, .08, 1) * (1 - Math.max(0, D - 25) * .013) * (press_ > .5 ? .85 : 1); const d = m.gd(s, qx, qz), shot = d < 52 ? chance(m, o, qx, qz, kick ? 0 : .5, kick) : 0, here = Math.max(spotWorth(m, s, qx, qz), shot * .92);
    // a ball that is not marked is not lost: it comes to ground, and it is anybody's
    const loss = spotWorth(m, (1 - s) as Side, qx, qz), spill = kick ? here * .26 - loss : -loss, v = c * here + (1 - c) * spill + (kick ? -.03 + .02 * way : .075 - m.hands * .014) + (m.call?.p === o.id ? .6 : c > .5 ? m.keen(o.id) : 0) + (qx - x) * dir * (.0004 + .0006 * way + .0015 * hurry) - keep * (1 - c) * .2 + (kick && rm > 4 ? .07 : 0) - Math.min(.12, m.fed[o.id] * .035) + (d > 50 ? WIDE * clamp((Math.abs(qz) / m.pitch.hw - .35) * 2.5, 0, 1) : 0) + m.r.normal(.03 / sk.vision);
    if (v > bv) { q = o; bv = v; bk = kick; }
  } return { q, v: bv, kick: bk };
}

function attack(m: AflMatch, s: Side, dt: number) {
  const dir = m.dir[s], own = m.owner >= 0 && m.pl[m.owner].side === s ? m.pl[m.owner] : null, S = m.set, bx = S ? S.x : own ? own.x : m.ball.x, bz = S ? S.z : own ? own.z : m.ball.z, bu = bx * dir, sk = m.skill[s], from = own ?? (S ? { x: S.x, z: S.z } : null), push = planOf(m, s).attack * 4;
  for (let i = s * 18; i < s * 18 + 18; i++) {
    const p = m.pl[i]; if (p.off > 0) continue; if (S && S.taker === p.id) continue; if (p === own) { carrier(m, p, dt); continue; }
    let [u, z] = aflShape(m, p.slot, bu, bz * dir), speed = Math.hypot(p.x - bx, p.z - bz) < 40 ? 4.6 : 3.2; const w = m.tick / 60 + p.id * 1.7; m.fed[p.id] *= 1 - dt * .02; u += Math.sin(w * .5) * 3 + (p.slot > 8 ? push : 0); z += Math.cos(w * .37) * 4; p.think -= dt;
    if (from && p.think <= 0 && (m.phase === 'play' || m.phase === 'set')) {
      p.think = 1.6 + m.r.next() * 4; p.run = null; const D = Math.hypot(p.x - from.x, p.z - from.z), r = m.r.next(), ahead = (p.x - from.x) * dir;
      if (D > 20 && D < 74 && r < (p.slot > 8 && p.slot < 15 ? .62 : .38)) { const keep = clamp(D * .62, 17, 44) / D; p.run = { kind: 'show', x: from.x + (p.x - from.x) * keep + m.r.normal(4), z: from.z + (p.z - from.z) * keep + m.r.normal(8), t: 2.3 }; } // leads up at the kicker
      else if (D < 20 && r < .6) p.run = { kind: 'loop', x: from.x + dir * m.r.range(6, 15), z: from.z + Math.sign(p.z - from.z || 1) * m.r.range(5, 11), t: 2 }; // runs past to take a handball
      else if (D < 50 && ahead > -12 && r < .82) p.run = { kind: 'cut', x: from.x + dir * m.r.range(18, 36), z: p.z + m.r.normal(12), t: 2.6 }; // finds the space in front
    }
    if (p.run && (p.run.t -= dt) > 0) { u = p.run.x * dir; z = p.run.z * dir; speed = m.top(p) * .96; } else p.run = null;
    let x = u * dir, zz = z * dir; if (from) { const D = Math.hypot(x - from.x, zz - from.z) || 1, min = S ? 9 : 6; if (D < min) { x = from.x + (x - from.x) / D * min; zz = from.z + (zz - from.z) / D * min; } }
    for (let j = s * 18; j < s * 18 + 18; j++) { const q = m.pl[j]; if (q === p || q === own || q.off > 0) continue; const dx = p.x - q.x, dz = p.z - q.z, D = Math.hypot(dx, dz); if (D < 7 && D > .01) { x += dx / D * (7 - D) * .8; zz += dz / D * (7 - D) * .8; } }
    [x, zz] = m.within(x, zz, 1.2); const far = Math.hypot(x - p.x, zz - p.z); if (far > 12) speed = Math.max(speed, Math.min(m.top(p) * .86, 3 + (far - 8) * .07)); p.look = Math.atan2(bz - p.z, bx - p.x); go(p, x, zz, speed * (.9 + .1 * sk.speed), 1);
  }
}

function carrier(m: AflMatch, p: Pl, dt: number) {
  const s = p.side, dir = m.dir[s], sk = m.skill[s]; if (m.phase !== 'play') { p.mx = p.mz = 0; return; } const d = m.gd(s, p.x, p.z), press_ = m.pressure(p), top = m.top(p); p.look = null;
  if (m.busy(p)) { steer(m, p, top * .8); return; } steer(m, p, top); p.think = Math.min(p.think, sk.think * 1.3) - dt; if (p.think > 0) return; p.think = sk.think * (.7 + .6 * m.r.next()) * (press_ > .6 ? .7 : 1);
  const H = m.held?.c === p.id ? m.held : null; if (H) { // wrapped up: a handball if the arms are free, or the boot
    if (H.pin) return; let q: Pl | null = null, v = .3; for (let i = s * 18; i < s * 18 + 18; i++) { const o = m.pl[i]; if (o === p || o.off > 0 || o.act === ACT.fall) continue; const D = m.dist(p, o); if (D < 2.5 || D > 12) continue; const c = lane(m, p, o, false) + Math.min(3, roomOf(m, o)) * .06; if (c > v) { v = c; q = o; } }
    if (d < 32 && chance(m, p, p.x, p.z, 1) > .35) m.shootLow(p, 0); else if (q) m.handpass(p, q); else if (m.r.chance(.6)) m.kickpass(p, null, p.x + dir * 24, p.z + Math.sign(p.z || 1) * 9); return; }
  const got = (m.tick - m.gotAt) / 60, { late, lead, chase: hurry } = endgame(m, s), c = d < m.range(p) * .97 ? chance(m, p, p.x, p.z, press_) : 0, ang = Math.abs(Math.atan2(p.z, m.pitch.hl - p.x * dir)), facing = Math.cos(angDiff(Math.atan2(-p.z, m.pitch.hl * dir - p.x), p.face));
  const pass = bestPass(m, p, p.x, p.z, press_, false), room = m.clear(p), shot = c * (facing > -.2 ? 1 : .6) + (d < 20 ? .05 : 0) + hurry * (lead >= -1 ? .25 : .05);
  if (c > 0 && got > .25 && shot > bold(m, s, sk.err) * Math.max(.56 - press_ * .1 - Math.min(.1, got * .02), pass.v * .96) && !(room > 7 && d > 18 && ang < .9 && got < 3)) { if (press_ > .55 || facing < .3 || ang > 1) m.shootLow(p, 0); else m.shoot(p); return; }
  const here = spotWorth(m, s, p.x, p.z) + (room > 6 ? .05 : room > 3.5 ? .01 : -.05), gain = pass.v - here + (press_ > .5 ? .05 : 0) + clamp((got - 1.8) * .1, 0, .5) + late * .01 + (p.hops ? .25 : 0) * (room > 8.5 ? .5 : 1); // a second bounce is for a man with nobody near him
  if (pass.q && got > (press_ > .6 ? .68 /* a man with somebody on him takes a moment to find a team mate */ : room > 6 ? 1.7 : 1) && gain > (m.call?.p === pass.q.id ? -.5 : .03 - m.keen(pass.q.id) * .8)) { m.fed[pass.q.id]++; if (pass.kick) m.kickpass(p, pass.q); else m.handpass(p, pass.q); return; }
  if (press_ > .75 && got > .4) m.kickpass(p, null, p.x + dir * m.range(p) * .8, p.z + Math.sign(p.z || 1) * m.r.range(6, 26)); // nobody free: long down the line
}
/** Runs into whatever grass there is, on the way to goal. */
function steer(m: AflMatch, p: Pl, top: number) {
  if (m.tick % 6 !== p.id % 6 && (p.mx || p.mz) && p.spd > 0) return; const dir = m.dir[p.side], d = m.gd(p.side, p.x, p.z), base = Math.atan2(-p.z * (d < 55 ? 1 : .3), m.pitch.hl * dir - p.x), cur = Math.atan2(p.mz, p.mx); let bs = -9, bh = base, bc = 9;
  for (let k = -5; k <= 5; k++) { const h = base + k * .42, c = Math.cos(h), z = Math.sin(h), clear = m.clearAlong(p, h), edge = m.outside(p.x + c * 8, p.z + z * 8, -2) ? 1.5 : 0, sc = Math.cos(k * .42) * .75 + Math.min(clear, 8) * .13 - edge - (p.mx || p.mz ? Math.abs(angDiff(h, cur)) * .1 : 0); if (sc > bs) { bs = sc; bh = h; bc = clear; } }
  p.mx = Math.cos(bh); p.mz = Math.sin(bh); p.spd = top * (bc < 2.4 ? .7 : bc > 7 && m.pressure(p) < .1 ? .6 : .95) * (d < 9 ? .55 : 1);
}

function defend(m: AflMatch, s: Side, dt: number) {
  const dir = m.dir[s], o = (1 - s) as Side, own = m.owner >= 0 && m.pl[m.owner].side === o ? m.pl[m.owner] : null, S = m.set, bx = S ? S.x : own ? own.x : m.ball.x, bz = S ? S.z : own ? own.z : m.ball.z, gx = -m.pitch.hl * dir, sk = m.skill[s], hunt = planOf(m, s).defence;
  let first: Pl | null = null, second: Pl | null = null; if (own && m.phase === 'play') { let a = 1e9, b = 1e9; for (let i = s * 18; i < s * 18 + 18; i++) { const p = m.pl[i]; if (p.off > 0 || p.act === ACT.fall) continue; const D = m.dist(p, own) + (m.gd(o, p.x, p.z) < m.gd(o, own.x, own.z) ? 0 : 2.5) - (p.tx === own.id ? 1.2 : 0); if (D < a) { second = first; b = a; first = p; a = D; } else if (D < b) { second = p; b = D; } } }
  // as in the county games, a person who runs a long way with it is met by the best placed man between him and the goal, who leaves somebody free
  const danger = own ? m.gd(o, own.x, own.z) : 999, longRun = own && m.phase === 'play' && m.isHuman(own.id) && !m.isHuman(s * 18 + 1) && !m.drill && danger < 85 ? (m.tick - m.gotAt) / 60 - STEPS_OUT[m.o.level][0] : -1; let meets: Pl | null = null; if (longRun > 0) { const ax = own!.x + own!.vx * .9, az = own!.z + own!.vz * .9; let b = Math.min(STEPS_OUT[m.o.level][1], 6 + longRun * 9); for (let i = s * 18; i < s * 18 + 18; i++) { const p = m.pl[i]; if (p === first || p.off > 0 || p.stun > 0 || p.act === ACT.fall || m.gd(o, p.x, p.z) > danger - 1) continue; const D = Math.hypot(p.x - ax, p.z - az) - (p.tx === own!.id ? 2 : 0); if (D < b) { b = D; meets = p; } } if (meets) second = meets; }
  const lag = Math.min(1, dt / (.3 + sk.react * .7)), stand = S && S.type !== 'kickout' ? onMark(m, S) : null;
  for (let i = s * 18; i < s * 18 + 18; i++) {
    const p = m.pl[i]; if (p.off > 0) continue; const top = m.top(p); p.run = null; if (p === stand) { go(p, S!.x + Math.cos(m.setHeading(S!)) * .4, S!.z + Math.sin(m.setHeading(S!)) * .4, top * .7, .2); p.look = Math.atan2(m.pl[S!.taker].z - p.z, m.pl[S!.taker].x - p.x); continue; }
    if (own && (p === first || p === meets || p === second && (m.dist(p, own) < 5 + hunt * 5 + clamp(sk.tackle - 1.02, 0, 1) * 14 || own.idle > 1.2 && m.dist(p, own) < 22))) { p.tx = own.id; press(m, p, own, p === second, dt); continue; } p.tx = -1;
    const man = m.pl[o * 18 + AGAINST[p.slot]]; p.lagX += (man.x - p.lagX) * lag; p.lagZ += (man.z - p.lagZ) * lag; if (man === own || man.off > 0) { p.lagX = lerp(p.lagX, (bx + gx) / 2, .05); p.lagZ = lerp(p.lagZ, bz * .5, .05); }
    const Dg = Math.hypot(gx - p.lagX, p.lagZ) || 1, Db = Math.hypot(bx - p.lagX, bz - p.lagZ), side_ = clamp(.5 + Db * .1, .8, 7) * clamp(Math.abs(gx - p.lagX) / 60, .35, 1); let x = p.lagX + (gx - p.lagX) / Dg * side_, z = p.lagZ - p.lagZ / Dg * side_;
    // far from the ball a defender leaves his man and stands where the long kick will come down
    if (Db > 58) { const [u, w] = aflShape(m, AGAINST[p.slot], -bx * dir, -bz * dir), k = clamp((Db - 58) / 40, 0, hunt > 0 ? .25 : .5); x = lerp(x, -u * dir, k); z = lerp(z, -w * dir, k); }
    // with the ball coming in, the midfielders run back and fill the space in front of the goal
    const near = Math.abs(gx - bx); if (near < 115 && (p.slot > 5 && p.slot < 9 || p.slot > 14) && p !== first) { const k = clamp((115 - near) / 40, 0, 1) * (hunt < 0 ? .95 : .85); x = lerp(x, gx + dir * (18 + (p.slot % 3) * 9), k); z = lerp(z, bz * .45 + (p.slot % 4 - 1.5) * 8, k); }
    if (S) { const D = Math.hypot(x - S.x, z - S.z) || 1; if (D < 9) { x = S.x + (x - S.x) / D * 9; z = S.z + (z - S.z) / D * 9; } } [x, z] = m.within(x, z, 1.5);
    const far = Math.hypot(x - p.x, z - p.z); p.look = Math.atan2(bz - p.z, bx - p.x); const hot = Math.hypot(man.vx, man.vz) > 5 || Db < 14; go(p, x, z, hot ? top * (far > 5 ? 1 : far > 2 ? .9 : .6) : Math.min(top * .95, 1.6 + far * (Db < 50 ? .55 : .22)), .5);
  }
}
/** The man standing the mark. */
export function onMark(m: AflMatch, S: SetPiece): Pl | null { let b: Pl | null = null, v = 1e9; for (const p of m.pl) if (p.side !== S.side && p.off <= 0) { const D = Math.hypot(p.x - S.x, p.z - S.z); if (D < v) { v = D; b = p; } } return v < 26 ? b : null; }
/** Kick-ins: a few short men spread wide, and a pack on the wing for the long one. */
const KICKIN: XZ[] = [[-.72, .3], [-.8, -.12], [-.72, -.34], [-.5, .62], [-.44, 0], [-.5, -.62], [-.12, .72], [-.24, .1], [-.12, -.72], [.2, .5], [.16, 0], [.2, -.5], [.5, .22], [.6, 0], [.5, -.22], [-.2, .5], [-.3, .3], [-.3, -.3]];
function places(m: AflMatch, S: SetPiece, speed: number) {
  for (const p of m.pl) { if (p.off > 0 || p.id === S.taker) continue; const d = m.dir[p.side]; let u: number, z: number; if (S.type === 'kickout') { const K = KICKIN[p.side === S.side ? p.slot : AGAINST[p.slot]], w = m.tick / 60 + p.id; u = K[0] * m.pitch.hl; z = K[1] * m.pitch.hw; if (p.side !== S.side) { u = -u - 2; z = -z; } else if (S.t > .6) { u += Math.cos(w) * 4; z += Math.sin(w * 1.3) * 8; } } else [u, z] = aflShape(m, p.slot, S.x * d, S.z * d); const [x, zz] = m.within(u * d, z * d, 3), D = Math.hypot(x - p.x, zz - p.z); go(p, x, zz, Math.max(speed * .7, Math.min(m.top(p) * .92, D * .5)), .8); p.look = Math.atan2(S.z - p.z, S.x - p.x); }
}
function setMoves(m: AflMatch, dt: number) {
  const S = m.set!, t = m.pl[S.taker]; if (S.type === 'kickout' && !m.drill) places(m, S, 6); if (m.runUp) { const h = m.setHeading(S); t.mx = Math.cos(h); t.mz = Math.sin(h); t.spd = 4.6; t.look = null; if (Math.hypot(t.x - S.x, t.z - S.z) < 3.4 || m.runUp.t > 3) m.strike(); else m.runUp.t += dt; return; }
  if (t.act === ACT.hand) { t.mx = t.mz = t.spd = 0; return; } takerMoves(m, S, t, dt);
  if (S.to !== undefined || t.act || m.mine(t.id) || !S.ready || S.t < S.think) return; if (S.shot) return takeSet(m, S, t);
  if (S.type === 'kickout' && !m.drill && S.t < S.think + 2 && m.r.chance(.004)) return m.playOn(t);
  const b = bestPass(m, t, S.x, S.z, 0, true); if (b.q && (b.v > .12 || S.t > S.think + 1.6)) { m.fed[b.q.id]++; S.to = b.q.id; S.since = 0; } else if (S.t > S.think + 3) takeSet(m, S, t);
}
/** How good a set shot has to be before he takes it on. A side that kicks less truly knows it, and settles for less. */
const fair = (m: AflMatch, s: Side) => m.hooter ? 0 : lerp(.64, .3, clamp((m.skill[s].err - .8) / .7, 0, 1));
/** A man who has just marked it: stop, or keep running? */
export function stops(m: AflMatch, p: Pl) { const d = m.gd(p.side, p.x, p.z); if (d < m.range(p) * .98 && chance(m, p, p.x, p.z, 0, true) > fair(m, p.side) * bold(m, p.side, m.skill[p.side].err)) return d > 10 || Math.abs(p.z) > 6; return !m.r.chance(roomOf(m, p) > 7 ? .3 : .05); }
export const wantShot = (m: AflMatch, S: SetPiece, t: Pl) => { const d = m.gd(S.side, S.x, S.z) + 2; return d < m.range(t) * .99 && chance(m, t, S.x, S.z, 0, true) > fair(m, S.side) * bold(m, S.side, m.skill[S.side].err); };
export const ARC = AFL.arc;
