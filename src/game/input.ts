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

export type Act = 'up' | 'down' | 'left' | 'right' | Btn;
export type Binds = Partial<Record<Act, string>>;
export const ACTS: Act[] = ['up', 'left', 'down', 'right', 'act', 'hand', 'kick', 'shoot', 'low', 'sprint'];
const USUAL = structuredClone(SOLO), LABELS = { ...KEYS.solo };
const NAMED: Record<string, string> = { Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', IntlBackslash: '\\', Minus: '-', Equal: '=', Backquote: '`' };
export const codeName = (c: string) => NAMED[c] ?? (/^(Key|Digit)/.test(c) ? c.replace(/^(Key|Digit)/, '') : c.replace(/^Numpad/, 'Numpad '));
/** The main key for this at the moment. */
export const bindOf = (a: Act) => SOLO[a][0];
/** Give this key to this action. Whatever had it takes the old key, so nothing is ever left without one. */
export function give(was: Binds, a: Act, code: string): Binds {
  const b = { ...was }, other = ACTS.find(o => o !== a && SOLO[o].includes(code)); if (other && SOLO[other][0] === code) b[other] = SOLO[a][0]; b[a] = code; return b;
}
/** Use the keys somebody has chosen, on the pitch and wherever a key is named. */
export function rebind(b: Binds) {
  const mine = ACTS.filter(a => b[a] && b[a] !== USUAL[a][0]), used = new Set(mine.map(a => b[a]!)); for (const a of ACTS) SOLO[a] = mine.includes(a) ? [b[a]!] : USUAL[a].filter(c => !used.has(c)); for (const a of ACTS) if (!SOLO[a].length) SOLO[a] = [USUAL[a][0]];
  const n = (a: Act) => codeName(SOLO[a][0]), runs = mine.some(a => a === 'up' || a === 'down' || a === 'left' || a === 'right'); Object.assign(KEYS.solo, { hand: n('hand'), kick: n('kick'), shoot: n('shoot'), low: n('low'), act: n('act'), sprint: mine.includes('sprint') ? n('sprint') : LABELS.sprint, move: runs || ACTS.slice(0, 4).some(a => SOLO[a].length < 2) ? (['up', 'left', 'down', 'right'] as Act[]).map(n).join(' ') : LABELS.move }); EASY.keys = { pass: n('act'), shoot: n('shoot') };
}

/** Nobody has given this key another job. */
export const spare = (c: string) => !Object.values(SOLO).some(l => l.includes(c));
/** With the two simple buttons there is a second way to shoot: a key for the left hand, for those who run with the arrows, and a click. */
const ALSO = ['KeyF', 'KeyX', 'Mouse'];
/** Names the shooting key that is under the free hand. */
function nearHand(arrows: boolean) { EASY.keys.shoot = arrows && SOLO.shoot[0] === USUAL.shoot[0] && spare('KeyF') ? 'F' : codeName(SOLO.shoot[0]); }

/** In a list or a box to type in, the arrows still move on and Escape still goes back. Letters, and left and right in a word, belong to the box, and everything belongs to a list that is open. */
export function leavesField(t: Element, code: string): boolean {
  let open = false; try { open = t.matches(':open'); } catch { /* an older browser doesn't know the word */ } if (open || t.tagName === 'TEXTAREA') return false;
  if (code === 'Escape' || code === 'ArrowUp' || code === 'ArrowDown') return true; return /^Arrow/.test(code) && (t.tagName === 'SELECT' || ['range', 'color', 'checkbox'].includes((t as HTMLInputElement).type));
}
export class Controls {
  down = new Set<string>(); /** The next key pressed goes here instead, while keys are being chosen. */ capture: ((code: string) => void) | null = null; touch: Input = noInput(); touchOn = false; /** For left-handed people: the stick under the right thumb and the buttons under the left. */ lefty = false; onKey: (code: string, e: KeyboardEvent) => boolean | void = () => {}; lastPad = [0, 0]; padSeen = 0; live = false;
  constructor() {
    addEventListener('keydown', e => { if (this.capture) { e.preventDefault(); if (!e.repeat) this.capture(e.code); return; } const t = e.target as HTMLElement; if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) { if (leavesField(t, e.code) && this.onKey(e.code, e)) e.preventDefault(); return; } if (!e.repeat) { this.down.add(e.code); if (e.code.startsWith('Arrow') && this.live) nearHand(true); else if (this.live && /^Key[WASD]$/.test(e.code)) nearHand(false); if (this.onKey(e.code, e)) e.preventDefault(); } if (this.live && t?.tagName !== 'BUTTON' && (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Slash' || e.code === 'Quote' || e.code === 'Enter' || e.code === 'Backspace')) e.preventDefault(); });
    addEventListener('pointerdown', e => { if (this.live && e.pointerType === 'mouse' && e.button === 0 && !(e.target as HTMLElement).closest?.('button, a, input, select, .screen')) this.down.add('Mouse'); }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(() => this.down.delete('Mouse'), 60) /* a tap on a trackpad is over before the next frame */);
    addEventListener('keyup', e => this.down.delete(e.code)); addEventListener('blur', () => this.down.clear()); document.addEventListener('visibilitychange', () => { this.down.clear(); Object.assign(this.touch, noInput()); });
  }
  private keys(m: Map_): Raw { const on = (k: string[]) => k.some(c => this.down.has(c)), r = noInput() as Raw; r.x = (on(m.right) ? 1 : 0) - (on(m.left) ? 1 : 0); r.z = (on(m.down) ? 1 : 0) - (on(m.up) ? 1 : 0); const l = Math.hypot(r.x, r.z); if (l > 1) { r.x /= l; r.z /= l; } for (const b of ['sprint', 'hand', 'kick', 'shoot', 'low', 'act'] as Btn[]) r[b] = on(m[b]); r.any = l > 0; return r; }
  private pad(i: number): Raw | null { const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected && p.axes.length >= 2) : []; this.padSeen = pads.length; const p = pads[i]; if (!p) return null; const r = noInput() as Raw, b = (k: number) => !!p.buttons[k]?.pressed || (p.buttons[k]?.value ?? 0) > .4; let x = p.axes[0], z = p.axes[1]; const l = Math.hypot(x, z); if (l < .2) { x = z = 0; } else { const k = Math.min(1, (l - .2) / .7) / l; x *= k; z *= k; } if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) z = -1; if (b(13)) z = 1; r.x = x; r.z = z; r.hand = b(0); r.shoot = b(1); r.kick = b(2); r.low = b(3); r.act = b(4) || b(6); r.sprint = b(7) || b(5); r.any = l > .2 || r.hand || r.shoot || r.kick; return r; }
  /** A shake of the controller, or a buzz of the phone. */
  rumble(strong: number, ms: number) {
    if (this.padSeen) for (const p of navigator.getGamepads()) { const v = p?.vibrationActuator as { playEffect?: (t: string, o: object) => Promise<unknown> } | null | undefined; v?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * .6 })?.catch(() => {}); }
    else if (matchMedia('(pointer: coarse)').matches && strong > .5) navigator.vibrate?.(ms * .4);
  }
  /** Somebody has chosen this key for something else. */
  uses(code: string) { return !spare(code); }
  pressed(i: number, k: number) { const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected) : []; return !!pads[i]?.buttons[k]?.pressed; }
  /** Raw input for a seat. `two` means two people share this keyboard. */
  read(seat: 0 | 1, two: boolean, easy = false): Raw { const k = this.keys(!two ? SOLO : seat ? P2 : P1); if (easy && !two && ALSO.some(c => this.down.has(c) && spare(c))) k.shoot = true; const n = this.padSeen, p = this.pad(two ? (n > 1 ? seat : seat === 1 ? 0 : 9) : 0); const out = k; const mix = (q: Input) => { if (Math.hypot(q.x, q.z) > .1) { out.x = q.x; out.z = q.z; } for (const b of ['sprint', 'hand', 'kick', 'shoot', 'low', 'act'] as Btn[]) out[b] = out[b] || q[b]; }; if (p) mix(p); if (this.touchOn && seat === 0) mix(this.touch); return out; }
}
/** Turn screen directions into pitch directions for the camera in use. */
export function toPitch(r: Raw, behind: boolean, dir: number): Input { const { any: _a, ...i } = r; void _a; return behind ? { ...i, x: -r.z * dir, z: r.x * dir } : i; }
