// Pitch markings from the GAA Official Guide, Part 2 (April 2026), Rules of Specification. All metres.
export interface Pitch { hl: number; hw: number; /** Compromise rules: a shorter post on each side of the goal, this far from the middle. */ behind?: number; /** Aussie rules: `hl` and `hw` are the half-axes, and there are four posts at each end. */ oval?: boolean; /** On trial in the 2027 football league: the 40 metre arc runs on to the end line, instead of stopping at the 20. */ arcOut?: boolean }
export const PITCH: Pitch = { hl: 72.5, hw: 44 };
export const TRIAL_PITCH: Pitch = { ...PITCH, arcOut: true };
export const GOAL = { half: 3.25, bar: 2.5, post: 8.2, postR: .065, depth: 1.6 };
/** The behind posts stand 6.4 metres outside the goalposts and have no crossbar. */
export const BEHIND = { z: 9.72, post: 5, r: .055 };
export const RULES_PITCH: Pitch = { ...PITCH, behind: BEHIND.z };
export const LINES = { l13: 13, l20: 20, l45: 45, l65: 65, arc: 40, small: { half: 7, depth: 4.5 }, large: { half: 9.5, depth: 13 }, pen: 11, penHurl: 20, dee: 13 };
/** Distance from a point to the middle of the goal line at the end x = sign * hl. */
export const goalDist = (p: Pitch, x: number, z: number, sign: number) => Math.hypot(p.hl - x * sign, z);
/** Is a kick from here worth two points? Outside the 40 m arc, which is only drawn beyond the 20 m line, except in the 2027 league. */
export const outsideArc = (p: Pitch, x: number, z: number, sign: number) => (p.arcOut || p.hl - x * sign > LINES.l20) && goalDist(p, x, z, sign) >= LINES.arc;
export const inSmall = (p: Pitch, x: number, z: number, sign: number) => { const d = p.hl - x * sign; return d >= 0 && d <= LINES.small.depth && Math.abs(z) <= LINES.small.half; };
export const inLarge = (p: Pitch, x: number, z: number, sign: number) => { const d = p.hl - x * sign; return d >= 0 && d <= LINES.large.depth && Math.abs(z) <= LINES.large.half; };
// ---------- Aussie rules: an oval, whose size is different at every ground
/** Laws of Australian Football, 2026: four posts 6.4 metres apart, a goal square 9 metres deep, a 50 metre square in the middle, and a 50 metre arc at each end. */
export const AFL = { goal: 3.2, behind: 9.6, r: .08, tall: 14, short: 10, square: 9, arc: 50, centre: 25, ring: 1.5, outer: 5 };
/** Half the length the boundary would have if it ran on behind the posts. It is cut off straight along the goal line. */
export const reach = (p: Pitch) => p.hl / Math.sqrt(1 - (AFL.behind / p.hw) ** 2);
/** How far out a place is: 1 on the boundary line, less inside it. */
export const outward = (p: Pitch, x: number, z: number, pad = 0) => Math.max(Math.abs(x) / (p.hl + pad), Math.hypot(x / (reach(p) + pad), z / (p.hw + pad)));
/** The field being drawn. The match has its own, so that two can run at once. */
export const STAGE: Pitch = { ...PITCH };
export const setStage = (p: Pitch) => { STAGE.hl = p.hl; STAGE.hw = p.hw; STAGE.oval = p.oval; STAGE.behind = p.behind; STAGE.arcOut = p.arcOut; };
