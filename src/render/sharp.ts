// How sharp the picture is drawn: pixels per point, moved up or down to keep the game smooth.
export const TOP = [2, 1.5, 2] as const, START = [1.25, 1.5, 2] as const, FLOOR = .6;
export interface Sharp { ratio: number; /** Too much was tried here in this match, so don't go back up to it. */ cap: number }
/** Looks at the usual time of a frame, in milliseconds, and says how sharp to draw from now on. `top` is as sharp as this screen and quality go. */
export function sharpen(s: Sharp, ms: number, top: number): Sharp {
  if (ms > 23 && s.ratio > FLOOR) return { ratio: Math.max(FLOOR, s.ratio * .86), cap: Math.min(s.cap, s.ratio * .92) };
  const most = Math.min(top, Math.max(FLOOR, s.cap)); return ms < 17.4 && s.ratio < most ? { ratio: Math.min(most, s.ratio * 1.07), cap: s.cap } : s;
}
