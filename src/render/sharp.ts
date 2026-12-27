// How sharp the picture is drawn: pixels per point, moved up or down to keep the game smooth.
export const TOP = [2, 1.5, 2] as const, START = [1.25, 1.5, 2] as const, FLOOR = .6, FULL = 1000 / 60;
export interface Sharp {
  ratio: number; /** Too much was tried here in this match, so don't go back up to it. */ cap: number;
  /** Milliseconds between frames at best here: about 17, or 33 where the phone saves its battery by showing every page at half speed. */ pace?: number;
  /** Shadows are drawn for every second frame. A slow phone saves on that before it saves on sharpness. */ lean?: boolean;
  /** How it stood before the first drop, to see afterwards whether dropping helped. */ from?: { ratio: number; ms: number };
}
/** Looks at the usual time of a frame, in milliseconds, and says how sharp to draw from now on. `top` is as sharp as this screen and quality go. */
export function sharpen(s: Sharp, ms: number, top: number): Sharp {
  const pace = s.pace ?? FULL;
  if (ms > pace * 1.38) {
    if (!s.lean) return { ...s, lean: true };
    if (s.ratio > FLOOR) return { ...s, from: s.from ?? { ratio: s.ratio, ms }, ratio: Math.max(FLOOR, s.ratio * Math.max(.62, Math.min(.86, Math.sqrt(pace * 1.1 / ms)))) /* a phone that is far behind gets there in two steps, not ten */, cap: Math.min(s.cap, s.ratio * .92) };
    if (s.from && ms > s.from.ms * .95) return { ...s, ratio: s.from.ratio, cap: s.from.ratio, pace: ms, from: undefined }; // fewer pixels made no difference, so there was no reason to blur the picture
    return s;
  }
  const most = Math.min(top, Math.max(FLOOR, s.cap)); return ms < pace * 1.044 && s.ratio < most ? { ...s, ratio: Math.min(most, s.ratio * 1.07) } : s;
}
/** The pace of this screen, from the times between frames while hardly anything was being drawn. */
export const paceOf = (gaps: number[]) => gaps.length >= 8 && Math.min(...gaps) > 26 ? 1000 / 30 : FULL;
