// No part of a man may jump from one place to another between two pictures.
import { describe, expect, it } from 'vitest'; import { readFileSync } from 'node:fs';
import { Animator, Motion, type PoseIn } from '../src/render/anim'; import { BONE as B } from '../src/render/body'; import { Match } from '../src/sim/match'; import { ACT } from '../src/sim/types';
const at = (f: string) => new URL(`../src/assets/${f}`, import.meta.url), buf = readFileSync(at('motion.bin')), head = JSON.parse(readFileSync(at('motion.json'), 'utf8')), people = JSON.parse(readFileSync(at('people.json'), 'utf8'));
const M = new Motion(head, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer), J = new Float32Array(people.joints.flat()), man = () => new Animator(M, J, people.parent, { boneMatrices: new Float32Array(24 * 16), update() { /* no picture */ } } as never), DT = 1 / 60;
const still: PoseIn = { x: 0, z: 0, y: 0, vx: 0, vz: 0, face: 0, act: 0, t: 0, carry: 0, ct: 0, dir: 0, stam: 1, own: false, ball: { x: 40, y: 0, z: 0 }, look: null, hurl: false, guard: false, excited: 0, ax: 0, az: 0 };
const spot = (a: Animator, b: number, x = 0, z = 0) => [a.p[b * 3] - x, a.p[b * 3 + 1], a.p[b * 3 + 2] - z], gap = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));

describe('movement never snaps', () => {
  it('a man who wins the ball early straightens up from his stoop, and his hands go with him', () => {
    const a = man(); let was: number[][] | null = null, head = 0, hand = 0, low = 9; for (let i = 0; i < 150; i++) { const t = i * DT - 1, down = t >= 0 && t < .2; a.update({ ...still, act: down ? ACT.pickup : 0, t: down ? t : 0, own: t >= .2 }, DT); const now = [B.head, B.handL, B.handR].map(b => spot(a, b)); if (was && i > 30) { head = Math.max(head, gap(now[0], was[0])); hand = Math.max(hand, gap(now[1], was[1]), gap(now[2], was[2])); } low = Math.min(low, now[0][1]); was = now; }
    expect(low).toBeLessThan(1.35); expect(head).toBeLessThan(.15); expect(hand).toBeLessThan(.3);
  });
  it('a goalkeeper gets up off his side without his legs flying over his head', () => {
    const a = man(); let foot = 0, was: number[] | null = null, most = 0; for (let i = 0; i < 90; i++) { a.update({ ...still, act: i < 75 ? ACT.dive : 0, t: Math.min(i * DT, 1.24), dir: 1, ax: .4, keeper: true }, DT); if (i > 36) { foot = Math.max(foot, a.p[B.footL * 3 + 1], a.p[B.footR * 3 + 1]); const h = spot(a, B.head); if (was) most = Math.max(most, gap(h, was)); was = h; } } expect(foot).toBeLessThan(.6); expect(most).toBeLessThan(.2);
  });
  it('knees do not flip in ordinary play', () => {
    const m = new Match({ code: 'football', home: 'kerry', away: 'mayo', seed: 5, halfSecs: 300, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }), men = m.pl.slice(0, 30).map(() => ({ a: man(), q: [] as number[][][] })); let flips = 0, n = 0;
    for (let i = 0; i < 1500; i++) { m.step(); m.pl.slice(0, 30).forEach((p, k) => { const e = men[k]; e.a.update({ ...still, x: p.x, z: p.z, y: p.y, vx: p.vx, vz: p.vz, face: p.face, act: p.act, t: p.t, carry: m.owner === p.id ? p.carry : 0, ct: p.ct, stam: p.stam, own: m.owner === p.id, ball: m.ball }, DT); e.q.push([B.calfL, B.calfR].map(b => spot(e.a, b, p.x, p.z))); if (e.q.length > 4) e.q.shift(); if (e.q.length < 4 || p.act || p.t) return; n++; for (const s of [0, 1]) { const d = [0, 1, 2].map(j => gap(e.q[j][s], e.q[j + 1][s])); if (d[1] > .12 && d[1] > 2.5 * Math.max(d[0], d[2])) flips++; } }); }
    expect(n).toBeGreaterThan(5000); expect(flips).toBeLessThan(6);
  }, 240000);
});
