import { describe, expect, it } from 'vitest';
import { heroAt, heroMan, newHero } from '../src/game/career';
import { enlistAll } from '../src/game/custom';
import { counties, moveOn, myFixture, newSeason, nextYear, record, type Season } from '../src/game/season';
import { autoPick, people, reunite, rollOf } from '../src/game/squad';
import { tide, worth, type Winter } from '../src/game/winter';
import { clubsFor } from '../src/data/clubs';
import { rating, team, type Code } from '../src/data/teams';
import { makePanel } from '../src/sim/people';
import { folkOf, newAfl, nextAfl, tideAfl } from '../src/afl/season';
import { AFL_CLUBS } from '../src/afl/clubs';
import { aflId, clubList } from '../src/afl/league';

enlistAll();
const folk = (s: Season) => people(s.men, s.me, s.code);
/** Plays out a year without the match engine, giving the first fifteen a mark each day. */
function year(s: Season, wins = true) { for (let g = 0; g < 60 && !s.over; g++) { const f = myFixture(s); if (!f) break; record(s, (f.a === s.me) === wins ? [[2, 15], [0, 10]] : [[0, 10], [2, 15]]); s.men.slice(0, 15).forEach((m, k) => { m.apps++; m.rated.push(k % 2 ? 7.4 : 5.9); }); moveOn(s); } }
const ten = (code: Code, me: string, seed: number, wins = true) => { const s = newSeason(code, me, 'medium', 2, seed, false), log: { W: Winter; size: number; worth: number }[] = []; for (let y = 0; y < 10; y++) { year(s, wins); expect(s.over).toBe(true); const W = nextYear(s)!, P = folk(s); log.push({ W, size: s.men.length, worth: worth(P, autoPick(s.men, P), makePanel(me, code), rating(team(me), code)) }); } return { s, log }; };

describe('a winter', () => {
  it('leaves the first year exactly as published', () => { for (const c of counties('football')) expect(tide(newSeason('football', 'kerry', 'easy', 2, 9, true), c.id)).toBe(0); });
  it('changes the panel a little, and never shrinks it or runs away over ten years', () => {
    for (const [code, me] of [['football', 'kerry'], ['football', 'leitrim'], ['hurling', 'limerick']] as [Code, string][]) for (const seed of [3, 4]) { const { s, log } = ten(code, me, seed), base = rating(team(me), code);
      for (const { W, size, worth: w } of log) { expect(size).toBe(newSeason(code, me, 'medium', 2, 1, false).men.length); expect(Math.abs(w - base), `${me} ${w} against ${base}`).toBeLessThanOrEqual(7); expect(W.better.length + W.worse.length).toBeGreaterThan(4); expect(W.left.length).toBe(W.came.length); }
      expect(new Set(folk(s).map(p => p.name)).size).toBe(s.men.length); expect(s.men.filter(m => m.slot === 0).length).toBeGreaterThanOrEqual(2); }
  });
  it('keeps the leavers away when the season is loaded again', () => { const { s } = ten('football', 'mayo', 5), names = folk(s).map(p => p.name), copy = structuredClone(s); reunite(copy.men, copy.me, copy.code, rollOf(copy.me, copy.code), copy.gone); expect(folk(copy).map(p => p.name)).toEqual(names); });
  it('moves the rivals, by a few points and both ways', () => { const { s } = ten('hurling', 'clare', 6), T = counties('hurling').filter(c => c.id !== 'clare').map(c => tide(s, c.id)); expect(Math.max(...T)).toBeGreaterThan(1); expect(Math.min(...T)).toBeLessThan(-1); expect(Math.max(...T.map(Math.abs))).toBeLessThanOrEqual(8); });
  it('never touches your own man in a career, or drops him', () => { const id = clubsFor('football', 'mayo')[3].id, h = newHero('Fionn Mac Cumhaill', 'football', 13, id); for (const me of [id, 'mayo']) { const s = newSeason('football', me, 'easy', 2, 4, true); s.men.push(heroMan(h)); for (let y = 0; y < 4; y++) { year(s); nextYear(s); const k = heroAt(s.men, h); expect(k).toBeGreaterThanOrEqual(0); expect(s.men[k].grow ?? 0).toBe(0); } } });
  it('comes out the same from the same season', () => { expect(JSON.stringify(ten('football', 'down', 8).log)).toBe(JSON.stringify(ten('football', 'down', 8).log)); });
});

describe('an Aussie rules summer', () => {
  it('changes the list a little and moves the other clubs', () => {
    const s = newAfl('afl:north', 'medium', 5, 7); expect(tideAfl(s, 'afl:geelong')).toBe(0); const base = clubList('afl:north'), mean = (L: { ovr: number }[]) => L.reduce((n, p) => n + p.ovr, 0) / L.length;
    for (let y = 0; y < 6; y++) { s.men.forEach((m, k) => { m.rated = [k % 3 ? 6.9 : 5.8, 6.4, 6.6]; }); const W = nextAfl(s); expect(W.better.length).toBeGreaterThan(3); expect(W.worse.length).toBeGreaterThan(3); expect(Math.abs(mean(folkOf(s)) - mean(base))).toBeLessThan(4); expect(s.men.length).toBe(base.length); }
    expect(AFL_CLUBS.some(c => tideAfl(s, aflId(c.id)) > 1)).toBe(true); expect(AFL_CLUBS.some(c => tideAfl(s, aflId(c.id)) < -1)).toBe(true);
  });
});
