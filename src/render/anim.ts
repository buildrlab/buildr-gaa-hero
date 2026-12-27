// Motion: captured clips blended by speed and direction, then arms, ball handling and tackles added on top with inverse kinematics.
import { BONE as B, NB, type DirectSkeleton } from './body';
import { ACT, TIMING } from '../sim/types';
import { ALONE, Stance, type Around } from './stance';

/** A man's outside, near enough for a hand to rest on: trunk and upper arms as rounded rods. Gives the nearest point of it to x, y, z, the way out, and how far off it is (less than 0 inside). */
const RODS: [number, number, number][] = [[B.pelvis, B.spine3, .15], [B.uarmL, B.larmL, .055], [B.uarmR, B.larmR, .055]];
function skin(p: ArrayLike<number>, x: number, y: number, z: number, out: number[]) {
  let best = 9; for (const [a, b, r] of RODS) {
    const A = a * 3, C = b * 3, ux = p[C] - p[A], uy = p[C + 1] - p[A + 1], uz = p[C + 2] - p[A + 2], t = clamp(((x - p[A]) * ux + (y - p[A + 1]) * uy + (z - p[A + 2]) * uz) / (ux * ux + uy * uy + uz * uz || 1), 0, 1), cx = p[A] + ux * t, cy = p[A + 1] + uy * t, cz = p[A + 2] + uz * t, dx = x - cx, dy = y - cy, dz = z - cz, l = Math.hypot(dx, dy, dz) || 1, d = l - r;
    if (d < best) { best = d; out[0] = cx + dx / l * r; out[1] = cy + dy / l * r; out[2] = cz + dz / l * r; out[3] = dx / l; out[4] = dy / l; out[5] = dz / l; } }
  return out[6] = best;
}

interface Clip { off: number; n: number; dur: number; loop: number; speed: number; mark: number | null }
const ST = NB * 4 + 3;
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x), mix = (a: number, b: number, t: number) => a + (b - a) * t, ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export class Motion {
  clips: Record<string, Clip>; data: Float32Array; /** How far the ground goes by under a planted foot in one full cycle of a loop, in metres. Measured once by the first player. */ stride: Record<string, number> = {};
  constructor(head: Record<string, Clip>, buf: ArrayBuffer) {
    this.clips = head; const total = Object.values(head).reduce((a, c) => a + c.n, 0); this.data = new Float32Array(total * ST); let o = 0;
    for (const c of Object.values(head)) { const q = new Int16Array(buf, c.off, c.n * ST); void q; const base = o; for (let f = 0; f < c.n; f++) { for (let i = 0; i < NB * 4; i++) this.data[o + i] = q[f * NB * 4 + i] / 32767; for (let i = 0; i < 3; i++) this.data[o + NB * 4 + i] = q[c.n * NB * 4 + f * 3 + i] / 4000; o += ST; } c.off = base; }
    if (head.getup) this.swing(head.getup, 183 / 57.2958); // the man recorded getting up had his back to the way the game takes him to face
    if (head.swing) this.swing(head.swing, -45 / 57.2958); // side on as he draws back, and facing the ball again once it is gone
    for (const c of [head.leap, head.runleap]) if (c) this.straighten(c); // the men recorded jumping spun round in the air
  }
  /** Take out of a clip any turning about the upright, so that he faces the way he set off. */
  private straighten(c: Clip) { const D = this.data, to = (f: number) => { const [x, y, z, w] = D.subarray(c.off + f * ST, c.off + f * ST + 4); return Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)); }, first = to(0); for (let f = 0; f < c.n; f++) this.swing(c, first - to(f), f, f + 1); }
  /** Turn everything in a clip, or in a few of its frames, about the upright through an angle. */
  private swing(c: Clip, a: number, from = 0, end = c.n) {
    const D = this.data, s = Math.sin(a / 2), k = Math.cos(a / 2), S = Math.sin(a), K = Math.cos(a);
    for (let f = from; f < end; f++) { const o = c.off + f * ST, [x, y, z, w] = D.subarray(o, o + 4); D[o] = k * x + s * z; D[o + 1] = k * y + s * w; D[o + 2] = k * z - s * x; D[o + 3] = k * w - s * y; const p = o + NB * 4, X = D[p], Z = D[p + 2]; D[p] = K * X + S * Z; D[p + 2] = K * Z - S * X; }
  }
  /** Sample a clip into out (local quaternions, then pelvis position). t is 0..1 through a loop, or seconds for a one-off. */
  sample(name: string, t: number, out: Float32Array, w = 1, first = true) {
    const c = this.clips[name], D = this.data; let f: number, a: number, b: number; if (c.loop === 1) { f = ((t % 1) + 1) % 1 * c.n; a = Math.floor(f) % c.n; b = (a + 1) % c.n; } else if (c.loop === 2) { const L = c.n - 1; f = (t / c.dur * L) % (2 * L); if (f > L) f = 2 * L - f; a = Math.min(L, Math.floor(f)); b = Math.min(L, a + 1); } else { f = clamp(t / c.dur, 0, 1) * (c.n - 1); a = Math.floor(f); b = Math.min(c.n - 1, a + 1); }
    const k = f - Math.floor(f), A = c.off + a * ST, C = c.off + b * ST;
    for (let i = 0; i < NB; i++) { const o = i * 4; let s = 1, d = 0; for (let j = 0; j < 4; j++) d += D[A + o + j] * D[C + o + j]; if (d < 0) s = -1; let r = w; if (!first) { let e = 0; for (let j = 0; j < 4; j++) e += out[o + j] * D[A + o + j]; if (e < 0) r = -w; } for (let j = 0; j < 4; j++) { const v = (D[A + o + j] * (1 - k) + D[C + o + j] * k * s) * r; out[o + j] = first ? v : out[o + j] + v; } }
    for (let j = 0; j < 3; j++) { const v = (D[A + NB * 4 + j] * (1 - k) + D[C + NB * 4 + j] * k) * w; out[NB * 4 + j] = first ? v : out[NB * 4 + j] + v; }
  }
}
const norm = (q: Float32Array) => { for (let i = 0; i < NB; i++) { const o = i * 4, l = 1 / (Math.hypot(q[o], q[o + 1], q[o + 2], q[o + 3]) || 1); q[o] *= l; q[o + 1] *= l; q[o + 2] *= l; q[o + 3] *= l; } };
/** How far the palm is rolled inwards from facing the ground when the arms hang out at rest. */
const ROLL = .585;
const ARMS = [B.clavL, B.uarmL, B.larmL, B.handL, B.fingL, B.clavR, B.uarmR, B.larmR, B.handR, B.fingR], UPPER = [B.spine1, B.spine2, B.spine3, B.neck, B.head, ...ARMS];
const V = { a: [0, 0, 0], b: [0, 0, 0] };

export interface PoseIn { x: number; z: number; y: number; vx: number; vz: number; face: number; act: number; t: number; carry: number; ct: number; dir: number; stam: number; own: boolean; ball: { x: number; y: number; z: number }; look: { x: number; y: number; z: number } | null; hurl: boolean; guard: boolean; excited: number; /** For a goalkeeper facing a shot: how high the ball will be when it reaches him, and how far across from him. */ ax: number; az: number; /** A goalkeeper near his own goal, with the ball in play or a kick at goal to face. */ keeper?: boolean; /** What is going on round him. */ near?: Around; /** Seconds left of a sidestep, from half a second down. */ step?: number; /** A tackle in which one man has his arms round the other. */ wrap?: Wrap; /** After the last whistle: the joints of the opponent whose hand he shakes. */ shake?: { p: ArrayLike<number>; t: number }; /** A ball in the air that will reach him: where it will be then, from where he will be, and in how many seconds. */ comes?: { x: number; y: number; z: number; t: number }; /** Going up for a mark in Aussie rules, one knee is raised: 1 the left, 2 the right. */ knee?: number }
/** `holds`: he is the one holding. `t`: seconds so far. `p`: the other man's joints. `down`: seconds since the whistle took them both to ground, or -1. */
export interface Wrap { holds: boolean; t: number; p: ArrayLike<number>; down: number }

/** Seconds after a clip's mark at which the boot, swinging through, actually meets a ball in front of the player. */
/** Where in the stride each foot, left then right, is passing under him on its way forward. */
const TAP = [.91, .41];
const STRIKE: Record<string, number> = { kick: .05, kickC: .06, kickB: .085, place: .07 };

const GAITS = ['walk', 'jog', 'run', 'sprint'];
/** Full cycles (two steps) a second at a given speed: about 115 steps a minute at a walk, 165 at a jog, 180 to 190 at a run and 250 flat out. */
const CADENCE = [[0, .55], [.6, .68], [1.4, .95], [2.5, 1.32], [3.5, 1.4], [5.5, 1.56], [7, 1.78], [9, 2.08], [11, 2.3]];
const cadence = (v: number) => { let j = 1; while (j < CADENCE.length - 1 && v > CADENCE[j][0]) j++; const [a, b] = CADENCE[j - 1], [c, d] = CADENCE[j]; return mix(b, d, clamp((v - a) / (c - a), 0, 1)); };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** One player's body in motion. */
export class Animator {
  q = new Float32Array(ST); act = new Float32Array(ST); g = new Float32Array(NB * 4); p = new Float32Array(NB * 3); phase = Math.random(); idle = Math.random() * 8; aw = 0; lastAct = 0; clip = ''; clipT = 0; lx = 0; lz = 0; pvx = 0; pvz = 0; hold = 0; headY = 0; headP = 0; root = [0, 0, 0]; yaw = 0; tilt = [0, 0]; grab = 0; reach = 0; rTgt = [0, 0, 0]; seed = Math.random(); sp = 0; hurley = new Float32Array(16); ballAt = [0, 0, 0]; loc = [0, 0];
  constructor(public M: Motion, public J: Float32Array, public par: number[], public sk: DirectSkeleton) {}

  /** The legs on the move. `still`: 1 while he stands and steps only to turn. `hip`: how far the hips are turned from the chest, towards the way he runs. `dirn`: 1 running forwards, -1 backwards. `off`: how far each foot is held from where the clip has it, so that it stays where it landed. */
  private gait = { still: 1, hip: 0, back: false, dirn: 1, rho: 0, sag: 0, feet: [0, 1].map(() => ({ on: false, x: 0, z: 0, ox: 0, oz: 0, off: 1 })) };
  private measure() {
    const M = this.M, N = 48, keep = this.q.slice(); for (const n of GAITS) { const c = M.clips[n], at: number[][] = []; for (let j = 0; j < N; j++) { M.sample(n, j / N, this.q); norm(this.q); this.root[0] = this.root[1] = this.root[2] = 0; this.setPelvis(this.q, 0, 0, 0, 0); this.fk(0); at.push([0, 1].flatMap(k => { const T = (k ? B.toeR : B.toeL) * 3; return [this.p[T + 2], this.low(k)]; })); }
      let go = 0, m = 0; for (let j = 0; j < N; j++) for (const k of [0, 1]) { const a = at[j], b = at[(j + 1) % N]; if (a[k * 2 + 1] < .02 && b[k * 2 + 1] < .02) { go += a[k * 2] - b[k * 2]; m++; } } M.stride[n] = m ? go / m * N : c.speed * c.dur; } this.q.set(keep);
  }
  /** Height of the lowest part of a sole: the heel or the ball of the foot. k 0 = left. */
  private low(k: number) { const f = k ? B.footR : B.footL, t = k ? B.toeR : B.toeL; rotG(this.g, f * 4, 0, -.075, -.05, V.a); return Math.min(this.p[f * 3 + 1] + V.a[1], this.p[t * 3 + 1] - .03); }

  /** How tightly each hand is closed, right then left. The fingers are one bone, so the bends beyond the knuckles are made in the shader. */ fist = [0, 0];
  private was = [0, 0];
  st = new Stance(); private foot = [0, 0, 0, 0];
  /** A sidestep: which way he goes (1 left), how he was running before it, and where the outside foot is dug in. */ private cut = { left: 0, side: 0, vx: 0, vz: 0, x: 0, z: 0 };
  /** The time step of the last picture. */ dt = 0;
  update(i: PoseIn, dt: number) {
    this.dt = dt;
    this.fist[0] = this.fist[1] = 0; if (Math.hypot(i.x - this.was[0], i.z - this.was[1]) > 3) { /* the picture has cut to somewhere else: he stands there, with nothing left over from where he was */ for (const f of this.gait.feet) { f.on = false; f.ox = f.oz = 0; } this.loc[0] = i.vx * Math.cos(i.face) + i.vz * Math.sin(i.face); this.loc[1] = i.vx * Math.sin(i.face) - i.vz * Math.cos(i.face); this.pvx = i.vx; this.pvz = i.vz; this.lx = this.lz = 0; this.cutW = 0; this.far = true; this.stoop = 0; for (const D of this.palm) D.ox = D.oy = D.oz = 0; } this.was[0] = i.x; this.was[1] = i.z;
    const M = this.M, q = this.q; const cos = Math.cos(i.face), sin = Math.sin(i.face);
    const ease = 1 - Math.exp(-dt * 12), fv = i.vx * cos + i.vz * sin, sv = i.vx * sin - i.vz * cos; // sv: to the player's left
    this.loc[0] += (fv - this.loc[0]) * ease; this.loc[1] += (sv - this.loc[1]) * ease; const f = this.loc[0], s = this.loc[1], sp = Math.hypot(f, s); this.sp = sp;
    // ----- legs: blend loops by speed and direction, all in step with each other
    this.idle += dt; const move = ss(.1, .5, sp); let long = 0, first = true; const add = (n: string, w: number, ph: number) => { if (w < .004) return; M.sample(n, ph, q, w, first); first = false; const c = M.clips[n]; if (c.loop === 1) long += w * M.stride[n]; };
    if (!M.stride.walk) this.measure(); const G = this.gait, ph = this.phase;
    // which way the legs go: hips turned towards the run, and the same stride played backwards when he is backing off
    { const to = sp > .25 ? Math.atan2(-s, f) : 0, a = Math.abs(to); if (a > 1.95) G.back = true; else if (a < 1.6) G.back = false; const line = G.back ? wrap(to + Math.PI) : to, want = clamp(line, -1.15, 1.15) * (.62 + .3 * ss(1, 4, sp)) * move, r = dt * 7.5; G.hip += clamp((want - G.hip) * (1 - Math.exp(-dt * 11)), -r, r); G.rho += clamp(wrap(line - G.hip - G.rho), -dt * 8, dt * 8); { const on = G.still > .5 ? sp < .4 : sp < .22; G.still = clamp(G.still + (on ? dt : -dt) * 9, 0, 1); } G.dirn += clamp((G.back ? -1 : 1) - G.dirn, -dt * 6, dt * 6); }
    if (move < 1) { const g = Math.max(i.guard ? .8 : 0, this.st.alert * .9), tired = i.stam < .35 && sp < 1 ? 1 - i.stam / .35 : 0, e = (1 - move); add('tired', e * tired, this.idle); add('ready', e * (1 - tired) * (.45 + g * .4), this.idle); add('idle', e * (1 - tired) * (.55 - g * .4), this.idle + 3); }
    if (move > 0) { const w1 = ss(1.6, 3.2, sp), w2 = ss(3.4, 5.6, sp), F = move; add('walk', F * (1 - w1), ph); add('jog', F * w1 * (1 - w2) * .45, ph); add('run', F * w1 * (1 - w2) * .55, ph); add('sprint', F * w2, ph); }
    norm(q); for (let j = 0; j < 3; j++) q[NB * 4 + j] = j === 1 ? q[NB * 4 + 1] : 0; let beat = cadence(sp) * (1 + .22 * Math.abs(Math.sin(G.rho)) + (G.back ? .12 : 0));
    // a solo is played with whichever foot can be coming forward as the ball drops, and his stride is hurried or held a little to meet it
    if (i.carry === 1 && !i.hurl) { const left = .31 - i.ct, off = (k: number) => { const e = TAP[k] - ph - beat * left; return e - Math.round(e); }; if (!this.solo) { this.solo = true; this.tap = Math.abs(off(0)) < Math.abs(off(1)) ? 0 : 1; } if (left > .03 && !G.back) beat *= clamp(1 + off(this.tap) / (left * beat), .5, 1.6); } else this.solo = false; this.phase = (ph + beat * G.dirn * dt + 1) % 1;
    const reach = clamp(sp / (beat * Math.max(.5, long / Math.max(move, .05))), .25, 1.75);
    if (sp > 6) { const k = (sp - 6) * .06; this.amp(B.uarmL, k); this.amp(B.uarmR, k); }
    // ----- one-off actions from the mocap library
    let clip = '', ct = 0, w = 0, upper = false, up = 0; const t = i.t, T = TIMING[i.act];
    if (i.act !== this.lastAct) { this.lastAct = i.act; this.seed = Math.random(); if (this.clipW > .08) { this.cutPose.set(this.shown); this.cutW = 1; this.cutOf = this.clipW; } } /* stopped in the middle of something: he comes out of that shape, rather than being out of it at once */
    if (T) { const fade = (a: number, b: number) => ss(0, a, t) * (1 - ss(T.d - b, T.d, t)); switch (i.act) {
      case ACT.kick: case ACT.shoot: case ACT.low: case ACT.punt: { clip = i.act === ACT.shoot ? 'kickB' : this.seed < .5 ? 'kick' : 'kickC'; const mk = M.clips[clip].mark! + STRIKE[clip]; ct = t < T.m ? mk - (T.m - t) * (i.act === ACT.punt ? 1 : 1.15) : mk + (t - T.m) * .95; w = fade(.13, .3); break; }
      case ACT.lift: clip = 'swing'; ct = .9 + (t - T.m) * 1.1; w = ss(.55, .8, t) * (1 - ss(T.d - .25, T.d, t)) * .9; break;
      case ACT.place: if (i.hurl) { clip = 'swing'; ct = .9 + (t - T.m) * 1.1; w = ss(.75, .95, t) * (1 - ss(T.d - .4, T.d, t)) * .9; break; } clip = 'place'; ct = M.clips.place.mark! + STRIKE.place + (t - T.m); w = ss(.45, .85, t) * (1 - ss(T.d - .4, T.d, t)); break;
      case ACT.jump: clip = sp > 2.5 ? 'runleap' : 'leap'; ct = M.clips[clip].mark! + (t - T.m) * .95; w = fade(.1, .2); break;
      case ACT.fall: if (t < .05 || t < this.wasT) { const x = i.ax * Math.cos(i.face) + i.az * Math.sin(i.face); this.prone = x > -.25 * Math.hypot(i.ax, i.az) && Math.hypot(i.ax, i.az) > .1 && this.wrapW < .05; } this.wasT = t; if (this.prone) { /* pushed from behind he goes down on his hands, and gets his feet under him again */ clip = 'jump'; ct = .6; up = ss(1, 1.5, t); w = ss(.06, .46, t) * (1 - ss(T.d - .3, T.d, t)); break; } clip = 'getup'; ct = Math.max(0, (t - .55) * 2.25); w = ss(.02, .5, t) * (1 - ss(T.d - .3, T.d, t)); break;
      case ACT.strike: clip = 'swing'; ct = .9 + (t - T.m) * 1.1; w = fade(.12, .25) * (i.hurl ? .9 : 0); break;
      case ACT.dive: if (t <= 0) break; clip = 'jump'; ct = .6 + Math.min(t, .75) * .1; up = ss(.68, .94, t); /* off his side and onto his haunches, then up */ w = ss(0, .12, t) * (1 - ss(T.d - .22, T.d, t)); break; } }
    if (clip) { M.sample(clip, ct, this.act); norm(this.act); if (up > 0) { M.sample('getup', i.act === ACT.fall ? 2.85 + ss(1.2, T.d, t) * .7 : 1.45 + ss(.92, T.d, t), this.rise); norm(this.rise); for (let b = 0; b < NB; b++) this.slerp(this.act, this.rise, b, up); this.act[NB * 4 + 1] = mix(Math.min(this.act[NB * 4 + 1], 1), this.rise[NB * 4 + 1], up); } void UPPER; void upper; for (let b = 0; b < NB; b++) this.slerp(q, this.act, b, w); let py = this.act[NB * 4 + 1]; if (i.act === ACT.jump || i.act === ACT.dive || i.act === ACT.fall && this.prone) py = Math.min(py, 1.0); q[NB * 4 + 1] = mix(q[NB * 4 + 1], py, w); }
    if (this.cutW > 0) { const k = ss(0, 1, this.cutW); for (let b = 0; b < NB; b++) this.slerp(q, this.cutPose, b, k); q[NB * 4 + 1] = mix(q[NB * 4 + 1], this.cutPose[NB * 4 + 1], k); this.cutW = Math.max(0, this.cutW - dt / .2); } this.clipW = clip ? w : 0; this.shown.set(q);
    // ----- body lean from acceleration, and the shape of a tackle, stoop or dive
    const axw = clamp((i.vx - this.pvx) / Math.max(dt, .004), -14, 14), azw = clamp((i.vz - this.pvz) / Math.max(dt, .004), -14, 14); const cut = this.cutting(i); this.pvx = i.vx; this.pvz = i.vz; const af = axw * cos + azw * sin, as = axw * sin - azw * cos, le = 1 - Math.exp(-dt * 7); this.lx += (af * .021 - this.lx) * le; this.lz += (as * .028 - this.lz) * le;
    let pitch = clamp(this.lx, -.2, .3) + sp * .006, roll = clamp(this.lz, -.3, .3), dy = 0; const bell = T ? Math.sin(clamp(t / T.d, 0, 1) * Math.PI) : 0;
    // sidestep: he drops his hips and throws his weight the new way, with the shoulders held back over the foot he pushes from
    if (cut > 0) { roll = clamp(roll + .22 * cut * this.cut.side, -.36, .36); dy -= .06 * cut; this.bend(B.spine1, .05 * cut); pitch = Math.min(pitch, .12 + .18 * (1 - cut)); /* his head stays up to see the man he is beating */ }
    { const want = i.act === ACT.pickup ? Math.sin(clamp(t / T.d, 0, 1) * Math.PI) : 0; this.stoop = want > this.stoop ? Math.min(want, this.stoop + dt * 9) : Math.max(want, this.stoop - dt * 4.5); } // with the ball won early he straightens up from there: he is not upright at once
    if (this.stoop > .001 && i.act !== ACT.fall && i.act !== ACT.dive) { const k = this.stoop * this.stoop * (3 - 2 * this.stoop); dy = -.33 * k; this.bend(B.spine1, .5 * k); this.bend(B.spine2, .42 * k); this.bend(B.spine3, .3 * k); this.bend(B.thighL, -.75 * k); this.bend(B.thighR, -.35 * k); this.bend(B.calfL, 1.0 * k); this.bend(B.calfR, .75 * k); }
    // over a dead ball in hurling: down to lift it, or down through the whole stroke for a sideline cut
    if (i.hurl && (i.act === ACT.lift || i.act === ACT.place)) { const cut = i.act === ACT.place, k = cut ? ss(.3, .7, t) * (1 - ss(1.3, 1.7, t)) * .62 : ss(0, .28, t) * (1 - ss(.45, .78, t)) * .9; dy = -.27 * k; this.bend(B.spine1, .42 * k); this.bend(B.spine2, .34 * k); this.bend(B.spine3, .2 * k); this.bend(B.thighL, -.7 * k); this.bend(B.thighR, -.4 * k); this.bend(B.calfL, .95 * k); this.bend(B.calfR, .7 * k); }
    if (i.act === ACT.tackle) { dy = -.1 * bell; this.bend(B.spine2, .12 * bell); this.bend(B.thighR, -.35 * bell); this.bend(B.calfR, .4 * bell); }
    // blocking a kick he gets down low over the boot
    if (i.act === ACT.block && !i.hurl) { dy = -.17 * bell; this.bend(B.spine1, .2 * bell); this.bend(B.spine2, .2 * bell); this.bend(B.spine3, .1 * bell); this.bend(B.thighL, -.5 * bell); this.bend(B.thighR, -.25 * bell); this.bend(B.calfL, .55 * bell); this.bend(B.calfR, .5 * bell); }
    if (i.act === ACT.shoulder) dy = -.06 * bell;
    // into the man: he leans until the hand or the shoulder is on him
    { const hit = i.act === ACT.tackle ? .36 : i.act === ACT.shoulder ? .46 : 0; if (hit && t < .3) this.short = clamp(this.short + this.miss * Math.min(1, dt * 24), 0, hit); else this.short *= Math.exp(-dt * 9); }
    if (i.act === ACT.fall && this.prone) { const k = ss(.03, .5, t) * (1 - ss(.95, 1.45, t)); pitch += 1.36 * k; dy = -.62 * ss(.1, .52, t) * (1 - ss(1, 1.4, t)); const f = ss(0, .2, t) * (1 - ss(.3, .55, t)); this.bend(B.thighL, -.6 * f); this.bend(B.calfL, .8 * f); this.bend(B.calfR, .5 * f); this.bend(B.neck, -.5 * k); this.bend(B.head, -.25 * k); }
    else if (i.act === ACT.fall && t < .7) { const bent = this.wrapped && !this.wrapped.holds ? ss(0, .6, this.wrapW) : 0; /* bent over the ball, he folds down where he is */ pitch -= (.4 - .75 * bent) * ss(0, .2, t) * (1 - ss(.16 + .1 * bent, .42, t)); dy = -.55 * ss(0, .42 - .16 * bent, t) * (1 - ss(.45, .75, t)); }
    // the goalkeeper: on his toes with his hands out in front, then full length at the height of the ball, or down on a knee behind it
    const diving = i.act === ACT.dive && t > 0, diveUp = clamp((i.ax - .35) / 1.5, 0, 1); let diveRoll = 0;
    if (diving) { const over = 1 - ss(.72, .95, t), at = mix(1.42, .92, diveUp); diveRoll = (at * ss(-.02, .28, t) + (1.42 - at) * ss(.3, .56, t)) * over; dy = -.64 * ss(mix(.02, .26, diveUp), mix(.32, .58, diveUp), t) * over; const k = ss(0, .12, t) * (1 - ss(.5, .75, t)), low = i.dir * Math.cos(i.face) > 0 ? B.thighR : B.thighL, top = low === B.thighL ? B.thighR : B.thighL; this.bend(top, -.75 * k); this.bend(top + 1, 1.05 * k); this.bend(low, .12 * k); }
    { const want = i.keeper && !i.own && (!i.act || i.act === ACT.dive && t <= 0 || i.act === ACT.save) ? (i.act ? 1 : ss(.25, .7, this.st.alert)) * (1 - ss(4.4, 6, sp)) : 0; this.set += (want - this.set) * (1 - Math.exp(-dt * 10)); const k = this.set * (i.act === ACT.save ? .5 : 1); if (k > .01) { this.bend(B.spine1, .13 * k); this.bend(B.spine2, .1 * k); this.bend(B.neck, -.16 * k); } }
    if (i.act === ACT.save) { const k = ss(0, .2, t) * (1 - ss(T.d - .28, T.d, t)), low = k * (1 - ss(.4, .95, i.ax)), high = k * ss(1.5, 1.9, i.ax), chest = k - low - high; dy = -.42 * low - .1 * chest + .03 * high; this.bend(B.spine1, .42 * low + .16 * chest - .06 * high); this.bend(B.spine2, .36 * low + .16 * chest - .05 * high); this.bend(B.spine3, .2 * low + .1 * chest); this.bend(B.neck, -.3 * low);
      const kn = i.az * Math.cos(i.face) > 0 ? B.thighL : B.thighR, ot = kn === B.thighL ? B.thighR : B.thighL; this.bend(kn, -1.25 * low - .25 * chest); this.bend(kn + 1, 1.5 * low + .35 * chest); this.bend(ot, -.25 * low - .2 * chest); this.bend(ot + 1, 1.7 * low + .3 * chest); }
    const moved = this.mood(i, dt);
    // wrapped up: the man with the ball bends over it and twists to get free; the other gets low, in tight, with his head to the side
    { const W = i.wrap, to = W && (W.holds ? W.down < 0 || W.down < .8 : W.down < 0) ? 1 : 0; if (W) this.wrapped = W; this.wrapW += clamp(to - this.wrapW, -dt * (i.act !== ACT.fall ? 4.5 : t < .24 ? 0 : 5), dt * 6.5); const k = ss(0, 1, this.wrapW), w = this.wrapped;
      if (k > .001 && w) { const pull = Math.sin(w.t * 9 + this.seed * 6) * k, fell = w.holds && w.down >= 0 ? ss(0, .4, w.down) * k : 0; this.crouch = (w.holds ? -.05 : -.07) * k + .36 * fell; /* the wide stance of two men pulling at each other already brings them down */
        if (w.holds) { this.bend(B.spine1, (.2 + .25 * fell) * k); this.bend(B.spine2, (.16 + .2 * fell) * k); this.bend(B.neck, -.12 * k); this.spin(B.spine2, .07 * pull); this.short = Math.max(this.short, .2 * k); roll += (this.seed < .5 ? .1 : -.1) * k; }
        else { this.bend(B.spine1, .26 * k); this.bend(B.spine2, .24 * k); this.bend(B.spine3, .12 * k); this.bend(B.neck, -.22 * k); this.spin(B.spine1, .1 * pull); this.spin(B.spine3, .16 * pull); roll += .06 * pull; } } else this.crouch = 0; } this.crouch += .11 * this.set;
    // ready, tired or shoulder to shoulder: the back tips forward and the chest rises with his breath
    const st = this.st, near = i.near ?? ALONE; st.update(near, i, sp, dt); const puff = Math.sin(this.idle * (1.7 + 2.2 * (1 - i.stam))) * (.008 + .022 * (1 - i.stam)) * st.free;
    this.bend(B.spine1, st.tip * .55); this.bend(B.spine2, st.tip * .5); this.bend(B.spine3, st.tip * .25 - puff); this.bend(B.neck, -st.tip * .6 + puff * .5);
    this.land(i, sp, dt); { const g = this.give; if (g > .002) { this.bend(B.spine1, g * .9); this.bend(B.spine2, g * .8); this.bend(B.neck, -g * .9); } }
    let inX = 0, inZ = 0; { // the way to him is eased as a whole, so that he never jumps when the other man moves off or another comes nearer
      const I = this.into, f = near.foe, d = f ? Math.hypot(f.x - i.x, f.z - i.z) || 1 : 1, k = f ? this.short / d : 0, ex = (f ? (f.x - i.x) * k : 0) - I[0], ez = (f ? (f.z - i.z) * k : 0) - I[1], e = Math.hypot(ex, ez), m = e > 1e-5 ? Math.min(1, dt * 2.6 / e) : 0; I[0] += ex * m; I[1] += ez * m;
      const all = Math.hypot(I[0], I[1]); if (all > .004) { const x = I[0] / all, z = I[1] / all, step = Math.min(all, .27), k = (all - step) / 1.3; pitch += k * (x * cos + z * sin) * (i.act === ACT.shoulder ? .4 : 1); roll += k * (x * sin - z * cos); /* most of it is a step in, for a man bent double looks as if he were butting */ inX = x * step; inZ = z * step; } }
    { // two heads never share a place: each man holds his back from the other's
      const A = this.away, f = near.foe, H = B.head * 3, hx = f ? this.p[H] - f.p[H] : 0, hz = f ? this.p[H + 2] - f.p[H + 2] : 0, l = Math.hypot(hx, hz) || 1, gap = f ? Math.hypot(l, this.p[H + 1] - f.p[H + 1]) : 9;
      if (gap < .33) { const k = Math.min(1, dt * 16) * (.33 - gap) / l; A[0] += hx * k; A[1] += hz * k; const n = Math.hypot(A[0], A[1]); if (n > .24) { A[0] *= .24 / n; A[1] *= .24 / n; } } else { const k = Math.exp(-dt * 3.5); A[0] *= k; A[1] *= k; }
      if (Math.abs(A[0]) + Math.abs(A[1]) > .002) { pitch += (A[0] * cos + A[1] * sin) / 1.6; roll += (A[0] * sin - A[1] * cos) / 1.6; } }
    if (st.near > .01) { const x = st.push[0], z = st.push[1], d = Math.hypot(x, z) || 1, k = .17 * st.near * st.free; pitch += k * .7 * (x * cos + z * sin) / d; roll += k * (x * sin - z * cos) / d; }
    // solo: the right foot swings up to meet the ball
    if (i.knee && i.act === ACT.jump && i.y > .05) { const k = ss(.1, .42, i.y), T = i.knee > 1 ? B.thighR : B.thighL; this.bend(T, -1.05 * k); this.bend(T + 1, 1.25 * k); } // a high mark: one knee drives up
    if (i.carry === 1 && !i.hurl) { const k = Math.sin(clamp(i.ct / .62, 0, 1) * Math.PI) ** 2; const g = this.tap ? B.thighR : B.thighL; this.bend(g, -.5 * k); this.bend(g + 1, .1 * k); this.bend(B.spine1, .12 * k); }
    // the hips face the run and the back twists the chest round to where he is looking
    if (Math.abs(G.hip) > .005) { this.spin(B.spine1, G.hip * .3); this.spin(B.spine2, G.hip * .35); this.spin(B.spine3, G.hip * .35); }
    // ----- world transform of every bone
    const yaw = Math.PI / 2 - i.face; this.yaw = yaw; this.root[0] = i.x + inX; this.root[1] = i.y + dy; this.root[2] = i.z + inZ; this.setPelvis(q, yaw, pitch, roll - diveRoll * (i.dir * Math.cos(i.face) > 0 ? -1 : 1) * 0, diveRoll * i.dir, G.hip); this.fk(0); const down = diving || i.act === ACT.fall; if (!down) { const up = -Math.min(this.low(0), this.low(1)); if (up > 0) for (let b = 0; b < NB; b++) this.p[b * 3 + 1] += up; } /* boots on the grass, not in it */ this.step(i.face, down ? 0 : (1 - G.still) * (1 - Math.max(w, this.cutOf * ss(0, 1, this.cutW)) /* his running feet come back from wherever they had got to */), reach, dt); this.brace(i, clip && !down && (i.act !== ACT.jump || i.y < .02) ? (i.act === ACT.jump && t < .3 ? ss(0, .035, t) : ss(.05, .5, w)) : 0, !clip ? 9 : clip.startsWith('kick') || clip === 'place' ? t - T.m : 9, sp, dt); if (st.free > .02) this.plant(i, G.still, dt); if (cut > 0) this.dig(i); { const d = this.crouch + this.give; if (Math.abs(d) > .002 && !down) this.sink(i.face, d); }
    if (diving || i.act === ACT.fall) { let lo = 9; for (const k of [B.pelvis, B.spine3, B.head]) lo = Math.min(lo, this.p[k * 3 + 1]); for (const k of [B.calfL, B.calfR, B.footL, B.footR]) lo = Math.min(lo, this.p[k * 3 + 1] + .08); const dv = i.act === ACT.dive && t < .75, H = dv ? .17 + .16 * Math.sin(Math.PI * clamp(t / .4, 0, 1)) : .17, up = (H - lo) * (lo < .17 ? 1 : dv ? ss(mix(0, .3, diveUp), mix(.16, .58, diveUp), t) : ss(.32, .46, t)); for (let k = 0; k < NB; k++) this.p[k * 3 + 1] += up; } // lies on the ground, never through it or over it
    this.steady(i.face, dt, diving || i.act === ACT.fall);
    // ----- eyes follow the ball
    if (moved || Math.abs(this.chin) > .02) { const k = 1 - Math.exp(-dt * 6); this.headY += ((i.act === ACT.joy ? Math.sin(i.t * 1.7) * .35 : 0) - this.headY) * k; this.headP += (this.chin - this.headP) * k; } else if (i.look && i.act !== ACT.fall && !diving) { const hx = this.p[15], hy = this.p[16], hz = this.p[17]; const dx = i.look.x - hx, dy2 = i.look.y - hy, dz = i.look.z - hz; let y = Math.atan2(dx, dz) - yaw; y = Math.atan2(Math.sin(y), Math.cos(y)); const pt = Math.atan2(dy2, Math.hypot(dx, dz)); const k = 1 - Math.exp(-dt * 7), lim = Math.abs(y) > 2 ? 0 : 1; this.headY += (clamp(y, -1.15, 1.15) * lim - this.headY) * k; this.headP += (clamp(pt, -.5, .8) - this.headP) * k; } else { this.headY *= .9; this.headP *= .9; }
    if (Math.abs(this.headY) + Math.abs(this.headP) > .01) { this.turn(B.neck, this.headY * .4, -this.headP * .4, yaw); this.turn(B.head, this.headY * .45, -this.headP * .45, yaw); this.fk(B.neck); }
    this.hands(i, dt, bell, cos, sin); if (this.wrapped?.holds && this.wrapW > .01) this.embrace(this.wrapped, ss(0, 1, this.wrapW)); else this.clear(i); if (i.shake) this.shakeW = Math.min(1, this.shakeW + dt * 3.2); else this.shakeW = Math.max(0, this.shakeW - dt * 4); if (i.shake) this.shaken = i.shake; if (this.shakeW > .01 && this.shaken && !i.act) this.greet(i, this.shaken, ss(0, 1, this.shakeW), cos, sin);
    { // fingers are never flat: loosely curled at rest, half shut on the run
      this.curl += ((i.act ? 0 : 1) - this.curl) * (1 - Math.exp(-dt * 12)); const k = this.curl * (1 - this.hold) * (.3 + .38 * ss(1.5, 5, sp)); if (k > .02) for (const e of [0, 1]) if (!i.hurl || e) this.grip([0, 1, 0], [0, 0, 0], 0, !!e, k * (1 - .8 * this.st.call)); }
    this.glide(i, dt);
    this.write();
  }

  /** How far a goalkeeper is into his set position, and where his hands met the ball, from his own spot. */ private set = 0; met = [0, 0, 0];
  /** His hands go out to meet a ball that is on its way to him: how far they are out, and where to, from his own spot. */ private out = 0; private goal = [0, 0, 0];
  private meet(i: PoseIn, c: number, s: number, lx: number, lz: number, dt: number) {
    const C = !i.act && !i.own ? i.comes : undefined, G = this.goal, w = C ? ss(.52, .2, C.t) * ss(.25, .6, C.y) : 0; this.out += (w - this.out) * (1 - Math.exp(-dt * (w > this.out ? 14 : 8)));
    if (C) { const near = 1 - ss(.02, .16, C.t), k = this.out < .05 ? 1 : 1 - Math.exp(-dt * 16), x = mix(C.x, i.ball.x - i.x, near), y = mix(C.y, i.ball.y - i.y, near), z = mix(C.z, i.ball.z - i.z, near), d = Math.hypot(x, z), m = d < .3 ? 1 : Math.min(1, .62 / d), f = d < .3 ? .3 : 0; /* out in front of him, and as far as his arms go */ for (const [n, v] of [x * m + c * f, y, z * m + s * f].entries()) G[n] += (v - G[n]) * k; }
    if (this.out < .02) return; const g = i.hurl ? .02 : .13; this.ik(1, i.x + G[0] + lx * g, i.y + G[1] - .04, i.z + G[2] + lz * g, this.out, true); if (!i.hurl) this.ik(0, i.x + G[0] - lx * g, i.y + G[1] - .04, i.z + G[2] - lz * g, this.out, true);
  }
  /** What the arms are doing: cradling, soloing, passing, reaching, celebrating. */
  private hands(i: PoseIn, dt: number, bell: number, c: number, s: number) {
    const P = this.p, b = i.ball, lx = s, lz = -c; // unit vector to the player's left
    const holdW = i.own && i.act !== ACT.kick && i.act !== ACT.shoot && i.act !== ACT.low && i.act !== ACT.punt && i.act !== ACT.place ? 1 : 0; this.hold += (holdW - this.hold) * (1 - Math.exp(-dt * 16)); const cx = P[9], cy = P[10], cz = P[11]; void cx; void cy; void cz;
    this.rest(i, c, s, lx, lz, dt); this.high = 0; if (i.own && this.hold > .5) this.out = 0; /* it is in them */
    if (this.set > .01 && i.act !== ACT.save) for (const e of [0, 1]) { const w = (e ? 1 : -1) * .33, y = P[B.spine1 * 3 + 1] - .06 + Math.sin(this.idle * 5 + e * 2) * .012; this.ik(e, P[B.spine2 * 3] + c * .4 + lx * w, y, P[B.spine2 * 3 + 2] + s * .4 + lz * w, this.set); }
    // a ball he has just taken is drawn in to the chest from where his hands met it: a high one takes him about a third of a second
    { const T = this.taken; if (!i.own) { T.x = b.x - i.x; T.y = b.y - i.y; T.z = b.z - i.z; T.t = T.d = 0; } else if (T.d === 0) { const far = Math.hypot(T.x - c * .34, T.y - 1.25, T.z - s * .34); T.d = far < 1.6 ? .06 + .27 * Math.min(1, far) : -1; if (i.act === ACT.jump && T.d > 0) this.hold = Math.max(this.hold, .9); } else if (T.t < T.d) T.t += dt; }
    if (this.hold > .02 && !i.hurl) { const run = Math.min(1, this.sp / 6), sway = Math.sin(this.phase * Math.PI * 2) * .05 * run; let bx = i.x + c * .34 + lx * sway, by = P[B.spine3 * 3 + 1] - .02 + Math.abs(Math.sin(this.phase * Math.PI * 2)) * .025, bz = i.z + s * .34 + lz * sway; let l = 1, r = 1;
      if (i.carry) { const k = i.carry === 1 ? i.ct / .62 : i.ct / .5, e = Math.sin(clamp(k, 0, 1) * Math.PI); by = mix(by, by - .16, e); bx += c * .08 * e; bz += s * .08 * e; l = 1 - .3 * e; r = 1 - .55 * e; }
      if (this.wrapW > .01 && this.wrapped && !this.wrapped.holds) { const k = ss(0, 1, this.wrapW); bx -= c * .07 * k; bz -= s * .07 * k; by -= .1 * k; }
      { const T = this.taken, k = T.d > 0 ? 1 - ss(0, T.d, T.t) : 0; if (k > 0) { bx = mix(bx, i.x + T.x, k); by = mix(by, i.y + T.y, k); bz = mix(bz, i.z + T.z, k); } }
      if (i.act === ACT.hand || i.act === ACT.fist) { const k = clamp(i.t / TIMING[i.act].m, 0, 1), after = clamp((i.t - TIMING[i.act].m) / .22, 0, 1), sw = i.t < TIMING[i.act].m ? mix(-.3, .1, k * k) : mix(.1, .5, after); this.ik(1, bx + lx * .05, by - .14, bz + lz * .05, this.hold); this.ik(0, bx - lx * .16 + c * sw, by - .22 + Math.max(0, sw) * .5 + (k < 1 ? .1 * (1 - k) : 0), bz - lz * .16 + s * sw, 1); }
      else { const g = .115, y = by - .05 - (this.high = .1 * ss(.2, .55, by - P[B.spine3 * 3 + 1])); /* over his head the forearms stand up, so the wrists belong under the ball for the palms to meet it */ this.ik(1, bx + lx * g, y, bz + lz * g, this.hold * l); this.ik(0, bx - lx * g, y, bz - lz * g, this.hold * r); } this.fist[0] = this.fist[1] = .26 * this.hold; /* fingers curve with the ball */ this.ballAt[0] = bx; this.ballAt[1] = by; this.ballAt[2] = bz; return; }
    this.meet(i, c, s, lx, lz, dt); if (i.act !== ACT.jump) { this.seen = false; this.late = 0; }
    if (i.act === ACT.jump) { const g = .13, near = !i.own && Math.hypot(b.x - i.x, b.z - i.z) < 1.6 && b.y > i.y + 1.75; if (near) this.seen = true; else if (this.seen) this.late += dt; /* once the ball is taken or past him his arms come down, and stay down */ const k = ss(.08, .28, i.t) * (1 - ss(.55, .8, i.t)) * (1 - ss(0, .28, this.late)); const tx = near ? b.x : i.x + c * .25, tz = near ? b.z : i.z + s * .25, ty = near ? b.y - .13 : P[B.head * 3 + 1] + .5; this.ik(1, tx + lx * g, ty, tz + lz * g, k); this.ik(0, tx - lx * g, ty, tz - lz * g, k); const d = TIMING[ACT.jump]!.d, low = i.own ? 0 : ss(0, .3, this.late) * (1 - ss(d - .2, d, i.t)) * .9, y = P[B.spine3 * 3 + 1] - .2; for (const e of [0, 1]) this.ik(e, i.x + c * .3 + lx * (e ? .27 : -.27), y, i.z + s * .3 + lz * (e ? .27 : -.27), low); }
    else if (i.act === ACT.save) { const d = Math.hypot(b.x - i.x, b.z - i.z), near = d < 1.5 && (b.x - i.x) * c + (b.z - i.z) * s > -.2, k = ss(0, .16, i.t) * (1 - ss(.5, .75, i.t)), T = this.met; if (near) { T[0] = b.x - i.x; T[1] = b.y; T[2] = b.z - i.z; } else if (i.t < .05 || d > 1.5 && i.t < .3) { T[0] = c * .5; T[1] = Math.min(2.25, i.ax); T[2] = s * .5 + i.az; } const g = .12, y = Math.max(.1, T[1]) - .04; this.ik(1, i.x + T[0] + lx * g, y, i.z + T[2] + lz * g, k); if (i.hurl) { /* the hurley hand stays back and to the side, so that the blade is what the ball meets */ const o = .36, h = y < .6 ? Math.max(.55, y + .4) : y - .42; this.ik(0, i.x + T[0] - lx * o - c * .12, h, i.z + T[2] - lz * o - s * .12, k); } else this.ik(0, i.x + T[0] - lx * g, y, i.z + T[2] - lz * g, k); }
    else if (i.act === ACT.pickup || i.act === ACT.dive && i.t > 0) { const k = i.act === ACT.dive ? ss(0, .16, i.t) * (1 - ss(.7, .95, i.t)) : bell; const g = .1; let tx = b.x, ty = b.y, tz = b.z; if (i.act === ACT.dive && Math.hypot(b.x - i.x, b.z - i.z) > 2) { const h = P[B.head * 3 + 1]; tx = P[B.head * 3]; ty = h + .15; tz = P[B.head * 3 + 2] + i.dir * .65; } this.ik(1, tx + lx * g, ty, tz + lz * g, k); if (i.hurl && i.act === ACT.dive) this.ik(0, tx, ty - .05, tz - i.dir * .5 /* the hurley reaches the rest of the way */, k); else this.ik(0, tx - lx * g, ty, tz - lz * g, k); }
    else if (i.act === ACT.fall && this.prone) { // both hands go out to break the fall, and push him up again
      const k = ss(.06, .28, i.t) * (1 - ss(1.25, 1.6, i.t)), S = B.spine3 * 3; for (const e of [0, 1]) this.ik(e, P[S] + c * .34 + lx * (e ? .3 : -.3), Math.max(.07, P[S + 1] - .62), P[S + 2] + s * .34 + lz * (e ? .3 : -.3), k); }
    else if (i.act === ACT.tackle) this.grapple(i, c, s, dt);
    else if (i.act === ACT.shoulder && i.near?.foe) { // the arm on his side is folded in against the ribs, and the point of the shoulder meets him
      const f = i.near.foe, e = (f.x - i.x) * s - (f.z - i.z) * c > 0 ? 1 : 0, u = (e ? B.uarmL : B.uarmR) * 3, k = ss(0, .12, i.t) * (1 - ss(.32, .5, i.t)); this.miss = skin(f.p, P[u], P[u + 1], P[u + 2], this.skinAt) - .06; this.ik(e, P[B.spine1 * 3] + c * .2 + lx * (e ? .05 : -.05), P[B.spine1 * 3 + 1] + .06, P[B.spine1 * 3 + 2] + s * .2 + lz * (e ? .05 : -.05), k); }
    else if (i.act === ACT.block && !i.hurl) { // both hands go across to where the boot meets the ball, and stay there once it is struck
      const T = this.met, d = Math.hypot(b.x - i.x, b.z - i.z); if (i.t < .05) { T[0] = c * .6; T[1] = .8; T[2] = s * .6; } if (d < 1.9 && b.y < 1.5) { const r = Math.min(1, .75 / (d || 1)); T[0] = (b.x - i.x) * r; T[1] = Math.min(b.y, .85); T[2] = (b.z - i.z) * r; }
      const k = ss(0, .14, i.t) * (1 - ss(.42, .6, i.t)); this.ik(1, i.x + T[0] + lx * .12, T[1], i.z + T[2] + lz * .12, k); this.ik(0, i.x + T[0] - lx * .12, T[1], i.z + T[2] - lz * .12, k); }
    else if (i.act === ACT.block) { const k = bell; this.ik(1, i.x + c * .55 + lx * .18, 1.15, i.z + s * .55 + lz * .18, k); this.ik(0, i.x + c * .55 - lx * .18, 1.15, i.z + s * .55 - lz * .18, k); }
    else if (i.act === ACT.joy) this.joy(i, c, s, lx, lz); else if (i.act === ACT.woe) this.woe(i, c, s, lx, lz);
  }

  /** How much further he must lean to reach the man he is tackling or shouldering, in metres. It is found from what was missing in the last picture. */ private short = 0; private miss = 0; private into = [0, 0]; private away = [0, 0]; private skinAt = [0, 0, 0, 0, 0, 0, 0];
  /** Where each hand is on the other man, from this man's own spot, eased so that it slides and never jumps. Left is 1. */ private on = [[0, 0, 0, 0], [0, 0, 0, 0]];
  /** Put a hand on a point in the world. */
  private lay(e: number, i: PoseIn, x: number, y: number, z: number, w: number, dt: number) {
    const o = this.on[e], dx = x - i.x - o[0], dy = y - o[1], dz = z - i.z - o[2], far = Math.hypot(dx, dy, dz) || 1, k = o[3] < .04 ? 1 : Math.min(1 - Math.exp(-dt * 22), (i.act === ACT.tackle ? 7 : 2.6) * dt / far); /* no hand moves faster than an arm can take it */ o[0] += dx * k; o[1] += dy * k; o[2] += dz * k; o[3] = w; this.ik(e, i.x + o[0], o[1], i.z + o[2], w);
  }
  /** The hands of a tackle: one goes to the ball if he can get at it, the other takes hold of the man at the waist. */
  private grapple(i: PoseIn, c: number, s: number, dt: number) {
    const f = i.near?.foe, P = this.p, k = ss(0, .17, i.t) * (1 - ss(.3, .48, i.t)), S = this.skinAt; if (!f) { const b = i.ball, near = Math.hypot(b.x - i.x, b.z - i.z) < 2; this.ik(this.seed < .5 ? 1 : 0, near ? b.x : i.x + c * .8, near ? b.y : 1.05, near ? b.z : i.z + s * .8, k); this.miss = 0; return; }
    const b = f.ball, side = b ? (b[0] - i.x) * s - (b[2] - i.z) * c : this.seed - .5; if (i.t < .05) this.lead = side > 0 ? 1 : 0; let miss = 0;
    for (const e of [0, 1]) {
      const u = (e ? B.uarmL : B.uarmR) * 3, arm = dist(P, u / 3, u / 3 + 1) + dist(P, u / 3 + 1, u / 3 + 2) + .05, on = e === this.lead; let x = P[u], y = P[0 + 1] + (on ? .3 : .12), z = P[u + 2]; const ball = on && b && Math.hypot(b[0] - x, b[1] - P[u + 1], b[2] - z) < arm + .32;
      if (ball) { const dx = P[u] - b[0], dy = P[u + 1] - b[1], dz = P[u + 2] - b[2], l = Math.hypot(dx, dy, dz) || 1, r = i.hurl ? .05 : .125; x = b[0] + dx / l * r; y = b[1] + dy / l * r; z = b[2] + dz / l * r; }
      else { skin(f.p, x, y, z, S); x = S[0] + S[3] * .015; y = S[1] + S[4] * .015; z = S[2] + S[5] * .015; }
      const gap = Math.hypot(x - P[u], y - P[u + 1], z - P[u + 2]) - arm; if (on) miss = gap; this.lay(e, i, x, y, z, k * (on ? 1 : .9) * (1 - ss(.1, .4, gap)), dt); }
    const H = B.head * 3, heads = Math.hypot(P[H] - f.p[H], P[H + 1] - f.p[H + 1], P[H + 2] - f.p[H + 2]) - .29; this.miss = Math.min(miss, heads); /* cheek to cheek at the very nearest */
  }
  /** He is falling on his front, not on his back. */ private prone = false; private wasT = 0;
  private lead = 0; /** The shape he was last drawn in, and the one he was stopped in, for coming out of it smoothly. */ private shown = new Float32Array(NB * 4 + 3); private cutPose = new Float32Array(NB * 4 + 3); private rise = new Float32Array(NB * 4 + 3); private cutW = 0; private cutOf = 0; private clipW = 0; private gripW = 0; private seen = false; private late = 0; private solo = false; /** The foot he is soloing with: 0 left, 1 right. */ tap: 0 | 1 = 1; private curl = 0; private dip = 0; /** How far below a ball held overhead his wrists are, in metres. */ high = 0; private stand = [0, 1].map(() => ({ on: false, x: 0, z: 0, ox: 0, oz: 0, air: 0, lift: 0, px: 0, pz: 0 })); /** Where he took the ball, from his own spot, and how long ago. */ private taken = { x: 0, y: 0, z: 0, t: 0, d: 0 };
  /** How wide his mouth is open, 0 to 1. */ shout = 0; private chin = 0;
  /** What sort of celebration or disappointment this one is: 0 to 3. */ private sort() { return this.seed < .36 ? 0 : this.seed < .6 ? 1 : this.seed < .82 ? 2 : 3; }
  /** The body's part in it, before the arms: chest out and head back, or bent over and head down. */
  private mood(i: PoseIn, dt: number) {
    let chin = 0, open = 0; const t = i.t, n = this.sort();
    if (i.act === ACT.joy) { const k = ss(0, .3, t) * (1 - ss(2, 2.6, t)), r = Math.max(0, Math.sin(t * (n ? 5 : 9.5) - .4)); this.bend(B.spine2, -(n === 1 ? .2 : .1) * k); this.bend(B.spine3, -(n === 1 ? .16 : .06) * k); if (n === 0) this.bend(B.spine1, .2 * k * r); chin = -(n === 3 || n === 2 ? .3 : .16) * k; open = k * (n === 3 ? .55 : .7 + .3 * r); }
    else if (i.act === ACT.woe) { const k = ss(0, .35, t) * (1 - ss(1.6, 2.2, t)); if (n === 2) { this.bend(B.spine1, .5 * k); this.bend(B.spine2, .4 * k); this.bend(B.spine3, .2 * k); this.bend(B.neck, -.25 * k); } chin = (n === 3 ? -.42 : n === 1 ? .5 : .22) * k; open = n === 3 ? .35 * k * (1 - ss(.7, 1.1, t)) : 0; }
    const e = 1 - Math.exp(-dt * 9); this.chin += (chin - this.chin) * e; this.shout += (open - this.shout) * (1 - Math.exp(-dt * 14)); return Math.abs(chin) > .02;
  }
  private clench(e: number, up: number, c: number, s: number) { const n = Math.hypot(1, up); this.grip([(e ? -s : s) / n * .9 + c * .1, up / n, (e ? c : -c) / n * .9 + s * .1], [0, 0, 0], .5, !!e, 1.4); }
  /** A fist pumped at the chest, both fists and a roar, arms out like wings, or one fist held up to the crowd. */
  private shakeW = 0; private shaken: PoseIn['shake'] | null = null;
  /** Hand in hand, half-way between the two of them. A hurler has his stick in that hand, so he puts the other on his opponent's shoulder. */
  private greet(i: PoseIn, { p: q, t }: { p: ArrayLike<number>; t: number }, w: number, c: number, s: number) {
    const P = this.p, a = B.spine3 * 3, u = B.uarmR * 3; if (i.hurl) { this.ik(1, q[u], q[u + 1] + .07, q[u + 2], w); return; }
    const x = (P[a] + q[a]) / 2, z = (P[a + 2] + q[a + 2]) / 2, y = (P[a + 1] + q[a + 1]) / 2 - .22 + Math.sin(t * 11) * .035 * w; this.ik(0, x - c * .05, y, z - s * .05, w); if (w > .5) this.clench(0, .7, c, s);
  }
  private joy(i: PoseIn, c: number, s: number, lx: number, lz: number) {
    const P = this.p, t = i.t, k = ss(0, .22, t) * (1 - ss(2, 2.55, t)), n = i.hurl && this.sort() === 1 ? 3 : this.sort(), h = P[B.head * 3 + 1], X = P[B.spine3 * 3], Y = P[B.spine3 * 3 + 1], Z = P[B.spine3 * 3 + 2], put = (e: number, f: number, o: number, y: number, w = k) => { const g = e ? 1 : -1; this.ik(e, X + c * f + lx * g * o, y, Z + s * f + lz * g * o, w); };
    // the hurley stays in the right hand, so a hurler celebrates with it held up, or with the left
    if (n === 0) { const e = i.hurl ? 1 : 0, r = Math.max(0, Math.sin(t * 9.5)) ** .7; put(e, .36 + .05 * r, .2, Y + .24 - .3 * r); if (k > .3) this.clench(e, .5, c, s); }
    else if (n === 1) { const r = Math.sin(t * 13) * .02; for (const e of [0, 1]) { put(e, .24, .34, Y + .3 + r); if (k > .3) this.clench(e, 1.2, c, s); } }
    else if (n === 2) { const r = Math.sin(t * 4) * .07; put(0, -.02, .74, Y + .1 + r); put(1, -.02, .74, Y + .1 - r); }
    else { const e = i.hurl ? 0 : 1; put(e, .1, .2 + Math.sin(t * 5) * .03, h + .52); if (k > .3 && !i.hurl) this.clench(e, .2, c, s); }
  }
  /** Hands on the head, hands on the hips and eyes on the grass, bent over with hands on the knees, or a look to the sky. */
  private woe(i: PoseIn, c: number, s: number, lx: number, lz: number) {
    const P = this.p, t = i.t, k = ss(0, .35, t) * (1 - ss(1.6, 2.1, t)), n = this.sort(), H = B.head * 3; if (i.hurl && n === 0) { this.ik(1, P[H] + lx * .07 - c * .02, P[H + 1] + .13, P[H + 2] + lz * .07 - s * .02, k); return; }
    for (const e of [0, 1]) { if (i.hurl && !e) continue; const g = e ? 1 : -1; if (n === 0) this.ik(e, P[H] + lx * g * .06 - c * .05, P[H + 1] + .135, P[H + 2] + lz * g * .06 - s * .05, k); else if (n === 1) this.ik(e, P[0] + lx * g * .2 + c * .06, P[1] + .07, P[2] + lz * g * .2 + s * .06, k); else if (n === 2) { const q = (e ? B.calfL : B.calfR) * 3; this.ik(e, P[q] + c * .05 + lx * g * .075, P[q + 1] + .14, P[q + 2] + s * .05 + lz * g * .075, k); } else { const r = 1 - ss(.7, 1.2, t); this.ik(e, i.x + c * .3 + lx * g * .42, mix(.8, 1.12, r), i.z + s * .3 + lz * g * .42, k * r); } }
  }
  /** A hand that has gone into the other man is brought back out to where it touches him. */
  private clear(i: PoseIn) {
    const f = i.near?.foe; if (!f || f.d > 1.35 || i.own) return; const P = this.p, S = this.skinAt; for (const e of [0, 1]) { if (i.hurl && !e) continue; const h = (e ? B.handL : B.handR) * 3, g = h + 3, x = P[h] * .4 + P[g] * .6, y = P[h + 1] * .4 + P[g + 1] * .6, z = P[h + 2] * .4 + P[g + 2] * .6; if (skin(f.p, x, y, z, S) < 0) { const o = .012 - S[6]; this.ik(e, x + S[3] * o, y + S[4] * o, z + S[5] * o, 1); } }
  }
  /** How far into a sidestep he is, 0 to 1 and back to 0. */
  private cutting(i: PoseIn) {
    const C = this.cut, step = i.step ?? 0, lx = Math.sin(i.face), lz = -Math.cos(i.face); if (step <= 0) { C.left = 0; C.side = 0; return 0; }
    if (step > C.left + .05) { C.vx = this.pvx; C.vz = this.pvz; C.side = 0; } C.left = step;
    if (!C.side) { const turn = (i.vx * C.vz - i.vz * C.vx) / (Math.hypot(C.vx, C.vz) || 1); if (Math.abs(turn) < .4) return 0; C.side = Math.sign(turn); C.x = i.x - lx * C.side * .44 + Math.cos(i.face) * .34; C.z = i.z - lz * C.side * .44 + Math.sin(i.face) * .34; }
    const t = .5 - step; return ss(0, .09, t) * (1 - ss(.15, .42, t));
  }
  /** The outside foot is dug in wide of him and stays there while the body goes the other way. */
  private dig(i: PoseIn) {
    const C = this.cut, k = C.side > 0 ? 1 : 0, f = k ? B.footR : B.footL, P = this.p, G = this.g, t = .5 - C.left, w = ss(0, .06, t) * (1 - ss(.11, .22, t)); if (w < .01) return; const p = f * 3, g = f * 4;
    const rest = qaxis(0, 1, 0, this.yaw - C.side * .3); let d = 0; for (let j = 0; j < 4; j++) d += rest[j] * G[g + j]; const q = [0, 1, 2, 3].map(j => G[g + j] * (1 - w) + rest[j] * (d < 0 ? -1 : 1) * w), n = Math.hypot(...q);
    this.leg(k, [mix(P[p], C.x, w), mix(P[p + 1], .095, w), mix(P[p + 2], C.z, w), ...q.map(v => v / n)], i.face);
  }

  /** How far his knees have given, how fast they are giving, how fast he is falling and how high he was a moment ago. */
  private give = 0; private giveV = 0; private drop = 0; private wasY = 0;
  /** A jump starts from bent knees and ends in them: his hips carry on down at the speed he fell, and come back up. On the run he comes out of it sooner. */
  private land(i: PoseIn, sp: number, dt: number) {
    const load = i.act === ACT.jump && i.t < .1 ? .13 * ss(0, .07, i.t) : 0;
    if (i.y > .02) { this.drop = clamp((this.wasY - i.y) / Math.max(dt, .004), 0, 4); this.giveV = 0; this.give *= Math.exp(-dt * 14); }
    else if (load) { this.give = Math.max(this.give, load); this.giveV = 0; }
    else { if (this.wasY > .02 && i.act !== ACT.dive) this.giveV = Math.max(this.giveV, this.drop); this.drop = 0; const w = 7.5 + Math.min(4, sp * .6), a = this.giveV + w * this.give, e = Math.exp(-w * dt); this.give = (this.give + a * dt) * e; this.giveV = a * e - w * this.give; }
    this.wasY = i.y;
  }

  private wrapped: Wrap | null = null; private wrapW = 0; private crouch = 0;
  /** Down on bent knees, with the feet left where they are. */
  private sink(face: number, d: number) {
    const P = this.p, G = this.g, to = ([0, 1] as const).map(k => { const f = k ? B.footR : B.footL; return [P[f * 3], P[f * 3 + 1], P[f * 3 + 2], G[f * 4], G[f * 4 + 1], G[f * 4 + 2], G[f * 4 + 3]]; });
    for (let b = 0; b < NB; b++) P[b * 3 + 1] -= d; for (const k of [0, 1] as const) this.leg(k, to[k], face);
  }
  /** Both arms round the other man between the waist and the ribs, the hands meeting on the far side of him. */
  private embrace(w: Wrap, k: number) {
    const P = this.p, q = w.p, A = B.pelvis * 3, C = B.spine3 * 3, m = .5, cx = mix(q[A], q[C], m), cy = mix(q[A + 1], q[C + 1], m), cz = mix(q[A + 2], q[C + 2], m); let ux = cx - P[C], uz = cz - P[C + 2]; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
    for (const e of [0, 1]) { const g = e ? 1 : -1, u = (e ? B.uarmL : B.uarmR) * 3, x = cx + ux * .13 + uz * g * .13, y = cy + g * .035, z = cz + uz * .13 - ux * g * .13, arm = dist(P, u / 3, u / 3 + 1) + dist(P, u / 3 + 1, u / 3 + 2) + .05, gap = Math.hypot(x - P[u], y - P[u + 1], z - P[u + 2]) - arm; this.ik(e, x, y, z, k * (1 - ss(.12, .45, gap))); }
  }
  /** The hips come down and sway while the feet stay where they are: a crouch with bent knees, and no skating. */
  private plant(i: PoseIn, still: number, dt: number) {
    const st = this.st, P = this.p, G = this.g, lx = Math.sin(i.face), lz = -Math.cos(i.face), o = this.foot; const keep: number[][] = [];
    for (const k of [0, 1] as const) { const f = k ? B.footR : B.footL, p = f * 3, g = f * 4, wide = (k ? -1 : 1) * (.05 * st.alert + .05 * st.near) * st.free * still; st.place(k, P[p] + lx * wide, P[p + 2] + lz * wide, this.yaw, still * st.free, dt, o); keep.push([o[0], P[p + 1] + o[1], o[2], ...qmul(qaxis(0, 1, 0, o[3]), [G[g], G[g + 1], G[g + 2], G[g + 3]])]); }
    // the hips never hang further from a foot than the leg is long
    const dx = lx * st.sway, dz = lz * st.sway; for (let b = 0; b < NB; b++) { P[b * 3] += dx; P[b * 3 + 1] -= st.drop; P[b * 3 + 2] += dz; }
    for (const k of [0, 1] as const) this.leg(k, keep[k], i.face);
  }
  /** Two-bone leg to an ankle position and foot direction, knee forward. k 0 = left. */
  private leg(k: 0 | 1, to: number[], face: number, pole?: number[]) {
    const u = k ? B.thighR : B.thighL, l = k ? B.calfR : B.calfL, h = k ? B.footR : B.footL, toe = k ? B.toeR : B.toeL, P = this.p, S = u * 3, La = dist(P, u, l), Lb = dist(P, l, h); let dx = to[0] - P[S], dy = to[1] - P[S + 1], dz = to[2] - P[S + 2]; const D = Math.hypot(dx, dy, dz) || 1, d = Math.min(D, (La + Lb) * .998); dx /= D; dy /= D; dz /= D;
    // the knee keeps the side it is on now, with a pull towards the front so that it can never fold backwards
    let px = P[l * 3] - P[S], py = P[l * 3 + 1] - P[S + 1], pz = P[l * 3 + 2] - P[S + 2]; const m = px * dx + py * dy + pz * dz; px += Math.cos(face) * .12 - m * dx; py -= m * dy; pz += Math.sin(face) * .12 - m * dz; if (pole) { px = pole[0]; py = pole[1]; pz = pole[2]; } const e = px * dx + py * dy + pz * dz; px -= e * dx; py -= e * dy; pz -= e * dz; const pl = Math.hypot(px, py, pz) || 1, a = clamp((La * La + d * d - Lb * Lb) / (2 * d), -La, La), r = Math.sqrt(Math.max(0, La * La - a * a)) / pl;
    this.aim(u, l, dx * a + px * r, dy * a + py * r, dz * a + pz * r, 1); this.fkTo(u, toe); this.aim(l, h, P[S] + dx * d - P[l * 3], P[S + 1] + dy * d - P[l * 3 + 1], P[S + 2] + dz * d - P[l * 3 + 2], 1); this.fkTo(l, toe); this.setGlobal(h, to.slice(3)); this.fkTo(h, toe);
  }
  /** How far he is bent down to the ball. */ private stoop = 0;
  /** Where each hand was meant to be a moment ago, from his own spot, how far it had come, and what is left of the way it still has to make up. */ private palm = [0, 1].map(() => ({ x: 0, y: 0, z: 0, v: 0, ox: 0, oy: 0, oz: 0, on: false }));
  /** When one movement takes over from another, a hand travels from where it was to where it should be. It never appears there. */
  private glide(i: PoseIn, dt: number) {
    const P = this.p, c = Math.cos(i.face), s = Math.sin(i.face), fade = Math.exp(-dt * 15);
    for (const e of [0, 1]) {
      const D = this.palm[e], l = (e ? B.larmL : B.larmR) * 3, h = (e ? B.handL : B.handR) * 3, r = 1 + .05 / (Math.hypot(P[h] - P[l], P[h + 1] - P[l + 1], P[h + 2] - P[l + 2]) || 1), X = P[l] + (P[h] - P[l]) * r - i.x, y = P[l + 1] + (P[h + 1] - P[l + 1]) * r, Z = P[l + 2] + (P[h + 2] - P[l + 2]) * r - i.z, x = X * c + Z * s, z = X * s - Z * c;
      const dx = D.x - x, dy = D.y - y, dz = D.z - z, d = Math.hypot(dx, dy, dz); D.ox *= fade; D.oy *= fade; D.oz *= fade; if (D.on && d > .1 + D.v * 1.6 && d < 2 && !this.far) { D.ox += dx; D.oy += dy; D.oz += dz; D.v *= 1.2; } else D.v = d;
      D.x = x; D.y = y; D.z = z; D.on = true; if (Math.hypot(D.ox, D.oy, D.oz) > .012) { const u = x + D.ox, w = z + D.oz; this.ik(e, i.x + u * c + w * s, y + D.oy, i.z + u * s - w * c, 1, true); }
    }
    this.far = false;
  }
  /** The picture has cut to somewhere else, so nothing carries on from before. */ private far = false;
  /** Which way each knee pointed a moment ago, as seen by the man himself: ahead, up and to his left. */ private bent = [[1, 0, 0], [1, 0, 0]];
  /** A knee swings round no faster than a knee can. Near straight, a leg has no clear way to bend, and it used to flip from one side to the other in a frame. */
  private steady(face: number, dt: number, free: boolean) {
    const P = this.p, G = this.g, c = Math.cos(face), s = Math.sin(face);
    for (const k of [0, 1] as const) {
      const H = (k ? B.thighR : B.thighL) * 3, K = (k ? B.calfR : B.calfL) * 3, A = (k ? B.footR : B.footL) * 3, n = [0, 1, 2].map(j => P[A + j] - P[H + j]), l = Math.hypot(...n) || 1; for (let j = 0; j < 3; j++) n[j] /= l;
      const flat = (v: number[]) => { const m = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; return v.map((x, j) => x - m * n[j]); }, o = flat([0, 1, 2].map(j => P[K + j] - P[H + j])), r = Math.hypot(...o), b = this.bent[k], w = flat([b[0] * c + b[2] * s, b[1], b[0] * s - b[2] * c]), q = Math.hypot(...w);
      let d = r > .004 ? o.map(x => x / r) : w; if (!free && q > .05) { const u = w.map(x => x / q), cos = clamp(u[0] * d[0] + u[1] * d[1] + u[2] * d[2], -1, 1), ang = r > .004 ? Math.acos(cos) : 0, most = dt * (r < .05 ? 7 : 13);
        if (ang > most) { let t = d.map((x, j) => x - cos * u[j]), m = Math.hypot(...t); if (m < 1e-3) { t = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; m = 1; } d = u.map((x, j) => x * Math.cos(most) + t[j] / m * Math.sin(most)); const g = A / 3 * 4; this.leg(k, [P[A], P[A + 1], P[A + 2], G[g], G[g + 1], G[g + 2], G[g + 3]], face, d); } }
      if (free || q > .05 || r > .004) this.bent[k] = [d[0] * c + d[2] * s, d[1], d[0] * s - d[2] * c];
    }
  }
  /** Arms with nothing to do on the ball. Every part fades in and out, one over the other, so that a hand never jumps. */
  private rest(i: PoseIn, c: number, s: number, lx: number, lz: number, dt: number) {
    const st = this.st, P = this.p, k = st.near * st.arms, chest = P[B.spine3 * 3 + 1] - .12;
    for (const e of [0, 1]) {
      const g = e ? 1 : -1, w = st.guard * st.arms * .55; if (w > .01) this.ik(e, i.x + c * .42 + lx * g * .42, chest - .08, i.z + s * .42 + lz * g * .42, w);
      // a forearm against the other man, and the free arm out for balance
      if (k > .01 && !(i.hurl && !e)) { const d = Math.hypot(st.push[0], st.push[1]) || 1, on = clamp(st.side * g, 0, 1), off = clamp(-st.side * g, 0, 1), r = clamp(d - .2, .24, .6);
        let x = st.push[0] / d * r + c * .06, y = chest - .1 * (1 - on), z = st.push[1] / d * r + s * .06; const f = i.near?.foe; if (f && on > 0) { const q = (e ? B.uarmL : B.uarmR) * 3, S = this.skinAt; skin(f.p, P[q] + c * .1, chest - .08, P[q + 2] + s * .1, S); x = S[0] + S[3] * .015 - i.x; y = mix(y, S[1], on); z = S[2] + S[5] * .015 - i.z; } const u = c * .22 + lx * g * .42, v = s * .22 + lz * g * .42; this.lay(e, i, i.x + x * on + u * (1 - on), y, i.z + z * on + v * (1 - on), k * (.3 + .68 * on + .25 * off), dt); } else this.on[e][3] = 0;
      if (st.hips > .02) this.ik(e, P[0] + lx * g * .19 - c * .01, P[1] + .075, P[2] + lz * g * .19 - s * .01, st.hips);
    }
    if (st.call > .02) { const right = st.seed < .5 && !i.hurl, g = right ? -1 : 1, wave = Math.sin(st.t * 7) * .07; this.ik(right ? 0 : 1, i.x + c * .22 + g * lx * (.27 + wave), P[B.head * 3 + 1] + .3, i.z + s * .22 + g * lz * (.27 + wave), st.call); }
  }

  /** Steps as long as the ground he covers, along the way he is going, and each foot kept where it lands until it leaves the grass. */
  private step(face: number, w: number, reach: number, dt: number) {
    const D = this.gait, P = this.p, G = this.g, h = face + D.hip, fx = Math.cos(h), fz = Math.sin(h), lx = fz, lz = -fx, ux = Math.cos(h + D.rho), uz = Math.sin(h + D.rho), side = Math.abs(Math.sin(D.rho)), to: number[][] = [], ease = Math.exp(-dt * 13); let sag = 0;
    if (w < .02) { for (const F of D.feet) { F.on = false; F.ox *= ease; F.oz *= ease; } D.sag *= ease; return; }
    for (const k of [0, 1] as const) {
      const F = D.feet[k], t = (k ? B.toeR : B.toeL) * 3, f = (k ? B.footR : B.footL) * 3, hip = (k ? B.thighR : B.thighL) * 3, dx = P[t] - P[0], dz = P[t + 2] - P[2], low = this.low(k), up = ss(.02, .8, low), u0 = dx * fx + dz * fz, u = u0 * (reach > 1 ? mix(reach, 1 - .2 * ss(0, .3, -u0), up) : reach), l = dx * lx + dz * lz + (k ? -1 : 1) * .05 * side; /* the long stride is on the ground; behind him the heel folds up under the hip */
      const x = mix(P[t], P[0] + ux * u + lx * l, w), z = mix(P[t + 2], P[2] + uz * u + lz * l, w), a = -.35 * D.rho * w, c = Math.cos(a), s = Math.sin(a), ax = P[f] - P[t], az = P[f + 2] - P[t + 2];
      if (low > .034 || Math.hypot(F.ox, F.oz) > .5) F.on = false; else if (!F.on && low < .02) { F.on = true; F.x = x + F.ox; F.z = z + F.oz; }
      if (F.on) { F.ox = F.x - x; F.oz = F.z - z; F.off = 0; } else { /* it leaves the ground slowly and then swings through */ F.off += dt; const go = Math.exp(-dt * Math.min(16, 3 + F.off * 170)); F.ox *= go; F.oz *= go; }
      const X = x + F.ox * w + ax * c + az * s, Y = P[f + 1] + Math.max(0, -low) + .1 * ss(0, .3, -u0) * up * clamp(reach - .9, 0, 1) * w, Z = z + F.oz * w - ax * s + az * c;
      const La = dist(P, hip / 3, hip / 3 + 1) + dist(P, hip / 3 + 1, hip / 3 + 2), far = Math.hypot(X - P[hip], Z - P[hip + 2]), need = P[hip + 1] - Y - Math.sqrt(Math.max(0, (La * .995) ** 2 - far * far));
      if (F.on && need > 0) { sag = Math.max(sag, Math.min(need, .07)); if (need > .11) F.on = false; } to.push([X, Y, Z, ...qmul(qaxis(0, 1, 0, a), [G[f / 3 * 4], G[f / 3 * 4 + 1], G[f / 3 * 4 + 2], G[f / 3 * 4 + 3]])]);
    }
    D.sag += (sag * w - D.sag) * (1 - Math.exp(-dt * 24)); for (let b = 0; b < NB; b++) P[b * 3 + 1] -= D.sag; for (const k of [0, 1] as const) this.leg(k, to[k], h);
  }

  /** A kick or a swing on the run: the foot he stands on grips where it lands, and he skips on to a new spot once his body has gone past it. `hit` is the time since a kick was struck. */
  private brace(i: PoseIn, w: number, hit: number, sp: number, dt: number) {
    const N = this.stand, P = this.p, G = this.g; w = this.gripW = w > this.gripW ? w : Math.max(w, this.gripW - dt * 7); if (!w && N.every(F => Math.abs(F.ox) + Math.abs(F.oz) < .004)) { for (const F of N) { F.on = false; F.ox = F.oz = F.air = F.lift = 0; } return; }
    const ease = 1 - Math.exp(-dt * 11), to: number[][] = []; let sag = 0;
    for (const k of [0, 1] as const) {
      const F = N[k], t = (k ? B.toeR : B.toeL) * 3, f = (k ? B.footR : B.footL) * 3, hip = (k ? B.thighR : B.thighL) * 3, low = this.low(k), x = P[t], z = P[t + 2], swing = k === 1 && hit > -.34 && hit < .34, soon = k === 0 && hit < -.05 - .24 / Math.max(2, sp); /* his last stride before a kick is still part of the run */ F.air = Math.max(0, F.air - dt);
      if (!w || swing || soon || low > .05) F.on = false; else if (!F.on && low < .03 && F.air <= 0) { F.on = true; F.x = x + F.ox; F.z = z + F.oz; }
      if (F.on) { F.ox = F.x - x; F.oz = F.z - z; } else { /* on to the next spot, no further from the hip than the leg can reach the ground */ let ex = 0, ez = 0; if (w && !swing) { const rx = P[f] - P[hip], rz = P[f + 2] - P[hip + 2]; ex = rx + i.vx * .1; ez = rz + i.vz * .1; const m = Math.min(1, .4 / (Math.hypot(ex, ez) || 1)); ex = ex * m - rx; ez = ez * m - rz; } F.ox += (ex - F.ox) * ease; F.oz += (ez - F.oz) * ease; }
      const La = dist(P, hip / 3, hip / 3 + 1) + dist(P, hip / 3 + 1, hip / 3 + 2), X = P[f] + F.ox * w, Z = P[f + 2] + F.oz * w, fast = Math.hypot(X - F.px, Z - F.pz) / Math.max(dt, .004); F.px = X; F.pz = Z; F.lift += ((!F.on && w ? .06 * ss(.6, 3, fast) * w * (1 - ss(.02, .1, low)) : 0) - F.lift) * (1 - Math.exp(-dt * 40)); /* a foot on its way somewhere clears the grass */
      const far = Math.hypot(X - P[hip], Z - P[hip + 2]), Y = P[f + 1] + .07 * Math.min(1, 2.2 * Math.sin(Math.PI * clamp(F.air / .2, 0, 1))) * w + F.lift, need = P[hip + 1] - Y - Math.sqrt(Math.max(0, (La * .995) ** 2 - far * far));
      if (F.on && need > 0) { sag = Math.max(sag, Math.min(need, .08)); if (need > .1 && sp > .4) { F.on = false; F.air = .2; } } to.push([X, Y, Z, G[f / 3 * 4], G[f / 3 * 4 + 1], G[f / 3 * 4 + 2], G[f / 3 * 4 + 3]]);
    }
    this.dip += (sag * w - this.dip) * (1 - Math.exp(-dt * 24)); for (let b = 0; b < NB; b++) P[b * 3 + 1] -= this.dip; for (const k of [0, 1] as const) this.leg(k, to[k], i.face);
  }

  // ----- maths
  /** Twist a joint about the upright axis of the bone below it. */
  private spin(b: number, a: number) { const q = this.q, o = b * 4, s = Math.sin(a / 2), c = Math.cos(a / 2), x = q[o], y = q[o + 1], z = q[o + 2], w = q[o + 3]; q[o] = c * x + s * z; q[o + 1] = c * y + s * w; q[o + 2] = c * z - s * x; q[o + 3] = c * w - s * y; }
  private amp(b: number, k: number) { const q = this.q, o = b * 4; q[o] *= 1 + k; q[o + 1] *= 1 + k; q[o + 2] *= 1 + k; const l = Math.hypot(q[o], q[o + 1], q[o + 2], q[o + 3]); for (let j = 0; j < 4; j++) q[o + j] /= l; }
  private slerp(a: Float32Array, b: Float32Array, n: number, w: number) { const o = n * 4; let d = 0; for (let j = 0; j < 4; j++) d += a[o + j] * b[o + j]; const s = d < 0 ? -1 : 1; let l = 0; for (let j = 0; j < 4; j++) { a[o + j] = a[o + j] * (1 - w) + b[o + j] * s * w; l += a[o + j] ** 2; } l = 1 / Math.sqrt(l || 1); for (let j = 0; j < 4; j++) a[o + j] *= l; }
  /** Bend a joint forward about the body's side-to-side axis (local x; the rest pose has no joint rotation). */
  private bend(b: number, a: number) { const q = this.q, o = b * 4, s = Math.sin(a / 2), c = Math.cos(a / 2), x = q[o], y = q[o + 1], z = q[o + 2], w = q[o + 3]; q[o] = w * s + x * c; q[o + 1] = y * c + z * s; q[o + 2] = z * c - y * s; q[o + 3] = w * c - x * s; }
  private setPelvis(q: Float32Array, yaw: number, pitch: number, roll: number, side: number, hip = 0) {
    // world = yaw * lean * clip
    const r = [0, 0, 0, 1], m = (a: number[], x: number, y: number, z: number, w: number) => [a[3] * x + a[0] * w + a[1] * z - a[2] * y, a[3] * y - a[0] * z + a[1] * w + a[2] * x, a[3] * z + a[0] * y - a[1] * x + a[2] * w, a[3] * w - a[0] * x - a[1] * y - a[2] * z]; let a = side ? m(r, Math.sin(side / 2), 0, 0, Math.cos(side / 2)) : r; a = m(a, 0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)); a = m(a, Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2)); a = m(a, 0, 0, Math.sin(-roll / 2), Math.cos(-roll / 2)); const h2 = hip ? m(a, 0, Math.sin(-hip / 2), 0, Math.cos(hip / 2)) : a, l = m(h2, q[0], q[1], q[2], q[3]);
    this.g[0] = l[0]; this.g[1] = l[1]; this.g[2] = l[2]; this.g[3] = l[3]; const h = q[NB * 4 + 1]; // lean about the feet
    rot(a, 0, h, 0, V.a); this.p[0] = this.root[0] + V.a[0] * (side ? 1 : .5); this.p[1] = this.root[1] + (side ? Math.max(.3, V.a[1]) : V.a[1]); this.p[2] = this.root[2] + V.a[2] * (side ? .55 : .5);
  }
  private fk(from: number) { const g = this.g, p = this.p, q = this.q, J = this.J; for (let b = Math.max(1, from); b < NB; b++) { const a = this.par[b], A = a * 4, o = b * 4; const ax = g[A], ay = g[A + 1], az = g[A + 2], aw = g[A + 3], x = q[o], y = q[o + 1], z = q[o + 2], w = q[o + 3]; g[o] = aw * x + ax * w + ay * z - az * y; g[o + 1] = aw * y - ax * z + ay * w + az * x; g[o + 2] = aw * z + ax * y - ay * x + az * w; g[o + 3] = aw * w - ax * x - ay * y - az * z; rotG(g, A, J[b * 3] - J[a * 3], J[b * 3 + 1] - J[a * 3 + 1], J[b * 3 + 2] - J[a * 3 + 2], V.a); p[b * 3] = p[a * 3] + V.a[0]; p[b * 3 + 1] = p[a * 3 + 1] + V.a[1]; p[b * 3 + 2] = p[a * 3 + 2] + V.a[2]; } }
  /** Rotate a bone in world space by yaw and pitch (relative to the body's heading), storing it back as a local rotation. */
  private turn(b: number, y: number, pt: number, yaw: number) { const ax = Math.cos(yaw), az = -Math.sin(yaw); const r = qmul(qaxis(0, 1, 0, y), qaxis(ax, 0, az, pt)); this.setGlobal(b, qmul(r, [this.g[b * 4], this.g[b * 4 + 1], this.g[b * 4 + 2], this.g[b * 4 + 3]])); }
  private setGlobal(b: number, w: number[]) { const A = this.par[b] * 4, g = this.g, l = qmul([-g[A], -g[A + 1], -g[A + 2], g[A + 3]], w), o = b * 4; for (let j = 0; j < 4; j++) this.q[o + j] = l[j]; }
  /** Two-bone reach. side 1 = left arm, 0 = right. */
  ik(side: number, x: number, y: number, z: number, w: number, keep = false) {
    if (w < .01) return; const u = side ? B.uarmL : B.uarmR, l = u + 1, h = u + 2, P = this.p, S = u * 3; const sx = P[S], sy = P[S + 1], sz = P[S + 2], La = dist(P, u, l), Lb = dist(P, l, h) + .05; let dx = x - sx, dy = y - sy, dz = z - sz, D = Math.hypot(dx, dy, dz) || 1; const m = (La + Lb) * .985, d = Math.min(D, m); dx /= D; dy /= D; dz /= D;
    const f = Math.PI / 2 - this.yaw, c = Math.cos(f), s = Math.sin(f), k = side ? 1 : -1; let px = s * k * .75 - c * .35, py = -.8, pz = -c * k * .75 - s * .35; if (keep) { /* the elbow stays on the side it is on */ px = P[l * 3] - sx + px * .03; py = P[l * 3 + 1] - sy + py * .03; pz = P[l * 3 + 2] - sz + pz * .03; } const e = px * dx + py * dy + pz * dz; px -= e * dx; py -= e * dy; pz -= e * dz; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl; const a = clamp((La * La + d * d - Lb * Lb) / (2 * d), -La, La), o = Math.sqrt(Math.max(0, La * La - a * a));
    const ex = dx * a + px * o, ey = dy * a + py * o, ez = dz * a + pz * o; this.aim(u, l, ex, ey, ez, w); this.fkArm(u); const X = sx + dx * d, Y = sy + dy * d, Z = sz + dz * d; this.aim(l, h, X - P[l * 3], Y - P[l * 3 + 1], Z - P[l * 3 + 2], w); this.fkArm(l);
  }
  private aim(b: number, c: number, x: number, y: number, z: number, w: number) { const P = this.p; let ax = P[c * 3] - P[b * 3], ay = P[c * 3 + 1] - P[b * 3 + 1], az = P[c * 3 + 2] - P[b * 3 + 2]; const la = Math.hypot(ax, ay, az) || 1, lb = Math.hypot(x, y, z) || 1; ax /= la; ay /= la; az /= la; x /= lb; y /= lb; z /= lb; let q = [ay * z - az * y, az * x - ax * z, ax * y - ay * x, 1 + ax * x + ay * y + az * z]; const l = Math.hypot(...q) || 1; q = q.map(v => v / l); if (w < 1) { q = [q[0] * w, q[1] * w, q[2] * w, 1 + (q[3] - 1) * w]; const n = Math.hypot(...q); q = q.map(v => v / n); } const o = b * 4; this.setGlobal(b, qmul(q, [this.g[o], this.g[o + 1], this.g[o + 2], this.g[o + 3]])); }
  private fkArm(b: number) { this.fkTo(b, b >= B.uarmR ? B.fingR : B.fingL); }
  private fkTo(b: number, end: number) { const g = this.g, p = this.p, q = this.q, J = this.J; for (let n = b; n <= end; n++) { const a = this.par[n], A = a * 4, o = n * 4, r = qmul([g[A], g[A + 1], g[A + 2], g[A + 3]], [q[o], q[o + 1], q[o + 2], q[o + 3]]); g[o] = r[0]; g[o + 1] = r[1]; g[o + 2] = r[2]; g[o + 3] = r[3]; rotG(g, A, J[n * 3] - J[a * 3], J[n * 3 + 1] - J[a * 3 + 1], J[n * 3 + 2] - J[a * 3 + 2], V.a); p[n * 3] = p[a * 3] + V.a[0]; p[n * 3 + 1] = p[a * 3 + 1] + V.a[1]; p[n * 3 + 2] = p[a * 3 + 2] + V.a[2]; } }
  /** Closes a hand (the right one unless told otherwise) round a handle pointing along d (a unit vector). Turns the wrist part of the way, curls the fingers, and puts the middle of the grip in `at`. */
  grip(d: number[], at: number[], turn = .95, left = false, close = 1, deep = .043) {
    const curl = .85 * close; this.fist[left ? 1 : 0] = close; // the knuckles bend here, and the joints beyond them in the shader (body.ts); over 1 is an empty fist, shut tight
    const J = this.J, g = this.g, p = this.p, h = left ? B.handL : B.handR, f = left ? B.fingL : B.fingR, F = [0, 1, 2].map(k => J[f * 3 + k] - J[h * 3 + k]), L = Math.hypot(F[0], F[1], F[2]), u = F.map(v => v / L), k = -u[1];
    // at rest the palm faces the ground and the thumb faces forward
    const N = [-k * u[0], -1 - k * u[1], -k * u[2]], nl = Math.hypot(N[0], N[1], N[2]); for (let i = 0; i < 3; i++) N[i] /= nl; const X = [u[1] * N[2] - u[2] * N[1], u[2] * N[0] - u[0] * N[2], u[0] * N[1] - u[1] * N[0]], T = X[2] < 0 ? X.map(v => -v) : X;
    { const co = Math.cos(ROLL), si = Math.sin(ROLL); for (let i = 0; i < 3; i++) { const t0 = T[i], n0 = N[i]; T[i] = t0 * co - n0 * si; N[i] = n0 * co + t0 * si; } X[0] = u[1] * N[2] - u[2] * N[1]; X[1] = u[2] * N[0] - u[0] * N[2]; X[2] = u[0] * N[1] - u[1] * N[0]; } // the palm is rolled inwards from level
    const o = h * 4, t: number[] = [0, 0, 0]; rotG(g, o, T[0], T[1], T[2], t); const ax = [t[1] * d[2] - t[2] * d[1], t[2] * d[0] - t[0] * d[2], t[0] * d[1] - t[1] * d[0]], sl = Math.hypot(ax[0], ax[1], ax[2]), an = Math.atan2(sl, t[0] * d[0] + t[1] * d[1] + t[2] * d[2]), w = Math.min(turn, an) / 2;
    let q = [g[o], g[o + 1], g[o + 2], g[o + 3]]; if (sl > 1e-4) { const n = Math.sin(w) / sl; q = qmul([ax[0] * n, ax[1] * n, ax[2] * n, Math.cos(w)], q); for (let i = 0; i < 4; i++) g[o + i] = q[i]; }
    rotG(g, o, F[0], F[1], F[2], t); for (let i = 0; i < 3; i++) p[f * 3 + i] = p[h * 3 + i] + t[i]; const c = curl / 2, r = qmul(q, [X[0] * Math.sin(c), X[1] * Math.sin(c), X[2] * Math.sin(c), Math.cos(c)]); for (let i = 0; i < 4; i++) g[f * 4 + i] = r[i];
    rotG(g, o, F[0] * .97 + N[0] * deep, F[1] * .97 + N[1] * deep, F[2] * .97 + N[2] * deep, t); for (let i = 0; i < 3; i++) at[i] = p[h * 3 + i] + t[i];
  }
  /** Brings the left hand to the handle too: reach, close, then reach again so that the palm, not the wrist, is on it. */
  join(d: number[], x: number, y: number, z: number, w: number) {
    if (w < .02) return; const at = [0, 0, 0], P = this.p, h = B.handL * 3; this.ik(1, x, y, z, w); this.grip(d, at, 1.5 * w, true, w); const o = [at[0] - P[h], at[1] - P[h + 1], at[2] - P[h + 2]], S = B.uarmL * 3, D = [x - o[0], y - o[1], z - o[2]], L = Math.hypot(D[0] - P[S], D[1] - P[S + 1], D[2] - P[S + 2]) || 1, k = 1 + .05 / L; // ik aims a little past the wrist
    this.ik(1, P[S] + (D[0] - P[S]) * k, P[S + 1] + (D[1] - P[S + 1]) * k, P[S + 2] + (D[2] - P[S + 2]) * k, w); this.grip(d, at, 1.5 * w, true, w);
  }
  write() { const m = this.sk.boneMatrices!, g = this.g, p = this.p, J = this.J; for (let b = 0; b < NB; b++) { const o = b * 4, x = g[o], y = g[o + 1], z = g[o + 2], w = g[o + 3], k = b * 16; const xx = x * x * 2, yy = y * y * 2, zz = z * z * 2, xy = x * y * 2, xz = x * z * 2, yz = y * z * 2, wx = w * x * 2, wy = w * y * 2, wz = w * z * 2; let a = 1 - yy - zz, b1 = xy + wz, c = xz - wy, d = xy - wz, e = 1 - xx - zz, f = yz + wx, h = xz + wy, i = yz - wx, j = 1 - xx - yy; const X = J[b * 3], Y = J[b * 3 + 1], Z = J[b * 3 + 2]; m[k] = a; m[k + 1] = b1; m[k + 2] = c; m[k + 3] = 0; m[k + 4] = d; m[k + 5] = e; m[k + 6] = f; m[k + 7] = 0; m[k + 8] = h; m[k + 9] = i; m[k + 10] = j; m[k + 11] = 0; m[k + 12] = p[b * 3] - a * X - d * Y - h * Z; m[k + 13] = p[b * 3 + 1] - b1 * X - e * Y - i * Z; m[k + 14] = p[b * 3 + 2] - c * X - f * Y - j * Z; m[k + 15] = 1; } this.sk.update(); }
}
const dist = (p: Float32Array, a: number, b: number) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
const qmul = (a: number[], b: number[]) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qaxis = (x: number, y: number, z: number, a: number) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
function rot(q: number[], x: number, y: number, z: number, o: number[]) { const [a, b, c, w] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; }
function rotG(g: Float32Array, i: number, x: number, y: number, z: number, o: number[]) { const a = g[i], b = g[i + 1], c = g[i + 2], w = g[i + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; }
