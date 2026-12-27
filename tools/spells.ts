// How each spell on the ball ends, for a person and for the computer: passed, shot, robbed, fouled, blown up, and how long and how far he went.
// npx tsx tools/spells.ts <football|hurling|rules|afl> [level] [matches] [bot]
import { noInput, ACT } from '../src/sim/types'; import { Bot } from './bots'; import { enlistAll } from '../src/game/custom'; import { startMatch } from '../src/afl/match';
const [code = 'football', level = 'medium', N = '16', bot = 'newcomer'] = process.argv.slice(2); enlistAll();
const T = [{}, {}] as Record<string, number[]>[], add = (s: number, k: string, t: number, far: number) => { const r = T[s][k] ??= [0, 0, 0]; r[0]++; r[1] += t; r[2] += far; };
for (let g = 0; g < +N; g++) { const teams = code === 'rules' ? ['ireland', 'australia'] : code === 'afl' ? ['afl:geelong', 'afl:sydney'] : code === 'football' ? ['galway', 'mayo'] : ['clare', 'galway'];
  const m = startMatch({ code, home: teams[g % 2], away: teams[1 - g % 2], seed: g + 1, halfSecs: 240, level, human: [true, false], simple: [bot === 'newcomer', false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as any) as any, b = new Bot(bot as any, 0, g + 3);
  let S: { id: number; side: number; t: number; x: number; z: number; act: number; kind: string } | null = null, n0 = 0;
  for (let t = 0; t < 90000 && m.phase !== 'full'; t++) { if (m.phase === 'break') { m.resume(); continue; } n0 = m.evN; m.step([m.phase === 'play' || m.set ? b.read(m) : noInput(), noInput()]);
    const o = m.phase === 'play' && m.owner >= 0 ? m.pl[m.owner] : null;
    if (S && (!o || o.id !== S.id)) { const p = m.pl[S.id], far = Math.hypot(p.x - S.x, p.z - S.z), foul = m.evs.find((e: any) => e.n > n0 && e.type === 'foul'); const how = foul ? foul.side === S.side ? `blown up (${foul.text ?? foul.what ?? ''})` : 'fouled' : S.act && S.kind ? S.kind === 'hand' ? 'hand pass' : S.kind === 'pass' ? 'kick pass' : 'shot' : o && o.side !== S.side || m.owner < 0 && m.phase === 'play' ? 'robbed' : 'other'; add(S.side, how, S.t / 60, far); S = null; }
    if (o) { if (!S) S = { id: o.id, side: o.side, t: 0, x: o.x, z: o.z, act: 0, kind: '' }; S.t++; S.act = o.act; S.kind = o.arg?.kind ?? ''; } } }
for (const s of [0, 1]) { const all = Object.values(T[s]).reduce((a, r) => a + r[0], 0); console.log(code, level, bot, s ? 'computer' : 'you', all, 'spells: ', Object.entries(T[s]).sort((a, b) => b[1][0] - a[1][0]).map(([k, r]) => `${k} ${(100 * r[0] / all).toFixed(0)}% (${(r[1] / r[0]).toFixed(1)} s, ${(r[2] / r[0]).toFixed(0)} m)`).join(', ')); }
