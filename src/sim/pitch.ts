// Pitch markings from the GAA Official Guide, Part 2 (April 2026), Rules of Specification. All metres.
export interface Pitch { hl: number; hw: number; /** Compromise rules: a shorter post on each side of the goal, this far from the middle. */ behind?: number }
export const PITCH: Pitch = { hl: 72.5, hw: 44 };
export const GOAL = { half: 3.25, bar: 2.5, post: 8.2, postR: .065, depth: 1.6 };
/** The behind posts stand 6.4 metres outside the goalposts and have no crossbar. */
export const BEHIND = { z: 9.72, post: 5, r: .055 };
export const RULES_PITCH: Pitch = { ...PITCH, behind: BEHIND.z };
export const LINES = { l13: 13, l20: 20, l45: 45, l65: 65, arc: 40, small: { half: 7, depth: 4.5 }, large: { half: 9.5, depth: 13 }, pen: 11, penHurl: 20, dee: 13 };
/** Distance from a point to the middle of the goal line at the end x = sign * hl. */
export const goalDist = (p: Pitch, x: number, z: number, sign: number) => Math.hypot(p.hl - x * sign, z);
/** Is a kick from here worth two points? Outside the 40 m arc, which is only drawn beyond the 20 m line. */
export const outsideArc = (p: Pitch, x: number, z: number, sign: number) => p.hl - x * sign > LINES.l20 && goalDist(p, x, z, sign) >= LINES.arc;
export const inSmall = (p: Pitch, x: number, z: number, sign: number) => { const d = p.hl - x * sign; return d >= 0 && d <= LINES.small.depth && Math.abs(z) <= LINES.small.half; };
export const inLarge = (p: Pitch, x: number, z: number, sign: number) => { const d = p.hl - x * sign; return d >= 0 && d <= LINES.large.depth && Math.abs(z) <= LINES.large.half; };
