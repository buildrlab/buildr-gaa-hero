// Choosing a team: any county, a province, or your own dream team. And the workshop where the dream team is made.
import { CLUBS, club, clubsFor, findClubs, isClub } from '../data/clubs';
import { GROUNDS } from '../data/grounds';
import { POSITIONS, partialPanel, rating, team, teamsFor, type Code, type Pattern, type Team } from '../data/teams';
import { DREAM_SIZE, PATTERNS, coverSlot, enlist, everyone, fill, loadDream, provinceTeams, saveDream, suits, type Dream, type Star } from '../game/custom';
import { makePanel } from '../sim/people';
import { kitPicture } from '../render/kit';
import type { App } from './app';
import { el, esc } from './hud';

type Tab = 'county' | 'club' | 'province' | 'dream';
const TABS: [Tab, string][] = [['county', 'Counties'], ['club', 'Clubs'], ['province', 'Provinces'], ['dream', 'Dream team']];
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const tile = (t: Team, code: Code, line = t.irish) => `<button class="tile" data-id="${t.id}" data-find="${esc(plain(t.name + ' ' + t.irish))}" style="--a:${t.kit.a};--b:${t.kit.b}"><b>${esc(t.name)}</b><small><span>${esc(line)}</span><b title="Rating">${rating(t, code)}</b></small></button>`;

/** Opens the picker over whatever is on screen. */
export function pickTeam(app: App, done: (id: string) => void, o: { only?: Tab[]; tab?: Tab } = {}) {
  const code = app.p.code, tabs = TABS.filter(t => !o.only || o.only.includes(t[0])); let tab = o.tab ?? tabs[0][0], county = club(app.p.home)?.county ?? club(app.p.away)?.county ?? (teamsFor(code).some(t => t.id === app.p.home) ? app.p.home : 'dublin');
  const e = el(`<div class="pick"><div class="head"><h2>Choose a team</h2><button class="btn small" data-a="x">Cancel</button></div>${tabs.length > 1 ? `<div class="tools">${app.seg('tab', tabs, tab)}<input type="search" placeholder="Search" aria-label="Search for a team"></div>` : ''}<div data-body></div></div>`), body = e.querySelector<HTMLElement>('[data-body]')!, find = e.querySelector<HTMLInputElement>('input');
  const choose = (id: string) => { e.remove(); done(id); };
  const draw = () => {
    if (tab === 'dream') { const t = enlist(loadDream()), P = makePanel('dream', code); body.innerHTML = `<div class="dreamcard"><div class="k"></div><div><h3>${esc(t.name)}</h3><p>Rated ${rating(t, code)}. ${P.slice(0, 6).map(p => esc(p.name)).join(', ')} and more.</p><div class="row"><button class="btn go" data-go>Use this team</button><button class="btn" data-edit>Change it</button></div></div></div>`; body.querySelector('.k')!.append(kitPicture(t.kit, t.irish, 150)); body.querySelector<HTMLElement>('[data-go]')!.onclick = () => choose('dream'); body.querySelector<HTMLElement>('[data-edit]')!.onclick = () => workshop(app, draw); if (find) find.hidden = true; return; }
    if (find) { find.hidden = false; find.placeholder = tab === 'club' ? 'Search every club' : 'Search'; }
    if (tab === 'club') {
      const q = find?.value.trim() ?? '', all = q ? findClubs(q, code) : clubsFor(code, county).slice().sort((a, b) => a.name.localeCompare(b.name)), L = all.slice(0, 90), C = teamsFor('football').filter(t => CLUBS.some(c => c.county === t.id));
      body.innerHTML = `<div class="tools">${q ? `<p class="status" style="text-align:left;margin:0">${all.length ? `${all.length} club${all.length > 1 ? 's' : ''} found${all.length > L.length ? `, the first ${L.length} shown` : ''}.` : `No ${code} club matches that.`}</p>` : `<select aria-label="County">${C.map(t => `<option value="${t.id}" ${t.id === county ? 'selected' : ''}>${t.name}, ${clubsFor(code, t.id).length} clubs</option>`).join('')}</select>`}</div><div class="grid clubs">${L.map(t => tile(t, code, q ? team(t.county).name : t.irish === t.name ? t.home : t.irish)).join('')}</div>`;
      const s = body.querySelector('select'); if (s) s.onchange = () => { county = s.value; draw(); }; for (const b of body.querySelectorAll<HTMLElement>('[data-id]')) b.onclick = () => choose(b.dataset.id!); return;
    }
    const L = tab === 'province' ? provinceTeams(code) : teamsFor(code).slice().sort((a, b) => a.name.localeCompare(b.name)); body.innerHTML = `<div class="grid">${L.map(t => tile(t, code)).join('')}</div>`; for (const b of body.querySelectorAll<HTMLElement>('[data-id]')) b.onclick = () => choose(b.dataset.id!); filter();
  };
  const filter = () => { const q = plain(find?.value ?? '').trim(); for (const b of body.querySelectorAll<HTMLElement>('[data-find]')) b.hidden = !!q && !b.dataset.find!.includes(q); };
  if (find) find.oninput = () => (tab === 'club' ? draw() : filter()); app.segs(e, (_, v) => { tab = v as Tab; draw(); }); app.on(e, { x: () => e.remove() }); draw(); app.ui.append(e);
}

/** Everyone on a panel. */
export function showPanel(app: App, id: string) {
  const code = app.p.code, t = team(id), P = makePanel(id, code), county = !id.includes(':') && id !== 'dream' && id !== 'friend', local = isClub(id), by = new Map(everyone(code).map(s => [s.name, s.county]));
  const e = el(`<div class="pick"><div class="head"><h2>${esc(t.name)} panel${county ? ', 2026' : ''}</h2><button class="btn small" data-a="x">Close</button></div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${P.map((p, i) => `<div class="tile" style="--a:${t.kit.a};--b:${t.kit.b}"><b>${i + 1}. ${esc(p.name)}</b><small><span>${i < 15 ? POSITIONS[i] : 'Substitute'}${local ? (p.county ? `, ${team(p.county).name} player` : '') : county ? '' : `, ${team(by.get(p.name) ?? 'dublin').name}`}</span><b>${p.ovr}</b></small></div>`).join('')}</div>${local ? '<p style="max-width:1120px;margin:0 auto;color:var(--dim)">County players are at their real clubs where we could confirm them. Everyone else at the club has a made-up name.</p>' : ''}${county && partialPanel(id, code) ? '<p style="max-width:1120px;margin:0 auto;color:var(--dim)">We could only confirm the starting team and the substitutes used in 2026 match reports for this county.</p>' : ''}</div>`); app.on(e, { x: () => e.remove() }); app.ui.append(e);
}

// Where each jersey stands on the picture of the pitch, from the top left, in per cent.
const SPOT: [number, number][] = [[50, 93], [80, 80], [50, 80], [20, 80], [80, 64], [50, 64], [20, 64], [36, 50], [64, 50], [80, 36], [50, 36], [20, 36], [80, 18], [50, 18], [20, 18]];
/** The dream team workshop. */
export function workshop(app: App, back: () => void) {
  let d: Dream = loadDream(), code = app.p.code, slot = -1, q = '', from = '';
  const e = el('<div class="pick workshop"></div>'), save = () => { saveDream(d); enlist(d); }; const known = () => new Map(everyone(code).map(s => [s.county + '|' + s.name, s]));
  const draw = () => {
    const K = known(), L = d.picks[code], t = enlist(d), n = L.filter(Boolean).length, card = (i: number) => { const x = L[i], s = x ? K.get(x.county + '|' + x.name) : null; return `<button class="${i < 15 ? 'spot' : 'sub'} ${i === slot ? 'on' : ''} ${s ? '' : 'empty'}" data-s="${i}" ${i < 15 ? `style="left:${SPOT[i][0]}%;top:${SPOT[i][1]}%"` : ''}><i style="background:${s ? team(s.county).kit.a : 'transparent'}">${i + 1}</i><span>${s ? esc(s.name.split(' ').slice(1).join(' ') || s.name) : i < 15 ? 'Pick' : 'Substitute'}</span>${s ? `<em>${suits(s, coverSlot(i))}</em>` : ''}</button>`; };
    const list = slot < 0 ? '' : options().map(s => `<button class="man" data-p="${esc(s.county + '|' + s.name)}"><span><i class="sw" style="background:${team(s.county).kit.a}"></i></span><span>${esc(s.name)}<small> ${team(s.county).name}</small></span><span></span><em>${suits(s, coverSlot(slot))}</em></button>`).join('');
    const top = e.scrollTop, at = e.querySelector('.plist')?.scrollTop ?? 0;
    e.innerHTML = `<div class="head"><h2>Dream team</h2><button class="btn go small" data-a="done">Done</button></div><div class="shop"><div><div class="field">${SPOT.map((_, i) => card(i)).join('')}</div><div class="subs">${[...Array(DREAM_SIZE - 15)].map((_, i) => card(i + 15)).join('')}</div></div><div class="sidep"><div class="opts" style="grid-template-columns:1fr 1fr">${`<div class="opt" style="grid-column:1/-1"><span>Game</span>${app.seg('code', [['football', 'Football'], ['hurling', 'Hurling']] as [Code, string][], code)}</div>`}</div>
      ${slot >= 0 ? `<h3>${slot + 1}. ${slot < 15 ? POSITIONS[slot] : `Substitute, ${POSITIONS[coverSlot(slot)].toLowerCase()}`}</h3><div class="tools"><input type="search" placeholder="Search players" aria-label="Search players" value="${esc(q)}"><select aria-label="County"><option value="">Every county</option>${teamsFor(code).map(t => `<option value="${t.id}" ${t.id === from ? 'selected' : ''}>${t.name}</option>`).join('')}</select></div><div class="plist">${list || '<p class="status">Nobody matches that.</p>'}</div><div class="row">${L[slot] ? '<button class="btn small" data-a="drop">Take him out</button>' : ''}<button class="btn small" data-a="close">Back to the jersey</button></div>`
      : `<div class="jersey"><div class="k"></div><div><h3>${esc(d.name)}</h3><p>Rated ${rating(t, code)}. ${n < DREAM_SIZE ? `${n} of ${DREAM_SIZE} picked, and the best men left fill the gaps.` : 'Every place is yours.'}</p></div></div><div class="opts" style="grid-template-columns:1fr 1fr"><div class="opt" style="grid-column:1/-1"><label for="dn">Name</label><input id="dn" type="text" maxlength="18" value="${esc(d.name)}"></div><div class="opt"><label for="da">Jersey</label><input id="da" type="color" value="${d.a}"></div><div class="opt"><label for="db">Second colour</label><input id="db" type="color" value="${d.b}"></div><div class="opt"><label for="dp">Pattern</label><select id="dp">${PATTERNS.map(([v, n]) => `<option value="${v}" ${v === d.pattern ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div class="opt"><label for="ds">Shorts</label><input id="ds" type="color" value="${d.shorts}"></div><div class="opt" style="grid-column:1/-1"><label for="dg">Home ground</label><select id="dg">${GROUNDS.map(g => `<option value="${g.id}" ${g.id === d.ground ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></div></div><div class="row"><button class="btn small" data-a="best">Pick the best for me</button><button class="btn small" data-a="mix">Two from a county at most</button><button class="btn small" data-a="clear">Clear</button></div>`}</div></div>`;
    e.scrollTop = top; const pl = e.querySelector('.plist'); if (pl) pl.scrollTop = at; wire();
  };
  const options = (): Star[] => { const used = new Set(d.picks[code].map((x, i) => (x && i !== slot ? x.county + '|' + x.name : ''))), w = plain(q).trim(); return everyone(code).filter(s => (!from || s.county === from) && (!w || plain(s.name).includes(w)) && !used.has(s.county + '|' + s.name) && (slot > 0 && slot !== 15 ? s.slot !== 0 || !!w : s.slot === 0 || !!w)).sort((a, b) => suits(b, coverSlot(slot)) - suits(a, coverSlot(slot))).slice(0, 80); };
  const wire = () => {
    e.querySelector('.k')?.append(kitPicture(enlist(d).kit, d.name, 130)); app.segs(e, (_, v) => { code = v as Code; slot = -1; draw(); }); for (const b of e.querySelectorAll<HTMLElement>('[data-s]')) b.onclick = () => { slot = +b.dataset.s!; q = ''; from = ''; draw(); if (innerWidth < 760) e.querySelector('.sidep h3')?.scrollIntoView({ block: 'start' }); };
    const players = () => { for (const b of e.querySelectorAll<HTMLElement>('[data-p]')) b.onclick = () => { const [county, name] = b.dataset.p!.split('|'); d.picks[code][slot] = { county, name }; save(); const nx = d.picks[code].findIndex((x, i) => !x && i > slot); slot = nx < 0 ? -1 : nx; q = ''; draw(); }; }; players();
    const s = e.querySelector<HTMLInputElement>('.tools input'), c = e.querySelector<HTMLSelectElement>('.tools select'); if (s) s.oninput = () => { q = s.value; const at = s.selectionStart ?? q.length; draw(); const n = e.querySelector<HTMLInputElement>('.tools input')!; n.focus(); n.setSelectionRange(at, at); }; if (c) c.onchange = () => { from = c.value; draw(); };
    const on = (id: string, f: (v: string) => void) => { const x = e.querySelector<HTMLInputElement>('#' + id); if (x) x.onchange = () => { f(x.value); save(); draw(); }; }; on('dn', v => { d.name = v.trim() || 'Dream Team'; }); on('da', v => { d.a = v; }); on('db', v => { d.b = v; }); on('ds', v => { d.shorts = v; }); on('dp', v => { d.pattern = v as Pattern; }); on('dg', v => { d.ground = v; });
    app.on(e, { done: () => { save(); e.remove(); back(); }, close: () => { slot = -1; draw(); }, drop: () => { d.picks[code][slot] = null; save(); draw(); }, best: () => { d.picks[code] = fill(d.picks[code], code); save(); draw(); }, mix: () => { d.picks[code] = fill(Array(DREAM_SIZE).fill(null), code, everyone(code), 2); save(); draw(); }, clear: () => { d.picks[code] = Array(DREAM_SIZE).fill(null); save(); draw(); } });
  };
  draw(); app.ui.append(e);
}
