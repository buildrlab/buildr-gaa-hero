import { panel, rating, team, type Code } from '../data/teams';
import { countyMen, countyOf, isClub } from '../data/clubs';
import { STARS } from '../data/panels';
import { startsAt } from '../data/places';
import { clamp, hash, Rng } from './rng';
import type { Attr, Person } from './types';

// How each line of the team leans: speed, stamina, strength, jump, hands, kicking, shooting, tackling
const LEAN: Record<string, number[]> = { gk: [-.10, -.1, .02, .04, .04, .05, -.2, -.1], fb: [.02, .0, .04, .02, 0, -.06, -.17, .08], hb: [.03, .04, 0, 0, 0, 0, -.08, .05], mf: [-.01, .05, .06, .08, .04, .01, -.03, .01], hf: [.02, .04, 0, 0, .02, .03, .04, -.02], ff: [.03, -.02, 0, 0, .03, .02, .09, -.09] };
export const lineOf = (slot: number) => (slot === 0 ? 'gk' : slot < 4 ? 'fb' : slot < 7 ? 'hb' : slot < 9 ? 'mf' : slot < 12 ? 'hf' : 'ff');
/** The position a panel member is listed for. The first substitute is the reserve goalkeeper in most published lists; the rest cover each line in turn. */
export const slotOf = (i: number) => (i < 15 ? i : i === 15 ? 0 : [8, 5, 11, 13, 2, 10, 6, 14, 9, 3, 12, 7, 4][(i - 16) % 13]);
/** Sixteen is the reserve goalkeeper in a full match-day list. A short one only names men who came on in matches, and they play out the field. */
const FULL = 24, UTILITY = 10;
/** The place this man covers, going by whether he can keep goal. */
export const placeOf = (p: Person, i: number) => (i < 15 ? i : p.place ?? (i === 15 && p.at.gk <= .4 ? UTILITY : slotOf(i)));

/** How well known he is. Where two men share a name, the list says which county and game it means, and the key holds both. */
const NAMESAKES = Object.keys(STARS).flatMap(k => { const m = /^([a-z]+) (football|hurling) (.+)$/.exec(k); return m ? [{ county: m[1], code: m[2], name: m[3], star: STARS[k] }] : []; });
const starOf = (name: string, key: string) => STARS[name] ?? NAMESAKES.find(n => n.name === name && key.endsWith(n.code) && key.includes(n.county))?.star ?? 0;
/** One player, always the same for the same name and team. `base` is how good the side is, from 0 to 1. */
export function makePerson(name: string, key: string, slot: number, base: number, num: number, starter = false): Person {
  const L = LEAN[lineOf(slot)], r = new Rng(hash(key)), star = starOf(name, key) / 100;
  const v = (lean: number, s = .5) => clamp(base + lean + r.normal(.035) + star * s, .3, .99);
  const at: Attr = { spd: v(L[0]), acc: v(L[0]), sta: v(L[1]), str: v(L[2]), jmp: v(L[3]), hands: v(L[4], .8), kick: v(L[5], .9), sho: v(L[6], 1.1), free: clamp(base - .1 + L[6] * .5 + r.normal(.05) + star * 1.7, .3, .99), tac: v(L[7], .5), awr: v(0, 1), gk: slot === 0 ? v(.03, 1) : .3 };
  return { name, num, ovr: overall(at, slot), at, starter };
}
/** How good these skills are for this position, out of 100. */
export function overall(at: Attr, slot: number) {
  return Math.round(100 * (slot === 0 ? at.gk * .7 + at.kick * .3 : (at.spd + at.sta + at.str + at.hands * 1.4 + at.kick + at.awr + (slot < 7 ? at.tac * 2.4 : slot < 9 ? at.tac + at.sho : at.sho * 2.4)) / (slot >= 7 && slot < 9 ? 8.4 : 8.8)));
}
/** Squads that are put together rather than published, such as provinces and dream teams. */
const SQUADS = new Map<string, Person[]>();
export const setSquad = (id: string, code: Code, P: Person[]) => { SQUADS.set(id + code, P); };
export function makePanel(id: string, code: Code): Person[] {
  const own = SQUADS.get(id + code); if (own) return own.map(p => ({ ...p }));
  const { starters, subs } = panel(id, code), base = rating(team(id), code) / 100;
  const men = new Set(isClub(id) ? countyMen(id, code) : []); const all = [...starters, ...subs]; return all.map((name, i) => {
    const place = i > 15 ? startsAt(id, code, name) : undefined, slot = place ?? (i === 15 && all.length < FULL ? UTILITY : slotOf(i));
    // a county man is as good at home with his club as he is in his county's colours
    if (men.has(name)) { const from = countyOf(id, name, code), p = from && makePanel(from, code).find(q => q.name === name); if (p) return { ...p, num: i + 1, starter: i < 15, ovr: overall(p.at, slot), county: from }; }
    const p = makePerson(name, id + name + code, slot, base - (i < 15 ? 0 : .035), i + 1, i < 15); return place === undefined ? p : { ...p, place };
  });
}
/** The same players, each this much better, for a match between a small club and a great county. */
export const lifted = (P: Person[], by: number): Person[] => P.map(p => { const at = { ...p.at }; for (const k in at) if (k !== 'gk' || at.gk > .3) at[k as keyof Attr] = clamp(at[k as keyof Attr] + by, .3, .99); return { ...p, at, ovr: Math.min(99, Math.round(p.ovr + by * 100)) }; });
/** How good the first fifteen are on average. */
export const strengthOf = (P: Person[]) => P.slice(0, 15).reduce((a, p) => a + p.ovr, 0) / 15;
/** A panel without these men. A substitute from the same line steps up for each of them. */
export function stoodDown(P: Person[], gone: string[]): Person[] {
  const line = P.slice(0, 15) as (Person | null)[], subs = P.slice(15).map((p, k) => ({ p, slot: placeOf(p, k + 15) })).filter(x => !gone.includes(x.p.name)), fit = (x: { slot: number }, i: number) => (lineOf(x.slot) === lineOf(i) ? 0 : (x.slot === 0) !== (i === 0) ? 99 : Math.abs(x.slot - i));
  for (let i = 0; i < 15; i++) if (gone.includes(line[i]!.name)) { const best = subs.slice().sort((a, b) => fit(a, i) - fit(b, i))[0]; if (!best) continue; subs.splice(subs.indexOf(best), 1); line[i] = best.p; }
  return [...line.filter((p): p is Person => !!p), ...subs.map(x => x.p)].map((p, i) => ({ ...p, num: i + 1, starter: i < 15, ovr: i < 15 ? overall(p.at, i) : p.ovr }));
}
