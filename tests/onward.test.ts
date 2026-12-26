import { expect, test } from 'vitest';
import { Session } from '../src/game/session';

test('once the match is over, any press that skips goes on to the result, once', () => {
  let went = 0; const s = { reel: null, replay: null, intro: 0, onward: null as null | (() => void) }, skip = () => Session.prototype.skip.call(s as unknown as Session);
  expect(skip()).toBe(false); // straight after the whistle he may still be pressing Tackle
  s.onward = () => { s.onward = null; went++; };
  expect(skip()).toBe(true); expect(skip()).toBe(false); expect(went).toBe(1);
});
