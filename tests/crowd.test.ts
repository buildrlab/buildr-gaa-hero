import { describe, expect, it } from 'vitest';
import { RATE, beats, chantOf, claps, voices } from '../src/audio/crowd';
import { TEAMS } from '../src/data/teams';
import { CLUBS } from '../src/data/clubs';

/** How much of the sound sits near this pitch. */
const near = (d: Float32Array, f: number, from: number, len: number) => { const a = Math.floor(from * RATE), n = Math.floor(len * RATE); let c = 0, s = 0; for (let i = 0; i < n; i++) { const w = 6.28318 * f * i / RATE; c += d[a + i] * Math.cos(w); s += d[a + i] * Math.sin(w); } return Math.hypot(c, s) / n; };
describe('the crowd', () => {
  it('has a chant for every county and club', () => { for (const t of [...TEAMS, ...CLUBS]) { const B = beats(t.name); expect(B.length, t.name).toBeGreaterThan(0); expect(B.length).toBeLessThan(5); } expect(beats('Kerry')).toEqual(['e', 'i']); expect(beats('Clare')).toEqual(['a']); expect(beats('Mayo')).toHaveLength(2); });
  it('sings without clipping or breaking', () => { const d = voices(chantOf('Kerry'), 20, 5); let top = 0, sum = 0; for (const x of d) { expect(Number.isFinite(x)).toBe(true); top = Math.max(top, Math.abs(x)); sum += x * x; } expect(top).toBeLessThanOrEqual(1); expect(Math.sqrt(sum / d.length)).toBeGreaterThan(.05); });
  it('sings an "ah" that rings where an "ah" should, and not where an "ee" does', () => { const a = voices([{ t: 0, d: 1, f: 220, v: 'a' }], 20), i = voices([{ t: 0, d: 1, f: 220, v: 'i' }], 20); const band = (d: Float32Array, lo: number, hi: number) => { let s = 0; for (let f = lo; f < hi; f += 23) s += near(d, f, .2, .6); return s; }; expect(band(a, 600, 850) / band(a, 250, 420)).toBeGreaterThan(band(i, 600, 850) / band(i, 250, 420) * 1.5); });
  it('claps on the beat', () => { const d = claps([0, .3, .6]), e = (t: number) => { let s = 0; for (let k = Math.floor(t * RATE); k < Math.floor((t + .06) * RATE); k++) s += d[k] ** 2; return s; }; for (const t of [0, .3, .6]) expect(e(t)).toBeGreaterThan(e(t + .16) * 10 || .0001); });
});
