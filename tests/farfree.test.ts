import { expect, test } from 'vitest';
import { startMatch } from '../src/afl/match';
import { enlistAll } from '../src/game/custom';
import { setShot } from '../src/sim/human';
import { noInput } from '../src/sim/types';
import type { Code } from '../src/data/teams';
import { Bot } from '../tools/bots';

enlistAll();
const SIDES: Record<Code, [string, string]> = { football: ['galway', 'tipperary'], hurling: ['galway', 'tipperary'], rules: ['ireland', 'australia'], afl: ['afl:geelong', 'afl:sydney'] };
test.each(Object.keys(SIDES) as Code[])('%s: Shoot at a free too far out to score from passes it, and closer in it shoots', code => {
  let far = 0, passed = 0, near = 0, shot = 0;
  for (let seed = 1; seed < 25 && (far < 6 || near < 6); seed++) {
    const m = startMatch({ code, home: SIDES[code][0], away: SIDES[code][1], seed, halfSecs: 200, level: 'medium', human: [true, false], simple: [true, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }), bot = new Bot('newcomer', 0, seed);
    let at: typeof m.set = null, wasNear = false, since = 0;
    for (let n = 0; n < 60000 && m.phase !== 'full'; n++) {
      if (m.phase === 'break') m.resume(); const i = bot.read(m), S = m.set;
      if (S && m.phase === 'set' && S.side === 0 && S.type !== 'kickout' && S.type !== 'penalty') {
        Object.assign(i, noInput()); if (S !== at) { at = S; since = 0; wasNear = setShot(m, S, m.pl[S.taker]); } if (S.ready) i.shoot = since++ % 40 < 8;
      } else if (at) { if (wasNear) near++; else far++; /* counted once it is taken: the whistle can go first */ if (m.shot?.side === 0) { if (wasNear) shot++; } else if (!wasNear) passed++; at = null; }
      m.step([i, noInput()]);
    }
  }
  console.log(code, { far, passed, near, shot }); expect(far).toBeGreaterThan(2); expect(passed / far).toBeGreaterThan(.9); expect(shot / near).toBeGreaterThan(.7);
});
