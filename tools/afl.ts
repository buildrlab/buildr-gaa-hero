// Whole matches of Aussie rules between computer sides, set against the AFL's own averages for 2026. Usage: npx tsx tools/afl.ts [matches] [seconds a quarter]
import { AflMatch } from '../src/afl/match';
import { aflId, enlistAfl } from '../src/afl/league';
import { AFL_CLUBS } from '../src/afl/clubs';
import { total } from '../src/sim/types';
enlistAfl(); const N = +(process.argv[2] ?? 2), Q = +(process.argv[3] ?? 1200), first = +(process.argv[4] ?? 1), sum: Record<string, number> = {}, add = (k: string, v: number) => { sum[k] = (sum[k] ?? 0) + v; }, t0 = Date.now();
for (let g = first; g < first + N; g++) {
  const a = AFL_CLUBS[g * 5 % 18], b = AFL_CLUBS[(g * 7 + 3) % 18], m = new AflMatch({ code: 'afl', home: aflId(a.id), away: aflId(b.id === a.id ? 'geelong' : b.id), seed: g * 77 + 5, halfSecs: Q * 35 / 20, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false }); let seen = 0, n = 0;
  while (m.phase !== 'full' && n++ < 1e6) { m.step(); if (m.phase === 'break' && m.pt > 1) m.resume(); for (const e of m.evs) if (e.n > seen) { seen = e.n; if (['ballup', 'boundary', 'spoil', 'fifty', 'post', 'held', 'steal', 'go'].includes(e.type)) add('x ' + e.type, 1); if (e.type === 'foul') add('foul ' + e.s, 1); if (e.type === 'free') add('free ' + e.s, 1); if (e.type === 'shot') add('shots', 1); if (e.type === 'tap' && e.s === 'centre') add('centre', 1); } }
  add('minutes', n / 3600); for (const s of [0, 1] as const) { const t = m.stats[s]; add('goals', m.score[s].g); add('behinds', m.score[s].p); add('points', total(m.score[s])); for (const k of ['kicks', 'hands', 'marks', 'cm', 'taps', 'tackles', 'in50', 'clear', 'frees', 'runs', 'wides', 'turnovers'] as const) add(k, t[k]); add('subs', m.subsUsed[s]); add('ran', m.pl.filter(p => p.side === s).reduce((c, p) => c + p.ran, 0) / 18); } console.log(a.id, m.score.map(x => `${x.g}.${x.p}`).join(' v '), 'ticks', n);
}
const want: Record<string, number> = { kicks: 212.6, marks: 91.7, hands: 154.9, goals: 12.9, behinds: 9.5, taps: 35.8, tackles: 57.4, in50: 53.1, clear: 36.2, frees: 18.7, cm: 9.1, runs: 8.1, points: 87 }, f = 1200 / Q;
for (const k of Object.keys(sum).sort()) { const two = k in want || ['wides', 'turnovers', 'subs', 'ran', 'shots'].includes(k); console.log(k.padEnd(34), (sum[k] / N / (two ? 2 : 1) * (k === 'ran' || k === 'subs' || k === 'minutes' ? 1 : f)).toFixed(1).padStart(7), want[k] ? `  AFL ${want[k]}` : ''); } console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s');
