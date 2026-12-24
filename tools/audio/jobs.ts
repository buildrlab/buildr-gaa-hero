// Lists every piece of speech the game needs, for voice.py to record. Usage: tsx tools/audio/jobs.ts > jobs.json
import { FOOTBALL_PANELS, HURLING_PANELS } from '../../src/data/panels';
import { SURNAMES } from '../../src/data/clubnames';
import { GROUNDS } from '../../src/data/grounds';
import { TEAMS } from '../../src/data/teams';
import { DRILLS } from '../../src/sim/drills';
import { bits, GOALS, idOf, LINES, POINTS, type Say, welcomeTo } from '../../src/audio/lines';
const pieces = new Map<string, { v: 0 | 1; x: number; say: string }>();
for (const L of Object.values(LINES) as Say[]) for (const T of L.t) for (const t of T.includes('{K}') ? TEAMS.map(c => T.replace('{K}', c.name)) : [T]) for (const b of bits(t)) if ('say' in b) { const id = idOf(L.v, b.say), was = pieces.get(id); if (!was || was.x < L.x) pieces.set(id, { v: L.v, x: L.x, say: b.say }); }
for (const s of [...GOALS.slice(1), ...POINTS]) pieces.set(idOf(0, s), { v: 0, x: .4, say: s });
for (const g of GROUNDS) pieces.set(idOf(0, welcomeTo(g.name)), { v: 0, x: .4, say: welcomeTo(g.name) });
for (const d of DRILLS) for (const h of [false, true]) pieces.set(idOf(1, d.goal(h)), { v: 1, x: .2, say: d.goal(h) });
const names = new Map<string, number>(); const last = (n: string) => n.split(' ').slice(1).join(' ');
for (const P of [FOOTBALL_PANELS, HURLING_PANELS]) for (const v of Object.values(P)) for (const n of v.split(/[,|]/).map(s => s.trim()).filter(Boolean)) names.set(last(n), (names.get(last(n)) ?? 0) + 1);
for (const L of Object.values(SURNAMES)) for (const l of L) names.set(l, (names.get(l) ?? 0) + .3);
console.log(JSON.stringify({ pieces: Object.fromEntries(pieces), names: [...names].sort((a, b) => b[1] - a[1]).map(n => n[0]), teams: TEAMS.map(t => t.name) }));
