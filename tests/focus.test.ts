import { expect, test } from 'vitest';
import { leavesField } from '../src/game/input';

const field = (tagName: string, type = '', open = false) => ({ tagName, type, matches: () => open }) as unknown as Element;
test('a list or a search box does not trap somebody who only has the keys', () => {
  for (const f of [field('SELECT'), field('INPUT', 'search'), field('INPUT', 'range')]) for (const k of ['ArrowUp', 'ArrowDown', 'Escape']) expect(leavesField(f, k)).toBe(true);
  expect(leavesField(field('SELECT'), 'ArrowRight')).toBe(true); expect(leavesField(field('INPUT', 'range'), 'ArrowLeft')).toBe(true);
  expect(leavesField(field('INPUT', 'search'), 'ArrowLeft')).toBe(false); expect(leavesField(field('INPUT', 'search'), 'KeyH')).toBe(false);
  expect(leavesField(field('SELECT', '', true), 'ArrowDown')).toBe(false); // an open list keeps its keys
  expect(leavesField({ tagName: 'SELECT', matches: () => { throw new Error('no such word'); } } as unknown as Element, 'Escape')).toBe(true);
});
