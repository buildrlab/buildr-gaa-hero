// Lists every piece of speech the game needs, for voice.py to record. Usage: tsx tools/audio/jobs.ts > jobs.json
import { FOOTBALL_PANELS, HURLING_PANELS } from '../../src/data/panels';
import { SURNAMES } from '../../src/data/clubnames';
import { GROUNDS } from '../../src/data/grounds';
import { TEAMS } from '../../src/data/teams';
import { AFL_CLUBS } from '../../src/afl/clubs';
import { AFL_GROUNDS } from '../../src/afl/grounds';
import { AUSTRALIANS } from '../../src/game/custom';
import { firstSteps } from '../../src/sim/basics';
import { DRILLS, drillsFor } from '../../src/sim/drills';
import { bits, BLANK, COMMON, COUNT, GOALS, HUNDRED, idOf, LINES, NATIONS, packOf, POINTS, SIXES, type Say, welcomeTo } from '../../src/audio/lines';
const pieces = new Map<string, { v: 0 | 1; x: number; say: string; /** The extra file it belongs in, if it isn't for every match. */ in?: string; /** Another extra file that needs it too. */ also?: string; /** Too short to be said alone: it is recorded in a row with others, as names are, and filed under this until it is packed. */ cut?: string }>();
const COUNTIES = TEAMS.map(c => c.name);
const add = (L: Say, t: string, pack: string) => { for (const b of bits(t)) if ('say' in b) { const id = idOf(L.v, b.say), was = pieces.get(id); if (was?.in && pack && was.in !== pack) was.also = pack; if (!was || (was.x < L.x && !pack)) pieces.set(id, { v: L.v, x: L.x, say: b.say, ...(pack ? { in: pack } : {}) }); } };
const bank = Object.entries(LINES) as [string, Say][]; for (const own of [true, false]) for (const [k, L] of bank) for (const T of L.t) { if (own === !packOf(k)) for (const t of T.includes('{K}') ? own ? COUNTIES.map(c => T.replace('{K}', c)) : NATIONS.map(c => T.replace('{K}', c)) : [T]) add(L, t, packOf(k)); else if (!own && T.includes('{K}')) for (const c of NATIONS) add(L, T.replace('{K}', c), 'rules'); }
for (const s of [...GOALS.slice(1), ...POINTS.slice(0, COMMON + 1)]) pieces.set(idOf(0, s), { v: 0, x: .4, say: s }); for (const s of POINTS.slice(COMMON + 1)) pieces.set(idOf(0, s), { v: 0, x: .4, say: s, in: 'totals' });
for (const g of GROUNDS) pieces.set(idOf(0, welcomeTo(g.name)), { v: 0, x: .4, say: welcomeTo(g.name) });
for (const g of AFL_GROUNDS) pieces.set(idOf(0, welcomeTo(g.name)), { v: 0, x: .4, say: welcomeTo(g.name), in: 'sixes' });
for (const w of [...SIXES.slice(0, 31), ...COUNT, HUNDRED, BLANK]) pieces.set(idOf(0, w), { v: 0, x: .4, say: w, in: 'sixes', cut: 'n-' + w.toLowerCase().replace(/ /g, '-') });
for (const d of DRILLS) for (const h of [false, true]) pieces.set(idOf(1, d.goal(h)), { v: 1, x: .2, say: d.goal(h) });
for (const d of firstSteps('football')) pieces.set(idOf(1, d.goal(false)), { v: 1, x: .2, say: d.goal(false) });
for (const c of ['rules', 'afl'] as const) for (const d of firstSteps(c)) { const s = d.goal(false, true), id = idOf(1, s); if (!pieces.has(id)) pieces.set(id, { v: 1, x: .2, say: s, in: 'school' }); }
for (const c of ['rules', 'afl'] as const) for (const d of drillsFor(c)) { const s = d.goal(false, c === 'rules'), id = idOf(1, s); if (!pieces.has(id)) pieces.set(id, { v: 1, x: .2, say: s, in: 'school' }); }
const names = new Map<string, number>(); const last = (n: string) => n.split(' ').slice(1).join(' ');
for (const P of [FOOTBALL_PANELS, HURLING_PANELS]) for (const v of Object.values(P)) for (const n of v.split(/[,|]/).map(s => s.trim()).filter(Boolean)) names.set(last(n), (names.get(last(n)) ?? 0) + 1);
for (const L of Object.values(SURNAMES)) for (const l of L) names.set(l, (names.get(l) ?? 0) + .3);
for (const n of AUSTRALIANS) if (!names.has(last(n))) names.set(last(n), .2);
// the best twenty-three at each club, who are the ones a match starts with
for (const c of AFL_CLUBS) for (const e of c.best.split(',')) { const n = last(e.trim().replace(/ \d+ \d+( [A-Z])?$/, '')).replace(/ Jr\.$/, ''); if (!names.has(n)) names.set(n, .1); }
// men who have left their panels since they were recorded, but may still be playing in a season somebody saved
for (const n of ['Forker', 'Grugan', 'McVeety', 'Roarty', 'Kilkenny', 'Lahiff', 'Morley', 'Durnin', 'Harnedy', 'Crummey', 'Rushe', 'Mackessy', 'de Búrca']) if (!names.has(n)) names.set(n, .05);
console.log(JSON.stringify({ pieces: Object.fromEntries(pieces), names: [...names].sort((a, b) => b[1] - a[1]).map(n => n[0]), teams: [...COUNTIES, ...NATIONS, ...AFL_CLUBS.map(c => c.name)] }));
