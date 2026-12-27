// The recorded movements face the way the game takes a man to face: nobody spins in the air, as he gets up, or as he strikes.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Animator, Motion } from '../src/render/anim'; import { BONE as B } from '../src/render/body';
describe('recorded movements', () => {
  const buf = readFileSync('src/assets/motion.bin'), M = new Motion(JSON.parse(readFileSync('src/assets/motion.json', 'utf8')), buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer), people = JSON.parse(readFileSync('src/assets/people.json', 'utf8')), J = new Float32Array(people.joints.flat());
  const a = new Animator(M, J, people.parent, { boneMatrices: new Float32Array(24 * 16), update() { /* no picture */ } } as never) as unknown as { q: Float32Array; p: Float32Array; root: number[]; setPelvis(...x: unknown[]): void; fk(n: number): void };
  const facing = (clip: string, t: number) => { M.sample(clip, t, a.q); a.root = [0, 0, 0]; a.setPelvis(a.q, Math.PI / 2, 0, 0, 0, 0); a.fk(0); const l = B.thighL * 3, r = B.thighR * 3; return Math.atan2(a.p[l] - a.p[r], a.p[r + 2] - a.p[l + 2]) * 57.3; };
  for (const [clip, most] of [['leap', 15], ['runleap', 15], ['getup', 30]] as const) it(`${clip} keeps facing the way he set off`, () => { for (let k = 0; k <= 12; k++) expect(Math.abs(facing(clip, k / 12 * M.clips[clip].dur))).toBeLessThan(most); });
  it('a hurler strikes side on and finishes facing the ball', () => { expect(Math.abs(facing('swing', .9))).toBeLessThan(85); expect(Math.abs(facing('swing', 1.4))).toBeLessThan(35); });
});
