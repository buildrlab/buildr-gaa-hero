// How the controls feel. Every press on the ball is followed: does something come of it, how soon, and does the pass go where the stick pointed?
// npx tsx tools/feel.ts <football|hurling|rules|afl> [matches] [newcomer|decent]
import { startMatch } from '../src/afl/match';
import { enlistAll } from '../src/game/custom';
import { ACT } from '../src/sim/types';
import { Bot, type BotKind } from './bots';
enlistAll(); const [code = 'football', N = '12', kind = 'newcomer'] = process.argv.slice(2), easy = kind === 'newcomer';
const P: Record<string, [string, string][]> = { football: [['kerry', 'dublin'], ['galway', 'armagh'], ['sligo', 'clare']], hurling: [['cork', 'limerick'], ['galway', 'tipperary'], ['antrim', 'kerry']], rules: [['ireland', 'australia'], ['australia', 'ireland']], afl: [['afl:geelong', 'afl:sydney'], ['afl:carlton', 'afl:richmond']] };
const nameOf = (a: number) => Object.entries(ACT).find(x => x[1] === a)![0], out: Record<string, number> = {}, lost: Record<string, number> = {}, took: number[] = [], off: number[] = [], far: number[] = [], more: number[] = []; let none = 0; let flips = 0, defend = 0, minutes = 0; const add = (o: Record<string, number>, k: string) => { o[k] = (o[k] ?? 0) + 1; };
for (let k = 0; k < +N; k++) {
  const [home, away] = P[code][k % P[code].length], m = startMatch({ code, home, away, seed: k + 1, halfSecs: 150, level: 'medium', human: [true, false], simple: [easy, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as unknown as Parameters<typeof startMatch>[0]), b = new Bot(kind as BotKind, 0, k + 9);
  let n = 0, was = { hand: false, shoot: false }, open: { p: number; t: number; act: number; btn: string; dir: number | null } | null = null, seen = 0, act = -1, flipT = 0;
  while (m.phase !== 'full' && n++ < 9e4) {
    const i = b.read(m), p = m.pl[m.hs[0].active], on = m.phase === 'play' && m.owner === p.id && p.side === 0; for (const btn of ['hand', 'shoot'] as const) if (i[btn] && !was[btn] && on && !open) open = { p: p.id, t: m.tick, act: p.act, btn, dir: Math.hypot(i.x, i.z) > .3 ? Math.atan2(i.z, i.x) : null }; was = { hand: i.hand, shoot: i.shoot };
    m.step([i, m.inputs[1]]); if (m.phase === 'break') m.resume(); if (m.phase === 'play') minutes += 1 / 3600;
    for (const e of m.evs) if (e.n > seen) { seen = e.n; if (open && e.p === open.p && (e.type === 'hand' || e.type === 'kick' || e.type === 'strike')) { add(out, 'done'); took.push((m.tick - open.t) / 60); if (open.btn === 'hand' && open.dir !== null && m.intended >= 0) { const q = m.pl[m.intended], w = m.pl[open.p]; let d = Math.atan2(q.z - w.z, q.x - w.x) - open.dir; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 57.3; off.push(d); far.push(m.dist(q, w)); let least = 180; for (let j = 0; j < m.n; j++) { const t = m.pl[j]; if (t === w || t.off > 0 || m.gk(t)) continue; const D = m.dist(t, w); if (D < 5 || D > 34) continue; const u = Math.atan2(t.z - w.z, t.x - w.x) - open.dir; least = Math.min(least, Math.abs(Math.atan2(Math.sin(u), Math.cos(u))) * 57.3); } more.push(d - least); if (least > 60) none++; } open = null; } }
    if (open && !easy && m.hs[0].kind) open.t = open.t; if (open && m.owner !== open.p && !m.pl[open.p].act) { add(out, 'lost the ball first'); open = null; } if (open && m.tick - open.t > (easy ? 50 : 110)) { add(out, 'nothing happened'); add(lost, `${open.btn} during ${nameOf(open.act)}`); open = null; }
    if (m.phase === 'play' && m.owner >= m.n) { defend++; if (act >= 0 && act !== m.hs[0].active && m.tick - flipT < 60) flips++; if (act !== m.hs[0].active) flipT = m.tick; } act = m.hs[0].active;
  }
}
const at = (L: number[], q: number) => { const s = [...L].sort((x, y) => x - y); return (s[Math.floor(s.length * q)] ?? 0).toFixed(2); };
console.log(code, kind, out, 'nothing came of:', lost); console.log(`from press to ball away: median ${at(took, .5)} s, slowest tenth ${at(took, .9)} s`); console.log(`a pass misses the way the stick points by: median ${at(off, .5)}°, a quarter over ${at(off, .75)}°, a tenth over ${at(off, .9)}°; distance ${at(far, .5)} m. Beyond the man nearest that way: median ${at(more, .5)}°, a quarter over ${at(more, .75)}°, a tenth over ${at(more, .9)}°. Nobody within 60° in ${none} of ${off.length}`); console.log(`given another man again within a second: ${(flips / minutes).toFixed(1)} times a minute`);
