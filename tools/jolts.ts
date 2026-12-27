// Men whose speed changes faster than legs allow, by what they were doing: one tick in which he gains or loses more than 1 m/s.
// Usage: npx tsx tools/jolts.ts <football|hurling|rules|afl> [matches] [level]
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom';
const [code = 'football', games = '3', level = 'hard'] = process.argv.slice(2), T = { football: ['kerry', 'mayo'], hurling: ['cork', 'limerick'], rules: ['ireland', 'australia'], afl: ['afl:geelong', 'afl:sydney'] }[code]!; enlistAll();
const ACTS = ['run', 'hand pass', 'kick', 'shoot', 'low shot', 'placed kick', 'jump', 'dive', 'tackle', 'shoulder', 'pick up', 'fall', 'joy', 'block', 'fist', 'woe', 'punt', 'strike', 'lift', 'save'], S = new Map<string, { n: number; sum: number; worst: number; at: string }>(); let secs = 0;
for (let k = 1; k <= +games; k++) {
  const m = startMatch({ code, home: T[0], away: T[1], seed: k, halfSecs: 240, level, human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]);
  for (let i = 0; i < 9e4 && m.phase !== 'full'; i++) {
    const acts = m.pl.map(p => p.act), o = m.pl.map(p => [p.x, p.z, p.vx, p.vz, p.off]), ph = m.phase; m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') { m.resume(); continue; } secs += 1 / 60; if (m.phase !== ph || m.phase === 'throwin') continue;
    for (const p of m.pl) { const q = o[p.id]; if (p.off > 0 || q[4] > 0) continue; const extra = Math.hypot(p.vx - q[2], p.vz - q[3]); if (extra < 1) continue;
      let near = null as typeof p | null, d = 2; for (const r of m.pl) { const e = Math.hypot(r.x - p.x, r.z - p.z); if (r !== p && r.off <= 0 && e < d) { d = e; near = r; } }
      const key = `${m.phase}: ${ACTS[acts[p.id]]} to ${ACTS[p.act]}${p.stun > 0 ? ' (stunned)' : ''}${p.step > 0 ? ' (sidestep)' : ''}${m.owner === p.id ? ' (has it)' : ''} beside ${near ? ACTS[near.act] + (near.side === p.side ? ', own side' : '') : 'nobody'}`, e = S.get(key) ?? { n: 0, sum: 0, worst: 0, at: '' }; e.n++; e.sum += extra; if (extra > e.worst) { e.worst = extra; e.at = `${k}/${i}/${p.id}`; } S.set(key, e); }
  }
}
console.log(`${code}: ${(secs / 60).toFixed(0)} minutes. Jolts a minute of match: ${([...S.values()].reduce((a, e) => a + e.n, 0) / secs * 60).toFixed(1)}`);
for (const [key, e] of [...S].sort((a, b) => b[1].sum - a[1].sum).slice(0, 14)) console.log(`${key.padEnd(74)} ${(e.n / secs * 60).toFixed(2)} a minute, by ${(e.sum / e.n).toFixed(1)} m/s, worst ${e.worst.toFixed(1)} at ${e.at}`);
