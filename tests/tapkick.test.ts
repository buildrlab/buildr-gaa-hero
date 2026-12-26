import { expect, it } from 'vitest';
import { noInput } from '../src/sim/types';
import { Match } from '../src/sim/match';

/** One quick tap on Kick with the full controls, up the field, with a single team-mate placed where we say. Returns who the ball was meant for. */
const tap = (x: number, z: number) => {
  const m = new Match({ code: 'football', home: 'cork', away: 'galway', seed: 3, halfSecs: 300, level: 'easy', human: [true, false], simple: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as ConstructorParameters<typeof Match>[0]);
  for (let n = 0; n < 3600 && !(m.phase === 'play' && m.owner >= 0); n++) m.step([noInput(), noInput()]);
  const up = m.dir[0], p = m.pl[8]; for (const q of m.pl) { q.x = -70 * up; q.z = q.id; q.act = 0; } p.x = 0; p.z = 0; p.face = up > 0 ? 0 : Math.PI; const q = m.pl[11]; q.x = x * up; q.z = z;
  m.owner = p.id; p.carry = 1; m.hs[0].active = p.id; m.hs[0].kind = '';
  m.step([{ ...noInput(), x: up, kick: true }, noInput()]); m.step([{ ...noInput(), x: up, kick: true }, noInput()]); const ring = m.hs[0].target; m.step([{ ...noInput(), x: up }, noInput()]);
  return { ring, to: p.arg?.to };
};

it('kicks to the man in the ring, however short the press', () => { expect(tap(43, 2)).toEqual({ ring: 11, to: 11 }); }); // the ball used to drop 14 metres away, with nobody there
it('finds the man nearest the way you point when nobody is straight ahead', () => { expect(tap(-2, 20)).toEqual({ ring: 11, to: 11 }); });
