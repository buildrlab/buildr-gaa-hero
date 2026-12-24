import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Animator, Motion, type PoseIn } from '../src/render/anim';
import { BONE as B } from '../src/render/body';
import { ACT, TIMING } from '../src/sim/types';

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
it('stands still on the other foot while he strikes the ball on the run', () => {
  for (const v of [2, 3.5, 5]) { const a = new Animator(M, J, people.parent, { boneMatrices: new Float32Array(24 * 16), update() { /* no picture */ } } as never), T = TIMING[ACT.shoot]!; let was = 0; for (let i = 0; i < 60 + T.m * 60 + 6; i++) { const t = (i - 60) / 60, x = v * i * dt; a.update({ ...still, x, vx: v, act: t >= 0 ? ACT.shoot : 0, t: Math.max(0, t) }, dt); if (t > T.m - .03 && t < T.m + .08) expect(Math.abs(a.p[B.toeL * 3] - was) / dt, `${v} m/s`).toBeLessThan(.3); was = a.p[B.toeL * 3]; } }
});
it('solos with a foot that is coming forward, whatever stride he is in', () => {
  for (const v of [2, 4, 6, 8]) for (const wait of [0, 7, 14, 21, 28]) { const a = new Animator(M, J, people.parent, { boneMatrices: new Float32Array(24 * 16), update() { /* no picture */ } } as never); for (let i = 0; i <= 118 + wait; i++) { const x = v * i * dt, ct = (i - 100 - wait) / 60; a.update({ ...still, x, vx: v, own: true, carry: ct >= 0 ? 1 : 0, ct: Math.max(0, ct) }, dt); } const t = [B.toeL, B.toeR][a.tap] * 3; expect(a.p[t] - a.p[0], `${v} m/s, ${wait} frames in`).toBeGreaterThan(.4); expect(a.p[t + 1]).toBeGreaterThan(.2); }
});
it('comes out of a kick or a strike smoothly when he is stopped in the middle of it', () => {
  // The first random number is where in his stride he starts, the later ones pick between the two kicks from hand: all are tried in turn.
  const real = Math.random, over: string[] = []; let worst = 0;
  try {
    for (const [name, act, seed] of [['shot', ACT.shoot, 0], ['kick', ACT.kick, 0], ['other kick', ACT.kick, .9], ['low kick', ACT.low, 0], ['strike', ACT.strike, 0]] as const) for (let from = 0; from < 1; from += 1 / 12) for (const v of [2, 4, 6]) for (let cut = 4; cut < 45; cut += 5) {
      let n0 = 0; Math.random = () => (n0++ ? seed : from); const hurl = act === ACT.strike, a = new Animator(M, J, people.parent, { boneMatrices: new Float32Array(24 * 16), update() { /* no picture */ } } as never); let was = [0, 0];
      for (let i = 0; i < 90 + cut; i++) { const n = i - 60, on = n >= 0 && n < cut, x = v * i * dt; a.update({ ...still, hurl, x, vx: v, act: on ? act : 0, t: on ? n / 60 : 0 }, dt); const now = [B.toeL, B.toeR].map(t => a.p[t * 3] - x), far = Math.max(...now.map((q, k) => Math.abs(q - was[k]))); if (n >= cut) { worst = Math.max(worst, far); if (far > .4) over.push(`${name} at ${v} m/s from ${from.toFixed(2)} stopped after ${cut} frames: ${far.toFixed(3)}`); } was = now; }
    }
  } finally { Math.random = real; }
  expect(over).toEqual([]); expect(worst).toBeGreaterThan(.1);
});
it('wraps both arms round the man he has caught, on either side of him, and keeps his feet on the grass', () => {
  const man = () => new Animator(M, J, people.parent, { boneMatrices: new Float32Array(24 * 16), update() { /* no picture */ } } as never), c = man(), d = man();
  for (let i = 0; i < 60; i++) {
    const t = i * dt;
    c.update({ ...still, own: true, wrap: { holds: false, t, p: d.p, down: -1 } }, dt); d.update({ ...still, x: -.62, wrap: { holds: true, t, p: c.p, down: -1 } }, dt);
  }
  const s = B.spine2 * 3, side = [B.handL, B.handR].map(h => { const x = d.p[h * 3] - c.p[s], y = d.p[h * 3 + 1], z = d.p[h * 3 + 2] - c.p[s + 2]; expect(Math.hypot(x, z)).toBeLessThan(.45); expect(y).toBeGreaterThan(.6); expect(y).toBeLessThan(1.5); return z; });
  expect(side[0] * side[1]).toBeLessThan(0); for (const a of [c, d]) expect(Math.min(a.p[B.toeL * 3 + 1], a.p[B.toeR * 3 + 1])).toBeGreaterThan(.01);
});
it('bends his knees to jump and again as he lands, then stands up straight', () => {
  const a = new Animator(M, J, people.parent, { boneMatrices: new Float32Array(24 * 16), update() { /* no picture */ } } as never), h = .55, air = 2 * Math.sqrt(2 * h / 9.81), hip: number[] = [];
  for (let i = 0; i < 240; i++) { const t = (i - 60) / 60, on = t >= 0 && t < TIMING[ACT.jump].d, k = (t - .1) / air; a.update({ ...still, y: on && k > 0 && k < 1 ? 4 * h * k * (1 - k) : 0, act: on ? ACT.jump : 0, t: on ? t : 0 }, dt); hip.push(a.p[1]); expect(Math.min(a.p[B.toeL * 3 + 1], a.p[B.toeR * 3 + 1])).toBeGreaterThan(.005); }
  const up = hip[59], down = Math.round((1.1 * .1 + air) * 60) + 60; expect(Math.min(...hip.slice(60, 68))).toBeLessThan(up - .05); expect(Math.min(...hip.slice(down, down + 15))).toBeLessThan(up - .09); expect(Math.abs(hip[239] - up)).toBeLessThan(.03);
});
it('goes up for an Aussie rules mark with one knee raised, and lands on both feet', () => {
  const a = new Animator(M, J, people.parent, { boneMatrices: new Float32Array(24 * 16), update() { /* no picture */ } } as never), h = .7, air = 2 * Math.sqrt(2 * h / 9.81); let split = 0;
  for (let i = 0; i < 120; i++) { const t = i / 60, on = t < TIMING[ACT.jump].d, k = (t - .1) / air; a.update({ ...still, knee: 1, y: on && k > 0 && k < 1 ? 4 * h * k * (1 - k) : 0, act: on ? ACT.jump : 0, t: on ? t : 0 }, dt); split = Math.max(split, a.p[B.calfL * 3 + 1] - a.p[B.calfR * 3 + 1]); }
  expect(split).toBeGreaterThan(.12); expect(Math.abs(a.p[B.footL * 3 + 1] - a.p[B.footR * 3 + 1])).toBeLessThan(.06);
});
