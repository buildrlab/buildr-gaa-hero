import { expect, test } from 'vitest';
import { codeIn } from '../src/net/net';
test('a friend’s code is found in whatever was typed or pasted', () => {
  expect(codeIn(' ab c-7k ')).toBe('ABC7K');
  expect(codeIn('https://buildrlab.github.io/buildr-gaa-hero/?join=ABC7K')).toBe('ABC7K');
  expect(codeIn('Play me at GAA Hero https://buildrlab.github.io/buildr-gaa-hero/?v=3&join=abc7k')).toBe('ABC7K');
});
