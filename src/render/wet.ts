// What a wet pitch throws up: water off the boots, the ball and a man going to ground, and the drops landing in the grass.
import * as THREE from 'three';
import { Rng } from '../sim/rng';

const N = 2600, LIFE = .55;

/** Drops of water and flecks of mud, thrown up where something hits wet ground. The oldest make way for the newest. */
export class Spray {
  mesh: THREE.Mesh; private at: THREE.InstancedBufferAttribute; private go: THREE.InstancedBufferAttribute; private u = { uT: { value: 0 }, uL: { value: 1 } }; private n = 0; private r = new Rng(9); private down: boolean[] = [];
  constructor(light: number) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.instanceCount = N;
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-99), 4); this.go = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const a of [this.at, this.go]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('at', this.at); g.setAttribute('go', this.go); this.u.uL.value = light;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `attribute vec4 at, go; uniform float uT; varying vec2 vU; varying float vA, vM; void main(){ float t = uT - at.w, k = t / ${LIFE}; vM = step(0., go.w); vec3 v = go.xyz - vec3(0., 9.8 * t, 0.), p = at.xyz + go.xyz * t - vec3(0., 4.9 * t * t, 0.);
        vA = step(0., t) * step(k, 1.) * (1. - k * k) * step(0., p.y); vec4 e = viewMatrix * vec4(p, 1.); vec2 d = (viewMatrix * vec4(v, 0.)).xy; float l = length(d); d = l > .01 ? d / l : vec2(0., 1.); float s = abs(go.w) * (1. + .5 * k); /* a drop is drawn out along the way it is going */
        e.xy += (d * position.y * (1. + min(l, 6.) * .8) + vec2(d.y, -d.x) * position.x) * s * step(.001, vA); vU = position.xy * 2.; gl_Position = projectionMatrix * e; }`,
      fragmentShader: 'varying vec2 vU; varying float vA, vM; uniform float uL; void main(){ float a = smoothstep(1., .2, length(vU)) * vA; if (a < .01) discard; gl_FragColor = vec4(mix(vec3(.55, .61, .65) * uL, vec3(.075, .06, .035) * uL, 1. - vM), a * mix(.5, .9, 1. - vM)); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  /** Throw up `n` drops at a spot, carried along by vx, vz, as hard as `up`. */
  burst(x: number, y: number, z: number, vx: number, vz: number, up: number, n: number) {
    const r = this.r; for (let i = 0; i < n; i++) { const k = this.n++ % N, a = r.range(0, 6.283), o = r.range(.2, 1) * up * .55, mud = r.range(0, 1) < .3; this.at.setXYZW(k, x + Math.cos(a) * .06, y + .02, z + Math.sin(a) * .06, this.u.uT.value); this.go.setXYZW(k, vx + Math.cos(a) * o, r.range(.35, 1) * up, vz + Math.sin(a) * o, (mud ? -1 : 1) * r.range(.005, mud ? .013 : .017)); }
    this.at.needsUpdate = this.go.needsUpdate = true;
  }
  /** A boot coming down. `id` tells one foot from another; the splash is made once, as it lands. */
  foot(id: number, x: number, y: number, z: number, vx: number, vz: number, sp: number) { const on = y < .115; if (on && !this.down[id] && sp > 2.4) this.burst(x, 0, z, vx * .32, vz * .32, 1 + sp * .22, sp > 5 ? 26 : 12); this.down[id] = on; }
  update(dt: number) { this.u.uT.value += dt; }
}

/** Raindrops breaking on the grass round the spot the camera looks at. */
export function splashes(count: number, light: number) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); q.translate(0, .5, 0); g.index = q.index; g.attributes.position = q.attributes.position; const r = new Rng(12), o = new Float32Array(count * 4); for (let i = 0; i < count; i++) o.set([r.range(0, 1), r.range(0, 1), r.range(0, 1), r.range(.7, 1.3)], i * 4); g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = count;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector4(0, 0, 20, 1) }, uL: { value: light } },
    vertexShader: `attribute vec4 o; uniform float uT; uniform vec4 uC; varying vec2 vU; varying float vK, vA; void main(){ float t = uT * 2.6 * o.w + o.z * 7., n = floor(t); vK = fract(t); vec2 p = fract(o.xy + vec2(.618, .377) * n + fract(sin(n * 12.9898 + o.z * 78.233) * 43758.5)) - .5; p = uC.xy + (fract(p - uC.xy / uC.z + .5) - .5) * uC.z; vA = smoothstep(.5, .4, length(p - uC.xy) / uC.z);
      vec4 e = viewMatrix * vec4(p.x, .012, p.y, 1.); e.xy += vec2(position.x * (.016 + .026 * vK), position.y * (.014 + .026 * vK)) * uC.w; vU = vec2(position.x * 2., position.y); gl_Position = projectionMatrix * e; }`,
    fragmentShader: 'varying vec2 vU; varying float vK, vA; uniform float uL; void main(){ float y = vU.y, x = abs(vU.x), rim = smoothstep(.34, .0, abs(x - (.25 + .6 * y))) * (1. - y) + smoothstep(.22, 0., length(vec2(x, y - .85 * sin(vK * 3.14)))); gl_FragColor = vec4(vec3(.8, .86, .9) * uL, rim * (1. - vK) * .42 * vA); }' })); m.frustumCulled = false; m.renderOrder = 2; return m;
}
