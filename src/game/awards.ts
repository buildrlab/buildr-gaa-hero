// The team of the year: the best fifteen of the championship, made up by the game from how far each side went, how good each man is and, for your own men, how they played.
import { makePanel } from '../sim/people';
import { Rng, hash } from '../sim/rng';
import type { Season } from './season';
import { people } from './squad';

export interface Award { slot: number; name: string; team: string; mine: boolean; v: number }
export interface Awards { team: Award[]; best: Award; /** Your men who were in the running and missed out. */ close: Award[] }

const MOST = 8;
/** Who gets the awards. The same finished season always gives the same answer. */
export function awards(s: Season): Awards | null {
  const wins: Record<string, number> = {}, r = new Rng(hash(`awards${s.seed}/${s.year}`));
  for (const f of s.past.flatMap(w => w.fx)) if (f.win && f.comp !== 'league' && f.comp !== 'leagueFinal') for (const id of [f.a, f.b]) wins[id] = (wins[id] ?? 0) + (f.win === id ? (f.comp === 'tailteann' || f.comp === 'mcdonagh' ? .4 : 1) * (f.tag === 'Final' ? 1.8 : 1) : 0);
  const ids = Object.keys(wins).sort(); if (!ids.length) return null;
  const all: Award[] = []; for (const id of ids) {
    if (id !== s.me) { makePanel(id, s.code).slice(0, 15).forEach((p, slot) => all.push({ slot, name: p.name, team: id, mine: false, v: p.ovr * .3 + Math.sqrt(wins[id]) * 1.25 + r.normal(1.7) })); continue; }
    const P = people(s.men, id, s.code); s.men.forEach((m, k) => { if (m.rated.length < 3 || m.slot > 14) return; const avg = m.rated.reduce((a, b) => a + b, 0) / m.rated.length; all.push({ slot: m.slot, name: P[k].name, team: id, mine: true, v: P[k].ovr * .3 + Math.sqrt(wins[id]) * 1.25 + (avg - 6.8) * 3 }); });
  }
  // The best man left takes his place, until every place is filled. No side gets more than eight.
  all.sort((a, b) => b.v - a.v); const team: Award[] = [], from: Record<string, number> = {}, picked = new Set<Award>(); for (const a of all) if (!team[a.slot] && (from[a.team] ?? 0) < MOST) { team[a.slot] = a; picked.add(a); from[a.team] = (from[a.team] ?? 0) + 1; }
  for (let slot = 0; slot < 15; slot++) { const a = team[slot] ?? all.find(x => x.slot === slot); if (!a) return null; team[slot] = a; picked.add(a); }
  return { team, best: team.slice().sort((a, b) => b.v - a.v)[0], close: all.filter(a => a.mine && !picked.has(a) && all.filter(x => x.slot === a.slot).indexOf(a) < 3) };
}
