// Ticker tape in the winners' colours, falling over the presentation of a cup.
import * as THREE from 'three';

const N = 420, BOX = [15, 6.6, 9] as const;
export class Tape {
  private mesh: THREE.InstancedMesh; private u = { t: { value: 0 }, at: { value: new THREE.Vector3() } };
  constructor(scene: THREE.Scene, colours: string[]) {
    const g = new THREE.PlaneGeometry(.05, .16, 1, 3), seed = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; seed[i] = v - Math.floor(v); } g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.u, vertexShader: `attribute vec4 seed; uniform float t; uniform vec3 at; varying vec3 vC; varying float vL;
void main() { float fall = 1. + seed.w * .7, on = max(0., t - seed.z * 1.6), y = ${BOX[1].toFixed(1)} - on * fall; float lap = mod(y, ${BOX[1].toFixed(1)}); y = on > 0. ? lap : -5.; float a = t * (3. + seed.x * 5.) + seed.y * 6.28, b = t * (2. + seed.z * 3.);
  vec3 p = position; p.z += sin(p.y * 20. + a) * .03; p = vec3(p.x * cos(b) - p.z * sin(b), p.y * cos(a) - p.z * sin(a), p.x * sin(b) + p.y * sin(a) + p.z * cos(a));
  vec3 w = at + vec3((seed.x - .5) * ${BOX[0].toFixed(1)} + sin(t * 1.3 + seed.z * 20.) * .35, y, (seed.y - .45) * ${BOX[2].toFixed(1)} + cos(t * 1.1 + seed.w * 20.) * .3); vC = instanceColor; vL = .72 + .28 * abs(cos(a)); gl_Position = projectionMatrix * viewMatrix * vec4(w + p, 1.); }`, fragmentShader: 'varying vec3 vC; varying float vL; void main() { gl_FragColor = vec4(vC * vL, 1.); }' });
    this.mesh = new THREE.InstancedMesh(g, m, N); this.mesh.frustumCulled = false; const c = new THREE.Color(); for (let i = 0; i < N; i++) this.mesh.setColorAt(i, c.set(colours[i % colours.length])); scene.add(this.mesh);
  }
  update(x: number, z: number, t: number) { this.u.at.value.set(x, 0, z); this.u.t.value = t; }
}
