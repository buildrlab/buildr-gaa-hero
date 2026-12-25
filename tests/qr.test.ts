import { expect, test } from 'vitest';
import { squareCode } from '../src/ui/qr';
test('the square code for a match link has its quiet border and three corners', () => {
  const s = squareCode('https://buildrlab.github.io/buildr-gaa-hero/?join=XC5E6'), n = +/viewBox="0 0 (\d+)/.exec(s)![1], on = new Set([...s.matchAll(/M(\d+) (\d+)h1/g)].map(m => `${m[1]},${m[2]}`));
  expect(n).toBeGreaterThan(28); for (const [x, y] of [[4, 4], [n - 5, 4], [4, n - 5]]) expect(on.has(`${x},${y}`)).toBe(true);
  for (const k of on) for (const v of k.split(',').map(Number)) { expect(v).toBeGreaterThanOrEqual(4); expect(v).toBeLessThan(n - 4); }
});
