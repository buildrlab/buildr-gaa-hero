// Men who are moved without running: how far a man's place changes in a tick beyond what his own speed accounts for, by what he and the man beside him were doing.
// Usage: npx tsx tools/shoved.ts <football|hurling|rules|afl> [matches] [level]
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom';
const [code = 'football', games = '3', level = 'hard'] = process.argv.slice(2), T = { football: ['kerry', 'mayo'], hurling: ['cork', 'limerick'], rules: ['ireland', 'australia'], afl: ['afl:geelong', 'afl:sydney'] }[code]!; enlistAll();
const ACTS = ['run', 'hand pass', 'kick', 'shoot', 'low shot', 'placed kick', 'jump', 'dive', 'tackle', 'shoulder', 'pick up', 'fall', 'joy', 'block', 'fist', 'woe', 'punt', 'strike', 'lift', 'save'], S = new Map<string, { n: number; sum: number; worst: number; at: string }>(); let secs = 0;
for (let k = 1; k <= +games; k++) {
  const m = startMatch({ code, home: T[0], away: T[1], seed: k, halfSecs: 240, level, human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]);
  for (let i = 0; i < 9e4 && m.phase !== 'full'; i++) {
    const o = m.pl.map(p => [p.x, p.z, p.vx, p.vz, p.off]), ph = m.phase; m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') { m.resume(); continue; } secs += 1 / 60; if (m.phase !== ph || m.phase === 'throwin') continue;
    for (const p of m.pl) { const q = o[p.id]; if (p.off > 0 || q[4] > 0) continue; const gone = Math.hypot(p.x - q[0], p.z - q[1]), own = Math.max(Math.hypot(p.vx, p.vz), Math.hypot(q[2], q[3])) / 60, extra = gone - own; if (extra < .03 /* 1.8 metres a second he is not running at */) continue;
      let near = null as typeof p | null, d = 2; for (const r of m.pl) { const e = Math.hypot(r.x - p.x, r.z - p.z); if (r !== p && r.off <= 0 && e < d) { d = e; near = r; } }
      const key = `${m.phase}: ${ACTS[p.act]}${m.owner === p.id ? ' (has it)' : ''} beside ${near ? ACTS[near.act] + (near.side === p.side ? ', own side' : '') : 'nobody'}`, e = S.get(key) ?? { n: 0, sum: 0, worst: 0, at: '' }; e.n++; e.sum += extra; if (extra > e.worst) { e.worst = extra; e.at = `${k}/${i}/${p.id}`; } S.set(key, e); }
  }
}
console.log(`${code}: ${(secs / 60).toFixed(0)} minutes. Metres moved without running, a minute of match: ${([...S.values()].reduce((a, e) => a + e.sum, 0) / secs * 60).toFixed(1)}`);
for (const [key, e] of [...S].sort((a, b) => b[1].sum - a[1].sum).slice(0, 14)) console.log(`${key.padEnd(58)} ${(e.sum / secs * 60).toFixed(2)} m a minute, ${(e.n / secs * 60).toFixed(1)} ticks, worst ${(e.worst * 100).toFixed(0)} cm at ${e.at}`);
