import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Commentary } from '../src/audio/commentary';
import { countySlug, slug } from '../src/audio/gantry';
import { bits, COMMON, GAELIC, GOALS, idOf, LINES, NATIONS, packOf, POINTS, type Say } from '../src/audio/lines';
import { FOOTBALL_PANELS, HURLING_PANELS } from '../src/data/panels';
import { TEAMS } from '../src/data/teams';
import { aflId, enlistAfl } from '../src/afl/league';
import { startMatch } from '../src/afl/match';
import { team } from '../src/data/teams';
import { leadOf } from '../src/sim/types';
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
    const R = V.more.rules, lost: string[] = []; for (const { k, v, t } of lines) if (packOf(k) === 'rules' || t.includes('{K}')) for (const c of NATIONS) for (const b of bits(t.replace('{K}', c))) if ('say' in b && !R[idOf(v, b.say)]) lost.push(b.say); for (const s of POINTS.slice(COMMON + 1)) if (!V.more.totals[idOf(0, s)]) lost.push(s); expect(lost).toEqual([]); expect(POINTS[64]).toBe('Sixty-four points'); expect(POINTS.length).toBe(101);
    for (const n of [...NATIONS.map(countySlug), ...AUSTRALIANS.map(a => slug(a.split(' ').slice(1).join(' ')))]) expect(!!V.who[V.same[n] ?? n], n).toBe(true); for (const [n, L] of Object.entries(V.more)) { const f = readFileSync(new URL(`say-${n}.bin`, dir)); let at = 0; for (const [a, len] of Object.values(L)) { expect(a).toBe(at); at += len; } expect(at, n).toBe(f.length); }
  });
  it('never talks Gaelic during a match of Aussie rules, and reads its scores in goals and behinds', () => {
    enlistAfl(); const said: string[] = [], c = new Commentary(), H = [aflId('collingwood'), aflId('carlton')], m = startMatch({ code: 'afl', home: H[0], away: H[1], seed: 8, halfSecs: 200, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }), who = (i: number) => m.pl[i].who.name; c.caption = s => { said.push(s); };
    c.fresh({ name: who, last: who, county: s => team(H[s]).name, score: () => '', totals: () => [m.score[0], m.score[1]], afl: true, men: 18, lead: () => leadOf(m), min: () => m.min, half: () => m.half, ground: 'Melbourne Cricket Ground', hurl: false, num: i => i, title: '', cup: false, rain: true, stats: () => m.stats, scorers: () => [], where: () => 'mid' }); c.welcome();
    let seen = 0, n = 0; const t = c.talk!; while (m.phase !== 'full' && n++ < 3e5) { m.step(); if (m.phase === 'break') m.resume(); c.tick(1 / 60); for (const e of m.evs) if (e.n > seen) { seen = e.n; c.event(e, t); } } for (let i = 0; i < 900; i++) c.tick(1 / 60);
    expect(m.phase).toBe('full'); expect(said.length).toBeGreaterThan(60); expect(said[0]).toBe("You're very welcome to the Melbourne Cricket Ground."); const read = said.filter(s => /^\w.*, (\w+(-\w+)? goals? [\w -]+, [\w -]+|yet to score)\. /.test(s)); expect(read.length).toBe(4); for (const s of said) if (!read.includes(s)) expect(s.replace(/, [\w-]+ points?\. That's the difference/, ''), s).not.toMatch(/goalkeeper|kick-out|over the bar|white flag|county|hurl|referee|half-time whistle/); expect(GAELIC.test('Over the bar it goes!')).toBe(true);
  }, 30000);
  it('has each recording where the list says', () => { const f = readFileSync(new URL('say.bin', dir)); let at = 0; for (const [a, n] of Object.values(V.say)) { expect(a).toBe(at); expect(f[a]).toBe(0xff); at += n; } expect(at).toBe(f.length); const who = new Set(readdirSync(new URL('who', dir))); for (const [k, [a, b]] of Object.entries(V.who)) { const u = new URL(`who/${k}.bin`, dir); expect(existsSync(u), k).toBe(true); expect(readFileSync(u).length, k).toBe(a + b); who.delete(k + '.bin'); } expect([...who]).toEqual([]); });
  it('coaches a drill: a word for good tries, a nudge before the last, and a verdict', () => {
    const c = new Commentary(), said: string[] = []; c.caption = s => { said.push(s); }; const D = { log: [] as boolean[], hits: 0, ok: false, passed: false, s: { need: 3, of: 5 } }, d = D as unknown as Drill, has = (k: 'cOne' | 'cLast' | 'cPass') => said.some(s => (LINES[k].t as string[]).includes(s)), run = () => { for (let i = 0; i < 300; i++) { c.coach(d); c.tick(1 / 60); } };
    run(); expect(said).toEqual([]); for (const ok of [true, false, true, false]) { D.log.push(ok); D.ok = ok; if (ok) D.hits++; run(); } expect(has('cOne')).toBe(true); expect(has('cLast')).toBe(true); D.log.push(true); D.hits++; D.passed = true; run(); c.verdict(d, false); run(); expect(has('cPass')).toBe(true);
  });
});
