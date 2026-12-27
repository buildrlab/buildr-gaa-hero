import { expect, it } from 'vitest';
import { noInput } from '../src/sim/types';
import { easyPass } from '../src/sim/human';
import { Match } from '../src/sim/match';

it('keeps the ring on one man at a kick-out, so that you can aim at him before you press', () => {
  let hops = 0, looks = 0;
  for (const seed of [1, 2, 3, 4]) {
    const m = new Match({ code: 'football', home: 'cork', away: 'galway', seed, halfSecs: 300, level: 'easy', human: [true, false], simple: [true, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as ConstructorParameters<typeof Match>[0]);
    m.award({ type: 'kickout', side: 0, x: -m.dir[0] * (m.pitch.hl - 13), z: 0 } as Parameters<Match['award']>[0]);
    let last = -1;
    for (let n = 0; n < 60 * 14; n++) { m.step([noInput(), noInput()]); const S = m.set; if (!S || S.type !== 'kickout' || !S.ready || S.to !== undefined) continue; const T = m.hs[0].target; if (T < 0) continue; looks++; if (last >= 0 && T !== last) hops++; last = T; }
  }
  expect(looks).toBeGreaterThan(400);
  expect(hops).toBeLessThanOrEqual(4); // it used to be about fifty
}, 240000);

it('holds the ring in open play while the stick is steady, and lets go of it at once when you point elsewhere', () => {
  const m = new Match({ code: 'football', home: 'cork', away: 'galway', seed: 3, halfSecs: 300, level: 'easy', human: [true, false], simple: [true, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as ConstructorParameters<typeof Match>[0]);
  const p = m.pl[8], up = m.dir[0]; for (const q of m.pl) { q.x = -60 * up; q.z = q.id; } // everybody out of the way
  p.x = 0; p.z = 0; const a = m.pl[10], b = m.pl[11], c = m.pl[12]; a.x = b.x = 18 * up; a.z = -4; b.z = 4; c.x = 0; c.z = 20;
  const h = m.hs[0], look = (x: number, z: number) => { const q = easyPass(m, p, x, z, Math.hypot(x, z)); h.target = q ? q.id : -1; return h.target; };
  const first = look(up, 0); expect([a.id, b.id]).toContain(first);
  const o = m.pl[m.n + 5], f = m.pl[first]; o.x = f.x + 3 * up; o.z = f.z * 1.6; expect(look(up, 0)).toBe(first); expect(look(up, .1)).toBe(first); // a defender coming near him is no reason to jump by itself
  expect(look(0, 1)).toBe(c.id);
});
