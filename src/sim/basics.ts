// First steps: five short drills with the same two buttons a new player starts with. The full course in drills.ts teaches all six.
import type { Code } from '../data/teams';
import { passOn, passTick, runAt, shotDead, shotEnd, wonBack, type Drill, type Spec } from './drills';
import type { Ev } from './types';

const close: [number, number][] = [[20, 0], [23, 7], [25, -7], [27, 4], [24, -10]];
/** Any score will do: he is learning which button it is. */
const scored = (d: Drill, e: Ev) => {
  if (e.side !== 0) return; const af = d.m.afl;
  if (e.type === 'goal') d.hit(af ? 'Goal! Six points.' : 'A goal!'); else if (e.type === 'over') d.hit('Over the bar, for three!'); else if (e.type === 'two') d.hit('Two points!'); else if (e.type === 'point') d.hit('Over the bar!'); else if (e.type === 'behind') d.hit('A behind, worth one. It all counts.');
};
const STEPS: Spec[] = [
  { id: 'e-run', easy: true, name: 'Run', need: 1, of: 3, secs: 25, goal: () => 'Run through the three rings. Your man sprints by himself when you push on.', how: () => [['move', 'Run']],
    setup(d, i) { const s = i % 2 ? -1 : 1; d.put(d.me, -24, 0); d.give(d.me); d.marks = [0, 1, 2].map(k => ({ x: -12 + k * 12, z: (k % 2 ? -7 : 7) * s, r: 2.6, hot: !k })); d.n = 0; },
    tick(d) { const M = d.marks[d.n]; if (M && Math.hypot(d.me.x - M.x, d.me.z - M.z) < M.r + .4) { M.hot = false; M.r = 0; if (++d.n === 3) d.hit('That is all there is to it.'); else d.marks[d.n].hot = true; } if (d.m.owner !== d.me.id) d.give(d.me); /* he pressed a button to see what it does */ } },
  { id: 'e-pass', easy: true, name: 'Pass', need: 3, of: 6, secs: 12, goal: () => 'Pass to the man in the bright ring. Hold the direction he is in, then press the button once.', how: () => [['move', 'Point at him'], ['hand', 'Pass']], tip: () => 'Point nowhere and the ball goes to whoever is free. Your man takes his steps and solos by himself.',
    setup(d, i) { d.put(d.me, 0, 0, i * 1.3); d.give(d.me); const M = d.mates(4); M.forEach((p, k) => { const a = k * Math.PI / 2 + .4; d.put(p, Math.cos(a) * 10, Math.sin(a) * 10, a + Math.PI); }); const k = (i * 3 + 1) % 4; d.want = M[k].id; d.marks = M.map(p => ({ x: p.x, z: p.z, r: 1.5, hot: p.id === d.want })); }, tick: passTick, on: passOn },
  { id: 'e-shoot', easy: true, name: 'Shoot', need: 2, of: 5, secs: 15, goal: () => 'You are near the posts. Press the button once and he shoots. There is nothing to hold or to time.', how: () => [['shoot', 'Shoot']], tip: () => 'In a match the button lights up when you are near enough. Closer in and straight in front is easier.',
    setup(d, i) { const [r, z] = close[i % 5], x = d.m.dir[0] * (d.m.pitch.hl - Math.sqrt(r * r - z * z)); d.put(d.me, x - 3, z, Math.atan2(-z, d.m.pitch.hl - x)); d.give(d.me); },
    tick: shotDead, on: scored, whistle: shotEnd },
  { id: 'e-tackle', easy: true, name: 'Win it back', need: 2, of: 6, secs: 18, goal: (_, ir) => `He has the ball. Run right up to him and press the button ${ir ? 'to wrap your arms around him' : 'to tackle'}.`, how: () => [['move', 'Get close to him'], ['shoot', 'Tackle']], tip: () => 'Meet him from the front or the side. From behind it is often a free.',
    setup(d, i) { const c = d.put(d.m.n + 1 + (i % 6), 14, [0, 6, -6, 3, -3, 0][i % 6], Math.PI); d.foe = c.id; d.give(c); d.put(d.me, 4, 0); d.m.hs[0].active = d.me.id; },
    tick(d) { runAt(d, .45); const m = d.m; d.meter = m.held ? 'Hold him!' : m.dist(m.pl[d.foe], d.me) < 1.7 ? 'Now!' : ''; if (m.pl[d.foe].x < -30) d.miss('He got away. Stay in front of him.'); },
    on(d, e) { if (e.type === 'foul' && e.s === 'holding') d.hit('He held on to it. Your free!'); else wonBack(d, e); }, whistle(d, _t, note) { if (note === 'Too many steps') d.hit('He took too many steps. Your ball!'); else d.miss('A free to him. Come from the front or the side.'); } },
  { id: 'e-score', easy: true, name: 'Get a score', need: 1, of: 4, secs: 60, goal: () => 'A real attack, with both teams on the field. Run at the goal, pass when a man comes at you, and shoot when the button lights up.', how: () => [['hand', 'Pass'], ['shoot', 'Shoot, or tackle if you lose it']],
    setup(d, i) { const m = d.m, z = [0, 14, -14, 6][i % 4]; d.everyone(0, z); const p = m.pl[m.afl ? 7 : 8]; d.put(p, 0, z); d.give(p); m.lastTouch = p.id; d.v = [0]; },
    tick(d, dt) { d.v[0] = d.m.owner >= d.m.n ? d.v[0] + dt : 0; if (d.v[0] > 7) d.miss('They have it back. Pass a little earlier.'); }, on: scored, whistle(d, t) { if (t === 'kickout' || t === '45') d.miss('Wide. Get a little closer before you shoot.'); } },
];
/** The same five in every game: only the ball and the goals are different. */
export const firstSteps = (_c: Code): Spec[] => STEPS;
