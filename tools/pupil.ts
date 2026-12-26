// Someone doing the training drills as the card describes them, by pressing buttons only. Shows that every drill can be passed, and how hard it is. Usage: tsx tools/pupil.ts [football|hurling] [goes at each] [slip]
import { startMatch } from '../src/afl/match'; import { Drill, drillsFor, type Spec } from '../src/sim/drills'; import { Rng } from '../src/sim/rng'; import { noInput } from '../src/sim/types';
import { press } from '../src/sim/teacher';
import { Bot } from './bots';
import { enlistAll } from '../src/game/custom';
import type { Code } from '../src/data/teams';
enlistAll();
export const drillMatch = (code: Code, seed: number, home = code === 'rules' ? 'ireland' : code === 'afl' ? 'afl:geelong' : 'cork', away = code === 'rules' ? 'australia' : code === 'afl' ? 'afl:sydney' : 'clare') => startMatch({ code, home, away, seed, halfSecs: 600, level: 'medium', human: [true, false], wind: { x: .5, z: .4 }, wet: 0, extraTime: false, hawkeye: false, practice: true });
/** `slip` is how far off the ideal this person lets go of the button; 0 never errs. */
export function attempt(s: Spec, code: Code, seed: number, slip = .06, kind: 'pupil' | 'still' | 'masher' = 'pupil') {
  const m = drillMatch(code, seed); if (s.easy) { m.o.simple = [true, false]; m.o.level = 'easy'; } const d = m.drill = new Drill(m, s), r = new Rng(seed + 77), bot = new Bot(kind === 'pupil' ? 'decent' : kind, 0, seed); let mis = 0, t = 0, key = -1; const notes: string[] = [];
  while (d.state !== 'done' && t++ < 60 * 400) { if (d.i !== key) { key = d.i; mis = r.normal(slip); } const was = d.log.length; m.step([kind === 'pupil' ? press(d, mis, r, bot) : bot.read(m), noInput()]); if (d.log.length > was) notes.push((d.ok ? '+ ' : '- ') + d.msg); }
  return { passed: d.passed, hits: d.hits, tries: d.log.length, secs: t / 60, notes, stuck: d.state !== 'done' };
}
if (typeof process !== 'undefined' && process.argv[1]?.endsWith('pupil.ts')) { const [code = 'football', n = '6', slip = '.06'] = process.argv.slice(2), only = process.argv[5]; for (const s of drillsFor(code as Code)) { if (only && !only.split(',').includes(s.id)) continue; const R = [...Array(+n)].map((_, k) => attempt(s, code as Code, k * 13 + 1, +slip)), I = [...Array(2)].map((_, k) => attempt(s, code as Code, k * 13 + 1, 0, 'still')); const N = new Map<string, number>(); for (const q of R) for (const x of q.notes) N.set(x, (N.get(x) ?? 0) + 1); console.log(`${s.id.padEnd(9)} passed ${R.filter(q => q.passed).length}/${n}  tries good ${R.reduce((a, q) => a + q.hits, 0)}/${R.reduce((a, q) => a + q.tries, 0)}  ${(R.reduce((a, q) => a + q.secs, 0) / +n).toFixed(0)}s ${R.some(q => q.stuck) ? 'STUCK' : ''} still passes ${I.filter(q => q.passed).length}/2`); for (const [k, v] of [...N].sort((a, b) => b[1] - a[1]).slice(0, 4)) console.log('     ', v, k); } }
