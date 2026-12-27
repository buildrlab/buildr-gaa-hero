// Loose balls on the ground: who wins them, the person or the computer, when each man is first to it; how long it takes to have it in the hand; and what comes of the next two seconds.
// npx tsx tools/loose.ts <football|hurling|rules|afl> [matches] [level] [newcomer|decent]
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom'; import { Bot } from './bots';
enlistAll(); const [code = 'football', N = '6', level = 'medium', who = 'newcomer'] = process.argv.slice(2), P: Record<string, [string, string]> = { football: ['kerry', 'dublin'], hurling: ['cork', 'limerick'], rules: ['ireland', 'australia'], afl: ['afl:geelong', 'afl:sydney'] };
const T = { mine: { first: 0, won: 0 }, theirs: { first: 0, won: 0 } }, wait: number[] = [], tries: number[] = [], after: Record<string, number> = {}; let secs = 0, none = 0;
for (let k = 0; k < +N; k++) {
  const m = startMatch({ code, home: P[code][k % 2], away: P[code][1 - k % 2], seed: k + 1, halfSecs: 150, level, human: [true, false], simple: [who === 'newcomer', false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]), b = new Bot(who as 'newcomer', 0, k + 1);
  let g = 0, first = -1, at = 0, by = -1, n = 0, held = -1, since = 0;
  while (m.phase !== 'full' && g++ < 6e4) { m.step([b.read(m), m.inputs[1]]); if (m.phase === 'break') m.resume(); if (m.phase !== 'play') { first = held = -1; continue; } secs += 1 / 60;
    if (held >= 0) { const s = m.owner >= 0 ? m.pl[m.owner].side : -1; if (s === 1) { after.lost = (after.lost ?? 0) + 1; held = -1; } else if (m.tick - since > 120) { after.kept = (after.kept ?? 0) + 1; held = -1; } }
    if (m.owner >= 0) { if (first >= 0) { const s = m.pl[m.owner].side, R = first ? T.theirs : T.mine; R.first++; if (s === first) R.won++; if (first === 0) { if (s === 0) { wait.push((m.tick - at) / 60); tries.push(n); held = m.owner; since = m.tick; } } } first = -1; continue; }
    if (first < 0) { if (m.ball.y > .8 || m.intended >= 0 || (m as unknown as { ruck: unknown }).ruck) continue; const p = m.pl.filter(p => p.off <= 0 && p.slot && p.noTouch <= 0 && p.act !== 11).find(p => Math.hypot(p.x - m.ball.x, p.z - m.ball.z) < 1.3); if (p && (p.side || p.id === m.hs[0].active)) { first = p.side; at = m.tick; by = p.id; n = 0; } }
    else { if (m.pl[by].act === 10 && m.pl[by].t < .02) n++; if (m.tick - at > 240) { none++; first = -1; } } }
}
const pc = (a: number, q: number) => (100 * a / (q || 1)).toFixed(0) + '%', Q = (A: number[], q: number) => A.sort((a, c) => a - c)[Math.floor(A.length * q)] ?? 0;
console.log(`${code} ${level} ${who}: your man first ${(T.mine.first / secs * 60).toFixed(1)} a minute, wins ${pc(T.mine.won, T.mine.first)}; theirs first ${(T.theirs.first / secs * 60).toFixed(1)}, wins ${pc(T.theirs.won, T.theirs.first)}; nobody in 4 s ${none}`);
console.log(`  into the hand after ${Q(wait, .5).toFixed(2)} s (one in ten over ${Q(wait, .9).toFixed(2)}); two seconds later ${Object.entries(after).map(([a, c]) => `${a} ${c}`).join(', ')}`);
