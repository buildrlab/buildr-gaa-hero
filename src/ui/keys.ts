// Choose your own keys for playing alone or online.
import { ACTS, bindOf, codeName, give, rebind, type Act } from '../game/input';
import type { App } from './app';
import { el, esc } from './hud';

const NAMES: Record<Act, string> = { up: 'Run up', down: 'Run down', left: 'Run left', right: 'Run right', act: 'Solo, hop, jump or block', hand: 'Hand pass, or switch player', kick: 'Kick pass', shoot: 'Shoot for a point, or tackle', low: 'Shoot for goal, or shoulder', sprint: 'Sprint' };
/** Keys that already do something else, or that belong to the browser. */
const TAKEN: Record<string, string> = { KeyC: 'C changes the camera.', KeyP: 'P pauses the match.', Tab: 'Tab moves around the screen.' };

export function chooseKeys(app: App, back: () => void, at: Act = 'up') {
  const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Back</button><h2>Your keys</h2><button class="btn small" data-a="reset">Use the usual keys</button></header><p class="status" style="text-align:left">Choose a line, then press the key you want. These are for one player at the keyboard. With the simple controls you need only the keys for running, ${esc(codeName(bindOf('act')))} to pass and ${esc(codeName(bindOf('shoot')))} to shoot.</p><div class="binds">${ACTS.map(a => `<button class="btn" data-k="${a}" ${a === at ? 'data-first' : ''}><span>${NAMES[a]}</span><kbd>${esc(codeName(bindOf(a)))}</kbd></button>`).join('')}</div></div></div>`);
  const done = (a: Act) => { app.ctl.capture = null; chooseKeys(app, back, a); };
  for (const b of e.querySelectorAll<HTMLElement>('[data-k]')) b.onclick = () => {
    const a = b.dataset.k as Act; for (const q of e.querySelectorAll('.binds .wait')) { q.classList.remove('wait'); q.querySelector('kbd')!.textContent = codeName(bindOf((q as HTMLElement).dataset.k as Act)); } b.classList.add('wait'); b.querySelector('kbd')!.textContent = 'Press a key';
    app.ctl.capture = code => { if (code === 'Escape') return done(a); if (TAKEN[code] || /^(F\d+|Control|Alt|Meta|OS|ContextMenu|CapsLock|Unidentified|$)/.test(code)) return app.toast(TAKEN[code] ?? 'That key belongs to the browser. Try another.'); app.p.keys = give(app.p.keys, a, code); rebind(app.p.keys); app.save(); done(a); };
  };
  app.on(e, { back: () => { app.ctl.capture = null; back(); }, reset: () => { app.p.keys = {}; rebind({}); app.save(); done('up'); } }); app.show(e);
}
