// Before the big days the two teams stand in a line across the middle for the last lines of the anthem, while the camera goes along the faces.
import { ACT } from '../sim/types';
import { PF, PN, type Frame } from './frame';

const GAP = .68, MID = 1.9;
/** Where man `i` stands: the captain nearest the middle of the field, and the rest beside him. */
export function placeOf(i: number, men: number, captain: number): [number, number] {
  const side = i < men ? -1 : 1, k = i % men, n = k === captain ? 0 : k < captain ? k + 1 : k, sway = Math.sin(i * 12.9898) * .05;
  return [side * (MID + n * GAP), sway];
}
/** Puts everybody in the line, for the picture only: the match itself has not begun. */
export function lineUp(f: Frame, men: number, captains: [number, number]) {
  for (let i = 0; i < men * 2; i++) { const o = i * PN, [x, z] = placeOf(i, men, captains[i < men ? 0 : 1]); f.p.fill(0, o, o + PN); f.p[o + PF.x] = x; f.p[o + PF.z] = z; f.p[o + PF.face] = Math.PI / 2 + Math.sin(i * 4.1) * .06; f.p[o + PF.stam] = 1; }
  f.ball.set([9, 9, 30, 0, 0, 0]); /* behind the camera, up where the flag is: that is where they look */
  f.m = { ...f.m, phase: 'dead', owner: -1, intended: -1, set: null, next: null, land: null };
}
/** How long the parade before a final lasts, how long they then stand for the anthem, and how fast they march. */
export const PARADE = 9, ANTHEM = 6.5;
const PACE = 1.35, ROW = 1.75, FILES = 1.5;
/** Where the front of the parade is, `t` seconds in. */
export const frontOf = (t: number) => -2 + t * PACE;
/** The two teams march side by side behind the band, each in single file with the captain in front. */
export function march(f: Frame, men: number, captains: [number, number], t: number) {
  const x0 = frontOf(t) - 6.2; for (let i = 0; i < men * 2; i++) { const o = i * PN, s = i < men ? 0 : 1, k = i % men, c = captains[s], n = k === c ? 0 : k < c ? k + 1 : k; f.p.fill(0, o, o + PN); f.p[o + PF.x] = x0 - n * ROW - Math.sin(i * 7.7) * .1; f.p[o + PF.z] = (s ? -1 : 1) * FILES + Math.sin(i * 3.1) * .07; f.p[o + PF.vx] = PACE; f.p[o + PF.stam] = 1; }
  f.ball.set([75, 22, 0, 0, 0, 0]); f.m = { ...f.m, phase: 'dead', owner: -1, intended: -1, set: null, next: null, land: null };
}
/** First the band coming towards us, then the two captains and the teams behind them. */
export function marchCam(t: number, tall: boolean): { eye: [number, number, number]; look: [number, number, number]; fov: number } {
  const x = frontOf(t); if (t < 4.2) return { eye: [x + 7.5 - t * .5, 1.5 + t * .12, 4.6 - t * .5], look: [x - 3.5, 1.15, 0], fov: tall ? 56 : 40 };
  const k = (t - 4.2) / (PARADE - 4.2); return { eye: [x - 2.2 - k * 11, 1.75 + k * .5, 6.4], look: [x - 7.5 - k * 11, 1.2, 0], fov: tall ? 56 : 40 };
}
/** From one end of the line to the other, and then back for the whole of it. `k` runs from 0 to 1. */
export function lineCam(k: number, tall: boolean): { eye: [number, number, number]; look: [number, number, number]; fov: number } {
  const L = MID + 14 * GAP, q = Math.min(1, k / .74), x = -L - .5 + (2 * L + 1) * q, back = Math.max(0, (k - .74) / .26), b = back * back * (3 - 2 * back), near = tall ? 3.4 : 2.7;
  return { eye: [x * (1 - b), 1.72 + b * 3.2, near + b * 15], look: [(x + 1.7) * (1 - b), 1.36 - b * .3, 0], fov: tall ? 46 + b * 20 : 38 + b * 8 };
}

/** The presentation after a final: the winners in two rows round their captain, in front of the stand, and the losers out of the picture. Returns where the captain is. */
export function present(f: Frame, men: number, side: 0 | 1, captain: number, z: number, t: number): [number, number] {
  let n = 0, l = 0; for (let i = 0; i < men * 2; i++) {
    const o = i * PN, won = (i < men ? 0 : 1) === side, k = i % men; f.p.fill(0, o, o + PN); f.p[o + PF.stam] = 1; f.p[o + PF.face] = Math.PI / 2;
    if (!won) { f.p[o + PF.x] = 26 + (l % 4) * 1.6 + (l * 7 % 3) * .3; f.p[o + PF.z] = z + 9 + Math.floor(l++ / 4) * 1.9; f.p[o + PF.face] = l; if (l % 3 === 0) { f.p[o + PF.act] = ACT.woe; f.p[o + PF.t] = Math.min(1.6, t); } continue; }
    if (k === captain) { f.p[o + PF.z] = z; continue; }
    const back = n % 2, m = Math.floor(n++ / 2), s = m % 2 ? 1 : -1, x = back ? s * (m + .5) * .74 : s * (Math.floor(m / 2) + 1) * .84 + (m % 2 ? .04 : -.04), rows = back ? s * (Math.floor(m / 2) + .5) * .82 : x, wait = (i * .618) % 1 * 1.6, q = t - wait;
    f.p[o + PF.x] = back ? rows : x; f.p[o + PF.z] = z - (back ? 1.75 : .72) - Math.abs(f.p[o + PF.x]) * (back ? .02 : -.12); f.p[o + PF.face] = Math.PI / 2 - f.p[o + PF.x] * .09;
    if (q > 0) { f.p[o + PF.act] = ACT.joy; f.p[o + PF.t] = q % 2.65; }
  }
  f.ball.set([12, 2, z + 14, 0, 0, 0]); f.m = { ...f.m, owner: -1, intended: -1, set: null, next: null, land: null, held: null }; return [0, z];
}
