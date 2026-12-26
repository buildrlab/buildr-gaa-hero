// Looks for a match that stops for good: short matches at every level, with men put off at random, goalkeepers most of all. Usage: tsx tools/stops.ts <football|hurling|rules|afl> [seconds] [bot|none]
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom'; import { Rng } from '../src/sim/rng'; import { noInput, type Level } from '../src/sim/types'; import { Bot } from './bots';
enlistAll(); const [code, secs = '40', who = 'decent'] = process.argv.slice(2) as any[], end = Date.now() + +secs * 1000, L: Level[] = ['easy', 'medium', 'hard', 'advanced'], P = code === 'rules' ? ['ireland', 'australia'] : code === 'afl' ? ['afl:geelong', 'afl:sydney'] : ['cork', 'clare']; let n = 0, bad = 0, off = 0;
for (let k = 1; Date.now() < end; k++) {
  const r = new Rng(k * 13), human = who !== 'none', m = startMatch({ code, home: P[k % 2], away: P[1 - k % 2], seed: k, halfSecs: 60, level: L[k % 4], human: [human, false], simple: [k % 3 === 0, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: k % 5 === 0, hawkeye: true, injuries: true } as any), b = new Bot(who === 'none' ? 'decent' : who, 0, k); let still = 0, last = '', t = 0;
  while (m.phase !== 'full' && t++ < 60 * 1800) {
    if (m.phase === 'break') m.resume(); m.step([human ? b.read(m) : noInput(), noInput()]);
    // up to four men a side go off at any moment, half the time the goalkeeper
    if (m.phase === 'play' && !m.pens && r.chance(.0015) && code !== 'afl') { const s = r.chance(.5) ? 0 : 1; if (m.pl.filter(p => p.side === s && p.off > 0).length < 4) { const p = m.pl[s * m.n + (r.chance(.5) ? 0 : 1 + Math.floor(r.next() * (m.n - 1)))]; if (p.off <= 0 && m.owner !== p.id) { p.off = r.chance(.4) ? Infinity : 200; off++; if (p.slot === 0) m.coverKeeper(p); } } }
    const now = m.phase + (m.phase === 'play' ? Math.round(m.ball.x) + ',' + Math.round(m.ball.z) + ',' + m.owner : m.set?.type ?? ''); still = now === last ? still + 1 : 0; last = now;
    if (still > 60 * 45) { bad++; const S = m.set, T = S ? m.pl[S.taker] : null; console.log('STOPPED', code, 'seed', k, L[k % 4], 'after', (t / 60).toFixed(0), 's in', now, 'side', S?.side, 'taker slot', T?.slot, 'off', T?.off, 'ready', S?.ready, 'off now', m.pl.filter(p => p.off > 0).map(p => p.side + ':' + p.slot).join(' ')); break; }
    if (!Number.isFinite(m.ball.x + m.ball.z)) { console.log('LOST BALL', code, k); bad++; break; }
  } if (t >= 60 * 1800) { console.log('NEVER ENDED', code, k, m.phase); bad++; } n++;
}
console.log(code, who, n, 'matches', off, 'sent off', bad, 'stopped');
