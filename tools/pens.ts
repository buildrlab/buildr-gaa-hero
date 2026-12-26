// How often a person scores a penalty, by how far to the side the stick is held and how well the button is timed.
// npx tsx tools/pens.ts <football|hurling|rules> [each] [levels]
import { startMatch } from '../src/afl/match';
import { enlistAll } from '../src/game/custom';
import { noInput, type Input } from '../src/sim/types';
import { Rng } from '../src/sim/rng';
enlistAll(); const [code = 'football', N = '60'] = process.argv.slice(2), P: Record<string, [string, string][]> = { football: [['kerry', 'dublin'], ['sligo', 'clare'], ['cork', 'clare']], hurling: [['cork', 'limerick'], ['antrim', 'kerry'], ['cork', 'clare']], rules: [['ireland', 'australia'], ['australia', 'ireland']] };
for (const level of (process.argv[4] ?? 'easy,medium,advanced').split(',')) for (const how of ['simple', 'full']) for (const z of [0, .4, .7, 1]) {
  const out: Record<string, number> = {}; const r = new Rng(9);
  for (let k = 0; k < +N; k++) {
    const [home, away] = P[code][k % P[code].length], m = startMatch({ code, home, away, seed: k + 1, halfSecs: 300, level, human: [true, false], simple: [how === 'simple', false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]); for (let i = 0; i < 200; i++) m.step([noInput(), noInput()]);
    m.award({ type: 'penalty', side: 0, x: m.dir[0] * (m.pitch.hl - (code === 'hurling' ? 20 : 11)), z: 0 }); let seen = m.evs.at(-1)?.n ?? 0, res = '', from = -1; const slip = r.normal(.06);
    for (let n = 0; n < 60 * 25 && !res; n++) { const h = m.hs[0], i: Input = noInput(); if (m.set?.ready) { if (from < 0) from = n; i.z = z * (k % 2 ? 1 : -1); if (n > from + 20) i.shoot = how === 'simple' ? n < from + 25 : !h.kind || h.charge < h.ideal + slip; } m.step([i, noInput()]); for (const e of m.evs) if (e.n > seen) { seen = e.n; if (from >= 0 && ['goal', 'save', 'point', 'over', 'behind', 'wide', 'post', '45', 'kickout'].includes(e.type)) res ||= e.type; } }
    out[res || 'loose'] = (out[res || 'loose'] ?? 0) + 1;
  }
  console.log(code, level.padEnd(8), how.padEnd(6), `stick ${z}`, `goals ${Math.round(100 * (out.goal ?? 0) / +N)}%`, JSON.stringify(out));
}
