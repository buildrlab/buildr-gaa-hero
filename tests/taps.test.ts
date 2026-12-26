import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
it('asks to play sound when a finger lifts, which is all an iPhone accepts', () => {
  const s = readFileSync('src/ui/app.ts', 'utf8'), L = /for \(const t of (\[[^\]]+\])\) addEventListener\(t, wake/.exec(s)?.[1] ?? '';
  for (const t of ['pointerup', 'touchend', 'click', 'keydown']) expect(L).toContain(`'${t}'`);
});
