// The county map: a square for each county, in its colours once somebody has won with it or beaten it. Press one to play.
import { canPlay, team } from '../data/teams';
import { homeOf } from '../data/grounds';
import { atlas, filled, HARDER, mapped, ROWS, type Marks, type Sort, type Way } from '../game/atlas';
import type { App } from './app';
import { el, esc } from './hud';

const LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard', advanced: 'Advanced' }, SORTS: [Sort, string][] = [['football', 'Football'], ['hurling', 'Hurling']], WAYS: [Way, string][] = [['with', 'Won with'], ['over', 'Beaten']];
/** Black or white, whichever is easier to read on this colour. */
const words = (c: string) => { const [r, g, b] = [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2); return .2126 * r + .7152 * g + .0722 * b > .2 ? '#0b130e' : '#ffffff'; };
let way: Way = 'with', at = '';

export function countyMap(a: App) {
  if (!a.s || a.s.s.mode !== 'demo') a.demo(); const p = a.p, A = atlas(localStorage), sort: Sort = mapped(p.code) ? p.code : 'football', M: Marks = A[sort][way], F = filled(A, sort, way);
  const tile = (id: string) => { if (id === '.') return '<i></i>'; const t = team(id), on = M[id], in_ = canPlay(id, sort); if (!in_) return `<span class="no" aria-hidden="true">${esc(t.name)}</span>`;
    return `<button data-c="${id}" class="${on ? 'on' : ''}${id === at ? ' at' : ''}" aria-pressed="${id === at}" aria-label="${esc(t.name)}, ${on ? `${way === 'with' ? 'won with' : 'beaten'} on ${LEVEL[on].toLowerCase()}` : 'not yet'}"${on ? ` style="--a:${t.kit.a};--b:${t.kit.b};--w:${words(t.kit.a)}"` : ''}><b>${esc(t.name)}</b>${on ? `<em>${'●'.repeat(HARDER.indexOf(on) + 1)}</em>` : ''}</button>`; };
  const said = () => { if (!at) return `<p>${F.n === F.of ? `<b>The whole map is yours.</b> Win again on a harder level to add dots.` : F.n ? `<b>${F.n} of ${F.of}</b> ${way === 'with' ? 'won with' : 'beaten'} so far. Press a county to play.` : `Win a match ${way === 'with' ? 'with' : 'against'} a county and it fills in with their colours. Press one to play.`}</p>`;
    const t = team(at), w = A[sort].with[at], o = A[sort].over[at], one = (l: typeof w, yes: string, no: string) => (l ? `${yes} on ${LEVEL[l].toLowerCase()}` : no); return `<p><b>${esc(t.name)}</b> ${one(w, 'Won with them', 'Not won with yet')}. ${one(o, 'Beaten', 'Not beaten yet')}.</p><div class="row"><button class="btn go" data-a="as">Play as ${esc(t.name)}</button><button class="btn" data-a="against">Play against</button></div>`; };
  const e = el(`<div class="screen full"><div class="setup county"><header><button class="btn small" data-a="back" data-first>Back</button><h2>County map</h2></header><div class="ask">${a.seg('sort', SORTS, sort)}${a.seg('way', WAYS, way)}<div class="told" aria-live="polite">${said()}</div></div><div class="isle" role="group" aria-label="Counties">${ROWS.flat().map(tile).join('')}</div><p class="status">Dots show the hardest level you did it on, from one for easy to four for advanced. Any match against the computer counts, in a season too.</p></div></div>`);
  const again = (focus: string) => { countyMap(a); document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true }); };
  a.segs(e, (k, v) => { if (k === 'sort') { p.code = v as Sort; if (at && !canPlay(at, p.code)) at = ''; a.save(); } else way = v as Way; again(`[data-seg=${k}] [data-v=${v}]`); });
  for (const b of e.querySelectorAll<HTMLElement>('[data-c]')) b.onclick = () => { at = b.dataset.c!; for (const q of e.querySelectorAll<HTMLElement>('[data-c]')) { q.classList.toggle('at', q === b); q.setAttribute('aria-pressed', String(q === b)); } e.querySelector('.told')!.innerHTML = said(); wire(); };
  /** The chosen county takes one side of the next match, and somebody else the other if it was on both. */
  const play = (mine: boolean) => { p.code = sort; const k = mine === (p.mySide === 0) ? 'home' : 'away', other = k === 'home' ? 'away' : 'home', was = p[k]; p[k] = at; if (p[other] === at) p[other] = was; p.ground = homeOf(team(p.home), sort); a.save(); a.match('cpu'); };
  const wire = () => a.on(e, { back: () => a.home(), as: () => play(true), against: () => play(false) }); wire(); a.show(e);
}
