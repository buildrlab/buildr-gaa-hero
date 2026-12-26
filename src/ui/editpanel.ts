// Changing a county's panel: rename a man, or let two of them change places. For when a new season's team is named, or to put a friend in goal.
import { over } from './focus';
import { POSITIONS, panel, team, type Code } from '../data/teams';
import { LONGEST, asPublished, cleanMan, editOf, listProblem, setEdit } from '../data/edits';
import { fresh } from '../game/custom';
import type { App } from './app';
import { el, esc } from './hud';

const listOf = (id: string, code: Code) => { const p = panel(id, code); return [...p.starters, ...p.subs]; };
/** `done` runs once something has been saved. */
export function editPanel(app: App, id: string, code: Code, done: () => void) {
  let L = listOf(id, code), from = -1; const was = L.join(), t = team(id), changed = !!editOf(id, code);
  const row = (n: string, i: number) => `<div class="em" data-i="${i}"><label for="em${i}"><b>${i + 1}</b> <small>${i < 15 ? POSITIONS[i] : 'Substitute'}</small></label><input id="em${i}" type="text" maxlength="${LONGEST}" value="${esc(n)}" autocomplete="off" autocapitalize="words" spellcheck="false"><button class="btn small" data-swap="${i}" aria-label="Swap number ${i + 1}, ${esc(n)}">Swap</button></div>`;
  const e = el(`<div class="pick edits"><div class="head"><h2>Change ${esc(t.name)}’s panel</h2><button class="btn small" data-a="x" data-esc>Cancel</button><button class="btn go small" data-a="save">Save</button></div><p class="lead">Type over a name to change it. To change two places, press Swap beside one man and then beside the other. A new man’s skills are made up, unless he is already a star in the game, and the commentators can’t say a name they haven’t recorded. Online matches and challenges keep the published panels.</p>${changed ? '<div class="row quick"><button class="btn small" data-a="undo">Use the published panel again</button></div>' : ''}<p class="bad" role="alert"></p><div class="mlist"></div></div>`), list = e.querySelector<HTMLElement>('.mlist')!, bad = e.querySelector<HTMLElement>('.bad')!;
  const read = () => { L = [...list.querySelectorAll('input')].map(x => cleanMan(x.value)); };
  const draw = () => { list.innerHTML = L.map(row).join(''); for (const b of list.querySelectorAll<HTMLElement>('[data-swap]')) b.onclick = () => {
    const i = +b.dataset.swap!; if (from === i) { from = -1; mark(); return; } if (from < 0) { from = i; mark(); return; }
    read(); [L[from], L[i]] = [L[i], L[from]]; from = -1; draw(); list.querySelector<HTMLElement>(`[data-swap="${i}"]`)!.focus();
  }; mark(); };
  const mark = () => { for (const b of list.querySelectorAll<HTMLElement>('[data-swap]')) { const on = +b.dataset.swap! === from; b.classList.toggle('on', on); b.parentElement!.classList.toggle('on', on); b.textContent = from < 0 ? 'Swap' : on ? 'Cancel' : 'With him'; } };
  const kept = (x: string[] | null) => { setEdit(id, code, x); fresh(); e.remove(); done(); };
  app.on(e, { x: () => e.remove(), undo: () => kept(null), save: () => {
    read(); if (L.join() === was) { e.remove(); return; } const p = listProblem(L); if (p) { bad.textContent = p[1]; const x = list.querySelector<HTMLInputElement>(`#em${p[0] - 1}`)!; x.focus(); x.scrollIntoView({ block: 'center' }); app.toast(p[1]); return; }
    kept(L.join() === asPublished(() => listOf(id, code)).join() ? null : L);
  } });
  draw(); over(app.ui, e);
}
