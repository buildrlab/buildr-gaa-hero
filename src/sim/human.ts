// Turning buttons into football. One human controls one player at a time; the other fourteen think for themselves.
import { bestTarget, lane, roomOf, setPass } from './brain';
import type { Match } from './match';
import { outsideArc } from './pitch';
import { angDiff, clamp } from './rng';
import { ACT, noInput, type Input, type Pl, type SetPiece, type Side } from './types';

export interface HumanState { active: number; prev: Input; charge: number; kind: '' | 'shoot' | 'low' | 'kick'; ideal: number; aim: number; /** How long he has stood there with the ball and nobody touching the stick. */ rest: number; fresh: boolean; lock: number; press: number; judged: number; judgedT: number; two: boolean; target: number; /** Which way the stick pointed when the man in the ring was picked. */ ring: number | null; picked: boolean; since: number; /** The direction still held from the pass that is on its way. */ held: number | null; /** A button pressed just before the ball arrives, kept until it is in the hands. */ early: '' | 'hand' | 'shoot' | 'low' | 'kick'; earlyT: number; /** Where the stick pointed when he pressed it while landing. */ way: number | null; /** What the last tackle was like: 1 too far away, 2 the ball was safe in his hands, 3 good timing, 4 perfect, 5 he was sidestepped, 6 well timed but the man held on. */ tackle: number; tackleT: number; /** Simple controls: the man a pass would go to is marked before the button is pressed. */ hint: boolean; /** How many shots he let go too soon and too late in this match, for the advice at the breaks. */ off: [number, number]; /** After a sidestep on the button he keeps going that way for a stride: how long, and which way. */ cut: number; cutA: number; /** Simple controls: a tackle asked for, waiting for the ball to leave his hands. */ wantT: number }
export const newHuman = (): HumanState => ({ active: 7, prev: noInput(), charge: 0, kind: '', ideal: 0, aim: 0, rest: 0, fresh: true, lock: 0, press: 0, judged: 0, judgedT: 0, two: false, target: -1, ring: null, picked: false, since: 0, held: null, early: '', earlyT: 0, way: null, tackle: 0, tackleT: 0, hint: false, wantT: 0, off: [0, 0], cut: 0, cutA: 0 });
const CHARGE = 1.05; // seconds from nothing to a full swing

/** Two buttons instead of six. He sprints when the stick is pushed all the way, as long as he has the legs for it. */
function simplify(m: Match, h: HumanState, i: Input): Input {
  const p = m.pl[h.active]; return { ...i, hand: i.hand || i.kick || i.act, kick: false, act: false, shoot: i.shoot || i.low, low: false, sprint: i.sprint || (Math.hypot(i.x, i.z) > .8 && p.stam > .22) };
}
/** The best man to give it to: where the stick points, or with no direction held, whoever is free and nearest to goal. */
export function easyPass(m: Match, p: Pl, x: number, z: number, push: number): Pl | null {
  // The ring holds still while the stick does, so that the ball goes to the man he saw in it. Point somewhere else and it gives way at once.
  const h = m.hs[p.side], a = Math.atan2(z, x), way = push > .2 ? a : null, steady = h.ring === null || way === null ? h.ring === way : Math.abs(angDiff(way, h.ring)) < .35; if (!steady) h.ring = way; const far = Math.min(m.afl ? 47 : 40, (m.afl ? m.reach(p) : m.range(p)) * .9), up = m.afl ? .05 : .02 /* an Aussie rules ground is long: the pass that gains ground first */; let best: Pl | null = null, bv = -9, any: Pl | null = null, av = -9; // `any` is for when nobody is that way
  for (let k = p.side * m.n; k < (p.side + 1) * m.n; k++) {
    const q = m.pl[k]; if (q === p || q.off > 0 || q.act === ACT.fall || (m.gk(q) && !m.hurl)) continue; const D = m.dist(p, q); if (D < 4 || D > far) continue;
    const c = Math.cos(angDiff(Math.atan2(q.z + q.vz * .4 - p.z, q.x + q.vx * .4 - p.x), a)); if (push > .2 && c < .25) { if (D < 24 && lane(m, p, q, D > 21) > .5) { const u = c - D * .02; if (u > av) { av = u; any = q; } } continue; }
    const v = lane(m, p, q, D > 21) * 2.2 + Math.min(6, roomOf(m, q)) * .12 + (q.x - p.x) * m.dir[p.side] * up - D * .014 + (push > .2 ? c * 3 : 0) + (q.id === m.hs[p.side].target ? steady ? 1 : .25 : 0); if (v > bv) { bv = v; best = q; }
  } return best ?? any;
}
/** How true a one-press shot is: always short of what good timing gives with the full controls, and less forgiving on the harder levels. */
const plain = (m: Match) => ({ easy: .55, medium: .75, hard: .95, advanced: 1.1 })[m.o.level] + (m.hurl ? { easy: .2, medium: .2, hard: .5, advanced: .5 }[m.o.level] : 0);
/** How much of the better line he is given off the ball. Hurling needs less help than football, because the ball does the running. */
const guide = (m: Match) => (m.hurl ? { easy: .8, medium: .74, hard: .62, advanced: .5 }[m.o.level] : 1);
/** Simple controls: near enough for the button to be a shot. Any further out it is a long ball, and the button says which. */
export const canShoot = (m: Match, p: Pl) => m.gd(p.side, p.x, p.z) <= (m.hurl ? Math.min(54, scoringRange(m, p) * .78) : scoringRange(m, p) * (m.afl || m.ir ? .88 : 1));
/** On the ball with simple controls. Press once to pass or shoot; there is no power to judge. */
function simpleBall(m: Match, s: Side, h: HumanState, p: Pl, pass: boolean, shoot: boolean, ix: number, iz: number, push: number) {
  const q = easyPass(m, p, ix, iz, push); h.kind = ''; h.charge = 0; h.target = q ? q.id : -1; h.hint = !!q; if (m.busy(p)) return;
  if (pass) { h.early = ''; if (q) { if (m.dist(p, q) < (m.hurl ? 21 : m.law.handFar + .5)) m.handpass(p, q); else m.kickpass(p, q); } return; }
  if (!shoot) return; h.early = ''; const d = m.gd(s, p.x, p.z), u = Math.abs(Math.atan2(p.z, m.pitch.hl - p.x * m.dir[s]));
  if (!canShoot(m, p)) { const g = m.dir[s] * m.pitch.hl, R = Math.min(m.reach(p) * .9, d - 15), x = p.x + (g - p.x) / d * R, z = p.z - p.z / d * R; let to: Pl | null = null, near = 13; // too far out to score: a long ball in, dropping in front of the goal and not over the end line
    let most = 4.5; for (let k = s * m.n; k < (s + 1) * m.n; k++) { const f = m.pl[k], D = m.dist(p, f), up = d - m.gd(s, f.x, f.z), room = roomOf(m, f); if (f === p || f.off > 0 || m.gk(f) || f.act === ACT.fall || D < 16 || D > R + 4 || up < 10 || room < 2) continue; const v = Math.min(room, 8) * 1.2 + up * .035 + lane(m, p, f, true) * 5; if (v > most) { most = v; to = f; } } // the free man furthest up the field
    if (to) { m.kickpass(p, to); return; } // nobody free: in on top of the goal with it
    for (let k = s * m.n; k < (s + 1) * m.n; k++) { const f = m.pl[k]; if (f === p || f.off > 0 || m.gk(f) || f.act === ACT.fall) continue; const D = Math.hypot(f.x - x, f.z - z) - Math.min(5, roomOf(m, f)); if (D < near && m.dist(p, f) > 18) { near = D; to = f; } } // and towards one of his own, if anybody is there
    m.kickpass(p, to, x, z); return; }
  const k = m.pl[(1 - s) * m.n]; if (!m.afl && d < (m.hurl ? 19 : 14) && u < 1) { m.shootLow(p, Math.abs(iz) > .5 ? Math.sign(iz) * .8 : k.z > p.z * .2 ? -.8 : .8, .7); return; }
  if (m.afl && (u > .85 || m.pressure(p) > .6)) { m.shootLow(p, 0, 1, plain(m)); return; } // a man on him, or a tight angle: round the body
  m.shoot(p, { mis: plain(m), pow: 1, aim: 0 });
}
export function humanControl(m: Match, s: Side, i: Input, dt: number) {
  const easy = !!m.o.simple?.[s], aid = m.aided(s); if (easy) i = simplify(m, m.hs[s], i); m.hs[s].hint = false;
  const h = m.hs[s], pr = h.prev, down = (k: keyof Input) => !!i[k] && !pr[k], up = (k: keyof Input) => !i[k] && !!pr[k]; h.lock -= dt; h.judgedT -= dt; h.tackleT -= dt; if (!(h.early && m.owner === h.active && m.busy(m.pl[h.active])) /* still landing from the catch */ && (h.earlyT -= dt) < 0 && !(h.early && h.early !== 'hand' && i[h.early])) h.early = ''; if (!i.sprint) h.fresh = true;
  const mag = Math.hypot(i.x, i.z), ix = mag > 1 ? i.x / mag : i.x, iz = mag > 1 ? i.z / mag : i.z, push = Math.min(1, mag);
  // in a ruck every press is a pull at the ball, whichever button it is
  if (m.ruck && m.inRuck(s).some(q => q.id === h.active)) { if (down('hand') || down('kick') || down('shoot') || down('low') || down('act')) m.ruck.taps[s]++; h.charge = 0; h.kind = ''; h.early = ''; h.lock = .3; const p = m.pl[h.active]; p.mx = m.ruck.x - p.x; p.mz = m.ruck.z - p.z; p.spd = Math.hypot(p.mx, p.mz) > 1 ? 1.5 : 0; h.prev = { ...i }; return; }
  // who am I? In a career, always the same man; otherwise whoever matters most
  const own = m.owner >= 0 ? m.pl[m.owner] : null, H = m.drill?.s.id === 'dive' && s === 0 ? 0 : m.hero(s); if (H >= 0) { h.active = H; if (down('hand') && own && own.side === s && own.id !== H) m.call = { p: H, t: 2.4 }; } else if (own && own.side === s) h.active = own.id; else if (m.set && m.set.side === s) h.active = m.set.taker; else if (m.intended >= 0 && m.pl[m.intended].side === s) h.active = m.intended; else if (m.phase === 'play' || m.phase === 'set') { const cur = m.pl[h.active], near = nearest(m, s); if (down('hand')) { h.active = nearest(m, s, h.active).id; h.lock = 1.2; } else if (cur.off > 0 || cur.side !== s || cur.act === ACT.fall || (h.lock <= 0 && near !== cur && danger(m, near) + 4 < danger(m, cur))) { h.active = near.id; h.lock = .5; } }
  if ((H < 0 || H === s * m.n) && ((m.set?.type === 'penalty' && m.set.side !== s) || (m.shot?.set === 'penalty' && m.shot.side !== s))) { h.active = s * m.n; h.kind = ''; h.prev = { ...i }; return; } // facing a penalty: only the dive is yours
  if (m.phase !== 'play') h.early = ''; /* the whistle ends whatever he had in mind */ const p = m.pl[h.active]; if (p.off > 0) { h.prev = { ...i }; return; } const S = m.set && m.set.side === s && m.phase === 'set' && (H < 0 || m.set.taker === H) ? m.set : null;
  if (S) { setPiece(m, s, h, p, i, down, up, ix, iz, dt); h.prev = { ...i }; return; }
  if (m.phase !== 'play') { h.charge = 0; h.kind = ''; h.prev = { ...i }; if (m.go?.p === p.id) { p.mx = ix; p.mz = iz; p.spd = push * 3; } else if (H >= 0 && push > .12 && (m.phase === 'set' || m.phase === 'dead')) { p.mx = ix; p.mz = iz; p.spd = m.top(p) * (i.sprint ? 1 : .74) * push; } return; }
  const has = m.owner === p.id, chasing = !has && m.owner < 0;
  // A career goalkeeper: a button throws him at a low shot, and the stick takes him off his line without letting him wander away from his goal.
  const minds = H >= 0 && m.gk(p) && !has, brain = { mx: p.mx, mz: p.mz, spd: p.spd };
  // He may guess: a press while the man is still drawing back his foot or his hurley counts from the moment the ball is struck.
  const dives = minds && (down('shoot') || down('act') || down('low') || down('hand')), winds = minds && own && own.side !== s && m.gd(own.side, own.x, own.z) < 34 && own.arg?.kind === 'low'; if (minds) h.wantT -= dt;
  if (dives && winds) { h.wantT = .5; h.prev = { ...i }; return; }
  if (minds && m.shot?.low && m.shot.side !== s && (dives || h.wantT > 0)) { h.wantT = 0; if (!m.busy(p) || p.act === ACT.dive && p.t < 0) { const b = m.ball, T = Math.abs((p.x - b.x) / (b.vx || 1)); m.start(p, ACT.dive, { x: 0, y: 0, z: 0, kind: 'own', dir: Math.abs(iz) > .4 ? Math.sign(iz) : Math.sign(b.z + b.vz * T - p.z) || 1 }); p.t = -Math.max(0, T - .4); /* called early, he sets himself and springs as the ball reaches him */ } h.prev = { ...i }; return; }
  // running: full control, with a nudge onto a loose ball so that catches feel fair
  const top = m.top(p), run = i.sprint ? top : top * .74;
  // A long ball: the steer leans towards where it will come down, unless you clearly run the other way.
  const drop = chasing && h.active === m.intended && m.flight < 4 && m.ball.y > 2.2 ? m.path.find(q => q.y < 2.3 && q.t > .12) : undefined;
  // Holding the way you passed must not send the receiver running off with his back to the ball: until the stick changes, he goes to meet it himself.
  if (has) h.held = push > .2 ? Math.atan2(iz, ix) : null; else if (h.held !== null && (h.active !== m.intended || push < .2 || Math.abs(angDiff(Math.atan2(iz, ix), h.held)) > .5)) h.held = null; const meet = chasing && (((aid || m.o.level === 'medium' && !m.drill) && h.active === m.intended) || h.held !== null || (h.early === 'hand' && h.active === m.intended));
  // Simple controls: the man already knows where he would go by himself. If the stick points roughly that way, he takes the better line.
  const line = aid && push > .12 && (p.mx || p.mz) ? angDiff(Math.atan2(p.mz, p.mx), Math.atan2(iz, ix)) : 9, helped = Math.abs(line) < (has ? 1 : 1.3);
  // Asked to, he runs with the ball by himself until the stick is pushed. On easy he does it anyway after a moment, because nobody gains by standing there.
  h.rest = has && push < .12 && !m.busy(p) ? h.rest + dt : has && push < .12 ? h.rest : 0; const alone = easy && !m.drill && push < .12 && !(has && m.gk(p)) /* a goalkeeper stays by his goal */ && (!!m.o.runs?.[s] || has && m.o.level === 'easy' && h.rest > 1.5);
  if (meet || alone && (has || H >= 0)) { /* the brain has already sent him */ } else if (helped) { const a = Math.atan2(iz, ix) + line * (has ? (easy ? .6 : .45) : guide(m)); p.mx = Math.cos(a); p.mz = Math.sin(a); p.spd = has ? run * push : Math.max(Math.min(p.spd, top), D2(m, p) < 2.5 ? 0 : run * push); } else if (push > .12) { let x = ix, z = iz; if (drop) { const D = Math.hypot(drop.x - p.x, drop.z - p.z), a = (drop.x - p.x) / (D || 1), b = (drop.z - p.z) / (D || 1), k = a * ix + b * iz > -.85 ? clamp(D / 2, 0, .72) : 0; x = x * (1 - k) + a * k; z = z * (1 - k) + b * k; } else if (chasing && m.path.length && m.flight > .1) { const B = m.ball, D = Math.hypot(B.x - p.x, B.z - p.z), k = clamp(1 - D / 9, 0, .55); if (B.y < 3.2 && D > .3) { const a = (B.x + B.vx * .2 - p.x) / D, b = (B.z + B.vz * .2 - p.z) / D; if (a * ix + b * iz > .1) { x = x * (1 - k) + a * k; z = z * (1 - k) + b * k; } } } const n = Math.hypot(x, z) || 1; p.mx = x / n; p.mz = z / n; p.spd = run * push; } else if (!has && (easy && H < 0 || minds)) { /* with the stick let go he does the sensible thing himself */ } else if (has || (H < 0 && !(chasing && h.active === m.intended))) { p.mx = p.mz = 0; p.spd = 0; }
  if (minds && push > .12 && !meet) { const d = m.dir[s], out = p.x * d + m.pitch.hl, ours = own?.side === s, near = !ours && m.dist(p, { x: m.ball.x, z: m.ball.z } as Pl) < 10 && out < 24, lim = ours ? m.foot ? easy ? 36 : m.pitch.hl - 4 /* going up the field with the ball is for people who know the way back */ : 30 : near ? 26 : 11; if (out > lim || !ours && !near && Math.abs(p.z) > 8) Object.assign(p, brain); }
  p.look = own && own.side !== s && m.dist(p, own) < 7 && !i.sprint ? Math.atan2(own.z - p.z, own.x - p.x) : push > .12 && !meet ? null : Math.atan2(m.ball.z - p.z, m.ball.x - p.x); if (has) { p.look = push > .12 ? null : p.face; p.think = 1; }
  if (!has && h.active === m.intended) for (const k of ['hand', 'kick', 'low', 'shoot'] as const) if (down(k) && (k !== 'shoot' || m.ball.y < 1.9 || easy && !m.flightKick)) { h.early = k; h.earlyT = easy ? 4 /* his button says Pass or Shoot all the while it is on its way to him */ : .6; h.way = null; }
  if (easy && h.early && !has && h.active !== m.intended) h.early = '';
  if (has && m.busy(p) && LANDING.has(p.act)) for (const k of ['hand', 'kick', 'low', 'shoot'] as const) if (down(k)) { h.early = k; h.earlyT = .6; h.way = push > .2 ? Math.atan2(iz, ix) : null; } // pressed while he is still coming down with it: he does it as soon as his feet are under him
  const ready = has && !m.busy(p), first = (k: 'hand' | 'shoot' | 'low' | 'kick') => ready && h.early === k && (k === 'hand' || easy || !!i[k]);
  // The pass goes the way he pointed when he pressed, not the way he happens to be running by the time he lands.
  const meant = typeof h.way === 'number' && first('hand') && !down('hand'), px = meant ? Math.cos(h.way as number) : ix, pz = meant ? Math.sin(h.way as number) : iz, pp = meant ? 1 : push;
  if (has && easy) { simpleBall(m, s, h, p, down('hand') || first('hand'), down('shoot') || first('shoot'), px, pz, pp); return finish(h, i); }
  if (!has) { h.target = -1; h.cut = 0; }
  if (has) {
    if (!h.kind && !m.busy(p)) { for (const k of ['shoot', 'low', 'kick'] as const) if (!h.kind && (down(k) || first(k))) { start(h, k); h.early = ''; } }
    if (h.kind) charge(m, h, p, i, up, ix, iz, dt); else if (ready && (down('hand') || first('hand'))) { h.early = ''; const far = m.hurl ? 23 : m.law.handFar + 1 /* and 3 more in the choice: any further and the pass is refused */, q = passTo(m, p, px, pz, pp, 5, far) ?? aimed(m, p, px, pz, pp, 5, far, -1, -1.01) /* nobody ahead: back to the man on his shoulder */; if (q) m.handpass(p, q); } if (down('act')) { const w = m.o.manualSolo && !p.carry ? null : m.dodge(p, ix, iz); if (w === null) m.solo(p); else { h.cut = .35; h.cutA = w; } }
    if (h.cut > 0) { h.cut -= dt; if (!m.busy(p)) { p.mx = Math.cos(h.cutA); p.mz = Math.sin(h.cutA); p.spd = m.top(p); } } return finish(h, i);
  }
  h.kind = ''; h.charge = 0;
  if (own && own.side !== s) { // defending
    if (aid) { if (down('shoot')) h.wantT = h.wantT > 0 && m.dist(p, own) < 1.5 ? .3 /* asked twice: now, then */ : m.dist(p, own) < 5 ? 1.1 : .55; if (h.wantT > 0 && !m.busy(p)) { h.wantT -= dt; const D = m.dist(p, own); if (D > 1.1 && D < 6) { const t = Math.min(.5, D / 9), x = own.x + own.vx * t - p.x, z = own.z + own.vz * t - p.z, L = Math.hypot(x, z) || 1; p.mx = x / L; p.mz = z / L; p.spd = top; } /* he closes in for it by himself */ const away = !own.hit && (own.act === ACT.shoot || own.act === ACT.low || own.act === ACT.kick || own.act === ACT.strike); /* he is about to let it go, so there is no time to wait */ if (m.dist(p, own) < (away ? 1.9 : 1.5) && (away || own.carry || h.wantT < .35 || h.wantT < .95 && m.dist(p, own) > 1.05 && (own.vx - p.vx) * (own.x - p.x) + (own.vz - p.vz) * (own.z - p.z) > .3 /* he waits for the ball to show, but not until the man is gone */) && (m.busy(own) ? m.block(p) : m.tackle(p))) h.wantT = 0; else if (h.wantT <= .1 && m.dist(p, own) < 2.4 && m.tackle(p)) h.wantT = 0 /* the man is getting away: a last lunge, which now and then gets there */; /* off balance, he keeps it in mind */ } } else if (down('shoot')) m.tackle(p);
    if (down('low')) m.shoulder(p); if (down('act')) { if (m.busy(own) && m.dist(p, own) < 2.4) m.block(p); else m.jump(p); } h.press = i.kick && H < 0 ? 1 : 0; if (i.kick && H < 0) { const q = nearest(m, s, p.id); const D = m.dist(q, own); q.mx = (own.x - q.x) / (D || 1); q.mz = (own.z - q.z) / (D || 1); q.spd = m.top(q); if (D < 1.4 && own.carry) m.tackle(q); }
  } else if (chasing) { if (down('act') || (down('shoot') && h.early !== 'shoot')) m.jump(p); }
  finish(h, i);
}
const LANDING = new Set<number>([ACT.jump, ACT.pickup, ACT.dive, ACT.tackle, ACT.shoulder, ACT.block]);
/** How far he is from the ball. */
const D2 = (m: Match, p: Pl) => Math.hypot(m.ball.x - p.x, m.ball.z - p.z);
const finish = (h: HumanState, i: Input) => { h.prev = { ...i }; };
const start = (h: HumanState, k: 'shoot' | 'low' | 'kick') => { h.kind = k; h.charge = 0; h.aim = 0; };
const danger = (m: Match, p: Pl) => { const b = m.owner >= 0 ? m.pl[m.owner] : m.ball; const D = Math.hypot(p.x - b.x, p.z - b.z), s = p.side, behind = m.owner >= 0 && m.gd((1 - s) as Side, p.x, p.z) > m.gd((1 - s) as Side, b.x, b.z) ? 4 : 0; return D + behind; };
function nearest(m: Match, s: Side, not = -1) { let b = m.pl[s * m.n + 5], v = 1e9; for (let k = s * m.n + 1; k < (s + 1) * m.n; k++) { const p = m.pl[k]; if (p.off > 0 || p.id === not || p.act === ACT.fall) continue; const d = danger(m, p); if (d < v) { v = d; b = p; } } return b; }
/** The teammate the stick is pointing at. With no direction held, the player faces the choice for you. When nobody is there, it is the man nearest that way: a ball kicked to nobody is a ball given away. */
export function passTo(m: Match, p: Pl, x: number, z: number, push: number, near: number, far: number, want = -1): Pl | null {
  return aimed(m, p, x, z, push, near, far, want, .35) ?? aimed(m, p, x, z, push, near, far, want, -.35);
}
function aimed(m: Match, p: Pl, x: number, z: number, push: number, near: number, far: number, want: number, cone: number): Pl | null {
  const a = push > .2 ? Math.atan2(z, x) : p.face; let best: Pl | null = null, bv = -9; for (let k = p.side * m.n; k < (p.side + 1) * m.n; k++) { const q = m.pl[k]; if (q === p || q.off > 0 || q.act === ACT.fall || (m.gk(q) && !m.hurl)) continue; const D = m.dist(p, q); if (D > far + 3 || D < 2) continue; const c = Math.cos(angDiff(Math.atan2(q.z + q.vz * .4 - p.z, q.x + q.vx * .4 - p.x), a)); if (c < cone) continue; let open = 6; for (const o of m.pl) if (o.side !== p.side && o.off <= 0) open = Math.min(open, m.dist(o, q)); const v = c * 3.2 - Math.abs(D - (want > 0 ? want : (near + far) / 2.6)) * (want > 0 ? .05 : .035) + open * .07; if (v > bv) { bv = v; best = q; } } return best;
}
/** From how far out he can score just now: a little further off the ground than on the run. */
const scoringRange = (m: Match, p: Pl) => m.range(p, m.set?.taker === p.id);
/** How far off the mark he let go. On easy the power bar forgives nearly half of it, but not in training, where it is what you are there to learn. */
export const offBy = (m: Match, miss: number) => (m.drill ? miss : m.o.level === 'easy' ? miss * .55 : m.o.level === 'medium' ? miss * .8 : miss);
/** How long the button should be held for this distance: shown as the marked band on the power bar. */
export const idealFor = (m: Match, p: Pl, d: number) => clamp(.3 + .58 * d / scoringRange(m, p), .34, .95);
function judge(h: HumanState, miss: number) { h.judged = Math.abs(miss) < .055 ? 2 : Math.abs(miss) < .13 ? 1 : miss < 0 ? -1 : -2; h.judgedT = 1.1; if (h.judged < 0) h.off[h.judged === -1 ? 0 : 1]++; }
/** Mis-hit the power and the shot loses its line, and if you were short, its legs. */
const penalty = (miss: number) => ({ mis: Math.abs(miss) < .055 ? .42 : .72 + Math.abs(miss) * 4.2, pow: miss < -.1 ? 1 + (miss + .06) * .75 : miss > .16 ? 1.05 : 1 });
function charge(m: Match, h: HumanState, p: Pl, i: Input, up: (k: keyof Input) => boolean, ix: number, iz: number, dt: number) {
  h.charge += dt / CHARGE; const seen = Math.max(0, h.charge - m.delay[p.side] / CHARGE), d = m.gd(p.side, p.x, p.z), key = h.kind as 'shoot' | 'low' | 'kick'; h.ideal = h.kind === 'kick' ? 0 : idealFor(m, p, d); h.two = m.foot && outsideArc(m.pitch, p.x, p.z, m.dir[p.side]); const side = lateral(m, p, ix, iz);
  if (h.kind === 'kick') { const want = 14 + clamp(h.charge, 0, 1) * 38; const q = passTo(m, p, ix, iz, Math.hypot(ix, iz), 12, 52, want); h.target = q ? q.id : -1; }
  if (!up(key) && seen < 1.12) return; const c = Math.min(1, seen); if (h.kind === 'kick') { const want = 14 + c * 38, q = passTo(m, p, ix, iz, Math.hypot(ix, iz), 12, 52, want); if (q) m.kickpass(p, q); else { const a = Math.hypot(ix, iz) > .2 ? Math.atan2(iz, ix) : p.face; m.kickpass(p, null, p.x + Math.cos(a) * want, p.z + Math.sin(a) * want); } }
  else if (h.kind === 'shoot') { if (d > scoringRange(m, p) * 1.1) { const g = m.dir[p.side] * m.pitch.hl, D = d; m.kickpass(p, null, p.x + (g - p.x) / D * m.reach(p) * .9, p.z - p.z / D * m.reach(p) * .9); } else if (m.foot && d < 15 && c < .22) m.fist(p); else { const miss = offBy(m, c - h.ideal); judge(h, miss); m.shoot(p, { ...penalty(miss), aim: side * .4 }); } } else if (m.afl) { const miss = offBy(m, c - h.ideal); judge(h, miss); m.shootLow(p, side * .6, 1, penalty(miss).mis); } else { const a = Math.abs(side) > .15 ? side : (m.pl[(1 - p.side) * m.n].z > p.z * .2 ? -.8 : .8); m.shootLow(p, clamp(a, -.8, .8) /* a key is all or nothing: inside the post, not on it */, c, 1 + Math.max(0, c - .8) * 3); }
  h.kind = ''; h.charge = 0; h.target = -1;
}
/** Stick position as left/right across the goal, whichever way the team is playing. */
function lateral(_m: Match, _p: Pl, _ix: number, iz: number) { return clamp(iz, -1, 1); }
/** A free, a mark or a sideline ball a newcomer could score from. Further out, his Shoot button passes it, for a shot would only give it away. */
export const setShot = (m: Match, S: SetPiece, t: Pl) => S.shot || S.type !== 'kickout' && m.gd(S.side, S.x, S.z) <= scoringRange(m, t);
function setPiece(m: Match, s: Side, h: HumanState, t: Pl, i: Input, down: (k: keyof Input) => boolean, up: (k: keyof Input) => boolean, ix: number, iz: number, dt: number) {
  const S = m.set!; if (t.act || S.to !== undefined) { h.kind = ''; return; } if (S.ready && S.t > (m.pens ? 25 : m.o.simple?.[s] ? 11 : 16) && !m.drill && !h.kind) { h.target = -1; h.picked = false; if (S.shot) m.shoot(t, { mis: 1, pow: 1, aim: 0 }); else { const q = bestTarget(m, S, t); if (q) setPass(m, S, t, q); else if (S.type !== 'kickout') m.shoot(t, { mis: 1, pow: 1, aim: 0 }); } return; }
  const d = m.gd(s, S.x, S.z), push = Math.hypot(ix, iz);
  if (S.type === 'kickout' || !S.shot) { // The stick picks a man and he stays picked. Until then the marker follows whoever is free, looking again twice a second.
    h.since += dt; if (push > .25) h.picked = true; const keep = h.target >= 0 && m.pl[h.target].side === s && m.pl[h.target].off <= 0 && h.target !== t.id && (h.picked || h.since < .45);
    const q = push > .25 ? bestTarget(m, S, t, ix, iz) : keep ? m.pl[h.target] : bestTarget(m, S, t, undefined, undefined, h.target); if (!keep) h.since = 0; h.target = q ? q.id : -1; if (q && (S.type === 'kickout' || !S.hands)) S.aim += clamp(angDiff(Math.atan2(q.z - S.z, q.x - S.x), m.setHeading({ ...S, aim: 0 })) - S.aim, -2 * dt, 2 * dt); if (q) t.look = Math.atan2(q.z - t.z, q.x - t.x); if (!S.ready) return;
    if (!q && S.type !== 'kickout' && setShot(m, S, t)) { S.shot = true; S.hands = m.afl; S.ready = false; return; } // he wanted to pass and there is nobody to give it to: it is a shot again
    const far = !!m.o.simple?.[s] && !setShot(m, S, t); if (q && (up('kick') || up('hand') || up('act') || (far || S.type === 'kickout') && (up('shoot') || up('low')))) { h.target = -1; h.picked = false; S.to = q.id; S.since = 0; return; } if (S.asked === 'pass' && q && (S.wait = (S.wait ?? 0) + dt) > (m.o.simple?.[s] ? 2.4 : 4.5)) { S.asked = undefined; h.target = -1; h.picked = false; S.to = q.id; S.since = 0; return; } /* he asked to pass and has had time to look at the ring */ if (!far && down('shoot') && S.type !== 'kickout') { S.shot = true; S.aim = 0; S.hands = m.afl; S.ready = false; S.asked = 'shoot'; } return; }
  // a shot at the posts: line it up, then hold and release
  S.aim = 0; h.aim = clamp(h.aim + iz * dt * 1.5, -1.6, 1.6); if (!S.ready) return; h.ideal = S.type === 'penalty' ? .7 : idealFor(m, t, d); h.two = m.foot && S.type === 'free' && outsideArc(m.pitch, S.x, S.z, m.dir[s]);
  if (!h.kind) { if (S.type !== 'penalty' && !m.pens && (down('kick') || down('hand'))) { S.shot = false; S.asked = 'pass'; S.wait = 0; S.hands = !m.hurl; if (S.hands && m.owner !== t.id) S.ready = false; /* he was back for his run-up: he goes and picks it up first */ return; } const again = S.asked === 'shoot' && (m.o.simple?.[s] || i.shoot); S.asked = undefined; if (down('shoot') || down('low') || down('act') || again) { if (m.o.simple?.[s] && !m.pens?.spots /* a contest is won on the bar, with two buttons as well */) { if (S.type === 'penalty') m.shootLow(t, Math.abs(iz) > .3 ? Math.sign(iz) * .85 : m.r.chance(.5) ? .85 : -.85, .75); else m.shoot(t, { mis: plain(m) * .9, pow: 1, aim: h.aim }); h.aim = 0; return; } h.kind = 'shoot'; h.charge = 0; } return; }
  const round = m.pens?.spots ? m.pens.log[s].length : -1; const rate = (round > 0 ? 1 + .1 * Math.min(round, 8) /* in a contest the bar runs faster each time */ : 1) / (CHARGE * 1.15); h.charge += dt * rate; const seen = Math.max(0, h.charge - m.delay[s] * rate); if (i.shoot || i.low || i.act) if (seen < 1.12) return; if (m.pens?.spots && seen < .16) { h.kind = ''; h.charge = 0; return; } /* a tap by somebody who has yet to learn to hold it costs nothing */ const c = Math.min(1, seen), miss = offBy(m, c - h.ideal); h.kind = ''; h.charge = 0; if (S.type === 'penalty') m.shootLow(t, clamp(iz * .8 || h.aim * .7, -1, 1) /* a key is all or nothing, so all the way over is just inside the post and not on it */, c, 1 + Math.abs(miss) * 2.2); else { judge(h, miss); const o = penalty(miss); m.shoot(t, { ...o, mis: o.mis * (round < 0 ? 1 : 1.75 * (1 + .3 * Math.max(0, round - 4))) /* in a contest nobody is running at him, so the bar has to matter more; and once it has gone past five, the nerves do too, or two good players would never finish */, aim: h.aim }); } h.aim = 0;
}
