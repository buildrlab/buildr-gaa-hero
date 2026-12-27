import { describe, expect, it } from 'vitest';
import { clubsFor } from '../src/data/clubs';
import { LAST_AGE, afterDay, barOf, dayOf, soFar, heroAt, heroMan, improve, markFor, markSpent, nameProblem, newHero, ovrOf, skillsFor, spendAll, suggestName, taskNow, tasksFor, turnYear, validHero, wanted } from '../src/game/career';
import { everyone } from '../src/game/custom';
import { newSeason, nextYear } from '../src/game/season';
import { Match } from '../src/sim/match';
import { bestPick, trustMark, rival, trustOf, type Man } from '../src/game/squad';
import { makePanel } from '../src/sim/people';
import { Rng } from '../src/sim/rng';
import { noInput, type MatchOpts, type Person, type Sheet } from '../src/sim/types';
import { Bot } from '../tools/bots';

const opts = (o: Partial<MatchOpts>): MatchOpts => ({ code: 'football', home: 'kerry', away: 'cork', seed: 8, halfSecs: 120, level: 'medium', human: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: true, ...o });
const CLUB = clubsFor('football', 'mayo')[3].id, man = (slot = 13) => newHero('Fionn Mac Cumhaill', 'football', slot, CLUB);
const day = (x: Partial<Sheet> = {}) => ({ ...new Match(opts({})).sheets[0][0], min: 60, ...x }) as Sheet;

describe('a career', () => {
  it('starts short of the county, and hard work gets a player there', () => {
    const h = man(); expect(wanted(h, 6.8)).toBe(false); expect(barOf(h)).toBeGreaterThan(ovrOf(h)); h.xp = 400; const was = ovrOf(h); for (let i = 0; i < 25; i++) for (const k of ['shoot', 'pace', 'hands', 'kick', 'strength']) improve(h, k); expect(ovrOf(h)).toBeGreaterThan(was + 10); expect(wanted(h, 6.8)).toBe(true); expect(turnYear(h, undefined, 2027, CLUB)).toBe('up'); expect(h.stage).toBe('county');
  });
  it('never lets a player spend points they do not have', () => { const h = man(); h.xp = 0; expect(improve(h, 'pace')).toBe(false); h.xp = 1; expect(improve(h, 'pace')).toBe(true); expect(h.xp).toBe(0); });
  it('pays more for doing what the manager asked, and nothing for a day not played', () => {
    const a = man(), b = man(); a.goal = b.goal = 0; expect(taskNow(a).text).toContain('Score'); afterDay(a, day({ points: 3 }), 2, false, 5); afterDay(b, day(), 2, false, 5); expect(a.earned).toBeGreaterThan(b.earned + 2); const c = man(), e = c.earned; afterDay(c, undefined, 2, false, 5); expect(c.earned).toBe(e);
  });
  it('slows a player down after thirty', () => { const h = man(); h.age = 30; const spd = h.at.spd; for (let y = 0; y < 6; y++) turnYear(h, undefined, 2039 + y, CLUB); expect(spd - h.at.spd).toBeGreaterThan(.1); });
  it('ends when the legs are gone', () => { const h = man(); h.xp = 0; let last = ''; for (let y = 0; y < 30 && last !== 'retire'; y++) last = turnYear(h, undefined, 2027 + y, CLUB); expect(last).toBe('retire'); expect(h.age).toBe(LAST_AGE + 1); });
  it('keeps the player in the panel from year to year, and through a save', () => { const h = man(), s = newSeason('football', CLUB, 'easy', 2, 4, true); s.men.push(heroMan(h)); nextYear(s); expect(heroAt(s.men, h)).toBeGreaterThan(14); expect(validHero(JSON.parse(JSON.stringify(h)))).toBe(true); expect(validHero({ ...h, slot: 15 })).toBe(false); expect(validHero(null)).toBe(false); });
  it('asks for a full name nobody on the team has', () => { expect(nameProblem('Fionn', CLUB, 'football')).not.toBe(''); expect(nameProblem(makePanel(CLUB, 'football')[4].name, CLUB, 'football')).not.toBe(''); expect(nameProblem('Fionn Mac Cumhaill', CLUB, 'football')).toBe(''); });
});

describe('playing as one player', () => {
  const start = (code: MatchOpts['code'], at: number) => { const name = makePanel('kerry', code)[at].name; return { name, m: new Match(opts({ code, hero: { side: 0, name, slot: 13 } })) }; };
  it('gives you that player and no other, in both codes', () => {
    for (const code of ['football', 'hurling'] as const) { const { m, name } = start(code, 13), b = new Bot('decent', 0, 3), seen = new Set<string>(); for (let t = 0; t < 90000 && m.phase !== 'full'; t++) { m.step([b.read(m), noInput()]); const a = m.hs[0].active; if (a >= 0) seen.add(m.pl[a].who.name); if (m.phase === 'break') m.resume(); } expect(m.phase).toBe('full'); expect([...seen]).toEqual([name]); }
  });
  it('brings a substitute on for the second half', () => { const { m, name } = start('football', 20); expect(m.hero(0)).toBe(-1); for (let t = 0; t < 90000 && m.phase !== 'break'; t++) m.step(); m.resume(); for (let i = 0; i < 60; i++) m.step(); const h = m.hero(0); expect(h).toBeGreaterThan(-1); expect(m.pl[h].who.name).toBe(name); });
  it('does not cost the team a free every time a full back or a corner forward follows the ball over halfway', () => {
    for (const slot of [2, 13]) { let given = 0; for (let k = 0; k < 4; k++) { const m = new Match(opts({ seed: k * 7 + 1, halfSecs: 180, simple: [true, false], hero: { side: 0, name: makePanel('kerry', 'football')[slot].name, slot } })), b = new Bot('newcomer', 0, k + 3); let seen = 0; for (let t = 0; t < 90000 && m.phase !== 'full'; t++) { m.step([b.read(m), noInput()]); if (m.phase === 'break') m.resume(); for (const e of m.evs) if (e.n > seen) { seen = e.n; if (e.type === 'foul' && e.side === 0 && /three up|four back/.test(e.s ?? '')) given++; } } } expect(given, `jersey ${slot + 1}`).toBeLessThan(8); }
  });
  it('asks little of a new man, and more once he has made his name', () => {
    const f = man(13); f.goal = 0; expect(taskNow(f).done(day({ points: 1 }))).toBe(true); for (let i = 0; i < 4; i++) { f.goal = 0; afterDay(f, day({ points: 6 }), 3, false, i); } f.goal = 0; expect(taskNow(f).done(day({ points: 1 }))).toBe(false); expect(taskNow(f).done(day({ points: 4 }))).toBe(true);
    for (let i = 0; i < 6; i++) { f.goal = 0; afterDay(f, day(), -3, false, i); } f.goal = 0; expect(taskNow(f).done(day({ points: 1 }))).toBe(true); // and less again when it has got beyond him
  });
  it('lets a goalkeeper mind his goal, dive for a low shot and work on saving', () => {
    const g = man(0), was = ovrOf(g); expect(validHero(g)).toBe(true); expect(taskNow(g).done(day({ conceded: 0, saves: 2, fouls: 0 }))).toBe(true); g.xp = 60; for (let i = 0; i < 20; i++) improve(g, 'save'); expect(ovrOf(g)).toBeGreaterThan(was + 6);
    let far = 0, frees = 0, held = 0; for (let k = 0; k < 18; k++) { const m = new Match(opts({ seed: k * 7 + 1, halfSecs: 180, simple: [true, false], hero: { side: 0, name: makePanel('kerry', 'football')[0].name, slot: 0 } })), b = new Bot('newcomer', 0, k + 3); let seen = 0; for (let t = 0; t < 90000 && m.phase !== 'full'; t++) { m.step([b.read(m), noInput()]); if (m.phase === 'break') m.resume(); if (m.phase === 'play' && m.owner >= 15 && m.u(0, m.pl[m.owner].x) < -30 && m.dist(m.pl[m.owner], m.pl[0]) > 12) { held++; if (m.u(0, m.pl[0].x) > -45) far++; } for (const e of m.evs) if (e.n > seen) { seen = e.n; if (e.type === 'foul' && e.side === 0 && e.s === 'four back') frees++; } } }
    expect(frees).toBeLessThan(18); expect(far / held).toBeLessThan(.1);
  });
});

describe('a name to start with', () => {
  it('is made up, has two parts, and is never a real county man\'s', () => {
    const real = new Set([...everyone('football'), ...everyone('hurling')].map(x => x.name.toLowerCase())), taken = (n: string) => real.has(n.toLowerCase());
    for (const county of ['kerry', 'dublin', 'antrim', 'leitrim', '']) { const r = new Rng(9), got = new Set<string>(); for (let i = 0; i < 40; i++) { const n = suggestName(county, taken, () => r.next()); expect(n.split(' ').length).toBeGreaterThan(1); expect(taken(n)).toBe(false); got.add(n); } expect(got.size).toBeGreaterThan(20); }
    expect(suggestName('kerry', () => true)).toBe('');
  });
});

describe('why the manager was not happy', () => {
  it('names the part that was missing, never the part that was done', () => {
    for (const slot of [0, 2, 5, 8, 10, 13]) for (const ask of [0, 1, 2, 3]) for (const code of ['football', 'hurling'] as const) { const h = newHero('Sean Test', code, slot, clubsFor(code, 'kerry')[0].id); h.ask = ask;
      for (const T of tasksFor(h)) for (const some of [{}, { points: 1 }, { wides: 2 }, { fouls: 2 }, { tackles: 1 }]) { const day = { goals: 0, points: 0, wides: 0, fouls: 0, tackles: 0, catches: 0, saves: 0, conceded: 0, min: 60, ...some } as unknown as Parameters<typeof T.done>[0]; if (!T.done(day)) expect(T.so(day), `${T.text} ${JSON.stringify(some)}`).not.toMatch(/^0 (wide|free)s?( given away)?$/); } }
  });
});

describe('points spent for you', () => {
  it('bring the call from the county closer, and saying so spends nothing', () => { const h = newHero('Tomas Test', 'football', 13, CLUB); h.xp = 40; const at = { ...h.at }; expect(markSpent(h)).toBeLessThan(markFor(h)); expect(h.xp).toBe(40); expect(h.at).toEqual(at); });
  it('spends every one, on more than one skill, and makes him better where he plays', () => {
    for (const slot of [0, 2, 7, 13]) { const h = newHero('Tomas Test', 'football', slot, CLUB); h.xp = 20; const was = ovrOf(h), got = spendAll(h, skillsFor(h), ovrOf); expect(h.xp).toBe(0); expect(got.length).toBeGreaterThan(1); expect(ovrOf(h)).toBeGreaterThan(was); if (slot === 2) expect(got).toContain('tackle'); if (slot === 0) expect(got).toContain('save'); }
  });
});

describe('how his day went', () => {
  const sheet = (o: Partial<Sheet>) => ({ min: 60, goals: 0, points: 0, tackles: 0, fouls: 0, wides: 0, saves: 0, conceded: 0, catches: 0, ...o }) as Sheet;
  it('says at half-time what the manager wants and how far he has got', () => {
    const T = tasksFor(newHero('Tomas Test', 'football', 13, CLUB))[0];
    expect(soFar(T, sheet({}))).toBe('The manager wants: Score 1 point or more. A goal counts as three. So far: 0 points.'); expect(soFar(T, sheet({ points: 1 }))).toMatch(/So far you have done it\.$/); expect(soFar(T, sheet({ min: 0 }))).toMatch(/You come on now\.$/);
  });
  it('tells him his mark and his points to spend at the end, and nothing twice', () => {
    const h = newHero('Tomas Test', 'football', 13, CLUB); afterDay(h, sheet({ points: 2 }), 3, false, 1); const line = dayOf(h.said);
    expect(line).toMatch(/^You did what the manager asked/); expect(line).toContain('You scored 0-02.'); expect(line).toMatch(/Your mark was \d/); expect(line).not.toContain(h.said[0]); afterDay(h, undefined, 0, false, 1); expect(dayOf(h.said)).toBe('You did not play in this one.');
  });
  it('says what was asked, and what came of it, when he falls short', () => {
    const h = newHero('Tomas Test', 'football', 13, CLUB); afterDay(h, sheet({}), -3, false, 1); expect(dayOf(h.said)).toContain('The manager asked: “Score 1 point or more.” This time: 0 points.');
  });
});

describe('what the manager asks next', () => {
  it('is never the same thing twice running', () => {
    for (const slot of [0, 2, 5, 8, 10, 13]) { const h = newHero('Tomas Test', 'football', slot, CLUB); for (let i = 0; i < 60; i++) { const was = taskNow(h).text; afterDay(h, { min: 60, goals: 0, points: i % 3, wides: 1, tackles: i % 2, fouls: 1, saves: i % 2, conceded: 1, catches: 0 } as Sheet, i % 5 - 2, false, i); expect(taskNow(h).text).not.toBe(was); } }
  });
});
describe('a man on the bench', () => {
  it('wins a place with a run of good marks, and the mark he is told is enough', () => {
    const P = makePanel('kerry', 'football'), men = P.map((p, i) => ({ i, slot: i < 15 ? i : 13, out: 0, what: '', ban: 0, form: 0, tired: 0, apps: 0, goals: 0, points: 0, reds: 0, rated: [] })) as Man[], me = P.length;
    const folk = [...P, { ...P[13], name: 'Tomas Test', at: Object.fromEntries(Object.entries(P[13].at).map(([k, v]) => [k, v - .08])) as unknown as Person['at'] }]; men.push({ ...men[13], i: -1, slot: 13 }); const pick = bestPick(men, folk), want = trustMark(rival(men, folk, pick, me)!.gap)!; expect(pick.slice(0, 15)).not.toContain(me);
    expect(want).toBeGreaterThan(6); men[me].trust = trustOf(Array(5).fill(want + .05)); expect(bestPick(men, folk).slice(0, 15)).toContain(me);
    expect(trustOf([9, 9], 4)).toBe(4); expect(trustOf([4, 5, 4])).toBe(0); expect(trustMark(30)).toBeUndefined();
  });
  it('is told the place nearest to him, and that much better does win it', () => {
    const P = makePanel('kerry', 'football'), men = P.map((p, i) => ({ i, slot: i < 15 ? i : 13, out: 0, what: '', ban: 0, form: 0, tired: 0, apps: 0, goals: 0, points: 0, reds: 0, rated: [] })) as Man[], me = P.length;
    const low = Object.fromEntries(Object.entries(P[13].at).map(([k, v]) => [k, v - 8])) as unknown as Person['at']; const folk = [...P, { ...P[13], name: 'Tomas Test', at: low }]; men.push({ ...men[13], i: -1, slot: 13 }); const pick = bestPick(men, folk); expect(pick.slice(0, 15)).not.toContain(me);
    const r = rival(men, folk, pick, me)!; expect(r.gap).toBeGreaterThan(0); folk[me] = { ...folk[me], at: Object.fromEntries(Object.entries(low).map(([k, v]) => [k, (v as number) + Math.ceil(r.gap) + 1])) as unknown as Person['at'] }; expect(bestPick(men, folk).slice(0, 15)).toContain(me);
  });
});

describe('a career goalkeeper facing a shot', () => {
  // The same shots at goal from 14 to 19 metres every time, all over the goal.
  const kept = (way: number) => { let saved = 0; for (let n = 0; n < 45; n++) { const m = new Match(opts({ home: 'cork', away: 'clare', seed: n + 1, human: [false, true], simple: [true, true], hero: { side: 1, name: makePanel('clare', 'football')[0].name, slot: 0 } })); for (let i = 0; i < 200; i++) m.step();
    const dir = m.dir[0], gx = m.pitch.hl * dir, g = m.pl[m.n], p = m.pl[13]; m.set = null; m.phase = 'play'; m.owner = -1; m.shot = null; for (const q of m.pl) if (q !== g && q !== p) { q.x = m.dir[q.side] * (q.slot < 8 ? -8 : 8); q.z = (q.slot - 7) * 5; q.act = 0; q.noTouch = 9; }
    const hold = () => { p.x = gx - dir * (14 + n % 6); p.z = p.vx = p.vz = p.act = 0; p.think = 9; p.run = null; p.face = dir > 0 ? 0 : Math.PI; }; hold(); g.act = 0; g.x = gx - dir * 1.5; g.z = 0; m.give(p); for (let i = 0; i < 45; i++) { m.phase = 'play'; m.set = null; if (m.owner !== p.id) { m.owner = -1; m.give(p); } hold(); m.step(); } m.shootLow(p, 0, .8, 0); const z = p.arg!.z = ((n * 7) % 11 - 5) * .5; p.arg!.y = .3 + (n % 4) * .4;
    const seen = m.evN; let done = ''; for (let t = 0; t < 300 && !done; t++) { m.step([noInput(), { ...noInput(), shoot: !!way && !m.shot && t % 12 < 6, z: Math.sign(z) * way }]); done = m.evs.find(e => e.n > seen && ['goal', 'save', 'wide', 'post'].includes(e.type))?.type ?? ''; } if (done === 'save') saved++; } return saved; };
  it('saves more by diving the right way than by leaving it alone, and next to nothing the wrong way', () => { const alone = kept(0), right = kept(1), wrong = kept(-1); expect(right).toBeGreaterThan(alone); expect(wrong).toBeLessThan(alone / 2); });
});
