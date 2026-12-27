// The player's body: unpacks the mesh, blends face and build, and draws skin, kit, eyes and hair with one material.
import * as THREE from 'three';
import { sunlit, type SunShade } from './light';

export const NB = 24;
export const BONE = {
  pelvis: 0, spine1: 1, spine2: 2, spine3: 3, neck: 4, head: 5, clavL: 6, uarmL: 7, larmL: 8, handL: 9, fingL: 10,
  clavR: 11, uarmR: 12, larmR: 13, handR: 14, fingR: 15, thighL: 16, calfL: 17, footL: 18, toeL: 19, thighR: 20, calfR: 21, footR: 22, toeR: 23,
} as const;

type Arr = Record<string, [number, number, string]>;
interface Head { bones: string[]; parent: number[]; joints: number[][]; nv: number; nt: number; arrays: Arr; hair: { name: string; nv: number; nt: number; a: Arr }[]; lods?: Arr }
const TYPES: Record<string, any> = { int16: Int16Array, uint16: Uint16Array, uint8: Uint8Array, int8: Int8Array, float32: Float32Array };

export class People {
  joints: Float32Array;
  parent: number[];
  constructor(public head: Head, public buf: ArrayBuffer) {
    this.joints = new Float32Array(head.joints.flat());
    this.parent = head.parent;
  }
  arr(a: Arr, k: string) { const [o, n, t] = a[k]; return new TYPES[t](this.buf, o, n); }

  /** How the jersey follows the bones round the neck and shoulders, evened out from point to point. As it came, one point of the collar went with the neck and the next with the shoulder, and a turned head pulled the edge into teeth. */
  private smooth: [number, number[], number[]][] | null = null;
  private get yoke() {
    if (this.smooth) return this.smooth; const a = this.head.arrays, P = this.arr(a, 'pos'), R = this.arr(a, 'region'), T = this.arr(a, 'tri'), si = this.arr(a, 'si'), sw = this.arr(a, 'sw'), B = this.head.bones.length;
    const spot = new Map<string, number>(), at = new Map<number, number>(), to: Set<number>[] = []; let W: Float32Array[] = [];
    const id = (i: number) => { let k = at.get(i); if (k !== undefined) return k; const q = [0, 1, 2].map(j => Math.round(P[i * 3 + j] / 8)).join(); k = spot.get(q); if (k === undefined) { spot.set(q, k = to.length); to.push(new Set()); const w = new Float32Array(B); let n = 0; for (let j = 0; j < 4; j++) { w[si[i * 4 + j]] += sw[i * 4 + j]; n += sw[i * 4 + j]; } for (let j = 0; j < B; j++) w[j] /= n; W.push(w); } at.set(i, k); return k; };
    for (let t = 0; t < T.length; t += 3) { if (R[T[t]] !== 1 || [0, 1, 2].every(j => P[T[t + j] * 3 + 1] < 1.4 * 16000)) continue; const q = [0, 1, 2].map(j => id(T[t + j])); for (let j = 0; j < 3; j++) { to[q[j]].add(q[(j + 1) % 3]); to[q[(j + 1) % 3]].add(q[j]); } }
    const low = new Set<number>(); for (const [i, k] of at) if (P[i * 3 + 1] < 1.4 * 16000) low.add(k); // the lowest row stays, to meet the rest of the jersey
    for (let r = 0; r < 14; r++) W = W.map((w, k) => { if (low.has(k)) return w; const o = w.map(x => x * .4); for (const n of to[k]) for (let j = 0; j < B; j++) o[j] += W[n][j] * .6 / to[k].size; return o; });
    return this.smooth = [...at].filter(([, k]) => !low.has(k)).map(([i, k]) => { const best = [...W[k].keys()].sort((x, y) => W[k][y] - W[k][x]).slice(0, 4), n = best.reduce((x, j) => x + W[k][j], 0), w = best.map(j => Math.round(W[k][j] / n * 255)); w[0] += 255 - w.reduce((x, y) => x + y, 0); return [i, best, w]; });
  }

  /** One player's geometry. face 0..7, bulk 0..1; hair < 0 for a shaved head. */
  geometry(face: number, bulk: number, hair: number, lod = 0): THREE.BufferGeometry {
    const H = this.head, a = H.arrays, base = this.arr(a, 'pos'), bd = this.arr(a, 'bulk');
    const h = hair >= 0 && lod < 2 ? H.hair[hair % H.hair.length] : null;
    const n0 = H.nv, n = n0 + (h ? h.nv : 0);
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = new Float32Array(n * 2), reg = new Float32Array(n), neck = new Float32Array(n).fill(1), slim = new Float32Array(n * 3);
    const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    for (let i = 0; i < n0 * 3; i++) pos[i] = base[i] / 16000 + (bd[i] / 60000) * bulk;
    if (face > 0) { const ix = this.arr(a, 'faceIdx'), fd = this.arr(a, 'face' + face); for (let i = 0; i < ix.length; i++) for (let k = 0; k < 3; k++) pos[ix[i] * 3 + k] += fd[i * 3 + k] / 200000; }
    const nn = this.arr(a, 'nor'); for (let i = 0; i < n0; i++) for (let k = 0; k < 3; k++) nor[i * 4 + k] = nn[i * 3 + k];
    uv.set(this.arr(a, 'uv')); reg.set(this.arr(a, 'region')); si.set(this.arr(a, 'si')); sw.set(this.arr(a, 'sw'));
    // weights must add up exactly, or a player far from the centre of the pitch is pulled apart
    for (let i = 0; i < n0; i++) { const o = i * 4, d = 255 - sw[o] - sw[o + 1] - sw[o + 2] - sw[o + 3]; if (d) { let b = 0; for (let k = 1; k < 4; k++) if (sw[o + k] > sw[o + b]) b = k; sw[o + b] += d; } }
    for (const [i, o, w] of this.yoke) { si.set(o, i * 4); sw.set(w, i * 4); }
    // skin and shorts lying under the jersey are drawn in a little, so that they never show through it when the body twists
    for (let i = 0; i < n0 * 3; i++) slim[i] = base[i] / 16000; // where the collar sits is worked out on the slimmest build
    for (let i = 0; i < n0; i++) if (reg[i] < 2) neck[i] = collar(slim[i * 3], slim[i * 3 + 1], slim[i * 3 + 2]);
    const hem = H.joints[BONE.thighL][1] - .015;
    for (let i = 0; i < n0; i++) {
      if (reg[i] !== 0 && reg[i] !== 2) continue; let b = 0; const o = i * 4; for (let k = 1; k < 4; k++) if (sw[o + k] > sw[o + b]) b = k; const y = pos[i * 3 + 1]; let deep = 0;
      if (reg[i] === 2) deep = .016 * Math.min(1, Math.max(0, (y - hem - .02) / .04)); else if (si[o + b] <= BONE.clavL || si[o + b] === BONE.clavR) deep = slim[i * 3 + 1] > 1.655 - 1.45 * slim[i * 3 + 2] /* the head */ ? 0 : .024 * Math.min(1, Math.max(0, (neck[i] + .004) / .02));
      if (deep > 0) for (let k = 0; k < 3; k++) pos[i * 3 + k] -= nor[o + k] / 127 * deep;
    }
    // jerseys are worn loose: the hem stands a little off the shorts, so the two never cut through each other
    for (let i = 0; i < n0; i++) if (reg[i] === 1 && Math.abs(slim[i * 3]) < .23) { const y = slim[i * 3 + 1], k = Math.min(1, Math.max(0, (1.17 - y) / .17)), x = pos[i * 3], z = pos[i * 3 + 2] - .02, l = Math.hypot(x, z) || 1, e = .026 * k * k * (3 - 2 * k); pos[i * 3] += x / l * e; pos[i * 3 + 2] += z / l * e; pos[i * 3 + 1] -= .022 * k; }
    // and they hang nearly straight from the chest to the hem, without following the waist in
    const trunk = (i: number) => { let b = 0; const o = i * 4; for (let k = 1; k < 4; k++) if (sw[o + k] > sw[o + b]) b = k; const j = si[o + b]; return reg[i] === 1 && (j <= BONE.clavL || j === BONE.clavR || j === BONE.thighL || j === BONE.thighR); };
    const Y0 = .96, DY = .02, wide = new Float32Array(20), on: number[] = []; for (let i = 0; i < n0; i++) if (trunk(i) && slim[i * 3 + 1] < 1.34) { on.push(i); const b = Math.min(19, Math.max(0, Math.round((slim[i * 3 + 1] - Y0) / DY))); wide[b] = Math.max(wide[b], Math.abs(pos[i * 3])); }
    const at = (y: number) => { const f = Math.min(18.99, Math.max(0, (y - Y0) / DY)), b = Math.floor(f), u = wide[b] || wide[b + 1], v = wide[b + 1] || u; return u + (v - u) * (f - b); }, top = at(1.31), low = at(1.02);
    for (const i of on) { const y = slim[i * 3 + 1], w = at(y); if (y < 1.02 || y > 1.31 || !w) continue; const k = (y - 1.02) / .29, want = low + (top - low) * k, g = Math.max(0, want / w - 1) * .8; pos[i * 3] *= 1 + g; pos[i * 3 + 2] = .02 + (pos[i * 3 + 2] - .02) * (1 + g * .45); }
    const tri = lod ? this.arr(H.lods!, 'l' + lod) : this.arr(a, 'tri');
    const idx = new Uint32Array(tri.length + (h ? h.nt * 3 : 0)); idx.set(tri);
    if (h) {
      const p = this.arr(h.a, 'pos'), b = this.arr(h.a, 'bulk'), f = face > 0 ? this.arr(h.a, 'face' + face) : null, hn = this.arr(h.a, 'nor');
      for (let i = 0; i < h.nv * 3; i++) pos[n0 * 3 + i] = p[i] / 16000 + (b[i] / 60000) * bulk + (f ? f[i] / 200000 : 0);
      for (let i = 0; i < h.nv; i++) { for (let k = 0; k < 3; k++) nor[(n0 + i) * 4 + k] = hn[i * 3 + k]; reg[n0 + i] = 6; si[(n0 + i) * 4] = BONE.head; sw[(n0 + i) * 4] = 255; }
      const hu = this.arr(h.a, 'uv'), sheet = hair % H.hair.length; for (let i = 0; i < h.nv; i++) { uv[(n0 + i) * 2] = (hu[i * 2] + sheet % 2) / 2; uv[(n0 + i) * 2 + 1] = (hu[i * 2 + 1] + 1 - Math.floor(sheet / 2)) / 2; } // each style has a quarter of the sheet
      const t = this.arr(h.a, 'tri'); for (let i = 0; i < t.length; i++) idx[tri.length + i] = t[i] + n0;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('region', new THREE.BufferAttribute(reg, 1)); g.setAttribute('slim', new THREE.BufferAttribute(slim, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? idx : new Uint16Array(idx), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.9);
    return g;
  }
}

/** A skeleton whose matrices the game writes itself, so three.js never walks a bone hierarchy. */
export class DirectSkeleton extends THREE.Skeleton {
  constructor() { const b: THREE.Bone[] = []; for (let i = 0; i < NB; i++) b.push(new THREE.Bone()); super(b); this.computeBoneTexture(); }
  update() { if (this.boneTexture) this.boneTexture.needsUpdate = true; }
}

export interface Look { skin: THREE.Color; hair: THREE.Color; boots: THREE.Color; stubble: number; buzz: number; /** Gloves, and which hands: 0 neither, 1 both, 2 the catching hand only. */ glove?: THREE.Color; hands?: number }

/** How far down the cloth a point lies from the collar, in metres: below 0 is the opening. An egg-shaped ring seen from above, tilted down at the front. */
/** How far a point is outside the neck of the jersey, in metres. Round the front and the sides it is an oval seen from above. Down the back of the neck the cloth stands upright, so there it goes by height. */
const collar = (x: number, y: number, z: number) => { const t = Math.min(1, Math.max(0, (.006 - z) / .02)), k = t * t * (3 - 2 * t), oval = (Math.hypot(x / (.1009 - .12 * z), (z - .0405) / .0625) - 1) * .08 + Math.max(0, 1.572 - 1.11 * z - y) * .7; return oval + ((1.59 - 1.2 * z - y) * .8 - oval) * k; };

const CLASP = `
uniform vec2 uFist;
vec3 swing(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
/** Closes the hand of the body at rest: the two joints beyond the knuckles, and the thumb across. For a direction instead of a place, w is 0. */
vec3 clasp(vec3 at, vec3 v, float w) { float f = at.x > 0. ? uFist.y : uFist.x; if (f < .01 || abs(at.x) < .45) return v; float side = sign(at.x); at.x = abs(at.x); v.x *= side;
  const vec3 J = vec3(0.5730, 1.0801, 0.3079), U = vec3(0.4006, -0.4629, 0.7908), T0 = vec3(-0.8921, -0.0000, 0.4519), N = vec3(-0.6670, -0.7390, -0.0947), X = vec3(0.6282, -0.4895, -0.6048), T = vec3(-0.6282, 0.4895, 0.6048); vec3 q = at - J; float a = dot(q, U), t = dot(q, T0);
  float th = smoothstep(0., .015, t - .038 - .02 * smoothstep(-.06, -.01, a)) * step(a, .02);
  if (th > 0.) { vec3 o = (J + T * .033 + N * .022) * w; v = o + swing(v - o, U, 1.35 * f * th); }
  else { vec3 o = (J + U * .060 + N * .028) * w; v = o + swing(v - o, X, .8 * f * smoothstep(.052, .068, a)); o = (J + U * .034 + N * .022) * w; v = o + swing(v - o, X, 1.45 * f * smoothstep(.024, .044, a)); }
  v.x *= side; return v; }`;
/** Shared by every player: the kit atlas and skin map change per player, the program does not. */
export function playerMaterial(skinMap: THREE.Texture, hairMap: THREE.Texture, kit: THREE.Texture, look: Look, shade: SunShade | null = null): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, metalness: 0, side: THREE.DoubleSide });
  const u = {
    uFar: { value: 0 }, uSkin: { value: skinMap }, uHairMap: { value: hairMap }, uKit: { value: kit }, uSkinTint: { value: look.skin }, uHair: { value: look.hair }, uBoots: { value: look.boots },
    uStubble: { value: look.stubble }, uBuzz: { value: look.buzz }, uMud: { value: 0 }, uWet: { value: 0 }, uShout: { value: 0 }, uLong: { value: 0 }, uBare: { value: 0 }, uFlex: { value: new THREE.Vector2() }, uSleeve: { value: new THREE.Color() }, uLegs: { value: new THREE.Color() }, uGlove: { value: look.glove ?? new THREE.Color() }, uHands: { value: look.hands ?? 0 }, uFist: { value: new THREE.Vector2() },
  };
  m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float region; attribute vec3 slim; varying float vReg; varying vec3 vSlim; varying vec2 vU; varying vec3 vRest; uniform float uLong, uShout, uBare, uFar, uBuzz;'+ CLASP)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif (region < .5) objectNormal = clasp(position, objectNormal, 0.);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (uLong > .5 && (region < .5 || abs(region - 3.) < .5) && (position.y < 1.0 && position.y > .07 && abs(position.x) < .33 || abs(position.x) > .19 && position.y > 1.16)) transformed += normal * (position.y < 1. ? .018 + .016 * smoothstep(.75, .35, position.y) * smoothstep(.07, .16, position.y) - .009 * step(2.5, region) : .019 + .009 * smoothstep(1.2, 1.3, position.y));\nif (uBare > .5 && region > .5 && region < 1.5) transformed -= normal * smoothstep(0., .02, abs(slim.x) - .172 - max(slim.y - 1.39, 0.) * .16) * (.0095 + .0095 * clamp(uv.x - 4., 0., 1.)); // without sleeves, what was sleeve is drawn tight to the arm as skin')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvReg = region; vSlim = slim; vU = uv; vRest = position;');
    // a shout: the jaw drops, and the lips part along the line between them
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nif (region < .5) transformed = clasp(position, transformed, 1.);\nif (uFar > .6 && uBuzz > .8 && region < .5 && abs(position.x) < .1) transformed += normal * .017 * smoothstep(-.03, .02, position.y - 1.708 - position.z * (position.z > 0. ? .8 : 1.)); /* room for his hair */\nif (uShout > .01 && region < .5) { float jaw = smoothstep(1.6425, 1.6385, position.y) * smoothstep(1.552, 1.592, position.y) * smoothstep(.0, .06, position.z) * (1. - .75 * smoothstep(.018, .062, abs(position.x))) * mix(1. - .92 * smoothstep(.003, .025, abs(position.x)), 1., smoothstep(1.638, 1.618, position.y)) * uShout; transformed.y -= jaw * .024; transformed.z -= jaw * .006; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vReg; varying vec3 vSlim; varying vec2 vU;
      float collar(vec3 p){ return mix((length(vec2(p.x / (.1009 - .12 * p.z), (p.z - .0405) / .0625)) - 1.) * .08 + max(0., 1.572 - 1.11 * p.z - p.y) * .7, (1.59 - 1.2 * p.z - p.y) * .8, smoothstep(0., 1., (.006 - p.z) / .02)); } varying vec3 vRest;
      uniform sampler2D uSkin, uHairMap, uKit; uniform vec3 uSkinTint, uHair, uBoots; uniform float uFar, uStubble, uBuzz, uMud, uWet, uLong, uShout, uBare; uniform vec3 uSleeve, uLegs, uGlove; uniform float uHands; uniform vec2 uFlex;
      float gRough, gH, gEdge = 1.;
      /** A sleeveless jersey is cut round the arm here: outside it, in metres, there is skin. */
      float armhole(vec3 p){ return abs(p.x) - .172 - max(p.y - 1.39, 0.) * .16; }
      /** A cut edge: a smooth one where the picture has several samples to a pixel, a hard one otherwise. */
      #ifdef OPAQUE
      #define soft(k) if ((k) < .5) discard
      #else
      #define soft(k) { gEdge = clamp(k, 0., 1.); if (gEdge < .02) discard; }
      #endif
      float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float rdg(vec3 p){ float n = n3(p) * 2. - 1.; return exp(-n * n * 7.); }
      /** Height of the cloth in metres: long pulls from the shoulders to the far hip, bunching above the hem, small creases on top. They shift as he runs. */
      float folds(vec3 p, int r){ float sx = clamp(p.x * 22., -1., 1.), ax = sqrt(p.x * p.x + .0006); p.y += uFlex.x * .018 * sx; vec3 w = vec3(n3(p * 5. + 3.), n3(p * 5. + 9.), n3(p * 5. + 17.)) - .5;
        if (r == 2) { vec3 q = p + w * .05; return rdg(vec3(q.x * 26., q.y * 5. + ax * 14., q.z * 26.)) * .0065 + rdg(q * vec3(44., 16., 44.) + 5.) * .0025; }
        float arm = smoothstep(.19, .25, ax), low = smoothstep(1.24, 1.02, p.y) * (1. - arm), pit = smoothstep(.2, .02, length(vec2(ax - .17, p.y - 1.33))); vec3 q = p + w * .07;
        float d = rdg(vec3((ax * .75 + q.y * .55) * 13., (q.y - ax * .4) * 4., q.z * 8. + p.x * 5.)) * (.004 + .007 * pit); d += rdg(vec3(q.x * 6., q.y * 17. + uFlex.x, q.z * 6.) + 31.) * .0075 * low; d += rdg(vec3(q.x * 19., q.y * 4., q.z * 19.) + 11.) * .004 * (1. - low); d += rdg(vec3(q.x * 26., q.y * 9., q.z * 13.) + 41.) * .006 * arm; return d + rdg(q * 27. + 7.) * .0013; }`)
      .replace('#include <map_fragment>', `
      { int r = int(vReg + .5); vec3 c; gRough = .8; gH = 0.; if (r == 2 && vSlim.y > 1.045) discard; // tucked under the jersey
        if (r == 0) { if (!gl_FrontFacing) discard; float sx = abs(vRest.x); if (vSlim.y > 1.45 && vSlim.y < 1.655 - 1.45 * vSlim.z && sx < .2 && collar(vSlim) > .008) discard; /* well under the collar, where a bent neck would push it out through the cloth */ if (sx > .098 && sx < .215 && vRest.y < (sx > .128 ? 1.62 : 1.545 - (sx - .098) * .1) && vRest.y > 1.2) discard; c = texture2D(uSkin, vU).rgb * uSkinTint; gRough = .52; { float g = dot(c, vec3(.3, .59, .11)); c = mix(vec3(g), c, .86) * vec3(1.07, 1.05, 1.06); float bl = n3(vRest * 34.) * .6 + n3(vRest * 90.) * .4; c *= mix(vec3(1.05, 1.03, 1.02), vec3(1., .9, .87), bl * .7); float kn = smoothstep(.09, .02, abs(vRest.y - .50)) * step(vRest.y, .8) * smoothstep(-.02, .06, vRest.z); c *= mix(vec3(1.), vec3(1., .84, .8), kn * .7); }
          if (vRest.y > 1.5 && abs(vRest.x) < .11) { // the face up close: flushed cheeks and nose, darker sockets, pores, and a little sweat where skin shines
            float fx = abs(vRest.x), up = smoothstep(.0, .06, vRest.z), cheek = exp(-dot(vec2(fx - .043, vRest.y - 1.668), vec2(fx - .043, vRest.y - 1.668)) * 1900.) * up, nose = exp(-dot(vec2(fx, vRest.y - 1.680), vec2(fx, vRest.y - 1.680)) * 5200.) * up, ear = smoothstep(.074, .084, fx);
            c *= mix(vec3(1.), vec3(1.07, .80, .76), clamp(cheek * .62 + nose * .5 + ear * .55, 0., 1.) * (.6 + .8 * n3(vRest * 60.)));
            float socket = exp(-dot(vec2((fx - .032) * .75, vRest.y - 1.7125), vec2((fx - .032) * .75, vRest.y - 1.7125)) * 5200.) * up; c *= mix(vec3(1.), vec3(.74, .66, .66), socket * .6);
            float pore = n3(vRest * 700.) * .6 + n3(vRest * 1500.) * .4; c *= .93 + .14 * pore; 
            if (uHair.r > uHair.g * 3.) { // red hair comes with freckles: small round ones, thickest over the nose and cheeks
              vec3 q = vRest * 240., id = floor(q); float d = length(fract(q) - .3 - .4 * vec3(h31(id + 1.), h31(id + 2.), h31(id + 3.))), some = exp(-dot(vec2(fx * .55, vRest.y - 1.682), vec2(fx * .55, vRest.y - 1.682)) * 1100.) * up; c *= mix(vec3(1.), vec3(.80, .66, .56), smoothstep(.46, .2, d) * step(h31(id + 9.), .22 + .5 * some) * (.5 + .4 * some) * (1. - ear)); }
             gH = pore * .00016 + n3(vRest * vec3(60., 330., 60.)) * .00035 * smoothstep(1.735, 1.755, vRest.y);
            float shine = clamp(nose + cheek * .7 + smoothstep(1.735, 1.76, vRest.y) * up, 0., 1.); gRough = mix(.6, .4, shine * (.5 + .6 * n3(vRest * 120.))); }
          if (uShout > .02) { float ax = abs(vRest.x), in1 = smoothstep(1.6424, 1.6419, vRest.y) * smoothstep(1.6384, 1.6389, vRest.y) * smoothstep(.0235, .0205, ax) * step(.05, vRest.z) * smoothstep(.02, .15, uShout); c = mix(c, vec3(.045, .012, .011), in1); c = mix(c, vec3(.62, .58, .5), in1 * smoothstep(1.6413, 1.6416, vRest.y) * smoothstep(.019, .015, ax) * .85); gRough = mix(gRough, .4, in1); } // dark inside, with the upper teeth showing
          float jaw = smoothstep(1.665, 1.635, vRest.y) * smoothstep(1.54, 1.575, vRest.y) * smoothstep(-.005, .05, vRest.z); float ax = abs(vRest.x);
          c = mix(c, c * mix(vec3(.62,.56,.52), uHair * 1.2 + .15, .4), jaw * uStubble * (.7 + .5 * n3(vRest * 900.)));
          float by = 1.7345 + .006 * smoothstep(.012, .04, ax) - .012 * smoothstep(.04, .062, ax);
          float brow = smoothstep(.0062, .002, abs(vRest.y - by)) * smoothstep(.010, .018, ax) * smoothstep(.062, .05, ax) * smoothstep(.06, .08, vRest.z);
          c = mix(c, uHair * .7 + .02, brow * .75 * (.6 + .6 * n3(vRest * vec3(500., 1400., 500.))));
          float line = 1.708 + vRest.z * (vRest.z > 0. ? .80 : 1.0) - smoothstep(.05, .075, ax) * .012;
          float bald = step(uBuzz, .8), scalp = smoothstep(mix(-.012, -.016, bald), mix(.008, .034, bald), vRest.y - line + (n3(vRest * 260.) - .5) * mix(.014, .022, bald)) * mix(step(ax, .083), smoothstep(.086, .074, ax), bald); c = mix(c, c * mix(.22, .42, bald) + uHair * (.45 + .5 * n3(vRest * 700.)) * mix(1., .55, bald), scalp * uBuzz); // a shaved head thins into the forehead
          if (bald < .5 && vRest.y > 1.6) { // under the hair, cut short at the sides and the back: dense at the top, thinning to nothing at the edge
            float dd = vRest.y - line, grain = n3(vRest * vec3(900., 380., 900.)), sideways = smoothstep(.052, .068, ax), temple = smoothstep(.006, -.012, vRest.z - .052 - (vRest.y - 1.705) * .5 + (n3(vRest * 240.) - .5) * .012);
            float shorn = max(smoothstep(-.055, -.004, dd) * temple * sideways, smoothstep(-.036, .004, dd) * smoothstep(.025, -.005, vRest.z)); shorn *= smoothstep(.092, .084, ax) * (.6 + .4 * grain);
            c = mix(c, c * .14 + uHair * (.6 + .6 * grain), shorn * .94);
            float far = uFar * max(shorn, smoothstep(-.012, .002, dd)); c = mix(c, uHair * (.42 + .75 * n3(vRest * vec3(150., 90., 150.)) * grain * 1.4), far); if (far > .5) gRough = .85; } // the simple model used far off has no hair on top, so the scalp is painted as hair
          if (uHands > .5 && ax > .3 && (uHands < 1.5 || vRest.x > 0.)) { float w = dot(vec3(ax, vRest.yz) - vec3(.53, 1.13, .22), vec3(.498, -.498, .71)) + .022, on = clamp(w / max(fwidth(w), .0002) + .5, 0., 1.); if (on > 0.) { // gloves: a strap at the wrist, ribs over the knuckles, stitching on the fingers
            float lum = dot(uGlove, vec3(.33)); vec3 g = uGlove * (.86 + .22 * n3(vRest * 420.)), trim = lum > .4 ? vec3(.06) : vec3(.72); float strap = smoothstep(.0, .001, w) * smoothstep(.021, .020, w), rib = smoothstep(.062, .064, w) * smoothstep(.092, .090, w) * smoothstep(-.2, .3, sin(w * 1100.)); g = mix(g, trim, max(strap * .9, rib * .5)); g *= 1. - .35 * smoothstep(.0012, .0, abs(w - .0215)); c = mix(c, g, on); gRough = mix(gRough, .78, on); gH += (strap * .0012 + rib * .0006 + n3(vRest * 300.) * .0004) * on; } }
          // Tracksuit bottoms and long sleeves, for managers, medics and umpires.
          if (uLong > .5 && ax < .33 && vRest.y < 1.05 && vRest.y > .07) { vec3 q = vRest + n3(vRest * 6.) * .03; gH = rdg(vec3(q.x * 34., q.y * 5., q.z * 34.)) * .004 + rdg(vec3(q.x * 9., q.y * 21., q.z * 9.) + 5.) * .006 * smoothstep(.45, .12, vRest.y); c = uLegs * (.82 + min(gH, .01) * 34.); gRough = .88; } // cloth that hangs straight and gathers over the shoe
          else if (uLong > .5 && ax > .19 && dot(vec3(ax, vRest.yz) - vec3(.53, 1.13, .22), vec3(.498, -.498, .71)) < -.03) { vec3 q = vRest + n3(vRest * 7.) * .03; gH = rdg(vec3(ax * 30. + q.y * 12., q.y * 16., q.z * 14.)) * .005 + rdg(q * 27. + 7.) * .002; c = uSleeve * (.86 + min(gH, .01) * 28.); gRough = .84; }
        } else if (r == 1) { float hole = max(-armhole(vSlim), vU.x < 3.5 ? (1.345 - vSlim.y) * .8 : -1.), flesh = uBare > .5 ? 1. - clamp(hole / max(fwidth(hole), .0002) + .5, 0., 1.) : 0.; if (flesh > .5 && vU.x > 4.7) discard; vec2 k; float a = floor(vU.x * .5 + .001) ; if (vU.x < 1.5) k = vec2(vU.x * .5, .5 + vU.y * .5); else if (vU.x < 3.5) k = vec2(.5 + (1. - (vU.x - 2.)) * .5, .5 + vU.y * .5); else k = vec2(.02 + clamp(vU.y, 0., 1.) * .46, .268 + clamp((vU.x - 4.) / .8, 0., 1.) * .206);
          // The armhole is one clean line. Outside it the cloth is sleeve and inside it is body, whichever part of the pattern the triangle was cut from.
          float seam = .19 + max(vSlim.y - 1.39, 0.) * .35, over = abs(vSlim.x) - seam; if (vU.x < 3.5 && over > 0. && vSlim.y > 1.35) k = vec2(.25, .272); else if (vU.x > 3.5 && over < 0.) { float su = vSlim.x * 1.66668 + .5, sv = vSlim.y * 1.39918 - 1.3435; k = vec2(vSlim.z > .02 ? su * .5 : .5 + (1. - su) * .5, .5 + sv * .5); }
          c = texture2DGradEXT(uKit, k, dFdx(vSlim.xy) * .8, dFdy(vSlim.xy) * .8).rgb; gRough = .72; if (vU.x < 3.5) { float n = collar(vSlim); soft(n / max(fwidth(n), .0002) + .5); c = mix(texture2D(uKit, vec2(.92, .08)).rgb, c, smoothstep(.0125, .0135, n)); } if (uBare > .5) c = mix(texture2D(uKit, vec2(.92, .08)).rgb, c, smoothstep(.0095, .0105, hole)); // the collar takes its own colour
          gH = folds(vSlim, 1); c *= .9 + min(gH, .014) * 11.; gRough = .84;
          if (flesh > 0.) { vec3 f = texture2D(uSkin, vec2(.555 + .1 * clamp(vU.x - 4., 0., .7), .79 + .06 * clamp(vU.y, 0., 1.))).rgb * uSkinTint; float g = dot(f, vec3(.3, .59, .11)), bl = n3(vRest * 34.) * .6 + n3(vRest * 90.) * .4; f = mix(vec3(g), f, .86) * vec3(1.07, 1.05, 1.06) * mix(vec3(1.05, 1.03, 1.02), vec3(1., .9, .87), bl * .7); c = mix(c, f, flesh); gRough = mix(gRough, .52, flesh); gH *= 1. - flesh; if (flesh > .5) r = 0; }
        } else if (r == 2) { c = texture2D(uKit, vec2(.51 + clamp(vU.x, 0., 1.) * .48, .26 + clamp(vU.y, 0., 1.) * .22)).rgb; gH = folds(vSlim, 2); c *= .87 + min(gH, .01) * 18.; gRough = .86; }
        else if (r == 3) { c = texture2D(uKit, vec2(.25, .01 + clamp(1. - vU.y, 0., 1.) * .23)).rgb; gRough = .9; if (uLong > .5) { vec3 q = vRest + n3(vRest * 6.) * .03; gH = rdg(vec3(q.x * 34., q.y * 5., q.z * 34.)) * .004 + rdg(vec3(q.x * 9., q.y * 21., q.z * 9.) + 5.) * .006 * smoothstep(.45, .12, vRest.y); c = uLegs * (.82 + min(gH, .01) * 34.); gRough = .88; } else { float rib = sin(atan(vRest.z - .015, abs(vRest.x) - .18) * 58.); gH = rib * .00016 + rdg(vec3(vRest.x * 9., vRest.y * 34., vRest.z * 9.) + 3.) * .0022 * smoothstep(.3, .1, vRest.y); c *= .97 + .035 * rib; } }
        else if (r == 4) { c = uBoots; float sole = smoothstep(.022, .014, vRest.y); c = mix(c, vec3(.9), sole * .8); float lace = smoothstep(.004,.0,abs(abs(vRest.x) - .118) - .012) * smoothstep(.05, .06, vRest.y) * step(.35, fract(vRest.z * 70.)) * step(.02, vRest.z); c = mix(c, vec3(.92), lace * .85); float ax2 = abs(abs(vRest.x) - .2); float cut = smoothstep(.004, 0., abs(vRest.y - .052 - .22 * vRest.z) - .004) * step(.03, ax2) * step(vRest.z, .1); c = mix(c, mix(vec3(.93), vec3(.05), step(.45, dot(uBoots, vec3(.33)))), cut * .8); c *= .82 + .25 * n3(vRest * vec3(70., 40., 26.)); gH = rdg(vec3(vRest.x * 30., vRest.y * 30., vRest.z * 60.)) * .001 * smoothstep(.02, .12, vRest.z); gRough = .46; }
        else if (r == 5) { vec2 p = vU - .5; float d = length(p); c = vec3(.78,.75,.72); vec3 iris = mix(vec3(.13,.18,.23), vec3(.15,.1,.055), step(.5, uStubble)); c *= mix(.62, 1., smoothstep(.42, .1, d)); c = mix(iris * (.7 + 1.3 * smoothstep(.1, .27, d)), c, smoothstep(.27, .31, d)); c = mix(vec3(.01), c, smoothstep(.12, .14, d)); c *= .42 + .58 * smoothstep(.32, -.12, p.y); gRough = .15; if (vU.x == 0.) c = vec3(.4); }
        else { if (!gl_FrontFacing) discard; /* its inside only showed as black specks round the head */ vec4 t = texture2D(uHairMap, vU); float ax = abs(vRest.x), front = 1.708 + vRest.z * (vRest.z > 0. ? .80 : 1.0) - smoothstep(.05, .075, ax) * .012;
          // cut close at the sides and the back, where the short hair painted on the scalp takes over, and falling in strands over the forehead
          float dd = vRest.y - front, sides = max(smoothstep(.05, .07, ax), smoothstep(.025, -.005, vRest.z)), strand = n3(vRest * vec3(430., 36., 430.)) * .65 + n3(vRest * vec3(1100., 90., 1100.)) * .35;
          float edge = mix(-.022, .016 - .024 * uStubble, sides) + (strand - .5) * mix(.034, .02, sides) - .010 * n3(vec3(vRest.x * 55., 2., 7.)) * (1. - sides), thin = smoothstep(edge + .005, edge - .005, dd);
          float a = t.a - thin; soft((a - .42) / max(fwidth(a), .04) + .5); float lock = n3(vRest * vec3(70., 40., 70.));
          c = uHair * (.34 + 1.5 * t.r * t.r + .35 * lock) + uHair * vec3(1.25, 1., .75) * smoothstep(.62, 1., t.r) * .55; gH = t.r * .0011 + lock * .0009; gRough = .74; }
        float up = smoothstep(.5 + uMud * 1.15, .05, vRest.y), mud = smoothstep(0., .25, uMud) * smoothstep(.03, .22, up) * smoothstep(.78 - .5 * uMud * (.4 + .6 * up), .92 - .36 * uMud, n3(vRest * 9.) * .5 + n3(vRest * 31.) * .3 + n3(vRest * 90.) * .1 + up * .22);
        if (r > 0 && r < 5) c = mix(c, vec3(.16,.11,.06), mud * .85); else if (r == 0) c = mix(c, vec3(.2,.13,.08), mud * .6);
        if (uWet > 0.) { // soaked: cloth darkens and clings, so that skin shows through the pale parts; hair lies dark; skin runs with water
          float soak = uWet * smoothstep(.25, .7, n3(vRest * 7.) * .7 + n3(vRest * 23.) * .3 + smoothstep(1.2, 1.5, vRest.y) * .22);
          if (r == 1 || r == 2) { float pale = smoothstep(.35, .8, dot(c, vec3(.33))); c = mix(c, c * mix(vec3(.66), uSkinTint * vec3(1.02, .8, .72), pale * .5), soak); gRough = mix(gRough, .42, soak); gH *= 1. + .5 * soak; }
          else if (r > 5) { c *= 1. - .45 * uWet; gRough = mix(gRough, .34, uWet); } else { c *= 1. - .16 * uWet; float bead = smoothstep(.62, .75, n3(vRest * vec3(150., 60., 150.))); gRough = mix(gRough, .3 - .12 * bead, uWet * .75); } }
        diffuseColor.rgb = c; diffuseColor.a = gEdge; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', `
      { // folds in the cloth, tilted by how the height changes across the screen, so that they stay true in any pose
        int r = int(vReg + .5); if (r != 5) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float fade = 1. - smoothstep(.006, .022, length(sx)); if (fade > 0.) { vec2 dh = clamp(vec2(dFdx(gH), dFdy(gH)), -.02, .02) * fade; vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); if (abs(det) > 1e-12) { vec3 g = sign(det) * (dh.x * r1 + dh.y * r2) / abs(det); float m = length(g); normal = normalize(normal - g * min(1., 1.1 / max(m, 1e-5))); } } } }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      if (vReg < .5) { // light travels a little way through skin, so its shadows start red
        float nl = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * vec3(.026, .007, .003) * smoothstep(-.35, .02, nl) * (1. - smoothstep(.05, .55, nl)); }
      #endif`); sunlit(s, shade);
  };
  m.customProgramCacheKey = () => 'player-v12' + (shade ? 's' : '');
  return m;
}
