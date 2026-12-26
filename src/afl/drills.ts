// The Aussie rules training ground. The skills the games share are taught by the same drills, in this game's words; the rest are its own.
import { DRILLS, shotDead, type Drill, type Spec } from '../sim/drills';
import { AFL } from '../sim/pitch';
import type { Ev, SetType } from '../sim/types';
import type { AflMatch } from './match';

/** This far from goal, and this far to one side of it. */
const out = (d: Drill, r: number, z: number): [number, number] => [d.m.dir[0] * (d.m.pitch.hl - Math.sqrt(Math.max(1, r * r - z * z))), z];
const goalOn = (d: Drill, e: Ev) => { if (e.side !== 0) return; if (e.type === 'goal') d.hit('Goal! Six points.'); else if (e.type === 'behind') d.miss(d.m.hs[0].judged && Math.abs(d.m.hs[0].judged) !== 2 && d.m.hs[0].judged !== 1 ? d.shotNote() : 'A behind, worth one. A goal goes between the two tall posts.'); else if (e.type === 'post') d.miss('It hit the post, so it is not a goal.'); };
const shotOver = (d: Drill, _t: SetType, note: string) => { d.miss(note === 'Running too far' ? 'You ran too far without a bounce.' : d.shotGone ? d.shotNote() : 'Over the line before you kicked it.'); };
const at = (d: Drill, r: number, z: number, back = 3) => { const [x] = out(d, r, z); d.put(d.me, x - back, z, Math.atan2(-z, d.m.pitch.hl - x)); d.give(d.me); };

const OWN: Spec[] = [
  { id: 'bounce', name: 'Bounce on the run', need: 2, of: 3, secs: 13, goal: () => 'Run the ball to the far ring. You must bounce it at least once every 15 metres, or the umpire gives the other side a free.', how: () => [['move', 'Run'], ['act', 'Bounce it before the 15 metres are up']], tip: () => 'In a match this is done for you, unless you change it in Settings.',
    setup(d, i) { d.m.o.manualSolo = true; const z = [0, 14, -14][i % 3]; d.put(d.me, -24, z); d.give(d.me); d.marks = [{ x: 20, z, r: 2.6, hot: true }]; },
    tick(d) { const p = d.me; d.meter = p.carry ? 'Bounce' : `${Math.min(15, Math.floor(p.hold))} of 15 metres`; if (Math.hypot(p.x - 20, p.z - d.marks[0].z) < 2.8) d.hit('No whistle. Good control.'); else if (d.m.owner !== p.id && d.m.phase === 'play') d.miss('You lost the ball.'); }, whistle(d) { d.miss('Too far without a bounce. Press the button sooner.'); } },
  { id: 'setshot', name: 'Set shots', need: 3, of: 5, secs: 20, goal: () => 'You have a mark in front of goal. Hold the button and let go when the bar reaches the marked band. He runs in and kicks it.', how: () => [['move', 'Left or right to aim'], ['shoot', 'Hold, then let go at the mark']], tip: () => 'Look at the wind arrow, and aim a little into the wind on a long one.',
    setup(d, i) { const [r, z] = [[22, 0], [28, 12], [34, -10], [40, 6], [36, -20]][i % 5], [x] = out(d, r, z); d.placed('free', 0, x, z, d.me, true); }, tick: shotDead, on: goalOn, whistle: shotOver },
  { id: 'running', name: 'Goals on the run', need: 3, of: 5, secs: 7, goal: () => 'Kick a goal without stopping. Hold the button and let go when the bar reaches the marked band.', how: () => [['shoot', 'Hold, then let go at the mark'], ['move', 'Steer towards a post to aim']], tip: () => 'The further out you are, the longer you need to hold it.',
    setup(d, i) { const [r, z] = [[20, 0], [25, 9], [29, -8], [33, 4], [30, -14]][i % 5]; at(d, r, z); }, tick: shotDead, on: goalOn, whistle: shotOver },
  { id: 'snap', name: 'The snap', need: 2, of: 5, secs: 7, goal: () => 'There is hardly any goal to aim at from here. Kick it round your body, and the ball bends back towards the posts.', how: () => [['low', 'Hold, then let go at the mark']], tip: () => 'Use the snap from a tight angle, or when a man is on top of you.',
    setup(d, i) { const [r, z] = [[17, 13], [17, -13], [21, 16], [21, -16], [15, 11]][i % 5]; at(d, r, z, 1); }, tick: shotDead, on: goalOn, whistle: shotOver },
  { id: 'ruck', name: 'The ruck contest', need: 3, of: 6, secs: 9, goal: () => 'The umpire throws the ball straight up. Jump so that you meet it at the top, and tap it down to a team mate.', how: () => [['act', 'Jump as the ball drops towards you'], ['move', 'Hold the direction to tap it']], tip: () => 'Wait for it. Jump too early and you are on your way down when it arrives.',
    setup(d) { const m = d.m as AflMatch; for (const s of [0, 1]) d.put(s * 18 + 15, (s ? 2.6 : -2.6), 0, s ? Math.PI : 0); [[7, -6, 1], [16, -3, 5], [17, -3, -5]].forEach(([k, x, z]) => d.put(k, x, z)); m.ballUp(); },
    on(d, e) { if (e.type === 'tap') { if (e.side !== 0) d.miss((d.m as AflMatch).leap[0] ? 'Your timing was off. Jump when the ball is about a metre above your hands.' : 'You have to jump for it.'); else if (e.v) d.hit('Straight to a team mate.'); else d.hit('You got a hand to it first.'); } }, tick(d) { const m = d.m as AflMatch; d.meter = !m.contest ? '' : m.ball.vy < 0 && m.fallTo(2.9) < .5 ? 'Jump!' : 'Wait for it to drop'; if (d.t > 5 && m.phase === 'play') d.miss('Nobody got to it. Jump as it comes down.'); } },
];
/** A drill the games share, with whatever is different here. */
const like = (id: string, x: Partial<Spec>): Spec => ({ ...DRILLS.find(s => s.id === id)!, only: undefined, not: undefined, ...x }), own = (id: string) => OWN.find(s => s.id === id)!;
let made: Spec[] | null = null;
export const aflDrills = (): Spec[] => (made ??= [
  like('run', {}), own('bounce'),
  like('hand', { name: 'Handballs', goal: () => 'Handball to the team mate in the bright ring. Hold the direction he is in, then press the button.', how: () => [['move', 'Point at the player you want'], ['hand', 'Handball']] }),
  like('quick', { name: 'First-time handballs' }),
  like('kick', { name: 'Kicking to a team mate', goal: () => 'Kick a drop punt to the player in the bright ring. The longer you hold the button, the further it goes.' }),
  like('mark', { goal: () => 'Kick the ball to the man in the bright ring. If it travels 15 metres and he catches it cleanly, it is his mark, and nobody can touch him.' }),
  like('catch', { name: 'Overhead marks', goal: () => 'A long kick is dropping out of the sky. Get under it, jump, and take it over your head. That is a mark, and the kick is yours.' }),
  own('setshot'), own('running'), own('snap'), own('ruck'),
  like('wrap', { name: 'Tackling', goal: () => 'Stop him before he reaches the line. Get right up to him and wrap your arms around him. If he has had time to get rid of the ball and hasn’t, the free is yours.' }),
  like('held', { goal: () => 'He is going to get hold of you. Once his arms are around you, handball to the man in the bright ring before the umpire blows.', how: () => [['move', 'Point at the bright ring'], ['hand', 'Handball once you are held']] }),
  like('step', {}),
  like('shoulder', { name: 'The bump' }),
  like('block', { name: 'The smother', goal: () => 'He is about to kick for goal. Get in front of his boot and smother the ball as he swings.', how: () => [['move', 'Get within a step of him, in front'], ['act', 'Smother it as he swings']] }),
  like('out', { name: 'Kick-ins', goal: () => 'They have kicked a behind and you bring the ball back in. Pick out a team mate and make sure your side wins it.', how: () => [['move', 'Point at the player you want'], ['kick', 'Hold for distance, let go to kick']], tip: () => 'Look for the man with grass around him.',
    setup(d) { const m = d.m, p = m.pl[1]; d.everyone(-20, 0); d.placed('kickout', 0, -(m.pitch.hl - AFL.square), 0, p, false); m.lastKickout = 0; },
    tick(d) { const m = d.m; if (m.phase === 'play' && m.owner >= 0 && m.owner !== 1 && m.flight < 90) { if (m.pl[m.owner].side === 0) d.hit('Your ball. Good kick-in.'); else d.miss('They won it. Look for a man on his own.'); } }, on(d, e) { if (e.side === 0 && (e.type === 'catch' || e.type === 'mark') && e.p !== 1) d.hit(e.type === 'mark' ? 'A mark! You cannot ask for more than that.' : 'Your ball. Good kick-in.'); }, whistle(d, t, note) { d.miss(t === 'sideline' || /ounds|full/.test(note) ? 'Over the boundary.' : 'The whistle went. Try again.'); } }),
  like('attack', { goal: () => 'Eighteen against eighteen. Start from the middle and get a score, goal or behind. Lose the ball and the attack is over.', how: () => [['hand', 'Handball'], ['kick', 'Kick to a man'], ['shoot', 'Kick for goal'], ['low', 'Snap'], ['sprint', 'Sprint']], tip: () => 'Kick to a man on his own, and he has a mark and all the time he wants.',
    setup(d, i) { const m = d.m, z = [0, 14, -14, 6, -6][i % 5]; d.everyone(0, z); const p = m.pl[7]; d.put(p, 0, z); d.give(p); m.lastTouch = p.id; d.v = [0]; },
    on(d, e) { if (e.side !== 0) return; if (e.type === 'goal') d.hit('Goal! That is how it is done.'); else if (e.type === 'behind') d.hit('A behind. It all counts.'); }, whistle(d, t, note) { if (t === 'kickout' || t === 'sideline' || /ounds|full/.test(note)) d.miss(d.shotGone ? d.shotNote() : 'Over the boundary.'); } }),
]);
