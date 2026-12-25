// One thing to try, picked from the player's own figures: the coach's word at half-time and full time.
import type { Code } from '../data/teams';
import type { Stats } from '../sim/types';

/** `B` names the buttons for the device in hand, and `swap` the one that changes player. Returns nothing when there is no fault worth a word. */
export function tryThis(me: Stats, them: Stats, code: Code, margin: number, B: { pass: string; shoot: string } | null, swap = B?.pass ?? ''): string {
  const n = (k: number, one: string) => `${k} ${one}${k === 1 ? '' : 's'}`, press = (k: 'pass' | 'shoot', t: string) => (B ? `press ${B[k]}${B[k].toLowerCase() === k ? '' : ` ${t}`}` : t.replace(/^to /, '')), wrap = code === 'rules' || code === 'afl';
  const L: [number, string][] = [
    [me.shots >= 4 ? .5 - me.scores / me.shots : 0, `You scored from ${me.scores} of your ${me.shots} shots. Carry it nearer before you shoot, and shoot when nobody is right beside you.`],
    [me.frees >= 4 && !wrap ? (me.frees - them.frees) / 10 : 0, `You gave away ${n(me.frees, 'free')}. Get right beside the man before you tackle, and tackle once instead of again and again.`],
    [me.turnovers >= 5 ? (me.turnovers - them.turnovers) / 14 : 0, `You lost the ball ${me.turnovers} times. When a man closes in, ${press('pass', 'to pass')} before he gets to you.`],
    [me.shots < them.shots ? (them.shots - me.shots) / 9 : 0, `They had ${n(them.shots, 'shot')} and you had ${me.shots || 'none'}. When they have the ball, ${B ? `press ${swap} to change` : 'change'} to a player who is nearer to it, then get between them and the goal.`],
    [me.shots <= 2 && margin <= 0 ? .3 : 0, `You had ${me.shots ? `only ${n(me.shots, 'shot')}` : 'no shots'}. Run straight for the goal and ${press('shoot', 'to shoot')} as soon as you are in range.`],
  ];
  const [v, t] = L.sort((a, b) => b[0] - a[0])[0]; return v >= .12 ? t : margin > 0 ? '' : 'There’s nothing between the teams. Keep the ball moving, and take your shots when they come.';
}
