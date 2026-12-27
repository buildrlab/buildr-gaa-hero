// When to show each picture of the match on the friend's screen. Pictures come at uneven times, so a few are kept in hand: few on a good connection, where waiting would only make the buttons feel slow, and more on a phone network that stops and starts, where the match would otherwise stand still.
const LEAST = .07, MOST = .42, /** The quickest picture of the last moments shows how far the two clocks are apart. */ BACK = .8, /** How long a stumble is remembered. */ REMEMBER = 12, /** How far past the newest picture everybody may run on. */ ON = .15;
export class Smooth {
  /** Seconds of match kept in hand. */ hold: number; /** The moment of the match on show, or -1 before there is one. */ clock = -1;
  private offs: { at: number; off: number }[] = []; private late: { at: number; by: number }[] = []; private base = 0; private newest = -1; private step = .05;
  constructor(start = .1) { this.hold = start; }
  /** A picture of the match at `time` came in at `now`, both in seconds. */
  arrive(time: number, now: number) {
    if (time <= this.newest && this.newest - time < 1) return; const gap = time - this.newest; if (this.newest >= 0 && gap > 0 && gap < .3) this.step += (gap - this.step) * .1; this.newest = time;
    const off = now - time; if (this.offs.length && Math.abs(off - this.base) > .9) this.offs = []; /* the match itself stopped for a while */
    this.offs.push({ at: now, off }); this.offs = this.offs.filter(o => now - o.at < BACK); this.base = Math.min(...this.offs.map(o => o.off));
    this.late.push({ at: now, by: off - this.base }); this.late = this.late.filter(l => now - l.at < REMEMBER);
    const L = this.late.map(l => l.by).sort((a, b) => a - b), want = Math.max(LEAST, Math.min(MOST, this.step + L[Math.floor((L.length - 1) * .995)] + .015)); this.hold += (want - this.hold) * (want > this.hold ? .3 : .012);
  }
  /** The moment to show now. */
  tick(dt: number, now: number): number {
    const to = Math.min(now - this.base, this.newest + .3) - this.hold; if (this.clock < 0 || Math.abs(to - this.clock) > .8) return this.clock = to;
    this.clock += dt * (1 + Math.max(-.14, Math.min(.16, (to - this.clock) * 1.6))); return this.clock = Math.min(this.clock, this.newest + ON);
  }
}
