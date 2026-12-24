// Keyboard, gamepads and touch, turned into the same small set of buttons for either player.
import { noInput, type Input } from '../sim/types';
export type Btn = 'sprint' | 'hand' | 'kick' | 'shoot' | 'low' | 'act';
export type Raw = Input & { any: boolean }; // x: screen right, z: screen down
type Map_ = { up: string[]; down: string[]; left: string[]; right: string[] } & Record<Btn, string[]>;
const SOLO: Map_ = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], sprint: ['ShiftLeft', 'ShiftRight'], hand: ['KeyJ'], kick: ['KeyK'], shoot: ['KeyL'], low: ['KeyI', 'Enter'], act: ['Space'] };
const P1: Map_ = { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], sprint: ['ShiftLeft'], hand: ['KeyF'], kick: ['KeyG'], shoot: ['KeyH'], low: ['KeyT'], act: ['Space'] };
const P2: Map_ = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], sprint: ['ShiftRight', 'Numpad0'], hand: ['KeyM', 'Numpad1'], kick: ['Comma', 'Numpad2'], shoot: ['Period', 'Numpad3'], low: ['Slash', 'Numpad5'], act: ['Enter', 'NumpadEnter'] };
/** With simple controls only two buttons matter, and each has a second key for the other hand. */
export const EASY = { keys: { pass: 'Space', shoot: 'L' }, pad: { pass: 'A / ✕', shoot: 'B / ○' }, touch: { pass: 'Pass', shoot: 'Shoot' } };
export const KEYS = { solo: { move: 'W A S D or arrows', sprint: 'Shift', hand: 'J', kick: 'K', shoot: 'L', low: 'I', act: 'Space' }, p1: { move: 'W A S D', sprint: 'Left Shift', hand: 'F', kick: 'G', shoot: 'H', low: 'T', act: 'Space' }, p2: { move: 'Arrows', sprint: 'Right Shift', hand: 'M', kick: ',', shoot: '.', low: '/', act: 'Enter' }, pad: { move: 'Left stick', sprint: 'Right trigger', hand: 'A / ✕', kick: 'X / □', shoot: 'B / ○', low: 'Y / △', act: 'Left bumper' } };

export class Controls {
  down = new Set<string>(); touch: Input = noInput(); touchOn = false; onKey: (code: string, e: KeyboardEvent) => boolean | void = () => {}; lastPad = [0, 0]; padSeen = 0; live = false;
  constructor() {
    addEventListener('keydown', e => { const t = e.target as HTMLElement; if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return; if (!e.repeat) { this.down.add(e.code); if (this.onKey(e.code, e)) e.preventDefault(); } if (this.live && t?.tagName !== 'BUTTON' && (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Slash' || e.code === 'Enter')) e.preventDefault(); });
    addEventListener('keyup', e => this.down.delete(e.code)); addEventListener('blur', () => this.down.clear()); document.addEventListener('visibilitychange', () => { this.down.clear(); Object.assign(this.touch, noInput()); });
  }
  private keys(m: Map_): Raw { const on = (k: string[]) => k.some(c => this.down.has(c)), r = noInput() as Raw; r.x = (on(m.right) ? 1 : 0) - (on(m.left) ? 1 : 0); r.z = (on(m.down) ? 1 : 0) - (on(m.up) ? 1 : 0); const l = Math.hypot(r.x, r.z); if (l > 1) { r.x /= l; r.z /= l; } for (const b of ['sprint', 'hand', 'kick', 'shoot', 'low', 'act'] as Btn[]) r[b] = on(m[b]); r.any = l > 0; return r; }
  private pad(i: number): Raw | null { const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected && p.axes.length >= 2) : []; this.padSeen = pads.length; const p = pads[i]; if (!p) return null; const r = noInput() as Raw, b = (k: number) => !!p.buttons[k]?.pressed || (p.buttons[k]?.value ?? 0) > .4; let x = p.axes[0], z = p.axes[1]; const l = Math.hypot(x, z); if (l < .2) { x = z = 0; } else { const k = Math.min(1, (l - .2) / .7) / l; x *= k; z *= k; } if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) z = -1; if (b(13)) z = 1; r.x = x; r.z = z; r.hand = b(0); r.shoot = b(1); r.kick = b(2); r.low = b(3); r.act = b(4) || b(6); r.sprint = b(7) || b(5); r.any = l > .2 || r.hand || r.shoot || r.kick; return r; }
  /** A shake of the controller, or a buzz of the phone. */
  rumble(strong: number, ms: number) {
    if (this.padSeen) for (const p of navigator.getGamepads()) { const v = p?.vibrationActuator as { playEffect?: (t: string, o: object) => Promise<unknown> } | null | undefined; v?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * .6 })?.catch(() => {}); }
    else if (matchMedia('(pointer: coarse)').matches && strong > .5) navigator.vibrate?.(ms * .4);
  }
  pressed(i: number, k: number) { const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected) : []; return !!pads[i]?.buttons[k]?.pressed; }
  /** Raw input for a seat. `two` means two people share this keyboard. */
  read(seat: 0 | 1, two: boolean): Raw { const k = this.keys(!two ? SOLO : seat ? P2 : P1), n = this.padSeen, p = this.pad(two ? (n > 1 ? seat : seat === 1 ? 0 : 9) : 0); const out = k; const mix = (q: Input) => { if (Math.hypot(q.x, q.z) > .1) { out.x = q.x; out.z = q.z; } for (const b of ['sprint', 'hand', 'kick', 'shoot', 'low', 'act'] as Btn[]) out[b] = out[b] || q[b]; }; if (p) mix(p); if (this.touchOn && seat === 0) mix(this.touch); return out; }
}
/** Turn screen directions into pitch directions for the camera in use. */
export function toPitch(r: Raw, behind: boolean, dir: number): Input { const { any: _a, ...i } = r; void _a; return behind ? { ...i, x: -r.z * dir, z: r.x * dir } : i; }
