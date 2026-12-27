// What a player does with himself between touches: waiting on his toes, taking the weight off, leaning into the man beside him.
import { ACT } from '../sim/types';

/** What is going on round a player, worked out from the frame. Only the picture uses it. */
export interface Around {
  /** 0 the play is far off or stopped, 1 it is on top of him. */ alert: number;
  /** The nearest opponent, when he is close enough to touch and the ball is near. */ foe: { x: number; z: number; d: number; /** Where his joints are, and the ball if he is holding it. */ p: ArrayLike<number>; ball: number[] | null } | null;
  /** The ball is dead, so he can stand easy. */ easy: boolean;
  /** A teammate has the ball within range of a pass. */ call: boolean;
}
export const ALONE: Around = { alert: 0, foe: null, easy: false, call: false };

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Actions that already shape the whole body by themselves. */
const WHOLE = new Set<number>([ACT.kick, ACT.shoot, ACT.low, ACT.punt, ACT.place, ACT.lift, ACT.strike, ACT.jump, ACT.dive, ACT.save, ACT.fall, ACT.pickup, ACT.joy, ACT.woe]);
interface Foot { on: boolean; x: number; z: number; yaw: number; fx: number; fz: number; fy: number; t: number; dx: number; dz: number }

export class Stance {
  alert = 0; free = 1; near = 0; hips = 0; call = 0; /** Towards the man beside him, in metres. */ push = [0, 0]; /** Which side he is on: 1 left, -1 right. */ side = 0; guard = 0; arms = 1; t = Math.random() * 40; seed = Math.random();
  /** How far the hips come down, in metres; how far the back tips forward; how far the hips sway to the left. */
  drop = 0; tip = 0; sway = 0;
  /** Left and right. */ feet: [Foot, Foot] = [0, 1].map(() => ({ on: false, x: 0, z: 0, yaw: 0, fx: 0, fz: 0, fy: 0, t: 1, dx: 0, dz: 0 })) as [Foot, Foot];
  private wait = 1 + Math.random() * 3; private next = 0;

  update(a: Around, i: { x: number; z: number; face: number; act: number; own: boolean; hurl: boolean; stam: number; guard: boolean }, sp: number, dt: number) {
    const { act, own, hurl, stam } = i;
    this.t += dt; const e = (r: number) => 1 - Math.exp(-dt * r), still = 1 - ss(.3, 1.4, sp);
    this.free += ((WHOLE.has(act) ? 0 : 1) - this.free) * e(14); this.alert += (a.alert - this.alert) * e(3);
    const f = a.foe, n = f && act !== ACT.hand && act !== ACT.fist ? ss(1.7, .75, f.d) : 0; this.near += (n - this.near) * e(6); if (f) { const x = f.x - i.x, z = f.z - i.z, r = this.near < .08 ? 1 : e(9), s = Math.max(-1, Math.min(1, (x * Math.sin(i.face) - z * Math.cos(i.face)) / f.d * 3)); this.push[0] += (x - this.push[0]) * r; this.push[1] += (z - this.push[1]) * r; this.side += (s - this.side) * r; }
    this.arms += ((act || own ? 0 : 1) - this.arms) * e(12); this.guard += ((i.guard && sp < 4 ? 1 : 0) - this.guard) * e(7);
    // slow, uneven time slots, different for every man, decide who stands with his hands on his hips and who puts a hand up
    const slot = Math.sin(this.t * .31 + this.seed * 50) + Math.sin(this.t * .173 + this.seed * 90) * .7, idle = still * this.free * (own ? 0 : 1);
    this.hips += ((!hurl && a.easy && !act && slot > .35 - (1 - stam) * .8 ? idle : 0) - this.hips) * e(4);
    this.call += ((!act && a.call && slot > .95 && sp < 6 ? this.free : 0) - this.call) * e(7);
    const A = this.alert, run = ss(1.5, 5, sp);
    this.drop = this.free * (.012 + A * (.075 - .045 * run) + this.near * (.07 - .02 * run) + (own ? .025 : 0));
    this.tip = this.free * (A * (.15 - .08 * run) + this.near * (.12 + .03 * run) + (own ? .05 : 0));
    this.sway = this.free * still * (Math.sin(this.t * (1.05 + A * 1.5) + this.seed * 6) * (.018 + .022 * A) + Math.sin(this.t * .47 + this.seed * 20) * .02);
  }
  /** Feet stay where they are put down. A foot is lifted and set again when the body has turned or moved away from it, or when a man on his toes shuffles.
   *  `want` is where the clip has the foot; the answer is where it goes, how high, and how far it is turned from the body. */
  place(k: 0 | 1, wx: number, wz: number, yaw: number, still: number, dt: number, out: number[]) {
    const F = this.feet[k], O = this.feet[1 - k]; if (still < .02) { F.on = false; F.t = 1; out[0] = wx; out[1] = 0; out[2] = wz; out[3] = 0; return; }
    wx += F.dx; wz += F.dz; if (!F.on) { F.on = true; F.x = wx; F.z = wz; F.yaw = yaw; F.t = 1; }
    const gap = Math.hypot(wx - F.x, wz - F.z), turn = Math.atan2(Math.sin(yaw - F.yaw), Math.cos(yaw - F.yaw));
    if (k === 0 && this.alert > .3 && (this.wait -= dt) < 0) { this.wait = .5 + Math.random() * (3 - 2 * this.alert); this.next = this.next ? 0 : 1; const G = this.feet[this.next], r = Math.random() * 6.283; G.dx = Math.cos(r) * .06; G.dz = Math.sin(r) * .06; if (G.on && G.t >= 1 && this.feet[1 - this.next].t >= 1) this.lift(G); }
    if (F.t >= 1 && O.t >= 1 && (gap > .15 || Math.abs(turn) > .42)) this.lift(F);
    if (gap > .6) { F.x = wx; F.z = wz; F.yaw = yaw; F.t = 1; }
    let y = 0; if (F.t < 1) { F.t = Math.min(1, F.t + dt / .24); const s = ss(0, 1, F.t); F.x = F.fx + (wx - F.fx) * s; F.z = F.fz + (wz - F.fz) * s; F.yaw = F.fy + Math.atan2(Math.sin(yaw - F.fy), Math.cos(yaw - F.fy)) * s; y = Math.sin(F.t * Math.PI) * (.035 + Math.min(.05, gap * .15)); }
    out[0] = wx + (F.x - wx) * still - F.dx * (1 - still); out[1] = y * still; out[2] = wz + (F.z - wz) * still - F.dz * (1 - still); out[3] = Math.atan2(Math.sin(F.yaw - yaw), Math.cos(F.yaw - yaw)) * still;
  }
  private lift(F: Foot) { F.t = 0; F.fx = F.x; F.fz = F.z; F.fy = F.yaw; }
}
