// The trophy room.
import { team, type Code } from '../data/teams';
import { loadDream } from '../game/custom';
import { CHALLENGES, starsOf } from '../game/challenges';
import { cabinet, type Cup, type Past, type Kind } from '../game/trophies';
import { daysOf, form } from '../game/form';
import type { App } from './app';
import { el, esc } from './hud';

const NAME: Record<Code, string> = { football: 'Gaelic football', hurling: 'Hurling', rules: 'Compromise rules', afl: 'Aussie rules' }, MARK: Record<Kind, string> = { win: 'Biggest win', score: 'Highest score', man: 'Most by one player' };
const side = (id: string) => { try { return id === 'dream' ? { name: loadDream().name, kit: { a: '#ffc93c', b: '#10180f' } } : team(id); } catch { return { name: 'A team', kit: { a: '#666666', b: '#222222' } }; } };
/** The great ones are gold, the rest silver, and a medal is for one man. */
const rank = (w: string) => (/^(Sam Maguire|Liam MacCarthy|All-Ireland|Premiers$)|All-Ireland/.test(w) ? 'gold' : /of the year/.test(w) ? 'medal' : 'silver');
const CUP = '<path d="M14 6h20v10c0 7-4 12-10 12S14 23 14 16z"/><path d="M14 9H7c0 7 3 11 8 12M34 9h7c0 7-3 11-8 12" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M22.3 27h3.4v8h-3.4zM16 35h16v3H16zM13 38h22v4H13z"/>', MEDAL = '<path d="M15 4h7l4 13h-6zM33 4h-7l-4 13h6z" opacity=".7"/><circle cx="24" cy="29" r="12"/><circle cx="24" cy="29" r="8.5" fill="none" stroke="#10180f" stroke-width="1.5" opacity=".5"/>';
const shelf = (c: Cup, n: number) => { const t = side(c.team), r = rank(c.what); return `<li class="cup ${r}"><svg viewBox="0 0 48 46" aria-hidden="true" fill="currentColor">${r === 'medal' ? MEDAL : CUP}</svg><i style="background:linear-gradient(90deg, ${t.kit.a} 50%, ${t.kit.b} 50%)"></i><b>${esc(c.what)}${n > 1 ? ` <em>×&nbsp;${n}</em>` : ''}</b><span>${esc(c.who ? `${c.who}, ${t.name}` : t.name)}, ${c.year}</span></li>`; };

const old = (p: Past) => { const n = (k: number, one: string) => `${k} ${one}${k === 1 ? '' : 's'}`; return `<li><span class="mk"><strong>${esc(p.name)}</strong><small>${NAME[p.code]}, ${esc(side(p.team).name)}, ${p.from === p.to ? p.from : `${p.from} to ${p.to}`}. ${p.apps} played, ${p.code === 'afl' ? n(p.goals, 'goal') : `${p.goals}-${String(p.points).padStart(2, '0')}`}${p.medals ? `, ${n(p.medals, 'medal')}` : ''}</small></span></li>`; };

/** How they are getting on in each game they have played, with a mark for each of the last few results. */
const going = () => { const D = daysOf(localStorage); return (Object.keys(NAME) as Code[]).map(c => [c, form(D, c)] as const).filter(x => x[1]).map(([c, F]) => `<section class="form"><h3>${NAME[c]}: how you are getting on</h3><p class="runs" role="img" aria-label="Last ${F!.last.length}: ${F!.last.map(d => (d.won > 0 ? 'won' : d.won < 0 ? 'lost' : 'drew')).join(', ')}">${F!.last.map(d => `<i class="${d.won > 0 ? 'w' : d.won < 0 ? 'l' : 'd'}">${d.won > 0 ? 'W' : d.won < 0 ? 'L' : 'D'}</i>`).join('')}</p><p>Won ${F!.won} of ${F!.played}.${F!.shooting === null ? '' : ` You score from ${F!.shooting}% of your shots lately${F!.before === null || F!.before === F!.shooting ? '' : `, and it was ${F!.before}% before that`}.`} ${F!.word}</p></section>`).join(''); };

export function trophyRoom(a: App) {
  if (!a.s || a.s.s.mode !== 'demo') a.demo(); const C = cabinet(localStorage), S = starsOf(), stars = CHALLENGES.reduce((n, c) => n + (S[c.id] ?? 0), 0), order = { gold: 0, silver: 1, medal: 2 }, sets = new Map<string, { c: Cup; n: number }>(); for (const c of C.cups) { const k = `${c.code}|${c.what}|${c.team}|${c.who ?? ''}`, o = sets.get(k); sets.set(k, { c, n: (o?.n ?? 0) + 1 }); }
  const L = [...sets.values()].sort((x, y) => order[rank(x.c.what)] - order[rank(y.c.what)] || y.n - x.n || y.c.year - x.c.year), marks = (Object.keys(NAME) as Code[]).filter(c => C.best[c]).map(c => `<section><h3>${NAME[c]}</h3><ol class="who">${(['win', 'score', 'man'] as const).filter(k => C.best[c]![k]).map(k => `<li><span class="mk">${MARK[k]}<small>${esc(C.best[c]![k]!.text)}</small></span><b>${C.best[c]![k]!.n}</b></li>`).join('')}</ol></section>`).join('');
  const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back" data-first>Back</button><h2>Trophy room</h2></header>${L.length ? `<ol class="cups">${L.map(x => shelf(x.c, x.n)).join('')}</ol>` : '<p class="status" style="text-align:left">The shelves are empty. Titles from every season and career are kept here, even after the season is given up.</p><div class="row"><button class="btn" data-a="season">Start a season</button></div>'}<div class="desk">${going()}<section><h3>Challenges</h3><ol class="who"><li>Stars won<b>${stars} of ${CHALLENGES.length * 4}</b></li></ol></section>${C.past ? `<section><h3>Your past players</h3><ol class="who">${C.past.slice().reverse().map(old).join('')}</ol></section>` : ''}${marks || '<section><h3>Records</h3><ol class="who"><li>Play a match against the computer to set the first ones.</li></ol></section>'}</div></div></div>`);
  a.on(e, { back: () => a.home(), season: () => a.season.open() }); a.show(e);
}
