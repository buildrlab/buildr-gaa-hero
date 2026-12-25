// Puts the eighteen clubs into the game: their players' skills, their match-day squads, and the club as a team that can be picked.
import { register, team, type Team } from '../data/teams';
import { setSquad } from '../sim/people';
import { clamp, hash, Rng } from '../sim/rng';
import type { Attr, Person } from '../sim/types';
import { AFL_CLUBS, type AflClub } from './clubs';

export const aflId = (club: string) => 'afl:' + club;
/** Eighteen on the field and five on the interchange bench. */
export const AFL_SQUAD = 23;
/** The job that goes with each place on the field, in the order they line out. */
export const PLACE = ['Back pocket', 'Full back', 'Back pocket', 'Half back', 'Centre half back', 'Half back', 'Wing', 'Centre', 'Wing', 'Half forward', 'Centre half forward', 'Half forward', 'Forward pocket', 'Full forward', 'Forward pocket', 'Ruck', 'Ruck rover', 'Rover'];
export const JOB = 'DKDDKDMMMFTFFTFRMM';
export const ROLE_NAME: Record<string, string> = { D: 'Defender', K: 'Key defender', M: 'Midfielder', F: 'Forward', T: 'Key forward', R: 'Ruck' };
// How each job leans: speed, stamina, strength, jump, hands, kicking, goalkicking, tackling
export const LEAN: Record<string, number[]> = { D: [.02, .02, 0, 0, 0, .03, -.12, .04], K: [-.05, -.03, .08, .05, .02, -.02, -.18, .07], M: [.01, .08, 0, -.02, .02, .02, -.04, .03], F: [.04, 0, -.05, -.01, .01, 0, .07, -.01], T: [-.05, -.04, .08, .07, .05, -.01, .05, -.09], R: [-.1, -.02, .12, .13, 0, -.08, -.1, 0] };

/** A man's skills: always the same for the same key. */
export function makeMan(key: string, rate: number, role: string): Attr {
  const L = LEAN[role], r = new Rng(hash(key)), b = rate / 100, v = (i: number, s = 1) => clamp(b + L[i] * s + r.normal(.025), .3, .99);
  return { spd: v(0), acc: v(0), sta: v(1), str: v(2), jmp: v(3), hands: v(4), kick: v(5), sho: v(6), free: v(6, .8), tac: v(7), awr: clamp(b + r.normal(.02), .3, .99), gk: .3 };
}
function man(name: string, num: number, rate: number, role: string, club: AflClub, starter: boolean): Person {
  const at = makeMan('afl' + club.id + name, rate, role);
  return { name, num, ovr: rate, at, starter, role, ...(name === club.captain ? { cap: true } : {}) };
}
const LISTS = new Map<string, Person[]>();
/** Everybody on a club's list, the best 23 first. */
export function clubList(id: string): Person[] {
  const own = LISTS.get(id); if (own) return own; const c = AFL_CLUBS.find(x => aflId(x.id) === id); if (!c) return [];
  const P = c.best.split(', ').map((t, i) => { const m = /^(.+) (\d+) (\d+)(?: ([DKMFTR]))?$/.exec(t)!; return man(m[1], +m[2], +m[3], m[4] ?? JOB[i], c, i < 18); });
  // the men outside the first 23 have no figures of their own here, so they sit a step below the bench
  for (const t of c.rest.split(', ')) { const m = /^(.+) (\d+) ([DKMFTR])$/.exec(t)!; P.push(man(m[1], +m[2], 66 + hash(c.id + m[1]) % 8, m[3], c, false)); } LISTS.set(id, P); return P;
}
export function enlistAfl() {
  for (const c of AFL_CLUBS) {
    const id = aflId(c.id), P = clubList(id).slice(0, AFL_SQUAD); setSquad(id, 'afl', P);
    const t: Team = { id, name: c.name, irish: c.nick, short: c.short, province: c.state, ground: aflId(c.ground), fb: 0, hu: 0, au: c.rate, kit: c.kit, alt: c.alt, gk: c.kit, crowd: [c.kit.a, c.kit.b, ...(c.kit.c ? [c.kit.c] : [])] }; register(t);
  }
}
export const nick = (id: string) => team(id).irish;

/** Who can stand in for whom, the best fit first. */
export const KIN: Record<string, string> = { D: 'DKM', K: 'KDT', M: 'MFD', F: 'FMT', T: 'TFR', R: 'RTK' };
/** What a man loses by doing another man's job: more, the further it is from his own. Nobody but a ruckman should be sent into the ruck while there is one to send. */
export const outOfJob = (p: Person, job: string) => { const k = KIN[job].indexOf(p.role ?? 'M'); return (k < 0 ? 15 : k * 5) + (job === 'R' && p.role !== 'R' ? 20 : 0); };
/** What a man is worth in somebody else's place. */
export const inPlaceOf = (p: Person, out: Person) => p.ovr - outOfJob(p, out.role ?? 'M');
