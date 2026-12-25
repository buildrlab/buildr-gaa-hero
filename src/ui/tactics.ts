// What a manager can ask of the team during a match, and how the computer's manager chooses.
import { Rng } from '../sim/rng';
import { EVEN, type Level, type Plan } from '../sim/types';
import type { Code } from '../data/teams';

type Part = keyof Plan; type Step = Plan[Part];
export const PARTS: { key: Part; name: string; steps: [Step, string][]; says: (h: boolean) => [string, string, string] }[] = [
  { key: 'attack', name: 'Attack', steps: [[-1, 'Patient'], [0, 'Balanced'], [1, 'Direct']], says: h => ['Men come to the ball and wait for a good shot.', 'A mix of short passes and long ones.', h ? 'Forwards stay up the field and get the ball early.' : 'Forwards stay up the field and more ball is kicked to them.'] },
  { key: 'defence', name: 'Without the ball', steps: [[-1, 'Sit back'], [0, 'Balanced'], [1, 'Press high']], says: () => ['Men drop back and crowd the space in front of goal.', 'Every man minds his own.', 'Two men hunt the ball. It tires the legs.'] },
  { key: 'kickouts', name: 'Kick-outs', steps: [[-1, 'Short'], [0, 'Mixed'], [1, 'Long']], says: () => ['To a free man near goal. Safer, but there is further to go.', 'To whoever is free.', 'Down the middle, for the midfielders to win.'] },
];
/** Puts right whatever was stored or sent by a friend. */
export function cleanPlan(x: unknown): Plan { const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>, one = (v: unknown): Step => (v === 1 || v === -1 ? v : 0); return { attack: one(o.attack), defence: one(o.defence), kickouts: one(o.kickouts) }; }
/** The computer's manager picks a plan for each match. On the easy level the team just plays. */
export function theirPlan(seed: number, level: Level): Plan { if (level === 'easy') return { ...EVEN }; const r = new Rng(seed ^ 0x5eed), one = (): Step => { const v = r.next(); return v < .3 ? -1 : v < .6 ? 1 : 0; }; return { attack: one(), defence: one(), kickouts: one() }; }
/** What the computer's manager changes at half-time, by how far in front his team is. */
export function secondHalf(p: Plan, lead: number, level: Level): Plan { if (level === 'easy' || (lead > -4 && lead < 7)) return p; return lead < 0 ? { ...p, attack: 1, defence: 1 } : { ...p, attack: -1, defence: -1 }; }
/** A word from the sideline while the ball is in play: sit back, keep to the plan, or push up. The kick-outs stay as they were. */
export type Word = -1 | 0 | 1;
export const WORDS: Record<Word, string> = { [-1]: 'Sit back', 0: 'As planned', 1: 'Push up' };
export const calling = (base: Plan, w: Word): Plan => (w ? { ...base, attack: w, defence: w } : { ...base });
/** Which word the team is playing to, when a match is taken up again. */
export const wordOf = (base: Plan, now?: Plan): Word => (!now || (now.attack === base.attack && now.defence === base.defence) || now.attack !== now.defence ? 0 : now.attack as Word);
/** A plan in a sentence, for the panel. */
export function inWords(name: string, p: Plan, code: Code): string {
  const h = code === 'hurling', k = code === 'afl' ? 'kick-ins' : 'kick-outs', L = [['patient on the ball', 'getting the ball forward early'], ['sitting back', 'pressing high'], h ? ['going short with puck-outs', 'going long with puck-outs'] : [`going short with ${k}`, `going long with ${k}`]], out = [p.attack, p.defence, p.kickouts].flatMap((v, i) => (v ? [L[i][v > 0 ? 1 : 0]] : []));
  return out.length ? `${name} are ${out.length > 1 ? `${out.slice(0, -1).join(', ')} and ${out[out.length - 1]}` : out[0]}.` : `${name} are keeping to a balanced game.`;
}
