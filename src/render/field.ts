// The playing field: mown grass with every line drawn exactly from the rule book, goals, nets, flags, sky and the land beyond.
import * as THREE from 'three';
import type { Ground } from '../data/grounds';
import { AFL, BEHIND, GOAL, PITCH, STAGE, reach } from '../sim/pitch';
import { Rng } from '../sim/rng';
import { sunlit, type SunShade } from './light';

/** The colour of the turf at a point, lines and wear included. The ground and the blades of grass near the camera share it. */
const TURF = `
      uniform float uMow, uWetG; float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ return n2(p)*.5 + n2(p*2.03)*.25 + n2(p*4.1)*.125 + n2(p*8.3)*.0625; }
      float ln(float d, float fw){ return 1. - smoothstep(.045 - fw * .3, .045 + fw * .9, abs(d)); }
      float bx(float v, float a, float fw){ return smoothstep(a + fw, a, abs(v)); }
      vec3 turf(vec2 p, float fw, float detail) {
        float HL = ${PITCH.hl.toFixed(1)}, HW = ${PITCH.hw.toFixed(1)}; float nearK = detail * (1. - smoothstep(.01, .09, fw)), midK = 1. - smoothstep(.05, .45, fw);
        float big = fb(p * .055 + uSeed), mid = fb(p * .5 + uSeed * 3.), fine = n2(p * 21.), blade = n2(p * vec2(95., 60.));
        vec3 a = vec3(.092,.176,.030), b = vec3(.142,.238,.046); vec3 c = mix(a, b, .28 + big * .62); c = mix(c, c * vec3(1.22,1.1,.75), smoothstep(.45,.75,mid) * .3);
        float stripe = smoothstep(-.02,.02, sin(p.x * 3.14159265 / 6.5)); float cross2 = smoothstep(-.03,.03, sin(p.y * 3.14159265 / 8.8)); float inP = step(abs(p.x), HL + 2.) * step(abs(p.y), HW + 2.); c *= mix(1., mix(1. - uMow, 1. + uMow, stripe) * mix(1. - uMow * .22, 1. + uMow * .22, cross2), inP);
        c *= mix(1., .8 + .4 * fine, midK * .4); c *= mix(1., .55 + .9 * blade, nearK * .75); c *= mix(1., .5 + n2(p * vec2(310., 230.)), nearK * .6 * (1. - smoothstep(.003, .009, fw)));
        float ax = HL - abs(p.x); float wear = smoothstep(9., 0., length(vec2(ax - 3., p.y))) * .55 + smoothstep(6., 0., length(p)) * .3 + smoothstep(3., 0., abs(ax - 20.)) * smoothstep(4., 0., abs(p.y)) * .3; c = mix(c, mix(vec3(.21,.165,.085), vec3(.095,.072,.04), uWetG), clamp(wear * (1. + uWetG * .6) * smoothstep(.25,.7,mid + fine * .25 + uWetG * .12), 0., .6 + uWetG * .2) * inP);
        // lines
        float L = 0.; float iz = bx(p.y, HW, fw), ix = bx(p.x, HL, fw); L = max(L, ln(abs(p.x) - HL, fw) * iz); L = max(L, ln(abs(p.y) - HW, fw) * ix); L = max(L, ln(ax - 13., fw) * iz); L = max(L, ln(ax - 20., fw) * iz); L = max(L, ln(ax - 45., fw) * iz); if (uHurl > .5) L = max(L, ln(ax - 65., fw) * iz);
        L = max(L, ln(p.x, fw) * smoothstep(5. + fw, 5., abs(p.y)));
        L = max(L, ln(ax - 4.5, fw) * bx(p.y, 7., fw)); L = max(L, ln(abs(p.y) - 7., fw) * step(ax, 4.5) * step(0., ax)); L = max(L, ln(ax - 13., fw) * bx(p.y, 9.5, fw)); L = max(L, ln(abs(p.y) - 9.5, fw) * step(ax, 13.) * step(0., ax));
        float dg = length(vec2(ax, p.y)); if (uHurl < .2) L = max(L, ln(dg - 40., fw) * step(uHurl > .05 ? 0. : 20., ax)); float dd = length(vec2(ax - 20., p.y)); L = max(L, ln(dd - 13., fw) * step(20., ax)); if (uHurl < .5) L = max(L, (1. - smoothstep(.1, .1 + fw, length(vec2(ax - 11., p.y)))));
        float worn = mix(1., .62 + .5 * fine, midK); c = mix(c, vec3(.86,.88,.84), clamp(L * worn, 0., 1.) * .93);
        return c;
      }`;

/** The same for Aussie rules. Every oval is a different size: uOval is half its length, half its width, and half the length it would have if it ran on behind the posts. */
const lines2 = `
        vec2 ab = vec2(uOval.z, uOval.y); float e1 = length(p / ab), e2 = length(p / (ab * ab)), edge = e2 > 1e-5 ? (e1 - 1.) * e1 / e2 : -50.; /* metres outside the boundary line */
        float ax = uOval.x - abs(p.x), az = abs(p.y), L = ln(edge, fw) * step(-.05, ax); L = max(L, ln(ax, fw) * bx(p.y, ${AFL.behind.toFixed(1)}, fw)); L = max(L, ln(edge - ${AFL.outer.toFixed(1)}, fw) * step(.45, fract(atan(p.y, p.x) * 31.8)) * step(14., az) * .9);
        float dg = length(vec2(ax, p.y)); L = max(L, ln(dg - ${AFL.arc.toFixed(1)}, fw) * step(edge, 0.));
        L = max(L, ln(ax - ${AFL.square.toFixed(1)}, fw) * bx(p.y, ${AFL.goal.toFixed(1)}, fw)); L = max(L, ln(az - ${AFL.goal.toFixed(1)}, fw) * step(ax, ${AFL.square.toFixed(1)}) * step(0., ax));
        vec2 q = abs(p); L = max(L, ln(max(q.x, q.y) - ${AFL.centre.toFixed(1)}, fw)); float mid2 = length(p); L = max(L, ln(mid2 - ${AFL.ring.toFixed(1)}, fw)); L = max(L, ln(mid2 - ${AFL.outer.toFixed(1)}, fw)); L = max(L, ln(p.x, fw) * smoothstep(${AFL.outer.toFixed(1)} + fw, ${AFL.outer.toFixed(1)}, az));`;
const OVAL = 'uniform vec3 uOval;' + TURF.replace(/float HL = [^;]*;/, '').replace(/float inP = [^;]*;/, 'float inP = 1. - smoothstep(1., 1.03, length(p / vec2(uOval.z + 5., uOval.y + 5.)));').replace('float ax = HL - abs(p.x); float wear', 'float ax0 = uOval.x - abs(p.x); float wear').replace('vec2(ax - 3., p.y)', 'vec2(ax0 - 3., p.y)').replace('smoothstep(3., 0., abs(ax - 20.)) * smoothstep(4., 0., abs(p.y)) * .3', '0.')
  .replace(/float L = 0\.;[^]*?(?=float worn)/, lines2 + '\n        ');
const turfFor = (lines: number) => (lines === LINED.afl ? OVAL : TURF);
const ovalNow = () => ({ uOval: { value: new THREE.Vector3(STAGE.hl, STAGE.hw, STAGE.oval ? reach(STAGE) : STAGE.hl) } });

/** Which lines are painted for each game. */
export const LINED = { football: 0, /** football with the arc run out to the end line */ trial: .1, rules: .4, hurling: 1, afl: 2 } as const;
export function grassMaterial(lines: number, wet: number, seed: number, shade: SunShade | null = null) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 - wet * .35 }); const u = { /** Whose lines: 0 football, .4 compromise rules, 1 hurling. */ uHurl: { value: lines }, uWetG: { value: wet }, uSeed: { value: seed % 10 }, uAim: { value: new THREE.Vector4(0, 0, 0, 0) }, uAimC: { value: new THREE.Color(1, 1, 1) }, uArcHi: { value: new THREE.Vector2(0, 0) }, uTg: { value: 0 }, uMow: { value: .1 }, uSheen: { value: new THREE.Color(0, 0, 0) }, ...ovalNow() }; m.userData.u = u; m.customProgramCacheKey = () => (lines === LINED.afl ? 'turf-oval' : 'turf') + (shade ? 's' : '');
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = vec2(position.x, position.z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vP; uniform float uHurl, uSeed, uTg; uniform vec3 uSheen; uniform vec4 uAim; uniform vec3 uAimC; uniform vec2 uArcHi; float gR;
${turfFor(lines)}`)
      .replace('#include <map_fragment>', `{
        vec2 p = vP; float HL = ${PITCH.hl.toFixed(1)}, fw = max(fwidth(p.x), fwidth(p.y)); vec3 c = turf(p, fw, 1.); float mid = fb(p * .5 + uSeed * 3.);
        // the arc glows when a two-pointer is on, and an aiming ring shows where to stand or who gets the pass
        if (uArcHi.x > 0.) { float e = HL - p.x * uArcHi.y; float r = length(vec2(e, p.y)); c += vec3(1.,.55,.1) * (1. - smoothstep(0., .5, abs(r - 40.))) * step(uHurl > .05 ? 0. : 20., e) * .55 * uArcHi.x * (.7 + .3 * sin(uTg * 5. + p.y * .4)); }
        if (uAim.z > 0.) { float r = length(p - uAim.xy); float ring = (1. - smoothstep(.0, .09 + fw, abs(r - uAim.z))) + .25 * (1. - smoothstep(0., uAim.z, r)); c = mix(c, uAimC, clamp(ring, 0., 1.) * uAim.w); }
        c *= 1. - uWetG * .3; gR = mix(.95, .62, uWetG * smoothstep(.3,.7,mid)); diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;')
      // water lying in the grass gives back the sky, more the flatter you look along it, and in patches where it gathers
      .replace('#include <opaque_fragment>', '{ float up = abs(dot(normalize(vViewPosition), (viewMatrix * vec4(0., 1., 0., 0.)).xyz)), lie = smoothstep(.3, .72, fb(vP * .16 + uSeed) + .25 * fb(vP * .9)); outgoingLight += uSheen * pow(1. - up, 4.) * (.35 + .75 * lie) * (.75 + .5 * n2(vP * 26.)); }\n#include <opaque_fragment>')
      .replace('#include <normal_fragment_maps>', '{ float fw3 = fwidth(vP.x); float k = 1. - smoothstep(.01, .12, fw3); vec2 q = vP * 40.; vec3 g = vec3(n2(q) - .5, 0., n2(q + 17.) - .5); normal = normalize(normal + (viewMatrix * vec4(g, 0.)).xyz * .7 * k); }'); sunlit(s, shade); };
  return m;
}

/** Blades of grass standing round the camera when it is down near the pitch. One patch, wrapped so that it always lies ahead of the camera. */
export class Blades {
  mesh: THREE.Mesh; u = { uC: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector3() }, uT: { value: 0 }, uHurl: { value: 0 }, uSeed: { value: 0 }, uWetG: { value: 0 }, uMow: { value: .1 }, ...ovalNow() };
  constructor(lines: number, wet: number, seed: number, shade: SunShade | null, n = 52000, size = 13) {
    const pos = new Float32Array(n * 9), root = new Float32Array(n * 9), r = (k: number) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < n; i++) { const x = r(i) * size, z = r(i + .37) * size, a = r(i + .71) * Math.PI, w = .0035 + r(i + .13) * .004, h = .02 + r(i + .53) * .026, lx = (r(i + .91) - .5) * .03, lz = (r(i + .29) - .5) * .03, c = Math.cos(a) * w, s = Math.sin(a) * w; pos.set([-c, 0, -s, c, 0, s, lx, h, lz], i * 9); for (let k = 0; k < 3; k++) root.set([x, z, k === 2 ? 1 : 0], i * 9 + k * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('root', new THREE.BufferAttribute(root, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 9).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    this.u.uHurl.value = lines; this.u.uSeed.value = seed % 10; this.u.uWetG.value = wet; const m = new THREE.MeshStandardMaterial({ roughness: .9 - wet * .3, side: THREE.DoubleSide }); m.customProgramCacheKey = () => (lines === LINED.afl ? 'blades-oval' : 'blades') + size + (shade ? 's' : '');
    m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 root; uniform vec2 uC; uniform vec3 uEye; uniform float uT, uHurl, uSeed; centroid varying vec3 vTurf; /* taken inside the blade: one thinner than a pixel came out black or white */\n${turfFor(lines)}`).replace('#include <begin_vertex>', `
        vec2 at = uC + mod(root.xy - uC, ${size.toFixed(1)}) - ${(size / 2).toFixed(1)}; float far = distance(vec3(at.x, 0., at.y), uEye), up = 1. - smoothstep(5., 10.5, far); up *= 1. - smoothstep(.72, 1., length(at - uC) / ${(size / 2).toFixed(1)});
        vec3 transformed = position * vec3(1. + far * .14, up * (.75 + .5 * n2(at * 1.7)), 1. + far * .14); transformed.xz += at + root.z * .006 * vec2(sin(uT * 2.1 + at.x * 3.), cos(uT * 1.7 + at.y * 3.)); if (up < .02) transformed.y = -1.;
        vTurf = turf(at, .02, 0.) * mix(.66, 1.1 + .45 * h2(root.xy), root.z);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\ncentroid varying vec3 vTurf;').replace('#include <map_fragment>', 'diffuseColor.rgb = vTurf;').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); sunlit(s, shade); };
    this.mesh = new THREE.Mesh(g, m); this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  /** Follow the camera, and stay away while it is too high to see them. */
  update(cam: THREE.PerspectiveCamera, dt: number) {
    const e = cam.position; this.mesh.visible = e.y < 6; if (!this.mesh.visible) return; this.u.uT.value += dt; this.u.uEye.value.copy(e); const d = cam.getWorldDirection(new THREE.Vector3()), l = Math.hypot(d.x, d.z) || 1; this.u.uC.value.set(e.x + d.x / l * 5.8, e.z + d.z / l * 5.8);
  }
}

export class Field {
  group = new THREE.Group(); grass: THREE.MeshStandardMaterial; nets: THREE.ShaderMaterial[] = []; flagU = { uT: { value: 0 }, uW: { value: 1 } };
  constructor(lines: number, wet: number, seed: number, shade: SunShade | null = null) {
    this.grass = grassMaterial(lines, wet, seed, shade); const g = STAGE.oval ? new THREE.PlaneGeometry(STAGE.hl * 2 + 30, STAGE.hw * 2 + 30, 24, 20) : new THREE.PlaneGeometry(190, 130, 24, 16); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, this.grass); m.receiveShadow = true; this.group.add(m); const white = new THREE.MeshStandardMaterial({ color: 0xf4f5f3, roughness: .35 }); if (lines === LINED.afl) { this.tallPosts(white); return; }
    for (const s of [-1, 1]) { const x = PITCH.hl * s; for (const e of [-1, 1]) { const z = e * (GOAL.half + GOAL.postR), p = new THREE.Mesh(new THREE.CylinderGeometry(.05, GOAL.postR, GOAL.post, 14), white); p.position.set(x, GOAL.post / 2, z); p.castShadow = true; this.group.add(p); const pad = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .5, 12), new THREE.MeshLambertMaterial({ color: 0xffffff })); pad.position.set(x, .25, z); this.group.add(pad); const st = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.3, 8), white); st.position.set(x + s * 1.75, 1.05, z); this.group.add(st); }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(GOAL.postR, GOAL.postR, GOAL.half * 2 + .2, 12), white); bar.rotation.x = Math.PI / 2; bar.position.set(x, GOAL.bar + GOAL.postR, 0); bar.castShadow = true; this.group.add(bar); this.net(s, x); this.backNet(s, x); }
    if (lines === LINED.rules) for (const s of [-1, 1]) for (const e of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.045, BEHIND.r, BEHIND.post, 14), white); p.position.set(PITCH.hl * s, BEHIND.post / 2, e * BEHIND.z); p.castShadow = true; this.group.add(p); /* padded to above head height, for men land hard against them, with a cap on top */ const pad = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, 2.1, 20), new THREE.MeshLambertMaterial({ color: 0xf1f3f0 })); pad.position.set(PITCH.hl * s, 1.05, e * BEHIND.z); pad.castShadow = true; this.group.add(pad);
      for (const y of [.35, 1.05, 1.75]) { const strap = new THREE.Mesh(new THREE.CylinderGeometry(.143, .143, .035, 20, 1, true), new THREE.MeshLambertMaterial({ color: 0x9aa19c })); strap.position.set(PITCH.hl * s, y, e * BEHIND.z); this.group.add(strap); } const cap = new THREE.Mesh(new THREE.SphereGeometry(.047, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), white); cap.position.set(PITCH.hl * s, BEHIND.post, e * BEHIND.z); this.group.add(cap); }
    this.cornerFlags();
  }
  /** Aussie rules: two tall posts and two shorter ones at each end, all of them padded, with nothing across the top and no net. */
  private tallPosts(white: THREE.Material) {
    const pad = new THREE.MeshLambertMaterial({ color: 0xf3f4f1 }), band = new THREE.MeshLambertMaterial({ color: 0x9aa19c }), add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, sh = false) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = sh; this.group.add(q); };
    for (const s of [-1, 1]) for (const [z, h] of [[-AFL.behind, AFL.short], [-AFL.goal, AFL.tall], [AFL.goal, AFL.tall], [AFL.behind, AFL.short]]) {
      const x = STAGE.hl * s, w = h === AFL.tall ? .27 : .22; add(new THREE.CylinderGeometry(.055, AFL.r, h, 16), white, x, h / 2, z, true); add(new THREE.SphereGeometry(.057, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), white, x, h, z);
      add(new THREE.CylinderGeometry(w - .03, w, 2.6, 24), pad, x, 1.3, z, true); add(new THREE.CylinderGeometry(.07, w - .03, .14, 24), pad, x, 2.67, z); for (const y of [.3, 1.3, 2.3]) add(new THREE.CylinderGeometry(w - .012, w - .008, .04, 24, 1, true), band, x, y, z);
    }
  }
  private net(s: number, x: number) {
    const pts: number[] = [], uv: number[] = [], ix: number[] = []; const W = GOAL.half, d = 1.7; const sheet = (a: number[], b: number[], c: number[], e: number[], nu: number, nv: number, lu: number, lv: number) => { const o = pts.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; for (let k = 0; k < 3; k++) pts.push((a[k] * (1 - u) + b[k] * u) * (1 - v) + (e[k] * (1 - u) + c[k] * u) * v); uv.push(u * lu, v * lv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = o + j * (nu + 1) + i; ix.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); } };
    const B = GOAL.bar, x1 = x + s * d, x2 = x + s * 1.15; sheet([x1, 0, -W], [x1, 0, W], [x2, B - .1, W], [x2, B - .1, -W], 20, 9, 6.5, 2.5); sheet([x2, B - .1, -W], [x2, B - .1, W], [x, B, W], [x, B, -W], 20, 4, 6.5, 1.1); for (const e of [-W, W]) sheet([x, 0, e], [x1, 0, e], [x2, B - .1, e], [x, B, e], 5, 8, 1.7, 2.5);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uHit: { value: new THREE.Vector4(0, 0, 0, 0) }, uPush: { value: new THREE.Vector4(0, 0, 9, 0) }, uT: { value: 0 }, uL: { value: 1 } }, vertexShader: `uniform vec4 uHit, uPush; uniform float uT; varying vec2 vU; void main(){ vec3 p = position; float d = distance(p, uHit.xyz); float held = smoothstep(.05, .8, abs(p.x - ${x.toFixed(2)})) * (.35 + .65 * smoothstep(0., .5, p.y)); /* tied to the posts and the bar, pegged at the foot */
        p.xz += uPush.xy * exp(-d * d * 1.5) * held; p.xz += uPush.xy * .35 * exp(-d * .9) * held; /* a pocket round the ball, and the whole sheet drawn after it */
        p.x += ${s.toFixed(1)} * sin(d * 5. - uPush.z * 13.) * smoothstep(0., .25, uPush.z - d * .09) * exp(-uPush.z * 1.5 - d * .35) * uPush.w * .2 * held; /* the shake runs out to the edges */
        p.x += sin(uT * 1.1 + p.z * 1.7 + p.y) * .018 * held; p.z += sin(uT * 1.7 + p.y * 3.) * .012; vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: `varying vec2 vU; uniform float uL; void main(){ vec2 q = vU * 9.; q = vec2(q.x + q.y, q.x - q.y) * .72; vec2 fw = fwidth(q); vec2 f = abs(fract(q) - .5); const float W = .034; /* half a cord, as a part of one hole */ vec2 c = clamp((f - .5 + W) / fw + .5, 0., 1.) * min(vec2(1.), W * 2. / fw + .25); c = mix(c, vec2(W * 2.), smoothstep(.35, .9, fw)); float a = (1. - (1. - c.x) * (1. - c.y)) * .92; gl_FragColor = vec4(vec3(.93) * uL, a); #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }); mat.fragmentShader = mat.fragmentShader.replace('a); #include', 'a);\n#include'); this.nets.push(mat); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; this.group.add(m);
  }
  /** The tall catching net behind each goal. */
  private backNet(s: number, x: number) { const poles = new THREE.MeshLambertMaterial({ color: 0x59636c }); for (const z of [-11, -3.7, 3.7, 11]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, 13, 6), poles); p.position.set(x + s * 7.4, 6.5, z); this.group.add(p); } const g = new THREE.PlaneGeometry(22, 11.5); const mat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: {}, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; void main(){ vec2 q = v * 6., fw = fwidth(q), f = abs(fract(q) - .5); float l = max(smoothstep(.46 - fw.x, .48, f.x), smoothstep(.46 - fw.y, .48, f.y)); gl_FragColor = vec4(vec3(.05,.08,.07), mix(l * .45, .09, smoothstep(.25, .8, max(fw.x, fw.y)))); }' }); const m = new THREE.Mesh(g, mat); m.position.set(x + s * 7.4, 7.1, 0); m.rotation.y = Math.PI / 2; this.group.add(m); }
  private cornerFlags() { const g = new THREE.CylinderGeometry(.018, .022, 1.5, 6), wm = new THREE.MeshLambertMaterial({ color: 0xf2f2f2 }); const fm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...this.flagU, uC: { value: new THREE.Color(0xffffff) } }, vertexShader: 'uniform float uT, uW; varying float vS; void main(){ vec3 p = position; float w = sin(p.x * 9. - uT * 9. + modelMatrix[3].x) * .07 * p.x * 2.; p.z += w; p.y -= p.x * .12; vS = .8 + w * 3.; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'varying float vS; uniform vec3 uC; void main(){ gl_FragColor = vec4(uC * vS * .9, 1.); \n#include <colorspace_fragment>\n}' }); const fg = new THREE.PlaneGeometry(.45, .32, 6, 1); fg.translate(.225, 0, 0); for (const s of [-1, 1]) for (const e of [-1, 1]) for (const l of [0, 13, 20, 45]) { const x = s * (PITCH.hl - l), z = e * (PITCH.hw + (l ? .6 : .1)); const p = new THREE.Mesh(g, wm); p.position.set(x, .75, z); const f = new THREE.Mesh(fg, fm); f.position.set(x, 1.32, z); f.rotation.y = .5; this.group.add(p, f); } }
  update(t: number, dt: number) { this.flagU.uT.value = t; (this.grass.userData.u.uTg as { value: number }).value = t; for (const n of this.nets) { n.uniforms.uT.value = t; } void dt; }
  private last = { time: 0, vx: 0, vz: 0 }; private hit = { end: 0, t: 9, a: 0, dx: 0, dz: 0 };
  /** How far a net is pushed out where the ball met it, in metres, `t` seconds after: out fast, back slowly and a little past where it hung. */
  private give(t: number) { return this.hit.a * (t < .13 ? Math.sin(t / .13 * Math.PI / 2) : Math.exp(-(t - .13) * 3.4) * Math.cos((t - .13) * 5.5)); }
  /** Follow a loose ball. When it is stopped by a net, the net bulges with it and the ball is drawn riding in the bulge. Time is the match's own, so a slow replay has a slow net. */
  touch(time: number, B: Float32Array, at: THREE.Vector3) {
    if (!this.nets.length) return; const L = this.last, H = this.hit, dt = time - L.time, s = Math.sign(B[0]), deep = Math.abs(B[0]) - PITCH.hl; L.time = time; if (dt < 0 || dt > .3) { L.vx = B[3]; L.vz = B[5]; H.t = 9; }
    const v = Math.hypot(B[3], B[5]), was = Math.hypot(L.vx, L.vz);
    if (deep > .25 && deep < GOAL.depth + .3 && B[1] < GOAL.bar && Math.abs(B[2]) < GOAL.half + .1 && was > 2.5 && v < was * .6) { H.end = s; H.t = 0; H.a = Math.min(.8, .12 + was * .028); H.dx = L.vx / was; H.dz = L.vz / was; this.nets[s < 0 ? 0 : 1].uniforms.uHit.value.set(B[0], Math.max(.25, B[1]), B[2], 1); L.vx = B[3]; L.vz = B[5]; }
    else if (v > was * .9 || v < was * .5) { L.vx = B[3]; L.vz = B[5]; }
    if (dt > 0 && dt <= .3) H.t += dt; if (H.t < 9 && H.end) { const n = this.nets[H.end < 0 ? 0 : 1].uniforms, g = this.give(H.t); n.uPush.value.set(H.dx * g, H.dz * g, H.t, H.a); if (H.t < .45 && s === H.end && deep > .25) { const k = Math.max(0, g) * (1 - H.t / .45); at.x += H.dx * k; at.z += H.dz * k; } }
  }
}

export type Weather = 'sunny' | 'cloudy' | 'rain' | 'night' | 'evening';
export const WEATHER: Record<Weather, { sun: number; sunC: string; hemi: number; skyA: string; skyB: string; ground: string; cloud: number; dir: [number, number, number]; fog: string; fogD: number; exp: number; crowd: number }> = {
  sunny: { sun: 3.3, sunC: '#fff0d8', hemi: 1.15, skyA: '#2f6fc0', skyB: '#bcd8ec', ground: '#5d6d42', cloud: .42, dir: [-.42, .54, .6], fog: '#bcd2e2', fogD: .00095, exp: 1.12, crowd: .95 },
  cloudy: { sun: 1.1, sunC: '#f3f4f6', hemi: 1.95, skyA: '#8a9aa8', skyB: '#d4dade', ground: '#66705a', cloud: .95, dir: [-.35, .8, -.4], fog: '#c4ccd2', fogD: .0013, exp: 1.05, crowd: .82 },
  rain: { sun: .8, sunC: '#dde5ee', hemi: 2.45, skyA: '#66727d', skyB: '#a7b0b7', ground: '#4e5848', cloud: 1, dir: [-.3, .85, -.3], fog: '#98a3ab', fogD: .0031, exp: 1.12, crowd: .7 },
  evening: { sun: 3.1, sunC: '#ffeacd', hemi: 1.75, skyA: '#3d5f9c', skyB: '#efc6a2', ground: '#5a6644', cloud: .55, dir: [-.86, .33, .24], fog: '#d8b9a0', fogD: .0011, exp: 1.02, crowd: .86 },
  night: { sun: 2.1, sunC: '#f1f5ff', hemi: .5, skyA: '#03050b', skyB: '#111a2a', ground: '#1f281c', cloud: .5, dir: [-.62, .62, .5], fog: '#18212f', fogD: .0021, exp: 1.12, crowd: .5 },
};
export function sky(w: Weather, seed: number) {
  const W = WEATHER[w], mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color(W.skyA) }, b: { value: new THREE.Color(W.skyB) }, sd: { value: new THREE.Vector3(...W.dir).normalize() }, sc: { value: new THREE.Color(W.sunC) }, cl: { value: W.cloud }, uT: { value: seed % 100 }, nt: { value: w === 'night' ? 1 : 0 }, ov: { value: w === 'rain' || w === 'cloudy' ? 1 : 0 } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }',
    fragmentShader: `varying vec3 d; uniform vec3 a, b, sd, sc; uniform float cl, uT, nt, ov; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ float s = 0., k = .5; for (int i = 0; i < 5; i++) { s += n(p) * k; p = p * 2.07 + 3.1; k *= .5; } return s; }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.); vec3 c = mix(b, a, pow(y, .5)); float s = max(dot(v, sd), 0.); c += sc * (pow(s, 900.) * 12. + pow(s, 8.) * .16) * (1. - ov) * (1. - nt); if (v.y > .01) { vec2 q = v.xz / (v.y + .12) * 1.5 + uT * vec2(.02, .011) + uT; float f = fb(q), f2 = fb(q + sd.xz * .16); float k = smoothstep(1. - cl * .72, 1.12 - cl * .45, f + .12) * smoothstep(.0, .16, v.y); vec3 cc = mix(vec3(1.), vec3(.56,.6,.66), clamp((f2 - .3) * 1.5, 0., 1.)); cc = mix(cc, cc * b * 1.15, .45); if (nt > .5) cc = vec3(.055,.065,.09); c = mix(c, cc * mix(1., .86, ov), k * mix(.92, .75, ov)); } if (nt > .5) c += step(.9985, h(floor(v.xz / (v.y + .3) * 260.))) * .5 * step(.1, v.y); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }); const m = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), mat); m.frustumCulled = false; m.renderOrder = -10; return m;
}

/** Fields, trees, houses, hills or city beyond the ground. */
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export function backdrop(g: Ground, night: boolean, seed: number) {
  const wide = g.oval ? 44 : 0; /* an oval and its stands take up more room, so the town starts further out */ const G = new THREE.Group(), r = new Rng(seed), col = new THREE.Color(), mtn = g.back === 'mountains' ? 1 : g.back === 'hills' ? .42 : g.back === 'coast' ? .25 : .16; const p: number[] = [], c: number[] = [], ix: number[] = []; const N = 240, R = [70, 112, 150, 210, 270, 330, 390, 450, 510, 570, 630, 700]; const rid = (a: number, j: number) => { let v = 0, w = .5; for (const f of [5, 11, 23, 47]) { v += w * (1 - Math.abs(Math.sin(a * f * .5 + ph[f % 3] + j * .35 * (f % 5 - 2)))); w *= .55; } return v; }; const ph = [r.next() * 9, r.next() * 9, r.next() * 9]; const dark = night ? .16 : 1;
  R.forEach((d, j) => { for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, k = Math.max(0, (d - 210) / 490), sea = g.sea && Math.sin(a) < -.1 ? 0 : 1; const n = .5 + .28 * Math.sin(a * 3 + ph[0]) + .2 * Math.sin(a * 7 + ph[1]) + .1 * Math.sin(a * 17 + ph[2]) + .05 * Math.sin(a * 41 + j); const h = k ** 1.7 * 150 * mtn * Math.max(0, n) * (mtn > .3 ? .55 + 1.15 * rid(a, j) : 1.6) * sea + (j > 2 ? 2 * Math.sin(a * 9 + j) * sea : 0) - .25; p.push(Math.cos(a) * d * 1.18, j < 2 ? -.12 : h, Math.sin(a) * d); const patch = r.next(); if (!sea && j > 3) col.set('#5a7f96'); else if (k > .3 && mtn > .3) col.set(patch < .3 ? '#5c5a42' : patch < .62 ? '#4d5a3a' : '#5f6648').lerp(new THREE.Color('#6d665c'), clamp01((h - 60) / 90)).lerp(new THREE.Color('#8794a4'), k * .5); else col.setHSL(.24 + patch * .05, .32, .2 + patch * .09); if (j < 3) col.set(g.back === 'city' ? '#6d7071' : '#647648'); col.multiplyScalar(dark); c.push(col.r, col.g, col.b); } });
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const o = j * (N + 1) + i; ix.push(o, o + 1, o + N + 2, o, o + N + 2, o + N + 1); } const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); gg.setIndex(ix); gg.computeVertexNormals(); const land = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); G.add(land);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(330 + wide * 2, 300 + wide * 2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: g.back === 'city' ? 0x4d5052 : 0x4f6636 })); inner.position.y = -.14; G.add(inner);
  const hN = { city: 420, town: 240, hills: 90, mountains: 60, coast: 150 }[g.back]; const house = new THREE.BufferGeometry(); { const v = [-.5, 0, -.5, .5, 0, -.5, .5, 1, -.5, -.5, 1, -.5, -.5, 0, .5, .5, 0, .5, .5, 1, .5, -.5, 1, .5, -.5, 1.5, 0, .5, 1.5, 0]; const f = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 4, 7, 3], [1, 2, 6, 5], [3, 8, 9, 2], [7, 6, 9, 8], [3, 7, 8, 8], [2, 9, 6, 6]]; const P: number[] = [], K: number[] = [], I: number[] = []; f.forEach((q, n) => { const o = P.length / 3; for (const i of q) { P.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); const e = n === 4 || n === 5 ? .32 : 1; K.push(e, e, e); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }); house.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); house.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); house.setIndex(I); house.computeVertexNormals(); }
  const hm = new THREE.InstancedMesh(house, walls(night), hN), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); for (let i = 0; i < hN; i++) { const a = r.next() * 6.283, d = r.range(128, g.back === 'city' ? 330 : 280) + wide, w = r.range(8, 16), h = r.range(5, 8.5); Q.setFromAxisAngle(Y, Math.round(a / .4) * .4 + r.next() * .3); M.compose(new THREE.Vector3(Math.cos(a) * d * 1.18, -.2, Math.sin(a) * d), Q, new THREE.Vector3(w, h, r.range(7, 10))); hm.setMatrixAt(i, M); col.setHSL(.09 + r.next() * .05, r.next() * .22, .55 + r.next() * .35).multiplyScalar(night ? .22 : .95); hm.setColorAt(i, col); } G.add(hm);
  if (g.back === 'city' || g.back === 'town') { // flat-roofed offices and flats, with windows
    const c2 = document.createElement('canvas'); c2.width = 64; c2.height = 96; const x = c2.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 96); for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) { x.fillStyle = night ? (r.chance(.4) ? '#ffe2a0' : '#1a2026') : r.chance(.3) ? '#8fa3b1' : '#5c6f7d'; x.fillRect(4 + i * 10, 5 + j * 11.5, 6, 6.5); }
    const tx = new THREE.CanvasTexture(c2); tx.colorSpace = THREE.SRGBColorSpace; const side = new THREE.MeshLambertMaterial({ map: tx, ...(night ? { emissive: 0x6a5a38, emissiveMap: tx } : {}) }), roof = new THREE.MeshLambertMaterial({ color: night ? 0x15181b : 0x7b7f82 }), box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), n = g.back === 'city' ? 70 : 9, fl = new THREE.InstancedMesh(box, [side, side, roof, roof, side, side], n);
    for (let i = 0; i < n; i++) { const a = r.next() * 6.283, d = r.range(175, 350) + wide; Q.setFromAxisAngle(Y, Math.round(a / .5) * .5); const low = g.id === 'croke' && Math.cos(a) < -.5; /* only streets of houses behind Hill 16 */ M.compose(new THREE.Vector3(Math.cos(a) * d * 1.18, -.2, Math.sin(a) * d), Q, new THREE.Vector3(r.range(16, 34), low ? r.range(6, 10) : g.back === 'city' ? r.range(13, 36) : r.range(9, 15), r.range(12, 18))); fl.setMatrixAt(i, M); col.setHSL(r.chance(.35) ? .04 : .1, r.range(.05, .3), r.range(.5, .8)).multiplyScalar(night ? .3 : 1); fl.setColorAt(i, col); } G.add(fl);
  }
  G.add(trees(g.back === 'city' ? 130 : 460, r, night, wide)); return G;
}

/** Rendered houses: windows upstairs and down, a door, and a slate roof with a chimney's worth of weathering. */
function walls(night: boolean) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vH, vHn; varying float vHs;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position; vHn = normal; vHs = fract(instanceMatrix[3].x * .123 + instanceMatrix[3].z * .377);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vH, vHn; varying float vHs;').replace('#include <color_fragment>', `#include <color_fragment>
      if (abs(vHn.y) > .2) diffuseColor.rgb = mix(vec3(.075, .08, .092), vec3(.13, .085, .065), step(.7, vHs)) * (.85 + .3 * fract(sin(floor(vH.y * 40.) * 12.9) * 437.)) * ${night ? '.3' : '1.'};
      else if (vH.y < 1.) { vec2 w = abs(vHn.z) > abs(vHn.x) ? vec2(vH.x + .5, vH.y) : vec2((vH.z + .5) * .6 + .2, vH.y); float n = 3. + floor(vHs * 2.99), cx = abs(fract(w.x * n) - .5), row = min(abs(w.y - .27), abs(w.y - .74)), door = step(abs(w.x - .5), .045) * step(w.y, .42), win = step(cx, .2) * step(row, .13), rim = step(cx, .24) * step(row, .16); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8) * ${night ? '.2' : '1.'}, rim); diffuseColor.rgb = mix(diffuseColor.rgb, ${night ? 'mix(vec3(.02), vec3(2.6, 1.7, .7), step(.55, fract(vHs * 17. + floor(w.x * n) * .37 + step(.5, w.y) * .53)))' : 'vec3(.05, .065, .08)'}, win); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .05, .05) * (.5 + vHs), door); }`);
  }; return m;
}
/** Six broadleaf trees, painted leaf by leaf on one sheet: dark underneath and inside, lighter where the crown catches the sky. */
let painted: THREE.CanvasTexture | null = null;
function treeSheet() {
  if (painted) return painted; // the drawing is kept from one ground to the next
  const W = 1536, H = 1024, S = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!, r = new Rng(12);
  for (let k = 0; k < 6; k++) {
    const X = (k % 3) * S + S / 2, Y = Math.floor(k / 3) * S + S - 6, tall = r.range(.86, 1), wide = r.range(.62, .92), top = 480 * tall, mid = top * .6; x.save(); x.beginPath(); x.rect(X - S / 2 + 3, Y - S + 9, S - 6, S - 6); x.clip(); x.lineCap = 'round';
    const limb = (ax: number, ay: number, a: number, l: number, w: number, d: number) => { const bx = ax + Math.sin(a) * l, by = ay - Math.cos(a) * l; x.strokeStyle = d > 3 ? '#4d4336' : '#3d352b'; x.lineWidth = w; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); if (d > 0) for (let q = 0; q < 2 + (d > 2 ? 1 : 0); q++) limb(bx, by, a + r.range(-.75, .75), l * r.range(.62, .84), w * .62, d - 1); }; limb(X, Y + 4, r.range(-.05, .05), top * .2, 20, 5);
    // rounded boughs, the ones at the back first
    const boughs: { x: number; y: number; z: number; r: number }[] = []; for (let q = 0; q < 62; q++) { const a = r.next() * 6.283, d = Math.sqrt(r.next()), h = Math.sin(a) * d; const y = Y - mid - h * top * .37, half = (h > 0 ? Math.sqrt(1 - h * h * .8) : 1 - .25 * h * h) * wide; boughs.push({ x: X + Math.cos(a) * d * half * 205, y, z: r.next(), r: r.range(26, 52) * (1 - .3 * d) }); } boughs.sort((a, b) => a.z - b.z);
    const hue = r.range(82, 104), sat = r.range(24, 36); for (const b of boughs) { const lift = Math.min(1, Math.max(0, (Y - b.y) / top)); for (let q = 0; q < 210; q++) { const a = r.next() * 6.283, d = Math.sqrt(r.next()) * b.r * (r.chance(.1) ? 1.25 : 1), dx = Math.cos(a) * d, dy = Math.sin(a) * d * .78, lit = .5 - dy / b.r * .55 - dx / b.r * .12, L = 7 + b.z * 7 + lift * 7 + Math.max(0, lit) * 17 + r.range(-3, 4); x.fillStyle = `hsl(${hue + r.range(-9, 9) - lit * 8} ${sat + r.range(-5, 7)}% ${L}%)`; x.beginPath(); x.ellipse(b.x + dx, b.y + dy, r.range(1.6, 4), r.range(1.1, 2.4), r.next() * 3.1, 0, 7); x.fill(); } }
    x.restore();
  }
  // the see-through parts take the leaf colour, so that no pale rim shows at a distance
  const im = x.getImageData(0, 0, W, H), D = im.data; for (let i = 0; i < D.length; i += 4) if (D[i + 3] < 40) { D[i] = 38; D[i + 1] = 48; D[i + 2] = 26; if (D[i + 3] < 1) D[i + 3] = 1; } x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return painted = t;
}
/** Trees that always turn their broad side to the camera, standing singly and in rows along the field boundaries. */
function trees(n: number, r: Rng, night: boolean, wide = 0) {
  const g = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), nm = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < 4; i++) nm.setXYZ(i, 0, 1, 0); const pick = new Float32Array(n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), col = new THREE.Color();
  const m = new THREE.MeshLambertMaterial({ map: treeSheet(), alphaTest: .32, side: THREE.DoubleSide }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pick;').replace('#include <uv_vertex>', '#include <uv_vertex>\n{ float k = mod(pick, 6.), f = step(6., pick); vMapUv = vec2((mod(k, 3.) + mix(uv.x, 1. - uv.x, f)) / 3., (1. - floor(k / 3.) + uv.y) / 2.); }')
      .replace('#include <project_vertex>', 'vec3 foot = instanceMatrix[3].xyz, sz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), 0.); vec2 to = normalize(cameraPosition.xz - foot.xz); vec4 mvPosition = viewMatrix * vec4(foot + vec3(to.y, 0., -to.x) * position.x * sz.x + vec3(0., position.y * sz.y, 0.), 1.); gl_Position = projectionMatrix * mvPosition;');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); // lit from above on both faces
  };
  const T = new THREE.InstancedMesh(g, m, n); for (let i = 0, a = 0, d = 120, run = 0; i < n; i++) { if (run-- <= 0) { a = r.next() * 6.283; d = (r.chance(.5) ? r.range(112, 138) : r.range(130, 390)) + wide; run = r.chance(.6) ? Math.floor(r.range(3, 12)) : 0; } else { a += r.range(3.5, 9) / d; d += r.range(-2.5, 2.5); } const h = r.range(7.5, 15) * (run % 4 === 3 ? .7 : 1), w = h * r.range(.92, 1.15); M.compose(new THREE.Vector3(Math.cos(a) * d * 1.18, -.4, Math.sin(a) * d), Q, new THREE.Vector3(w, h, 1)); T.setMatrixAt(i, M); pick[i] = Math.floor(r.next() * 12); col.setRGB(1, 1, 1).multiplyScalar(r.range(.8, 1.25) * (night ? .3 : 1.15)); T.setColorAt(i, col); }
  g.setAttribute('pick', new THREE.InstancedBufferAttribute(pick, 1)); T.frustumCulled = false; return T;
}
export function rainMesh(n: number, strong = 1) {
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(.005, 1); g.index = b.index; g.attributes.position = b.attributes.position; const o = new Float32Array(n * 4), r = new Rng(4); for (let i = 0; i < n; i++) o.set([r.range(0, 1), r.range(0, 1), r.range(0, 1), r.range(0, 1)], i * 4); g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
  // near drops are few and long; most are far off and fine, and together they read as a veil
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uW: { value: new THREE.Vector2(1, 1) } }, vertexShader: `attribute vec4 o; varying float vA, vY; uniform float uT; uniform vec3 uC; uniform vec2 uW; void main(){
      vec3 box = o.w < .3 ? vec3(22., 14., 22.) : vec3(64., 26., 64.); vec3 q = o.xyz * box; q.y -= uT * (8.5 + 2. * o.w); q.xz += uW * uT * .8; q = mod(q - uC + box * .5, box) - box * .5 + uC; float dd = distance(q, uC); vA = smoothstep(1.5, 6., dd) * smoothstep(box.x * .55, box.x * .38, dd) * (o.w < .3 ? .15 : .12) * (.6 + .8 * fract(o.w * 37.)) * ${strong.toFixed(1)}; vY = position.y;
      vec3 r = normalize(cross(uC - q, vec3(0., 1., 0.))); vec3 p = q + r * position.x * (1. + dd * .16) + vec3(uW.x * .09, -1., uW.y * .09) * position.y * (.26 + dd * .006); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: 'varying float vA, vY; void main(){ gl_FragColor = vec4(.78, .84, .9, vA * smoothstep(.5, .1, abs(vY))); }' })); m.frustumCulled = false; return m; }
