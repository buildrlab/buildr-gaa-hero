// Balls dropping out of the sky: how many men of each side are near, how many go up for it, and who wins it.
// Usage: npx tsx tools/contested.ts <football|hurling|rules|afl> [matches]
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom'; import { ACT } from '../src/sim/types';
const [code = 'football', games = '4'] = process.argv.slice(2), T = { football: ['kerry', 'mayo'], hurling: ['cork', 'limerick'], rules: ['ireland', 'australia'], afl: ['afl:geelong', 'afl:sydney'] }[code]!; enlistAll();
let n = 0, both = 0, up2 = 0, up1 = 0, up0 = 0, clean = 0, spilt = 0, secs = 0; const second: Record<string, number> = {};
for (let k = 1; k <= +games; k++) {
  const m = startMatch({ code, home: T[0], away: T[1], seed: k, halfSecs: 240, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]); let was = 9, peak = 0;
  for (let i = 0; i < 9e4 && m.phase !== 'full'; i++) {
    m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') { m.resume(); continue; } secs += 1 / 60; const b = m.ball; if (m.owner >= 0) { peak = 0; was = 9; continue; } peak = Math.max(peak, b.y);
    if (m.phase === 'play' && peak > 5 && !m.shot && b.vy < 0 && was > 2.7 && b.y <= 2.7) { // it has come down to where a man in the air can take it
      const near = m.pl.filter(p => p.off <= 0 && Math.hypot(p.x - b.x, p.z - b.z) < 2.2), s = [0, 1].map(x => near.filter(p => p.side === x)), up = s.map(L => L.filter(p => p.act === ACT.jump).length); if (!near.length) { was = b.y; continue; } n++;
      if (s[0].length && s[1].length) { both++; if (up[0] && up[1]) up2++; else if (up[0] || up[1]) { up1++; const L = s[up[0] ? 1 : 0].sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0], why = m.busy(L) ? `busy ${L.act}` : L.stun > 0 ? 'stunned' : L.cool > 0 ? 'cooling' : `${Math.hypot(L.x - b.x, L.z - b.z) < 1.2 ? 'under it' : 'near it'}`; second[why] = (second[why] ?? 0) + 1; } else up0++; }
      const at = i; let own = -1; for (; i < at + 25 && m.phase === 'play'; i++) { m.step([m.inputs[0], m.inputs[1]]); if (m.owner >= 0) { own = m.owner; break; } } if (own >= 0) clean++; else spilt++; }
    was = b.y;
  }
}
console.log(`${code}: ${(n / secs * 60).toFixed(1)} high balls a minute (${n}); both sides there ${both}: two up ${(100 * up2 / both).toFixed(0)}%, one up ${(100 * up1 / both).toFixed(0)}%, nobody ${(100 * up0 / both).toFixed(0)}%; taken clean ${(100 * clean / n).toFixed(0)}%. The man who stayed down: ${JSON.stringify(second)}`);
