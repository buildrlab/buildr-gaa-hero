// The career screens: making a player, the week ahead, his skills, and what the end of the year brings.
import { club, isClub, isKnown } from '../data/clubs';
import { ground } from '../data/grounds';
import { POSITIONS, canPlay, pickKits, rating, team, type Code } from '../data/teams';
import { awards } from '../game/awards';
import { remember } from '../game/trophies';
import { trophyRoom } from './trophies';
import { countsFor, dayOf, farewell, soFar, markFor, markSpent, skillsFor, suggestName, afterDay, costOf, heroAt, heroMan, improve, spendAll, levelOf, nameProblem, newHero, ovrOf, personOf, skillName, taskNow, barOf, totals, turnYear, validHero, type Hero } from '../game/career';
import { everyone } from '../game/custom';
import { fixtureName, knockout, myFixture, myTable, newSeason, nextYear, points, standing, tallyText, topKey, type Fixture, type Season, type Tally } from '../game/season';
import type { Session, Setup } from '../game/session';
import { available, bestPick, mark, trustMark, rival, trustOf } from '../game/squad';
import { scoreline, type Level, type Sheet } from '../sim/types';
import { kitPicture } from '../render/kit';
import type { App } from './app';
import { el, esc } from './hud';
import { LEVEL_NAMES, nudgeLine, nudged, pileLine, SeasonUI, changeLevel, cut, lastLine, nameOf, tableHtml, whereNow, type Saved } from './season';

type Life = Saved & { hero: Hero };

export class CareerUI extends SeasonUI {
  constructor(app: App) { super(app, 'gaa-hero-career'); }
  protected kind = 'career' as const;
  valid(x: unknown) { return super.valid(x) && validHero((x as Life).hero); }
  private get h() { return (this.s as Life).hero; }
  get line() { return this.s ? `${esc(this.h.name)}, ${nameOf(this.s.me)} ${this.s.year}` : 'Start at your club, make the county team'; }
  private draft = { name: '', given: '', slot: 13 };

  // ---------- making a player
  protected begin() {
    const a = this.app, p = a.p, D = this.draft; if (p.code === 'rules' || p.code === 'afl') p.code = 'football'; if (!isClub(p.home) || !canPlay(p.home, p.code)) { this.choose(); return; } const t = team(p.home), c = club(p.home)!; const real = new Set(everyone(p.code).map(x => x.name.toLowerCase())), named = () => suggestName(c.county, n => isKnown(n) || real.has(n.toLowerCase()) || !!nameProblem(n, p.home, p.code)); if (!D.name.trim() || D.name === D.given) D.name = D.given = named();
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Back</button><h2>Your career</h2><button class="btn go" data-a="go">Start</button></header>
      <p class="status" style="text-align:left">You are 18 and in the senior team at your club. In matches you play as this one man. Play well, work on your skills, and the county will come calling. Results, injuries and suspensions are made up.</p>
      <div class="opts"><div class="opt"><span>Game</span>${a.seg('code', [['football', 'Football'], ['hurling', 'Hurling'], ['afl', 'Aussie rules']] as [Code, string][], p.code)}</div><div class="opt"><label for="who">Name</label><input id="who" type="text" maxlength="26" autocomplete="off" placeholder="First name and surname" value="${esc(D.name)}"><div class="row namer"><button class="btn small" data-a="name">Another name</button><p class="bad" role="alert"></p></div></div><div class="opt"><label for="pos">Position</label><select id="pos">${POSITIONS.map((n, i) => `<option value="${i}" ${i === D.slot ? 'selected' : ''}>${i + 1}. ${n}</option>`).join('')}</select></div><div class="opt"><span>Controls</span>${a.seg('simple', [[1, 'Simple, two buttons'], [0, 'Full']] as [number, string][], p.simple ? 1 : 0)}</div><div class="opt"><span>Level</span>${a.seg('level', LEVEL_NAMES, p.level)}</div><div class="opt"><span>Minutes in each half</span>${a.seg('half', [2, 3, 4, 6, 10].map(n => [String(n), String(n)] as [string, string]), String(p.half))}</div></div>
      <div class="versus" style="grid-template-columns:minmax(0,560px)"><div class="side" style="--a:${t.kit.a};--b:${t.kit.b}"><div class="who">Your club</div><h3>${t.name}</h3><div class="ir">${esc(team(c.county).name)}</div><div class="bars">${a.lines(t.id)}</div><div class="row" style="grid-column:1/-1"><button class="btn small" data-a="pick">Change club</button></div></div></div></div></div>`);
    e.querySelector('.side')!.prepend(kitPicture(t.kit, t.irish, 150)); const name = e.querySelector<HTMLInputElement>('#who')!, pos = e.querySelector<HTMLSelectElement>('#pos')!; name.oninput = () => { D.name = name.value; }; pos.onchange = () => { D.slot = +pos.value; };
    a.segs(e, (k, v) => { if (k === 'code') { p.code = v as Code; a.save(); if (v === 'afl') a.aflCareer.open(); else this.begin(); } else if (k === 'level') p.level = v as Level; else if (k === 'simple') p.simple = v === '1'; else p.half = +v; a.save(); });
    a.on(e, { name: () => { D.name = D.given = name.value = named(); e.querySelector('.bad')!.textContent = ''; }, back: () => a.home(), pick: () => this.choose(), go: () => { const n = D.name.trim().replace(/\s+/g, ' '), bad = nameProblem(n, p.home, p.code); if (bad) { e.querySelector('.bad')!.textContent = bad; name.focus(); return; } this.join(newHero(n, p.code, D.slot, p.home), p.level, p.half); this.hub(); } }); a.show(e);
  }
  private choose() { const a = this.app, p = a.p; a.pick(id => { p.home = id; a.save(); this.begin(); }, { only: ['club'], tab: 'club', title: 'Choose your club', note: 'You start here at 18 and play every match as one man. Do well and the county will call.' }); }
  /** A new year with a team he was not with before. */
  private join(h: Hero, level: Level, half: number, year?: number, honours: Season['honours'] = []) {
    const s = newSeason(h.code, h.stage === 'club' ? h.club : h.county, level, half, Math.floor(Math.random() * 1e9), true, '', year); s.honours = honours; s.men.push(heroMan(h)); this.s = Object.assign(s, { pick: [], news: [], last: '', hero: h }) as Life; this.sheetNow(); this.keep();
  }

  // ---------- who plays
  /** At the club he is always picked. The county manager picks on merit, but he is always in the match-day panel. */
  protected sheetNow() {
    const s = this.s!, h = this.h, k = heroAt(s.men, h); s.men[k].who = personOf(h); s.men[k].trust = h.stage === 'club' ? 0 : trustOf(s.men[k].rated, s.men[k].trust); const pick = bestPick(s.men, this.folk()); if (available(s.men[k])) { const at = pick.indexOf(k), club = h.stage === 'club'; if (club && at !== h.slot) { const was = pick[h.slot]; if (at >= 0) pick[at] = was; else if (pick.length > 25) pick[25] = was; else pick.push(was); pick[h.slot] = k; } else if (at < 0) { if (pick.length > 25) pick[25] = k; else pick.push(k); } } s.pick = pick; return pick;
  }
  protected setupFor(f: Fixture): Setup { const o = super.setupFor(f), s = this.s!, k = heroAt(s.men, this.h); if (s.pick.includes(k)) o.hero = { side: o.mySide, name: this.h.name, slot: this.h.slot, want: `The manager wants: ${taskNow(this.h).text}` }; return o; }
  /** From the bench: the first half goes by with only the score to look at. */
  protected play(f: Fixture): boolean {
    const s = this.s!; if (super.play(f)) return true; if (s.pick.indexOf(heroAt(s.men, this.h)) < 15) return false; const a = this.app, q = a.s!, H = team(f.a), A = team(f.b);
    const e = el(`<div class="panel"><h2>On the bench</h2><p class="status" style="text-align:left">You watch the first half from the sideline. Be ready.</p><div class="final"><div><h3>${esc(H.name)}</h3><div class="n" data-n="0">0-00</div></div><span class="cond" data-n="t">0 min</span><div><h3>${esc(A.name)}</h3><div class="n" data-n="1">0-00</div></div></div></div>`); a.show(e);
    const go = () => { if (a.s !== q || a.screen !== e) return; const done = q.watchHalf(), m = q.b.m; for (const k of [0, 1]) e.querySelector(`[data-n="${k}"]`)!.textContent = scoreline(m.score[k]); e.querySelector('[data-n=t]')!.textContent = `${Math.min(35, Math.floor(m.min))} min`; if (done) a.close(); else setTimeout(go, 30); }; setTimeout(go, 400); return false;
  }
  protected settle(f: Fixture, score: [Tally, Tally], pens: string, sheets: [Sheet[], Sheet[]]) {
    const s = this.s!, h = this.h, k = heroAt(s.men, h), home = f.a === s.me, S = sheets[home ? 0 : 1], at = s.pick.indexOf(k), margin = (points(score[0]) - points(score[1])) * (home ? 1 : -1), marks = S.map(x => mark(x, margin)), seed = s.seed + s.past.length * 13; s.train = 'rest';
    super.settle(f, score, pens, sheets); afterDay(h, at >= 0 ? S[at] : undefined, margin, at >= 0 && marks[at] >= Math.max(...marks), seed); s.men[k].who = personOf(h); this.keep();
  }

  protected made(mine: string[]) { return mine.includes(this.h.name) ? 'You made it!' : mine.length ? `You did not make it, but ${mine.length} of your team did.` : 'Nobody from your team made it this time.'; }
  /** For the half-time and full-time pages: how he himself is doing. */
  you(q: Session, final: boolean) { const s = this.s; if (!s) return ''; if (final) return dayOf(this.h.said); return soFar(taskNow(this.h), q.sheetsNow()?.sheets?.[q.s.mySide]?.[s.pick.indexOf(heroAt(s.men, this.h))]); }

  /** For a man on the bench: whose place is within reach, and what would win it. */
  private chase(pick: number[], k: number) {
    const s = this.s!, P = this.folk(), r = rival(s.men, P, pick, k); if (!r) return ''; const n = Math.max(1, Math.ceil(r.gap)), want = trustMark((s.men[k].trust ?? 0) + r.gap);
    return ` ${P[r.k].name} has the place nearest to you. ${want ? `Average ${want.toFixed(1)} out of ten over your last five matches to take it, or get about ${n} point${n === 1 ? '' : 's'} better by spending skill points.` : `Get about ${n} points better to take it: spend skill points, and every good mark counts too.`}`;
  }

  // ---------- the week ahead
  hub() {
    const s = this.s!, a = this.app, h = this.h, f = myFixture(s); if (!f) return this.yearEnd(); const pick = this.sheetNow(); this.keep(); const k = heroAt(s.men, h), m = s.men[k], at = pick.indexOf(k), fit = available(m), home = f.a === s.me, me = team(s.me), them = team(home ? f.b : f.a), G = ground(f.ground), T = myTable(s), hurl = s.code === 'hurling', tot = totals(h, m);
    const role = !fit ? (m.ban > 0 ? `You are suspended for ${m.ban} match${m.ban > 1 ? 'es' : ''}.` : `You are out injured: ${m.what.toLowerCase()}, ${m.out} week${m.out > 1 ? 's' : ''}.`) : at < 15 ? `You start at ${POSITIONS[at].toLowerCase()}.` : `You start on the bench. The first half goes by quickly, and you come on for the second.${this.chase(pick, k)}`;
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Menu</button><h2>${esc(h.name)}</h2>${fit ? '<button class="btn go" data-a="play" data-first>Play</button>' : '<button class="btn go" data-a="sim" data-first>On to the next match</button>'}</header>
      ${s.last ? `<p class="lead last">${lastLine(s.last)}${esc(whereNow(s, T))}</p>` : s.past.length || !fit ? '' : '<p class="lead">Press <b>Play</b> when you are ready. Everything else here can wait.</p>'}${s.last && h.said.length ? `<p class="lead you"><b>You</b> ${esc(dayOf(h.said))}</p>` : ''}${nudgeLine(s, s.code) || pileLine(h.xp)}<div class="next" style="--a:${me.kit.a};--b:${them.kit.a}"><div class="kits"></div><div><div class="who">${esc(fixtureName(s, f))}, ${s.year}</div><h3>${home ? me.name : them.name} v ${home ? them.name : me.name}</h3><p>${esc(G.name)}, ${esc(G.town)}. ${knockout(f) ? 'Extra time and penalties if level.' : '2 points for a win, 1 for a draw.'} ${them.name} are rated ${this.rate(them.id)}, ${me.name} ${this.rate(me.id)}.</p><p><b>${role}</b></p>${fit ? `<p>The manager wants: ${esc(taskNow(h).text)}</p>` : ''}</div></div>
      <div class="desk"><section><h3>Skills <small>${h.xp} point${h.xp === 1 ? '' : 's'} to spend</small></h3>${h.xp ? '<button class="btn small spend" data-a="spend">Spend them for me</button>' : ''}<div class="skills">${skillsFor(h).map(q => { const v = levelOf(h, q), c = costOf(v); return `<div title="${esc(q.note(hurl))}"><span>${skillName(q, s.code)}</span><small class="why">${esc(q.note(hurl))}</small><i><u style="width:${v}%"></u></i><em>${v}</em><button class="btn small" data-up="${q.id}" ${!c || c > h.xp ? 'disabled' : ''} aria-label="Improve ${skillName(q, s.code)} for ${c} points">${c ? `+1 <small>${c} point${c === 1 ? '' : 's'}</small>` : 'Top'}</button></div>`; }).join('')}</div></section>
      <section><h3>You</h3><ol class="who"><li>${POSITIONS[h.slot]}, aged ${h.age}<b>Rated ${ovrOf(h)}</b></li><li>${esc(team(h.club).name)}, ${esc(team(h.county).name)}</li><li>Played<b>${tot.apps}</b></li><li>Scored<b>${tallyText([tot.goals, tot.points])}</b></li><li>Best man on the field<b>${h.potm}</b></li>${h.best ? `<li>Best mark<b>${h.best.toFixed(1)}</b></li>` : ''}${h.stage === 'club' ? `<li>${esc(this.county())}</li>` : ''}<li>${countsFor(h)}</li></ol></section>
      <section><h3>What they are saying</h3><ol class="who news">${h.said.slice(0, 1).map(x => `<li>${esc(x)}</li>`).join('')}${s.last ? '' : `<li>${esc(h.stage === 'club' ? `Your first job is to win the ${team(h.county).name} championship with ${me.name}.` : `Welcome to the ${me.name} panel.`)}</li>`}</ol></section>${T ? `<section><h3>${esc(T.name)}</h3>${tableHtml(T.rows, s.me, cut(s, T.comp, T.rows.length))}</section>` : ''}</div>
      <div class="row jobs"><button class="btn" data-a="results">Results and tables</button><button class="btn" data-a="stats">Panel form</button>${fit ? '<button class="btn" data-a="sim">Skip this match <small>The computer plays it</small></button>' : ''}</div><div class="row"><button class="btn small" data-a="level">Level and length</button><button class="btn small" data-a="all">All your careers</button><button class="btn small" data-a="drop">End this career</button></div></div></div>`);
    const K = pickKits(home ? me : them, home ? them : me); e.querySelector('.kits')!.append(kitPicture(K.home, (home ? me : them).irish, 110), kitPicture(K.away, (home ? them : me).irish, 110));
    for (const b of e.querySelectorAll<HTMLElement>('[data-up]')) b.onclick = () => { if (!improve(h, b.dataset.up!)) return; const top = e.scrollTop; this.keep(); this.hub(); a.screen!.scrollTop = top; const q = a.screen!.querySelector<HTMLButtonElement>(`[data-up=${b.dataset.up}]`); if (q && !q.disabled) q.focus(); };
    let sure = false; a.on(e, { nudge: () => { nudged(s, s.code); this.keep(); this.hub(); }, spend: () => { const top = e.scrollTop; spendAll(h, skillsFor(h), ovrOf); this.keep(); this.hub(); a.screen!.scrollTop = top; }, back: () => a.home(), play: () => this.play(f), sim: () => this.skip(f, e), results: () => this.results(), stats: () => this.form(), level: () => changeLevel(a, s, [2, 3, 4, 6, 10].map(n => [n, String(n)] as [number, string]), 'Minutes in each half', () => { this.keep(); this.hub(); }), all: () => a.saves.open('career', () => this.open()), drop: () => { if (!sure) { sure = true; e.querySelector('[data-a=drop]')!.textContent = 'Press again to end it for good'; return; } remember(localStorage, { name: h.name, log: [...h.log, { year: s.year, team: s.me, apps: m.apps, goals: m.goals, points: m.points }] }, s.code, s.honours.length); this.s = null; this.keep(); this.open(); } }); a.show(e);
  }
  /** How near he is to the county team. */
  private county() { const h = this.h, d = Math.round(barOf(h) - ovrOf(h)), c = team(h.county).name, need = markFor(h), R = this.s!.men[heroAt(this.s!.men, h)].rated, avg = R.length ? R.reduce((a, b) => a + b, 0) / R.length : 0; const then = h.xp >= 6 ? markSpent(h) : need; if (need <= 8.5 || then <= 8.5) return `The ${c} manager is watching. An average mark of ${need.toFixed(1)} this year brings the call${avg ? `, and yours is ${avg.toFixed(1)}` : ''}${then < need ? `. Spend your skill points, and ${then.toFixed(1)} will do` : ''}`; return d > 8 ? `The ${c} manager has not noticed you yet` : d > 3 ? `The ${c} manager has heard of you` : `You are close to the ${c} panel`; }

  // ---------- the year is over
  protected yearEnd() {
    const s = this.s as Life, a = this.app, h = this.h, m = s.men[heroAt(s.men, h)], A = awards(s), medal = (q: string) => { if (!s.honours.some(x => x.year === s.year && x.what === q)) s.honours.push({ year: s.year, what: q }); }; if (A?.team.some(x => x.mine && x.name === h.name)) { medal(`${h.stage === 'club' ? 'Club team' : 'Team'} of the year`); if (A.best.mine && A.best.name === h.name) medal(`${s.code === 'football' ? 'Footballer' : 'Hurler'} of the year`); this.keep(); }
    const champs = s.winners[topKey(s)] === s.me, from = s.me, year = s.year, what = structuredClone(h), turn = turnYear(what, m, year, from), avg = what.log.at(-1)!.avg, won = s.honours.filter(q => q.year === year), next = what.stage === 'club' ? h.club : h.county;
    const sum = totals(what), say = { up: `The phone rings. ${team(h.county).name} want you on the panel for ${year + 1}.`, down: `${team(h.county).name} have let you go. It is back to ${team(h.club).name}, with a point to prove.`, stay: h.stage === 'club' ? `No call from ${team(h.county).name} this year.${markFor(what) <= 9 && avg ? ` They wanted an average mark of ${markFor(what).toFixed(1)}, and yours was ${avg.toFixed(1)}.` : ''} You have another year to show them.` : `${team(h.county).name} want you back for ${year + 1}.`, retire: `At ${what.age}, it is time to hang up the boots. ${farewell(sum.apps, s.honours.length, what.log.length)} Your career is kept in the trophy room.` }[turn];
    if (turn === 'retire') remember(localStorage, what, s.code, s.honours.length);
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Menu</button><h2>${champs ? 'All-Ireland champion' : `${esc(h.name)}, ${year}`}</h2><button class="btn go" data-a="next" data-first>${turn === 'retire' ? 'Start again with a new player' : `On to ${year + 1}`}</button></header><p class="status" style="text-align:left">${esc(standing(s))}</p><div class="next" style="--a:${team(next).kit.a};--b:${team(next).kit.b}"><div class="kits"></div><div><h3>${esc(turn === 'up' ? 'You are on the county panel' : turn === 'down' ? 'Dropped' : turn === 'retire' ? 'The end of the road' : h.stage === 'club' ? `Another year with ${team(h.club).name}` : 'You keep your place')}</h3><p>${esc(say)}</p></div></div>
      <div class="desk"><section><h3>Your year</h3><ol class="who"><li>Played<b>${m.apps}</b></li><li>Scored<b>${tallyText([m.goals, m.points])}</b></li><li>Average mark<b>${avg ? avg.toFixed(1) : 'none'}</b></li>${won.map(q => `<li><i class="cd gold"></i>${esc(q.what)}</li>`).join('')}</ol></section><section><h3>Your career</h3><ol class="who">${what.log.slice().reverse().map(l => `<li>${l.year} ${nameOf(l.team)}<b>${l.apps} played, ${tallyText([l.goals, l.points])}</b></li>`).join('')}<li>In all<b>${sum.apps} played, ${tallyText([sum.goals, sum.points])}</b></li></ol></section>${s.honours.length ? `<section><h3>Medals</h3><ol class="who">${s.honours.slice().reverse().map(q => `<li>${esc(q.what)}<b>${q.year}</b></li>`).join('')}</ol></section>` : ''}${this.honoursList()}</div><div class="row">${turn === 'retire' ? '<button class="btn" data-a="cups">Trophy room</button>' : ''}<button class="btn" data-a="results">Results and tables</button></div></div></div>`);
    e.querySelector('.kits')!.append(kitPicture(team(next).kit, team(next).irish, 110)); a.on(e, { back: () => a.home(), results: () => this.results(), cups: () => trophyRoom(a), next: () => { if (turn === 'retire') { this.s = null; this.keep(); this.open(); return; } what.said = []; if (turn === 'stay') { nextYear(s); s.hero = what; s.news = []; s.last = ''; this.sheetNow(); } else this.join(what, s.level, s.half, year + 1, s.honours); this.keep(); this.hub(); } }); a.show(e);
  }
}

