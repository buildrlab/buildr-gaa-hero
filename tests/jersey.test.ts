import { expect, it } from 'vitest';
import { jerseyOf, pickKits, team } from '../src/data/teams';
it('names the jersey you are wearing as a supporter would', () => {
  const says = (h: string, a: string) => { const K = pickKits(team(h), team(a)); return [jerseyOf(K.home, K.away), jerseyOf(K.away, K.home)]; };
  expect(says('cork', 'dublin')).toEqual(['red', 'light blue']); expect(says('galway', 'clare')).toEqual(['maroon', 'gold']); expect(says('wexford', 'armagh')).toEqual(['purple', 'orange']);
  expect(says('kilkenny', 'cork')[0]).toBe('black and gold');
  const [k, m] = says('kerry', 'mayo'); expect(k).toBe('green'); expect(m).not.toBe('green'); // Mayo change
  for (const h of ['cork', 'kerry', 'down', 'tyrone', 'laois', 'meath']) for (const a of ['louth', 'mayo', 'derry', 'kildare', 'cavan', 'limerick']) { const [x, y] = says(h, a); expect(x).not.toBe(y); }
});
