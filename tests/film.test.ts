import { describe, expect, it } from 'vitest';
import { cover, fileFor, filmSize } from '../src/ui/film';

describe('filming the highlights', () => {
  it('stands up or lies down like the screen', () => { expect(filmSize(1500, 900)).toEqual([1280, 720]); expect(filmSize(390, 844)).toEqual([720, 1280]); });
  it('fills the film without stretching, from the middle of the view', () => { for (const [vw, vh] of [[1500, 900], [2560, 1080], [390, 844], [844, 390]]) { const [w, h] = filmSize(vw, vh), [x, y, sw, sh] = cover(vw, vh, w, h); expect(sw / sh).toBeCloseTo(w / h, 6); expect(x).toBeGreaterThanOrEqual(0); expect(y).toBeGreaterThanOrEqual(0); expect(x * 2 + sw).toBeCloseTo(vw, 6); expect(y * 2 + sh).toBeCloseTo(vh, 6); } });
  it('names the file after the match', () => { expect(fileFor(new Blob([], { type: 'video/mp4' }), 'GAA Hero Kerry v Mayo').name).toBe('gaa-hero-kerry-v-mayo.mp4'); expect(fileFor(new Blob([], { type: 'video/webm' }), 'A v B').name).toBe('a-v-b.webm'); });
});
