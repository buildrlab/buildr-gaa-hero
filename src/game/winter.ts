// What a winter changes. Men get better or slip, a few step away and clubmen take their places, and the other teams rise and fall. All of it is made up by the game.
import { strengthOf } from '../sim/people';
import { Rng, clamp, hash } from '../sim/rng';
import type { Person } from '../sim/types';
import { calledUp, scout, type Man } from './squad';
import type { Season } from './season';
import { isClub } from '../data/clubs';
import { team } from '../data/teams';

export interface Change { name: string; from: number; to: number }
export interface Winter { better: Change[]; worse: Change[]; left: string[]; came: { name: string; club: string; ovr: number }[]; rising: string[]; falling: string[] }

const MOST = .09, average = (m: Man) => (m.rated.length >= 3 ? m.rated.reduce((a, b) => a + b, 0) / m.rated.length : 0);

/** How far a team is above or below its published strength this year, on the scale of 100. Nobody has moved in the first year, and a good spell fades. */
export function tide(s: Season, id: string): number {
  if (id === s.me) return 0; const from = s.began ?? s.year; let t = 0; for (let y = from + 1; y <= s.year; y++) t = t * .72 + new Rng(hash(`tide${s.seed}/${y}/${id}`)).normal(2.4); return Math.round(clamp(t, -8, 8) * 10) / 10;
}
/** Development over one winter. A good year helps, a year on the bench does not, and nobody keeps climbing for ever. The panel as a whole stays about where it was. */
export function develop(men: Man[], r: Rng, fixed: (m: Man) => boolean) {
  const L = men.filter(m => !fixed(m)), D = L.map(m => { const v = average(m); return r.normal(.017) + (v ? clamp((v - 6.6) * .014, -.016, .022) : -.003) - (m.grow ?? 0) * .22; }), mean = D.reduce((a, b) => a + b, 0) / Math.max(1, D.length); L.forEach((m, i) => { m.grow = Math.round(clamp((m.grow ?? 0) + D[i] - mean * .7, -MOST, MOST) * 1000) / 1000; });
}
/** The man a career is about: he learns by his own rules. */
const hero = (m: Man) => m.i < 0 && !m.club;
/** Who got better and who slipped. */
export function grown(men: Man[], r: Rng, folk: () => Person[]): Winter {
  const out: Winter = { better: [], worse: [], left: [], came: [], rising: [], falling: [] }, was = folk().map(p => p.ovr); develop(men, r, hero); folk().forEach((p, k) => { if (p.ovr !== was[k]) (p.ovr > was[k] ? out.better : out.worse).push({ name: p.name, from: was[k], to: p.ovr }); });
  out.better.sort((a, b) => b.to - b.from - a.to + a.from || b.to - a.to); out.worse.sort((a, b) => a.to - a.from - b.to + b.from || b.to - a.to); return out;
}
/** Call it once the year has turned and before the men's records are wiped. `folk` is the panel as it stands. */
export function winter(s: Season, folk: () => Person[]): Winter {
  const r = new Rng(hash(`winter${s.seed}/${s.year}`)), out = grown(s.men, r, folk), now = folk();
  // Two or three of the men who were used least step away. Real men come and go too, but which ones is anybody's guess, so nobody important does.
  if (!isClub(s.me) && !s.takes) {
    const P = now, rank = s.men.map((m, k) => ({ m, k, v: P[k].ovr + Math.min(6, m.apps) * 1.5 + r.next() * 4 })).sort((a, b) => b.v - a.v), keepers = s.men.filter(m => m.slot === 0).length, spare = rank.slice(18).filter(x => !hero(x.m) && (x.m.slot !== 0 || keepers > 2)).reverse(), news = scout(s.me, s.code, s.year, 0, s.seed, s.men), n = Math.min(2 + (r.chance(.5) ? 1 : 0), news.length, spare.length), gone = new Set<Man>();
    for (let i = 0; i < n; i++) { const { m, k } = spare[i]; gone.add(m); out.left.push(P[k].name); if (m.i >= 0) (s.gone ??= []).push(P[k].name); }
    s.men = s.men.filter(m => !gone.has(m)); for (const L of [out.better, out.worse]) L.splice(0, L.length, ...L.filter(c => !out.left.includes(c.name))); for (const m of s.men) if (m.club) m.settled = true;
    for (const q of news.slice(0, n)) { const by = r.next() * .03, m = calledUp(q.p, q.slot, q.club); m.grow = Math.round(by * 1000) / 1000; m.settled = true; m.form = 0; s.men.push(m); out.came.push({ name: q.p.name, club: q.club, ovr: Math.min(99, q.p.ovr + Math.round(by * 100)) }); }
  }
  const T = (d: number) => (x: string) => ({ x, d: (tide(s, x) - tide({ ...s, year: s.year - 1 }, x)) * d }), list = (d: number) => (isClub(s.me) ? [] : s.divisions.flat()).filter(x => x !== s.me).map(T(d)).filter(q => q.d > 2).sort((a, b) => b.d - a.d).slice(0, 3).map(q => team(q.x).name); out.rising = list(1); out.falling = list(-1);
  return out;
}
/** What the first fifteen are worth now, against what they were worth in the published panel. */
export const worth = (P: Person[], pick: number[], base: Person[], rated: number) => clamp(Math.round(rated + strengthOf(pick.slice(0, 15).map(k => P[k])) - strengthOf(base)), 20, 99);
