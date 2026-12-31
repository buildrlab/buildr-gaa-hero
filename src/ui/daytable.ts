// The table for the match of the day. Nobody is in it unless they ask to be.
import { cardOf, dayCardIn, dayLadder, type DayCard, type DayLine } from '../game/daytable';
import { dayKey, days, matchOf } from '../game/today';
import { team } from '../data/teams';
import { ROOM, decent } from '../net/compbook';
import { Room, nameIn } from '../net/store';
import type { App } from './app';
import { backInView, el, esc } from './hud';

const KEY = 'gaa-hero-daytable', SHOW = 50, LV = { easy: 'Easy', medium: 'Medium', hard: 'Hard', advanced: 'Advanced' }, room = (k: string) => ROOM(`day-${k}`);
const joined = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };

export class DayTable {
  private room: Room | null = null; private page: HTMLElement | null = null; private shown = ''; private key = ''; private late = 0; private word = '';
  constructor(private app: App) {}
  private shut() { this.room?.close(); this.room = null; this.page = null; }
  private get rows(): DayLine[] { const N = `${room(this.key)}-e`, L: { who: string; card: DayCard }[] = []; for (const e of this.room?.events ?? []) { if (nameIn(e) !== N) continue; try { const c = dayCardIn(JSON.parse(e.content)); if (c) L.push({ who: e.pubkey, card: { ...c, name: c.name && decent(c.name) ? c.name : 'Player' } }); } catch { /* not a result */ } } return dayLadder(L); }
  /** After each go at it, for whoever is in the table. */
  jotted(key: string) { if (!joined()) return; const R = this.room && this.key === key ? this.room : new Room(room(key), [], () => {}); void this.put(R, key).finally(() => { if (R !== this.room) R.close(); }); }
  private async put(R: Room, key: string) { const d = days(localStorage)[key], C = this.app.compete; if (!d || !C.nick) return false; return R.add(await C.me.write(room(key), `${room(key)}-e`, cardOf(C.nick, d, Date.now()))); }
  open(back: () => void, key = dayKey(new Date())) {
    this.shut(); this.key = key; this.word = ''; this.late = performance.now() + 9000; let soon = 0; const change = () => { if (!soon) soon = window.setTimeout(() => { soon = 0; if (this.page && this.app.screen === this.page) this.show(back, true); else if (this.page) this.shut(); }, 150); };
    this.room = new Room(room(key), [], change, () => { if (joined() && days(localStorage)[key] && this.room) void this.put(this.room, key); change(); }, true); this.show(back); setTimeout(change, 9100);
  }
  private show(back: () => void, quiet = false) {
    const a = this.app, C = a.compete, me = C.me.me, c = matchOf(this.key), T = this.rows, d = days(localStorage)[this.key], inIt = joined() && !!C.nick, at = T.findIndex(l => l.who === me), row = (l: DayLine) => `<tr class="${l.who === me ? 'me' : ''}"><td>${l.place}. ${esc(l.name)}${l.who === me ? ' <small>You</small>' : ''}</td><td>${l.won ? `Won on ${LV[l.level]}` : 'Not won yet'}</td><td>${l.tries}</td></tr>`;
    const html = `<header><button class="btn small" data-a="back">Back</button><h2>Today’s table</h2><button class="btn go" data-a="play"${inIt || !d ? ' data-first' : ''}>${d ? 'Play it again' : 'Play today’s match'}</button></header><p class="status" style="text-align:left">The match of the day is ${esc(team(c.us).name)} against ${esc(team(c.them).name)}. A win on a harder level comes first, and then the fewest tries. There is a new match and a new table every day.</p>${inIt ? `<p class="status" style="text-align:left">${d ? '' : 'Your result goes in by itself when you have played.'} <button class="btn small quiet" data-a="out">Leave me out from now on</button></p>` : `<div class="next" style="--a:#ffc93c;--b:#ffc93c"><div style="width:100%"><h3>Put yourself in it</h3><div class="row"><input id="nk" type="text" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(C.nick)}" placeholder="Your name, or a nickname" aria-label="Your name"><button class="btn go" data-a="in"${d ? ' data-first' : ''}>Put me in</button></div><p class="status${this.word ? ' bad' : ''}" id="st" style="text-align:left">${this.word || 'Everybody can see your name. Children should use a nickname, not their full name.'}</p></div></div>`}
      <div class="desk league"><section>${T.length ? `<table class="lg"><thead><tr><th></th><th>Result</th><th>Tries</th></tr></thead><tbody>${T.slice(0, SHOW).map(row).join('')}${at >= SHOW ? row(T[at]) : ''}</tbody><caption>${T.length === 1 ? 'One person is' : `${T.length} people are`} in today’s table.</caption></table>` : `<p class="status" style="text-align:left">${this.room?.ready ? 'Nobody is in today’s table yet. Be the first.' : performance.now() < this.late ? 'Looking for the others.' : 'The table can’t be reached just now. Check that you are online. This page keeps trying.'}</p>`}</section></div>`;
    if (quiet && (html === this.shown || document.activeElement instanceof HTMLInputElement && this.page?.contains(document.activeElement))) return; this.shown = html; const e = el(`<div class="screen full"><div class="setup" style="max-width:760px">${html}</div></div>`), nk = e.querySelector<HTMLInputElement>('#nk'); if (nk) { backInView(nk); nk.oninput = () => { C.nick = nk.value.slice(0, 16); }; }
    a.on(e, { back: () => { this.shut(); back(); }, play: () => { this.shut(); a.today(); }, out: () => { try { localStorage.removeItem(KEY); } catch { /* nothing kept */ } this.show(back); a.toast('Today’s result stays in the table if it was there already.'); }, in: () => { if (!C.named(nk!, e)) { this.word = e.querySelector('#st')!.textContent ?? ''; return; } this.word = ''; try { localStorage.setItem(KEY, '1'); } catch { /* for this visit only */ } if (d) void this.put(this.room!, this.key).then(ok => { if (!ok) a.toast('You seem to be offline. Open this page again when you are back.'); }); nk!.blur(); this.show(back); } }); this.page = e; a.show(e);
  }
}
