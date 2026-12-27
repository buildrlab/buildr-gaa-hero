// The friends' cup: who is in it, the draw, and on to each match in turn.
import { ground, homeOf } from '../data/grounds';
import { canPlay, pickKits, team, teamsFor, type Code } from '../data/teams';
import { MOST_FRIENDS, champion, draw, enter, nextTie, roundName, shuffled, sizeFor, validCup, wordFor, type Entry, type FriendsCup, type Next } from '../game/friends';
import type { Session, Setup } from '../game/session';
import { collect } from '../game/trophies';
import { startMatch } from '../afl/match';
import { makePanel, strengthOf } from '../sim/people';
import { Match } from '../sim/match';
import { penGoals, scoreline, total, type Level, type Score } from '../sim/types';
import type { Weather } from '../render/field';
import { kitPicture } from '../render/kit';
import { lengthsOf, type App } from './app';
import { el, esc } from './hud';

const KEY = 'gaa-hero-friends', LEVELS: [Level, string][] = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard'], ['advanced', 'Advanced']];
const CODES: [Code, string][] = [['football', 'Football'], ['hurling', 'Hurling'], ['afl', 'Aussie rules']];
type End = { score: [Score, Score]; pens?: Match['pens'] };

export class FriendsUI {
  s: FriendsCup | null = null; /** The match on the field now belongs to the cup. */ live = false; /** What the last match meant, for the page after it. */ word = ''; private who: Entry[] = []; private even = true;
  constructor(public app: App) { this.read(); }
  read() { this.s = null; try { const x = JSON.parse(localStorage.getItem(KEY) ?? 'null') as unknown; if (validCup(x)) this.s = x; } catch { /* starts afresh */ } }
  private keep() { try { if (this.s) localStorage.setItem(KEY, JSON.stringify(this.s)); else localStorage.removeItem(KEY); } catch { /* private window */ } }
  get line() { const n = this.s && nextTie(this.s); return n ? `${roundName(this.s!, n.round)} next` : 'Take turns on one device'; }
  get fixtureId() { const n = this.s && nextTie(this.s); return n ? `${KEY}|${this.s!.seed}|${n.round}|${n.at}` : ''; }
  open() { const a = this.app; if (!a.s || a.s.s.mode !== 'demo') a.demo(); if (this.s) this.hub(); else this.begin(); }

  // ---------- who is in it
  private free(code: Code) { const L = teamsFor(code).filter(t => canPlay(t.id, code)).map(t => ({ t, v: strengthOf(makePanel(t.id, code)) })).sort((x, y) => y.v - x.v); return L.map(x => x.t.id); }
  private begin() {
    const a = this.app, p = a.p; if (p.code === 'rules') p.code = 'football'; const LN = lengthsOf(p.code); if (!LN.some(x => x[0] === p.half)) p.half = LN[1][0]; const top = this.free(p.code), used = new Set<string>();
    if (!this.who.length) this.who = [{ name: 'Player 1', team: p.home }, { name: 'Player 2', team: p.away }]; for (const w of this.who) { if (!canPlay(w.team, p.code) || used.has(w.team)) w.team = top.find(t => !used.has(t) && !this.who.some(q => q.team === t))!; used.add(w.team); }
    const W = this.who, spare = sizeFor(W.length, this.alone()) - W.length, e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Back</button><h2>Friends’ cup</h2><button class="btn go" data-a="go" data-first>Make the draw</button></header><p class="status" style="text-align:left">A knock-out for two to eight of you on this device. ${spare ? `The computer’s teams fill the other ${spare === 1 ? 'place' : `${spare} places`}.` : 'Every place is taken by one of you.'}</p>
      <ol class="mates">${W.map((w, i) => { const t = team(w.team); return `<li><i style="background:linear-gradient(90deg, ${t.kit.a} 50%, ${t.kit.b} 50%)"></i><input type="text" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(w.name)}" aria-label="Name of player ${i + 1}" data-name="${i}"><button class="btn small" data-team="${i}" aria-label="Change ${esc(t.name)} for another team">${esc(t.name)}</button>${W.length > 2 ? `<button class="btn small x" data-out="${i}" aria-label="Take ${esc(w.name)} out">×</button>` : ''}</li>`; }).join('')}</ol>${W.length < MOST_FRIENDS ? '<div class="row"><button class="btn small" data-a="more">Add a friend</button></div>' : ''}
      <div class="opts"><div class="opt"><span>Game</span>${a.seg('code', CODES, p.code)}</div><div class="opt"><span>The computer’s level</span>${a.seg('level', LEVELS, p.level)}</div><div class="opt"><span>Minutes in each ${p.code === 'afl' ? 'quarter' : 'half'}</span>${a.seg('half', LN, p.half)}</div><div class="opt"><span>Uneven teams</span>${a.seg('even', [[1, 'Bring the weaker up'], [0, 'As they are']] as [number, string][], this.even ? 1 : 0)}</div></div></div></div>`);
    const redraw = (focus = '') => { const top = e.scrollTop; a.save(); this.begin(); a.screen!.scrollTop = top; if (focus) a.screen!.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true }); };
    for (const i of e.querySelectorAll<HTMLInputElement>('[data-name]')) { i.oninput = () => { W[+i.dataset.name!].name = i.value; }; i.onfocus = () => { if (/^Player \d$/.test(i.value)) i.select(); }; }
    for (const b of e.querySelectorAll<HTMLElement>('[data-out]')) b.onclick = () => { W.splice(+b.dataset.out!, 1); redraw('[data-a=more]'); };
    for (const b of e.querySelectorAll<HTMLElement>('[data-team]')) b.onclick = () => { const k = +b.dataset.team!; a.pick(id => { const other = W.findIndex((w, i) => i !== k && w.team === id); if (other >= 0) W[other].team = W[k].team; W[k].team = id; redraw(`[data-team="${k}"]`); }, { title: `Choose a team for ${esc(W[k].name.trim() || `Player ${k + 1}`)}`, only: ['county', 'club'] }); };
    a.segs(e, (k, v) => { if (k === 'code') { a.recode(v as Code); redraw('[data-first]'); } else if (k === 'level') p.level = v as Level; else if (k === 'half') p.half = +v; else this.even = v === '1'; a.save(); });
    a.on(e, { back: () => a.home(), more: () => { let n = W.length + 1; while (W.some(w => w.name === `Player ${n}`)) n++; W.push({ name: `Player ${n}`, team: '' }); redraw(`[data-name="${W.length - 1}"]`); }, go: () => this.start() }); a.show(e);
  }
  /** A phone or tablet with no controller: one set of controls between everybody. */
  private alone() { const a = this.app; return a.coarse && ![...navigator.getGamepads?.() ?? []].some(q => q?.connected); }
  private start() {
    const p = this.app.p, seed = Math.floor(Math.random() * 1e9), F = this.who.map((w, i) => ({ name: w.name.trim() || `Player ${i + 1}`, team: w.team })), own = F.map(f => strengthOf(makePanel(f.team, p.code))), mid = own.reduce((x, y) => x + y, 0) / own.length;
    const near = teamsFor(p.code).filter(t => canPlay(t.id, p.code) && !F.some(f => f.team === t.id)).map(t => ({ id: t.id, off: Math.abs(strengthOf(makePanel(t.id, p.code)) - mid) })).sort((x, y) => x.off - y.off).slice(0, 12).map(x => x.id);
    this.s = draw({ code: p.code, level: p.level, half: p.half, even: this.even, seed }, F, shuffled(near, seed + 1), this.alone()); this.keep(); this.hub();
  }

  // ---------- the draw
  private label(k: number) { if (k < 0) return 'To be decided'; const e = this.s!.entries[k]; return `${esc(team(e.team).name)}${e.name ? ` <small>${esc(e.name)}</small>` : ''}`; }
  hub() {
    const s = this.s!, a = this.app, n = nextTie(s), W = champion(s), E = (k: number) => s.entries[k]; this.keep(); const X = n ? [E(n.tie.a), E(n.tie.b)] : [], T = X.map(x => team(x.team)), both = X.length === 2 && !!X[0].name && !!X[1].name, one = X.findIndex(x => x.name), apart = this.alone();
    const bracket = s.rounds.map((R, r) => `<section><h3>${roundName(s, r)}${R.length > 1 ? 's' : ''}</h3>${R.map((t, i) => `<div class="tie${n && n.round === r && n.at === i ? ' on' : ''}">${[t.a, t.b].map((k, j) => `<div class="${t.win === undefined ? '' : t.win === k ? 'w' : 'l'}"><span>${this.label(k)}</span><b>${t.score ? t.score[j] + (t.pens && t.win === k ? ' (pens)' : '') : ''}</b></div>`).join('')}</div>`).join('')}</section>`).join('');
    const go = !n ? '' : one < 0 ? '' : both ? (apart ? '' : '<button class="btn go" data-a="both" data-first>Play the match</button>') : '<button class="btn go" data-a="one" data-first>Play the match</button>';
    const words = !n ? '' : both ? (apart ? s.code === 'afl' ? `Two of you meet, and this device has one set of controls. Decide who takes them, and the computer plays for the other. With a controller connected, you can both play.` : `Two of you meet. Settle it with frees or penalties, handing the ${Math.min(innerWidth, innerHeight) > 600 ? 'screen' : 'phone'} over after every kick. Or one of you plays the match, and the computer plays for the other.` : `${esc(X[0].name)} against ${esc(X[1].name)}. Here is what each of you plays with.`) : one >= 0 ? `${esc(X[one].name)}, you’re up, against the computer.` : 'Two of the computer’s teams.';
    const jobs = !n ? '' : [...(both && apart ? [...(s.code === 'afl' ? [] : ['<button class="btn go" data-a="frees" data-first>Take turns at frees</button><button class="btn go" data-a="pens">Take turns at penalties</button>']), ...X.map((x, i) => `<button class="btn${i || s.code !== 'afl' ? '' : ' go'}" data-a="as${i}"${i || s.code !== 'afl' ? '' : ' data-first'}>${esc(x.name)} plays</button>`)] : []), `<button class="btn${one < 0 ? ' go' : ''}" data-a="sim"${one < 0 ? ' data-first' : ''}>${one < 0 ? 'Get the result' : 'Skip this match'} <small>The computer plays it</small></button>`].join('');
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Menu</button><h2>Friends’ cup</h2>${W ? '<button class="btn go" data-a="again" data-first>Play another cup</button>' : go}</header>
      ${W ? `<div class="next" style="--a:${team(W.team).kit.a};--b:${team(W.team).kit.b}"><div class="kits"></div><div><div class="who">Champions</div><h3>${W.name ? esc(W.name) : esc(team(W.team).name)}</h3><p>${W.name ? `${esc(W.name)} won it with ${esc(team(W.team).name)}. The cup is in the trophy room.` : `The computer won it with ${esc(team(W.team).name)}. You’ll want to put that right.`}</p></div></div>` : `<div class="next" style="--a:${T[0].kit.a};--b:${T[1].kit.a}"><div class="kits"></div><div><div class="who">${roundName(s, n!.round)}</div><h3>${esc(T[0].name)} v ${esc(T[1].name)}</h3><p>${words}</p>${both && !apart ? ([0, 1] as const).map(i => `<p class="hands"><b>${esc(X[i].name)}</b> ${a.hands(i)}</p>`).join('') : ''}<p>${esc(ground(this.where(n!)).name)}, ${esc(ground(this.where(n!)).town)}. ${s.code === 'afl' ? 'Extra time if level.' : 'Extra time and penalties if level.'}</p></div></div><div class="row jobs">${jobs}</div>`}
      <div class="draw">${bracket}</div>${W ? '' : '<div class="row"><button class="btn small" data-a="drop">Give up this cup</button></div>'}</div></div>`), kits = e.querySelector('.kits')!, af = s.code === 'afl';
    if (W) kits.append(kitPicture(team(W.team).kit, team(W.team).irish, 130, af)); else { const K = pickKits(T[0], T[1]); kits.append(kitPicture(K.home, T[0].irish, 110, af), kitPicture(K.away, T[1].irish, 110, af)); }
    let sure = false; a.on(e, { back: () => a.home(), both: () => this.play(n!, 'local', 0), one: () => this.play(n!, 'cpu', one as 0 | 1), frees: () => this.play(n!, 'cpu', 0, 'frees'), pens: () => this.play(n!, 'cpu', 0, 'pens'), as0: () => this.play(n!, 'cpu', 0), as1: () => this.play(n!, 'cpu', 1), sim: () => this.skip(n!, e), again: () => { this.who = s.entries.filter(x => x.name).map(x => ({ ...x })); this.s = null; this.keep(); this.begin(); }, drop: () => { if (!sure) { sure = true; e.querySelector('[data-a=drop]')!.textContent = 'Press again to give it up'; return; } this.s = null; this.keep(); this.open(); } }); a.show(e);
  }

  // ---------- on to the field
  private where(n: Next) { const s = this.s!; return n.round === s.rounds.length - 1 ? (s.code === 'afl' ? 'afl:mcg' : 'croke') : homeOf(team(s.entries[n.tie.a].team), s.code); }
  private setupFor(n: Next, mode: 'cpu' | 'local', side: 0 | 1): Setup {
    const s = this.s!, a = this.app, [home, away] = [n.tie.a, n.tie.b].map(k => s.entries[k].team), last = n.round === s.rounds.length - 1, wx = (last ? 'sunny' : ['sunny', 'cloudy', 'evening', 'rain', 'sunny', 'night'][(s.seed + n.at + n.round * 3) % 6]) as Weather; a.p.code = s.code;
    return Object.assign(a.setup(mode), { code: s.code, home, away, mySide: side, level: s.level, halfSecs: s.half * 60, ground: this.where(n), weather: wx, wet: wx === 'rain' ? 1 : 0, extraTime: true, trophy: last, title: `Friends’ cup ${roundName(s, n.round).toLowerCase()}`, names: mode === 'local' ? [s.entries[n.tie.a].name, s.entries[n.tie.b].name] : undefined, squads: a.sides({ code: s.code, home, away, even: s.even }) } as Partial<Setup>);
  }
  /** `turns`: two friends with one phone settle it with frees or penalties, one kick each at a time. */
  private play(n: Next, mode: 'cpu' | 'local', side: 0 | 1, turns?: 'frees' | 'pens') {
    if (this.app.carryOn(this.fixtureId)) return; const o = this.setupFor(n, mode, side); if (turns) Object.assign(o, { turns: true, shootout: true, halfSecs: 240, names: [n.tie.a, n.tie.b].map(k => this.s!.entries[k].name) }, turns === 'frees' ? { frees: true } : {});
    this.keep(); this.app.kick(o, this.fixtureId); this.live = true; }
  private skip(n: Next, e: HTMLElement) {
    const b = e.querySelector<HTMLButtonElement>('[data-a=sim]')!; b.disabled = true; b.textContent = 'Playing it'; const o = this.setupFor(n, 'cpu', 0), q = { ...o, halfSecs: Math.min(o.halfSecs, 360), human: [false, false] as [boolean, boolean], hawkeye: false }, m: Match = o.code === 'afl' ? startMatch(q) : new Match(q); let k = 0;
    const go = () => { if (this.app.screen !== e) return; const t = performance.now(); while (m.phase !== 'full' && performance.now() - t < 24 && k++ < 9e5) { if (m.phase === 'break') m.resume(); m.step(); } if (m.phase !== 'full' && k < 9e5) return void setTimeout(go); this.settle(n, m); this.hub(); }; setTimeout(go);
  }
  finished(q: Session) { if (!this.live || !this.s) return false; this.live = false; const n = nextTie(this.s); if (!n) return false; this.settle(n, q.statsF?.m ?? q.b.m, !!q.s.shootout); this.word = wordFor(this.s, n); return true; }
  private settle(n: Next, m: End, only = false) {
    const s = this.s!, g = m.pens && !m.pens.spots ? penGoals(m.pens) : null, d = g ? g[0] - g[1] : total(m.score[0]) - total(m.score[1]); enter(s, n, (only && g ? g.map(String) : m.score.map(scoreline)) as [string, string], d > 0 ? 0 : d < 0 ? 1 : (s.seed + n.at) % 2 as 0 | 1, !!g);
    const W = champion(s); if (W?.name) collect(localStorage, { me: W.team, code: s.code, seed: s.seed, honours: [{ year: new Date().getFullYear(), what: 'Friends’ cup' }], hero: { name: W.name }, once: true }); this.keep();
  }
}
