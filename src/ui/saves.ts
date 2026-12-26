// Every season or career that is going on, to change between them, start another or give one up.
import { SHELF, drop, roomOn, shelved, swap } from '../game/backup';
import type { YearLog } from '../game/career';
import { remember } from '../game/trophies';
import { loadDream } from '../game/custom';
import { team, type Code } from '../data/teams';
import type { App } from './app';
import { el, esc } from './hud';

/** What a season or a career has to be able to do to be kept on the shelf. */
export interface Desk { readonly key: string; valid(x: unknown): boolean; read(): void; keep(): void; open(): void; fresh(): void; s: unknown }
type Any = { me: string; year: number; code?: Code; past: { fx: { a: string; b: string }[] }[]; hero?: { name: string; age: number; log?: YearLog[] }; men?: { name: string; apps: number; goals: number; points: number }[]; honours?: unknown[] };

const GAME: Record<string, string> = { football: 'Gaelic football', hurling: 'Hurling' };
const side = (id: string) => { try { return id === 'dream' ? loadDream().name : team(id).name; } catch { return 'A team'; } };

const played = (x: Any) => { const n = x.past.filter(w => w.fx?.some(f => f.a === x.me || f.b === x.me)).length; return n || 'No match'; };

export class Saves {
  constructor(private app: App) {}
  private all(kind: 'season' | 'career'): Desk[] { const a = this.app; return kind === 'season' ? [a.season, a.aflSeason] : [a.career, a.aflCareer]; }
  /** How many are going on, counting the one that is open. */
  count(kind: 'season' | 'career') { try { return this.all(kind).reduce((n, d) => n + (d.s ? 1 : 0) + shelved(localStorage, d.key).filter(q => d.valid(q.x)).length, 0); } catch { return 0; } }
  open(kind: 'season' | 'career', back: () => void) {
    const a = this.app, car = kind === 'career', D = this.all(kind), word = car ? 'career' : 'season'; if (!a.s || a.s.s.mode !== 'demo') a.demo();
    const rows = D.flatMap((d, k) => [...(d.s ? [{ i: 0, x: d.s }] : []), ...shelved(localStorage, d.key).filter(q => d.valid(q.x))].map(q => ({ k, i: q.i, x: q.x as Any })));
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Back</button><h2>Your ${word}s</h2></header><p class="status" style="text-align:left">${rows.length ? `Each ${word} waits where you left it. You can keep ${SHELF + 1} in Gaelic games and ${SHELF + 1} in Aussie rules.` : `You have no ${word} going on.`}</p><div class="saves">${rows.map((r, n) => { const af = r.k === 1, t = side(r.x.me); return `<div class="save"><div><b>${esc(r.x.hero ? r.x.hero.name : `${t} ${r.x.year}`)}</b><span>${af ? 'Aussie rules' : GAME[r.x.code ?? 'football']}${r.x.hero ? `. ${esc(t)}, ${r.x.year}, aged ${r.x.hero.age}` : ''}. ${played(r.x)} played this year</span></div><button class="btn small" data-go="${n}" ${n ? '' : 'data-first'}>Play</button><button class="btn small quiet" data-drop="${n}">${car ? 'End' : 'Give up'}</button></div>`; }).join('')}</div>
      <div class="row">${D.map((d, k) => { const full = !!d.s && !roomOn(localStorage, d.key); return `<button class="btn" data-new="${k}" ${full ? 'disabled' : ''}>New ${k ? 'Aussie rules' : 'Gaelic games'} ${word}${full ? ' <small>No room</small>' : ''}</button>`; }).join('')}</div></div></div>`);
    const full = () => a.toast('This browser has no room left for another one. Give one up first, or save a backup file in Settings.');
    for (const b of e.querySelectorAll<HTMLElement>('[data-go]')) b.onclick = () => { const r = rows[+b.dataset.go!], d = D[r.k]; if (r.i) { d.keep(); if (!swap(localStorage, d.key, r.i)) return full(); d.read(); } a.p.code = r.k ? 'afl' : r.x.code ?? 'football'; a.save(); d.open(); };
    for (const b of e.querySelectorAll<HTMLElement>('[data-new]')) b.onclick = () => { const d = D[+b.dataset.new!]; if (d.s) { d.keep(); const i = roomOn(localStorage, d.key); if (!i || !swap(localStorage, d.key, i)) return full(); d.read(); } a.p.code = +b.dataset.new! ? 'afl' : a.p.code === 'hurling' ? 'hurling' : 'football'; a.save(); d.fresh(); };
    for (const b of e.querySelectorAll<HTMLElement>('[data-drop]')) b.onclick = () => { if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Press again'; return; } const r = rows[+b.dataset.drop!], d = D[r.k], H = r.x.hero, m = H && r.x.men?.find(q => q.name === H.name); if (H) remember(localStorage, { name: H.name, log: [...(H.log ?? []), ...(m ? [{ year: r.x.year, team: r.x.me, apps: m.apps, goals: m.goals, points: r.k ? 0 : m.points }] : [])] }, r.k ? 'afl' : r.x.code ?? 'football', r.x.honours?.length ?? 0); drop(localStorage, d.key, r.i); if (!r.i) d.read(); this.open(kind, back); };
    a.on(e, { back }); a.show(e);
  }
}
