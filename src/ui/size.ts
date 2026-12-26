/** How much bigger the words and buttons are drawn, so that a big monitor or a television doesn't leave them tiny. 1 up to the size of a laptop's screen. */
export const fit = { z: 1 };
/** The page was laid out for a laptop, about 1440 by 810. Beyond that it grows with the screen, by whichever side has less room. A touch screen is held close, so it stays as it is. */
export const fitFor = (w: number, h: number, touch: boolean) => (touch ? 1 : Math.round(Math.max(1, Math.min(3, w / 1440, h / 810)) * 20) / 20);
