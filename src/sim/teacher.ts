// Does a training drill as its card describes it, by pressing buttons only. "Show me" plays it on the screen, and the tests use it to prove that every drill can be passed.
import { Bot } from './bots'; import { Drill, type Spec } from './drills'; import { startMatch } from '../afl/match'; import { canShoot } from './human'; import type { MatchOpts } from './types'; import type { Match } from './match'; import { Rng } from './rng'; import { noInput, type Input } from './types';

/** `mis` is how far off the mark he lets go of the power bar. */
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
    // a real attack with all the buttons: an early hand pass, and then as any good player would
    case 'attack': { const j = bot.read(m); if (m.owner === h.active && d.t > .9 && d.t < 1.3) { j.hand = d.t < 1.1; j.kick = j.shoot = j.low = false; } return j; }
    // and with the two simple buttons and nothing else
    case 'e-score': {
      const S = m.set, own = m.owner >= 0 ? m.pl[m.owner] : null, me = m.pl[h.active]; if (S) { i.shoot = S.side === 0 && S.ready && tap(30); break; } const go = (x: number, z: number) => { const D = Math.hypot(x - me.x, z - me.z) || 1; i.x = (x - me.x) / D; i.z = (z - me.z) / D; };
      if (own === me) { let D = 99, z = 0; for (const o of m.pl.slice(m.n)) { const k = m.dist(o, me); if (o.x > me.x - 2 && k < D) { D = k; z = o.z; } } go(m.pitch.hl, 0); if (D < 6) i.z += (me.z > z ? .5 : -.5); if (m.hurl && d.t < 2.4) i.hand = d.t > 1.2 && tap(40); /* in hurling he is in range from the start, and would never show a pass */ else if (canShoot(m, me)) i.shoot = tap(20); else if (D < 4.5 && d.t > 1.5) i.hand = tap(30); }
      else { const b = own ?? m.ball; go(b.x + b.vx * .3, b.z + b.vz * .3); i.shoot = !!own && own.side === 1 && m.dist(me, own) < 1.6 && tap(20); } break;
    }
    default: return bot.read(m);
  } void r; return i;
}
/** Somebody who knows how, for one go at the drill in this match. */
export function teacher(d: Drill, seed: number) { const r = new Rng(seed), bot = new Bot('decent', 0, seed); return { read: (_m: Match): Input => press(d, 0, r, bot) }; }
/** A kick-off number for which he does it right at the first go. A teacher who misses teaches nothing, so he tries it out of sight first. */
export function rehearse(o: Omit<MatchOpts, 'human'>, s: Spec, pitch?: MatchOpts['pitch'] | null): number {
  let first = -1; for (let k = 0; k < 14; k++) { const m = startMatch({ ...o, seed: o.seed + k, human: [true, false], ...(pitch ? { pitch } : {}) }), d = m.drill = new Drill(m, s), T = teacher(d, 5); let t = 0, passed = false, shot = false; while (!d.log.length && t++ < 1500) { const i = T.read(m); if (i.hand) passed = true; if (i.shoot && m.owner === m.hs[0].active) shot = true; m.step([i, noInput()]); } if (d.hits) { if (s.id !== 'e-score' && s.id !== 'attack' || passed && shot && t < 840 && !/behind/.test(d.msg)) return o.seed + k; if (first < 0) first = o.seed + k; /* a score with a pass in it shows more */ } } return first < 0 ? o.seed : first;
}
