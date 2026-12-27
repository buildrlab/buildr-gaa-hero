// Presses that do nothing with the full controls, or with the two simple ones: each button is pressed now and then, on the ball and off it, and we look for any move at all.
// npx tsx tools/dead.ts <football|hurling|rules|afl> [matches] [simple or full] [career slot, 0 to 14]
import { startMatch } from '../src/afl/match';
import { enlistAll } from '../src/game/custom';
import type { Input } from '../src/sim/types';
import { Bot } from './bots';
enlistAll(); const [code = 'football', N = '6', two = '', hero = ''] = process.argv.slice(2), P: Record<string, [string, string]> = { football: ['kerry', 'dublin'], hurling: ['cork', 'limerick'], rules: ['ireland', 'australia'], afl: ['afl:geelong', 'afl:sydney'] };
const B = ['hand', 'kick', 'shoot', 'low', 'act'] as const, all: Record<string, number> = {}, dead: Record<string, number> = {}, add = (o: Record<string, number>, k: string) => { o[k] = (o[k] ?? 0) + 1; };
for (let k = 0; k < +N; k++) {
  const m = startMatch({ code, home: P[code][0], away: P[code][1], seed: k + 1, halfSecs: 150, level: 'medium', human: [true, false], simple: [two === 'simple', false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]), b = new Bot(two === 'simple' ? 'newcomer' : 'decent', 0, k + 1); if (hero) m.o.hero = { side: 0, slot: +hero, name: m.pl[+hero].who.name } as NonNullable<typeof m.o.hero>; let wait = 60, turn = k, hold = 0, btn: typeof B[number] = 'hand', open: { key: string; p: number; t: number; d: number } | null = null, g = 0;
  while (m.phase !== 'full' && g++ < 6e4) {
    const i: Input = { ...b.read(m) }, h = m.hs[0], p = m.pl[h.active], own = m.owner >= 0 ? m.pl[m.owner] : null; for (const x of B) i[x] = false;
    if (hold > 0) { hold--; i[btn] = true; } else if (m.phase === 'play' && !open && wait-- < 0 && !p.act && !h.kind) {
      btn = two === 'simple' ? turn++ % 2 ? 'hand' : 'shoot' : B[turn++ % 5]; wait = 40; hold = 9; i[btn] = true; const D = m.dist(p, own ?? (m.ball as unknown as typeof p)), where = own === p ? 'on the ball' : own ? own.side === 0 ? `team has it, ${D < 25 ? 'near' : 'far'}` : `they have it, ${D < 2 ? 'under 2 m' : D < 5 ? '2 to 5 m' : 'over 5 m'}` : `${m.intended >= 0 && m.pl[m.intended].side === 0 ? (m.intended === p.id ? 'pass on its way to him' : 'pass to a team mate') : `loose, ${m.ball.y > 2.2 ? 'high' : 'low'}`}, ${D < 4 ? 'near' : 'far'}`; open = { key: `${btn}: ${where}`, p: p.id, t: m.tick, d: D };
    }
    const was = h.active; m.step([i, m.inputs[1]]); if (m.phase === 'break') m.resume();
    if (open) { const q = m.pl[open.p]; if (m.phase !== 'play') open = null; else if (q.act || q.carry || h.active !== was || m.owner >= 0 && m.pl[m.owner].side === 1 && open.d > 2 && m.dist(q, m.pl[m.owner]) < open.d - 1.5 /* he has gone after him */ || own?.side === 1 && m.owner < 0 /* it was gone before he got there */) { add(all, open.key); open = null; } else if (m.tick - open.t > (open.key.includes('on its way to him') ? 170 : 45)) { add(all, open.key); add(dead, open.key); open = null; } }
  }
}
for (const k of Object.keys(all).sort()) if (all[k] > 4) console.log(`${code.padEnd(8)} ${k.padEnd(34)} ${String(dead[k] ?? 0).padStart(3)} of ${all[k]} did nothing`);
