// The band that leads the two teams round before a final: a drum major, side drums and brass, in a uniform of no real band's.
import * as THREE from 'three';
import type { Kit } from '../data/teams';
import type { Animator } from './anim';
import { BONE } from './body';

interface Player { b: { mesh: THREE.SkinnedMesh; mat: THREE.Material; an: Animator }; what: 'major' | 'drum' | 'brass'; back: number; side: number; tool: THREE.Group; sticks: THREE.Mesh[]; cap: THREE.Group }
export const COAT: Kit = { a: '#16264f', b: '#b3202c', pattern: 'shoulders', shorts: '#12182b', shortsTrim: '#b3202c', socks: '#0f1114', hoop: '#0f1114', num: '#16264f', collar: '#e8c25a' };
/** Steps are taken together, to the drum: this many metres a second. */
export const PACE = 1.35;
export class Band {
  private men: Player[] = []; private G = new THREE.Group();
  constructor(scene: THREE.Scene, make: (name: string) => Player['b']) {
    const lam = (c: number) => new THREE.MeshLambertMaterial({ color: c }), brass = new THREE.MeshStandardMaterial({ color: 0xe3b34a, metalness: .75, roughness: .28, emissive: 0x3a2a08 }), white = lam(0xf4f2ea), red = lam(0xb3202c), navy = lam(0x14213f), black = lam(0x101216);
    const cyl = (r: number, h: number, m: THREE.Material, r2 = r) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, 18), m); x.castShadow = true; return x; };
    const cap = () => { const g = new THREE.Group(), t = cyl(.128, .06, navy, .112), band = cyl(.113, .03, red), peak = cyl(.1, .012, black); t.position.y = .075; band.position.y = .035; peak.position.set(0, .022, .075); peak.scale.z = .7; g.add(t, band, peak); return g; };
    const tool = (w: Player['what']) => { const g = new THREE.Group(); if (w === 'drum') { const s = cyl(.17, .2, red), h = [cyl(.178, .025, white), cyl(.178, .025, white), cyl(.168, .008, white)]; h[0].position.y = .1; h[1].position.y = -.1; h[2].position.y = .112; g.add(s, ...h); } else if (w === 'brass') { const p = cyl(.013, .46, brass), bell = cyl(.075, .13, brass, .014), body = new THREE.Mesh(new THREE.TorusGeometry(.055, .012, 8, 18), brass); p.rotation.x = Math.PI / 2; p.position.z = .23; bell.rotation.x = Math.PI / 2; bell.position.z = .5; body.scale.set(.5, 1, 2.1); body.rotation.y = Math.PI / 2; body.position.set(0, -.05, .22); g.add(p, bell, body); } else { const s = cyl(.012, 1.25, white), k = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 10), brass); s.position.y = -.1; k.position.y = .54; g.add(s, k); } return g; };
    const add = (what: Player['what'], back: number, side: number) => { const t = tool(what), c = cap(); const sticks = what === 'drum' ? [0, 1].map(() => { const s = cyl(.008, .36, white, .011); this.G.add(s); return s; }) : []; this.G.add(t, c); this.men.push({ b: make('band ' + this.men.length), what, back, side, tool: t, sticks, cap: c }); };
    add('major', 0, 0); for (const s of [-1.5, -.5, .5, 1.5]) add('drum', 2, s * 1.05); for (const s of [-1.5, -.5, .5, 1.5]) add('brass', 3.7, s * 1.05); scene.add(this.G);
  }
  /** `x` is where the drum major is; they march towards +x along `z`. `t` keeps the drums in time with the sound. */
  update(x: number, z: number, t: number, dt: number) {
    for (const [i, p] of this.men.entries()) {
      const X = x - p.back, Z = z + p.side, A = p.b.an, on = { x: X + 20, y: 7, z: Z }; A.update({ x: X, z: Z, y: 0, vx: PACE, vz: 0, face: 0, act: 0, t: 0, carry: 0, ct: 0, dir: 0, stam: 1, own: false, ball: on, look: on, hurl: false, guard: false, excited: 0, ax: 0, az: 0 }, Math.min(dt, .05));
      const H = BONE.head * 3, hx = A.p[H], hy = A.p[H + 1], hz = A.p[H + 2]; p.cap.position.set(hx + .015, hy + .068, hz); p.cap.rotation.y = Math.PI / 2;
      if (p.what === 'drum') { const y = hy - .62; p.tool.position.set(hx + .3, y, hz); p.tool.rotation.set(.12, Math.PI / 2, 0); for (const e of [0, 1]) { const up = Math.max(0, Math.sin(t * Math.PI * 4 + e * Math.PI + i * .05)), k = e ? 1 : -1; A.ik(e, hx + .1, y + .16 + .05 * up, hz + k * .2, 1); p.sticks[e].position.set(hx + .24, y + .15 + .07 * up, hz + k * .12); p.sticks[e].rotation.set(0, k * .55, -1.45 + up * .35); } }
      else if (p.what === 'brass') { p.tool.position.set(hx + .1, hy + .015, hz); p.tool.rotation.set(-.06, Math.PI / 2, 0); for (const e of [0, 1]) A.ik(e, hx + .3 + e * .05, hy - .06, hz + (e ? .05 : -.05), 1); }
      else { const y = hy - .1 + .16 * Math.sin(t * Math.PI * 2); p.tool.position.set(hx + .38, y, hz + .22); p.tool.rotation.z = -.12; A.ik(0, hx + .36, y - .12, hz + .22, 1); }
      A.write();
    }
  }
  /** They are off the field, and nothing of them is kept. */
  gone(scrap: (b: Player['b']) => void) { for (const p of this.men) scrap(p.b); this.G.removeFromParent(); this.G.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.men = []; }
}
