// The Aussie rules career on screen: making a player, the draft, the week ahead, and what the end of the year brings.
import { isKnown } from '../data/clubs';
import { ROLES, afterAflDay, aflAt, aflMan, aflNameProblem, aflOvr, aflPerson, aflTask, aflTotals, draftOrder, joinClub, lifeline, newAflHero, offersFor, toBeatAt, turnAflYear, validAflHero, withHero, type AflHero } from '../afl/career';
import { PLACE, ROLE_NAME } from '../afl/league';
import { averageOf, folkOf, isFinals, ladder, marksOf, matchName, mine, newAfl, nextAfl, ordinal, pickAfl, pointsOf, scoreOf, standingAfl, teamOfYear, type Fix, type Score } from '../afl/season';
import { ground } from '../data/grounds';
import { pickKits, rating, team, type Code } from '../data/teams';
import { remember } from '../game/trophies';
import { trophyRoom } from './trophies';
import { dayOf, farewell, soFar, SKILLS, costOf, improve, spendAll, levelOf, skillName, skillNote, suggestName } from '../game/career';
import type { Session, Setup } from '../game/session';
import { available } from '../game/squad';
import { kitPicture } from '../render/kit';
import type { Level, Sheet } from '../sim/types';
import { AflSeasonUI, name, plural, type Saved } from './aflseason';
import { lengthsOf, type App } from './app';
import { el, esc } from './hud';
import { LEVEL_NAMES, nudgeLine, nudged, pileLine, changeLevel } from './season';

type Life = Saved & { hero: AflHero };
/** What each job is, for somebody who has never seen the game. */
const JOBS: Record<string, string> = { M: 'Follows the ball all over the ground. Seven start, so it is the easiest place to win.', F: 'Small and quick, close to goal. Three start.', T: 'Tall, marks the ball in front of goal and kicks the big scores. Three start.', D: 'Small and quick, takes the ball out of defence. Four start.', K: 'Tall, and minds the best forward they have. Two start.', R: 'The tallest, who jumps at every ball-up. Only one starts, so it is the hardest place to win.' };

export class AflCareerUI extends AflSeasonUI {
  constructor(app: App) { super(app, 'gaa-hero-afl-career'); }
  protected kind = 'career' as const;
  valid(x: unknown) { const s = x as Life; return super.valid(x) && validAflHero(s.hero) && s.hero.club === s.me && aflAt(s.men, s.hero) >= 0; }
  private get h() { return (this.s as Life).hero; }
  get line() { return this.s ? `${esc(this.h.name)}, ${name(this.s.me)} ${this.s.year}` : 'Drafted at 18, all the way to the Grand Final'; }
  private draft = { name: '', given: '', role: 'M', way: 'draft' };
  private gaelic(code: Code = 'football') { this.app.p.code = code; this.app.save(); this.app.career.open(); }

  // ---------- making a player
  protected begin() {
    const a = this.app, p = a.p, D = this.draft, L = lengthsOf('afl'); p.code = 'afl'; if (!team(p.home)?.au) p.home = 'afl:geelong'; if (!L.some(x => x[0] === p.half)) p.half = 3.5; const t = team(p.home), pick = D.way === 'pick'; const named = () => suggestName('', n => isKnown(n) || !!aflNameProblem(n)); if (!D.name.trim() || D.name === D.given) D.name = D.given = named();
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Back</button><h2>Your career</h2><button class="btn go" data-a="go">${pick ? 'Start' : 'Enter the draft'}</button></header>
      <p class="status" style="text-align:left">You are 18. In matches you play as this one man. You start on the bench, and you have to play your way into the side. Injuries, form and results are made up by the game.</p>
      <div class="opts"><div class="opt"><span>Game</span>${a.seg('code', [['football', 'Football'], ['hurling', 'Hurling'], ['afl', 'Aussie rules']] as [Code, string][], 'afl')}</div><div class="opt"><label for="who">Name</label><input id="who" type="text" maxlength="26" autocomplete="off" placeholder="First name and surname" value="${esc(D.name)}"><div class="row namer"><button class="btn small" data-a="name">Another name</button><p class="bad" role="alert"></p></div></div><div class="opt"><label for="pos">Position</label><select id="pos">${ROLES.map(r => `<option value="${r}" ${r === D.role ? 'selected' : ''}>${ROLE_NAME[r]}</option>`).join('')}</select><small class="job">${JOBS[D.role]}</small></div><div class="opt"><span>Your club</span>${a.seg('way', [['draft', 'Let the draft decide'], ['pick', 'Choose it']], D.way)}</div><div class="opt"><span>Controls</span>${a.seg('simple', [[1, 'Simple, two buttons'], [0, 'Full']] as [number, string][], p.simple ? 1 : 0)}</div><div class="opt"><span>Level</span>${a.seg('level', LEVEL_NAMES, p.level)}</div><div class="opt"><span>Minutes in each quarter</span>${a.seg('half', L, p.half)}</div></div>
      ${pick ? `<div class="versus" style="grid-template-columns:minmax(0,560px)"><div class="side" style="--a:${t.kit.a};--b:${t.kit.b}"><div class="who">Your club</div><h3>${esc(t.name)}</h3><div class="ir">${esc(t.irish)}</div><div class="bars">${a.lines(t.id)}</div><div class="row" style="grid-column:1/-1"><button class="btn small" data-a="pick">Change club</button></div></div></div>` : '<p class="status" style="text-align:left">In the draft the weakest club picks first. You will find out who wants you.</p>'}</div></div>`);
    e.querySelector('.side')?.prepend(kitPicture(t.kit, t.irish, 150, true)); const who = e.querySelector<HTMLInputElement>('#who')!, pos = e.querySelector<HTMLSelectElement>('#pos')!; who.oninput = () => { D.name = who.value; }; pos.onchange = () => { D.role = pos.value; e.querySelector('.job')!.textContent = JOBS[D.role]; };
    a.segs(e, (k, v) => { if (k === 'code') { if (v !== 'afl') this.gaelic(v as Code); return; } if (k === 'way') { D.way = v; this.begin(); return; } if (k === 'level') p.level = v as Level; else if (k === 'simple') p.simple = v === '1'; else p.half = +v; a.save(); });
    a.on(e, { name: () => { D.name = D.given = who.value = named(); e.querySelector('.bad')!.textContent = ''; }, back: () => a.home(), pick: () => a.pick(id => { p.home = id; a.save(); this.begin(); }), go: () => {
      const n = D.name.trim().replace(/\s+/g, ' '), bad = aflNameProblem(n, pick ? p.home : ''); if (bad) { e.querySelector('.bad')!.textContent = bad; who.focus(); return; }
      if (pick) { this.join(newAflHero(n, D.role, p.home)); this.hub(); return; } const at = Math.floor(Math.random() * 18), h = newAflHero(n, D.role, draftOrder()[at], at + 1); this.join(h); this.draftDay(h);
    } }); a.show(e);
  }
  private draftDay(h: AflHero) {
    const a = this.app, t = team(h.club), e = el(`<div class="screen full"><div class="setup"><header><h2>Draft night</h2><button class="btn go" data-a="go" data-first>Meet the team</button></header><div class="next" style="--a:${t.kit.a};--b:${t.kit.b}"><div class="kits"></div><div><div class="who">Pick number ${h.draft}</div><h3>${esc(h.name)}, ${esc(t.name)}</h3><p>${esc(t.name)} take you with pick ${h.draft}. You will wear number ${h.num}. They are rated ${rating(t, 'afl')}, and play at ${esc(ground(t.ground).name)}.</p></div></div></div></div>`);
    e.querySelector('.kits')!.append(kitPicture(t.kit, t.irish, 130, true)); a.on(e, { go: () => this.hub() }); a.show(e);
  }
  /** A year with a club he was not with before. */
  private join(h: AflHero, year?: number, old?: Saved) {
    const p = this.app.p, s = newAfl(h.club, old?.level ?? p.level, old?.half ?? p.half, Math.floor(Math.random() * 1e9), year); if (old) s.honours = old.honours; s.men.push(aflMan(h)); this.s = Object.assign(s, { pick: [], news: [], last: '', hero: h }) as Life; this.side(); this.keep();
  }

  // ---------- who plays
  /** The coach picks on merit each week. A fit man of his age is always worth a place on the bench. */
  protected side() { const s = this.s!, k = aflAt(s.men, this.h); s.men[k].who = aflPerson(this.h); const P = folkOf(s); s.pick = withHero(pickAfl(s.men, P), k, available(s.men[k]), P); return s.pick; }
  protected setupFor(f: Fix): Setup { const o = super.setupFor(f), s = this.s!, at = s.pick.indexOf(aflAt(s.men, this.h)); if (at >= 0) o.hero = { side: o.mySide, name: this.h.name, slot: at, want: `The coach wants: ${aflTask(this.h, s.half).text}` }; return o; }
  /** From the bench: the first quarter goes by with only the score to look at. */
  protected play(f: Fix): boolean {
    const s = this.s!; if (super.play(f)) return true; if (s.pick.indexOf(aflAt(s.men, this.h)) < 18) return false; const a = this.app, q = a.s!;
    const e = el(`<div class="panel"><h2>On the bench</h2><p class="status" style="text-align:left">You watch the first quarter from the sideline. Be ready.</p><div class="final"><div><h3>${name(f.a)}</h3><div class="n" data-n="0">0.0 (0)</div></div><span class="cond" data-n="t">0 min</span><div><h3>${name(f.b)}</h3><div class="n" data-n="1">0.0 (0)</div></div></div></div>`); a.show(e);
    const go = () => { if (a.s !== q || a.screen !== e) return; const done = q.watchHalf(), m = q.b.m; for (const k of [0, 1]) e.querySelector(`[data-n="${k}"]`)!.textContent = scoreOf([m.score[k].g, m.score[k].p]); e.querySelector('[data-n=t]')!.textContent = `${Math.min(20, Math.floor(m.min))} min`; if (done) a.close(); else setTimeout(go, 30); }; setTimeout(go, 400); return false;
  }
  /** Set while a match that a person played, not the computer, goes into the books. */ private person = false;
  finished(q: Session) { this.person = true; try { return super.finished(q); } finally { this.person = false; } }
  protected settle(f: Fix, score: [Score, Score], sheets: [Sheet[], Sheet[]]) {
    const s = this.s!, h = this.h, k = aflAt(s.men, h), at = s.pick.indexOf(k), home = f.a === s.me, S = sheets[home ? 0 : 1], P = folkOf(s), margin = (pointsOf(score[0]) - pointsOf(score[1])) * (home ? 1 : -1), rate = marksOf(S, s.pick.map(i => P[i].role ?? 'M'), this.person ? at : -1), marks = S.map(l => rate(l, margin)), seed = s.seed + s.past.length * 13; s.train = 'rest';
    super.settle(f, score, sheets); const R = s.men[k].rated; if (at >= 0 && marks[at] > 0 && R.length) R[R.length - 1] = marks[at]; afterAflDay(h, at >= 0 ? S[at] : undefined, at >= 0 ? marks[at] : 0, margin, at >= 0 && marks[at] > 0 && marks[at] >= Math.max(...marks), s.half, seed); s.men[k].who = aflPerson(h); this.keep();
  }

  /** For the quarter-time and full-time pages: how he himself is doing. */
  you(q: Session, final: boolean) { const s = this.s; if (!s) return ''; if (final) return dayOf(this.h.said); return soFar(aflTask(this.h, s.half), q.sheetsNow()?.sheets?.[q.s.mySide]?.[s.pick.indexOf(aflAt(s.men, this.h))], 'coach'); }

  // ---------- the week ahead
  protected hub() {
    const s = this.s!, a = this.app, h = this.h, f = mine(s); if (!f) return this.yearEnd(); const pick = this.side(); this.keep(); const k = aflAt(s.men, h), m = s.men[k], at = pick.indexOf(k), fit = available(m), home = f.a === s.me, me = team(s.me), them = team(home ? f.b : f.a), G = ground(f.ground), tot = aflTotals(h, m), T = ladder(s);
    const job = ROLE_NAME[h.role].toLowerCase(), role = !fit ? `You are out injured: ${m.what.toLowerCase()}, ${plural(m.out, 'week')}.` : at < 18 ? `You start at ${PLACE[at].toLowerCase()}.` : 'You start on the bench. The first quarter goes by quickly, and you come on for the second.';
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Menu</button><h2>${esc(h.name)}</h2>${fit ? '<button class="btn go" data-a="play" data-first>Play</button>' : '<button class="btn go" data-a="sim" data-first>On to the next match</button>'}</header>
      ${s.last ? `<p class="lead last"><b>${esc(s.last)}</b></p>` : s.past.length || !fit ? '' : '<p class="lead">Press <b>Play</b> when you are ready. Everything else here can wait.</p>'}${s.last && h.said.length ? `<p class="lead you"><b>You</b> ${esc(dayOf(h.said))}</p>` : ''}${nudgeLine(s, 'afl') || pileLine(h.xp)}<div class="next" style="--a:${me.kit.a};--b:${them.kit.a}"><div class="kits"></div><div><div class="who">${esc(matchName(s, f))}, ${s.year}</div><h3>${name(f.a)} v ${name(f.b)}</h3><p>${esc(G.name)}, ${esc(G.town)}. ${isFinals(s) ? 'Extra time if level.' : 'Four points for a win, two for a draw.'} ${esc(them.name)} are rated ${this.rate(them.id)}, ${esc(me.name)} ${this.rate(me.id)}.</p><p><b>${role}</b></p>${fit ? `<p>The coach wants: ${esc(aflTask(h, s.half).text)}</p>` : ''}</div></div>
      <div class="desk"><section><h3>Skills <small>${plural(h.xp, 'point')} to spend</small></h3>${h.xp ? '<button class="btn small spend" data-a="spend">Spend them for me</button>' : ''}<div class="skills">${SKILLS.map(q => { const v = levelOf(h, q), c = costOf(v); return `<div title="${esc(skillNote(q, 'afl'))}"><span>${skillName(q, 'afl')}</span><small class="why">${esc(skillNote(q, 'afl'))}</small><i><u style="width:${v}%"></u></i><em>${v}</em><button class="btn small" data-up="${q.id}" ${!c || c > h.xp ? 'disabled' : ''} aria-label="Improve ${skillName(q, 'afl')} for ${c} points">${c ? `+1 <small>${c} point${c === 1 ? '' : 's'}</small>` : 'Top'}</button></div>`; }).join('')}</div></section>
      <section><h3>You</h3><ol class="who"><li>${ROLE_NAME[h.role]}, aged ${h.age}<b>Rated ${aflOvr(h)}</b></li><li>${name(h.club)}, number ${h.num}${h.draft ? `<b>Draft pick ${h.draft}</b>` : ''}</li><li>Played<b>${tot.apps}</b></li><li>Goals<b>${tot.goals}</b></li><li>Best player on the ground<b>${h.potm}</b></li>${h.best ? `<li>Best mark<b>${h.best.toFixed(1)}</b></li>` : ''}<li>${esc(this.near(at, job))}</li><li>Your mark out of ten goes up for kicks, handballs, marks, tackles and goals, against what your position usually gets. Frees given away bring it down.</li></ol></section>
      <section><h3>What they are saying</h3><ol class="who news">${h.said.slice(0, 1).map(x => `<li>${esc(x)}</li>`).join('')}${s.last ? '' : `<li>${esc(h.log.length ? `A new year with ${me.name}.` : `Welcome to ${me.name}. Your first job is to win a place in the side.`)}</li>`}</ol></section><section><h3>${isFinals(s) ? esc(s.week.name) : 'Ladder'}</h3>${isFinals(s) ? this.lines(s.week.fx) : this.table(T)}</section></div>
      <div class="row jobs"><button class="btn" data-a="results">Ladder and results</button><button class="btn" data-a="stats">Player form</button>${fit ? '<button class="btn" data-a="sim">Skip this match <small>The computer plays it</small></button>' : ''}</div><div class="row"><button class="btn small" data-a="level">Level and length</button><button class="btn small" data-a="all">All your careers</button><button class="btn small" data-a="drop">End this career</button></div></div></div>`);
    const K = pickKits(team(f.a), team(f.b)); e.querySelector('.kits')!.append(kitPicture(K.home, team(f.a).irish, 110, true), kitPicture(K.away, team(f.b).irish, 110, true));
    for (const b of e.querySelectorAll<HTMLElement>('[data-up]')) b.onclick = () => { if (!improve(h, b.dataset.up!)) return; const top = e.scrollTop; this.keep(); this.hub(); a.screen!.scrollTop = top; const q = a.screen!.querySelector<HTMLButtonElement>(`[data-up=${b.dataset.up}]`); if (q && !q.disabled) q.focus(); };
    let sure = false; a.on(e, { nudge: () => { nudged(s, 'afl'); this.keep(); this.hub(); }, spend: () => { const top = e.scrollTop; spendAll(h, SKILLS, aflOvr); this.keep(); this.hub(); a.screen!.scrollTop = top; }, back: () => a.home(), play: () => this.play(f), sim: () => this.skip(f, e), results: () => this.results(), stats: () => this.form(), level: () => changeLevel(a, s, lengthsOf('afl'), 'Minutes in each quarter', () => { this.keep(); this.hub(); }), all: () => a.saves.open('career', () => this.open()), drop: () => { if (!sure) { sure = true; e.querySelector('[data-a=drop]')!.textContent = 'Press again to end it for good'; return; } remember(localStorage, { name: h.name, log: [...h.log, { year: s.year, team: s.me, apps: m.apps, goals: m.goals, points: 0 }] }, 'afl', s.honours.length); this.s = null; this.keep(); this.open(); } }); a.show(e);
  }
  /** How near he is to starting. */
  private near(at: number, job: string) { const h = this.h, bar = toBeatAt(h.club, h.role), q = { ...h, at: { ...h.at } }; spendAll(q, SKILLS, aflOvr); const then = aflOvr(q); return at >= 0 && at < 18 ? 'You are in the starting side' : aflOvr(h) > bar ? `You are good enough to start. Stay fit and keep your form` : `To start as a ${job} you must pass a man rated ${bar}. You are ${aflOvr(h)}${then > aflOvr(h) ? `, and spending your skill points makes you ${then}` : ''}`; }

  // ---------- the year is over
  protected yearEnd() {
    const s = this.s as Life, a = this.app, h = this.h, m = s.men[aflAt(s.men, h)], S = teamOfYear(s), medal = (what: string) => { if (!s.honours.some(x => x.year === s.year && x.what === what)) s.honours.push({ year: s.year, what }); }, full = m.rated.length >= 8;
    if (S.team.some(x => x.mine && x.name === h.name)) { medal('Team of the year'); if (S.best.mine && S.best.name === h.name) medal('Player of the year'); } if (full && averageOf(m) >= Math.max(...s.men.filter(x => x.rated.length >= 8).map(averageOf))) medal('Club best and fairest'); if (m.goals > 0 && m.goals >= Math.max(...s.men.map(x => x.goals))) medal('Club leading goalkicker'); this.keep();
    const what = structuredClone(h), turn = turnAflYear(what, m, s.year), offers = turn === 'stay' ? offersFor(what, s.year) : [], to = turn === 'out' ? lifeline(what) : h.club, avg = averageOf(m), sum = aflTotals(what), won = s.honours.filter(q => q.year === s.year), t = team(to);
    const head = { stay: offers.length ? 'Other clubs want you' : 'You keep your place', out: 'Your club has let you go', retire: 'The end of the road' }[turn], say = { stay: offers.length ? `${team(h.club).name} want to keep you. You can stay, or take an offer. Both sides below would start you.`.replace('Both sides below would start you', offers.length > 1 ? 'Both of the clubs below would start you' : 'The club below would start you') : `${team(h.club).name} want you back for ${s.year + 1}.`, out: `${t.name} give you another chance for ${s.year + 1}.`, retire: `At ${what.age}, it is time to hang up the boots. ${farewell(sum.apps, s.honours.length, what.log.length)} Your career is kept in the trophy room.` }[turn];
    if (turn === 'retire') remember(localStorage, what, 'afl', s.honours.length);
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Menu</button><h2>${s.premier === s.me ? 'Premiership player' : `${esc(h.name)}, ${s.year}`}</h2><button class="btn go" data-a="next" data-first>${turn === 'retire' ? 'Start again with a new player' : turn === 'out' ? `Join ${esc(t.name)}` : offers.length ? `Stay with ${name(h.club)}` : `On to ${s.year + 1}`}</button></header><p class="status" style="text-align:left">${esc(standingAfl(s))}</p><div class="next" style="--a:${t.kit.a};--b:${t.kit.b}"><div class="kits"></div><div><h3>${head}</h3><p>${esc(say)}</p>${offers.length ? `<div class="row">${offers.map((id, i) => `<button class="btn" data-a="go${i}">Join ${name(id)} <small>Rated ${rating(team(id), 'afl')}</small></button>`).join('')}</div>` : ''}</div></div>
      <div class="desk"><section><h3>Your year</h3><ol class="who"><li>Played<b>${m.apps}</b></li><li>Goals<b>${m.goals}</b></li><li>Average mark<b>${avg ? avg.toFixed(1) : 'none'}</b></li>${won.map(q => `<li><i class="cd gold"></i>${esc(q.what)}</li>`).join('')}</ol></section><section><h3>Your career</h3><ol class="who">${what.log.slice().reverse().map(l => `<li>${l.year} ${name(l.team)}<b>${l.apps} played, ${plural(l.goals, 'goal')}</b></li>`).join('')}<li>In all<b>${sum.apps} played, ${plural(sum.goals, 'goal')}</b></li></ol></section>${s.honours.length ? `<section><h3>Medals</h3><ol class="who">${s.honours.slice().reverse().map(q => `<li>${esc(q.what)}<b>${q.year}</b></li>`).join('')}</ol></section>` : ''}<section class="xv au"><h3>Team of the year</h3><ol class="who">${S.team.map(x => `<li class="${x.mine && x.name === h.name ? 'me' : ''}"><span>${PLACE[x.slot]}</span> ${esc(x.name)}<b>${name(x.team)}</b></li>`).join('')}<li>Player of the year<b>${esc(S.best.name)}</b></li></ol></section></div><div class="row">${turn === 'retire' ? '<button class="btn" data-a="cups">Trophy room</button>' : ''}<button class="btn" data-a="results">Ladder and results</button></div></div></div>`);
    const move = (id: string) => { what.said = []; joinClub(what, id); this.join(what, s.year + 1, s); this.hub(); };
    e.querySelector('.kits')!.append(kitPicture(t.kit, t.irish, 110, true)); a.on(e, { back: () => a.home(), results: () => this.results(), cups: () => trophyRoom(a), go0: () => move(offers[0]), go1: () => move(offers[1]), next: () => { if (turn === 'retire') { this.s = null; this.keep(); this.open(); return; } if (turn === 'out') return move(to); what.said = []; nextAfl(s); s.hero = what; s.news = []; s.last = ''; this.side(); this.keep(); this.hub(); } }); a.show(e);
  }
}
