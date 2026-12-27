// The goalkeeper with the ball, for the person's side: who wins his kick-outs or puck-outs, how long they take, and what becomes of a ball he saves or gathers.
// npx tsx tools/restarts.ts <football|hurling> [matches] [level] [newcomer|decent]
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom'; import { Bot } from './bots';
enlistAll(); const [code = 'football', N = '12', level = 'medium', who = 'newcomer'] = process.argv.slice(2), P: Record<string, [string, string]> = { football: ['kerry', 'dublin'], hurling: ['cork', 'limerick'] };
const K = [0, 1].map(() => ({ n: 0, own: 0, short: 0, shortOwn: 0, wait: [] as number[] })), G = [0, 1].map(() => ({ n: 0, kept: 0, lost: 0, conceded: 0, hold: [] as number[] }));
for (let k = 0; k < +N; k++) {
  const m = startMatch({ code, home: P[code][k % 2], away: P[code][1 - k % 2], seed: k + 1, halfSecs: 150, level, human: [true, false], simple: [who === 'newcomer', false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]), b = new Bot(who as 'newcomer', 0, k + 1); let g = 0, ko: { s: number; from: number; x: number } | null = null, setAt = -1, setSide = 0, gk = -1, gkAt = 0, left = -1, seen = 0;
  while (m.phase !== 'full' && g++ < 6e4) { m.step([b.read(m), m.inputs[1]]); if (m.phase === 'break') m.resume(); const E = m.evs.filter(e => e.n > seen); if (E.length) seen = E[E.length - 1].n;
    if (m.phase === 'set' && m.set?.type === 'kickout') { if (setAt < 0) { setAt = m.tick; setSide = m.set.side; } } else if (setAt >= 0) { if (m.phase === 'play') { ko = { s: setSide, from: m.tick, x: m.ball.x }; K[setSide].wait.push((m.tick - setAt) / 60); } setAt = -1; }
    if (ko && (m.owner >= 0 && m.tick - ko.from > 5 || m.phase !== 'play')) { const r = K[ko.s], short = Math.abs(m.ball.x - ko.x) < 32; r.n++; if (short) r.short++; if (m.owner >= 0 ? m.pl[m.owner].side === ko.s : false) { r.own++; if (short) r.shortOwn++; } ko = null; continue; }
    const o = m.owner >= 0 ? m.pl[m.owner] : null; if (m.phase === 'play' && o && m.gk(o) && gk < 0) { gk = o.id; gkAt = m.tick; left = -1; }
    if (gk >= 0) { const s = m.pl[gk].side, R = G[s]; if (left < 0 && m.owner !== gk) { left = m.tick; R.hold.push((left - gkAt) / 60); } if (E.some(e => e.side === 1 - s && (e.type === 'goal' || e.type === 'point'))) { R.n++; R.conceded++; gk = -1; } else if (left >= 0 && o && o.side !== s) { R.n++; R.lost++; gk = -1; } else if (left >= 0 && m.tick - left > 300 || m.phase !== 'play') { R.n++; R.kept++; gk = -1; } }
  }
}
const Q = (A: number[], q = .5) => (A.sort((a, c) => a - c)[Math.floor(A.length * q)] ?? 0).toFixed(1), pc = (a: number, n: number) => `${(100 * a / (n || 1)).toFixed(0)}%`;
for (const s of [0, 1]) console.log(`${code} ${s ? 'computer' : who}: kick-outs ${K[s].n}, won ${pc(K[s].own, K[s].n)}, short ${pc(K[s].short, K[s].n)} (won ${pc(K[s].shortOwn, K[s].short)}), taken after ${Q(K[s].wait)} s (one in ten over ${Q(K[s].wait, .9)}); in open play ${G[s].n}: kept ${pc(G[s].kept, G[s].n)}, lost ${pc(G[s].lost, G[s].n)}, conceded ${pc(G[s].conceded, G[s].n)}, held ${Q(G[s].hold)} s (${Q(G[s].hold, .9)})`);
