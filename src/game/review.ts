// Looking back at the last few seconds while the match is paused: forwards, backwards, slowly, and from wherever you like.
import * as THREE from 'three';
import { clamp } from '../sim/rng';
import { STAGE } from '../sim/pitch';
import { copyFrame, lerpFrame, newFrame, type Frame } from './frame';

export type Seat = 'side' | 'close' | 'behind' | 'goal' | 'above';
/** Where each camera stands to begin with: the angle round the ball, the height as an angle, and how far off. `e` is the end the ball is nearest to. */
export function stand(seat: Seat, e: number): { yaw: number; tilt: number; far: number; fov: number } {
  if (seat === 'close') return { yaw: Math.PI / 2 + e * .5, tilt: .13, far: 8, fov: 42 };
  if (seat === 'behind') return { yaw: e > 0 ? Math.PI : 0, tilt: .22, far: 13, fov: 44 };
  if (seat === 'goal') return { yaw: e > 0 ? 0 : Math.PI, tilt: .1, far: 24, fov: 30 };
  if (seat === 'above') return { yaw: Math.PI / 2, tilt: 1.35, far: 34, fov: 40 };
  return { yaw: Math.PI / 2, tilt: .3, far: 30, fov: 34 };
}
export class Review {
  i: number; playing = true; pace = .5; f: Frame; yaw = 0; tilt = 0; far = 20; fov = 40; private last = -1; private at = new THREE.Vector3(); private fresh = true; /** How far up the screen the play sits, clear of the buttons under it: 0 for the middle. */ lift = .16;
  constructor(public frames: Frame[], men: number, public end: number) { this.f = newFrame(men); this.i = Math.max(0, frames.length - 1 - 120); copyFrame(frames[Math.floor(this.i)], this.f); this.sit('side'); }
  get length() { return this.frames.length - 1; }
  sit(seat: Seat) { Object.assign(this, stand(seat, this.end)); this.fresh = true; }
  turn(dx: number, dy: number) { this.yaw += dx; this.tilt = clamp(this.tilt + dy, .04, 1.45); }
  zoom(by: number) { this.far = clamp(this.far * by, 3.5, 70); }
  /** Dragging the slider holds the picture still at that moment. */
  seek(i: number) { this.i = clamp(i, 0, this.length); this.playing = false; }
  play(on = !this.playing) { if (on && this.i >= this.length - .01) this.i = 0; this.playing = on; }
  /** Moves the picture on. Returns how much time the bodies on it have lived through. */
  step(dt: number): number {
    if (this.playing) { this.i += dt * 30 * this.pace; if (this.i >= this.length) { this.i = this.length; this.playing = false; } }
    const k = Math.min(this.length - 1, Math.floor(this.i)); lerpFrame(this.frames[k], this.frames[k + 1], this.i - k, this.f); const moved = this.last < 0 ? 0 : Math.abs(this.i - this.last) / 30; this.last = this.i; return Math.min(.1, moved);
  }
  /** Puts the camera on its place round the ball. */
  look(W: { eye: THREE.Vector3; look: THREE.Vector3; fov: number; ball: { position: THREE.Vector3 }; cam: { aspect: number }; apply(): void }, dt: number) {
    const b = W.ball.position, tall = W.cam.aspect < 1, side = STAGE.hw + 1, end = STAGE.hl + 2, to = new THREE.Vector3(clamp(b.x, -end, end), Math.min(6, b.y * .7 + .5), clamp(b.z, -side, side)); /* a ball that has gone into the crowd is not followed in there */ this.at.lerp(to, this.fresh ? 1 : 1 - Math.exp(-dt * 9)); this.fresh = false; const c = Math.cos(this.tilt) * this.far, lim = STAGE.hl + 9, fov = this.fov * (tall ? 1.45 : 1);
    W.eye.set(clamp(this.at.x + Math.cos(this.yaw) * c, -lim, lim), Math.max(.5, this.at.y + Math.sin(this.tilt) * this.far), clamp(this.at.z + Math.sin(this.yaw) * c, -STAGE.hw - 6, STAGE.hw + 6)); const F = this.at.clone().sub(W.eye), D = F.length(), up = new THREE.Vector3(0, 1, 0).addScaledVector(F, -F.y / (D * D)).normalize(); W.look.copy(this.at).addScaledVector(up, -Math.tan(fov * Math.PI / 360) * D * 2 * this.lift * (tall ? 1.4 : 1)); W.fov = fov; W.apply();
  }
}
