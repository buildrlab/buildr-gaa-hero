import { lineOf, makePanel, placeOf } from '../src/sim/people';
import { describe, expect, it } from 'vitest';
import { LEGENDS } from '../src/data/legends';
import { isKnown, CLUBS, club, clubOf, clubPanel, clubsFor, countyMen, countyOf, findClubs } from '../src/data/clubs';
import { FOOTBALL_CLUBMEN, HURLING_CLUBMEN } from '../src/data/clubmen';
import { FOOTBALL_PANELS, HURLING_PANELS } from '../src/data/panels';
import { SURNAMES } from '../src/data/clubnames';
import { TEAMS, colourGap } from '../src/data/teams';

const CODES = ['football', 'hurling'] as const, PANELS = { football: FOOTBALL_PANELS, hurling: HURLING_PANELS }, MEN = { football: FOOTBALL_CLUBMEN, hurling: HURLING_CLUBMEN };
const names = (s: string) => s.split(/[|,]/).map(x => x.trim()).filter(Boolean), fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

describe('clubs', () => {
  it('covers all 32 counties, each club once', () => {
    expect(new Set(CLUBS.map(c => c.county)).size).toBe(32); expect(new Set(CLUBS.map(c => c.id)).size).toBe(CLUBS.length); expect(CLUBS.length).toBeGreaterThan(1500);
    for (const c of CLUBS) { expect(TEAMS.some(t => t.id === c.county), c.id).toBe(true); expect(SURNAMES[c.county].length).toBeGreaterThan(15); }
  });
  it('gives every club a full jersey, a readable number and a fair rating', () => {
    for (const c of CLUBS) {
      for (const k of [c.kit, c.alt]) { for (const v of [k.a, k.b, k.shorts, k.shortsTrim, k.socks, k.hoop, k.num, k.collar]) expect(v, c.id).toMatch(/^#[0-9a-f]{6}$/); expect(k.pattern, c.id).toBeTruthy(); expect(colourGap(k.num, k.a), `${c.id} number`).toBeGreaterThan(.2); }
      expect(colourGap(c.kit.a, c.alt.a), `${c.id} change jersey`).toBeGreaterThan(.2);
      for (const r of [c.fb, c.hu].filter(Boolean)) { expect(r).toBeGreaterThanOrEqual(38); expect(r).toBeLessThanOrEqual(72); }
      expect(c.fb + c.hu, c.id).toBeGreaterThan(0);
    }
  });
  it('names a full panel for every club, the same every time, with nobody twice', () => {
    for (const code of CODES) { const real = new Set(Object.values(PANELS[code]).flatMap(names).map(fold)); for (const c of clubsFor(code)) {
      const p = clubPanel(c.id, code), all = [...p.starters, ...p.subs]; expect(p.starters.length).toBe(15); expect(all.length, c.id).toBeGreaterThanOrEqual(24); expect(new Set(all.map(fold)).size, c.id).toBe(all.length); expect(clubPanel(c.id, code)).toEqual(p);
      const men = new Set(countyMen(c.id, code)); for (const m of men) expect(all, c.id).toContain(m); for (const n of all) if (!men.has(n)) expect(real.has(fold(n)), `${n} at ${c.id}`).toBe(false);
    } }
  });
  it('sends county players home to a club that exists, spelled as on the panel', () => {
    for (const code of CODES) for (const [county, s] of Object.entries(MEN[code])) for (const part of s.split('; ')) for (const n of part.split('=')[1].split(', ')) {
      expect(names(PANELS[code][county]), `${county} ${n}`).toContain(n); const id = clubOf(county, n, code)!; expect(club(id), `${n}: ${part}`).toBeTruthy(); expect(countyMen(id, code)).toContain(n); expect(countyOf(id, n, code)).toBe(county);
    }
    expect(clubOf('kerry', 'David Clifford', 'football')).toBe('c:kerry:fossa'); expect(clubOf('galway', 'Shane Walsh', 'football')).toBe('c:dublin:kilmacud-crokes');
  });
  it('never gives a made-up man the name of a player people remember', () => {
    const L = new Set(LEGENDS.map(fold)); for (const code of CODES) for (const c of clubsFor(code)) { const p = clubPanel(c.id, code), men = new Set(countyMen(c.id, code)); expect([...p.starters, ...p.subs].filter(n => !men.has(n) && L.has(fold(n))), c.id).toEqual([]); } expect(isKnown('Colm Cooper')).toBe(true); expect(isKnown('David Clifford')).toBe(true);
  });
  it('plays county men at their clubs in or beside the line they play in for the county', () => {
    const L = ['gk', 'fb', 'hb', 'mf', 'hf', 'ff'], far: string[] = []; for (const code of CODES) for (const c of clubsFor(code)) { const at = clubPanel(c.id, code).starters; for (const n of countyMen(c.id, code)) { const k = at.indexOf(n), P = makePanel(countyOf(c.id, n, code)!, code), i = P.findIndex(p => p.name === n), was = L.indexOf(lineOf(placeOf(P[i], i))), now = L.indexOf(lineOf(k)); if (k >= 0 && (Math.abs(was - now) > 1 || !was !== !now)) far.push(`${n} at ${c.id}`); } }
    expect(far).toEqual([]);
  });
  it('finds a club by any part of its name, with or without fadas', () => {
    expect(findClubs('ballygunner')[0].id).toBe('c:waterford:ballygunner'); expect(findClubs('gaoth dob')[0].county).toBe('donegal'); expect(findClubs('naomh eanna').some(c => c.county === 'wexford')).toBe(true);
    expect(findClubs("o'loughlin", 'hurling')[0].county).toBe('kilkenny'); expect(findClubs('')).toEqual([]); expect(findClubs('ballyhale', 'hurling').length).toBe(1);
  });
});
