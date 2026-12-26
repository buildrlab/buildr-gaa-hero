// Every GAA club in the 32 counties, as teams the match engine can play. The facts are in clublist.ts and clubmen.ts.
// Types only from teams.ts: that file loads this one.
import type { Code, Kit, Pattern, Team } from './teams';
import { CLUB_ROWS } from './clublist';
import { FOOTBALL_CLUBMEN, HURLING_CLUBMEN } from './clubmen';
import { FOOTBALL_PANELS, HURLING_PANELS } from './panels';
import { FIRST_NAMES, SURNAMES } from './clubnames';
import { LEGENDS } from './legends';
import { startsAt } from './places';
import { slotOf } from '../sim/people';

/** What a published source confirms. Anything false is this game's stand-in: county colours, a plain jersey, or football. */
export interface Known { codes: boolean; colours: boolean; pattern: boolean }
export interface Club extends Team { county: string; codes: 'football' | 'hurling' | 'both'; home: string; known: Known; aka: string }

const PALETTE: Record<string, string> = { W: '#ffffff', K: '#17181c', R: '#c8202c', G: '#127a3c', D: '#0b4f2a', B: '#1f4fae', N: '#14264f', S: '#6db6e8', Y: '#f4c414', A: '#f2a11c', O: '#f0651f', M: '#751a32', P: '#5b2b8c', T: '#8d9298', Q: '#19a7a0', I: '#e58fb0' };
const PATTERN: Record<string, Pattern> = { p: 'plain', h: 'hoop', H: 'hoops', s: 'stripes', c: 'chest', l: 'sleeves', '/': 'sash', v: 'halves', d: 'shoulders', t: 'thirds' };
const PROVINCE: Record<string, string> = {};
for (const [p, l] of Object.entries({ Ulster: 'antrim armagh cavan derry donegal down fermanagh monaghan tyrone', Munster: 'clare cork kerry limerick tipperary waterford', Connacht: 'galway leitrim mayo roscommon sligo', Leinster: 'carlow dublin kildare kilkenny laois longford louth meath offaly westmeath wexford wicklow' })) for (const c of l.split(' ')) PROVINCE[c] = p;

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '');
export const clubSlug = (name: string) => fold(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const pale = (c: string) => 'WYSAI'.includes(c);
function kitOf(code: string): { kit: Kit; alt: Kit } {
  const [a, b, p, shorts, socks, c, sleeve] = code, P = PALETTE, W = P.W;
  const num = pale(a) ? P.K : W;
  const kit: Kit = { a: P[a], b: P[b], pattern: PATTERN[p], shorts: P[shorts], shortsTrim: P[shorts === a ? b : a], socks: P[socks], hoop: P[socks === a ? b : a], num, collar: P[b] };
  if (c && c !== '-') kit.c = P[c];
  if (sleeve) kit.sleeve = P[sleeve];
  // The change jersey: white for a club in a dark colour, the second colour for a club in a pale one.
  const t = pale(a) ? (pale(b) ? 'N' : b) : 'W', u = t === 'W' ? a : a === t ? 'W' : a;
  return { kit, alt: { a: P[t], b: P[u], pattern: 'shoulders', shorts: P[shorts], shortsTrim: P[t], socks: P[t], hoop: P[u], num: pale(t) ? P[pale(u) ? 'K' : u] : W, collar: P[u] } };
}
const GK: Kit = { a: '#d7e021', b: '#1a1a1a', pattern: 'plain', shorts: '#1f232b', shortsTrim: '#1a1a1a', socks: '#1f232b', hoop: '#d7e021', num: '#15161a', collar: '#1a1a1a' };
const SMALL = new Set(['st', 'na', 'an', 'the', 'naomh', 'and', 'of', 'gaa']);
function shortOf(name: string) { const w = fold(name).replace(/\(.*?\)/g, '').split(/[^a-z0-9]+/).filter(x => x && !SMALL.has(x)); return ((w.length > 2 ? w.slice(0, 3).map(x => x[0]).join('') : (w[0] ?? 'club').slice(0, 3))).toUpperCase(); }

/** A club's own Irish name, without the words for "GAA club" which don't fit a jersey or a list. */
export const shortIrish = (s: string) => s.replace(/\b(?:cumann\s+l[uú]\S*\s+(?:chleas\s+)?gael|c\.?\s?l\.?\s?g\.?(?=\s|$))/gi, '').replace(/^\s*(?:na|an)?\s*$/i, '').replace(/\s+/g, ' ').trim();

export const CLUBS: Club[] = Object.entries(CLUB_ROWS).flatMap(([county, rows]) => rows.split('\n').map(row => {
  const [listed, look, rate, bits = '0', home = '', irish = '', aka = ''] = row.split('|'), name = listed.replace(/ \((?:hurling|football)\)$/, ''), { kit, alt } = kitOf(look), fb = +(/f(\d+)/.exec(rate)?.[1] ?? 0), hu = +(/h(\d+)/.exec(rate)?.[1] ?? 0), k = +bits;
  return { id: `c:${county}:${clubSlug(listed)}`, name, irish: shortIrish(irish) || name, short: shortOf(name), province: PROVINCE[county], ground: 'club', fb, hu, kit, alt, gk: GK, crowd: [kit.a, kit.b, ...(kit.c ? [kit.c] : [])], county, codes: fb && hu ? 'both' : hu ? 'hurling' : 'football', home, aka, known: { codes: !!(k & 1), colours: !!(k & 2), pattern: !!(k & 4) } };
}));
const BY_ID = new Map(CLUBS.map(c => [c.id, c])), FIND = CLUBS.map(c => ` ${fold(`${c.name} ${c.aka} ${c.irish} ${c.county}`).replace(/[^a-z0-9]+/g, ' ')}`);
export const isClub = (id: string) => id.startsWith('c:');
export const club = (id: string) => BY_ID.get(id);
const plays = (c: Club, code?: Code) => !code || (code === 'football' ? c.fb : c.hu) > 0;
export const clubsFor = (code: Code, county?: string) => CLUBS.filter(c => (!county || c.county === county) && plays(c, code));
/** Search by any part of the club's name in English or Irish, or its county. Accents and apostrophes do not matter. Best matches first. */
export function findClubs(text: string, code?: Code): Club[] {
  const q = fold(text).replace(/[^a-z0-9]+/g, ' ').trim(); if (!q) return [];
  const words = q.split(' '), hits: [number, Club][] = [];
  CLUBS.forEach((c, i) => { if (!plays(c, code) || !words.every(w => FIND[i].includes(` ${w}`))) return; const n = fold(c.name).replace(/[^a-z0-9]+/g, ' ').trim(); hits.push([n === q ? 0 : n.startsWith(q) ? 1 : n.includes(` ${q}`) ? 2 : 3, c]); });
  return hits.sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name)).map(h => h[1]);
}

// County players at their clubs
const MEN: Record<Code, Map<string, string[]>> = { football: new Map(), hurling: new Map(), rules: new Map(), afl: new Map() }, HOME: Record<Code, Map<string, string>> = { football: new Map(), hurling: new Map(), rules: new Map(), afl: new Map() }, FROM: Record<Code, Map<string, string>> = { football: new Map(), hurling: new Map(), rules: new Map(), afl: new Map() };
for (const [code, src] of [['football', FOOTBALL_CLUBMEN], ['hurling', HURLING_CLUBMEN]] as const) for (const [county, s] of Object.entries(src)) for (const part of s.split('; ')) {
  const [where, names] = part.split('='), id = `c:${where.includes(':') ? where : `${county}:${where}`}`, L = MEN[code].get(id) ?? []; if (!BY_ID.has(id)) continue;
  for (const n of names.split(', ')) { L.push(n); HOME[code].set(`${county}:${n}`, id); FROM[code].set(`${id}:${n}`, county); }
  MEN[code].set(id, L);
}
/** The real county players at a club, spelled as in panels.ts. */
export const countyMen = (clubId: string, code: Code): string[] => MEN[code].get(clubId) ?? [];
/** The club of a county player, or undefined when no source confirms it. */
export const clubOf = (countyId: string, playerName: string, code: Code): string | undefined => HOME[code].get(`${countyId}:${playerName}`);
/** The county a club's county player lines out for. It is not always the club's own county. */
export const countyOf = (clubId: string, playerName: string, code: Code): string | undefined => FROM[code].get(`${clubId}:${playerName}`);

const PANELS: Record<Code, Record<string, string>> = { football: FOOTBALL_PANELS, hurling: HURLING_PANELS, rules: {}, afl: {} };
const split = (s: string) => s.split('|').map(x => x.split(',').map(n => n.trim()).filter(Boolean));
let real: Set<string> | undefined;
const realNames = () => real ??= new Set([...Object.values(FOOTBALL_PANELS), ...Object.values(HURLING_PANELS)].flatMap(s => split(s).flat()).concat(LEGENDS).map(fold));
/** The name of somebody people know, playing now or retired. */
export const isKnown = (name: string) => realNames().has(fold(name));
const LINES = [[0], [1, 2, 3], [4, 5, 6], [7, 8], [9, 10, 11], [12, 13, 14]], NEAR = (i: number) => { const l = LINES.findIndex(x => x.includes(i)); return [i, ...LINES[l], ...LINES.map((x, j) => [Math.abs(j - l), x] as const).filter(x => x[0] && x[1][0] !== 0).sort((a, b) => a[0] - b[0]).flatMap(x => x[1])]; };
/** Fifteen starters and eleven subs, the same every time. Real county players are placed where they play for the county. Everyone else is made up. */
export function clubPanel(id: string, code: Code): { starters: string[]; subs: string[]; borrowed: boolean } {
  const c = club(id); if (!c) throw new Error(`No club ${id}`);
  let h = 2166136261; for (const x of `${id}/${code}`) h = Math.imul(h ^ x.charCodeAt(0), 16777619);
  const rnd = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const team: (string | undefined)[] = Array(15).fill(undefined), subs: string[] = [], used = new Set<string>(), men = countyMen(id, code).map(n => { const [s, b] = split(PANELS[code][countyOf(id, n, code)!] ?? '|'), i = s.indexOf(n); const q = b.indexOf(n); return { n, i: i >= 0 ? i : startsAt(countyOf(id, n, code)!, code, n) ?? slotOf(15 + q), rank: i >= 0 ? i : 15 + q }; }).sort((a, b) => a.rank - b.rank);
  for (const m of men) { if (used.has(fold(m.n))) continue; used.add(fold(m.n)); const slot = (m.i ? NEAR(m.i) : [0]).find(i => !team[i]); /* a second goalkeeper waits on the bench */ if (slot === undefined) subs.push(m.n); else team[slot] = m.n; }
  const own = SURNAMES[c.county], sur = Array.from({ length: 11 }, () => own[Math.floor(rnd() * own.length)]);
  const make = () => { for (;;) { const n = `${FIRST_NAMES[Math.floor(rnd() ** 1.35 * FIRST_NAMES.length)]} ${rnd() < .8 ? sur[Math.floor(rnd() * sur.length)] : own[Math.floor(rnd() * own.length)]}`, f = fold(n); if (!used.has(f) && !realNames().has(f)) { used.add(f); return n; } } };
  const starters = team.map(n => n ?? make()); while (subs.length < 11) subs.push(make());
  return { starters, subs, borrowed: false };
}
