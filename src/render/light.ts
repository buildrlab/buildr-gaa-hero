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
/** How much open sky a place in a stand can see, 0 to 1, from the edges of the roofs and decks over it. */
export function skyAt(d: number, y: number, lips: [number, number][]) {
  let v = 1; for (const [ld, h] of lips) { if (h <= y + .2) continue; const th = Math.atan2(h - y, d - ld); v = Math.min(v, (1 - Math.cos(Math.max(0, th))) / 2); } return .17 + .83 * Math.pow(v, .75);
}
/** The same for a plain lit material. */
export const under = <T extends THREE.Material>(m: T, sh: SunShade | null): T => { m.onBeforeCompile = s => sunlit(s, sh); return m; };
