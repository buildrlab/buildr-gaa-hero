// Flight of a size 5 football (490 g) or a sliotar (113 g): gravity, air drag, wind, curl, bounce, posts and net.
import { AFL, BEHIND, GOAL, type Pitch } from './pitch';

export interface BallKind { r: number; k: number; bounce: number; roll: number }
export const FOOTBALL: BallKind = { r: .11, k: .0105, bounce: .62, roll: 1.9 };
export const SLIOTAR: BallKind = { r: .035, k: .0072, bounce: .52, roll: 2.6 };
/** An Aussie rules ball: 720 by 545 mm round, between 450 and 500 grams, and it never bounces twice the same way. */
export const SHERRIN: BallKind = { r: .1, k: .0098, bounce: .5, roll: 2.3 };
export const G = 9.81;

export interface Ball { x: number; y: number; z: number; vx: number; vy: number; vz: number; curl: number; spin: number; rest: boolean }
export const newBall = (): Ball => ({ x: 0, y: .11, z: 0, vx: 0, vy: 0, vz: 0, curl: 0, spin: 0, rest: true });
export interface Wind { x: number; z: number }

/** Wind is weaker near the grass. */
const gust = (y: number) => Math.min(1, .35 + y * .08);

export function accelerate(b: Ball, w: Wind, k: number, dt: number) {
  const g = gust(b.y), rx = b.vx - w.x * g, ry = b.vy, rz = b.vz - w.z * g, s = Math.sqrt(rx * rx + ry * ry + rz * rz);
  const d = k * s; b.vx -= d * rx * dt; b.vy -= (d * ry + G) * dt; b.vz -= d * rz * dt;
  if (b.curl) { const h = Math.hypot(b.vx, b.vz) || 1; b.vx += (-b.vz / h) * b.curl * s * dt; b.vz += (b.vx / h) * b.curl * s * dt; }
}

export type Contact = 'bounce' | 'post' | 'bar' | 'net' | null;

/** One step of free flight. Returns what the ball hit, if anything. */
export function stepBall(b: Ball, kind: BallKind, w: Wind, p: Pitch, dt: number, wet = 0): Contact {
  let hit: Contact = null; const ox = b.x;
  if (b.y > kind.r + .002 || Math.abs(b.vy) > .25) accelerate(b, w, kind.k, dt); else {
    const s = Math.hypot(b.vx, b.vz), f = Math.max(0, s - (kind.roll * (1 - wet * .3) + s * .22) * dt); if (s > 0) { b.vx *= f / s; b.vz *= f / s; } b.vy = 0; b.curl = 0;
  }
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (b.y < kind.r) {
    b.y = kind.r;
    if (b.vy < -.5) { const v = -b.vy; b.vy = v * kind.bounce * (1 - wet * .22) * (v > 12 ? .9 : 1); const f = .78 + wet * .1; b.vx *= f; b.vz *= f; b.curl *= .3; if (v > 1.2) hit = 'bounce'; if (b.vy < .55) b.vy = 0; } else b.vy = 0;
  }
  if (p.oval) return tallPosts(b, kind, p) ? 'post' : hit;
  // goalposts, crossbar and net at both ends
  for (const s of [-1, 1]) {
    const gx = p.hl * s; if (Math.abs(b.x - gx) > 3) continue;
    for (const side of [-1, 1]) {
      const pz = side * (GOAL.half + GOAL.postR), dx = b.x - gx, dz = b.z - pz, d = Math.hypot(dx, dz), R = kind.r + GOAL.postR;
      if (d < R && b.y < GOAL.post) { const nx = dx / (d || 1), nz = dz / (d || 1), vn = b.vx * nx + b.vz * nz; if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vz -= 1.6 * vn * nz; hit = 'post'; } b.x = gx + nx * R; b.z = pz + nz * R; }
    }
    if (p.behind) for (const side of [-1, 1]) { const dx = b.x - gx, dz = b.z - side * p.behind, d = Math.hypot(dx, dz), R = kind.r + BEHIND.r; if (d < R && b.y < BEHIND.post) { const nx = dx / (d || 1), nz = dz / (d || 1), vn = b.vx * nx + b.vz * nz; if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vz -= 1.6 * vn * nz; hit = 'post'; } b.x = gx + nx * R; b.z = side * p.behind + nz * R; } }
    if (Math.abs(b.z) < GOAL.half) {
      const dx = b.x - gx, dy = b.y - (GOAL.bar + GOAL.postR), d = Math.hypot(dx, dy), R = kind.r + GOAL.postR;
      if (d < R) { const nx = dx / (d || 1), ny = dy / (d || 1), vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.55 * vn * nx; b.vy -= 1.55 * vn * ny; hit = 'bar'; } b.x = gx + nx * R; b.y = GOAL.bar + GOAL.postR + ny * R; }
      const beyond = (b.x - gx) * s, was = (ox - gx) * s;
      if (beyond > 0 && b.y < GOAL.bar) {
        const depth = GOAL.depth - Math.max(0, b.y - 1) * .5;
        if (beyond > depth - kind.r) { b.x = gx + s * (depth - kind.r); b.vx *= -.08; b.vz *= .25; b.vy *= .5; if (was <= depth) hit = 'net'; }
        if (Math.abs(b.z) > GOAL.half - kind.r && beyond > .1) { b.z = Math.sign(b.z) * (GOAL.half - kind.r); b.vz *= -.1; b.vx *= .4; hit = 'net'; }
      }
    }
  }
  return hit;
}

/** Aussie rules: two tall posts and two shorter ones at each end, and nothing between them. */
function tallPosts(b: Ball, kind: BallKind, p: Pitch): boolean {
  const s = Math.sign(b.x), gx = p.hl * s; if (Math.abs(b.x - gx) > 1.5) return false;
  for (const z of [-AFL.behind, -AFL.goal, AFL.goal, AFL.behind]) { const dx = b.x - gx, dz = b.z - z, d = Math.hypot(dx, dz), R = kind.r + AFL.r; if (d >= R || b.y > (Math.abs(z) > 5 ? AFL.short : AFL.tall)) continue; const nx = dx / (d || 1), nz = dz / (d || 1), v = b.vx * nx + b.vz * nz; b.x = gx + nx * R; b.z = z + nz * R; if (v < 0) { b.vx -= 1.5 * v * nx; b.vz -= 1.5 * v * nz; return true; } }
  return false;
}

const tmp = newBall();
/** Launch velocity that passes through a point, allowing for drag, wind and curl. */
export function solveKick(fx: number, fy: number, fz: number, tx: number, ty: number, tz: number, loft: number, kind: BallKind, w: Wind, curl = 0): { vx: number; vy: number; vz: number; t: number; speed: number } {
  const D = Math.max(.5, Math.hypot(tx - fx, tz - fz)); let head = Math.atan2(tz - fz, tx - fx), T = 1;
  const ux = (tx - fx) / D, uz = (tz - fz) / D, sl = Math.sin(loft), cl = Math.cos(loft), dt = D > 25 ? 1 / 30 : 1 / 60;
  const drop = Math.max(.05, D * Math.tan(loft) - (ty - fy)); let v = Math.min(60, Math.sqrt((G * D * D) / (2 * cl * cl * drop)) * (1 + kind.k * D * .5));
  let lo = 2, hi = 70;
  for (let i = 0; i < 14; i++) {
    Object.assign(tmp, { x: fx, y: fy, z: fz, vx: Math.cos(head) * cl * v, vy: sl * v, vz: Math.sin(head) * cl * v, curl });
    let prog = 0, t = 0, py = fy, pp = 0, lat = 0;
    while (prog < D && t < 7) { pp = prog; py = tmp.y; accelerate(tmp, w, kind.k, dt); tmp.x += tmp.vx * dt; tmp.y += tmp.vy * dt; tmp.z += tmp.vz * dt; t += dt; prog = (tmp.x - fx) * ux + (tmp.z - fz) * uz; if (tmp.y < -40 || prog < pp) break; }
    const f = prog > pp ? (D - pp) / (prog - pp) : 1, yAt = py + (tmp.y - py) * f; lat = -(tmp.x - fx) * uz + (tmp.z - fz) * ux; T = t;
    if (yAt < ty || prog < D) lo = v; else hi = v;
    if (Math.abs(yAt - ty) < .05 && Math.abs(lat) < .05) break;
    head -= Math.atan2(lat, D); v = i < 2 ? clampV(v + (ty - yAt) * v / (2 * D * Math.tan(loft) + 1), lo, hi) : (lo + hi) / 2;
  }
  return { vx: Math.cos(head) * cl * v, vy: sl * v, vz: Math.sin(head) * cl * v, t: T, speed: v };
}
const clampV = (v: number, a: number, b: number) => (v <= a || v >= b || !isFinite(v) ? (a + b) / 2 : v);

/** Where and when a loose ball can next be met at a given height or lower. */
export function predict(b: Ball, kind: BallKind, w: Wind, wet: number, out: { x: number; z: number; t: number; y: number }[], n = 40, dt = 1 / 15) {
  Object.assign(tmp, b); out.length = 0;
  for (let i = 0; i < n; i++) {
    if (tmp.y > kind.r + .01 || tmp.vy > .3) accelerate(tmp, w, kind.k, dt); else { const s = Math.hypot(tmp.vx, tmp.vz), f = Math.max(0, s - (kind.roll * (1 - wet * .3) + s * .22) * dt) / (s || 1); tmp.vx *= f; tmp.vz *= f; tmp.vy = 0; }
    tmp.x += tmp.vx * dt; tmp.y += tmp.vy * dt; tmp.z += tmp.vz * dt; if (tmp.y < kind.r) { tmp.y = kind.r; tmp.vy = tmp.vy < -1 ? -tmp.vy * kind.bounce * (1 - wet * .22) : 0; tmp.vx *= .8 + wet * .1; tmp.vz *= .8 + wet * .1; }
    out.push({ x: tmp.x, z: tmp.z, t: (i + 1) * dt, y: tmp.y });
  }
}
