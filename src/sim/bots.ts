// Stand-ins for a person at the controls, used by the tests, the balance report and "Show me" in training. They only press buttons; they never touch the engine.
import type { Match } from './match';
import { outsideArc } from './pitch';
import { Rng } from './rng';
import { noInput, type Input, type Side } from './types';
export type BotKind = 'still' | 'random' | 'decent' | 'masher' | 'newcomer';
export class Bot {
  r: Rng; hold = 0; btn: '' | 'shoot' | 'kick' | 'hand' | 'low' = ''; wait = 0; i = noInput(); swing = 0;
  constructor(public kind: BotKind, public side: Side, seed = 1) { this.r = new Rng(seed); }
  read(m: Match): Input {
    const s = this.side, h = m.hs[s], p = m.pl[h.active], i = this.i = noInput(), r = this.r, dir = m.dir[s]; if (this.kind === 'still') return i;
    if (this.kind === 'random') { if (m.tick % 12 === 0) this.swing = r.next() * 6.28; i.x = Math.cos(this.swing); i.z = Math.sin(this.swing); i.sprint = r.chance(.6); for (const b of ['hand', 'kick', 'shoot', 'low', 'act'] as const) i[b] = r.chance(.12); return i; }
    // somebody who has read nothing and plays with the simple controls: runs at the goal, looks up now and then, and presses one of the two buttons, sometimes the wrong one
    if (this.kind === 'newcomer') { if (this.wait > 0) { this.wait--; i.x = this.hx; i.z = this.hz; return i; } const own = m.owner >= 0 ? m.pl[m.owner] : null, S = m.set; if (S && S.side === s) { this.wait = 25; this.hx = this.hz = 0; if (S.ready) i[r.chance(.5) ? 'hand' : 'shoot'] = true; return i; }
      this.wait = 18 + Math.floor(r.next() * 14); const b = own ?? m.ball, dx = own === p ? dir * 20 : b.x - p.x, dz = own === p ? -p.z * .4 : b.z - p.z, a = Math.atan2(dz, dx) + r.normal(.45); this.hx = Math.cos(a); this.hz = Math.sin(a); i.x = this.hx; i.z = this.hz;
      if (own === p) { const d = m.gd(s, p.x, p.z); if (d < (m.hurl ? 50 : m.afl ? 42 : 30) ? r.chance(.5) : r.chance(.04)) i.shoot = true; /* he does what the prompt says, and in hurling and Aussie rules it says shoot from far out */ else if (r.chance(.25)) i.hand = true; } else if (own && own.side !== s && m.dist(p, own) < 3 && r.chance(.5)) i.shoot = true; else if (r.chance(.05)) i.hand = true; return i; }
    if (this.kind === 'masher') { i.x = dir; i.sprint = true; i.shoot = m.tick % 14 < 7; i.act = m.tick % 22 < 5; return i; }
    // decent: runs at goal, passes under pressure, shoots in range and releases near the mark
    const S = m.set; if (S && S.side === s) { if (!S.ready) return i; if (S.shot) { if (h.kind) { i.shoot = h.charge < h.ideal + this.miss; } else if (m.tick % 8 === 0) { this.miss = r.normal(.07); i.shoot = true; } if (S.type === 'penalty') i.z = .9; } else { i.kick = m.tick % 40 < 5; } return i; }
    if (m.go?.p === p.id) { i.x = dir; i.sprint = m.go.t > .25; return i; } const own = m.owner >= 0 ? m.pl[m.owner] : null;
    if (own === p) { const d = m.gd(s, p.x, p.z), press = m.pressure(p); if (h.kind) { i.shoot = h.kind === 'shoot' && h.charge < h.ideal + this.miss; i.kick = h.kind === 'kick' && h.charge < this.miss; i.low = h.kind === 'low' && h.charge < .5; i.x = dir * .8; if (h.kind === 'kick') i.z = this.swing; return i; }
      const gz = -p.z / 30; let bx: number = dir, bz = gz; for (const o of m.pl) if (o.side !== s) { const D = m.dist(o, p); if (D < 6 && (o.x - p.x) * dir > -1) bz += (p.z >= o.z ? 1 : -1) * (6 - D) * .25; } i.x = bx; i.z = Math.max(-1, Math.min(1, bz)); i.sprint = press < .75; const range = m.range(p) * .82;
      if (this.wait > 0) this.wait--; else if (d < 13 && r.chance(.04)) { i.low = true; this.wait = 20; } else if (d < range && (d < 32 || Math.abs(p.z) < 18) && r.chance(press < .5 ? .05 : .02)) { this.miss = r.normal(.07); i.shoot = true; this.wait = 25; } else if (m.foot && press < .35 && d < m.range(p) && outsideArc(m.pitch, p.x, p.z, dir) && Math.abs(p.z) < 22 && r.chance(.08)) { this.miss = r.normal(.07); i.shoot = true; this.wait = 25; } /* a free man outside the arc goes for two, as any footballer would */ else if (press > .55 && r.chance(.12)) { const q = this.free(m, p.id); if (q) { const D = m.dist(p, q); i.x = (q.x - p.x) / D; i.z = (q.z - p.z) / D; if (D < 21) i.hand = true; else { i.kick = true; this.miss = Math.min(1, (D - 14) / 38); this.swing = i.z; } } this.wait = 25; } void bx; return i; }
    const b = own ?? m.ball, t = own ? .35 : .25, land = !own && m.ball.y > 2.4 ? m.path.find(q => q.y < 2.2 && q.t > .1) : undefined, tx = land ? land.x : b.x + b.vx * t, tz = land ? land.z : b.z + b.vz * t, D = Math.hypot(tx - p.x, tz - p.z); const gx = own ? -dir * .8 : 0; i.x = (tx + gx - p.x) / (D || 1); i.z = (tz - p.z) / (D || 1); i.sprint = D > 2; if (own && own.side !== s && D < 1.4 && own.carry && r.chance(.12)) i.shoot = true; if (!own && land && D < 1.6 && m.ball.vy < 0 && land.t - m.pathAge / 60 < .42) i.act = m.tick % 6 < 2; /* he goes up as the ring turns gold */ return i;
  }
  miss = 0; hx = 0; hz = 0;
  private free(m: Match, id: number) { const p = m.pl[id]; let best = null, bv = -9; for (const q of m.pl) { if (q.side !== p.side || q.id === id || q.slot === 0 || q.off > 0) continue; const D = m.dist(p, q); if (D < 5 || D > 44) continue; let o = 9; for (const e of m.pl) if (e.side !== p.side) o = Math.min(o, m.dist(e, q)); const v = Math.min(o, 6) + (q.x - p.x) * m.dir[p.side] * .06 - D * .05; if (v > bv) { bv = v; best = q; } } return best; }
}
