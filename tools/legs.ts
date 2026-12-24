// How far does a planted foot slide? Runs the real animation without a picture, at steady speeds and then over a real match. Usage: tsx tools/legs.ts [football|hurling] [seconds]
import { readFileSync } from 'node:fs';
import { Animator, Motion, type PoseIn } from '../src/render/anim'; import { BONE as B } from '../src/render/body'; import { Match } from '../src/sim/match'; import { ACT } from '../src/sim/types';
const at = (f: string) => new URL(`../src/assets/${f}`, import.meta.url), buf = readFileSync(at('motion.bin')), head = JSON.parse(readFileSync(at('motion.json'), 'utf8')), people = JSON.parse(readFileSync(at('people.json'), 'utf8'));
const M = new Motion(head, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer), J = new Float32Array(people.joints.flat()), man = () => new Animator(M, J, people.parent, { boneMatrices: new Float32Array(24 * 16), update() { /* no picture */ } } as never);
const DT = 1 / 60, still: PoseIn = { x: 0, z: 0, y: 0, vx: 0, vz: 0, face: 0, act: 0, t: 0, carry: 0, ct: 0, dir: 0, stam: 1, own: false, ball: { x: 40, y: 0, z: 0 }, look: null, hurl: false, guard: false, excited: 0, ax: 0, az: 0 };
/** The heel and the ball of each foot, as points of the sole. */
const sole = (a: Animator) => [[B.footL, B.toeL], [B.footR, B.toeR]].map(([f, t]) => { const g = a.g, o = f * 4, turn = (x: number, y: number, z: number) => { const [i, j, k, w] = [g[o], g[o + 1], g[o + 2], g[o + 3]], tx = 2 * (j * z - k * y), ty = 2 * (k * x - i * z), tz = 2 * (i * y - j * x); return [a.p[f * 3] + x + w * tx + j * tz - k * ty, a.p[f * 3 + 1] + y + w * ty + k * tx - i * tz, a.p[f * 3 + 2] + z + w * tz + i * ty - j * tx]; }; return [turn(0, -.075, -.05), turn(0, -.075, .15)].concat([[a.p[t * 3], a.p[t * 3 + 1] - .03, a.p[t * 3 + 2]]]); });
/** Follows one man: how fast the lowest point of a grounded foot moves, and how high the lowest foot is. */
export class Watch {
  last: number[][][] | null = null; slide: number[] = []; low: number[] = []; air = 0; n = 0; knee = 9;
  see(a: Animator) {
    const s = sole(a); let lo = 9; if (this.last) for (const k of [0, 1]) { const j = s[k].reduce((m, q, i) => (q[1] < s[k][m][1] ? i : m), 0), q = s[k][j], p = this.last[k][j]; lo = Math.min(lo, q[1]); if (q[1] < .025 && p[1] < .025) this.slide.push(Math.hypot(q[0] - p[0], q[2] - p[2]) / DT); }
    if (this.last) { this.n++; this.low.push(lo); if (lo > .035) this.air++; } this.last = s;
  }
}
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1), pc = (a: number[], f: number) => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * f)] ?? NaN;
const line = (n: string, w: Watch, extra = '') => console.log(n.padEnd(24), `slide mean ${mean(w.slide).toFixed(2)} m/s, 90% ${pc(w.slide, .9).toFixed(2)}`, `| foot down ${(w.slide.length / (2 * w.n) * 100).toFixed(0)}%`, `| in the air ${(w.air / w.n * 100).toFixed(0)}%`, `| lowest ${(pc(w.low, .02) * 100).toFixed(1)} to ${(pc(w.low, .98) * 100).toFixed(1)} cm`, extra);
for (const deg of [0, 45, 90, 135, 180]) for (const v of deg ? [1, 2.5, 4.5] : [.6, 1.4, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5]) {
  const a = man(), w = new Watch(), r = deg * Math.PI / 180; let turns = 0, was = a.phase; for (let i = 0; i < 600; i++) { const t = i * DT; a.update({ ...still, x: Math.cos(r) * v * t, z: Math.sin(r) * v * t, vx: Math.cos(r) * v, vz: Math.sin(r) * v }, DT); if (i > 120) { w.see(a); turns += (a.phase - was + 1) % 1; } was = a.phase; }
  line(`${v} m/s at ${deg}°`, w, `| ${(turns / 480 * 60 * 2 * 60).toFixed(0)} steps a minute`);
}
const [code = 'football', secs = '120'] = process.argv.slice(2), m = new Match({ code: code as 'football', home: 'kerry', away: 'mayo', seed: 5, halfSecs: 300, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }), men = m.pl.slice(0, 30).map(() => ({ a: man(), w: new Map<string, Watch>(), key: '' })), all = new Map<string, Watch>();
for (let i = 0; i < +secs * 60; i++) { m.step(); if (m.phase === 'break') m.resume(); if (m.phase === 'full') break; m.pl.slice(0, 30).forEach((p, k) => { const e = men[k]; e.a.update({ ...still, x: p.x, z: p.z, y: p.y, vx: p.vx, vz: p.vz, face: p.face, act: p.act, t: p.t, carry: m.owner === p.id ? p.carry : 0, ct: p.ct, stam: p.stam, own: m.owner === p.id, ball: m.ball, hurl: code === 'hurling' }, DT);
  const s = Math.hypot(p.vx, p.vz), off = s > .5 ? Math.abs(Math.atan2(Math.sin(Math.atan2(p.vz, p.vx) - p.face), Math.cos(Math.atan2(p.vz, p.vx) - p.face))) * 57.3 : 0, key = p.act ? `act ${Object.entries(ACT).find(([, v]) => v === p.act)?.[0]}` : s < .3 ? 'standing' : `${s < 2 ? '0-2' : s < 4 ? '2-4' : s < 6 ? '4-6' : '6+'} m/s ${off < 25 ? 'straight' : off < 70 ? 'angled' : off < 115 ? 'sideways' : 'back'}`;
  if (key !== e.key) { e.key = key; const w = all.get(key); if (w) w.last = null; } let w = e.w.get(key); if (!w) e.w.set(key, w = new Watch()); if (e.w.size > 1) for (const [q, o] of e.w) if (q !== key) o.last = null; w.see(e.a); }); }
for (const e of men) for (const [k, w] of e.w) { const o = all.get(k) ?? new Watch(); o.slide.push(...w.slide); o.low.push(...w.low); o.air += w.air; o.n += w.n; all.set(k, o); }
console.log(`\n${code}, ${secs} s of a match`); for (const k of [...all.keys()].sort()) { const w = all.get(k)!; if (w.n > 60) line(k, w, `| ${(w.n / 60).toFixed(0)} s`); }
