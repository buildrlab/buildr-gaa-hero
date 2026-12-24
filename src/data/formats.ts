// How the 2027 season is laid out: league divisions, provincial draws and who plays in which hurling championship.
// Sources: the 2026 final league tables, the provincial football draw of November 2026, and the 2026 hurling results. See docs/SEASON.md.
import type { Code } from './teams';

/** A knockout bracket: a county, or two sides that must meet, the home one first. */
export type Tree = string | [Tree, Tree];

export const FIRST_YEAR = 2027;

/** League divisions for 2027, strongest first, in the order that the counties finished in 2026. */
export const DIVISIONS: Record<Code, string[][]> = {
  football: [
    ['donegal', 'kerry', 'mayo', 'roscommon', 'galway', 'armagh', 'meath', 'cork'],
    ['dublin', 'monaghan', 'louth', 'derry', 'tyrone', 'cavan', 'down', 'wexford'],
    ['kildare', 'offaly', 'westmeath', 'laois', 'sligo', 'clare', 'carlow', 'longford'],
    ['limerick', 'fermanagh', 'wicklow', 'antrim', 'tipperary', 'london', 'leitrim', 'waterford'],
  ],
  hurling: [
    ['limerick', 'cork', 'tipperary', 'galway', 'kilkenny', 'clare', 'dublin'],
    ['waterford', 'offaly', 'wexford', 'kildare', 'antrim', 'laois', 'kerry'],
    ['carlow', 'down', 'westmeath', 'derry'],
  ],
  rules: [], afl: [],
};
export const DIV_NAMES: Record<Code, string[]> = { football: ['Division 1', 'Division 2', 'Division 3', 'Division 4'], hurling: ['Division 1A', 'Division 1B', 'Division 2'], rules: [], afl: [] };

/** The real draw for the 2027 provincial football championships. */
export const DRAW_2027: Record<string, Tree> = {
  Connacht: [['galway', ['roscommon', 'mayo']], [['newyork', 'sligo'], ['london', 'leitrim']]],
  Leinster: [[['kildare', ['wexford', 'longford']], ['dublin', ['laois', 'carlow']]], [['westmeath', ['meath', 'offaly']], ['louth', 'wicklow']]],
  Munster: [[['clare', 'waterford'], 'kerry'], [['tipperary', 'limerick'], 'cork']],
  Ulster: [[['donegal', 'down'], ['armagh', 'derry']], [['tyrone', 'monaghan'], ['antrim', ['cavan', 'fermanagh']]]],
};
/** Wicklow won the 2026 Tailteann Cup, which brings a place in the next year's Sam Maguire. */
export const TAILTEANN_HOLDER = 'wicklow';

export const HURLING_GROUPS: Record<'munster' | 'leinster' | 'mcdonagh', string[]> = {
  munster: ['limerick', 'cork', 'clare', 'waterford', 'tipperary'],
  leinster: ['galway', 'dublin', 'offaly', 'kilkenny', 'wexford', 'laois'],
  mcdonagh: ['carlow', 'kildare', 'down', 'antrim', 'westmeath', 'derry'],
};

/** Where provincial football finals are played. The Munster hurling final goes to the county that topped the table. */
export const FINAL_GROUND: Record<string, string> = { Connacht: 'machale', Leinster: 'croke', Munster: 'semple', Ulster: 'clones' };
