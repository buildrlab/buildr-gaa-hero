import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fitFor } from '../src/ui/size';

describe('words and buttons on a big screen', () => {
  it('stay as they are on a laptop or a phone, and grow on a monitor or a television', () => {
    expect(fitFor(1440, 810, false)).toBe(1); expect(fitFor(1280, 720, false)).toBe(1); expect(fitFor(844, 390, true)).toBe(1); expect(fitFor(1366, 1024, true)).toBe(1);
    expect(fitFor(2560, 1440, false)).toBeCloseTo(1.8, 1); expect(fitFor(3840, 2160, false)).toBeCloseTo(2.65, 1);
    expect(fitFor(3440, 900, false)).toBeLessThan(1.2); // a wide window with little height
  });
  it('measures shares of the window in a way that survives the growth', () => {
    const css = readFileSync('src/ui/style.css', 'utf8').replace(/@media[^{]*\{/g, '').replace(/--v[wh]: calc\(1v[wh][^;]*;/g, ''); expect(css.match(/\d(vw|vh)\b/g)).toBeNull();
  });
});
