import { expect, test } from 'vitest';
import { startMatch } from '../src/afl/match';
import { enlistAll } from '../src/game/custom';
import { noInput } from '../src/sim/types';
import { Bot } from '../tools/bots';

enlistAll();
test('with the simple controls, Pass pressed as a hand pass leaves is remembered until it arrives', () => {
  let tried = 0, on = 0; for (const seed of [7, 8, 9]) { const m = startMatch({ code: 'football', home: 'galway', away: 'tipperary', seed, halfSecs: 200, level: 'medium', human: [true, false], simple: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }), bot = new Bot('newcomer', 0, 3);
  let me = -1, at = -1, wait = 0;
  for (let n = 0; n < 60000 && m.phase !== 'full' && tried < 18; n++) {
    if (m.phase === 'break') m.resume(); const i = bot.read(m), h = m.hs[0], due = m.phase === 'play' && m.owner < 0 && !m.shot && !m.flightKick && h.active === m.intended;
    if (me < 0 && due && n > wait) { me = h.active; i.hand = true; at = n; } else if (me >= 0) { i.hand = i.shoot = false; if (at > 0 && m.owner === me) { tried++; at = -n; } else if (at < 0 && (m.owner < 0 && m.intended !== me && m.intended >= 0)) { on++; me = -1; wait = n + 90; } else if (at < 0 && n + at > 70 || at > 0 && !due && n - at > 2) { me = -1; wait = n + 90; } }
    m.step([i, noInput()]);
  } }
  expect(tried).toBeGreaterThan(11); expect(on / tried).toBeGreaterThan(.7);
});
