import { Match } from '../src/sim/match'; import type { Code } from '../src/data/teams'; import type { Level } from '../src/sim/types';
const code = process.argv[2] as Code, T = ['kerry', 'limerick', 'cork', 'wexford', 'mayo', 'leitrim']; let bad = 0, N = 0;
for (let g = 0; g < 24 && bad < 6; g++) { const m = new Match({ code, home: T[g % 6], away: T[(g + 1 + (g / 6 | 0)) % 6], seed: 900 + g, halfSecs: 120, level: 'easy' as Level, human: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: true, hawkeye: false }); let seen = 0, k = 0, w = false;
  while (m.phase !== 'full' && k++ < 60 * 3000) { m.step(); if (m.phase === 'break') m.resume(); for (const e of m.evs) if (e.n > seen) { seen = e.n; N++; for (const [q, v] of Object.entries(e)) if (typeof v === 'number' && !Number.isFinite(v)) { bad++; console.log(g, k, m.half, e.type, q, v, JSON.stringify(e)); } }
    if (!w && !Number.isFinite(m.ball.x + m.ball.y + m.ball.z + m.ball.vx + m.ball.vz)) { w = true; bad++; console.log('ball gone', g, k, m.phase); } } }
console.log(code, N, 'events', bad, 'bad');
