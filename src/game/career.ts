// One player's life in the game: a lad at his club who works on his skills, catches the eye, and is called up to his county.
import { FIRST_NAMES, SURNAMES } from '../data/clubnames';
import { club } from '../data/clubs';
import { rating, team, type Code } from '../data/teams';
import { clamp, hash, Rng } from '../sim/rng';
import { lineOf, makePanel, makePerson, overall } from '../sim/people';
import type { Attr, Person, Sheet } from '../sim/types';
import { mark, type Man } from './squad';

export interface YearLog { year: number; team: string; apps: number; goals: number; points: number; avg: number }
export interface Hero {
  name: string; code: Code; slot: number; club: string; county: string; age: number; at: Attr;
  /** Points to spend on skills, and all ever earned. */ xp: number; earned: number; stage: 'club' | 'county';
  log: YearLog[]; best: number; potm: number; /** What the manager asked for in the next match. */ goal: number; /** What was said after the last one. */ said: string[]; /** How much the manager asks of him, from 0 to 3. It follows how he has been doing. */ ask?: number;
}
export const START_AGE = 18, LAST_AGE = 36;

export const SKILLS: { id: string; name: string; note: (h: boolean) => string; at: (keyof Attr)[] }[] = [
  { id: 'pace', name: 'Pace', note: () => 'Top speed and getting away from a man', at: ['spd', 'acc'] },
  { id: 'engine', name: 'Stamina', note: () => 'Still running late in the match', at: ['sta'] },
  { id: 'strength', name: 'Strength', note: () => 'Shoulders, and holding off a tackle', at: ['str'] },
  { id: 'air', name: 'High ball', note: () => 'Jumping, and winning it in the air', at: ['jmp'] },
  { id: 'hands', name: 'Hands', note: h => (h ? 'First touch and control' : 'Clean catching and hand passing'), at: ['hands'] },
  { id: 'kick', name: 'Kicking', note: h => (h ? 'Length and accuracy off the hurley' : 'Length and accuracy off the boot'), at: ['kick'] },
  { id: 'shoot', name: 'Shooting', note: () => 'Points and goals from play', at: ['sho'] },
  { id: 'free', name: 'Frees', note: () => 'Shots from placed balls', at: ['free'] },
  { id: 'tackle', name: 'Tackling', note: () => 'Winning the ball without giving a free', at: ['tac'] },
];
/** A goalkeeper's own skill, and what else he works on. */
const SAVING: (typeof SKILLS)[number] = { id: 'save', name: 'Saving', note: () => 'Getting to a low shot, and holding it', at: ['gk'] };
export const skillsFor = (h: Pick<Hero, 'slot'>) => (h.slot ? SKILLS : [SAVING, ...SKILLS.filter(k => ['kick', 'air', 'hands', 'pace', 'strength'].includes(k.id))]);
/** The same nine skills, in the words of Aussie rules. */
const AUSSIE: Record<string, [string, string]> = { air: ['Marking', 'Jumping, and winning it in the air'], hands: ['Hands', 'Clean hands on the ground, and handballs'], shoot: ['Goalkicking', 'Goals on the run and from a snap'], free: ['Set shots', 'Goals after a mark or a free kick'], tackle: ['Tackling', 'Winning the ball without giving a free kick'], strength: ['Strength', 'Holding your ground, and breaking a tackle'] };
export const skillName = (s: { id: string; name: string }, code: Code) => (s.id === 'kick' && code === 'hurling' ? 'Striking' : (code === 'afl' && AUSSIE[s.id]?.[0]) || s.name);
export const skillNote = (s: (typeof SKILLS)[number], code: Code) => (code === 'afl' && AUSSIE[s.id]?.[1]) || s.note(code === 'hurling');
/** Whoever is being trained: a Gaelic player or an Aussie rules one. */
export type Learner = Pick<Hero, 'at' | 'xp' | 'age'>;
export const levelOf = (h: Pick<Hero, 'at'>, k: (typeof SKILLS)[number]) => Math.round(100 * k.at.reduce((a, x) => a + h.at[x], 0) / k.at.length);
export const ovrOf = (h: Hero) => overall(h.at, h.slot);
/** A point more of anything costs more the better he already is. */
export const costOf = (level: number) => (level >= 99 ? 0 : level >= 92 ? 4 : level >= 84 ? 3 : level >= 74 ? 2 : 1);
export function improve(h: Learner, id: string): boolean {
  const k = [SAVING, ...SKILLS].find(s => s.id === id); if (!k) return false; const c = costOf(levelOf(h, k)); if (!c || h.xp < c) return false;
  h.xp -= c; for (const a of k.at) h.at[a] = Math.min(.99, h.at[a] + .01); h.at.awr = Math.min(.97, h.at.awr + .0012); return true;
}

/** Spends every point on what matters most where he plays, a little on each, for anybody who would sooner be playing. `rate` says how good he is overall. */
export function spendAll<H extends Learner>(h: H, skills: typeof SKILLS, rate: (h: H) => number): string[] {
  const got = new Map<string, number>(), worth = new Map(skills.map(k => [k.id, rate({ ...h, at: { ...h.at, ...Object.fromEntries(k.at.map(a => [a, h.at[a] + .3])) } }) - rate(h)]));
  for (;;) { const can = skills.filter(k => { const c = costOf(levelOf(h, k)); return c > 0 && c <= h.xp; }); if (!can.length) return [...got.keys()]; const v = (k: (typeof SKILLS)[number]) => (worth.get(k.id)! + .5) / costOf(levelOf(h, k)) / (1 + (got.get(k.id) ?? 0)), k = can.reduce((a, b) => (v(b) > v(a) ? b : a)); improve(h, k.id); got.set(k.id, (got.get(k.id) ?? 0) + 1); }
}

/** Eighteen years old, and a little short of the men around him. */
export function newHero(name: string, code: Code, slot: number, clubId: string): Hero {
  const base = Math.max(.52, rating(team(clubId), code) / 100 - .03), at = makePerson(name, `hero${name}${clubId}`, slot, base, slot + 1, true).at; if (slot) at.gk = .3;
  return { name, code, slot, club: clubId, county: club(clubId)!.county, age: START_AGE, at, xp: 6, earned: 6, stage: 'club', log: [], best: 0, potm: 0, goal: 0, said: [] };
}
export const personOf = (h: Hero): Person => ({ name: h.name, num: h.slot + 1, ovr: ovrOf(h), at: { ...h.at }, starter: true });
/** Why this name can't be used, if it can't. Two men of one name on a team could not be told apart. */
export function nameProblem(name: string, clubId: string, code: Code): string {
  if (name.trim().split(/\s+/).length < 2) return 'Give him a first name and a surname.'; if (name.length > 26) return 'That name is too long for the back of the programme.';
  const c = club(clubId); for (const id of [clubId, c?.county ?? '']) if (id && makePanel(id, code).some(p => p.name.toLowerCase() === name.toLowerCase())) return `${team(id).name} already have a player of that name.`; return '';
}
/** A made-up name to start with, common where he is from. `taken` turns down the names of real players. */
export function suggestName(county: string, taken: (name: string) => boolean, next: () => number = Math.random): string {
  const own = SURNAMES[county] ?? Object.values(SURNAMES).flat(), one = (L: readonly string[]) => L[Math.floor(next() * L.length)];
  for (let i = 0; i < 60; i++) { const n = `${one(FIRST_NAMES)} ${one(own)}`; if (n.length <= 26 && !taken(n)) return n; } return '';
}
export const heroMan = (h: Hero): Man => ({ i: -1, who: personOf(h), slot: h.slot, out: 0, what: '', ban: 0, form: .1, tired: 0, apps: 0, goals: 0, points: 0, reds: 0, rated: [] });
export const heroAt = (men: Man[], h: Hero) => men.findIndex(m => m.i === -1 && m.who?.name === h.name);

// ---------- what the manager wants
export interface Task { text: string; done: (s: Sheet) => boolean; so: (s: Sheet) => string }
const n = (k: number, one: string, many = one + 's') => `${k} ${k === 1 ? one : many}`;
/** How much the manager asks: a little of a new man, more each time he does it, and less when it is beyond him. */
export const askOf = (h: Hero) => Math.floor(h.ask ?? (h.stage === 'county' ? 1 : 0));
export function tasksFor(h: Hero): Task[] {
  const L = lineOf(h.slot), score = (k: number): Task => ({ text: `Score ${n(k, 'point')} or more. A goal counts as three.`, done: s => s.goals * 3 + s.points >= k, so: s => n(s.goals * 3 + s.points, 'point') }), tackles = (k: number): Task => ({ text: k === 1 ? 'Win the ball back at least once.' : `Win the ball back ${k} times.`, done: s => s.tackles >= k, so: s => n(s.tackles, 'tackle') + ' won' });
  if (L === 'gk') { const saves = (k: number): Task => ({ text: `Make ${n(k, 'save')}${k > 1 ? ' or more' : ''}.`, done: s => s.saves >= k, so: s => n(s.saves, 'save') }), shut: Task = { text: 'Let in no goal.', done: s => s.conceded === 0, so: s => n(s.conceded, 'goal') + ' let in' }; const strict: Task = { text: 'Let in no goal, and give away no frees.', done: s => s.conceded === 0 && s.fouls === 0, so: s => `${n(s.conceded, 'goal')} let in, ${n(s.fouls, 'free')} given away` }; return [[shut, saves(1)], [shut, saves(1), strict], [strict, saves(2)], [saves(2), saves(3), strict]][askOf(h)]; }
  const clean: Task = { text: 'Give away no frees, and win at least one ball back.', done: s => s.fouls === 0 && s.tackles > 0, so: s => (s.fouls ? n(s.fouls, 'free') + ' given away' : 'no ball won back') }, tidy: Task = { text: 'Score, and kick no wides.', done: s => s.wides === 0 && s.goals + s.points > 0, so: s => (s.goals + s.points ? n(s.wides, 'wide') : 'no score') }, goal: Task = { text: 'Get a goal.', done: s => s.goals > 0, so: () => 'no goal' }, busy: Task = { text: 'Score, or win the ball back.', done: s => s.goals + s.points + s.tackles > 0, so: () => 'no score and no ball won back' }, high: Task = { text: 'Win a ball in the air.', done: s => s.catches > 0, so: () => 'nothing won in the air' };
  const hold = (k: number): Task => ({ text: k ? 'Let your own man score no more than a point from play.' : 'Let your own man score nothing from play.', done: s => (s.let ?? 0) <= k, so: s => `your man scored ${n(s.let ?? 0, 'point')}` });
  if (h.code === 'hurling' && L !== 'fb') tidy.text = 'Score, and strike no wides.'; const R: Task[][] = L === 'ff' ? [[score(1), tidy, busy], [score(2), tidy, high], [score(3), tidy, goal], [score(4), goal, score(5)]]
    : L === 'hf' ? [[score(1), tackles(1)], [tidy, score(1), high, tackles(1)], [score(2), tackles(2)], [score(3), tackles(3)]]
    : L === 'mf' ? [[high, tackles(1)], [score(1), high], [score(2), tackles(2)], [score(3), tackles(3)]] : [[tackles(1), high, hold(1)], [clean, hold(1)], [tackles(2), hold(0)], [tackles(3), hold(0)]];
  return R[askOf(h)];
}
export const taskNow = (h: Hero) => { const T = tasksFor(h); return T[h.goal % T.length]; };

/** What moves his mark out of ten, in the place he plays: it has to say what mark() in squad.ts does. */
export const countsFor = (h: Pick<Hero, 'slot' | 'code'>) => { const L = lineOf(h.slot), ko = h.code === 'hurling' ? 'puck-outs' : 'kick-outs';
  return `Your mark out of ten goes up for ${L === 'gk' ? `saves, and for ${ko} that your team wins` : h.slot < 7 ? 'tackles, for keeping your own man from scoring, and for shots of his that miss' : L === 'mf' ? 'scores, tackles and balls won in the air' : 'scores first, then for tackles and balls won in the air'}. It goes down for ${L === 'gk' ? 'goals let in' : h.slot < 7 ? 'what your own man scores, and for frees given away' : 'wides and for frees given away'}. Winning helps.`; };

/** How his day went, in a line: what the manager thought, his scores and his mark. The first thing said is about him, not to him. */
export const dayOf = (said: string[]) => (said.length > 1 ? said.slice(1) : said).join(' ');
/** The same at half-time, against what the manager asked for. */
export const soFar = (T: { text: string; done: (s: Sheet) => boolean; so: (s: Sheet) => string }, s: Sheet | undefined, boss = 'manager') => `The ${boss} wants: ${T.text} ${!s || s.min < 1 ? 'You come on now.' : T.done(s) ? 'So far you have done it.' : `So far: ${T.so(s)}.`}`;

/** Settle his day: the mark, the points to spend, and what people said. Returns the mark. */
export function afterDay(h: Hero, s: Sheet | undefined, margin: number, topOfTeam: boolean, seed: number): number {
  const r = new Rng(hash(`career${seed}${h.name}`)), T = taskNow(h); h.goal = Math.floor(r.next() * 997); h.said = []; if (!s || s.min < 1) { h.said.push('You did not play in this one.'); return 0; }
  const v = mark(s, margin) || 6, met = T.done(s), extra = 2 + Math.max(1, askOf(h)), last = h.name.split(' ').slice(1).join(' '); let got = clamp(Math.round((v - 4.6) * 1.5), 1, 9); if (met) got += extra; h.ask = clamp((h.ask ?? askOf(h)) + (met ? .75 : -.5), 0, 3); if (taskNow(h).text === T.text) h.goal++; const star = topOfTeam && margin > 0; if (star) { got += 2; h.potm++; }
  h.xp += got; h.earned += got; h.best = Math.max(h.best, v); const pts = s.goals * 3 + s.points, pick = (a: string[]) => a[Math.floor(r.next() * a.length)];
  h.said.push(star ? pick([`${last} was the best man on the field.`, `Nobody could live with ${last}.`]) : v >= 7.6 ? pick([`A big day for ${last}.`, `${last} will be hard to leave out after that.`]) : v >= 6.4 ? met ? pick([`${last} did his job.`, `A steady hour from ${last}.`]) : pick([`A quiet day for ${last}.`, `There is more to come from ${last}.`]) : pick([`${last} never got into it.`, `A day for ${last} to forget.`]));
  h.said.push(met ? `You did what the manager asked: ${extra} extra skill points.` : `The manager asked: “${T.text.split('. ')[0].replace(/\.$/, '')}.” This time: ${T.so(s)}.`); if (pts > 0) h.said.push(`You scored ${s.goals}-${String(s.points).padStart(2, '0')}.`); if ((s.back ?? 0) > 30 && !s.let && !/^Let your own/.test(T.text)) h.said.push('Your man got nothing from play.'); h.said.push(`Your mark was ${v.toFixed(1)}. You have earned ${n(got, 'skill point')}.`); return v;
}

// ---------- year to year
/** The weakest man the county carry in his line: the one he has to be better than. */
export function toBeat(h: Hero): Person { const P = makePanel(h.county, h.code), L = lineOf(h.slot); if (!h.slot) return [P[0], P[15]].filter(Boolean).sort((a, b) => overall(a.at, 0) - overall(b.at, 0))[0]; return P.slice(1).filter((_, i) => lineOf(i + 1) === L || i + 1 > 14).sort((a, b) => overall(a.at, h.slot) - overall(b.at, h.slot))[0]; }
/** How good he must be for a call. Strong counties take a young man in to learn, and no county takes just anyone. */
export const barOf = (h: Hero) => clamp(overall(toBeat(h).at, h.slot), 60, 72);
/** The average mark, over a year, that would bring the call from the county. */
export const markFor = (h: Hero) => Math.max(5.5, Math.ceil((6.8 + (barOf(h) - ovrOf(h)) / 5) * 10) / 10);
/** The same, once the points he has saved up are spent. */
export const markSpent = (h: Hero) => { const q = { ...h, at: { ...h.at } }; spendAll(q, skillsFor(h), ovrOf); return markFor(q); };
export const wanted = (h: Hero, avg: number) => ovrOf(h) + (avg - 6.8) * 5 >= barOf(h);
/** A year older: he fills out until he is 25, and slows down after 30. */
export function grow(h: Learner) {
  h.age++;
  if (h.age < 25) for (const k of Object.keys(h.at) as (keyof Attr)[]) if (k !== 'gk' || h.at.gk > .31) h.at[k] = Math.min(.97, h.at[k] + .008); // he is still filling out
  if (h.age > 30) { const k = (h.age - 30) * .012; for (const a of ['spd', 'acc', 'sta', 'jmp'] as const) h.at[a] = Math.max(.4, h.at[a] - k); }
}
/** Close the book on a year, and say where he plays next. */
export function turnYear(h: Hero, m: Man | undefined, year: number, teamId: string): 'up' | 'down' | 'stay' | 'retire' {
  const avg = m?.rated.length ? m.rated.reduce((a, b) => a + b, 0) / m.rated.length : 0; h.log.push({ year, team: teamId, apps: m?.apps ?? 0, goals: m?.goals ?? 0, points: m?.points ?? 0, avg: Math.round(avg * 10) / 10 }); grow(h);
  if (h.age > LAST_AGE) return 'retire';
  const said = avg || 6.5, /* a year lost to injury is not held against him */ ok = wanted(h, said); if (h.stage === 'club' && ok) { h.stage = 'county'; return 'up'; } if (h.stage === 'county' && !ok && said < 6.2) { h.stage = 'club'; return 'down'; } return 'stay';
}
/** A few words for a man who has played his last match, going by what he did. */
export function farewell(apps: number, medals: number, years: number): string {
  const n = (k: number, one: string) => `${k} ${one}${k === 1 ? '' : 's'}`, did = `${n(years, 'year')}, ${n(apps, 'match').replace('matchs', 'matches')}`; return medals ? `${did} and ${n(medals, 'medal')}. ${medals >= 10 ? 'One of the greats.' : medals >= 4 ? 'They will talk about you for years.' : 'Nobody can take that from you.'}` : apps ? `${did}, and never a medal. You gave them everything.` : 'You never got your chance.';
}
export const totals = (h: Hero, m?: Man) => h.log.reduce((a, l) => ({ apps: a.apps + l.apps, goals: a.goals + l.goals, points: a.points + l.points }), { apps: m?.apps ?? 0, goals: m?.goals ?? 0, points: m?.points ?? 0 });
export const validHero = (x: unknown): x is Hero => { const h = x as Hero; return !!h && typeof h.name === 'string' && !!h.at && !!club(h.club) && Array.isArray(h.log) && h.slot >= 0 && h.slot < 15; };
