// Does he see it coming? The angle between a man's chest and the ball as he takes a pass, a high ball or a loose one, and how he is running.
// Usage: npx tsx tools/catching.ts <football|hurling|rules|afl> [matches]
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom';
const [code = 'football', games = '3'] = process.argv.slice(2), T = { football: ['kerry', 'mayo'], hurling: ['cork', 'limerick'], rules: ['ireland', 'australia'], afl: ['afl:geelong', 'afl:sydney'] }[code]!; enlistAll(); const R: Record<string, number[]> = {};
for (let k = 1; k <= +games; k++) {
  const m = startMatch({ code, home: T[0], away: T[1], seed: k, halfSecs: 240, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]); let from = -1, seen = 0;
  for (let i = 0; i < 9e4 && m.phase !== 'full'; i++) {
    const had = m.owner, B = { ...m.ball }; if (had >= 0) from = had; m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') { m.resume(); continue; }
    let kind = ''; for (const e of m.evs) if (e.n > seen) { seen = e.n; if (e.type === 'catch' || e.type === 'pickup') kind = e.type; } if (had >= 0 || m.owner < 0 || !kind || m.phase !== 'play') continue;
    const p = m.pl[m.owner], v = Math.hypot(B.vx, B.vz); if (v < 3 && kind === 'catch') continue; const at = kind === 'catch' ? Math.atan2(-B.vz, -B.vx) : Math.atan2(B.z - p.z, B.x - p.x), d = p.face - at, a = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 57.3;
    const key = kind === 'pickup' ? 'picked up' : B.y > 2 ? 'high ball' : from >= 0 && m.pl[from].side === p.side ? 'pass' : 'cut out'; (R[key] ??= []).push(a);
  }
}
for (const [key, L] of Object.entries(R)) { L.sort((a, b) => a - b); const q = (f: number) => L[Math.floor((L.length - 1) * f)].toFixed(0).padStart(4); console.log(`${code} ${key.padEnd(10)} ${String(L.length).padStart(4)}: typical ${q(.5)}, a quarter over ${q(.75)}, a tenth over ${q(.9)} degrees off; ball at his back (over 120) ${(100 * L.filter(x => x > 120).length / L.length).toFixed(0)}%`); }
