// How often the commentary says the same line again. Usage: tsx tools/audio/repeats.ts [half seconds] [rules|afl]
// Plays ten computer matches, five of each code, with one Commentary throughout, as for somebody who plays them one after another.
import { Commentary, type Talk } from '../../src/audio/commentary';
import type { Gantry, Part } from '../../src/audio/gantry';
import { team } from '../../src/data/teams';
import { enlistRules } from '../../src/game/custom';
import { aflId, enlistAfl } from '../../src/afl/league';
import { AFL_CLUBS } from '../../src/afl/clubs';
import { startMatch } from '../../src/afl/match';
import type { Match } from '../../src/sim/match';
import { leadOf, scoreline } from '../../src/sim/types';
import { readFileSync } from 'node:fs';
const half = +(process.argv[2] ?? 240), V = JSON.parse(readFileSync(new URL('../../public/audio/voice.json', import.meta.url), 'utf8')) as { say: Record<string, [number, number, number]>; more: Record<string, Record<string, [number, number, number]>>; who: Record<string, unknown>; same: Record<string, string> };
const afl = process.argv[3] === 'afl'; if (afl) { enlistAfl(); Object.assign(V.say, V.more.afl, V.more.sixes, V.more.totals); }
const rules = process.argv[3] === 'rules'; if (rules) { enlistRules(); Object.assign(V.say, V.more.rules, V.more.totals); }
let said: string[] = []; const secs = (P: Part[]) => P.reduce((a, p) => a + .1 + ('who' in p ? .55 : V.say[`${p.v}|${p.say}`]?.[2] ?? 2), 0);
const g = { ready: true, clear() {}, extra() {}, hush() {}, meet: () => Promise.resolve(), knows: (p: Part) => 'who' in p ? !!V.who[V.same[p.who] ?? p.who] : `${p.v}|${p.say}` in V.say, secs, speak: (P: Part[]) => { said.push(P.map(p => 'who' in p ? (p.who.startsWith('c-') ? '{C}' : '{P}') : p.say).join(' ')); } };
const c = new Commentary(); c.snd = { gantry: g as unknown as Gantry, fans: { solemn: false } } as unknown as Commentary['snd'];
const all = new Map<string, number[]>(), H = [['limerick', 'cork'], ['clare', 'kilkenny'], ['tipperary', 'galway'], ['wexford', 'dublin'], ['waterford', 'cork']], F = [['kerry', 'armagh'], ['dublin', 'mayo'], ['galway', 'donegal'], ['tyrone', 'derry'], ['cork', 'meath']]; let worst = 0;
for (let n = 0; n < 10; n++) {
  const code = afl ? 'afl' : rules ? 'rules' : n % 2 ? 'hurling' : 'football', [h, a] = afl ? [n, (n + 7) % 18].map(i => aflId(AFL_CLUBS[i].id)) : rules ? ['ireland', 'australia'] : (n % 2 ? H : F)[n >> 1], m: Match = startMatch({ code, home: h, away: a, seed: n + 11, halfSecs: half, level: 'hard', human: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: true }), who = (i: number) => m.pl[i].who.name; said = [];
  const t: Talk = { name: who, last: who, county: s => team([h, a][s]).name, score: () => m.score.map(scoreline).join(' to '), totals: () => [m.score[0], m.score[1]], ir: rules, afl, men: m.pl.length / 2, lead: () => leadOf(m), min: () => m.min, half: () => m.half, ground: 'Croke Park', hurl: code === 'hurling', num: i => i, title: '', cup: false, rain: false, stats: () => m.stats, scorers: () => [], where: i => { const u = m.pl[i].x * m.dir[m.pl[i].side], z = Math.abs(m.pl[i].z); return z > 33 && u < 48 ? 'side' : u < -24 ? 'back' : u < 20 ? 'mid' : u < 48 ? 'near' : 'close'; } };
  c.fresh(t); c.welcome(); let seen = 0, k = 0; while (m.phase !== 'full' && k++ < 300000) { m.step(); if (m.phase === 'break') m.resume(); c.tick(1 / 60); for (const e of m.evs) if (e.n > seen) { seen = e.n; c.event(e, t); } } for (let i = 0; i < 1200; i++) c.tick(1 / 60);
  const N = new Map<string, number>(); for (const s of said) N.set(s, (N.get(s) ?? 0) + 1); const rep = [...N.values()].reduce((x, y) => x + y - 1, 0), top = [...N].filter(q => q[0] !== '{P}').sort((x, y) => y[1] - x[1])[0]; worst = Math.max(worst, top[1]); console.log(`${code.padEnd(8)} ${said.length} lines, ${rep} heard before in the match (${Math.round(100 * rep / said.length)}%), most: ${top[1]}x ${top[0]}`); for (const [s, q] of N) { const L = all.get(s) ?? Array(10).fill(0); L[n] = q; all.set(s, L); }
}
console.log('\nLines said most, over the ten:'); for (const [s, L] of [...all].map(([s, L]) => [s, L.reduce((x, y) => x + y)] as const).sort((x, y) => y[1] - x[1]).slice(0, 45)) console.log(String(L).padStart(4), s); console.log(`${all.size} different lines heard; worst in one match ${worst}x`);
