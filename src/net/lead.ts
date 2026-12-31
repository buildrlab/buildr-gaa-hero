// For whoever joins a match: their own man answers the stick at once. What the host says always wins in the end; this only shows, for the moment it takes the news to go there and back, the start, the turn or the stop that is already on its way. Picture only: nothing here is sent, and no tackle or kick is decided by it.
const TOP = 7.6, JOG = TOP * .74, /** How quickly a man gets to the speed asked for, per second. */ QUICK = 7, /** Seconds in which he eases back to where the host has him. */ EASE = .7, /** Metres. */ MOST = .8;
export class Lead {
  /** How far to show him from where the host has him. */ x = 0; z = 0; /** What that adds to his speed. */ vx = 0; vz = 0;
  private now: [number, number] = [0, 0]; private was: { at: number; v: [number, number] }[] = []; private t = 0; private who = -1;
  /** `lag` is how old the picture on the screen is when it answers a button; `free` is false whenever he can't run where he likes. */
  tick(dt: number, i: { x: number; z: number; sprint: boolean }, easy: boolean, lag: number, who: number, free: boolean) {
    this.t += dt; const n = Math.hypot(i.x, i.z), push = Math.min(1, n), top = i.sprint || easy && n > .8 ? TOP : JOG, k = 1 - Math.exp(-QUICK * dt), wx = n > .12 ? i.x / n * top * push : 0, wz = n > .12 ? i.z / n * top * push : 0;
    this.now = [this.now[0] + (wx - this.now[0]) * k, this.now[1] + (wz - this.now[1]) * k]; this.was.push({ at: this.t, v: this.now }); const back = this.t - Math.min(.5, lag); while (this.was.length > 1 && this.was[1].at <= back) this.was.shift(); const old = this.was[0].at <= back ? this.was[0].v : [0, 0], x0 = this.x, z0 = this.z;
    if (who !== this.who) { this.who = who; this.x = this.z = 0; this.vx = this.vz = 0; return; } /* another man: he is shown where he is */
    if (free) { this.x += (this.now[0] - old[0]) * dt; this.z += (this.now[1] - old[1]) * dt; } const e = Math.exp(-dt / (free ? EASE : .25)); this.x *= e; this.z *= e; const d = Math.hypot(this.x, this.z); if (d > MOST) { this.x *= MOST / d; this.z *= MOST / d; }
    this.vx = dt > 0 ? (this.x - x0) / dt : 0; this.vz = dt > 0 ? (this.z - z0) / dt : 0;
  }
}
