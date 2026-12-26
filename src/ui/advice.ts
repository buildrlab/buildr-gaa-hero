// One thing to try, picked from the player's own figures: the coach's word at half-time and full time.
import type { Code } from '../data/teams';
import type { Plan, Stats } from '../sim/types';

/** What to say to somebody with the power bar who keeps letting go at the wrong moment, or nothing when that isn't what costs the scores. `off` counts the shots let go too soon and too late. */
export function onTime(me: Stats, off?: [number, number]): string {
  const bad = off ? Math.min(me.shots, off[0] + off[1]) : 0; /* a kick that is blocked is timed but is no shot */ if (!off || bad < 2 || bad * 2 < me.shots - me.scores) return ''; const [soon, late] = off, one = soon >= late * 2 ? 'too soon' : late >= soon * 2 ? 'too late' : 'at the wrong moment';
  return `You let go ${one} in ${bad} of your shots. Hold the button, watch the bar near the bottom of the screen, and let go as it reaches the mark.`;
}

/** `B` names the buttons for the device in hand, and `swap` the one that changes player. `told` keeps what has been said at an earlier break, so that nobody reads the same thing twice in a match. Returns nothing when there is no fault worth a word. */
export function tryThis(me: Stats, them: Stats, code: Code, margin: number, B: { pass: string; shoot: string } | null, swap = B?.pass ?? '', told: number[] = [], off?: [number, number]): string {
  /* somebody well in front has done nothing that needs putting right */ if (margin >= (code === 'afl' ? 24 : code === 'rules' ? 12 : 6)) return '';
  const n = (k: number, one: string) => `${k} ${one}${k === 1 ? '' : 's'}`, press = (k: 'pass' | 'shoot', t: string) => (B ? `press ${B[k]}${B[k].toLowerCase() === k ? '' : ` ${t}`}` : t.replace(/^to /, '')), wrap = code === 'rules' || code === 'afl', slip = onTime(me, off);
  const L: [number, string][] = [
    [me.shots >= 4 ? .5 - me.scores / me.shots : 0, slip || `You scored from ${me.scores} of your ${me.shots} shots. Carry it nearer before you shoot, and shoot when nobody is right beside you.`],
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

/** After a challenge that was lost. Only a few minutes were played, so the figures are small and what was asked for says more. `start` is how far ahead we were when we took over. */
export function nextGo(me: Stats, start: number, code: Code, B: { pass: string; shoot: string } | null, off?: [number, number]): string {
  const slip = onTime(me, off), press = (k: 'pass' | 'shoot', t: string) => (B ? `press ${B[k]}${B[k].toLowerCase() === k ? '' : ` ${t}`}` : t.replace(/^to /, ''));
  if (start > 0) return `You were in front, so you didn’t have to score. Run away from their players, and ${press('pass', 'to pass')} before one of them reaches you.`;
  if (!me.shots) return `You had no shots. Run straight for the goal and ${press('shoot', 'to shoot')} as soon as you are in range.`;
  if (start <= -3 && code !== 'afl') return `Points alone take too long. Run right in, close in front of the goal, and ${B ? press('shoot', 'to go for the net') : 'shoot low for the net'}: a goal is worth ${code === 'rules' ? 6 : 3}.`;
  if (me.shots >= 2 && me.scores / me.shots < .5) return slip || `You scored from ${me.scores || 'none'} of your ${me.shots} shots. Carry it nearer before you shoot, and shoot when nobody is right beside you.`;
  return `When they have the ball, run at the man who has it and ${B ? press('shoot', 'to tackle').replace(/press Shoot$/, 'press Tackle') : 'tackle'}. Every ball you win back is another chance.`;
}

/** The drill that teaches what a piece of advice asks for: one of the first steps for somebody with two buttons, and otherwise the drill for that skill. Nothing when no drill would help. */
export function drillFor(tip: string, code: Code, simple: boolean): string | undefined {
  const wrap = code === 'rules' || code === 'afl', pick = (easy: string, full: string) => (simple ? easy : full);
  if (/You let go|Carry it nearer/.test(tip)) return pick('e-shoot', code === 'afl' ? 'running' : 'point');
  if (/gave away|run at the man|nearer to it/.test(tip)) return pick('e-tackle', wrap ? 'wrap' : 'tackle');
  if (/lost the ball|before one of them reaches/.test(tip)) return pick('e-pass', 'hand');
  if (/close in front of the goal/.test(tip)) return pick('e-score', 'goal');
  if (/straight for the goal/.test(tip)) return pick('e-score', 'attack');
}
