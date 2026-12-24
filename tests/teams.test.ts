import { expect, it } from 'vitest';
import { CLUBS, club } from '../src/data/clubs';
import { TEAMS, kitGap, pickKits, team } from '../src/data/teams';

it('never sends out two teams who look alike', () => {
  for (const a of TEAMS) for (const b of TEAMS) if (a !== b) { const k = pickKits(a, b); expect(kitGap(k.home, k.away), `${a.name} v ${b.name}`).toBeGreaterThanOrEqual(.3); }
  for (let i = 0; i < CLUBS.length; i += 3) for (let j = 1; j < CLUBS.length; j += 41) if (i !== j) { const k = pickKits(CLUBS[i], CLUBS[j]); expect(kitGap(k.home, k.away)).toBeGreaterThanOrEqual(.3); }
});
it('changes a jersey that shares its main colour with the other team\'s hoops', () => { const b = club('c:waterford:ballygunner')!, c = club('c:waterford:clashmore-kinsalebeg')!; expect(pickKits(c, b).away).not.toBe(b.kit); });
it('leaves well-known pairings alone', () => { for (const [a, b] of [['kerry', 'dublin'], ['cork', 'kilkenny'], ['tipperary', 'kilkenny'], ['limerick', 'cork']]) expect(pickKits(team(a), team(b)).away, `${a} v ${b}`).toBe(team(b).kit); });
