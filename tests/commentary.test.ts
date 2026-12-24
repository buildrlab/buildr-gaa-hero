import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Commentary } from '../src/audio/commentary';
import { countySlug, slug } from '../src/audio/gantry';
import { bits, COMMON, GOALS, idOf, LINES, NATIONS, packOf, POINTS, type Say } from '../src/audio/lines';
import { FOOTBALL_PANELS, HURLING_PANELS } from '../src/data/panels';
import { TEAMS } from '../src/data/teams';
import { AUSTRALIANS } from '../src/game/custom';
import type { Drill } from '../src/sim/drills';
const dir = new URL('../public/audio/', import.meta.url), V = JSON.parse(readFileSync(new URL('voice.json', dir), 'utf8')) as { say: Record<string, [number, number, number]>; more: Record<string, Record<string, [number, number, number]>>; who: Record<string, [number, number]>; same: Record<string, string> };
const lines = Object.entries(LINES).flatMap(([k, L]) => (L as Say).t.map(t => ({ k, v: (L as Say).v, t })));
describe('the commentary', () => {
  it('has something to say about anybody, named or not', () => { for (const [k, L] of Object.entries(LINES)) if (!['has', 'leadBy'].includes(k)) expect((L as Say).t.some(t => !t.includes('{')), k).toBe(true); });
  it('leaves names as a breath of their own', () => { for (const { t } of lines) for (const m of t.matchAll(/\{[PCO]\}(.?)/g)) expect('.!,', t).toContain(m[1] || '.'); });
  it('has every line recorded', () => { const lost: string[] = []; for (const { k, v, t } of lines) if (!packOf(k)) for (const c of t.includes('{K}') ? TEAMS.map(q => q.name) : ['']) for (const b of bits(t.replace('{K}', c))) if ('say' in b && !V.say[idOf(v, b.say)]) lost.push(b.say); for (const s of [...GOALS.slice(1), ...POINTS.slice(0, COMMON + 1)]) if (!V.say[idOf(0, s)]) lost.push(s); expect(lost).toEqual([]); });
  it('knows every county, and nearly every county player', () => { const has = (k: string) => !!V.who[V.same[k] ?? k]; for (const t of TEAMS) expect(has(countySlug(t.name)), t.name).toBe(true); const all = [FOOTBALL_PANELS, HURLING_PANELS].flatMap(P => Object.values(P)).flatMap(v => v.split(/[,|]/)).map(s => s.trim()).filter(Boolean).map(n => slug(n.split(' ').slice(1).join(' ').replace(/^(Óg|Bán|Aodh|Michael|C) (?=\S)/, ''))), lost = [...new Set(all.filter(k => !has(k)))]; expect(lost.length, lost.join(' ')).toBeLessThan(all.length * .03); });
  it('has everything for compromise rules, in files of its own', () => {
    const R = V.more.rules, lost: string[] = []; for (const { k, v, t } of lines) if (packOf(k) || t.includes('{K}')) for (const c of NATIONS) for (const b of bits(t.replace('{K}', c))) if ('say' in b && !R[idOf(v, b.say)]) lost.push(b.say); for (const s of POINTS.slice(COMMON + 1)) if (!V.more.totals[idOf(0, s)]) lost.push(s); expect(lost).toEqual([]); expect(POINTS[64]).toBe('Sixty-four points'); expect(POINTS.length).toBe(101);
    for (const n of [...NATIONS.map(countySlug), ...AUSTRALIANS.map(a => slug(a.split(' ').slice(1).join(' ')))]) expect(!!V.who[V.same[n] ?? n], n).toBe(true); for (const [n, L] of Object.entries(V.more)) { const f = readFileSync(new URL(`say-${n}.bin`, dir)); let at = 0; for (const [a, len] of Object.values(L)) { expect(a).toBe(at); at += len; } expect(at, n).toBe(f.length); }
  });
  it('has each recording where the list says', () => { const f = readFileSync(new URL('say.bin', dir)); let at = 0; for (const [a, n] of Object.values(V.say)) { expect(a).toBe(at); expect(f[a]).toBe(0xff); at += n; } expect(at).toBe(f.length); const who = new Set(readdirSync(new URL('who', dir))); for (const [k, [a, b]] of Object.entries(V.who)) { const u = new URL(`who/${k}.bin`, dir); expect(existsSync(u), k).toBe(true); expect(readFileSync(u).length, k).toBe(a + b); who.delete(k + '.bin'); } expect([...who]).toEqual([]); });
  it('coaches a drill: a word for good tries, a nudge before the last, and a verdict', () => {
    const c = new Commentary(), said: string[] = []; c.caption = s => { said.push(s); }; const D = { log: [] as boolean[], hits: 0, ok: false, passed: false, s: { need: 3, of: 5 } }, d = D as unknown as Drill, has = (k: 'cOne' | 'cLast' | 'cPass') => said.some(s => (LINES[k].t as string[]).includes(s)), run = () => { for (let i = 0; i < 300; i++) { c.coach(d); c.tick(1 / 60); } };
    run(); expect(said).toEqual([]); for (const ok of [true, false, true, false]) { D.log.push(ok); D.ok = ok; if (ok) D.hits++; run(); } expect(has('cOne')).toBe(true); expect(has('cLast')).toBe(true); D.log.push(true); D.hits++; D.passed = true; run(); c.verdict(d, false); run(); expect(has('cPass')).toBe(true);
  });
});
