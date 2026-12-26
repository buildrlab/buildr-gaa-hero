// The county map: which counties somebody has won with, and which they have beaten, in football and in hurling.
import { TEAMS, teamsFor, type Code } from '../data/teams';
import type { Level } from '../sim/types';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export type Sort = 'football' | 'hurling';
/** Won with a county, or won against it. */
export type Way = 'with' | 'over';
/** The hardest level it was done on. */
export type Marks = Record<string, Level>;
export type Atlas = Record<Sort, Record<Way, Marks>>;
export const HARDER: Level[] = ['easy', 'medium', 'hard', 'advanced'];
const KEY = 'gaa-hero-map', KNOWN = new Set(TEAMS.map(t => t.id));
export const mapped = (code: Code): code is Sort => code === 'football' || code === 'hurling';

export function atlas(S: Store): Atlas {
  let x: unknown; try { x = JSON.parse(S.getItem(KEY) ?? 'null'); } catch { x = null; }
  const part = (c: Sort, w: Way) => { const m = (x as Partial<Atlas> | null)?.[c]?.[w]; return Object.fromEntries(Object.entries(m && typeof m === 'object' ? m : {}).filter(([id, l]) => KNOWN.has(id) && HARDER.includes(l))) as Marks; };
  return { football: { with: part('football', 'with'), over: part('football', 'over') }, hurling: { with: part('hurling', 'with'), over: part('hurling', 'over') } };
}
/** How much of the map is filled in. */
export const filled = (A: Atlas, code: Sort, way: Way) => { const L = teamsFor(code); return { n: L.filter(t => A[code][way][t.id]).length, of: L.length }; };
/** After a win. Returns the counties that are new on the map, or null for each that isn't. */
export function colourIn(S: Store, code: Code, level: Level, mine: string, theirs: string): { with: string | null; over: string | null } {
  const none = { with: null, over: null }; if (!mapped(code)) return none; const A = atlas(S), fresh: { with: string | null; over: string | null } = { ...none }; let changed = false;
  for (const [way, id] of [['with', mine], ['over', theirs]] as const) { if (!KNOWN.has(id)) continue; const M = A[code][way], was = M[id]; if (!was) fresh[way] = id; if (!was || HARDER.indexOf(level) > HARDER.indexOf(was)) { M[id] = level; changed = true; } }
  if (changed) try { S.setItem(KEY, JSON.stringify(A)); } catch { /* private window, or no room */ } return fresh;
}

/** Where each county sits, one square each, so that the small ones are as easy to press as the big ones. London and New York stand off the coast. */
export const ROWS = [
  '. . donegal derry antrim .',
  '. . fermanagh tyrone armagh down',
  'mayo sligo leitrim cavan monaghan louth',
  'galway roscommon longford westmeath meath dublin',
  '. clare offaly laois kildare wicklow',
  '. limerick tipperary kilkenny carlow wexford',
  'newyork kerry cork waterford . london',
].map(r => r.split(' '));
