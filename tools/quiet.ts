// How lively a match is for a beginner: shots at each end, scores, and the longest wait for a shot. Usage: N=12 tsx tools/quiet.ts <football|hurling|rules|afl> <easy|medium|hard|advanced> [newcomer|decent]
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom'; import { total } from '../src/sim/types'; import { Bot, type BotKind } from './bots';
enlistAll(); const [code, level, kind = 'newcomer'] = process.argv.slice(2) as [string, string, BotKind?], N = +(process.env.N ?? 12), pair = ({ afl: ['afl:geelong', 'afl:sydney'], rules: ['ireland', 'australia'], hurling: ['cork', 'limerick'], football: ['galway', 'armagh'] } as Record<string, string[]>)[code];
let won = 0, f = 0, a = 0, sf = 0, sa = 0, theirs = 0, held = 0, secs = 0; const waits: number[] = [];
for (let k = 0; k < N; k++) {
  const m = startMatch({ code, home: pair[k % 2], away: pair[1 - k % 2], seed: k + 1, halfSecs: code === 'afl' ? 120 : code === 'rules' ? 110 : 240, level, human: [true, false], simple: [kind === 'newcomer', false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]), b = new Bot(kind, 0, k + 9);
  let since = 0, worst = 0, last = 0; for (let n = 0; m.phase !== 'full' && n < 300000; n++) { m.step([b.read(m), m.inputs[1]]); if (m.phase === 'break') { m.resume(); since = 0; } since += 1 / 60; secs += 1 / 60; const S = m.stats[0].shots + m.stats[1].shots; if (S !== last) { last = S; worst = Math.max(worst, since); since = 0; } if (m.phase === 'play' && m.owner >= 0) { held++; if (m.owner >= m.n) theirs++; } }
  waits.push(Math.max(worst, since)); const x = total(m.score[0]), y = total(m.score[1]); won += x > y ? 1 : 0; f += x; a += y; sf += m.stats[0].shots; sa += m.stats[1].shots;
}
waits.sort((x, y) => x - y); const r = (x: number) => (x / N).toFixed(1);
console.log(`${code} ${level} ${kind}: won ${won}/${N}, ${r(f)} to ${r(a)}, shots ${r(sf)} and ${r(sa)}, they hold it ${(theirs / held * 100).toFixed(0)}%, longest wait for a shot ${waits[N >> 1].toFixed(0)} s (worst ${waits[N - 1].toFixed(0)}), one every ${(secs / (sf + sa)).toFixed(0)} s`);
