// The buttons of the friend who joined, on their way to the one who made the match. A quick press must neither be lost on the road nor vanish because its letting go arrived in the same moment.
/** One look at the hands: its number, the sender's clock in milliseconds, and then the stick and the six buttons. */
export type Look = number[];
const WIDTH = 10, KEEP = 900;
export class HandsOut {
  private n = 0; private log: Look[] = []; private was = '';
  /** The looks to send now: this one, and every press or letting go of the last moments again, in case it was lost. */
  look(v: number[], now: number): Look[] { const key = v.slice(2).join(''), e = [++this.n, Math.round(now), ...v]; this.log = this.log.filter(l => now - l[1] < KEEP).slice(-7); const all = [...this.log, e]; if (key !== this.was) { this.was = key; this.log.push(e); } return all; }
}
export class HandsIn {
  private q: Look[] = []; private last = 0; private t = 0; private now: Look | null = null;
  take(L: unknown) {
    if (!Array.isArray(L) || !L.length || L.length > 12) return; const top = Number(L[L.length - 1]?.[0]); if (top < this.last - 50) this.clear(); /* their page was loaded again */ for (const e of L as Look[]) { if (!Array.isArray(e) || e.length !== WIDTH || !e.every(Number.isFinite) || e[0] <= this.last) continue; this.last = e[0]; if (!this.q.length && !this.held) this.t = e[1]; this.q.push(e); }
    if (this.q.length > 40) this.q.splice(0, this.q.length - 40);
  }
  private get held() { return !!this.now && this.now.slice(5).some(b => b); }
  /** What is held now; asked once for every step of the match. What came in a bunch is played one after the other, a little faster than it was pressed until it has caught up. */
  read(ms = 1000 / 60): number[] | null {
    const Q = this.q; if (!Q.length) this.t += ms; else { const behind = Q[Q.length - 1][1] - this.t; this.t += ms * (behind > 40 && !this.held /* how long a kick is held is how hard it is, so only the time between presses is hurried */ ? Math.min(6, 1 + behind / 60) : 1); let k = 0; while (Q.length && (Q[0][1] <= this.t || k === 0 && !this.now)) { const e = Q[0], turn = !!this.now && e.slice(4).join('') !== this.now.slice(4).join(''); if (turn && k) break; /* each press lasts at least one step */ Q.shift(); this.now = e; k++; if (turn) { this.t = e[1]; /* its time starts now */ break; } } }
    return this.now ? this.now.slice(2) : null;
  }
  /** Somebody loaded their page again and counts from one. */
  clear() { this.q = []; this.last = 0; this.t = 0; this.now = null; }
}
