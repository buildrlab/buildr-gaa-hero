// A man knocked over goes the way he was pushed: on to his hands from behind, on to his back from in front.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Animator, Motion, type PoseIn } from '../src/render/anim'; import { BONE as B } from '../src/render/body'; import { ACT, TIMING } from '../src/sim/types';
describe('a man knocked over', () => {
  const buf = readFileSync('src/assets/motion.bin'), M = new Motion(JSON.parse(readFileSync('src/assets/motion.json', 'utf8')), buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer), people = JSON.parse(readFileSync('src/assets/people.json', 'utf8')), J = new Float32Array(people.joints.flat()), dt = 1 / 60;
  for (const [from, ax] of [['behind', 1], ['in front', -1]] as const) it(`from ${from}`, () => {
    const a = new Animator(M, J, people.parent, { boneMatrices: new Float32Array(24 * 16), update() { /* no picture */ } } as never), D = TIMING[ACT.fall].d; let low = 9, was: number[] = [];
    for (let i = -30; i * dt < D + .4; i++) { const t = i * dt, down = t >= 0 && t < D, sp = t < 0 ? 4 : Math.max(0, 4 - t * 14); a.update({ x: 0, z: 0, y: 0, vx: sp, vz: 0, face: 0, act: down ? ACT.fall : 0, t: down ? t : 0, carry: 0, ct: 0, dir: 0, stam: 1, own: false, ball: { x: 9, y: 0, z: 9 }, look: null, hurl: false, guard: false, excited: 0, ax: down ? ax : 0, az: 0 } as PoseIn, dt);
      const head = [a.p[B.head * 3], a.p[B.head * 3 + 1], a.p[B.head * 3 + 2]]; if (t > 0 && was.length) expect(Math.hypot(head[0] - was[0], head[1] - was[1], head[2] - was[2])).toBeLessThan(.16); was = head; if (down) low = Math.min(low, head[1]);
      if (Math.abs(t - .6) < dt / 2) { const ahead = a.p[B.head * 3] - a.p[B.pelvis * 3]; if (ax > 0) expect(ahead).toBeGreaterThan(.3); else expect(ahead).toBeLessThan(-.2); } }
    expect(low).toBeLessThan(.6); expect(a.p[B.head * 3 + 1]).toBeGreaterThan(1.3); });
});
