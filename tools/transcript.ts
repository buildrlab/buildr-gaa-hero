// Everything the commentator says in a match, as text. Usage: tsx tools/transcript.ts [code] [seed] [half seconds]
import { team } from '../src/data/teams';
import type { Code } from '../src/data/teams';
import { Commentary, type Talk } from '../src/audio/commentary';
import { Match } from '../src/sim/match';
import { leadOf, scoreline } from '../src/sim/types';
import { enlistAll } from '../src/game/custom';
enlistAll();
const [code = 'football', seed = '1', half = '240'] = process.argv.slice(2), hurl = code === 'hurling', H = hurl ? 'limerick' : code === 'rules' ? 'ireland' : 'armagh', A = hurl ? 'cork' : code === 'rules' ? 'australia' : 'kerry';
const m = new Match({ code: code as Code, home: H, away: A, seed: +seed, halfSecs: +half, level: 'hard', human: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: true, hawkeye: true }), c = new Commentary(), who = (i: number) => m.pl[i].who.name;
const t: Talk = { name: who, last: i => who(i).split(' ').slice(1).join(' ') || who(i), county: s => team([H, A][s]).name, score: () => m.score.map(scoreline).join(' to '), totals: () => m.score, ir: code === 'rules', lead: () => leadOf(m), min: () => m.min, half: () => m.half, ground: 'Croke Park', hurl, num: i => (i % 15) + 1, title: '', cup: false, rain: false, stats: () => m.stats, scorers: () => [...c.tally].sort((x, y) => y[1] - x[1]), where: i => { const u = m.pl[i].x * m.dir[m.pl[i].side], z = Math.abs(m.pl[i].z); return z > 33 && u < 48 ? 'side' : u < -24 ? 'back' : u < 20 ? 'mid' : u < 48 ? 'near' : 'close'; } }; c.fresh(t);
c.caption = s => console.log(`${m.half}:${m.min.toFixed(1).padStart(4)}  ${m.score.map(scoreline).join(' ')}  ${s}`); let seen = 0, g = 0;
while (m.phase !== 'full' && g++ < 200000) { m.step(); if (m.phase === 'break') m.resume(); c.tick(1 / 60); for (const e of m.evs) if (e.n > seen) { seen = e.n; c.event(e, t); } }
for (let i = 0; i < 300; i++) c.tick(1 / 60);
