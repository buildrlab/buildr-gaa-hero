import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Commentary, type Talk, timely } from '../src/audio/commentary';
import { countySlug, slug } from '../src/audio/gantry';
import { bits, BLANK, COMMON, COUNT, count, GAELIC, GOALS, HUNDRED, idOf, type Key, LINES, NATIONS, packOf, POINTS, type Say, SIXES, welcomeTo } from '../src/audio/lines';
import { AFL_CLUBS } from '../src/afl/clubs';
import { AFL_GROUNDS } from '../src/afl/grounds';
import { FOOTBALL_PANELS, HURLING_PANELS } from '../src/data/panels';
import { TEAMS } from '../src/data/teams';
import { aflId, enlistAfl } from '../src/afl/league';
import { startMatch } from '../src/afl/match';
import { team } from '../src/data/teams';
import { type Ev, leadOf } from '../src/sim/types';
import { AUSTRALIANS } from '../src/game/custom';
import { firstSteps } from '../src/sim/basics';
import { type Drill, drillsFor } from '../src/sim/drills';
const dir = new URL('../public/audio/', import.meta.url), V = JSON.parse(readFileSync(new URL('voice.json', dir), 'utf8')) as { say: Record<string, [number, number, number]>; more: Record<string, Record<string, [number, number, number]>>; who: Record<string, [number, number]>; same: Record<string, string> };
const lines = Object.entries(LINES).flatMap(([k, L]) => (L as Say).t.map(t => ({ k, v: (L as Say).v, t })));
describe('the commentary', () => {
  it('has something to say about anybody, named or not', () => { for (const [k, L] of Object.entries(LINES)) if (!['has', 'leadBy'].includes(k)) expect((L as Say).t.some(t => !t.includes('{')), k).toBe(true); });
  it('keeps some lines for the right moment', () => {
    const at = (half: number, min: number, lead: number, o: object = {}) => ({ half: () => half, min: () => min, lead: () => lead, ...o }) as unknown as Talk, wins = LINES.mGoal.t.find(l => /wins the match/.test(l))!, ground = Object.values(LINES).flatMap(L => (L as Say).t).find(l => /ground today/.test(l))!, q4 = LINES.aflS4.t.find(l => /decide it/.test(l))!;
    expect(timely(wins, at(1, 2, 3))).toBe(false); expect(timely(wins, at(2, 30, 9))).toBe(false); expect(timely(wins, at(2, 30, 1))).toBe(true); expect(timely(ground, at(1, 3, 0))).toBe(false); expect(timely(ground, at(2, 3, 0))).toBe(true); expect(timely(q4, at(4, 0, 60, { afl: true }))).toBe(false); expect(timely(q4, at(4, 0, 6, { afl: true }))).toBe(true); expect(timely('Patient stuff.', at(1, 0, 0))).toBe(true);
  });
  it('leaves names as a breath of their own', () => { for (const { t } of lines) for (const m of t.matchAll(/\{[PCO]\}(.?)/g)) expect('.!,', t).toContain(m[1] || '.'); });
  it('has every line recorded', () => { const lost: string[] = []; for (const { k, v, t } of lines) if (!packOf(k)) for (const c of t.includes('{K}') ? TEAMS.map(q => q.name) : ['']) for (const b of bits(t.replace('{K}', c))) if ('say' in b && !V.say[idOf(v, b.say)]) lost.push(b.say); for (const s of [...GOALS.slice(1), ...POINTS.slice(0, COMMON + 1)]) if (!V.say[idOf(0, s)]) lost.push(s); expect(lost).toEqual([]); });
  it('knows every county, and nearly every county player', () => { const has = (k: string) => !!V.who[V.same[k] ?? k]; for (const t of TEAMS) expect(has(countySlug(t.name)), t.name).toBe(true); const all = [FOOTBALL_PANELS, HURLING_PANELS].flatMap(P => Object.values(P)).flatMap(v => v.split(/[,|]/)).map(s => s.trim()).filter(Boolean).map(n => slug(n.split(' ').slice(1).join(' ').replace(/^(Óg|Bán|Aodh|Michael|C) (?=\S)/, ''))), lost = [...new Set(all.filter(k => !has(k)))]; expect(lost.length, lost.join(' ')).toBeLessThan(all.length * .03); });
  it('has everything for compromise rules, in files of its own', () => {
    const R = V.more.rules, lost: string[] = []; for (const { k, v, t } of lines) if (packOf(k) === 'rules' || t.includes('{K}')) for (const c of NATIONS) for (const b of bits(t.replace('{K}', c))) if ('say' in b && !R[idOf(v, b.say)]) lost.push(b.say); for (const s of POINTS.slice(COMMON + 1)) if (!V.more.totals[idOf(0, s)]) lost.push(s); expect(lost).toEqual([]); expect(POINTS[64]).toBe('Sixty-four points'); expect(POINTS.length).toBe(101);
    for (const n of [...NATIONS.map(countySlug), ...AUSTRALIANS.map(a => slug(a.split(' ').slice(1).join(' ')))]) expect(!!V.who[V.same[n] ?? n], n).toBe(true); for (const [n, L] of Object.entries(V.more)) { const f = readFileSync(new URL(`say-${n}.bin`, dir)); let at = 0; for (const [a, len] of Object.values(L)) { expect(a).toBe(at); at += len; } expect(at, n).toBe(f.length); }
  });
  it('has everything for Aussie rules, and a voice for the best players of every club', () => {
    const A = V.more.afl, lost: string[] = [], want = [...SIXES.slice(0, 31), ...COUNT, HUNDRED, BLANK, ...AFL_GROUNDS.map(g => welcomeTo(g.name))]; for (const s of want) if (!V.more.sixes[idOf(0, s)]) lost.push(s); for (const { k, v, t } of lines) if (packOf(k) === 'afl') { expect(t).not.toMatch(/point post|kick-out|referee|hurl|county/); for (const b of bits(t)) if ('say' in b && !A[idOf(v, b.say)]) lost.push(b.say); } expect(lost).toEqual([]); expect(count(168)).toEqual(['A hundred and', 'Sixty-eight']); expect(count(68)).toEqual(['Sixty-eight']);
    const has = (n: string) => !!V.who[V.same[n] ?? n], N = AFL_CLUBS.flatMap(c => c.best.split(',').map(e => slug(e.trim().replace(/ \d+ \d+( [A-Z])?$/, '').split(' ').slice(1).join(' ').replace(/ Jr\.$/, '')))); for (const c of AFL_CLUBS) expect(has(countySlug(c.name)), c.name).toBe(true); expect(N.filter(n => !has(n)).length).toBeLessThan(N.length * .03);
    for (const c of ['football', 'hurling', 'rules', 'afl'] as const) for (const d of firstSteps(c)) { const other = c === 'rules' || c === 'afl', id = idOf(1, d.goal(c === 'hurling', other)); expect(!!(V.say[id] ?? (other && V.more.school[id])), id).toBe(true); }
    for (const c of ['rules', 'afl'] as const) for (const d of drillsFor(c)) { const id = idOf(1, d.goal(false, c === 'rules')); expect(!!(V.say[id] ?? V.more.school[id]), id).toBe(true); }
  });
  it('never talks Gaelic during a match of Aussie rules, and reads its scores in goals and behinds', () => {
    enlistAfl(); const said: string[] = [], c = new Commentary(), H = [aflId('collingwood'), aflId('carlton')], m = startMatch({ code: 'afl', home: H[0], away: H[1], seed: 8, halfSecs: 200, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }), who = (i: number) => m.pl[i].who.name; c.caption = s => { said.push(s); };
    c.fresh({ name: who, last: who, county: s => team(H[s]).name, score: () => '', totals: () => [m.score[0], m.score[1]], afl: true, men: 18, lead: () => leadOf(m), min: () => m.min, half: () => m.half, ground: 'Melbourne Cricket Ground', hurl: false, num: i => i, title: '', cup: false, rain: true, stats: () => m.stats, scorers: () => [], where: () => 'mid' }); c.welcome();
    let seen = 0, n = 0; const t = c.talk!; while (m.phase !== 'full' && n++ < 3e5) { m.step(); if (m.phase === 'break') m.resume(); c.tick(1 / 60); for (const e of m.evs) if (e.n > seen) { seen = e.n; c.event(e, t); } } for (let i = 0; i < 900; i++) c.tick(1 / 60);
    expect(m.phase).toBe('full'); expect(said.length).toBeGreaterThan(60); expect(said[0]).toBe("You're very welcome to the Melbourne Cricket Ground."); const read = said.filter(s => /^\w.*, (\w+(-\w+)? goals? [\w -]+, [\w -]+|yet to score)\. /.test(s)); expect(read.length).toBe(4); for (const s of said) if (!read.includes(s)) expect(s.replace(/, [\w-]+ points?\. That's the difference/, ''), s).not.toMatch(/goalkeeper|kick-out|over the bar|white flag|county|hurl|referee|half-time whistle/); expect(GAELIC.test('Over the bar it goes!')).toBe(true);
  }, 240000);
  it('has its own words for a sideline cut over the bar', () => {
    let praised = 0; for (let k = 0; k < 120; k++) {
    const c = new Commentary(), said: string[] = [], zero = { g: 0, two: 0, p: 9 }; c.caption = s => { said.push(s); }; const t = { name: () => 'A Byrne', last: () => 'Byrne', county: () => 'Cork', score: () => '', totals: () => [zero, zero], lead: () => 4, min: () => 20, half: () => 1, ground: 'x', hurl: true, num: () => 1, title: '', cup: false, rain: false, stats: () => null, scorers: () => [], where: () => 'side' } as unknown as Talk; c.fresh(t);
    c.now = 60; c.event({ n: 1, type: 'point', side: 0, p: 9, v: 45, s: 'sideline' } as unknown as Ev, t); expect((LINES.cut.t as string[]).map(l => l.replace('{P}', 'Byrne'))).toContain(said[0]); for (let i = 0; i < 1200; i++) c.tick(1 / 60); if ((LINES.mCut.t as string[]).includes(said[1])) praised++; }
    expect(praised).toBeGreaterThan(40); // now and then something else is worth saying, such as the first score of the day
  });
  it('breaks off for a score, whatever he was saying, but not from his own Hawk-Eye call', () => {
    const zero = { g: 0, two: 0, p: 9 }, talk = { name: () => 'A Byrne', last: () => 'Byrne', county: () => 'Cork', score: () => '', totals: () => [zero, zero], lead: () => 4, min: () => 20, half: () => 2, ground: 'x', hurl: true, num: () => 1, title: '', cup: false, rain: false, stats: () => null, scorers: () => [], where: () => 'mid' } as unknown as Talk;
    const during = (e: object) => { const c = new Commentary(), said: string[] = []; c.fresh(talk); c.now = 60; c.caption = s => { said.push(s); }; c.event({ n: 1, side: 0, p: 9, ...e } as unknown as Ev, talk); expect(said.length).toBe(1); c.now += .3; c.event({ n: 2, type: 'point', side: 0, p: 9, v: 30 } as unknown as Ev, talk); return said.length; };
    expect(during({ type: 'added', p: -1, v: 3 })).toBe(2); expect(during({ type: 'goal' })).toBe(1);
  });
  it('calls the added time in hurling, and what is left to play for', () => {
    const c = new Commentary(), said: string[] = [], zero = { g: 0, two: 0, p: 9 }; let up = 1, half = 2; c.caption = s => { said.push(s); }; const t = { name: () => 'A Byrne', last: () => 'Byrne', county: () => 'Cork', score: () => '', totals: () => [zero, zero], lead: () => up, min: () => 35, half: () => half, ground: 'x', hurl: true, num: () => 1, title: '', cup: false, rain: false, stats: () => null, scorers: () => [], where: () => 'mid' } as unknown as Talk; c.fresh(t);
    const go = (v: number) => { said.length = 0; c.now += 60; c.event({ n: 1, type: 'added', side: 0, p: -1, v } as unknown as Ev, t); for (let i = 0; i < 900; i++) c.tick(1 / 60); return [...said]; }, words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];
    words.forEach((w, i) => { const s = go(i + 1); expect(s[0].toLowerCase()).toMatch(new RegExp(`\\b${w}\\b.*minute`)); expect(LINES.mAddTight.t).toContain(s[1]); });
    up = -14; expect(LINES.mAddWon.t).toContain(go(3)[1]); up = 6; expect(go(3).length).toBe(1); up = 1; half = 1; expect(go(2).length).toBe(1); expect(go(0)).toEqual([]); expect(go(8)).toEqual([]);
    half = 2; said.length = 0; c.now += 60; c.event({ n: 1, type: 'goal', side: 0, p: 9 } as unknown as Ev, t); c.event({ n: 2, type: 'added', side: 0, p: -1, v: 4 } as unknown as Ev, t); for (let i = 0; i < 900; i++) c.tick(1 / 60); expect(said).toContain(LINES.added.t[3]);
  });
  it('knows a level match is going to extra time, and where it is in it', () => {
    const c = new Commentary(), said: string[] = [], zero = { g: 1, two: 0, p: 9 }; let half = 2; c.caption = s => { said.push(s); }; const t = { name: () => 'A Byrne', last: () => 'Byrne', county: (s: number) => ['Cork', 'Kerry'][s], score: () => '1-09', totals: () => [zero, zero], lead: () => 0, min: () => 35, half: () => half, ground: 'x', hurl: false, num: () => 1, title: '', cup: false, rain: false, stats: () => null, scorers: () => [], where: () => 'mid' } as unknown as Talk; c.fresh(t);
    const go = (type: string, v?: number) => { said.length = 0; c.now += 60; c.event({ n: 1, type, side: 0, p: -1, v } as unknown as Ev, t); for (let i = 0; i < 1500; i++) c.tick(1 / 60); return [...said]; }, from = (k: Key) => LINES[k].t as string[];
    expect(from('hooterKick')).toContain(go('hooter', 1)[0]); expect(go('hooter', 0)[0]).toBe(from('hooter')[0]); for (let i = 0; i < 6; i++) { c.now += 60; c.event({ n: 1, type: 'shot', side: 0, p: 9 } as unknown as Ev, t); said.length = 0; c.event({ n: 2, type: 'hooter', side: 0, p: -1, v: 1 } as unknown as Ev, t); expect(said[0]).toBe(from('hooterKick')[1]); } const s = go('half'); expect(from('toExtra')).toContain(s[0]); expect(s[1]).toMatch(/^Cork, .*Kerry, /); expect(from('mExtra')).toContain(s[2]);
    half = 3; expect(from('extra')).toContain(go('throwin')[0]); expect(from('halfExtra')).toContain(go('half')[0]); half = 4; expect(from('extra2')).toContain(go('throwin')[0]);
  });
  it('says whose sideline ball it is, about half the time', () => {
    for (const hurl of [false, true]) { const c = new Commentary(), said: string[] = []; c.caption = s => { said.push(s); }; const t = { name: () => 'A Byrne', last: () => 'Byrne', county: (s: number) => ['Cork', 'Kerry'][s], score: () => '', totals: () => [], lead: () => 1, min: () => 20, half: () => 1, ground: 'x', hurl, num: () => 1, title: '', cup: false, rain: false, stats: () => null, scorers: () => [], where: () => 'side' } as unknown as Talk; c.fresh(t);
      for (let i = 0; i < 200; i++) { c.now += 60; c.event({ n: i, type: 'sideline', side: 1, p: -1 } as unknown as Ev, t); } const all = (LINES[hurl ? 'lineCut' : 'lineBall'].t as string[]).map(l => l.replace('{C}', 'Kerry')); expect(said.length).toBeGreaterThan(60); expect(said.length).toBeLessThan(140); expect([...new Set(said)].sort()).toEqual([...all].sort()); }
  });
  it('calls a ruck in hurling, and the man who gets the ball out', () => {
    const c = new Commentary(), said: string[] = []; c.caption = s => { said.push(s); }; const t = { name: () => 'A Byrne', last: () => 'Byrne', county: () => 'Cork', score: () => '', totals: () => [], lead: () => 1, min: () => 20, half: () => 1, ground: 'x', hurl: true, num: () => 1, title: '', cup: false, rain: false, stats: () => null, scorers: () => [], where: () => 'mid' } as unknown as Talk; c.fresh(t);
    const from = (k: Key) => (LINES[k].t as string[]).map(l => l.replace('{P}', 'Byrne')); let on = 0, out = 0; for (let i = 0; i < 200; i++) { c.now += 60; said.length = 0; c.event({ n: i, type: 'ruck', side: 0, p: 9 } as unknown as Ev, t); for (let j = 0; j < 90; j++) c.tick(1 / 60); c.event({ n: i, type: 'pickup', side: 0, p: 9, s: 'ruck' } as unknown as Ev, t); for (let j = 0; j < 240; j++) c.tick(1 / 60); on += +said.some(l => from('ruck').includes(l)); out += +said.some(l => from('ruckOut').includes(l)); for (const l of said) expect([...from('ruck'), ...from('ruckOut')]).toContain(l); }
    expect(on).toBeGreaterThan(90); expect(on).toBeLessThan(170); expect(out).toBeGreaterThan(100); expect(out).toBeLessThan(180);
  });
  it('says what happens when Aussie rules finishes level', () => {
    const c = new Commentary(), said: string[] = []; let half = 4, up = 0; c.caption = s => { said.push(s); }; const zero = { g: 5, two: 0, p: 5, six: true }, t = { name: () => 'A B', last: () => 'B', county: (s: number) => ['Carlton', 'Essendon'][s], score: () => '', totals: () => [zero, zero], afl: true, men: 18, lead: () => up, min: () => 20, half: () => half, ground: 'x', hurl: false, num: () => 1, title: 'Semi-final', cup: false, rain: false, stats: () => null, scorers: () => [], where: () => 'mid' } as unknown as Talk; c.fresh(t);
    const go = (type: string) => { said.length = 0; c.now += 60; c.event({ n: 1, type, side: 0, p: -1 } as unknown as Ev, t); return said[0]; }, from = (k: Key) => LINES[k].t as string[];
    go('throwin'); expect(from('aflLevel')).toContain(go('half')); half = 5; expect(from('aflExtra')).toContain(go('throwin')); expect(from('aflEnds')).toContain(go('half')); half = 6; expect(from('aflExtra2')).toContain(go('throwin')); expect(from('aflAgain')).toContain(go('half')); half = 7; expect(from('aflExtra')).toContain(go('throwin')); up = 6; expect(from('aflFinalWin')).toContain(go('full').replace(/ Carlton,.*/, ''));
  });
  it('has each recording where the list says', () => { const f = readFileSync(new URL('say.bin', dir)); let at = 0; for (const [a, n] of Object.values(V.say)) { expect(a).toBe(at); expect(f[a]).toBe(0xff); at += n; } expect(at).toBe(f.length); const who = new Set(readdirSync(new URL('who', dir))); for (const [k, [a, b]] of Object.entries(V.who)) { const u = new URL(`who/${k}.bin`, dir); expect(existsSync(u), k).toBe(true); expect(readFileSync(u).length, k).toBe(a + b); who.delete(k + '.bin'); } expect([...who]).toEqual([]); });
  it('coaches a drill: a word for good tries, a nudge before the last, and a verdict', () => {
    const c = new Commentary(), said: string[] = []; c.caption = s => { said.push(s); }; const D = { log: [] as boolean[], hits: 0, ok: false, passed: false, s: { need: 3, of: 5 } }, d = D as unknown as Drill, has = (k: 'cOne' | 'cLast' | 'cPass') => said.some(s => (LINES[k].t as string[]).includes(s)), run = () => { for (let i = 0; i < 300; i++) { c.coach(d); c.tick(1 / 60); } };
    run(); expect(said).toEqual([]); for (const ok of [true, false, true, false]) { D.log.push(ok); D.ok = ok; if (ok) D.hits++; run(); } expect(has('cOne')).toBe(true); expect(has('cLast')).toBe(true); D.log.push(true); D.hits++; D.passed = true; run(); c.verdict(d, false); run(); expect(has('cPass')).toBe(true);
  });
});
