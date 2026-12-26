// How to play, on one page: the buttons of the device in your hand, what each does with and without the ball, and what a score is worth.
import { team, type Code } from '../data/teams';
import { EASY, KEYS, spare } from '../game/input';
import { hush } from './phone';
import type { App } from './app';
import { el, esc } from './hud';
import { words } from './why';

export type Device = 'touch' | 'keys' | 'pad';
type Row = [picture: string, does: string];
const cap = (t: string, c = '') => `<kbd class="${c}">${t.replace('<', '&lt;')}</kbd>`, round = (t: string, c = '') => `<i class="rb ${c}">${t}</i>`, STICK = '<i class="st"></i>';

/** Only penalties or only frees are being taken, and no match is played. */
export type Kicks = '' | 'pens' | 'frees';
export const kicksOf = (s: { shootout?: boolean; frees?: boolean }): Kicks => (s.frees ? 'frees' : s.shootout ? 'pens' : '');
/** What to press, a line for each thing. Exported so that a test can read it. */
export function moves(dev: Device, simple: boolean, code: Code, lefty = false, kicks: Kicks = '', runs = false): Row[] {
  const hurl = code === 'hurling', af = code === 'afl', ir = code === 'rules', K = dev === 'pad' ? KEYS.pad : KEYS.solo, tackle = af || ir ? 'wrap up the man who has it' : 'tackle the man who has it';
  const run = dev === 'keys' ? cap(K.move) : dev === 'pad' ? cap('Left stick') : STICK;
  if (kicks) {
    const hold = 'Hold it, and let go as the bar reaches the mark.', S = dev === 'touch' ? round(simple ? 'Shoot' : 'Point', 'gold') : cap(simple ? EASY[dev].shoot : K.shoot, 'gold');
    return kicks === 'frees' ? [[S, `${hold} The bar runs a little faster every round.`], [run, 'Lean left or right to aim a little to the side. You hardly ever need to, because he allows for the wind himself.']] : [[run, '<b>Taking it:</b> lean to the side you want. <b>In goal:</b> hold the way you want to dive.'], [S, simple ? 'Strike the penalty.' : `${hold} In goal you only need to lean.`]];
  }
  if (simple) {
    const E = EASY[dev], P = dev === 'touch' ? round('Pass') : cap(E.pass), S = dev === 'touch' ? round('Shoot', 'gold') : cap(E.shoot, 'gold');
    return [[run, runs ? `He runs by himself. ${dev === 'touch' ? `Put your ${lefty ? 'right' : 'left'} thumb down and push` : 'Use this'} only when you want to steer him.` : dev === 'touch' ? `Put your ${lefty ? 'right' : 'left'} thumb down and push to run. Push all the way to sprint.` : 'Run. He sprints by himself.'],
      [P, '<b>You have the ball:</b> pass to the man in the ring. <b>They have it:</b> change to a player nearer the ball.'],
      [S, `<b>You have the ball:</b> shoot, once you are near enough.${af ? '' : ' From close in front it goes for the net.'} <b>They have it:</b> run close and ${tackle}. <b>It is in the air:</b> jump for it.${dev === 'keys' ? ` ${spare('KeyF') && E.shoot !== 'F' ? 'F and a' : 'A'} click of the mouse do${spare('KeyF') && E.shoot !== 'F' ? '' : 'es'} the same.` : ''}`]];
  }
  const B = (k: 'hand' | 'kick' | 'shoot' | 'low' | 'act' | 'sprint', t: string) => (dev === 'touch' ? round(t) : cap(K[k])), L: Row[] = [[run, dev === 'touch' ? 'Run. Push all the way to sprint.' : 'Run.']]; if (dev !== 'touch') L.push([cap(K.sprint), 'Sprint.']);
  L.push([B('hand', 'Hand'), `${af ? 'Handball' : 'Hand pass'}. Without the ball, change player.`], [B('kick', hurl ? 'Strike' : 'Kick'), `${hurl ? 'Strike' : 'Kick'} it to a team-mate, and hold for longer. Without the ball, send a second man in.`],
    [B('shoot', af ? 'Goal' : 'Point'), `Shoot ${af ? 'for goal' : 'over the bar'}: hold, and let go at the marked band. Without the ball, tackle.`], [B('low', af ? 'Snap' : 'Goal'), `${af ? 'Snap round the body' : 'Shoot for the net'}. Without the ball, ${af ? 'bump' : 'shoulder'}.`], [B('act', 'Solo'), `${af ? 'Bounce the ball' : hurl ? 'Solo' : 'Solo or hop'}, or sidestep a man right in front of you. Without the ball, jump, catch or ${hurl ? 'hook' : 'block'}.`]);
  return L;
}
/** The posts, with what each gap is worth. */
export function posts(code: Code) {
  const line = (x: number, y: number) => `<path d="M${x} 104V${y}"/>`, t = (x: number, y: number, n: string, w: string) => `<text x="${x}" y="${y}">${n}</text><text x="${x}" y="${y + 15}" class="w">${w}</text>`, four = code === 'rules' || code === 'afl';
  return `<svg class="posts" viewBox="0 0 260 112" role="img" aria-label="${worth(code)}"><g>${line(100, 6)}${line(160, 6)}${four ? line(40, 40) + line(220, 40) : ''}${code === 'afl' ? '' : '<path d="M100 66H160"/><path class="net" d="M103 104V69H157V104"/>'}</g>${code === 'afl' ? t(130, 56, '6', 'goal') : t(130, 38, code === 'rules' ? '3' : '1', code === 'rules' ? 'over' : 'point') + t(130, 90, code === 'rules' ? '6' : '3', 'goal')}${four ? t(70, 74, '1', 'behind') + t(190, 74, '1', 'behind') : ''}</svg>`;
}
export const worth = (code: Code, kicks: Kicks = '') => (kicks === 'pens' ? 'Five penalties each, and the most goals wins. If it is level, it goes on until somebody misses.' : kicks === 'frees' ? `Five frees each from the same places, further out each time. Over the bar is 1 point${code === 'football' ? ', or 2 from outside the big arc' : ''}. If it is level, it goes on.` : ({ football: 'Over the bar is 1 point, or 2 from outside the big arc. In the net is 3.', hurling: 'Over the bar is 1 point. In the net is 3.', rules: 'In the net is 6, over the bar is 3, and either side of the tall posts is 1.', afl: 'Between the two tall posts is 6. Between a tall post and a short one is 1.' })[code]);

/** The rules football is trying out in the 2027 league, as far as they matter in the game. */
export const TRIAL = 'Six rules are being tried out in league matches, and these are the ones you will notice. The big arc runs all the way to the end line, so a point from far out near the corner is worth two. A rough foul that stops a clear chance of a goal is a penalty and a black card. A team that leaves too few men back or up gives away a free 13 metres out. You may make six changes.';
const NAMES: Record<Device, string> = { touch: 'Phone or tablet', keys: 'Keyboard', pad: 'Gamepad' };
/** Shows the page. `go` is what the main button says and `then` what it does. Before a match has begun, `restart` starts it afresh once they have watched how it is played. */
export function howTo(app: App, then: () => void, go = 'Back', dev: Device = app.device, code: Code = app.s && app.s.s.mode !== 'demo' ? app.s.s.code : app.p.code, restart?: () => void) {
  const mid = !!app.s && app.s.s.mode !== 'demo', pair = mid && app.s!.s.mode === 'local', simple = app.p.simple, alone = simple && (!mid || app.s!.s.mode === 'cpu' && !app.s!.s.drill), kicks = mid ? kicksOf(app.s!.s) : '', again = (d: Device, c: Code) => { howTo(app, then, go, d, c, restart); };
  const e = el(`<div class="screen full"><div class="setup howto"><header><h2>How to play</h2><button class="btn go" data-a="go" data-esc data-first>${go}</button></header>
    <div class="which">${mid ? '' : app.seg('code', [['football', 'Football'], ['hurling', 'Hurling'], ['rules', 'Compromise'], ['afl', 'Aussie rules']] as [Code, string][], code)}${pair || app.coarse && !app.ctl.padSeen ? '' : app.seg('dev', (Object.keys(NAMES) as Device[]).map(k => [k, NAMES[k]] as [Device, string]), dev)}</div>
    <div class="cols2"><section><h3>The buttons</h3>${pair ? `${([0, 1] as const).map(i => `<h4>${esc(app.s!.s.names?.[i] || `Player ${i + 1}`)}, ${esc(team(i ? app.s!.s.away : app.s!.s.home).name)}</h4><p class="hands">${app.hands(i)}</p>`).join('')}<p>${kicks === 'frees' ? 'Hold Shoot, and let go as the bar reaches the mark.' : kicks ? 'Taking it, lean to the side you want and press Shoot. In goal, hold the way you want to dive.' : '<b>You have the ball:</b> pass to the man in the ring, or shoot once you are near enough. <b>They have it:</b> change to a player nearer the ball, run close and tackle.'}</p><p class="status">Your keys are above your player’s name during the match.</p>` : `<div class="mv">${moves(dev, simple, code, app.p.lefty, kicks, alone && app.p.runs).map(([p, t]) => `<div>${p}</div><p>${mid && app.s!.s.turns ? t.replace(/ <b>In goal:<\/b>.*$/, '') : t}</p>`).join('')}</div>`}${simple && !pair && !kicks ? '<p class="status">The buttons always say what they do just now. You will never need more than these.</p>' : ''}${alone && !kicks ? `<button class="btn see" data-a="runs">${app.p.runs ? 'Steer him myself' : 'Let him run by himself <small>You press two buttons, nothing else</small>'}</button>` : ''}${mid && !restart || kicks || pair ? '' : '<button class="btn see" data-a="see">Watch how it’s played <small>15 seconds</small></button>'}${mid && app.s!.s.hero ? `<p><b>Far from the play?</b> ${dev === 'touch' ? 'Press Skip ahead, on the right,' : `Press ${cap(dev === 'pad' ? 'View' : 'N')}`} and the match runs on to your next chance. The computer minds your place.</p>` : ''}</section>
    <section><h3>The scores</h3>${kicks ? '' : posts(code)}<p>${worth(code, kicks)}</p>${kicks ? '' : `<p>${code === 'afl' ? 'Catch a long kick and you may stop and take your kick in peace.' : code === 'rules' ? 'Catch a long kick and you get a free kick, called a mark.' : 'Win the ball, move it up the field to a man in space, and shoot when the button lights up.'}</p>`}${pair || kicks ? '' : '<p><b>Too hard, or too easy?</b> Pause a match against the computer and change the level.</p><p><b>Did it go wrong?</b> On easy and medium, pause and press Take that back. You can do it three times in a match.</p>'}${dev === 'touch' ? hush() : ''}</section></div>
    ${mid && app.s!.s.trial2027 && code === 'football' ? `<section class="wide"><h3>On trial in the league</h3><p>${TRIAL}</p></section>` : ''}${kicks ? '' : `<section class="wide"><h3>Words you will hear</h3><dl class="words">${words(code).map(([w, t]) => `<div><dt>${w}</dt><dd>${t}</dd></div>`).join('')}</dl></section>`}
    <div class="row jobs"><button class="btn" data-a="drill">${mid && app.s!.s.drill ? 'All drills' : 'Learn by doing'} <small>Short drills, one skill at a time</small></button>${dev === 'touch' ? `<button class="btn" data-a="swap">Put the buttons on the ${app.p.lefty ? 'right' : 'left'}</button>` : ''}<button class="btn" data-a="more">All controls, rules and credits</button>${pair ? ([0, 1] as const).map(i => `<button class="btn" data-a="set${i}">Player ${i + 1}: ${(i ? app.p.simple2 : simple) ? 'use the full controls' : 'use the simple controls'}</button>`).join('') : `<button class="btn" data-a="set">${simple ? 'Use the full controls' : 'Use the simple controls'}</button>`}</div></div></div>`);
  app.segs(e, (k, v) => again(k === 'dev' ? v as Device : dev, k === 'code' ? v as Code : code));
  let sure = false; app.on(e, { go: then, see: () => app.showPlay(code, () => howTo(app, restart ?? then, go, dev, code)), more: () => app.help(() => again(dev, code)), set: () => { app.p.simple = !simple; app.save(); app.regrip(); again(dev, code); }, set0: () => { app.p.simple = !simple; app.save(); app.regrip(); again(dev, code); }, set1: () => { app.p.simple2 = !app.p.simple2; app.save(); app.regrip(); again(dev, code); },
    runs: () => { app.p.runs = !app.p.runs; app.save(); app.regrip(); again(dev, code); }, swap: () => { app.p.lefty = !app.p.lefty; app.save(); app.regrip(); again(dev, code); },
    drill: () => { if (mid && !sure && !app.s!.s.drill) { sure = true; e.querySelector('[data-a=drill]')!.innerHTML = 'Press again to leave the match <small>You can carry on later from the first page</small>'; return; } app.leave(); app.p.code = code; app.train(); } });
  app.show(e);
}
