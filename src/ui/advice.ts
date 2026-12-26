// One thing to try, picked from the player's own figures: the coach's word at half-time and full time.
import type { Code } from '../data/teams';
import type { Plan, Stats } from '../sim/types';

/** `B` names the buttons for the device in hand, and `swap` the one that changes player. `told` keeps what has been said at an earlier break, so that nobody reads the same thing twice in a match. Returns nothing when there is no fault worth a word. */
export function tryThis(me: Stats, them: Stats, code: Code, margin: number, B: { pass: string; shoot: string } | null, swap = B?.pass ?? '', told: number[] = []): string {
  const n = (k: number, one: string) => `${k} ${one}${k === 1 ? '' : 's'}`, press = (k: 'pass' | 'shoot', t: string) => (B ? `press ${B[k]}${B[k].toLowerCase() === k ? '' : ` ${t}`}` : t.replace(/^to /, '')), wrap = code === 'rules' || code === 'afl';
  const L: [number, string][] = [
    [me.shots >= 4 ? .5 - me.scores / me.shots : 0, `You scored from ${me.scores} of your ${me.shots} shots. Carry it nearer before you shoot, and shoot when nobody is right beside you.`],
    [me.frees >= 4 && !wrap ? (me.frees - them.frees) / 10 : 0, `You gave away ${n(me.frees, 'free')}. Get right beside the man before you tackle, and tackle once instead of again and again.`],
    [me.turnovers >= 5 ? (me.turnovers - them.turnovers) / 14 : 0, `You lost the ball ${me.turnovers} times. When a man closes in, ${press('pass', 'to pass')} before he gets to you.`],
    [me.shots < them.shots ? (them.shots - me.shots) / 9 : 0, `They had ${n(them.shots, 'shot')} and you had ${me.shots || 'none'}. When they have the ball, ${B ? `press ${swap} to change` : 'change'} to a player who is nearer to it, then get between them and the goal.`],
    [me.shots <= 2 && margin <= 0 ? .3 : 0, `You had ${me.shots ? `only ${n(me.shots, 'shot')}` : 'no shots'}. Run straight for the goal and ${press('shoot', 'to shoot')} as soon as you are in range.`],
  ];
  const [v, t, k] = L.map(([v, t], k) => [v, t, k] as const).filter(x => !told.includes(x[2])).sort((a, b) => b[0] - a[0])[0]; if (v >= .12) { told.push(k); return t; } return margin > 0 || told.length ? '' : 'There’s nothing between the teams. Keep the ball moving, and take your shots when they come.';
}

/** The same for somebody on the sideline: the one change most worth making before the next half, named as the buttons name it. Each has been measured to do what it says: sitting back costs the other side about a quarter of their goal chances. */
export function fromTheLine(me: Stats, them: Stats, code: Code, margin: number, plan: Plan): string {
  const kick = code === 'hurling' ? 'puck-outs' : code === 'afl' ? 'kick-ins' : 'kick-outs', far = code === 'afl' ? 13 : code === 'rules' ? 9 : 4, title = kick[0].toUpperCase() + kick.slice(1);
  const L: [number, string][] = [
    [margin <= -far && (plan.attack < 1 || plan.defence < 1) ? .3 - margin / far * .1 : 0, 'You have to chase this one. Press Tactics, and choose Direct and Press high.'],
    [(code === 'football' || code === 'hurling') && plan.defence > -1 && them.goalTry >= 2 ? .2 + them.goalTry * .06 : 0, `They have gone for goal ${them.goalTry} times. Press Tactics, and choose Sit back to crowd the space in front of your own.`],
    [code === 'football' && plan.attack > -1 && me.shots < them.shots ? (them.shots - me.shots) / 9 : 0, `They had ${them.shots} shot${them.shots === 1 ? '' : 's'} and you had ${me.shots || 'none'}. Press Tactics, and choose Patient. If you have the ball, they can’t shoot.`],
    [code === 'hurling' && plan.attack < 1 && me.shots < them.shots ? (them.shots - me.shots) / 9 : 0, `They had ${them.shots} shot${them.shots === 1 ? '' : 's'} and you had ${me.shots || 'none'}. Press Tactics, and choose Direct to get the ball to your forwards early.`],
    [code !== 'afl' && plan.kickouts > -1 && me.koAll >= 3 && me.koWon * 2 < me.koAll ? .5 - me.koWon / me.koAll + .1 : 0, `Your team won ${me.koWon || 'none'} of your ${me.koAll} ${kick}. Press Tactics, and choose Short for ${title}.`],
  ];
  const [v, t] = L.sort((a, b) => b[0] - a[0])[0]; return v >= .12 ? t : `Tired men lose the ball. Press ${code === 'afl' ? 'Interchange' : 'Substitutions'} to see who needs a rest.`;
}
