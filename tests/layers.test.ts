import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('keeps the team picker above the heading that stays at the top of a page', () => {
  const css = readFileSync('src/ui/style.css', 'utf8'), z = (rule: string) => Number(css.slice(css.indexOf(rule)).match(/z-index: (\d+)/)![1]);
  expect(z('.pick {')).toBeGreaterThan(z('.screen.full > .setup > header {'));
});
