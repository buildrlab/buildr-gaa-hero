// The player's body: unpacks the mesh, blends face and build, and draws skin, kit, eyes and hair with one material.
import * as THREE from 'three';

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
    // skin and shorts lying under the jersey are drawn in a little, so that they never show through it when the body twists
    for (let i = 0; i < n0 * 3; i++) slim[i] = base[i] / 16000; // where the collar sits is worked out on the slimmest build
    for (let i = 0; i < n0; i++) if (reg[i] < 2) neck[i] = collar(slim[i * 3], slim[i * 3 + 1], slim[i * 3 + 2]);
    const hem = H.joints[BONE.thighL][1] - .015;
    for (let i = 0; i < n0; i++) {
      if (reg[i] !== 0 && reg[i] !== 2) continue; let b = 0; const o = i * 4; for (let k = 1; k < 4; k++) if (sw[o + k] > sw[o + b]) b = k; const y = pos[i * 3 + 1]; let deep = 0;
      if (reg[i] === 2) deep = .016 * Math.min(1, Math.max(0, (y - hem - .02) / .04)); else if (si[o + b] <= BONE.clavL || si[o + b] === BONE.clavR) deep = y > 1.62 - 1.11 * pos[i * 3 + 2] ? 0 : .024 * Math.min(1, Math.max(0, neck[i] / .02));
      if (deep > 0) for (let k = 0; k < 3; k++) pos[i * 3 + k] -= nor[o + k] / 127 * deep;
    }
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

export interface Look { skin: THREE.Color; hair: THREE.Color; boots: THREE.Color; stubble: number; buzz: number }

/** How far down the cloth a point lies from the collar, in metres: below 0 is the opening. An egg-shaped ring seen from above, tilted down at the front. */
const collar = (x: number, y: number, z: number) => (Math.hypot(x / (.1009 - .12 * z), (z - .0405) / .0625) - 1) * .08 + Math.max(0, 1.588 - 1.11 * z - y) * .7;

/** Shared by every player: the kit atlas and skin map change per player, the program does not. */
export function playerMaterial(skinMap: THREE.Texture, hairMap: THREE.Texture, kit: THREE.Texture, look: Look): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, metalness: 0, side: THREE.DoubleSide });
  const u = {
    uSkin: { value: skinMap }, uHairMap: { value: hairMap }, uKit: { value: kit }, uSkinTint: { value: look.skin }, uHair: { value: look.hair }, uBoots: { value: look.boots },
    uStubble: { value: look.stubble }, uBuzz: { value: look.buzz }, uMud: { value: 0 }, uWet: { value: 0 }, uLong: { value: 0 }, uSleeve: { value: new THREE.Color() }, uLegs: { value: new THREE.Color() },
  };
  m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float region; attribute vec3 slim; varying float vReg; varying vec3 vSlim; varying vec2 vU; varying vec3 vRest; uniform float uLong;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (uLong > .5 && region < .5 && (position.y < 1.0 && position.y > .07 && abs(position.x) < .33 || abs(position.x) > .19 && position.y > 1.16)) transformed += normal * .018;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvReg = region; vSlim = slim; vU = uv; vRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vReg; varying vec3 vSlim; varying vec2 vU;
      float collar(vec3 p){ return (length(vec2(p.x / (.1009 - .12 * p.z), (p.z - .0405) / .0625)) - 1.) * .08 + max(0., 1.588 - 1.11 * p.z - p.y) * .7; } varying vec3 vRest;
      uniform sampler2D uSkin, uHairMap, uKit; uniform vec3 uSkinTint, uHair, uBoots; uniform float uStubble, uBuzz, uMud, uWet, uLong; uniform vec3 uSleeve, uLegs;
      float gRough; vec3 gBump;
      float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <map_fragment>', `
      { int r = int(vReg + .5); vec3 c; gRough = .8;
        if (r == 0) { if (!gl_FrontFacing) discard; float sx = abs(vRest.x); if (sx > .098 && sx < .215 && vRest.y < 1.545 - (sx - .098) * .1 && vRest.y > 1.2) discard; c = texture2D(uSkin, vU).rgb * uSkinTint; gRough = .55;
          float jaw = smoothstep(1.665, 1.635, vRest.y) * smoothstep(1.54, 1.575, vRest.y) * smoothstep(-.005, .05, vRest.z); float ax = abs(vRest.x);
          c = mix(c, c * mix(vec3(.62,.56,.52), uHair * 1.2 + .15, .4), jaw * uStubble * (.7 + .5 * n3(vRest * 900.)));
          float by = 1.7345 + .006 * smoothstep(.012, .04, ax) - .012 * smoothstep(.04, .062, ax);
          float brow = smoothstep(.0062, .002, abs(vRest.y - by)) * smoothstep(.010, .018, ax) * smoothstep(.062, .05, ax) * smoothstep(.06, .08, vRest.z);
          c = mix(c, uHair * .7 + .02, brow * .75 * (.6 + .6 * n3(vRest * vec3(500., 1400., 500.))));
          float line = 1.708 + vRest.z * (vRest.z > 0. ? .80 : 1.0) - smoothstep(.05, .075, ax) * .012;
          float scalp = smoothstep(-.010, .024, vRest.y - line + (n3(vRest * 260.) - .5) * .014) * step(ax, .083); c = mix(c, c * .35 + uHair * (.4 + .5 * n3(vRest * 700.)), scalp * uBuzz);
          // Tracksuit bottoms and long sleeves, for managers, medics and umpires.
          if (uLong > .5 && ax < .33 && vRest.y < 1.05 && vRest.y > .07) { c = uLegs * (.85 + .3 * n3(vRest * vec3(60., 9., 60.))); gRough = .9; }
          else if (uLong > .5 && ax > .19 && dot(vec3(ax, vRest.yz) - vec3(.53, 1.13, .22), vec3(.498, -.498, .71)) < -.03) { c = uSleeve * (.85 + .3 * n3(vRest * 40.)); gRough = .9; }
        } else if (r == 1) { vec2 k; float a = floor(vU.x * .5 + .001) ; if (vU.x < 1.5) k = vec2(vU.x * .5, .5 + vU.y * .5); else if (vU.x < 3.5) k = vec2(.5 + (1. - (vU.x - 2.)) * .5, .5 + vU.y * .5); else k = vec2(.02 + clamp(vU.y, 0., 1.) * .46, .268 + clamp((vU.x - 4.) / .8, 0., 1.) * .206);
          // The armhole is one clean line. Outside it the cloth is sleeve and inside it is body, whichever part of the pattern the triangle was cut from.
          float seam = .19 + max(vSlim.y - 1.39, 0.) * .35, over = abs(vSlim.x) - seam; if (vU.x < 3.5 && over > 0. && vSlim.y > 1.35) k = vec2(.25, .272); else if (vU.x > 3.5 && over < 0.) { float su = vSlim.x * 1.66668 + .5, sv = vSlim.y * 1.39918 - 1.3435; k = vec2(vSlim.z > .02 ? su * .5 : .5 + (1. - su) * .5, .5 + sv * .5); }
          c = texture2DGradEXT(uKit, k, dFdx(vSlim.xy) * .8, dFdy(vSlim.xy) * .8).rgb; gRough = .72; if (vU.x < 3.5) { float n = collar(vSlim); if (n < 0.) discard; c = mix(texture2D(uKit, vec2(.92, .08)).rgb, c, smoothstep(.0125, .0135, n)); } // the collar takes its own colour
          c *= .97 + .06 * step(.5, fract(vRest.y * 260.));
        } else if (r == 2) { c = texture2D(uKit, vec2(.51 + clamp(vU.x, 0., 1.) * .48, .26 + clamp(vU.y, 0., 1.) * .22)).rgb; gRough = .75; }
        else if (r == 3) { c = texture2D(uKit, vec2(.25, .01 + clamp(1. - vU.y, 0., 1.) * .23)).rgb; gRough = .9; c *= .94 + .1 * step(.5, fract(vRest.x * 420.)); }
        else if (r == 4) { c = uBoots; float sole = smoothstep(.022, .014, vRest.y); c = mix(c, vec3(.9), sole * .8); float lace = smoothstep(.004,.0,abs(abs(vRest.x) - .118) - .012) * smoothstep(.05, .06, vRest.y) * step(.35, fract(vRest.z * 70.)) * step(.02, vRest.z); c = mix(c, vec3(.92), lace * .85); gRough = .35; }
        else if (r == 5) { vec2 p = vU - .5; float d = length(p); c = vec3(.78,.75,.72); vec3 iris = mix(vec3(.12,.2,.3), vec3(.16,.1,.05), step(.5, uStubble)); c = mix(iris, c, smoothstep(.20, .23, d)); c = mix(vec3(.01), c, smoothstep(.08, .10, d)); gRough = .12; if (vU.x == 0.) c = vec3(.4); }
        else { vec4 t = texture2D(uHairMap, vU); if (t.a < .42) discard; c = uHair * (.12 + 2.1 * t.r); gRough = .58; }
        float up = smoothstep(.5 + uMud * 1.15, .05, vRest.y), mud = smoothstep(0., .25, uMud) * smoothstep(.03, .22, up) * smoothstep(.78 - .5 * uMud * (.4 + .6 * up), .92 - .36 * uMud, n3(vRest * 9.) * .5 + n3(vRest * 31.) * .3 + n3(vRest * 90.) * .1 + up * .22);
        if (r > 0 && r < 5) c = mix(c, vec3(.16,.11,.06), mud * .85); else if (r == 0) c = mix(c, vec3(.2,.13,.08), mud * .6);
        c *= 1. - uWet * .22; gRough = mix(gRough, .28, uWet * .55);
        diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', `
      { // folds in the cloth
        int r = int(vReg + .5);
        if (r == 1 || r == 2) { vec3 q = vRest * vec3(16., 9., 16.); float e = .02;
          float a = n3(q + n3(q*.6)*2.); vec3 g = vec3(n3(q+vec3(e*16.,0,0) + n3(q*.6)*2.) - a, n3(q+vec3(0,e*9.,0) + n3(q*.6)*2.) - a, n3(q+vec3(0,0,e*16.) + n3(q*.6)*2.) - a);
          normal = normalize(normal - (viewMatrix * vec4(g, 0.)).xyz * .9); } }`);
  };
  m.customProgramCacheKey = () => 'player-v6';
  return m;
}
