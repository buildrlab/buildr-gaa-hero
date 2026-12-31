// Takes seasons, careers and everything else to another phone: this one shows a code, and the other one types it or scans it.
import { open as openFile, pack, restore } from '../game/backup';
import { meetAt, moveCode, newCode, showCode, unwrap, wrap } from '../game/parcel';
import { Net, type NetMsg } from '../net/net';
import type { App } from './app';
import { el, esc } from './hud';
import { squareCode } from './qr';

/** Pieces on their way at once. */
const AHEAD = 3, MOST = 1500;
const words = (d: Record<string, string>) => { const n = (k: string) => Object.keys(d).filter(x => { if (x !== k && !x.startsWith(k + '~')) return false; try { return !!JSON.parse(d[x]); } catch { return false; } }).length, S = n('gaa-hero-season') + n('gaa-hero-aflseason'), C = n('gaa-hero-career') + n('gaa-hero-aflcareer'); return [S && `${S} season${S > 1 ? 's' : ''}`, C && `${C} career${C > 1 ? 's' : ''}`].filter(Boolean).join(' and '); };

export function moveOut(app: App, back: () => void) {
  const code = newCode(), link = `${location.origin}${location.pathname}#move=${code}`, n = new Net(); let ended = false; n.patience = 15 * 60000;
  const e = el(`<div class="screen full"><div class="setup" style="max-width:620px"><header><button class="btn small" data-a="back" data-first>Back</button><h2>Move to another phone</h2></header><p class="lead">On the other phone, tablet or computer, open the game, then Settings, then “Get it from another phone”, and type this code. Or point its camera at the square.</p><div class="code" style="letter-spacing:.06em;font-size:calc(var(--z,1)*30px)">${showCode(code)}</div><div class="scan">${squareCode(link)}<p>It holds everything you have here: seasons, careers, stars, trophies and settings. It is locked with the code on its way. Show the code to nobody else.</p></div><p class="status" id="st" role="status">Getting ready.</p></div></div>`);
  const tell = (t: string) => { if (app.screen === e) e.querySelector('#st')!.textContent = t; else stop(); }, stop = () => { if (!ended) { ended = true; n.close(); } };
  app.on(e, { back: () => { stop(); back(); } }); app.show(e);
  const ready = wrap(pack(localStorage, new Date()), code); let P: string[] = [], sent = 0;
  n.onOpen = () => { void ready.then(L => { P = L; sent = 0; n.send({ t: 'box', n: L.length }); tell('The other one is here. Sending.'); }); };
  n.onMsg = (m: NetMsg) => { if (m.t === 'got') { const at = Number(m.i); while (sent < P.length && sent < at + AHEAD) { n.send({ t: 'bit', i: sent, b: P[sent] }); sent++; } if (P.length) tell(`Sending. ${Math.round(Math.min(1, at / P.length) * 100)}%`); } else if (m.t === 'have') { tell('Done. The other one has everything. What is on this one stays here too.'); setTimeout(stop, 1500); } };
  n.onClose = () => { if (!ended) tell('The connection was lost. Go back and try again.'); };
  n.create(meetAt(code)).then(() => tell('Waiting for the other one. Keep this page open.'), () => tell('Could not connect. Check that you are online, then go back and try again. You can also save to a file in Settings.'));
}

export function moveIn(app: App, back: () => void, given = '') {
  const e = el(`<div class="screen full"><div class="setup" style="max-width:620px"><header><button class="btn small" data-a="back">Back</button><h2>Get it from another phone</h2></header><p class="lead">On the phone that has your game, open Settings and press “Move to another phone”. Then type the code it shows.</p><div class="row" style="flex-wrap:nowrap"><input id="mv" type="text" maxlength="200" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="12 letters and numbers" aria-label="The code" value="${esc(given && showCode(given))}"><button class="btn go" data-a="get" data-first style="white-space:nowrap">Get it</button></div><p class="status" id="st" role="status">Nothing here changes until you have seen what came.</p><div class="row" data-end hidden><button class="btn go" data-a="put">Use it on this phone</button><button class="btn" data-a="back">No, leave this one as it is</button></div></div></div>`);
  let n: Net | null = null; const st = e.querySelector('#st')!, i = e.querySelector<HTMLInputElement>('#mv')!, b = e.querySelector<HTMLButtonElement>('[data-a=get]')!, tell = (t: string, bad = false) => { st.textContent = t; st.classList.toggle('bad', bad); if (bad) b.disabled = false; }, stop = () => { const x = n; n = null; x?.close(); };
  const get = async () => {
    const code = moveCode(i.value); if (!code) return tell('The code has 12 letters and numbers. There is no O, I, L, 0 or 1 in it.', true); stop(); b.disabled = true; const N = n = new Net(), P: string[] = []; let size = 0, at = 0; tell('Looking for the other one.');
    N.onWait = () => { if (n === N) tell('Nobody is at that code yet. Keep the page with the code open on the other one.'); }; N.onClose = () => { if (n === N) { n = null; tell('The connection was lost. Press “Get it” again.', true); } };
    N.onMsg = m => { if (n !== N) return; if (m.t === 'box') { size = Number(m.n); at = 0; P.length = 0; if (!(size > 0 && size <= MOST)) { stop(); return tell('That can’t be read. Update the game on both, by loading the page again.', true); } N.send({ t: 'got', i: 0 }); } else if (m.t === 'bit' && Number(m.i) === at && at < size && typeof m.b === 'string' && m.b.length <= 9000) { P.push(m.b); at++; N.send({ t: 'got', i: at }); tell(`Getting it. ${Math.round(at / size * 100)}%`); if (at === size) void all(N, P, code); } };
    try { await N.join(meetAt(code)); } catch { if (n === N) { stop(); tell('Nobody came to that code. Check it, and keep the page with the code open on the other one.', true); } }
  };
  const all = async (N: Net, P: string[], code: string) => {
    const t = await unwrap(P, code), f = t === null ? null : openFile(t); if (n !== N) return; if (!f) { stop(); return tell('It came, but the code doesn’t open it. Check the code and try again.', true); } N.send({ t: 'have' }); setTimeout(() => { if (n === N) stop(); }, 1200);
    const w = words(f.data), here = words(Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)!]))); tell(`It is here${w ? `, with ${w}` : ''}. It takes the place of everything saved on this one${here ? `, and that is ${here}` : ''}.`); e.querySelector<HTMLElement>('[data-end]')!.hidden = false; e.querySelector<HTMLElement>('[data-a=put]')!.focus();
    e.querySelector<HTMLElement>('[data-a=put]')!.onclick = () => { app.tape = null; if (!restore(localStorage, f)) return tell('There isn’t enough room in this browser for it. Nothing was changed.', true); location.replace(location.pathname + location.search); };
  };
  app.on(e, { back: () => { stop(); back(); }, get: () => void get() }); i.onkeydown = x => { if (x.key === 'Enter') void get(); }; app.show(e); if (given) void get();
}
