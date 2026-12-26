import { expect, it } from 'vitest';
import { noInput, type Input } from '../src/sim/types';
import { Match } from '../src/sim/match';

/** Seconds from one short press at a free until the ball is on its way. */
const after = (simple: boolean, btn: 'hand' | 'shoot' | 'kick', out: number, frames = 4, code: 'football' | 'hurling' = 'hurling') => {
  const m = new Match({ code, home: 'cork', away: 'limerick', seed: 4, halfSecs: 300, level: 'medium', human: [true, false], simple: [simple, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as ConstructorParameters<typeof Match>[0]);
  m.award({ type: 'free', side: 0, x: m.dir[0] * (m.pitch.hl - out), z: 8 } as Parameters<Match['award']>[0]); let n = 0; while (!m.set?.ready) m.step([noInput(), noInput()]);
  const shot = m.set.shot; for (; n < 60 * 20 && m.phase === 'set'; n++) { const i: Input = noInput(); i[btn] = n >= 5 && n < 5 + frames; m.step([i, noInput()]); } return { shot, secs: n / 60 };
};

it('shoots a free on one press, though he had meant to pass it', () => { const a = after(true, 'shoot', 82); expect(a.shot).toBe(false); expect(a.secs).toBeLessThan(4); });
it('passes a free on one press, though he had meant to shoot it', () => { const a = after(true, 'hand', 25, 4, 'football'); expect(a.shot).toBe(true); expect(a.secs).toBeLessThan(5.5); });
it('takes Hand for a pass at a free with the full controls, as well as Kick', () => { for (const b of ['hand', 'kick'] as const) { const a = after(false, b, 25); expect(a.shot).toBe(true); expect(a.secs, b).toBeLessThan(8); } });
it('takes a kick-out on any button', () => {
  for (const b of ['hand', 'kick', 'shoot', 'low', 'act'] as const) {
    const m = new Match({ code: 'football', home: 'cork', away: 'galway', seed: 4, halfSecs: 300, level: 'medium', human: [true, false], simple: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as ConstructorParameters<typeof Match>[0]);
    m.award({ type: 'kickout', side: 0, x: -m.dir[0] * (m.pitch.hl - 13), z: 0 } as Parameters<Match['award']>[0]); while (!m.set?.ready) m.step([noInput(), noInput()]);
    let n = 0; for (; n < 60 * 20 && m.phase === 'set'; n++) { const i: Input = noInput(); i[b] = n >= 5 && n < 9; m.step([i, noInput()]); } expect(n / 60, b).toBeLessThan(5);
  }
});
