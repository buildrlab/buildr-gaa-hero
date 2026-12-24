import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Animator, Motion, type PoseIn } from '../src/render/anim';
import { BONE as B } from '../src/render/body';

const buf = readFileSync('src/assets/motion.bin'), head = JSON.parse(readFileSync('src/assets/motion.json', 'utf8')), people = JSON.parse(readFileSync('src/assets/people.json', 'utf8'));
const M = new Motion(head, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer), J = new Float32Array(people.joints.flat()), dt = 1 / 60;
const still: PoseIn = { x: 0, z: 0, y: 0, vx: 0, vz: 0, face: 0, act: 0, t: 0, carry: 0, ct: 0, dir: 0, stam: 1, own: false, ball: { x: 40, y: 0, z: 0 }, look: null, hurl: false, guard: false, excited: 0, ax: 0, az: 0 };
/** Runs a man at a steady speed, `deg` away from where his chest faces. Gives the mean speed of a ball of the foot that is on the grass, and the lowest it goes. */
function run(v: number, deg: number) {
  const a = new Animator(M, J, people.parent, { boneMatrices: new Float32Array(24 * 16), update() { /* no picture */ } } as never), c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); let was: number[][] | null = null, sum = 0, n = 0, low = 9;
  for (let i = 0; i < 420; i++) { a.update({ ...still, x: c * v * i * dt, z: s * v * i * dt, vx: c * v, vz: s * v }, dt); const now = [B.toeL, B.toeR].map(t => [a.p[t * 3], a.p[t * 3 + 1], a.p[t * 3 + 2]]); if (i > 120 && was) now.forEach((q, k) => { const p = was![k]; low = Math.min(low, q[1]); if (q[1] < .045 && p[1] < .045) { sum += Math.hypot(q[0] - p[0], q[2] - p[2]) / dt; n++; } }); was = now; }
  return { slide: sum / Math.max(1, n), n, low };
}
it('keeps a planted foot where it landed, whichever way a man runs', () => {
  for (const [v, deg] of [[1.4, 0], [3.5, 0], [5.5, 0], [8.5, 0], [2.5, 45], [2.5, 90], [2.5, -90], [2.5, 180]]) { const r = run(v, deg), at = `${v} m/s at ${deg}°`; expect(r.n, at).toBeGreaterThan(40); expect(r.slide, at).toBeLessThan(.4); expect(r.low, at).toBeGreaterThan(.01); }
});
it('stands on the grass, not in it', () => { expect(run(0, 0).low).toBeGreaterThan(.02); });
