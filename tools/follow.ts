// After the ball has gone, does his body stay with it? The angle between his chest and the way the ball left, .05, .1, .15 and .2 seconds later.
// Usage: npx tsx tools/follow.ts <football|hurling|rules|afl> [matches]
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom';
const [code = 'football', games = '3'] = process.argv.slice(2), T = { football: ['kerry', 'mayo'], hurling: ['cork', 'limerick'], rules: ['ireland', 'australia'], afl: ['afl:geelong', 'afl:sydney'] }[code]!; enlistAll();
const ACTS: Record<number, string> = { 1: 'hand pass', 2: 'kick', 3: 'shot', 4: 'low shot', 14: 'fist', 16: 'punt', 17: 'strike' }, R: Record<string, number[][]> = {}, AT = [0, 3, 6, 9, 12];
for (let k = 1; k <= +games; k++) {
  const m = startMatch({ code, home: T[0], away: T[1], seed: k, halfSecs: 240, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]), open: { id: number; act: number; n: number; way: number; row: number[] }[] = [];
  for (let i = 0; i < 9e4 && m.phase !== 'full'; i++) {
    const had = m.owner, old = m.pl.map(p => p.hit); m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') { m.resume(); continue; }
    if (had >= 0 && m.owner < 0) { const p = m.pl[had], b = m.ball; if (p.hit && !old[had] && ACTS[p.act] && Math.hypot(b.vx, b.vz) > 4) open.push({ id: had, act: p.act, n: 0, way: Math.atan2(b.vz, b.vx), row: [] }); }
    for (let j = open.length; j--;) { const o = open[j], p = m.pl[o.id]; if (AT.includes(o.n)) { if (p.act !== o.act) { open.splice(j, 1); continue; } const d = p.face - o.way; o.row.push(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 57.3); } if (o.n++ >= 12) { (R[ACTS[o.act]] ??= []).push(o.row); open.splice(j, 1); } }
  }
}
for (const [key, L] of Object.entries(R)) console.log(`${code} ${key.padEnd(10)} ${String(L.length).padStart(4)}: a tenth are over ${AT.map((_, c) => { const a = L.map(r => r[c]).sort((x, y) => x - y); return a[Math.floor(a.length * .9)].toFixed(0).padStart(4); }).join('')} degrees off as it leaves, then after .05, .1, .15 and .2 s`);
