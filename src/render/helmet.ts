// A hurling helmet: a shell with a raised spine, slots for air, a short peak and a wire faceguard. One mesh, so that thirty of them cost thirty draws.
import * as THREE from 'three';

const HUES = [0xffffff, 0x1b2f63, 0xc8232c, 0x14713d, 0x111317, 0xf0b41c], made = new Map<number, THREE.BufferGeometry>();
const ease = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** A wire along a curve. */
function wire(at: (k: number) => [number, number, number], n: number, r: number, P: number[], C: number[], I: number[], c: THREE.Color) {
  const base = P.length / 3, a = new THREE.Vector3(), b = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const k = i / n, p = at(k); a.set(...at(Math.max(0, k - .02))); b.set(...at(Math.min(1, k + .02))).sub(a).normalize(); u.set(0, 1, 0); if (Math.abs(b.y) > .8) u.set(1, 0, 0); u.cross(b).normalize(); v.crossVectors(b, u); for (let q = 0; q < 5; q++) { const e = q / 5 * Math.PI * 2, x = Math.cos(e) * r, y = Math.sin(e) * r; P.push(p[0] + u.x * x + v.x * y, p[1] + u.y * x + v.y * y, p[2] + u.z * x + v.z * y); C.push(c.r, c.g, c.b); } }
  for (let i = 0; i < n; i++) for (let q = 0; q < 5; q++) { const A = base + i * 5 + q, B = base + i * 5 + (q + 1) % 5; I.push(A, B, A + 5, B, B + 5, A + 5); }
}
/** Across the face at height y, from one ear to the other. */
const bar = (y: number, k: number): [number, number, number] => { const e = (k - .5) * Math.PI * .98, low = ease(-.03, -.13, y); return [Math.sin(e) * (.104 - .012 * low), y, .018 + Math.cos(e) * (.128 - .016 * low)]; };

function build(hue: number): THREE.BufferGeometry {
  const P: number[] = [], C: number[] = [], I: number[] = [], N = 56, M = 20, col = new THREE.Color(hue), dark = new THREE.Color(0x15171a), trim = new THREE.Color(hue).lerp(dark, .55), c = new THREE.Color();
  /** The skin of the shell: f is the way round, 0 straight ahead, and t goes from the crown to the rim. */
  const skin = (f: number, t: number, out = 0): [number, number, number, number] => {
    const front = Math.cos(f), rim = Math.PI * (.5 + .13 * ease(.35, -.2, front) + .03 * ease(.2, -.9, front) - .06 * ease(.55, .95, front)), th = t * rim, x0 = Math.sin(th) * Math.sin(f), peak = ease(.62, .9, front) * ease(.84, 1, t);
    const r = 1 + (th > .05 ? .055 * (1 - ease(.17, .25, Math.abs(x0))) * ease(1, .86, t) : 0) + .13 * peak + .02 * ease(.93, 1, t) * (1 - peak) + out; return [Math.sin(th) * Math.sin(f) * .108 * r, Math.cos(th) * .124 * r + .012 * peak, Math.sin(th) * front * .134 * r, peak];
  };
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const [x, y, z, peak] = skin(i / N * Math.PI * 2 - Math.PI, j / M); P.push(x, y, z); c.copy(j / M > .94 && peak < .3 ? trim : col); C.push(c.r, c.g, c.b); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  // slots for air, three on each side of the spine and one over each ear, laid on the skin
  const slot = (x: number, y: number, z: number, len: number, wide: number, up: boolean) => {
    const base = P.length / 3, K = 10; for (let k = 0; k <= K; k++) { const e = k / K * 2 - 1, w = wide * Math.sqrt(Math.max(0, 1 - e * e * e * e)); for (const q of [-1, 1]) { const X = x + (up ? q * w : q * w), Y = y + (up ? e * len : 0), Z = z + (up ? 0 : e * len); const f = Math.atan2(X / .108, Z / .134), front = Math.cos(f), rim = Math.PI * (.5 + .13 * ease(.35, -.2, front) + .03 * ease(.2, -.9, front) - .06 * ease(.55, .95, front)), h = Math.hypot(X / .108, Z / .134), th = up ? Math.acos(Math.max(-1, Math.min(1, Y / .124))) : Math.asin(Math.min(1, h)); P.push(...skin(up ? f + q * w / .13 : f, Math.min(1, th / rim), .012).slice(0, 3)); C.push(dark.r, dark.g, dark.b); } }
    for (let k = 0; k < K; k++) { const A = base + k * 2; I.push(A, A + 1, A + 2, A + 1, A + 3, A + 2); }
  };
  for (const s of [-1, 1]) { for (const z of [.052, .002, -.048]) slot(s * .047, 0, z, .018, .0055, false); slot(s * .108, .004, -.004, .017, .006, true); }
  const steel = new THREE.Color(0xa9b0b6); for (const y of [-.024, -.054, -.086, -.118]) wire(k => bar(y, k), 16, y < -.11 ? .0036 : .0027, P, C, I, steel);
  for (const k of [.2, .35, .5, .65, .8]) wire(q => bar(.004 - q * .122, k), 5, .0027, P, C, I, steel);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** `n` picks the colour. The shapes are shared by everybody who wears that colour. */
export function helmet(n: number, dress: (m: THREE.MeshStandardMaterial) => THREE.Material): THREE.Group {
  const hue = HUES[n % HUES.length], G = made.get(hue) ?? build(hue); made.set(hue, G); const g = new THREE.Group(); g.add(new THREE.Mesh(G, dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .05, side: THREE.DoubleSide })))); g.name = 'helm'; return g;
}
