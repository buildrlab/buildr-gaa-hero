// The county panel through a season: who is fit, who is suspended, who is in form, who gets the jersey and who gets called up.
import { clubPanel, clubsFor, countyMen } from '../data/clubs';
import { rating, team, type Code } from '../data/teams';
import { Rng, clamp, hash } from '../sim/rng';
import { lineOf, makePanel, makePerson, overall, placeOf } from '../sim/people';
import { OLD_BENCHES } from '../data/oldbenches';
import type { Attr, Person, Sheet } from '../sim/types';

export interface Man {
  /** Place in the published panel, or -1 for a club player who was called up. */ i: number; /** Kept only for a call-up. */ who?: Person; club?: string; slot: number;
  /** Weeks to miss, and why. */ out: number; what: string; /** Matches to miss through suspension. */ ban: number; appealed?: boolean;
  /** From -1, badly out of form, to 1. */ form: number; /** 0 is fresh, 1 is out on his feet. */ tired: number;
  apps: number; goals: number; points: number; reds: number; rated: number[]; /** Rating points the manager adds for a career man who keeps playing well. */ trust?: number;
  /** How far he is above or below what he was in the first year, from -.09 to .09. */ grow?: number; /** Called up in an earlier year, so he is one of the panel now. */ settled?: boolean;
}
export const MATCHDAY = 26;
const man = (i: number, slot: number): Man => ({ i, slot, out: 0, what: '', ban: 0, form: 0, tired: 0, apps: 0, goals: 0, points: 0, reds: 0, rated: [] });
export const newMen = (id: string, code: Code): Man[] => makePanel(id, code).map((p, i) => man(i, placeOf(p, i)));
/** The panel by name, kept with a saved season so that its men can be found again if the published panel changes. */
export const rollOf = (id: string, code: Code) => makePanel(id, code).map(p => p.name);
/** Find each saved man in the panel as it is now. `was` is the panel when the season was saved. Nobody changes place in the list, because the chosen team points to places in it. */
export function reunite(men: Man[], id: string, code: Code, was?: string[], gone: string[] = []): void {
  const P = makePanel(id, code), now = P.map(p => p.name), mine = men.filter(m => m.i >= 0), old = OLD_BENCHES[`${id} ${code}`];
  const before = was ?? (old && mine.every(m => m.i < 24) ? [...now.slice(0, 15), ...old.split(', ')] : now), used = new Set<number>(), lost: Man[] = [];
  for (const m of mine) {
    const name = before[m.i], here = now.indexOf(name), respelled = here < 0 && now[m.i] !== undefined && !before.includes(now[m.i]) && m.i < 15 ? m.i : here;
    if (respelled < 0 || used.has(respelled)) lost.push(m); else { m.i = respelled; m.slot = placeOf(P[m.i], m.i); used.add(m.i); }
  }
  const free = now.map((_, i) => i).filter(i => !used.has(i) && !gone.includes(now[i]));
  // a man who has left the panel gives his place to somebody new, who starts with a clean record
  for (const m of lost) { const i = free.shift(); if (i === undefined) { const slot = m.slot, name = before[m.i] ?? now[0]; m.who = makePerson(name, id + name + code, slot, rating(team(id), code) / 100 - .035, 0); m.i = -1; } else { for (const k of ['who', 'club', 'appealed'] as const) delete m[k]; Object.assign(m, man(i, placeOf(P[i], i))); } }
  for (const i of free) men.push(man(i, placeOf(P[i], i)));
}
export const calledUp = (who: Person, slot: number, club: string): Man => ({ ...man(-1, slot), who, club, form: .3 });
/** A club man the county might call up. The clubs are real. The men and how they play are made up by the game. */
export interface Prospect { p: Person; slot: number; club: string; name: string; /** His mark for his club last weekend. */ mark: number; note: string }
export const MAX_CALLS = 4;
/** Who is going well with the clubs this week. The same eight men are about all year, and five of them catch the eye each week. */
export function scout(county: string, code: Code, year: number, week: number, seed: number, men: Man[]): Prospect[] {
  const r = new Rng(hash(`scout${seed}${county}${code}${year}`)), clubs = clubsFor(code, county).slice().sort((a, b) => rating(b, code) - rating(a, code)).slice(0, 24), base = rating(team(county), code) / 100, seen = new Set(men.filter(m => m.who).map(m => m.who!.name)), out: Prospect[] = []; if (!clubs.length) return out;
  const slots = [2, 5, 8, 10, 13, 3, 11, r.chance(.25) ? 0 : 14]; slots.forEach((slot, i) => { const c = clubs[Math.floor(r.next() ** 1.6 * clubs.length)], names = clubPanel(c.id, code).starters, local = new Set(countyMen(c.id, code)), free = names.map((n, k) => ({ n, k })).filter(x => !local.has(x.n) && !out.some(o => o.name === x.n)), who = free.find(x => x.k === slot) ?? free[i % Math.max(1, free.length)]; const p = who && makePerson(who.n, `call${year}${seed}${who.n}`, slot, base - .14 + r.next() * .1, 0); if (p) out.push({ p, slot, club: c.name, name: p.name, mark: 0, note: '' }); });
  const w = new Rng(hash(`form${seed}${county}${code}${year}/${week}`)); for (const o of out) { o.mark = clamp(Math.round((6.4 + w.normal(1.1) + (o.p.ovr / 100 - base) * 6) * 10) / 10, 4.5, 9.7); const n = 1 + Math.floor(w.next() * 3) + (o.mark > 7.5 ? 2 : 0); o.note = o.slot === 0 ? (o.mark > 7 ? 'kept a clean sheet' : 'steady in goal') : o.slot > 8 ? `scored ${code === 'hurling' ? n + 1 : n === 1 ? 'a' : n} ${n === 1 && code === 'football' ? 'point' : 'points'}` : o.slot > 6 ? (o.mark > 7 ? 'ran the midfield' : 'won his share in the middle') : o.mark > 7 ? 'gave his man nothing' : 'solid at the back'; }
  return out.filter(o => !seen.has(o.name)).sort((a, b) => b.mark - a.mark).slice(0, 5);
}
export const available = (m: Man) => m.out <= 0 && m.ban <= 0;

/** Everyone on the panel as players, in the same order as the men. */
export function people(men: Man[], id: string, code: Code, w: Work = {}, P = makePanel(id, code)): Person[] {
  const lift: Partial<Attr> = {}; for (const t of TRAINING) { const v = (w.train === t.id ? .045 : 0) + Math.min(.04, (w.trained?.[t.id] ?? 0) * .005); for (const a of t.skills) lift[a] = (lift[a] ?? 0) + v; } const tire = w.train === 'rest' ? .5 : w.train === 'fitness' ? 1.25 : 1;
  return men.map(m => m.who ?? P[m.i]).map((p, k) => { const at = { ...p.at }; for (const a in lift) at[a as keyof Attr] = Math.min(.99, at[a as keyof Attr] + lift[a as keyof Attr]!); const g = men[k].grow ?? 0; if (g) for (const a in at) if (a !== 'gk' || at.gk > .3) at[a as keyof Attr] = clamp(at[a as keyof Attr] + g, .2, .99); return { ...p, at, ovr: g ? clamp(Math.round(p.ovr + g * 100), 1, 99) : p.ovr, form: men[k].form, tired: Math.min(1, men[k].tired * tire) }; });
}
/** What the panel works on between matches. It helps most in the next match, and a little of it stays for the year. */
export interface Work { train?: string; trained?: Record<string, number> }
export const TRAINING: { id: string; name: string; note: string; skills: (keyof Attr)[] }[] = [
  { id: 'rest', name: 'Recovery', note: 'Tired legs come back twice as fresh.', skills: [] },
  { id: 'shooting', name: 'Shooting', note: 'Shots and frees are more accurate.', skills: ['sho', 'free'] },
  { id: 'passing', name: 'Passing', note: 'Kicks go where they are aimed, and players pick better options.', skills: ['kick', 'awr'] },
  { id: 'defence', name: 'Defending', note: 'Cleaner tackles, and stronger in the challenge.', skills: ['tac', 'str'] },
  { id: 'highball', name: 'High ball', note: 'Better in the air, for kick-outs and long deliveries.', skills: ['jmp', 'hands'] },
  { id: 'fitness', name: 'Fitness', note: 'More running late in the match, but heavier legs to start.', skills: ['sta', 'spd'] },
];

const TRUST_FROM = 6, TRUST_EACH = 12, TRUST_MOST = 18;
const useful = (p: Person, m: Man, slot: number) => overall(p.at, slot) * (slot === 0 || m.slot === 0 ? (slot === m.slot ? 1 : .3) : lineOf(slot) === lineOf(m.slot) ? 1 : .955) + m.form * 3 - m.tired * 7 + (m.trust ?? 0);
/** What a run of good marks is worth when the team is picked, in rating points. It takes three matches to change the manager's mind, and he remembers most of it over the winter. */
export const trustOf = (rated: number[], was = 0) => { const last = rated.slice(-5); return last.length < 3 ? was : clamp((last.reduce((a, b) => a + b, 0) / last.length - TRUST_FROM) * TRUST_EACH, 0, TRUST_MOST); };
/** The average mark that earns so many points of trust, or nothing when no mark would. */
export const trustMark = (points: number) => (points > TRUST_MOST ? undefined : Math.ceil((points / TRUST_EACH + TRUST_FROM) * 10) / 10);
/** Fifteen starters in position and up to eleven more: last week's team where it can still stand, then the best man for each gap. */
export function autoPick(men: Man[], P: Person[], last: number[] = []): number[] {
  const free = new Set(men.map((_, k) => k).filter(k => available(men[k]))), xi: number[] = Array(15).fill(-1);
  for (let s = 0; s < 15; s++) { const k = last[s]; if (k !== undefined && free.has(k)) { xi[s] = k; free.delete(k); } }
  for (const s of [0, 8, 7, 5, 10, 2, 13, 6, 4, 9, 11, 1, 3, 12, 14]) { if (xi[s] >= 0) continue; let best = -1, bv = -1; for (const k of free) { const v = useful(P[k], men[k], s) + (men[k].i === s ? 4 : 0); if (v > bv) { bv = v; best = k; } } if (best < 0) break; xi[s] = best; free.delete(best); }
  if (xi.some(k => k < 0)) for (let s = 0; s < 15; s++) if (xi[s] < 0) { const k = men.map((_, q) => q).filter(q => !xi.includes(q)).sort((a, b) => men[a].ban - men[b].ban || men[a].out - men[b].out)[0]; if (k !== undefined) xi[s] = k; }
  const rest = [...free].filter(k => !xi.includes(k)).sort((a, b) => useful(P[b], men[b], men[b].slot) - useful(P[a], men[a], men[a].slot)), gk = rest.find(k => men[k].slot === 0), bench = [...(gk !== undefined ? [gk] : []), ...rest.filter(k => k !== gk)].slice(0, MATCHDAY - 15); return [...xi, ...bench];
}
/** The best fifteen regardless of who played last week. */
export const bestPick = (men: Man[], P: Person[]) => autoPick(men, P);
/** The starter a man on the bench is closest to replacing in his own line, and how many rating points better he has to be. */
export function rival(men: Man[], P: Person[], pick: number[], me: number): { k: number; gap: number } | undefined {
  let best: { k: number; gap: number } | undefined; for (let s = 0; s < 15; s++) { const k = pick[s]; if (k === undefined || k === me || lineOf(s) !== lineOf(men[me].slot)) continue; const gap = useful(P[k], men[k], s) + (men[k].i === s ? 4 : 0) - useful(P[me], men[me], s); if (!best || gap < best.gap) best = { k, gap }; }
  return best;
}

const HURTS: [string, number, number][] = [['Dead leg', 1, 5], ['Ankle knock', 1, 5], ['Tight hamstring', 1, 5], ['Hamstring strain', 2, 5], ['Groin strain', 2, 3], ['Calf strain', 2, 3], ['Head knock, standing down', 2, 2], ['Shoulder injury', 3, 3], ['Broken finger', 3, 2], ['Ankle ligaments', 4, 2], ['Knee ligaments', 7, 1]];
/** What the doctor says: the injury and the weeks it takes. */
export function diagnose(r: Rng): [string, number] { let x = r.next() * HURTS.reduce((a, h) => a + h[2], 0); for (const [n, w, k] of HURTS) if ((x -= k) <= 0) return [n, w]; return ['Ankle knock', 1]; }

/** A mark out of ten for the day's work. */
export function mark(l: Sheet, margin: number) { if (l.min < 10) return 0; if (l.kicks + l.hands + l.taps) return clamp(Math.round((5.4 + (l.kicks * 3 + l.hands * 2 + l.marks * 3 + l.tackles * 4 + l.taps + l.goals * 6 + l.behinds - l.fouls * 3) / Math.max(20, l.min) * 80 * .022 + clamp(margin, -40, 40) * .008) * 10) / 10, 3, 10); /* Aussie rules: the weights are those of the AFL's own fantasy points */ return clamp(Math.round((6.1 + l.goals * .9 + l.points * .28 + l.tackles * .22 + l.catches * .15 + l.saves * .45 - l.conceded * .3 + (l.back ?? 0) / 70 * .3 - (l.let ?? 0) * .16 + (l.denied ?? 0) * .18 + (l.found ?? 0) * .16 - (l.sent ?? 0) * .1 - l.wides * .2 - l.fouls * .12 - l.yellow * .3 - l.red * 1.8 + clamp(margin, -8, 8) * .05) * 10) / 10, 3, 10); }
export interface News { k: number; text: string; bad: boolean }
/** Settle up after a match: serve bans, heal, tire, and hand out what the day brought. `sent` is the men in jersey order. */
export function afterMatch(men: Man[], P: Person[], sent: number[], day: Sheet[], margin: number, seed: number, rate = mark): News[] {
  const r = new Rng(hash('after' + seed)), news: News[] = [];
  men.forEach((m, k) => { const served = m.ban > 0 && !sent.includes(k); if (served && --m.ban === 0) { m.appealed = false; news.push({ k, text: 'has served his suspension', bad: false }); } if (m.out > 0 && --m.out === 0) { m.what = ''; news.push({ k, text: 'is fit again', bad: false }); } m.tired *= .4; });
  sent.forEach((k, j) => {
    const m = men[k], l = day[j]; if (!l || l.min <= 0) return; const v = rate(l, margin); m.apps++; m.goals += l.goals; m.points += l.points; if (v) { m.rated.push(v); m.form = clamp(m.form * .6 + (v - 6.6) * .22, -1, 1); } m.tired = clamp(m.tired + l.min / 70 * (.72 - .4 * P[k].at.sta), 0, 1);
    if (l.hurt) { const [what, weeks] = diagnose(r); m.out = weeks; m.what = what; news.push({ k, text: `${what.toLowerCase()}, out for ${weeks} week${weeks > 1 ? 's' : ''}`, bad: true }); }
    // A straight red brings a one-match ban, two if the force was more than minimal, and one more for a repeat in the same year. Two yellows bring none.
    if (l.red && l.straight) { m.reds++; m.ban = (r.chance(.2) ? 2 : 1) + (m.reds > 1 ? 1 : 0); news.push({ k, text: `sent off, suspended for ${m.ban} match${m.ban > 1 ? 'es' : ''}`, bad: true }); }
  }); return news;
}
/** Weeks with no match: bodies mend, but a suspension is served only in matches. */
export function rest(men: Man[], weeks: number) { for (const m of men) { for (let w = 0; w < weeks; w++) { m.tired *= .4; if (m.out > 0 && --m.out === 0) m.what = ''; } } }
/** One hearing for each suspension. */
export function appeal(m: Man, seed: number): boolean { if (m.ban <= 0 || m.appealed) return false; m.appealed = true; if (new Rng(hash('hearing' + seed)).chance(.3)) { m.ban = 0; return true; } return false; }
