import { expect, test } from 'vitest';
import { Hud } from '../src/ui/hud';

test('a button name does not blink when the ball is between two men', () => {
  const h = { shown: [{ now: '', next: '', t: 0 }, { now: '', next: '', t: 0 }] }, settle = (Hud.prototype as unknown as { settle(i: 0 | 1, w: string, dt: number): string }).settle, at = (w: string, n: number) => { let r = ''; for (let i = 0; i < n; i++) r = settle.call(h, 0, w, 1 / 60); return r; };
  expect(at('Pass', 10)).toBe('Pass');
  expect(at('Switch', 3)).toBe('Pass'); // the frames between the hands and the next man
  expect(at('Pass', 1)).toBe('Pass');
  expect(at('Switch', 10)).toBe('Switch'); // and a real change comes within a sixth of a second
  expect(at('', 12)).toBe('Switch');
  expect(at('', 12)).toBe('');
});
