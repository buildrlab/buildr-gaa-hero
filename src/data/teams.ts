import { club, clubPanel, isClub } from './clubs';
import { editOf } from './edits';
import { FOOTBALL_PANELS, HURLING_PANELS, PARTIAL_FOOTBALL, PARTIAL_HURLING } from './panels';

/** `afl` is Aussie rules. `rules` is International Rules, or compromise rules: the round-ball game between Ireland and Australia. */
export type Code = 'football' | 'hurling' | 'rules' | 'afl';
export type Pattern = 'plain' | 'hoop' | 'hoops' | 'stripes' | 'chest' | 'sleeves' | 'sash' | 'halves' | 'shoulders' | 'thirds' | 'vee' | 'chevrons';
export interface Kit { a: string; b: string; c?: string; pattern: Pattern; shorts: string; shortsTrim: string; socks: string; hoop: string; num: string; collar: string; sleeve?: string }
export interface Team { id: string; name: string; irish: string; short: string; province: string; ground: string; fb: number; hu: number; /** Only for the sides that play compromise rules. */ ru?: number; /** Only for clubs of the Australian Football League. */ au?: number; kit: Kit; alt: Kit; gk: Kit; crowd: string[] }

const k = (a: string, b: string, pattern: Pattern, shorts: string, socks: string, num: string, x: Partial<Kit> = {}): Kit => ({ a, b, pattern, shorts, shortsTrim: x.shortsTrim ?? (shorts === '#ffffff' ? a : b), socks, hoop: x.hoop ?? (socks === a ? b : a), num, collar: x.collar ?? b, ...x });
const W = '#ffffff';
const white = (c: string, d = '#1a1a1a'): Kit => k(W, c, 'shoulders', W, W, c === W ? d : c, { hoop: c });
const dark = (c: string): Kit => k('#20242c', c, 'shoulders', W, '#20242c', W, { hoop: c });

type Row = [string, string, string, string, string, string, number, number, Kit, Kit?];
const ROWS: Row[] = [
  ['antrim', 'Antrim', 'Aontroim', 'ANT', 'Ulster', 'corrigan', 59, 66, k('#f2a11c', W, 'plain', W, '#f2a11c', W, { num: '#ffffff' })],
  ['armagh', 'Armagh', 'Ard Mhacha', 'ARM', 'Ulster', 'athletic', 82, 0, k('#f0651f', W, 'shoulders', W, '#f0651f', W)],
  ['carlow', 'Carlow', 'Ceatharlach', 'CAR', 'Leinster', 'cullen', 58, 64, k('#c8202c', '#f3c91b', 'thirds', W, '#c8202c', W, { c: '#157a43' }), white('#c8202c')],
  ['cavan', 'Cavan', 'An Cabhán', 'CAV', 'Ulster', 'breffni', 70, 0, k('#1846a8', W, 'plain', W, '#1846a8', W)],
  ['clare', 'Clare', 'An Clár', 'CLA', 'Munster', 'ennis', 65, 86, k('#f4c414', '#17469e', 'hoop', '#17469e', '#17469e', '#17469e', { hoop: '#f4c414' })],
  ['cork', 'Cork', 'Corcaigh', 'COR', 'Munster', 'chaoimh', 80, 89, k('#d2182b', W, 'plain', W, '#d2182b', W)],
  ['derry', 'Derry', 'Doire', 'DER', 'Ulster', 'celtic', 78, 50, k(W, '#cc1f2d', 'chest', W, W, '#15171c', { hoop: '#cc1f2d' }), k('#cc1f2d', W, 'chest', W, '#cc1f2d', W)],
  ['donegal', 'Donegal', 'Dún na nGall', 'DON', 'Ulster', 'maccumhaill', 87, 0, k('#f3c318', '#14743a', 'halves', '#14743a', '#f3c318', '#14743a', { hoop: '#14743a' })],
  ['down', 'Down', 'An Dún', 'DOW', 'Ulster', 'esler', 70, 56, k('#d01f2f', '#15161a', 'shoulders', '#15161a', '#d01f2f', W, { hoop: '#15161a' })],
  ['dublin', 'Dublin', 'Áth Cliath', 'DUB', 'Leinster', 'croke', 82, 78, k('#6db6e8', '#14264f', 'shoulders', '#14264f', '#14264f', '#14264f', { hoop: '#6db6e8' })],
  ['fermanagh', 'Fermanagh', 'Fear Manach', 'FER', 'Ulster', 'brewster', 61, 0, k('#138048', W, 'sleeves', W, '#138048', W)],
  ['galway', 'Galway', 'Gaillimh', 'GAL', 'Connacht', 'pearse', 84, 89, k('#751a32', W, 'plain', W, '#751a32', W)],
  ['kerry', 'Kerry', 'Ciarraí', 'KER', 'Munster', 'fitzgerald', 91, 54, k('#127a3c', '#f5c61c', 'hoop', W, '#127a3c', W, { hoop: '#f5c61c' }), k('#1c4fa3', '#f5c61c', 'shoulders', W, '#1c4fa3', W)],
  ['kildare', 'Kildare', 'Cill Dara', 'KIL', 'Leinster', 'conleths', 70, 70, k(W, '#e8e8ec', 'plain', W, W, '#20242c', { hoop: '#c9ccd4', shortsTrim: '#c9ccd4' }), dark(W)],
  ['kilkenny', 'Kilkenny', 'Cill Chainnigh', 'KKN', 'Leinster', 'nowlan', 48, 87, k('#17181c', '#f2a81d', 'stripes', W, '#17181c', W, { hoop: '#f2a81d' })],
  ['laois', 'Laois', 'Laois', 'LAO', 'Leinster', 'omoore', 65, 66, k('#2257b8', W, 'shoulders', W, '#2257b8', W)],
  ['leitrim', 'Leitrim', 'Liatroim', 'LEI', 'Connacht', 'diarmada', 55, 0, k('#13703a', '#f3c62a', 'chest', W, '#13703a', W, { hoop: '#f3c62a' })],
  ['limerick', 'Limerick', 'Luimneach', 'LIM', 'Munster', 'gaelicgrounds', 62, 94, k('#0f7a3e', W, 'plain', W, '#0f7a3e', W)],
  ['london', 'London', 'Londain', 'LON', 'Britain', 'mcgovern', 54, 0, k('#14814a', W, 'chest', W, '#14814a', W)],
  ['longford', 'Longford', 'An Longfort', 'LOF', 'Leinster', 'longfordpark', 58, 0, k('#1f4fae', '#f5c728', 'hoop', '#1f4fae', '#1f4fae', '#f5c728', { hoop: '#f5c728' })],
  ['louth', 'Louth', 'Lú', 'LOU', 'Leinster', 'drogheda', 78, 0, k('#d4202e', W, 'shoulders', W, '#d4202e', W)],
  ['mayo', 'Mayo', 'Maigh Eo', 'MAY', 'Connacht', 'machale', 92, 0, k('#117a40', '#cf1f2c', 'chest', W, '#117a40', W, { hoop: '#cf1f2c' }), k('#cf1f2c', '#117a40', 'chest', W, '#cf1f2c', W)],
  ['meath', 'Meath', 'An Mhí', 'MEA', 'Leinster', 'tailteann', 80, 0, k('#0d6b35', '#f3c421', 'sleeves', W, '#0d6b35', '#f3c421', { sleeve: '#f3c421', hoop: '#f3c421' })],
  ['monaghan', 'Monaghan', 'Muineachán', 'MON', 'Ulster', 'clones', 79, 0, k(W, '#1d57b5', 'shoulders', '#1d57b5', W, '#1d57b5', { hoop: '#1d57b5' }), k('#1d57b5', W, 'shoulders', W, '#1d57b5', W)],
  ['newyork', 'New York', 'Nua-Eabhrac', 'NYK', 'America', 'gaelicpark', 53, 0, k('#c81f31', '#1c3f94', 'halves', '#1c3f94', W, W, { hoop: '#c81f31' })],
  ['offaly', 'Offaly', 'Uíbh Fhailí', 'OFF', 'Leinster', 'tullamore', 69, 78, k('#118046', W, 'hoops', W, '#118046', '#15161a', { c: '#f0a62a', hoop: '#f0a62a' })],
  ['roscommon', 'Roscommon', 'Ros Comáin', 'ROS', 'Connacht', 'hyde', 85, 0, k('#f6d531', '#1c4aa5', 'shoulders', '#1c4aa5', '#1c4aa5', '#1c4aa5', { hoop: '#f6d531' })],
  ['sligo', 'Sligo', 'Sligeach', 'SLI', 'Connacht', 'markievicz', 65, 0, k('#17181c', W, 'shoulders', '#17181c', '#17181c', W), white('#17181c')],
  ['tipperary', 'Tipperary', 'Tiobraid Árann', 'TIP', 'Munster', 'semple', 58, 88, k('#1b4ca8', '#f4bf1a', 'chest', W, '#1b4ca8', W, { hoop: '#f4bf1a' })],
  ['tyrone', 'Tyrone', 'Tír Eoghain', 'TYR', 'Ulster', 'healy', 80, 0, k(W, '#cf2030', 'shoulders', W, W, '#cf2030', { hoop: '#cf2030' }), k('#cf2030', W, 'shoulders', W, '#cf2030', W)],
  ['waterford', 'Waterford', 'Port Láirge', 'WAT', 'Munster', 'fraher', 52, 82, k(W, '#2a6fc9', 'shoulders', W, W, '#2a6fc9', { hoop: '#2a6fc9' }), k('#2a6fc9', W, 'shoulders', W, '#2a6fc9', W)],
  ['westmeath', 'Westmeath', 'An Iarmhí', 'WES', 'Leinster', 'mullingar', 72, 66, k('#6f1a30', W, 'shoulders', W, '#6f1a30', W)],
  ['wexford', 'Wexford', 'Loch Garman', 'WEX', 'Leinster', 'wexfordpark', 67, 82, k('#5b2b8c', '#f3c01f', 'thirds', '#f3c01f', '#5b2b8c', W, { c: '#5b2b8c', hoop: '#f3c01f', shortsTrim: '#5b2b8c' })],
  ['wicklow', 'Wicklow', 'Cill Mhantáin', 'WIC', 'Leinster', 'aughrim', 60, 0, k('#1f58b8', '#f3c52b', 'hoop', '#1f58b8', '#1f58b8', '#f3c52b', { hoop: '#f3c52b' })],
];

const GK = ['#d7e021', '#e2532c', '#7d3fb0', '#19a7a0', '#2a2d36'];
const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** For people who see red and green alike: jerseys are then told apart the way their eyes would. */
export const sight = { redGreen: false };
const apart = (p: number[], q: number[]) => Math.sqrt(2 * (p[0] - q[0]) ** 2 + 4 * (p[1] - q[1]) ** 2 + 3 * (p[2] - q[2]) ** 2) / 765;
/** The two common kinds of red-green colour blindness, after Viénot, Brettel and Mollon (1999). */
const SEEN = [[.11238, .88762, .11238, .88762, .00401, -.00401], [.29275, .70725, .29275, .70725, -.02234, .02234]].map(m => (c: number[]) => { const [r, g, b] = c.map(v => (v / 255) ** 2.2); return [m[0] * r + m[1] * g, m[2] * r + m[3] * g, m[4] * r + m[5] * g + b].map(v => 255 * Math.max(0, Math.min(1, v)) ** (1 / 2.2)); });
export const colourGap = (a: string, b: string) => { const p = rgb(a), q = rgb(b), d = apart(p, q); return sight.redGreen ? Math.min(d, ...SEEN.map(f => apart(f(p), f(q)))) : d; };

export const TEAMS: Team[] = ROWS.map(([id, name, irish, short, province, ground, fb, hu, kit, alt]) => ({
  id, name, irish, short, province, ground, fb, hu, kit, alt: alt ?? white(kit.a === W ? kit.b : kit.a), gk: k(GK[0], '#1a1a1a', 'plain', '#1f232b', '#1f232b', '#15161a'),
  crowd: [kit.a, kit.b === '#e8e8ec' ? W : kit.b, ...(kit.c ? [kit.c] : [])],
}));
const BY_ID = new Map(TEAMS.map(t => [t.id, t]));
/** Teams that are not counties: provinces, clubs and dream teams join here. */
export const register = (t: Team) => { BY_ID.set(t.id, t); };
export const team = (id: string) => (BY_ID.get(id) ?? club(id))!;
/** Make a kit from two or three colours, with the small details that suit them. */
export const makeKit = k;
export const plainWhite = white;

/** Teams that can play a code. Kilkenny has no senior football team, so it borrows its hurlers there. */
export const teamsFor = (code: Code): Team[] => code === 'rules' ? ['ireland', 'australia'].map(id => BY_ID.get(id)).filter((t): t is Team => !!t) : code === 'afl' ? [...BY_ID.values()].filter(t => t.au) : TEAMS.filter(t => (code === 'football' ? true : HURLING_PANELS[t.id]));
export const rating = (t: Team, code: Code) => (code === 'football' ? t.fb : code === 'rules' ? t.ru ?? 0 : code === 'afl' ? t.au ?? 0 : t.hu);
/** The game whose players and skills this one borrows. */
export const parent = (code: Code) => (code === 'rules' ? 'football' : code);
/** Every county has footballers of some kind, but hurling, and any club, only where they really play it. */
export const canPlay = (id: string, code: Code) => { const t = team(id); return !!t && (rating(t, code) > 0 || (code === 'football' && !isClub(id) && !t.ru && !t.au)); };
export const partialPanel = (id: string, code: Code) => (code === 'football' ? PARTIAL_FOOTBALL : PARTIAL_HURLING).includes(id);
export function panel(id: string, code: Code): { starters: string[]; subs: string[]; borrowed: boolean } {
  if (isClub(id)) return clubPanel(id, code); const own = editOf(id, code); if (own) return { starters: own.slice(0, 15), subs: own.slice(15), borrowed: false }; const src = (code === 'football' ? FOOTBALL_PANELS : HURLING_PANELS)[id], raw = src ?? HURLING_PANELS[id] ?? FOOTBALL_PANELS[id];
  if (!raw) return { starters: [], subs: [], borrowed: false }; const [s, b] = raw.split('|').map(x => x.split(',').map(n => n.trim()).filter(Boolean));
  return { starters: s, subs: b, borrowed: !src };
}
/** How much of a jersey its second colour covers, sleeves included. */
const SHARE: Partial<Record<Pattern, number>> = { hoops: .45, stripes: .48, halves: .45, thirds: .35, sleeves: .25, hoop: .15, chest: .2, sash: .2, shoulders: .15 };
const overall = (q: Kit) => { const s = SHARE[q.pattern] ?? 0, a = rgb(q.a), b = rgb(q.b); return '#' + a.map((v, i) => Math.round(v * (1 - s) + b[i] * s).toString(16).padStart(2, '0')).join(''); };
/** How different two jerseys look from the stand: by main colour and, when they share a colour, by the blend you see at a distance. */
export const kitGap = (p: Kit, q: Kit) => { const main = colourGap(p.a, q.a), of = (x: Kit) => (SHARE[x.pattern] ? [x.a, x.b] : [x.a]); return of(p).some(x => of(q).some(y => colourGap(x, y) < .16)) ? Math.min(main, colourGap(overall(p), overall(q)) * 1.2) : main; };
/** The colours the eye makes of an Aussie rules guernsey from the stand. Fine stripes mix as light does, so black and white make a pale grey, not a middling one. */
const BLEND: Partial<Record<Pattern, number>> = { ...SHARE, vee: .2, chevrons: .3 };
const afar = (q: Kit) => { const s = BLEND[q.pattern] ?? 0, a = rgb(q.a), b = rgb(q.b); return '#' + a.map((v, i) => Math.round((v ** 2.2 * (1 - s) + b[i] ** 2.2 * s) ** (1 / 2.2)).toString(16).padStart(2, '0')).join(''); };
const light = (c: string) => { const q = rgb(c); return (q[0] * .3 + q[1] * .59 + q[2] * .11) / 255; };
/** How easily two sides are told apart on an oval: colour, and above all dark against light, in the guernsey first and the shorts second. */
export const ovalGap = (p: Kit, q: Kit) => { const [x, y] = [afar(p), afar(q)]; return .5 * colourGap(x, y) + .5 * Math.abs(light(x) - light(y)) + .15 * colourGap(p.shorts, q.shorts); };
/** Visitors wear their own guernsey if it stands out well enough, with white shorts against dark ones, as the AFL has it. If not, whichever of theirs, light or dark, stands out most. */
function ovalKit(h: Kit, away: Team): Kit {
  const inWhite = (q: Kit): Kit => (light(h.shorts) < .5 && light(q.shorts) < .5 ? { ...q, shorts: W, shortsTrim: q.a === W ? q.b : q.a } : q), own = away.kit.a === W ? away.kit.b : away.kit.a;
  const L = [away.kit, inWhite(away.kit), away.alt, inWhite(away.alt)], good = L.find((q, i) => ovalGap(h, q) >= (i < 2 ? .42 : .34)); if (good) return good;
  return [...L, white(own), k(own, W, 'plain', W, own, W)].sort((x, y) => ovalGap(h, y) - ovalGap(h, x))[0];
}
/** One colour for each side in a chart on the dark panel: the main colour of the jersey, unless the two look alike or one is lost against the panel. */
export function chartColours(h: Kit, a: Kit, back = PANEL): [string, string] {
  let best: [string, string] = [h.a, a.a], v = -1; for (const [i, x] of [h.a, h.b].entries()) for (const [j, y] of [a.a, a.b].entries()) { const q = Math.min(colourGap(x, y), .3) + Math.min(colourGap(x, back), .2) + Math.min(colourGap(y, back), .2) - (i + j) * .05; if (q > v + 1e-6) { v = q; best = [x, y]; } } return best.map(c => (colourGap(c, back) < .12 ? '#' + rgb(c).map(n => Math.round(n + (255 - n) * .35).toString(16).padStart(2, '0')).join('') : c)) as [string, string]; // black and navy are lifted to where they show
}
/** The dots on the small map: the jersey's main colour, and a ring round it, white where the colour is lost on the dark green. When the two teams look alike, the pair of colours that tells them apart best. */
export function mapColours(h: Kit, a: Kit): [string, string][] { return (colourGap(h.a, a.a) >= .24 ? [h.a, a.a] : chartColours(h, a, FIELD)).map(c => [c, colourGap(c, FIELD) < .42 ? '#ffffff' : '#07120c']); }
export const FIELD = '#0d3a20';
const PANEL = '#0a1410';
/** Pick jerseys that do not clash, as a referee would insist. */
export function pickKits(home: Team, away: Team): { home: Kit; away: Kit; gkHome: Kit; gkAway: Kit } {
  const h = home.kit; let a = away.kit;
  if (home.au && away.au) a = ovalKit(h, away); else if (kitGap(h, a) < .32) a = away.ru && kitGap(h, away.alt) > .32 ? away.alt /* Australia in gold still look like Australia */ : [away.alt, white(away.kit.b === W ? '#20242c' : away.kit.b), dark(W)].map(x => ({ x, v: Math.min(kitGap(h, x), .5) })).sort((x, y) => y.v - x.v)[0].x;
  const free = GK.slice().sort((x, y) => Math.min(colourGap(y, h.a), colourGap(y, a.a)) - Math.min(colourGap(x, h.a), colourGap(x, a.a)));
  const gk = (c: string, s: Kit): Kit => k(c, '#1a1a1a', 'plain', s.shorts, s.socks, c === '#2a2d36' || c === '#7d3fb0' ? W : '#15161a', { hoop: s.hoop, shortsTrim: s.shortsTrim });
  return { home: h, away: a, gkHome: gk(free[0], h), gkAway: gk(free[1], a) };
}
/** A jersey's colour in one or two plain words, for "You are Cork, in red". */
export function colourName(hex: string): string {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo;
  if (d < .1 || d / hi < .14) return hi > .8 ? 'white' : hi > .35 ? 'grey' : 'black'; if (hi < .16) return 'black';
  const h = (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  if (h < 14 || h > 335) return hi < .58 ? 'maroon' : 'red'; if (h < 36) return hi < .5 ? 'brown' : 'orange'; if (h < 66) return 'gold'; if (h < 170) return 'green'; if (h < 262) return hi < .5 ? 'navy' : lo > .3 || h < 212 ? 'light blue' : 'blue'; return 'purple';
}
/** What to call a side's jersey when it meets this other one: a second colour when the first is the same, or when the two share the jersey. */
export const jerseyOf = (k: Kit, other: Kit) => { const a = colourName(k.a), b = colourName(k.b); return b !== a && (a === colourName(other.a) || k.pattern === 'stripes' || k.pattern === 'hoops' || k.pattern === 'halves') ? `${a} and ${b}` : a; };
export const POSITIONS = ['Goalkeeper', 'Right corner-back', 'Full-back', 'Left corner-back', 'Right half-back', 'Centre half-back', 'Left half-back', 'Midfield', 'Midfield', 'Right half-forward', 'Centre half-forward', 'Left half-forward', 'Right corner-forward', 'Full-forward', 'Left corner-forward'];
