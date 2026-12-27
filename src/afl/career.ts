// One player's life in Aussie rules: drafted at eighteen, first off the bench, then a place in the side, and offers from other clubs if he is good.
import { grow, LAST_AGE, SKILLS, START_AGE, type YearLog } from '../game/career';
import { team } from '../data/teams';
import type { Man } from '../game/squad';
import { clamp, hash, Rng } from '../sim/rng';
import type { Attr, Person, Sheet } from '../sim/types';
import { AFL_CLUBS } from './clubs';
import { AFL_SQUAD, LEAN, ROLE_NAME, aflId, clubList, makeMan } from './league';

export interface AflHero {
  name: string; num: number; role: string; club: string; /** His place in the draft, or 0 if he chose his club. */ draft: number; age: number; at: Attr;
  /** Points to spend on skills, and all ever earned. */ xp: number; earned: number; log: YearLog[]; best: number; potm: number; goal: number; said: string[];
}
export const ROLES = ['M', 'F', 'T', 'D', 'K', 'R'];
/** What each job asks for: speed, stamina, strength, jump, hands, kicking, goalkicking, tackling. */
const WEIGH: Record<string, number[]> = { D: [1.2, 1, .8, .8, 1.1, 1.3, .2, 1.6], K: [.7, .8, 1.5, 1.5, 1.3, .6, .1, 1.5], M: [1.2, 1.6, .8, .3, 1.4, 1.4, .6, 1], F: [1.5, 1, .5, .6, 1.2, 1, 2, .6], T: [.7, .7, 1.4, 1.6, 1.4, .7, 2, .1], R: [.5, 1.1, 1.6, 2.2, 1, .6, .4, .5] };
/** How good these skills are for this job, on the same scale as the clubs' own players. */
export function aflOverall(at: Attr, role: string) {
  const v = [(at.spd + at.acc) / 2, at.sta, at.str, at.jmp, at.hands, at.kick, at.sho * .7 + at.free * .3, at.tac], W = WEIGH[role], L = LEAN[role]; let sum = at.awr, n = 1; v.forEach((x, i) => { sum += (x - L[i]) * W[i]; n += W[i]; }); return clamp(Math.round(sum / n * 100), 30, 99);
}
export const aflOvr = (h: AflHero) => aflOverall(h.at, h.role);
const freeNumber = (club: string) => { const used = new Set(clubList(club).map(p => p.num)); let n = 1; while (used.has(n)) n++; return n; };

/** The weakest club picks first. */
export const draftOrder = () => AFL_CLUBS.map(c => aflId(c.id)).sort((a, b) => (team(a).au ?? 0) - (team(b).au ?? 0));
export function newAflHero(name: string, role: string, club: string, draft = 0): AflHero {
  return { name, num: freeNumber(club), role, club, draft, age: START_AGE, at: makeMan('hero' + name + role, 71, role), xp: 6, earned: 6, log: [], best: 0, potm: 0, goal: 0, said: [] };
}
export const aflPerson = (h: AflHero): Person => ({ name: h.name, num: h.num, ovr: aflOvr(h), at: { ...h.at }, starter: false, role: h.role });
/** Why this name can't be used, if it can't. Two men of one name on a team could not be told apart. */
export function aflNameProblem(name: string, club = ''): string {
  if (name.trim().split(/\s+/).length < 2) return 'Give him a first name and a surname.'; if (name.length > 26) return 'That name is too long for the scoreboard.';
  for (const c of AFL_CLUBS) { const id = aflId(c.id); if (club && id !== club) continue; if (clubList(id).some(p => p.name.toLowerCase() === name.toLowerCase())) return `${c.name} already have a player of that name.`; } return '';
}
export const aflMan = (h: AflHero): Man => ({ i: -1, who: aflPerson(h), slot: 7, out: 0, what: '', ban: 0, form: .1, tired: 0, apps: 0, goals: 0, points: 0, reds: 0, rated: [] });
export const aflAt = (men: Man[], h: AflHero) => men.findIndex(m => m.i === -1 && m.who?.name === h.name);
/** He is always one of the twenty-three when he is fit. Whether he starts is up to the coach. */
export function withHero(side: number[], k: number, fit: boolean, P: Person[]): number[] {
  if (!fit || side.includes(k)) return side; const out = side.slice(), rucks = out.filter(q => P[q]?.role === 'R').length; for (let i = AFL_SQUAD - 1; i >= 18; i--) if (out[i] < 0 || P[out[i]].role !== 'R' || P[k].role === 'R' || rucks > 2) { out[i] = k; return out; } out[AFL_SQUAD - 1] = k; return out;
}

// ---------- what the coach wants
export interface AflTask { text: string; done: (s: Sheet) => boolean; so: (s: Sheet) => string }
const n = (k: number, one: string, many = one + 's') => `${k} ${k === 1 ? one : many}`, touches = (s: Sheet) => s.kicks + s.hands;
/** Fewer things happen in short quarters, so less is asked. `q` is the minutes in a quarter. */
export function aflTasks(role: string, q: number): AflTask[] {
  const ball = (k: number): AflTask => ({ text: `Get ${n(k, 'disposal')} or more. Kicks and handballs both count.`, done: s => touches(s) >= k, so: s => n(touches(s), 'disposal') }), mark = (k: number): AflTask => ({ text: k > 1 ? `Take ${k} marks.` : 'Take a mark.', done: s => s.marks >= k, so: s => n(s.marks, 'mark') });
  const goals = (k: number): AflTask => ({ text: k > 1 ? `Kick ${k} goals.` : 'Kick a goal.', done: s => s.goals >= k, so: s => n(s.goals, 'goal') }), tackle: AflTask = { text: 'Win the ball back with a tackle.', done: s => s.tackles > 0, so: () => 'no tackles that won the ball' }, clean: AflTask = { text: `Give away no free kicks, and get ${n(Math.max(1, Math.round(q * .3)), 'disposal')} or more.`, done: s => s.fouls === 0 && touches(s) >= Math.max(1, Math.round(q * .3)), so: s => `${n(s.fouls, 'free kick')} given away and ${n(touches(s), 'disposal')}` };
  const taps: AflTask = { text: `Win ${Math.round(q * 1.5)} hit-outs in the ruck.`, done: s => s.taps >= Math.round(q * 1.5), so: s => n(s.taps, 'hit-out') }, some = (k: number) => Math.max(1, Math.round(q * k)), long = q > 7;
  return role === 'M' ? [ball(some(1.2)), tackle, mark(long ? 2 : 1), ball(some(1.5))] : role === 'F' ? [goals(1), ball(some(.7)), mark(long ? 2 : 1), goals(long ? 2 : 1)] : role === 'T' ? [goals(long ? 2 : 1), mark(long ? 3 : 1), goals(long ? 3 : 2)] : role === 'R' ? [taps, ball(some(1)), mark(1)] : [clean, mark(1), ball(some(.6)), tackle];
}
export const aflTask = (h: AflHero, q: number) => { const T = aflTasks(h.role, q); return T[h.goal % T.length]; };

/** Settle his day: the points to spend, and what people said. `v` is his mark out of ten. */
export function afterAflDay(h: AflHero, s: Sheet | undefined, v: number, margin: number, topOfTeam: boolean, q: number, seed: number) {
  const r = new Rng(hash(`aflcareer${seed}${h.name}`)), T = aflTask(h, q); h.goal = Math.floor(r.next() * 997); h.said = []; if (!s || s.min < 1) { h.said.push('You did not play in this one.'); return; }
  if (aflTask(h, q).text === T.text) h.goal++; const met = T.done(s), last = h.name.split(' ').slice(1).join(' '), star = topOfTeam && margin > 0, pick = (a: string[]) => a[Math.floor(r.next() * a.length)]; let got = v ? clamp(Math.round((v - 4.8) * 1.2), 1, 6) : 1; if (met) got += 2; if (star) { got += 2; h.potm++; }
  h.xp += got; h.earned += got; h.best = Math.max(h.best, v);
  h.said.push(star ? pick([`${last} was the best player on the ground.`, `Nobody could live with ${last}.`]) : v >= 7.6 ? pick([`A big day for ${last}.`, `${last} will be hard to leave out after that.`]) : v >= 6.2 ? met ? pick([`${last} did his job.`, `A steady game from ${last}.`]) : pick([`A quiet day for ${last}.`, `There is more to come from ${last}.`]) : pick([`${last} never got into it.`, `A day for ${last} to forget.`]));
  const did = `${n(touches(s), 'disposal')}, ${n(s.marks, 'mark')}${s.taps ? `, ${n(s.taps, 'hit-out')}` : ''}${s.goals + s.behinds ? `, ${[s.goals ? n(s.goals, 'goal') : '', s.behinds ? n(s.behinds, 'behind') : ''].filter(Boolean).join(' and ')}` : ''}.`, so = T.so(s);
  h.said.push(met ? 'You did what the coach asked: 2 extra skill points.' : `The coach asked: “${T.text.split('. ')[0].replace(/\.$/, '')}.”${did.includes(so) ? '' : ` This time: ${so}.`}`, did, `${v ? `Your mark was ${v.toFixed(1)}. ` : ''}You have earned ${n(got, 'skill point')}.`);
}

// ---------- year to year
/** The weakest man who starts in his job at a club: the one he has to be better than. */
export const toBeatAt = (club: string, role: string) => Math.min(...clubList(club).slice(0, 18).filter(p => p.role === role).map(p => p.ovr));
/** The clubs that would put him straight in the side, the strongest of them and one other. Nobody can move in his first two years. */
export function offersFor(h: AflHero, year: number): string[] {
  if (h.age < START_AGE + 2) return []; const v = aflOvr(h), r = new Rng(hash(`offers${h.name}${year}`)), L = AFL_CLUBS.map(c => aflId(c.id)).filter(id => id !== h.club && !aflNameProblem(h.name, id) && v >= toBeatAt(id, h.role) + 1).sort((a, b) => (team(b).au ?? 0) - (team(a).au ?? 0)); return L.length > 1 ? [L[0], L[1 + Math.floor(r.next() * (L.length - 1))]] : L;
}
/** Close the book on a year. */
export function turnAflYear(h: AflHero, m: Man | undefined, year: number): 'stay' | 'out' | 'retire' {
  const avg = m?.rated.length ? m.rated.reduce((a, b) => a + b, 0) / m.rated.length : 0; h.log.push({ year, team: h.club, apps: m?.apps ?? 0, goals: m?.goals ?? 0, points: 0, avg: Math.round(avg * 10) / 10 }); grow(h); if (h.age > LAST_AGE) return 'retire';
  return h.log.length >= 3 && avg > 0 && avg < 5.9 && aflOvr(h) < toBeatAt(h.club, h.role) - 6 ? 'out' : 'stay';
}
/** Who takes him when his club lets him go: whichever of the others needs him most. */
export const lifeline = (h: AflHero) => AFL_CLUBS.map(c => aflId(c.id)).filter(id => id !== h.club && !aflNameProblem(h.name, id)).sort((a, b) => toBeatAt(a, h.role) - toBeatAt(b, h.role))[0];
export function joinClub(h: AflHero, club: string) { h.club = club; h.num = freeNumber(club); }
export const aflTotals = (h: AflHero, m?: Man) => h.log.reduce((a, l) => ({ apps: a.apps + l.apps, goals: a.goals + l.goals }), { apps: m?.apps ?? 0, goals: m?.goals ?? 0 });
export const validAflHero = (x: unknown): x is AflHero => { const h = x as AflHero; return !!h && typeof h.name === 'string' && !!h.at && SKILLS.every(k => k.at.every(a => typeof h.at[a] === 'number')) && !!ROLE_NAME[h.role] && AFL_CLUBS.some(c => aflId(c.id) === h.club) && Array.isArray(h.log) && Array.isArray(h.said); };
