// Plays whole matches with no graphics and prints the averages, to compare with real championship numbers.
import { Match } from '../src/sim/match';
import { total, scoreline, type Level } from '../src/sim/types';
import type { Code } from '../src/data/teams';
import { enlistAll } from '../src/game/custom';
enlistAll();
const [n = '6', code = 'football', half = '300', home = code === 'rules' ? 'ireland' : 'kerry', away = code === 'rules' ? 'australia' : 'mayo'] = process.argv.slice(2);
const sum: Record<string, number> = {}; const add = (k: string, v: number) => { sum[k] = (sum[k] ?? 0) + v; }; const t0 = Date.now(); const lines: string[] = [];
for (let g = 0; g < +n; g++) {
  const m = new Match({ code: code as Code, home, away, seed: 100 + g, halfSecs: +half, level: 'hard' as Level, human: [false, false], wind: { x: +(process.env.WX ?? 1), z: +(process.env.WZ ?? 1) }, wet: +(process.env.WET ?? 0), extraTime: false, hawkeye: true }); let guard = 0; const ev: Record<string, number> = {}; let seen = 0;
  while (m.phase !== 'full' && guard++ < 60 * 7200) { m.step(); if (m.phase === 'break') m.resume(); for (const e of m.evs) if (e.n > seen) { seen = e.n; const k = e.type === 'foul' ? 'foul:' + e.s : e.type === 'card' ? 'card:' + e.s : e.type; ev[k] = (ev[k] ?? 0) + 1; } }
  lines.push(`${scoreline(m.score[0])} v ${scoreline(m.score[1])}  (${m.score.map(total)})  mins ${(guard / 3600).toFixed(1)}`); for (const s of m.stats) for (const [k, v] of Object.entries(s)) add('team ' + k, v / 2); for (const [k, v] of Object.entries(ev)) add(k, v); add('goals', m.score[0].g + m.score[1].g);
}
console.log(lines.join('\n')); console.log(Object.entries(sum).map(([k, v]) => `${k} ${(v / +n).toFixed(1)}`).join(' | ')); console.log(((Date.now() - t0) / +n).toFixed(0), 'ms a match');
