// Someone doing the training drills as the card describes them, by pressing buttons only. Shows that every drill can be passed, and how hard it is. Usage: tsx tools/pupil.ts [football|hurling] [goes at each] [slip]
import { startMatch } from '../src/afl/match'; import { Drill, drillsFor, type Spec } from '../src/sim/drills'; import { Rng } from '../src/sim/rng'; import { noInput, type Input } from '../src/sim/types';
import { Bot } from './bots';
import { enlistAll } from '../src/game/custom';
import type { Code } from '../src/data/teams';
enlistAll();
export const drillMatch = (code: Code, seed: number, home = code === 'rules' ? 'ireland' : code === 'afl' ? 'afl:geelong' : 'cork', away = code === 'rules' ? 'australia' : code === 'afl' ? 'afl:sydney' : 'clare') => startMatch({ code, home, away, seed, halfSecs: 600, level: 'medium', human: [true, false], wind: { x: .5, z: .4 }, wet: 0, extraTime: false, hawkeye: false, practice: true });
/** `slip` is how far off the ideal this person lets go of the button; 0 never errs. */
export function attempt(s: Spec, code: Code, seed: number, slip = .06, kind: 'pupil' | 'still' | 'masher' = 'pupil') {
  const m = drillMatch(code, seed); if (s.easy) { m.o.simple = [true, false]; m.o.level = 'easy'; } const d = m.drill = new Drill(m, s), r = new Rng(seed + 77), bot = new Bot(kind === 'pupil' ? 'decent' : kind, 0, seed); let mis = 0, t = 0, key = -1; const notes: string[] = [];
  while (d.state !== 'done' && t++ < 60 * 400) { if (d.i !== key) { key = d.i; mis = r.normal(slip); } const was = d.log.length; m.step([kind === 'pupil' ? press(d, mis, r, bot) : bot.read(m), noInput()]); if (d.log.length > was) notes.push((d.ok ? '+ ' : '- ') + d.msg); }
  return { passed: d.passed, hits: d.hits, tries: d.log.length, secs: t / 60, notes, stuck: d.state !== 'done' };
}
export function press(d: Drill, mis: number, r: Rng, bot: Bot): Input {
  const m = d.m, i = noInput(), h = m.hs[0], p = d.me, to = (x: number, z: number) => { const D = Math.hypot(x - p.x, z - p.z) || 1; i.x = (x - p.x) / D; i.z = (z - p.z) / D; return D; }, tap = (n = 12) => m.tick % n < 4; if (d.state !== 'live') return i; const T = d.want >= 0 ? m.pl[d.want] : null, f = d.foe >= 0 ? m.pl[d.foe] : null;
  const shoot = (k: 'shoot' | 'low') => { i[k] = h.kind ? h.charge < (k === 'low' ? .6 : h.ideal + mis) : m.tick % 10 > 5; };
  switch (d.s.id) {
    case 'e-run': { const M = d.marks[d.n]; if (M) to(M.x, M.z); break; }
    case 'e-pass': to(T!.x, T!.z); i.hand = d.t > .5 && tap(); break;
    case 'e-shoot': i.shoot = d.t > .5 && tap(); break;
    case 'e-tackle': i.shoot = to(f!.x, f!.z) < 1.6 && tap(20); break;
    case 'run': { const M = d.marks[d.n]; if (M) to(M.x, M.z); i.sprint = true; break; }
    case 'solo': to(d.marks[0].x, d.marks[0].z); i.act = p.hold > 1.2; break;
    case 'bounce': to(d.marks[0].x, d.marks[0].z); i.sprint = true; i.act = p.hold > 10; break;
    case 'setshot': if (m.set?.ready && d.t > .3) shoot('shoot'); break;
    case 'running': i.x = .4; if (d.t > .3) shoot('shoot'); break;
    case 'snap': i.x = .3; if (d.t > .3) { i.low = h.kind ? h.charge < h.ideal + mis : m.tick % 10 > 5; } break;
    case 'ruck': i.x = -.6; i.z = d.i % 2 ? .8 : -.8; i.act = m.contest && m.ball.vy < 0 && m.ball.y < 5.2 + mis * 6; break;
    case 'hand': to(T!.x, T!.z); i.hand = d.t > .5 && tap(); break;
    case 'quick': to(T!.x, T!.z); if (m.owner !== p.id && Math.hypot(m.ball.x - p.x, m.ball.z - p.z) > 5 + mis * 8) { i.x = i.z = 0; } else i.hand = tap(); break;
    case 'pull': { const b = m.ball; to(b.x + b.vx * .2, b.z + b.vz * .2); i.low = Math.hypot(b.x - p.x, b.z - p.z) < 5; break; }
    case 'mark': case 'kick': { const D = to(T!.x, T!.z); if (d.t > .4) i.kick = h.kind ? h.charge < (D - 14) / 38 + mis : m.owner === p.id && m.tick % 10 > 5; break; }
    case 'point': i.x = .4; if (d.t > .3) shoot('shoot'); break;
    case 'two': case 'free': case 'cut': if (d.t > .3) shoot('shoot'); break;
    case 'pen': i.z = d.i % 2 ? .9 : -.9; if (m.set?.ready) shoot('shoot'); break;
    case 'goal': if (m.owner === p.id) { if (m.gd(0, p.x, p.z) > 13 && !h.kind) { to(m.pitch.hl - 8, 0); i.sprint = true; } else { i.z = m.pl[m.n].z > p.z * .4 ? -.9 : .9; shoot('low'); } } break;
    case 'save': i.z = f!.act && f!.t > (d.h ? .1 : .9) ? Math.sign(Math.sin(f!.face)) : 0; break;
    case 'dive': i.shoot = (f!.act > 0 && f!.t > .22 + Math.abs(mis) * 2 || !!m.shot) && tap(20); break;
    case 'catch': { const b = m.ball, L = m.path.find(q => q.y < 2.6 && q.t > .05 && b.vy < 6); if (L) { const D = to(L.x - p.vx * .25, L.z - p.vz * .25), k = Math.min(1, D / 1.6); i.x *= k; i.z *= k; } const fall = b.vy < 0 ? (b.y - 2.7) / -b.vy : 9; i.act = fall < .28 && fall > 0; break; }
    case 'tackle': { const D = to(f!.x - 1, f!.z); i.sprint = D > 4; if (m.dist(p, f!) < 1.3) i.shoot = f!.carry > 0 && tap(20); break; }
    case 'wrap': { const D = to(f!.x - .6, f!.z); i.sprint = D > 4; i.shoot = m.dist(p, f!) < 1.2 && tap(30); break; }
    case 'held': i.x = i.z = 0; if (m.held) { to(T!.x, T!.z); i.hand = m.held.t > .3 && tap(); } break;
    case 'step': { const D = m.dist(p, f!); i.sprint = true; to(d.marks[0].x, d.marks[0].z); if (p.x < f!.x && D < 2.4 && !d.n) { i.x = .35; i.z = p.z > 0 ? -.94 : .94; } break; }
    case 'shoulder': { const s = Math.sign(p.z - f!.z || 1); to(f!.x + f!.vx * .3, f!.z + s * .6); i.sprint = true; i.low = m.dist(p, f!) < 1.25 && Math.abs(p.x - f!.x) < .5 && tap(20); break; }
    case 'block': { const D = to(f!.x - 1.05 + (f!.act ? 0 : f!.vx * .15), f!.z); if (D < .2) i.x = i.z = 0; i.sprint = D > 3; i.act = f!.act > 0 && f!.t > .14 && tap(8); break; }
    case 'go': i.x = 1; i.sprint = d.t > .3; if (d.n) to(d.marks[0].x, d.marks[0].z); break;
    case 'out': { if (m.set?.ready) { let q = null, best = 0; for (const a of m.pl.slice(m.afl ? 0 : 1, m.n)) { if (a.id === m.set.taker) continue; let o = 9; for (const b of m.pl.slice(m.n)) o = Math.min(o, m.dist(a, b)); const D = m.dist(a, m.ball), v = D > 20 && D < 50 ? o : 0; if (v > best) { best = v; q = a; } } if (q) { i.x = q.x - m.set.x; i.z = q.z - m.set.z; } i.kick = m.set.t > 3 && tap(40); } break; }
    default: return bot.read(m);
  } void r; return i;
}
if (typeof process !== 'undefined' && process.argv[1]?.endsWith('pupil.ts')) { const [code = 'football', n = '6', slip = '.06'] = process.argv.slice(2), only = process.argv[5]; for (const s of drillsFor(code as Code)) { if (only && !only.split(',').includes(s.id)) continue; const R = [...Array(+n)].map((_, k) => attempt(s, code as Code, k * 13 + 1, +slip)), I = [...Array(2)].map((_, k) => attempt(s, code as Code, k * 13 + 1, 0, 'still')); const N = new Map<string, number>(); for (const q of R) for (const x of q.notes) N.set(x, (N.get(x) ?? 0) + 1); console.log(`${s.id.padEnd(9)} passed ${R.filter(q => q.passed).length}/${n}  tries good ${R.reduce((a, q) => a + q.hits, 0)}/${R.reduce((a, q) => a + q.tries, 0)}  ${(R.reduce((a, q) => a + q.secs, 0) / +n).toFixed(0)}s ${R.some(q => q.stuck) ? 'STUCK' : ''} still passes ${I.filter(q => q.passed).length}/2`); for (const [k, v] of [...N].sort((a, b) => b[1] - a[1]).slice(0, 4)) console.log('     ', v, k); } }
