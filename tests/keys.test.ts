import { afterEach, describe, expect, it } from 'vitest';
import { ACTS, bindOf, codeName, EASY, give, KEYS, rebind, type Binds } from '../src/game/input';
afterEach(() => rebind({}));
describe('choosing your own keys', () => {
  it('moves the action to the key, and names it everywhere', () => { rebind(give({}, 'shoot', 'KeyX')); expect(bindOf('shoot')).toBe('KeyX'); expect(KEYS.solo.shoot).toBe('X'); expect(EASY.keys.shoot).toBe('X'); expect(KEYS.solo.move).toBe('W A S D or arrows'); });
  it('swaps when the key is already in use', () => { rebind(give({}, 'hand', 'Space')); expect(bindOf('hand')).toBe('Space'); expect(bindOf('act')).toBe('KeyJ'); expect(EASY.keys.pass).toBe('J'); });
  it('never leaves two actions on one key, or one without a key', () => {
    let b: Binds = {}, r = 5; const C = ['KeyW', 'KeyE', 'ArrowUp', 'Space', 'Enter', 'ShiftRight', 'KeyJ', 'KeyI', 'KeyQ', 'KeyL', 'ArrowLeft', 'KeyA', 'KeyK'];
    for (let i = 0; i < 400; i++) { r = (r * 48271) % 2147483647; const a = ACTS[r % ACTS.length], c = C[(r >> 5) % C.length]; b = give(b, a, c); rebind(b); expect(bindOf(a)).toBe(c); expect(new Set(ACTS.map(bindOf)).size).toBe(ACTS.length); }
  });
  it('goes back to the usual keys', () => { rebind({ up: 'KeyE' }); expect(KEYS.solo.move).toBe('E A S D'); rebind({}); expect(KEYS.solo.move).toBe('W A S D or arrows'); expect(EASY.keys).toEqual({ pass: 'Space', shoot: 'L' }); expect(codeName('Numpad4')).toBe('Numpad 4'); });
});
