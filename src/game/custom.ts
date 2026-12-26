// Teams the game puts together: the four provinces, and the dream team you pick yourself.
import { makeKit, parent, plainWhite, register, team, teamsFor, TEAMS, type Code, type Kit, type Pattern, type Team } from '../data/teams';
import { clubOf } from '../data/clubs';
import { makePanel, makePerson, overall, placeOf, setSquad, slotOf } from '../sim/people';
import type { Person } from '../sim/types';
import { enlistAfl } from '../afl/league';
import { enlistGrounds } from '../afl/grounds';

export interface Pick { county: string; name: string }
export interface Dream { name: string; a: string; b: string; pattern: Pattern; shorts: string; ground: string; picks: Record<'football' | 'hurling', (Pick | null)[]> }
export interface Star extends Pick { slot: number; p: Person }
export const PATTERNS: [Pattern, string][] = [['plain', 'Plain'], ['hoop', 'One hoop'], ['hoops', 'Hoops'], ['stripes', 'Stripes'], ['chest', 'Chest band'], ['sleeves', 'Sleeves'], ['sash', 'Sash'], ['halves', 'Halves'], ['shoulders', 'Shoulders']];
export const DREAM_SIZE = 21;
export const PROVINCES = ['Connacht', 'Leinster', 'Munster', 'Ulster'];
const KEY = 'gaa-hero-dream', DEFAULT: Dream = { name: 'Dream Team', a: '#14264f', b: '#ffc93c', pattern: 'sash', shorts: '#ffffff', ground: 'croke', picks: { football: Array(DREAM_SIZE).fill(null), hurling: Array(DREAM_SIZE).fill(null) } };

const POOL: Partial<Record<Code, Star[]>> = {};
/** A panel was changed, so whoever is put together from the panels is put together again. */
export function fresh() { for (const k in POOL) delete POOL[k as Code]; enlistAll(); }
/** Every player on every county panel, best first. */
export function everyone(game: Code): Star[] { const code = parent(game); return (POOL[code] ??= teamsFor(code).filter(t => !(code === 'football' && t.id === 'kilkenny')).flatMap(t => makePanel(t.id, code).map((p, i) => ({ county: t.id, name: p.name, slot: placeOf(p, i), p }))).sort((a, b) => b.p.ovr - a.p.ovr)); }
const key = (x: Pick) => x.county + '|' + x.name;
const groupOf = (slot: number) => (slot === 0 ? 0 : slot < 4 ? 1 : slot < 7 ? 2 : slot < 9 ? 3 : slot < 12 ? 4 : 5);
/** How well he would do in this jersey: his own line first, then anywhere outfield. */
export const suits = (s: Star, slot: number) => (slot === 0 || s.slot === 0 ? (slot === s.slot ? s.p.ovr : 20) : overall(s.p.at, slot) - (groupOf(slot) === groupOf(s.slot) ? 0 : 3));
/** The jersey each substitute covers. */
export const coverSlot = slotOf;

/** Fill the gaps with the best men left. `limit` caps how many can come from one county, so that it is not all one team. */
export function fill(picks: (Pick | null)[], code: Code, from = everyone(code), limit = 99): (Pick | null)[] {
  const L = picks.slice(), used = new Set(L.filter(Boolean).map(x => key(x!))), n = new Map<string, number>(); for (const x of L) if (x) n.set(x.county, (n.get(x.county) ?? 0) + 1);
  const put = (i: number, s: Star) => { L[i] = { county: s.county, name: s.name }; used.add(key(s)); n.set(s.county, (n.get(s.county) ?? 0) + 1); }, room = (s: Star, cap: number) => !used.has(key(s)) && (n.get(s.county) ?? 0) < cap;
  // the best men first, each in his own line, in his own jersey if it is free
  for (const [lo, hi, cap] of [[0, 15, limit], [15, DREAM_SIZE, limit]]) for (const s of from) { if (!room(s, cap)) continue; let at = -1; for (let i = lo; i < hi; i++) if (!L[i] && groupOf(coverSlot(i)) === groupOf(s.slot)) { if (at < 0 || coverSlot(i) === s.slot) at = i; } if (at >= 0) put(at, s); }
  for (let i = 0; i < DREAM_SIZE; i++) { if (L[i]) continue; const best = [limit, 99].map(c => from.filter(s => room(s, c))).find(l => l.length)?.slice().sort((a, b) => suits(b, coverSlot(i)) - suits(a, coverSlot(i)))[0]; if (best) put(i, best); }
  return L;
}
/** Jerseys that play beside each other. */
export const BESIDE: [number, number][] = [[0, 2], [1, 2], [2, 3], [1, 4], [2, 5], [3, 6], [4, 5], [5, 6], [4, 8], [5, 7], [5, 8], [6, 7], [7, 8], [8, 9], [7, 10], [8, 10], [7, 11], [9, 10], [10, 11], [9, 12], [10, 13], [11, 14], [12, 13], [13, 14]];
/** Who knows whose game: 0 strangers, 1 the same county, 2 the same club too. One number for each pair in BESIDE. */
export function partners(L: (Pick | null)[], code: Code): number[] { return BESIDE.map(([a, b]) => { const p = L[a], q = L[b]; if (!p || !q || p.county !== q.county) return 0; const c = clubOf(p.county, p.name, code); return c && c === clubOf(q.county, q.name, code) ? 2 : 1; }); }
/** Men who play together all year pass better and read each other's runs. It can add up to four in the hundred. */
function understand(P: Person[], L: (Pick | null)[], code: Code): Person[] { const n = Array(P.length).fill(0); partners(L, code).forEach((v, i) => { for (const k of BESIDE[i]) n[k] += v; }); return P.map((p, i) => (n[i] ? { ...p, at: { ...p.at, kick: Math.min(.99, p.at.kick + Math.min(4, n[i]) * .01), hands: Math.min(.99, p.at.hands + Math.min(4, n[i]) * .01), awr: Math.min(.99, p.at.awr + Math.min(4, n[i]) * .01) } } : p)); }
function squadOf(picks: (Pick | null)[], code: Code, from = everyone(code)): Person[] { const by = new Map(everyone(code).map(s => [key(s), s])); return fill(picks, code, from).filter(Boolean).map((x, i) => { const s = by.get(key(x!)); return s ? { ...s.p, num: i + 1, starter: i < 15, ovr: Math.round(suits(s, coverSlot(i))) } : null; }).filter((p): p is Person => !!p); }
const mean = (P: Person[]) => Math.round(P.slice(0, 15).reduce((a, p) => a + p.ovr, 0) / Math.max(1, Math.min(15, P.length))) - 2;

// ---------- the provinces, as in the interprovincial championship
const PKIT: Record<string, [Kit, string, string]> = { Connacht: [makeKit('#ffffff', '#1b3f8f', 'shoulders', '#ffffff', '#ffffff', '#1b3f8f'), 'Connachta', 'CON'], Leinster: [makeKit('#0f7a3e', '#ffffff', 'shoulders', '#ffffff', '#0f7a3e', '#ffffff'), 'Laighin', 'LEI'], Munster: [makeKit('#1c4fa3', '#ffffff', 'chest', '#ffffff', '#1c4fa3', '#1c4fa3'), 'Mumhain', 'MUN'], Ulster: [makeKit('#ffc21f', '#15161a', 'sleeves', '#15161a', '#ffc21f', '#15161a'), 'Ulaidh', 'ULS'] };
const PGROUND: Record<string, string> = { Connacht: 'machale', Leinster: 'croke', Munster: 'semple', Ulster: 'clones' };
export const provinceId = (p: string) => 'p:' + p.toLowerCase();
export function provinceTeams(code: Code): Team[] {
  return PROVINCES.map(p => { const from = everyone(code).filter(s => { const q = team(s.county).province; return q === p || (p === 'Connacht' && q === 'Britain'); }); const P = squadOf(fill([...Array(DREAM_SIZE)].map(() => null), code, from, 7), code, from), id = provinceId(p), [kit, irish, short] = PKIT[p], old = team(id), r = mean(P); setSquad(id, code, P); const t: Team = { id, name: p, irish, short, province: p, ground: PGROUND[p], fb: code === 'football' ? r : old?.fb ?? 0, hu: code === 'hurling' ? r : old?.hu ?? 0, kit, alt: plainWhite(kit.a === '#ffffff' ? kit.b : kit.a), gk: TEAMS[0].gk, crowd: [kit.a, kit.b] }; register(t); return t; });
}

// ---------- compromise rules: Ireland and Australia
/** Ireland are the best footballers in the country, no more than three from any county. */
const irishSquad = () => { const from = everyone('football'), P = squadOf(fill(Array(DREAM_SIZE).fill(null), 'football', from, 3), 'football', from), n = (c: string) => P.filter(p => from.some(s => s.county === c && s.name === p.name)).length; for (const s of from) { if (P.length >= RULES_SIZE) break; if (s.slot > 3 && n(s.county) < 3 && !P.some(p => p.name === s.name)) P.push({ ...s.p, num: P.length + 1, starter: false }); } return P; };
export const RULES_SIZE = 23;
/** Our pick from the squad of 46 for the 2026 All-Australian team (afl.com.au, 25 August 2026), in the order they line out. A tall defender goes in goal, as Australia have always done. */
export const AUSTRALIANS = ['Harris Andrews', 'Wayne Milera', 'Callum Wilkie', 'Jarman Impey', 'Jordan Clark', 'Jordan Dawson', 'Lachie Ash', 'Max Gawn', 'Marcus Bontempelli', 'Oliver Dempsey', 'Nick Daicos', 'Bailey Smith', 'Kysaiah Pickett', 'Charlie Curnow', 'Logan Morris', 'Alex Pearce', 'Nasiah Wanganeen-Milera', 'Luke Jackson', 'Zak Butters', 'Murphy Reid', 'Shai Bolton', 'Josh Treacy', 'Nick Watson'];
/** Professionals: stronger, springier and harder in the tackle than the Irish, but the round ball is new to them. */
const EDGE: Partial<Record<keyof Person['at'], number>> = { str: .08, jmp: .08, tac: .09, sta: .05, spd: .03, acc: .02, awr: .03, sho: -.015, free: -.015, gk: -.06 };
const australians = (): Person[] => AUSTRALIANS.map((name, i) => { const p = makePerson(name, `australia${name}rules`, slotOf(i), i < 15 ? .86 : .82, i + 1, i < 15), at = { ...p.at }; for (const k in EDGE) at[k as keyof typeof at] = Math.max(.3, Math.min(.99, at[k as keyof typeof at] + EDGE[k as keyof typeof at]!)); return { ...p, at, ovr: overall(at, slotOf(i)) }; });
export function enlistRules() {
  const I = irishSquad(), A = australians(); setSquad('ireland', 'rules', I); setSquad('australia', 'rules', A);
  const side = (id: string, name: string, irish: string, short: string, kit: Kit, alt: Kit, P: Person[]) => register({ id, name, irish, short, province: name, ground: 'croke', fb: 0, hu: 0, ru: mean(P), kit, alt, gk: TEAMS[0].gk, crowd: [kit.a, kit.b] });
  side('ireland', 'Ireland', 'Éire', 'IRL', makeKit('#0c7a3f', '#ffffff', 'shoulders', '#ffffff', '#0c7a3f', '#ffffff', { hoop: '#f08a24' }), plainWhite('#0c7a3f'), I);
  side('australia', 'Australia', 'An Astráil', 'AUS', makeKit('#13234d', '#f4c21c', 'chest', '#13234d', '#13234d', '#ffffff', { hoop: '#f4c21c' }), makeKit('#f4c21c', '#13234d', 'chest', '#13234d', '#f4c21c', '#13234d'), A);
}

// ---------- the dream team
const HEX = /^#[0-9a-f]{6}$/i;
/** Read a dream team that came from storage or from a friend, and keep only what makes sense. */
export function cleanDream(x: unknown): Dream {
  const d = (x ?? {}) as Partial<Dream>, picks = (code: 'football' | 'hurling') => { const known = new Set(everyone(code).map(key)), L = Array.isArray(d.picks?.[code]) ? d.picks![code] : [], seen = new Set<string>(); return [...Array(DREAM_SIZE)].map((_, i) => { const q = L[i]; if (!q || typeof q.name !== 'string' || !known.has(key(q)) || seen.has(key(q))) return null; seen.add(key(q)); return { county: q.county, name: q.name }; }); };
  return { name: typeof d.name === 'string' && d.name.trim() ? d.name.replace(/[<>&"]/g, '').trim().slice(0, 18) || DEFAULT.name : DEFAULT.name, a: HEX.test(d.a ?? '') ? d.a! : DEFAULT.a, b: HEX.test(d.b ?? '') ? d.b! : DEFAULT.b, pattern: PATTERNS.some(q => q[0] === d.pattern) ? d.pattern! : DEFAULT.pattern, shorts: HEX.test(d.shorts ?? '') ? d.shorts! : DEFAULT.shorts, ground: typeof d.ground === 'string' ? d.ground : DEFAULT.ground, picks: { football: picks('football'), hurling: picks('hurling') } };
}
export function loadDream(): Dream { try { return cleanDream(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return cleanDream(null); } }
/** Provinces and the dream team, ready to be chosen by id. */
export function enlistAll() { for (const c of ['football', 'hurling'] as Code[]) provinceTeams(c); enlistRules(); enlist(loadDream()); enlistGrounds(); enlistAfl(); }
export function saveDream(d: Dream) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* private window */ } }
const light = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * .3 + g * .59 + b * .11 > 150; };
/** Put a dream team on the list of teams under this id, with `takes` when it stands in for a county in a season. */
export function enlist(d: Dream, id = 'dream', takes = ''): Team {
  const kit = makeKit(d.a, d.b, d.pattern, d.shorts, d.a, light(d.a) ? '#15161a' : '#ffffff', { hoop: d.b }), P = (['football', 'hurling'] as const).map(c => { const L = fill(d.picks[c], c); return understand(squadOf(L, c), L, c); }); setSquad(id, 'football', P[0]); setSquad(id, 'hurling', P[1]); setSquad(id, 'rules', P[0]); const old = takes ? team(takes) : null, letters = d.name.replace(/[^\p{L}]/gu, '').toUpperCase();
  const t: Team = { id, name: d.name, irish: d.name, short: (letters + 'XXX').slice(0, 3), province: old?.province ?? 'Leinster', ground: old?.ground ?? d.ground, fb: mean(P[0]), hu: mean(P[1]), ru: mean(P[0]), kit, alt: plainWhite(d.a === '#ffffff' ? d.b : d.a), gk: TEAMS[0].gk, crowd: [d.a, d.b] }; register(t); return t;
}
