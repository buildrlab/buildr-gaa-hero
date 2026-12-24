import { panel, rating, team, type Code } from '../data/teams';
import { STARS } from '../data/panels';
import { clamp, hash, Rng } from './rng';
import type { Attr, Person } from './types';

// How each line of the team leans: speed, stamina, strength, jump, hands, kicking, shooting, tackling
const LEAN: Record<string, number[]> = { gk: [-.10, -.1, .02, .04, .04, .05, -.2, -.1], fb: [.02, .0, .04, .02, 0, -.06, -.17, .08], hb: [.03, .04, 0, 0, 0, 0, -.08, .05], mf: [-.01, .05, .06, .08, .04, .01, -.03, .01], hf: [.02, .04, 0, 0, .02, .03, .04, -.02], ff: [.03, -.02, 0, 0, .03, .02, .09, -.09] };
export const lineOf = (slot: number) => (slot === 0 ? 'gk' : slot < 4 ? 'fb' : slot < 7 ? 'hb' : slot < 9 ? 'mf' : slot < 12 ? 'hf' : 'ff');

export function makePanel(id: string, code: Code): Person[] {
  const { starters, subs } = panel(id, code), base = rating(team(id), code) / 100, all = [...starters, ...subs];
  // substitutes: the first is the reserve goalkeeper in most published lists; the rest cover lines in turn
  return all.map((name, i) => {
    const slot = i < 15 ? i : i === 15 ? 0 : [8, 5, 11, 13, 2, 10, 6, 14, 9, 3, 12, 7, 4][(i - 16) % 13], L = LEAN[lineOf(slot)], r = new Rng(hash(id + name + code)), star = (STARS[name] ?? 0) / 100, b = base - (i < 15 ? 0 : .035);
    const v = (lean: number, s = .5) => clamp(b + lean + r.normal(.035) + star * s, .3, .99);
    const at: Attr = { spd: v(L[0]), acc: v(L[0]), sta: v(L[1]), str: v(L[2]), jmp: v(L[3]), hands: v(L[4], .8), kick: v(L[5], .9), sho: v(L[6], 1.1), free: clamp(b - .1 + L[6] * .5 + r.normal(.05) + star * 1.7, .3, .99), tac: v(L[7], .5), awr: v(0, 1), gk: slot === 0 ? v(.03, 1) : .3 };
    const ovr = Math.round(100 * (slot === 0 ? at.gk * .7 + at.kick * .3 : (at.spd + at.sta + at.str + at.hands * 1.4 + at.kick + at.awr + (slot < 7 ? at.tac * 2.4 : slot < 9 ? at.tac + at.sho : at.sho * 2.4)) / (slot >= 7 && slot < 9 ? 8.4 : 8.8)));
    return { name, num: i + 1, ovr, at, starter: i < 15 };
  });
}
