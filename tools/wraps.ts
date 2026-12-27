// How two men move while one has the other wrapped up: how far they slide, and the biggest step either makes in one tick (as they lock, during it and as they part).
// Usage: npx tsx tools/wraps.ts <rules|afl> [matches]
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom';
const [code = 'rules', games = '3'] = process.argv.slice(2); enlistAll(); const mid = (a: number[], q: number) => a.length ? a.sort((x, y) => x - y)[Math.floor((a.length - 1) * q)] : 0;
const slide: number[] = [], lock: number[] = [], hold: number[] = [], part: number[] = [], start: number[] = [], secs: number[] = [];
for (let k = 1; k <= +games; k++) {
  const m = startMatch({ code, home: code === 'afl' ? 'afl:geelong' : 'ireland', away: code === 'afl' ? 'afl:sydney' : 'australia', seed: k, halfSecs: 180, level: 'hard', human: [false, false], wind: { x: 0, z: 0 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]);
  let was: { c: number; d: number } | null = null, from = { x: 0, z: 0 }, n = 0, after = 0, big = 0;
  for (let i = 0; i < 6e4 && m.phase !== 'full'; i++) {
    const before = m.pl.map(p => [p.x, p.z]); m.step([m.inputs[0], m.inputs[1]]); if (m.phase === 'break') m.resume(); const H = m.held, step = (j: number) => Math.hypot(m.pl[j].x - before[j][0], m.pl[j].z - before[j][1]);
    if (H) { if (!was) { was = { c: H.c, d: H.d }; n = 0; from = { x: m.pl[H.c].x, z: m.pl[H.c].z }; start.push(Math.hypot(before[H.c][0] - before[H.d][0], before[H.c][1] - before[H.d][1])); big = 0; } const s = Math.max(step(H.c), step(H.d)); if (n < 3) big = Math.max(big, s); else hold.push(s); if (n === 3) lock.push(big); n++; }
    else if (was) { if (!after) { slide.push(Math.hypot(before[was.c][0] - from.x, before[was.c][1] - from.z)); secs.push(n / 60); big = 0; } big = Math.max(big, step(was.c), step(was.d)); if (++after === 4) { part.push(big); was = null; after = 0; } }
  }
}
const row = (t: string, a: number[], u: string) => console.log(`${t.padEnd(38)} typical ${mid(a, .5).toFixed(2)}, a tenth over ${mid(a, .9).toFixed(2)}, worst ${mid(a, 1).toFixed(2)} ${u}`);
console.log(`${code}: ${slide.length} holds`); row('apart when he takes hold', start, 'm'); row('lasts', secs, 's'); row('the pair slide', slide, 'm'); row('biggest step as they lock', lock, 'm'); row('step while they are locked', hold, 'm'); row('biggest step as they part', part, 'm');
