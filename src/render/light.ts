// The stadium's own shadow: drawn once from the sun, then looked up by the grass, the players, the stands and the crowd.
import * as THREE from 'three';

/** Tone curve shared by the direct picture and the post-processed one, so that low and high quality agree. */
export const TONE = `
vec3 tvCurve(vec3 c) {
  c = max(c, 0.) * .92; float l = dot(c, vec3(.2126, .7152, .0722));
  vec3 a = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); float b = (l * (2.51 * l + .03)) / (l * (2.43 * l + .59) + .14);
  a = mix(a, c * (b / max(l, 1e-4)), .28); // part of the curve works on brightness alone, which keeps skin and jerseys from burning to neon
  return clamp(a, 0., 1.);
}`;
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\([^}]*\}/, `${TONE}\nvec3 CustomToneMapping( vec3 color ) { return tvCurve( color * toneMappingExposure ); }`);

export class SunShade {
  rt: THREE.WebGLRenderTarget; cam: THREE.OrthographicCamera;
  u = { uSSMap: { value: null as THREE.Texture | null }, uSSMat: { value: new THREE.Matrix4() }, uSSOn: { value: 0 }, uSSDir: { value: new THREE.Vector3() } }; done = false;
  /** `box`: half the width of what the shadow covers, stands and all. */
  constructor(dir: [number, number, number], public on: boolean, size: number, box = 118) {
    this.cam = new THREE.OrthographicCamera(-box, box, box, -box, 1, 420);
    const d = new THREE.Vector3(...dir).normalize(); this.u.uSSDir.value.copy(d); this.cam.position.copy(d).multiplyScalar(210); this.cam.lookAt(0, 0, 0); this.cam.updateMatrixWorld();
    const t = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter;
    this.rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: t, type: THREE.UnsignedByteType }); this.u.uSSMap.value = t;
    this.u.uSSMat.value.makeTranslation(.5, .5, .5).multiply(new THREE.Matrix4().makeScale(.5, .5, .5)).multiply(this.cam.projectionMatrix).multiply(this.cam.matrixWorldInverse);
  }
  /** Once, before the first frame: nothing in the stands moves. */
  bake(R: THREE.WebGLRenderer, shell: THREE.Mesh) {
    if (this.done) return; this.done = true; if (!this.on) { const o = R.getRenderTarget(); R.setRenderTarget(this.rt); R.clear(); R.setRenderTarget(o); return; } /* the shader still needs a real depth picture */ const old = R.getRenderTarget(), auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; const keep = shell.material, m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); shell.material = m;
    R.setRenderTarget(this.rt); R.clear(); R.render(shell, this.cam); R.setRenderTarget(old); shell.material = keep; m.dispose(); R.shadowMap.autoUpdate = auto; this.u.uSSOn.value = 1;
  }
  dispose() { this.rt.depthTexture?.dispose(); this.rt.dispose(); }
}
/** 1 in the sun, 0 where a stand is in the way. The edge is soft, because the sun is not a point. */
export const SHADE = `
  uniform highp sampler2DShadow uSSMap; uniform mat4 uSSMat; uniform float uSSOn;
  float standSun(vec3 w) { if (uSSOn < .5) return 1.; vec3 q = (uSSMat * vec4(w, 1.)).xyz; q.z -= .0011; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 1.; float e = .0011, s = texture(uSSMap, q) * 2.;
    s += texture(uSSMap, q + vec3(e, e * .4, 0.)) + texture(uSSMap, q + vec3(-e, -e * .4, 0.)) + texture(uSSMap, q + vec3(-e * .4, e, 0.)) + texture(uSSMap, q + vec3(e * .4, -e, 0.)); return s / 6.; }`;
/** Teaches one of three.js's lit materials about the stands. */
export function sunlit(s: THREE.WebGLProgramParametersWithUniforms, sh: SunShade | null) {
  if (!sh) return; Object.assign(s.uniforms, sh.u);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${SHADE}`).replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= standLit;').replace('IncidentLight directLight;', 'IncidentLight directLight; float standLit = standSun( cameraPosition - transpose( mat3( viewMatrix ) ) * vViewPosition );'));
}
const MW = 72, MH = 48, MX = 100, MZ = 72;
/** Opens the lens in the shade of a stand, as a television camera does, and closes it again in the sun. */
export class Iris {
  /** 1 where the grass is in the sun. */ map: Uint8Array | null = null; private gain = 0; private eye = new THREE.Vector3(1e6, 0, 0); private d = new THREE.Vector3();
  constructor(/** How far it opens when everything in view is in the shade. */ private most = 1.85) {}
  /** Once, after the stands have cast their shadow: which parts of the field it falls on. */
  read(R: THREE.WebGLRenderer, sh: SunShade) {
    if (!sh.on) return; const rt = new THREE.WebGLRenderTarget(MW, MH), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: sh.u, vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `precision highp float; varying vec2 v; ${SHADE} void main() { gl_FragColor = vec4(standSun(vec3(v.x * ${MX}., .9, v.y * ${MZ}.))); }`, depthTest: false }));
    q.frustumCulled = false; const s = new THREE.Scene(); s.add(q); const old = R.getRenderTarget(), tone = R.toneMapping, a = new Uint8Array(MW * MH * 4); R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(rt); R.render(s, new THREE.Camera()); R.readRenderTargetPixels(rt, 0, 0, MW, MH, a); R.setRenderTarget(old); R.toneMapping = tone;
    this.map = a.filter((_, i) => i % 4 === 0); rt.dispose(); q.geometry.dispose(); q.material.dispose();
  }
  lit(x: number, z: number) { const i = Math.floor((x / MX + 1) / 2 * MW), j = Math.floor((z / MZ + 1) / 2 * MH); return !this.map || i < 0 || j < 0 || i >= MW || j >= MH ? -1 : this.map[j * MW + i] / 255; }
  /** How much brighter to make this picture. It takes about a second to adjust, and none when the picture cuts to another camera. */
  open(cam: THREE.PerspectiveCamera, dt: number): number {
    if (!this.map) return 1; const p = cam.position, d = this.d; let sum = 0, n = 0;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { d.set(i / 2.5 - .8, j / 2.5 - .9, .5).unproject(cam).sub(p); if (d.y > -1e-4) continue; const k = (.9 - p.y) / d.y; if (k < 0) continue; const l = this.lit(p.x + d.x * k, p.z + d.z * k); if (l < 0) continue; const w = i > 0 && i < 4 && j > 0 && j < 4 ? 2 : 1; sum += l * w; n += w; }
    const L = n ? sum / n : 1, want = 1 + (this.most - 1) * Math.pow(1 - L, 1.5), cut = this.eye.distanceTo(p) > 9; this.eye.copy(p); this.gain = cut || !this.gain ? want : this.gain + (want - this.gain) * Math.min(1, dt * 1.6); return this.gain;
  }
}
/** How much open sky a place in a stand can see, 0 to 1, from the edges of the roofs and decks over it. */
export function skyAt(d: number, y: number, lips: [number, number][]) {
  let v = 1; for (const [ld, h] of lips) { if (h <= y + .2) continue; const th = Math.atan2(h - y, d - ld); v = Math.min(v, (1 - Math.cos(Math.max(0, th))) / 2); } return .17 + .83 * Math.pow(v, .75);
}
/** The same for a plain lit material. */
export const under = <T extends THREE.Material>(m: T, sh: SunShade | null): T => { m.onBeforeCompile = s => sunlit(s, sh); return m; };
