import { describe, expect, it } from 'vitest';
import { ROLES, afterAflDay, aflAt, aflMan, aflNameProblem, aflOvr, aflOverall, aflTask, draftOrder, joinClub, lifeline, newAflHero, offersFor, toBeatAt, turnAflYear, validAflHero, withHero } from '../src/afl/career';
import { AFL_SQUAD, aflId, clubList } from '../src/afl/league';
import { startMatch } from '../src/afl/match';
import { folkOf, newAfl, nextAfl, pickAfl, validAfl } from '../src/afl/season';
import { AFL_CLUBS } from '../src/afl/clubs';
import { LAST_AGE, SKILLS, improve } from '../src/game/career';
import { enlistAll } from '../src/game/custom';
import { newSheet, noInput, type MatchOpts, type Sheet } from '../src/sim/types';
enlistAll();
const NAME = 'Fionn Mac Cumhaill', ids = AFL_CLUBS.map(c => aflId(c.id)), hero = (role = 'M', club = 'afl:geelong') => newAflHero(NAME, role, club), day = (x: Partial<Sheet> = {}): Sheet => ({ ...newSheet(), min: 60, ...x });
const year = (role = 'M', club = 'afl:geelong') => { const h = hero(role, club), s = newAfl(club, 'easy', 3.5, 5); s.men.push(aflMan(h)); return { h, s, k: aflAt(s.men, h) }; };
const work = (h: ReturnType<typeof hero>, xp: number) => { h.xp = xp; for (let i = 0; i < 40; i++) for (const k of SKILLS) improve(h, k.id); };

describe('an Aussie rules career', () => {
  it('rates him on the same scale as the clubs rate their own', () => { for (const id of ids) for (const p of clubList(id)) expect(Math.abs(aflOverall(p.at, p.role ?? 'M') - p.ovr), p.name).toBeLessThan(6); for (const r of ROLES) { const v = aflOvr(hero(r)); expect(v).toBeGreaterThan(66); expect(v).toBeLessThan(76); } });
  it('puts him on the bench at every club, and in the side once he has earned it', () => {
    for (const id of ids) for (const role of ROLES) { const { h, s, k } = year(role, id), P = folkOf(s), side = withHero(pickAfl(s.men, P), k, true, P); expect(side.length).toBe(AFL_SQUAD); expect(new Set(side).size).toBe(AFL_SQUAD); expect(side.indexOf(k), `${id} ${role}`).toBeGreaterThanOrEqual(18); expect(side.some(q => P[q].role === 'R')).toBe(true);
      work(h, 2000); s.men[k] = aflMan(h); const Q = folkOf(s); expect(pickAfl(s.men, Q).indexOf(k), `${id} ${role} at his best`).toBeLessThan(18); expect(pickAfl(s.men, Q)).toContain(k); }
  });
  it('leaves him out when he is hurt', () => { const { s, k } = year(); s.men[k].out = 2; const P = folkOf(s); expect(withHero(pickAfl(s.men, P), k, false, P)).not.toContain(k); });
  it('drafts from the weakest club up, and gives him a number nobody has', () => { const D = draftOrder(); expect(new Set(D).size).toBe(18); expect(D[0]).not.toBe(D[17]); for (const id of ids) expect(clubList(id).some(p => p.num === hero('M', id).num)).toBe(false); });
  it('pays for a good day and for what the coach asked, and little for a day not played', () => { const a = hero(), b = hero(), c = hero(); expect(aflTask(a, 3.5).done(day({ kicks: 9 }))).toBe(true); afterAflDay(a, day({ kicks: 9 }), 8, 10, false, 3.5, 1); afterAflDay(b, day(), 5, 10, false, 3.5, 1); afterAflDay(c, undefined, 0, 10, false, 3.5, 1); expect(a.earned).toBeGreaterThan(b.earned + 2); expect(c.earned).toBe(6); });
  it('brings offers to a good player, never in his first two years, and only from clubs that would start him', () => { const h = hero(); work(h, 900); expect(offersFor(h, 2027)).toEqual([]); h.age = 21; const o = offersFor(h, 2029); expect(o.length).toBe(2); for (const id of o) { expect(id).not.toBe(h.club); expect(aflOvr(h)).toBeGreaterThan(toBeatAt(id, 'M')); } joinClub(h, o[0]); expect(h.club).toBe(o[0]); expect(clubList(o[0]).some(p => p.num === h.num)).toBe(false); expect(offersFor(newAflHero(NAME, 'M', 'afl:geelong'), 2027)).toEqual([]); });
  it('finds another club for a man who is let go, and ends when the legs are gone', () => { const h = hero('R'); h.xp = 0; const m = { ...aflMan(h), rated: [5, 5, 5], apps: 3 }; h.at.jmp = h.at.str = .5; turnAflYear(h, m, 2027); turnAflYear(h, m, 2028); expect(turnAflYear(h, m, 2029)).toBe('out'); expect(ids).toContain(lifeline(h)); let last = ''; for (let y = 0; y < 30 && last !== 'retire'; y++) last = turnAflYear(h, undefined, 2030 + y); expect(last).toBe('retire'); expect(h.age).toBe(LAST_AGE + 1); });
  it('is kept through a save and from year to year', () => { const { h, s } = year(), t = JSON.parse(JSON.stringify(s)); expect(validAfl(t)).toBe(true); nextAfl(t); expect(aflAt(t.men, h)).toBeGreaterThan(0); expect(validAflHero(JSON.parse(JSON.stringify(h)))).toBe(true); for (const bad of [null, {}, { ...h, role: 'X' }, { ...h, club: 'kerry' }]) expect(validAflHero(bad)).toBe(false); });
  it('asks for a full name nobody else has', () => { expect(aflNameProblem('Fionn')).not.toBe(''); expect(aflNameProblem(clubList('afl:sydney')[4].name)).not.toBe(''); expect(aflNameProblem(NAME)).toBe(''); });
});

describe('playing Aussie rules as one player', () => {
  const go = (role: string, simple = true) => { const { h, s, k } = year(role), P = folkOf(s), pick = withHero(pickAfl(s.men, P), k, true, P), sq = pick.map((q, i) => ({ ...P[q], starter: i < 18 })); return { h, m: startMatch({ code: 'afl', home: s.me, away: 'afl:sydney', seed: 4, halfSecs: 60, level: 'medium', human: [true, false], simple: [simple, false], hero: { side: 0, name: h.name, slot: pick.indexOf(k) }, squads: [sq, null], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as MatchOpts) }; };
  it('brings him on for the second quarter, leaves him on, and gives you nobody else', () => { for (const role of ['M', 'T', 'R']) { const { h, m } = go(role); expect(m.hero(0)).toBe(-1); m.o.human = [false, false]; for (let t = 0; t < 60000 && m.phase !== 'break'; t++) m.step(); m.o.human = [true, false]; m.resume(); const seen = new Set<string>(); for (let t = 0; t < 90000 && m.phase !== 'full'; t++) { m.step([{ ...noInput(), x: 1 }, noInput()]); if (m.phase === 'break') m.resume(); const a = m.hs[0].active; if (m.phase === 'play' && a >= 0) seen.add(m.pl[a].who.name); } expect(m.phase).toBe('full'); expect([...seen], role).toEqual([h.name]); expect(m.pl.filter(p => p.side === 0 && p.off <= 0).length).toBe(18); } });
});
