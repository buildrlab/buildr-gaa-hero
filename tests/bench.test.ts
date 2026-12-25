import { expect, it } from 'vitest';
import { makePanel, placeOf } from '../src/sim/people';
import { Match } from '../src/sim/match';
import { teamsFor } from '../src/data/teams';
import { enlistAll } from '../src/game/custom';
enlistAll();
const CODES = ['football', 'hurling'] as const;

it('has a reserve goalkeeper at 16 in a full panel and an outfield player there in a short one', () => {
  for (const code of CODES) for (const t of teamsFor(code)) { const P = makePanel(t.id, code), full = P.length >= 24; expect(P[15].at.gk > .4, `${t.name} ${code}`).toBe(full); expect(placeOf(P[15], 15) === 0, `${t.name} ${code}`).toBe(full); }
});
it('never sends a goalkeeper on for an outfield player who is only tired', () => {
  for (const code of CODES) {
    const m = new Match({ code, home: 'limerick', away: 'cork', seed: 5, halfSecs: 90, level: 'medium', human: [false, false], wind: { x: 0, z: 0 }, wet: 0 } as ConstructorParameters<typeof Match>[0]);
    m.half = 2; m.clock = m.halfSecs; for (let k = 0; k < 40; k++) m.autoSubs(false);
    expect(m.subsUsed[0]).toBeGreaterThan(0);
    for (const p of m.pl) if (p.slot > 0) expect(p.who.at.gk, `${p.who.name} ${code}`).toBeLessThanOrEqual(.4);
  }
});
