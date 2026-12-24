// The half-time and full-time analysis: the numbers side by side, where the shots came from, who did the damage, and what a pundit would say about it.
import type { Meta } from '../game/frame';
import type { Code } from '../data/teams';
import { mark } from '../game/squad';
import { leadOf, total, type ShotMark, type Stats } from '../sim/types';
import { PITCH } from '../sim/pitch';
import { el, esc } from './hud';

const pc = (a: number, b: number) => (b ? Math.round(a / b * 100) : 0);
export const clockAt = (half: number, min: number) => `${Math.min(half < 3 ? 35 * half : 60 + 10 * (half - 2) + 0, Math.floor([0, 0, 35, 70, 80][half] + min) + 1)}'`;
type Line = [string, number, number, string?, string?];

function numbers(S: [Stats, Stats], M: Meta, code: Code): Line[] {
  const h = code === 'hurling', poss = pc(S[0].poss, S[0].poss + S[1].poss), C = M.cards ?? [], n = (s: number, k: string) => C.filter(c => c.side === s && c.kind === k).length;
  const cards = (['yellow', 'black', 'red'] as const).filter(k => C.some(c => c.kind === k)).map(k => [`${k[0].toUpperCase()}${k.slice(1)} cards`, n(0, k), n(1, k)] as Line);
  return [
    ['Possession', poss, 100 - poss, `${poss}%`, `${100 - poss}%`], ['Shots', S[0].shots, S[1].shots], ['Shots that scored', pc(S[0].scores, S[0].shots), pc(S[1].scores, S[1].shots), `${pc(S[0].scores, S[0].shots)}%`, `${pc(S[1].scores, S[1].shots)}%`], ['Wides', S[0].wides, S[1].wides],
    ...(h ? [] : [['Two-pointers', S[0].twoHit, S[1].twoHit, `${S[0].twoHit} of ${S[0].twoTry}`, `${S[1].twoHit} of ${S[1].twoTry}`] as Line]),
    [h ? 'Own puck-outs won' : 'Own kick-outs won', pc(S[0].koWon, S[0].koAll), pc(S[1].koWon, S[1].koAll), `${S[0].koWon} of ${S[0].koAll}`, `${S[1].koWon} of ${S[1].koAll}`],
    ['Passes completed', pc(S[0].passOk, S[0].passes), pc(S[1].passOk, S[1].passes), `${pc(S[0].passOk, S[0].passes)}%`, `${pc(S[1].passOk, S[1].passes)}%`], ['Turnovers lost', S[0].turnovers, S[1].turnovers], ['Frees given away', S[0].frees, S[1].frees], ['Saves', S[0].saves, S[1].saves], ...cards,
  ];
}
/** The attacking half of the pitch, goal at the top, with every shot marked. */
function shotMap(shots: ShotMark[], colour: string, name: string) {
  const W = PITCH.hw * 2, H = 62, at = (q: ShotMark) => [Math.max(1.5, Math.min(W - 1.5, PITCH.hw + q.z)), Math.max(1.5, Math.min(H - 1.5, PITCH.hl - q.x))]; const dot = (q: ShotMark) => { const [x, y] = at(q), t = `<title>${esc(q.p)}, ${q.res === 'two' ? 'two points' : q.res}, ${clockAt(q.half, q.min)}</title>`; return q.res === 'goal' ? `<g>${t}<circle cx="${x}" cy="${y}" r="2.7" fill="#46d689" stroke="#07130d" stroke-width=".5"/><text x="${x}" y="${y + 1.2}" class="g">G</text></g>` : q.res === 'two' ? `<g>${t}<circle cx="${x}" cy="${y}" r="2.3" fill="#ff9d3c" stroke="#07130d" stroke-width=".5"/><text x="${x}" y="${y + 1.1}" class="g">2</text></g>` : q.res === 'point' ? `<circle cx="${x}" cy="${y}" r="1.55" fill="#fff" stroke="#07130d" stroke-width=".4">${t}</circle>` : `<g stroke="#ff8d7c" stroke-width=".8" stroke-linecap="round">${t}<path d="M${x - 1.2} ${y - 1.2}l2.4 2.4M${x + 1.2} ${y - 1.2}l-2.4 2.4"/></g>`; };
  const n = (r: string[]) => shots.filter(q => r.includes(q.res)).length; return `<figure class="map" style="--a:${colour}"><figcaption>${esc(name)}<span>${n(['goal', 'two', 'point'])} scored, ${n(['wide', 'short', 'saved', 'blocked'])} missed</span></figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Where ${esc(name)} shot from"><rect width="${W}" height="${H}" fill="#1d5a34"/><g fill="none" stroke="rgba(255,255,255,.4)" stroke-width=".35"><path d="M0 13H${W}M0 20H${W}M0 45H${W}"/><rect x="${W / 2 - 7}" y="0" width="14" height="4.5"/><rect x="${W / 2 - 9.5}" y="0" width="19" height="13"/><path d="M${W / 2 - 34.64} 20A40 40 0 0 0 ${W / 2 + 34.64} 20"/></g><path d="M${W / 2 - 3.25} .3h6.5" stroke="#fff" stroke-width="1"/>${shots.map(dot).join('')}</svg></figure>`;
}
/** Two or three sentences drawn from the biggest gaps in the numbers. */
export function verdict(S: [Stats, Stats], M: Meta, code: Code, names: [string, string], final: boolean): string[] {
  const d = leadOf(M), L = d >= 0 ? 0 : 1, T = 1 - L, out: [number, string][] = [], poss = S.map((s, i) => pc(s.poss, s.poss + S[1 - i].poss)), acc = S.map(s => pc(s.scores, s.shots)), ko = S.map(s => pc(s.koWon, s.koAll)), k = code === 'hurling' ? 'puck-out' : 'kick-out', w = final ? 'had' : 'have', v = Math.abs(d);
  const level = total(M.score[0]) === total(M.score[1]); const first = level && d ? `Nothing between them until penalties, and ${names[L]} held their nerve.` : d === 0 ? (final ? 'Nothing between them at the end.' : 'Nothing between them.') : v >= 9 ? `${names[L]} ${final ? 'were' : 'are'} well on top, and the gap of ${v} tells you so.` : v <= 3 ? `${names[L]} ${final ? 'got home by' : 'lead by only'} ${v === 1 ? 'a point' : v + ' points'}.` : `${names[L]} ${final ? 'won it by' : 'lead by'} ${v}.`;
  for (const s of [0, 1]) {
    const o = 1 - s, n = names[s], q = names[o]; if (S[s].wides >= 4 && S[s].wides >= S[o].wides + 2) out.push([S[s].wides - S[o].wides + (s === T ? 2 : 0), `${n} ${w} ${S[s].wides} wides, and that ${final ? 'cost them' : 'is what they have to fix'}.`]);
    if (acc[s] - acc[o] > 22 && S[s].shots > 3 && S[o].shots > 3) out.push([(acc[s] - acc[o]) / 9, `${n} ${final ? 'took' : 'are taking'} their chances: ${S[s].scores} scores from ${S[s].shots} shots.`]);
    if (poss[s] >= 57) out.push([(poss[s] - 50) / 3, s === T && d ? `${n} ${w} ${poss[s]}% of the ball and ${final ? 'did not' : 'are not'} mak${final ? 'e' : 'ing'} it count.` : `${n} ${w} ${poss[s]}% of the ball.`]);
    if (S[o].koAll >= 4 && ko[o] < 45) out.push([(50 - ko[o]) / 5, `${q} ${w} won only ${S[o].koWon} of their own ${S[o].koAll} ${k}s, with ${n} pressing up.`.replace('had won', 'won')]);
    if (S[s].frees >= 5 && S[s].frees >= S[o].frees * 1.7) out.push([2.5, `${n} ${final ? 'gave' : 'have given'} away ${S[s].frees} frees. ${final ? 'Too many.' : 'The referee is watching them now.'}`]);
    const g = M.score[s].g; if (g > M.score[o].g && g) out.push([2 + g, `${g === 1 ? 'The goal' : `The ${g} goals`} ${final ? 'made' : g === 1 ? 'is' : 'are'} the difference for ${n}.`]); if (code === 'football' && M.score[s].two > M.score[o].two + 1) out.push([3, `${n} ${final ? 'did' : 'are doing'} the damage from outside the arc, with ${M.score[s].two} two-pointers.`]);
    if (S[s].saves >= 2) out.push([S[s].saves, `${n} can thank their goalkeeper for ${S[s].saves} saves.`]); const red = (M.cards ?? []).find(c => c.kind === 'red' && c.side === s); if (red) out.push([6, `${n} ${final ? 'finished' : 'are down to'} ${final ? 'a man short after' : 'fourteen after'} ${red.p} was sent off.`]);
  }
  return [first, ...out.sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1])];
}
const scoreText = (g: number, p: number) => `${g}-${String(p).padStart(2, '0')}`;
export interface Who { home: string; away: string; colours: [string, string]; people: { name: string }[][] }
/** The body of the review, for the half-time and full-time panels. */
export function analysis(M: Meta, code: Code, who: Who, final: boolean): HTMLElement {
  const S = M.stats, d = leadOf(M), names: [string, string] = [who.home, who.away], root = el('<div class="report"></div>'); if (!S) return root;
  const tally = [0, 1].map(k => { const m = new Map<string, [number, number]>(); for (const q of M.scorers ?? []) if (q.side === k) { const v = m.get(q.p) ?? [0, 0]; if (q.kind === 'goal') v[0]++; else v[1] += q.kind === 'two' ? 2 : 1; m.set(q.p, v); } return [...m].sort((a, b) => b[1][0] * 3 + b[1][1] - a[1][0] * 3 - a[1][1]).slice(0, 7).map(([n, v]) => `<li>${esc(n)}<b>${scoreText(...v)}</b></li>`).join(''); });
  const cards = (M.cards ?? []).map(c => `<li><i class="cd ${c.kind}"></i>${esc(c.p)}<span>${names[c.side]}, ${clockAt(c.half, c.min)}</span></li>`), hurt = (M.sheets ?? []).flatMap((L, s) => L.map((l, i) => (l.hurt ? `<li><i class="cd hurt"></i>${esc(who.people[s][i].name)}<span>${names[s]}, injured</span></li>` : ''))).filter(Boolean);
  const best = (M.sheets ?? []).flatMap((L, s) => L.map((l, i) => ({ s, i, l, v: mark(l, d * (s ? -1 : 1)) }))).filter(x => x.v).sort((a, b) => b.v - a.v || b.l.points - a.l.points), top = best[0], did = top ? [top.l.goals || top.l.points ? scoreText(top.l.goals, top.l.points) : '', top.l.tackles ? `${top.l.tackles} tackle${top.l.tackles > 1 ? 's' : ''} won` : '', top.l.saves ? `${top.l.saves} save${top.l.saves > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ') : '';
  const bars = numbers(S, M, code).map(([n, a, b, x, y]) => { const t = a + b; return `<div class="cmp"><b>${x ?? a}</b><span>${n}</span><b>${y ?? b}</b>${t ? `<i><u style="width:${a / t * 100}%;background:${who.colours[0]}"></u><u style="width:${b / t * 100}%;background:${who.colours[1]}"></u></i>` : ''}</div>`; }).join('');
  const say = verdict(S, M, code, names, final), shots = M.shots ?? [];
  const pages: [string, string][] = [['Match', `<p class="pundit">${say.map(esc).join(' ')}</p><div class="cmps">${bars}</div>${top ? `<p class="motm"><b>${final ? 'Player of the match' : 'Best so far'}</b> ${esc(who.people[top.s][top.i].name)}, ${names[top.s]}, ${top.v.toFixed(1)}${did ? ` (${did})` : ''}</p>` : ''}`],
    ['Shots', `<div class="maps">${[0, 1].map(k => shotMap(shots.filter(q => q.side === k), who.colours[k], names[k])).join('')}</div><p class="key"><span><i style="background:#46d689"></i>Goal</span>${code === 'football' ? '<span><i style="background:#ff9d3c"></i>Two points</span>' : ''}<span><i style="background:#fff"></i>Point</span><span><i class="x">×</i>Missed, saved, blocked or short</span></p>`],
    ['Players', `<div class="two"><div><h3>${names[0]}</h3><ol class="who">${tally[0] || '<li>No scores yet</li>'}</ol></div><div><h3>${names[1]}</h3><ol class="who">${tally[1] || '<li>No scores yet</li>'}</ol></div></div><div class="two"><div><h3>Best on the day</h3><ol class="who">${best.slice(0, 6).map(x => `<li>${esc(who.people[x.s][x.i].name)}<span>${names[x.s]}</span><b>${x.v.toFixed(1)}</b></li>`).join('') || '<li>Too early to say</li>'}</ol></div><div><h3>Cards and injuries</h3><ol class="who">${[...cards, ...hurt].join('') || '<li>None</li>'}</ol></div></div>`]];
  root.innerHTML = `<div class="seg tabs" role="tablist">${pages.map(([n], i) => `<button role="tab" aria-selected="${!i}" class="${i ? '' : 'on'}">${n}</button>`).join('')}</div>${pages.map(([, h], i) => `<div class="page" ${i ? 'hidden' : ''}>${h}</div>`).join('')}`; const tabs = [...root.querySelectorAll<HTMLElement>('.tabs button')], P = [...root.querySelectorAll<HTMLElement>('.page')]; tabs.forEach((b, i) => { b.onclick = () => { tabs.forEach((q, j) => { q.classList.toggle('on', i === j); q.setAttribute('aria-selected', String(i === j)); P[j].hidden = i !== j; }); }; });
  return root;
}
