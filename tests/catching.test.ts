// A man sees a pass coming: his chest opens to it and his hands go out to meet it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom';
import { Animator, Motion, type PoseIn } from '../src/render/anim'; import { BONE as B } from '../src/render/body';

describe('taking a pass', () => {
  for (const [code, home, away] of [['football', 'kerry', 'mayo'], ['rules', 'ireland', 'australia']] as const) it(`turns his chest to it in ${code}`, () => {
    enlistAll(); const off: number[] = []; for (let k = 1; k < 4; k++) { const m = startMatch({ code, home, away, seed: k, halfSecs: 240, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]);
      for (let g = 0; g < 6e4 && m.phase !== 'full'; g++) { const had = m.owner, to = m.intended, b = { ...m.ball }; m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') { m.resume(); continue; } if (had >= 0 || m.owner < 0 || m.owner !== to || m.phase !== 'play' || b.y > 2 || Math.hypot(b.vx, b.vz) < 3) continue; const d = m.pl[to].face - Math.atan2(-b.vz, -b.vx); off.push(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 57.3); } }
    off.sort((a, b) => a - b); expect(off.length).toBeGreaterThan(40); expect(off[off.length >> 1]).toBeLessThan(42); }, 240000);
  it('puts his hands out for it, one of them in hurling, and not for a ball that is going by', () => {
    const real = Math.random; Math.random = () => .3; /* where in his stride he starts */ try { const buf = readFileSync('src/assets/motion.bin'), M = new Motion(JSON.parse(readFileSync('src/assets/motion.json', 'utf8')), buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer), people = JSON.parse(readFileSync('src/assets/people.json', 'utf8')), J = new Float32Array(people.joints.flat()), dt = 1 / 60;
    for (const [hurl, y] of [[false, 1.2], [false, 1.8], [true, 1.3]] as const) for (const comes of [true, false]) {
      const a = new Animator(M, J, people.parent, { boneMatrices: new Float32Array(24 * 16), update() { /* no picture */ } } as never), T = 100; const gap = (h: number, x: number) => Math.hypot(a.p[h * 3] - x, a.p[h * 3 + 1] - y, a.p[h * 3 + 2]);
      for (let i = 0; i <= T; i++) { const t = (T - i) * dt, x = 4 * i * dt, bx = 4 * T * dt + .45 + 12 * t; a.update({ x, z: 0, y: 0, vx: 4, vz: 0, face: 0, act: 0, t: 0, carry: 0, ct: 0, dir: 0, stam: 1, own: false, ball: { x: bx, y, z: 0 }, look: null, hurl, guard: false, excited: 0, ax: 0, az: 0, comes: comes && t < .5 ? { x: .45, y, z: 0, t } : undefined } as PoseIn, dt); }
      const at = 4 * T * dt + .45, near = gap(B.handL, at); if (comes) { expect(near).toBeLessThan(.32); if (!hurl) expect(gap(B.handR, at)).toBeLessThan(.32); } else if (!hurl) expect(near).toBeGreaterThan(.35);
    } } finally { Math.random = real; } });
});
