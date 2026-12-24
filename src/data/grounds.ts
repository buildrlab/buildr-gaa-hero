import { club } from './clubs';
// Every county ground, described by its real layout: which sides have stands, how big, which are roofed, what lies beyond.
export type SideName = 'far' | 'near' | 'left' | 'right';
export interface Tier { d: number; y: number; depth: number; rise: number; kind: 'seat' | 'terrace' | 'bank' | 'box' }
export interface Stand { from: number; to: number; tiers: Tier[]; roof?: { over: number; h: number; style: 'cantilever' | 'posts' | 'arch'; colour: string }; seats: string; name?: string; fill?: number; home?: number }
export interface Ground { id: string; name: string; town: string; cap: number; stands: Stand[]; back: 'city' | 'town' | 'hills' | 'mountains' | 'coast'; lights: number; wall: string; hawk?: boolean; sea?: number }

// Perimeter position: 0..1 far touchline (left to right), 1..2 right end, 2..3 near touchline (right to left), 3..4 left end
const t = (d: number, y: number, depth: number, rise: number, kind: Tier['kind'] = 'seat'): Tier => ({ d, y, depth, rise, kind });
const big = (from: number, to: number, seats: string, name?: string): Stand => ({ from, to, seats, name, tiers: [t(0, 1.4, 21, 8.5), t(17, 12.2, 8, 3.6, 'box'), t(17, 16.5, 21, 14.5)], roof: { over: 27, h: 35.5, style: 'cantilever', colour: '#d7dce2' } });
const covered = (from: number, to: number, seats: string, depth = 17, name?: string, colour = '#9fb0ba'): Stand => ({ from, to, seats, name, tiers: [t(0, 1.2, depth, depth * .56)], roof: { over: depth * .86, h: 1.2 + depth * .56 + 4.4, style: 'posts', colour } });
const open = (from: number, to: number, seats: string, depth = 14, name?: string): Stand => ({ from, to, seats, name, tiers: [t(0, .9, depth, depth * .47)] });
const terrace = (from: number, to: number, depth = 12, name?: string, fill = .8): Stand => ({ from, to, seats: '#8d9093', name, fill, tiers: [t(0, .5, depth, depth * .42, 'terrace')] });
const bank = (from: number, to: number, depth = 12, fill = .22): Stand => ({ from, to, seats: '#4d7a3a', fill, tiers: [t(0, .2, depth, depth * .34, 'bank')] });
const ko = (over: Partial<Ground>, id: string, name: string, town: string, cap: number, back: Ground['back'], stands: Stand[]): Ground => ({ id, name, town, cap, back, stands, lights: 4, wall: '#5c656d', ...over });

export const GROUNDS: Ground[] = [
  ko({ lights: 0, wall: '#3d5f92', hawk: true }, 'croke', 'Croke Park', 'Dublin', 82300, 'city', [big(3.93 - 4, 2.93, '#2d5da8', 'Hogan, Davin and Cusack Stands'), { from: 3.06, to: 3.94, seats: '#9a9da1', name: 'Hill 16', fill: 1, home: 1, tiers: [t(0, 1.2, 26, 12.5, 'terrace')] }]),
  ko({ hawk: true, wall: '#3a66ad' }, 'semple', 'Semple Stadium', 'Thurles', 45690, 'hills', [covered(.04, .96, '#2a57a8', 25, 'New Stand', '#dfe5ea'), terrace(1.05, 1.95, 22, 'Killinan End'), covered(2.06, 2.94, '#2a57a8', 21, 'Old Stand', '#8a99a3'), terrace(3.05, 3.95, 22, 'Town End')]),
  ko({ hawk: true, wall: '#7e1420' }, 'chaoimh', 'Páirc Uí Chaoimh', 'Cork', 45000, 'coast', [{ from: .03, to: .97, seats: '#c3202f', name: 'South Stand', tiers: [t(0, 1.4, 17, 7), t(14, 10.6, 16, 10)], roof: { over: 25, h: 27, style: 'cantilever', colour: '#e8ebee' } }, terrace(1.0, 2.0, 21, 'City End', .95), open(2.0, 3.0, '#c3202f', 21, 'North Stand'), terrace(3.0, 4.0, 21, 'Blackrock End', .95)]),
  ko({}, 'fitzgerald', 'Fitzgerald Stadium', 'Killarney', 38000, 'mountains', [covered(.08, .92, '#1d7a43', 19, 'Dr O\'Sullivan Stand', '#567f62'), terrace(1.02, 1.98, 18, 'Scoreboard End'), terrace(2.02, 2.98, 20, 'Michael O\'Connor Terrace'), terrace(3.02, 3.98, 17, 'Lewis Road End')]),
  ko({ hawk: true }, 'gaelicgrounds', 'Gaelic Grounds', 'Limerick', 44023, 'town', [covered(.05, .95, '#1b7d45', 24, 'Mackey Stand', '#cfd8d2'), terrace(1.04, 1.96, 20, 'City End'), open(2.04, 2.96, '#1b7d45', 24, 'North Stand'), terrace(3.04, 3.96, 20, 'Clare End')]),
  ko({}, 'machale', 'MacHale Park', 'Castlebar', 28000, 'town', [covered(.08, .92, '#1a7a41', 23, 'McHale Stand', '#d3dbd6'), open(1.05, 1.95, '#b8242f', 14, 'Bacon Factory End'), open(2.05, 2.95, '#1a7a41', 16, 'Open Stand'), open(3.05, 3.95, '#b8242f', 14, 'Albany End')]),
  ko({}, 'clones', 'St Tiernach\'s Park', 'Clones', 29000, 'hills', [covered(.14, .86, '#2a5fb5', 20, 'Gerry Arthurs Stand'), terrace(1.05, 1.95, 15), covered(2.2, 2.8, '#2a5fb5', 14, 'Pat McGrane Stand'), bank(3.02, 3.98, 26, .75)]),
  ko({ sea: 1 }, 'pearse', 'Pearse Stadium', 'Salthill, Galway', 26197, 'coast', [covered(.16, .84, '#7a1b34', 20, 'Seating Stand', '#c9ced2'), terrace(1.04, 1.96, 12), terrace(2.06, 2.94, 15, 'Open Terrace'), terrace(3.04, 3.96, 12)]),
  ko({}, 'breffni', 'Breffni Park', 'Cavan', 25030, 'hills', [covered(.14, .86, '#2150ad', 19, 'Main Stand'), bank(1.05, 1.95, 15, .45), terrace(2.05, 2.95, 15), bank(3.05, 3.95, 15, .45)]),
  ko({}, 'cullen', 'Cullen Park', 'Carlow', 21000, 'town', [covered(.25, .75, '#c12632', 14), bank(1.05, 1.95, 11), terrace(2.08, 2.92, 13), bank(3.05, 3.95, 11)]),
  ko({}, 'omoore', 'O\'Moore Park', 'Portlaoise', 22000, 'town', [covered(.2, .8, '#2358b0', 18), terrace(1.05, 1.95, 13), terrace(2.06, 2.94, 14), terrace(3.05, 3.95, 13)]),
  ko({}, 'ennis', 'Cusack Park', 'Ennis', 19000, 'town', [covered(.2, .8, '#2050a0', 14), terrace(1.05, 1.95, 13), covered(2.25, 2.75, '#e0b21c', 11), terrace(3.05, 3.95, 13)]),
  ko({}, 'athletic', 'Athletic Grounds', 'Armagh', 18500, 'city', [covered(.18, .82, '#ea6a24', 16, 'Main Stand', '#dedfe0'), terrace(1.05, 1.95, 13), terrace(2.06, 2.94, 14), terrace(3.05, 3.95, 13)]),
  ko({}, 'celtic', 'Celtic Park', 'Derry', 18500, 'city', [covered(.24, .76, '#c22330', 16), bank(1.05, 1.95, 12), terrace(2.08, 2.92, 13), terrace(3.08, 3.92, 12)]),
  ko({}, 'maccumhaill', 'MacCumhaill Park', 'Ballybofey', 18000, 'mountains', [covered(.28, .72, '#dcb01b', 13), terrace(1.08, 1.92, 11), terrace(2.08, 2.92, 13), terrace(3.08, 3.92, 11)]),
  ko({ sea: 1 }, 'esler', 'Páirc Esler', 'Newry', 20000, 'mountains', [covered(.24, .76, '#bf2230', 14), terrace(1.08, 1.92, 12), terrace(2.08, 2.92, 13), bank(3.05, 3.95, 13)]),
  ko({}, 'brewster', 'Brewster Park', 'Enniskillen', 20000, 'hills', [covered(.28, .72, '#1c7d47', 13), bank(1.05, 1.95, 12), terrace(2.1, 2.9, 12), bank(3.05, 3.95, 12)]),
  ko({}, 'conleths', 'St Conleth\'s Park', 'Newbridge', 15000, 'town', [covered(.14, .86, '#e2e5ea', 17, 'Main Stand', '#cfd5da'), terrace(1.05, 1.95, 13), terrace(2.08, 2.92, 11), terrace(3.05, 3.95, 13)]),
  ko({}, 'nowlan', 'Nowlan Park', 'Kilkenny', 27000, 'town', [covered(.08, .92, '#e7a31d', 20, 'Ardán Breathnach', '#ccd2d6'), terrace(1.05, 1.95, 16), covered(2.1, 2.9, '#2a2b30', 17, 'O\'Loughlin Stand'), terrace(3.05, 3.95, 16)]),
  ko({}, 'diarmada', 'Páirc Seán Mac Diarmada', 'Carrick-on-Shannon', 9331, 'hills', [covered(.24, .76, '#1b7743', 13), bank(1.08, 1.92, 9), terrace(2.12, 2.88, 9), bank(3.08, 3.92, 9)]),
  ko({}, 'longfordpark', 'Pearse Park', 'Longford', 10000, 'town', [covered(.24, .76, '#2456b0', 13), terrace(1.12, 1.88, 8), terrace(2.12, 2.88, 9), bank(3.08, 3.92, 9)]),
  ko({}, 'drogheda', 'Drogheda Park', 'Drogheda', 5400, 'town', [covered(.34, .66, '#c82330', 9), bank(1.1, 1.9, 7), terrace(2.2, 2.8, 7), bank(3.1, 3.9, 7)]),
  ko({}, 'tailteann', 'Páirc Tailteann', 'Navan', 11000, 'town', [covered(.2, .8, '#157141', 16, 'Main Stand', '#cad3cd'), terrace(1.05, 1.95, 12), terrace(2.08, 2.92, 12), bank(3.05, 3.95, 11)]),
  ko({ lights: 4 }, 'tullamore', 'O\'Connor Park', 'Tullamore', 18000, 'town', [covered(.16, .84, '#1a7a44', 18), terrace(1.05, 1.95, 13), open(2.1, 2.9, '#e39d27', 12), terrace(3.05, 3.95, 13)]),
  ko({}, 'hyde', 'Dr Hyde Park', 'Roscommon', 18890, 'hills', [covered(.26, .74, '#2350a8', 14), bank(1.03, 1.97, 14, .4), terrace(2.06, 2.94, 13), bank(3.03, 3.97, 14, .4)]),
  ko({}, 'markievicz', 'Markievicz Park', 'Sligo', 18558, 'mountains', [covered(.24, .76, '#26282d', 14), terrace(1.08, 1.92, 11), terrace(2.08, 2.92, 13), bank(3.05, 3.95, 12)]),
  ko({}, 'healy', 'Healy Park', 'Omagh', 17636, 'hills', [covered(.14, .86, '#c32531', 16, 'Main Stand', '#d8dcdf'), terrace(1.05, 1.95, 13), terrace(2.08, 2.92, 14), terrace(3.05, 3.95, 13)]),
  ko({}, 'fraher', 'Fraher Field', 'Dungarvan', 15000, 'coast', [covered(.28, .72, '#2a6cc2', 11), bank(1.08, 1.92, 10), bank(2.08, 2.92, 10), bank(3.08, 3.92, 10)]),
  ko({}, 'walsh', 'Walsh Park', 'Waterford', 12000, 'town', [covered(.14, .86, '#2a6cc2', 15), terrace(1.05, 1.95, 12), covered(2.24, 2.76, '#e6e9ec', 11), terrace(3.05, 3.95, 12)]),
  ko({}, 'mullingar', 'Cusack Park', 'Mullingar', 11000, 'town', [covered(.24, .76, '#74203a', 13), terrace(1.1, 1.9, 10), terrace(2.08, 2.92, 11), terrace(3.1, 3.9, 10)]),
  ko({}, 'wexfordpark', 'Wexford Park', 'Wexford', 18000, 'coast', [covered(.2, .8, '#5f2f90', 15), bank(1.03, 1.97, 15, .5), terrace(2.06, 2.94, 14), bank(3.03, 3.97, 15, .5)]),
  ko({}, 'aughrim', 'Aughrim County Ground', 'Aughrim', 7000, 'mountains', [covered(.3, .7, '#2359b2', 11), bank(1.08, 1.92, 9), terrace(2.2, 2.8, 8), bank(3.08, 3.92, 9)]),
  ko({}, 'corrigan', 'Corrigan Park', 'Belfast', 3700, 'mountains', [covered(.32, .68, '#e29a22', 10), bank(1.1, 1.9, 7), terrace(2.2, 2.8, 7), bank(3.1, 3.9, 7)]),
  ko({}, 'mcgovern', 'McGovern Park', 'Ruislip, London', 3000, 'town', [covered(.3, .7, '#1a7d48', 10), bank(1.15, 1.85, 6), terrace(2.25, 2.75, 6), bank(3.15, 3.85, 6)]),
  ko({}, 'gaelicpark', 'Gaelic Park', 'The Bronx, New York', 2000, 'city', [open(.3, .7, '#2347a0', 9), bank(1.15, 1.85, 6), terrace(2.2, 2.8, 6), bank(3.15, 3.85, 6)]),
];
/** Where a club plays: one small stand, a grass bank and a rail round the pitch. The club's own name for it goes on the front. */
const CLUB: Ground = { ...ko({ lights: 4, wall: '#e8ebee' }, 'club', 'The club grounds', 'Ireland', 1200, 'hills', [{ ...covered(.4, .6, '#3b6ea8', 6), fill: .85 }, bank(2.2, 2.8, 4, .3)]) };
export const ground = (id: string): Ground => { if (id === 'club') return CLUB; const c = id.startsWith('c:') ? club(id) : undefined; return c ? { ...CLUB, id, name: c.home || `${c.name} GAA grounds`, town: `Co. ${c.county[0].toUpperCase()}${c.county.slice(1)}`, stands: CLUB.stands.map((s, i) => (i ? s : { ...s, seats: c.kit.a })), back: COAST.has(c.county) && c.name.length % 3 === 0 ? 'coast' : c.county === 'dublin' ? 'town' : 'hills' } : GROUNDS.find(g => g.id === id) ?? GROUNDS[0]; };
const COAST = new Set(['kerry', 'cork', 'clare', 'galway', 'mayo', 'sligo', 'donegal', 'down', 'louth', 'wexford', 'waterford', 'wicklow', 'antrim']);
/** The ground a team calls home: a county ground, or the club's own. */
export const homeOf = (t: { id: string; ground: string }) => (t.ground === 'club' ? t.id : t.ground);
