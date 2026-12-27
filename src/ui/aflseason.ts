// The Aussie rules season on screen: choosing a club, the week ahead, picking the side, the ladder and the finals, and the end of the year.
import { AFL_TRAINING, averageOf, dayAfter, folkOf, isFinals, ladder, matchName, meanwhile, mine, moveOnAfl, newAfl, nextAfl, ordinal, pickAfl, pointsOf, recordAfl, scoreOf, standingAfl, teamOfYear, tideAfl, validAfl, type AflSeason, type Fix, type Place, type Score } from '../afl/season';
import { startMatch } from '../afl/match';
import { AFL_SQUAD, clubList, PLACE, ROLE_NAME, inPlaceOf } from '../afl/league';
import { ground } from '../data/grounds';
import { pickKits, rating, team, type Code } from '../data/teams';
import type { Session, Setup } from '../game/session';
import { available, type Man } from '../game/squad';
import { total, type Level, Person, Sheet } from '../sim/types';
import type { Weather } from '../render/field';
import { kitPicture } from '../render/kit';
import { lengthsOf, type App } from './app';
import { shelved } from '../game/backup';
import { collect } from '../game/trophies';
import { el, esc } from './hud';
import { lifted } from '../sim/people';
import { LEVEL_NAMES, nudgeLine, nudged, tried, changeLevel, winterNews } from './season';

export type Saved = AflSeason & { pick: number[]; news: { text: string; bad: boolean }[]; last: string };
export const name = (id: string) => esc(team(id).name), plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

export class AflSeasonUI {
  s: Saved | null = null; /** The match on the field now belongs to the season. */ live = false;
  constructor(protected app: App, readonly key = 'gaa-hero-afl-season') { this.read(); }
  valid(x: unknown): boolean { return validAfl(x) && Array.isArray((x as Saved).pick); }
  /** Takes up whatever is saved as the one being played. */
  read() { this.s = null; try { const x = JSON.parse(localStorage.getItem(this.key) ?? 'null') as unknown; if (this.valid(x)) this.s = { ...(x as Saved), news: (x as Saved).news ?? [], last: (x as Saved).last ?? '' }; } catch { this.s = null; } }
  protected kind: 'season' | 'career' = 'season';
  /** Starts another. */
  fresh() { this.begin(); }
  keep() { try { if (this.s) collect(localStorage, this.s); if (this.s) localStorage.setItem(this.key, JSON.stringify(this.s)); else localStorage.removeItem(this.key); } catch { /* private window */ } }
  get line() { return this.s ? `${name(this.s.me)} ${this.s.year}` : 'One club, 23 matches and the finals'; }
  protected side() { const s = this.s!; s.pick = pickAfl(s.men, folkOf(s), s.pick); return s.pick; }
  open() { const a = this.app; if (!a.s || a.s.s.mode !== 'demo') a.demo(); if (this.s) this.hub(); else if (shelved(localStorage, this.key).some(q => this.valid(q.x))) a.saves.open(this.kind, () => a.home()); else this.begin(); }
  private county() { this.app.p.code = 'football'; this.app.save(); this.app.season.open(); }

  // ---------- a new club
  protected begin() {
    const a = this.app, p = a.p; p.code = 'afl'; if (!team(p.home)?.au) p.home = 'afl:geelong'; const L = lengthsOf('afl'); if (!L.some(x => x[0] === p.half)) p.half = 3.5; const t = team(p.home);
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Back</button><h2>Season</h2><button class="btn go" data-a="go" data-first>Start the season</button></header><p class="lead">Play every match from the first round to the final, one at a time. Skip any you like, and stop whenever you want: your place is kept.</p><div class="versus" style="grid-template-columns:minmax(0,560px)"><div class="side" style="--a:${t.kit.a};--b:${t.kit.b}"><div class="who">Your club</div><h3>${esc(t.name)}</h3><div class="ir">${esc(t.irish)}</div><div class="bars">${a.lines(t.id)}</div><div class="row" style="grid-column:1/-1;margin-top:8px"><button class="btn small" data-a="pick">Change club</button></div></div></div><div class="opts"><div class="opt"><span>Game</span>${a.seg('code', [['football', 'Football'], ['hurling', 'Hurling'], ['afl', 'Aussie rules']] as [Code, string][], 'afl')}</div><div class="opt"><span>Controls</span>${a.seg('simple', [[1, 'Simple, two buttons'], [0, 'Full']] as [number, string][], p.simple ? 1 : 0)}</div><div class="opt"><span>Difficulty</span>${a.seg('level', LEVEL_NAMES, p.level)}</div><div class="opt"><span>Minutes in each quarter (10 gives real-size scores)</span>${a.seg('half', L, p.half)}</div></div><p class="status" style="text-align:left">Play the AFL's real 2027 fixture: 23 matches over 24 rounds. The top ten make the finals, the top six skip the wildcard round, and the last two play the Grand Final at the Melbourne Cricket Ground. Injuries, form and results are made up by the game. Your season is kept in this browser.</p></div></div>`);
    e.querySelector('.side')!.prepend(kitPicture(t.kit, t.irish, 150, true)); a.segs(e, (k, v) => { if (k === 'code') { if (v !== 'afl') { p.code = v as Code; a.save(); a.season.open(); } return; } if (k === 'level') p.level = v as Level; else if (k === 'half') p.half = +v; else p.simple = v === '1'; a.save(); });
    a.on(e, { back: () => a.home(), pick: () => a.pick(id => { p.home = id; a.save(); this.begin(); }), go: () => { this.s = Object.assign(newAfl(p.home, p.level, p.half, Math.floor(Math.random() * 1e9)), { pick: [], news: [], last: '' }); a.save(); this.keep(); this.hub(); } }); a.show(e);
  }

  // ---------- the week ahead
  /** Whose match it is. Half of Melbourne shares two grounds, so go by the side named first, which is the home side in the AFL's own fixture. */
  private where(s: AflSeason, f: Fix) {
    const a = team(f.a), b = team(f.b), of = (id: string, n: string) => (id === s.me ? 'your' : `${n}'${n.endsWith('s') ? '' : 's'}`), up = (t: string) => t.replace(/^y/, 'Y'), hers = b.ground === f.ground;
    if (/Gather|Final/i.test(matchName(s, f)) && a.ground !== f.ground) return hers ? up(`${of(f.b, b.name)} home ground`) : 'Away from home for both sides';
    return up(`${of(f.a, a.name)} home match${!hers ? '' : a.ground === f.ground ? ', at a ground both sides share' : `, played at ${of(f.b, b.name)} ground`}`);
  }
  protected hub() {
    const s = this.s!, a = this.app, f = mine(s); if (!f) return this.yearEnd(); const P = folkOf(s), pick = this.side(); this.keep(); const home = f.a === s.me, me = team(s.me), them = team(home ? f.b : f.a), G = ground(f.ground), T = ladder(s), at = (id: string) => ordinal(T.findIndex(q => q.id === id) + 1), focus = s.train ?? 'rest', begun = T[0].p > 0;
    const missing = s.men.map((m, k) => ({ m, p: P[k] })).filter(x => !available(x.m)).sort((x, y) => y.p.ovr - x.p.ovr), tired = pick.slice(0, 18).filter(k => P[k]?.tired! > .62).length, hot = pick.map(k => ({ p: P[k], m: s.men[k] })).filter(x => x.m?.form > .35).sort((x, y) => y.m.form - x.m.form).slice(0, 3).map(x => x.p.name);
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Menu</button><h2>${esc(me.name)} ${s.year}</h2><button class="btn go" data-a="play" data-first>Play the match</button></header>
      ${s.last ? `<p class="lead last"><b>${esc(s.last)}</b></p>` : s.past.length ? '' : '<p class="lead">Press <b>Play the match</b> when you are ready. Everything else here can wait.</p>'}${nudgeLine(s, 'afl')}<div class="next" style="--a:${me.kit.a};--b:${them.kit.a}"><div class="kits"></div><div><div class="who">${esc(matchName(s, f))}</div><h3>${name(f.a)} v ${name(f.b)}</h3><p>${esc(G.name)}, ${esc(G.town)}. ${esc(this.where(s, f))}. ${isFinals(s) ? 'Extra time if level.' : 'Four points for a win, two for a draw.'}</p><p>${esc(them.name)} are ${begun ? `${at(them.id)} on the ladder and ` : ''}rated ${this.rate(them.id)}. ${esc(me.name)} are ${begun ? `${at(me.id)} and ` : ''}rated ${this.rate(me.id)}.${tired ? ` ${tired} of your side ${tired === 1 ? 'is' : 'are'} tired.` : ''}</p></div></div>
      <div class="row jobs"><button class="btn" data-a="boss">Manage it <small>From the sideline</small></button>${a.twoCan ? '<button class="btn" data-a="duo">Play it with a friend <small>Both on your team, on this computer</small></button>' : ''}<button class="btn" data-a="team">Pick the side</button><button class="btn" data-a="results">Ladder and results</button><button class="btn" data-a="stats">Player form</button><button class="btn" data-a="sim">Skip this match <small>The computer plays it</small></button></div>
      <div class="train"><label>Training before this match</label><div class="seg">${AFL_TRAINING.map(t => `<button class="${t.id === focus ? 'on' : ''}" data-train="${t.id}" aria-pressed="${t.id === focus}">${t.name}</button>`).join('')}</div><p>${AFL_TRAINING.find(t => t.id === focus)!.note}</p></div>
      <div class="desk"><section><h3>${isFinals(s) ? esc(s.week.name) : 'Ladder'}</h3>${isFinals(s) ? this.lines(s.week.fx) : this.table(T)}</section><section><h3>Who is missing</h3><ol class="who">${missing.map(({ m, p }) => `<li><i class="cd hurt"></i>${esc(p.name)}<span>${esc(m.what.toLowerCase())}, ${plural(m.out, 'week')}</span></li>`).join('') || '<li>Nobody. The whole list is fit.</li>'}</ol>${missing.length ? '<p class="status" style="text-align:left">Injuries are made up by the game.</p>' : ''}</section><section><h3>News</h3><ol class="who news">${s.news.map(n => `<li class="${n.bad ? 'bad' : ''}">${esc(n.text)}</li>`).join('')}${hot.length ? `<li>In form: ${hot.map(esc).join(', ')}</li>` : ''}${s.last && !s.news.length && !hot.length ? '<li>A quiet week. No new injuries.</li>' : ''}${!s.last && !s.news.length && !hot.length ? '<li>The road to the Grand Final starts here.</li>' : ''}</ol></section></div>
      <div class="row"><button class="btn small" data-a="level">Level and length</button><button class="btn small" data-a="all">All your seasons</button><button class="btn small" data-a="drop">Give up this season</button></div></div></div>`);
    const K = pickKits(team(f.a), team(f.b)); e.querySelector('.kits')!.append(kitPicture(K.home, team(f.a).irish, 110, true), kitPicture(K.away, team(f.b).irish, 110, true));
    for (const b of e.querySelectorAll<HTMLElement>('[data-train]')) b.onclick = () => { const top = e.scrollTop; s.train = b.dataset.train; this.hub(); a.screen!.scrollTop = top; a.screen!.querySelector<HTMLElement>(`[data-train=${s.train}]`)?.focus(); };
    let sure = false; a.on(e, { nudge: () => { nudged(s, 'afl'); this.keep(); this.hub(); }, back: () => a.home(), play: () => this.play(f), boss: () => this.play(f, true), duo: () => this.play(f, false, true), team: () => this.teamSheet(), results: () => this.results(), stats: () => this.form(), sim: () => this.skip(f, e), level: () => changeLevel(a, s, lengthsOf('afl'), 'Minutes in each quarter', () => { this.keep(); this.hub(); }), all: () => a.saves.open('season', () => this.open()), drop: () => { if (!sure) { sure = true; e.querySelector('[data-a=drop]')!.textContent = 'Press again to give it up'; return; } this.s = null; this.keep(); this.open(); } }); a.show(e);
  }
  protected table(T: Place[]) { const s = this.s!; return `<table class="lg"><thead><tr><th></th><th title="Played">P</th><th title="Won">W</th><th title="Lost">L</th><th title="Drawn">D</th><th title="Points for as a percentage of points against">%</th><th title="Points">Pts</th></tr></thead><tbody>${T.map((r, i) => `<tr class="${r.id === s.me ? 'me' : ''} ${i < 6 ? 'up' : i < 10 ? 'mid' : ''}"><td>${i + 1}. ${name(r.id)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.l}</td><td>${r.d}</td><td>${r.p ? r.pc.toFixed(1) : ''}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody><caption>P played, W won, L lost, D drawn. % is points scored for every 100 let in. A win is worth 4 points, a draw 2.</caption></table><p class="status" style="text-align:left">Green go straight to the finals. Gold play in the wildcard round.</p>`; }
  protected lines(F: Fix[]) { const s = this.s!; return F.map(q => `<div class="fx ${q.a === s.me || q.b === s.me ? 'me' : ''}"><span class="${q.win === q.a ? 'w' : ''}">${name(q.a)}</span><b>${q.score ? `${pointsOf(q.score[0])}  ${pointsOf(q.score[1])}` : 'v'}</b><span class="${q.win === q.b ? 'w' : ''}">${name(q.b)}</span></div>`).join(''); }

  /** What a club is worth this year: rivals rise and fall, and your own men change. */
  protected rate(id: string) { const s = this.s!, r = rating(team(id), 'afl'); if (id !== s.me) return Math.round(r + tideAfl(s, id)); const P = folkOf(s), mean = (L: Person[]) => L.slice(0, 18).reduce((n, p) => n + p.ovr, 0) / 18; return Math.max(1, Math.min(99, Math.round(r + mean(s.pick.map(k => P[k])) - mean(clubList(id))))); }

  // ---------- on to the field
  protected setupFor(f: Fix): Setup {
    const s = this.s!, a = this.app, P = folkOf(s), squad: Person[] = this.side().map((k, i) => ({ ...P[k], starter: i < 18 })), home = f.a === s.me, up = tideAfl(s, home ? f.b : f.a), rival = up ? lifted(clubList(home ? f.b : f.a).slice(0, AFL_SQUAD), up / 100) : null, grand = s.stage === 'grand', winter = s.round > 10, roof = f.ground === 'afl:docklands', n = s.past.length;
    // Finals are under lights, but the Grand Final starts in the afternoon. It never rains under the roof at Docklands.
    let wx: Weather = grand ? 'sunny' : isFinals(s) ? 'night' : (winter ? ['cloudy', 'night', 'rain', 'evening', 'sunny', 'night'] : ['sunny', 'evening', 'cloudy', 'night', 'sunny', 'rain'])[(s.seed + n * 5) % 6] as Weather; if (roof && wx === 'rain') wx = 'night';
    return Object.assign(a.setup('cpu'), { trophy: grand, title: `${matchName(s, f)}, ${s.year}`, code: 'afl', home: f.a, away: f.b, mySide: home ? 0 : 1, ground: f.ground, level: s.level, halfSecs: s.half * 60, extraTime: isFinals(s), weather: wx, wet: wx === 'rain' ? 1 : 0, injuries: true, squads: home ? [squad, rival] : [rival, squad] } as Partial<Setup>);
  }
  /** The fixture that is next, in this season and no other. */
  get fixtureId() { const s = this.s; return s ? `${this.key}|${s.seed}|${s.year}|${s.past.length}` : ''; }
  /** Returns true if the match had been started before, and goes on from there. */
  protected play(f: Fix, boss = false, duo = false): boolean { if (this.app.carryOn(this.fixtureId)) return true; const o = this.setupFor(f); if (boss) o.boss = o.mySide; if (duo) { o.pair = o.mySide; delete o.runs; } o.others = meanwhile(this.s!, f); this.keep(); this.app.kick(o, this.fixtureId); this.live = true; return false; }
  /** The real match engine plays it out, both sides thinking for themselves. */
  protected skip(f: Fix, e: HTMLElement) {
    const b = e.querySelector<HTMLButtonElement>('[data-a=sim]')!; b.disabled = true; b.textContent = 'Playing it'; const o = this.setupFor(f), m = startMatch({ ...o, halfSecs: Math.min(o.halfSecs, 210), human: [false, false], hawkeye: false, skipped: true }); let n = 0;
    const go = () => { if (this.app.screen !== e) return; const t = performance.now(); while (m.phase !== 'full' && performance.now() - t < 24 && n++ < 6e5) { if (m.phase === 'break') m.resume(); m.step(); } if (m.phase !== 'full' && n < 6e5) return void setTimeout(go); this.settle(f, m.score.map(q => [q.g, q.p]) as [Score, Score], m.sheets); this.hub(); }; setTimeout(go);
  }
  /** Full time in a match that was played on screen. Returns once it is in the books. */
  finished(q: Session) {
    if (!this.live || !this.s) return false; this.live = false; const f = mine(this.s), m = q.statsF?.m ?? q.b.m; if (!f || !m.sheets) return false; tried(this.s, (total(m.score[0]) - total(m.score[1])) * (f.a === this.s.me ? 1 : -1)); this.settle(f, m.score.map(x => [x.g, x.p]) as [Score, Score], m.sheets); return true;
  }
  protected settle(f: Fix, score: [Score, Score], sheets: [Sheet[], Sheet[]]) {
    const s = this.s!, home = f.a === s.me, what = matchName(s, f), P = folkOf(s), weeks = s.past.length; if (!recordAfl(s, score)) return; const margin = (pointsOf(score[0]) - pointsOf(score[1])) * (home ? 1 : -1); s.news = dayAfter(s, s.pick, sheets[home ? 0 : 1], margin).map(n => ({ text: `${P[n.k].name}${/^(is|has) /.test(n.text) ? '' : ':'} ${n.text}.`, bad: n.bad }));
    s.last = `${what}: ${team(f.a).name} ${scoreOf(score[0])}, ${team(f.b).name} ${scoreOf(score[1])}. ${f.win === 'draw' ? 'Two points each.' : f.win === s.me ? 'A win.' : 'A loss.'}`; moveOnAfl(s);
    if (mine(s) && s.past.length - weeks > 1) s.news.unshift({ text: isFinals(s) ? 'A week off before your final.' : 'Your bye came last week, so the legs are fresher.', bad: false }); this.keep();
  }

  // ---------- picking the side
  private teamSheet() {
    const s = this.s!, a = this.app, P = folkOf(s), pick = this.side(), extra = s.men.map((_, k) => k).filter(k => !pick.includes(k)).sort((x, y) => P[y].ovr - P[x].ovr); let first = -1;
    const row = (k: number, i: number) => { const m = s.men[k], p = P[k], job = i < 18 ? PLACE[i] : ''; return `<button class="man ts ${available(m) ? '' : 'gone'}" data-i="${i}" data-k="${k}"><span>${p.num}</span><span>${esc(p.name)}<small>${m.out > 0 ? esc(m.what) : `${job}${job ? ', ' : ''}${job ? ROLE_NAME[p.role ?? 'M'].toLowerCase() : ROLE_NAME[p.role ?? 'M']}`}</small></span><i title="Freshness"><u style="width:${Math.round(100 - p.tired! * 100)}%"></u></i><b class="${m.form > .3 ? 'up' : m.form < -.3 ? 'dn' : ''}" title="Form">${m.form > .3 ? '▲' : m.form < -.3 ? '▼' : ''}</b><em>${p.ovr}</em></button>`; };
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Back</button><h2>Pick the side</h2><button class="btn go" data-a="back" data-first>Done</button></header><p class="status" style="text-align:left">Choose a player, then choose who takes his place. The bar shows how fresh he is, and the number how good he is.</p><div class="row"><button class="btn small" data-a="best">Best side</button><button class="btn small" data-a="fresh">Freshest side</button></div><div class="men"><div><h3>On the field</h3>${pick.slice(0, 18).map((k, i) => row(k, i)).join('')}</div><div><h3>Interchange</h3>${pick.slice(18, AFL_SQUAD).map((k, i) => row(k, i + 18)).join('')}<h3 style="margin-top:12px">Not in the side</h3>${extra.map((k, i) => row(k, 100 + i)).join('')}</div></div></div></div>`);
    a.on(e, { back: () => this.hub(), best: () => { s.pick = pickAfl(s.men, P); this.teamSheet(); }, fresh: () => { s.pick = pickAfl(s.men.map(m => ({ ...m, tired: m.tired * 2.4 })) as Man[], P); this.teamSheet(); } });
    for (const b of e.querySelectorAll<HTMLElement>('[data-i]')) b.onclick = () => { const i = +b.dataset.i!, k = +b.dataset.k!; if (first < 0) { first = i; b.classList.add('on'); for (const q of e.querySelectorAll<HTMLElement>('[data-k]')) if (q !== b && i < 18) q.querySelector('em')!.textContent = String(inPlaceOf(P[+q.dataset.k!], P[k])); return; } if (first === i) { this.again(); return; } const kA = +e.querySelector<HTMLElement>(`[data-i="${first}"]`)!.dataset.k!; if (first < 100) s.pick[first] = k; if (i < 100) s.pick[i] = kA; this.again(); };
    a.show(e);
  }
  private again() { const top = this.app.screen!.scrollTop; this.teamSheet(); this.app.screen!.scrollTop = top; }

  // ---------- the ladder, results and form
  protected results(tab = 'Ladder') {
    const s = this.s!, a = this.app, F = s.past.filter(w => !w.name.startsWith('Round')), T = ['Ladder', ...(F.length || isFinals(s) ? ['Finals'] : []), 'My matches', 'All results'];
    const my = [...s.past, s.week].flatMap(w => w.fx.filter(f => f.a === s.me || f.b === s.me).map(f => `<section><h4>${esc(w.name)}, ${esc(ground(f.ground).name)}</h4>${this.lines([f])}</section>`)).reverse().join('');
    const body = tab === 'Ladder' ? `<div style="max-width:720px">${this.table(ladder(s))}</div>` : tab === 'My matches' ? `<div class="rounds">${my}</div>` : `<div class="rounds">${(tab === 'Finals' ? [...F, ...(isFinals(s) ? [s.week] : [])] : [...(s.week.fx.length ? [s.week] : []), ...s.past.slice().reverse()]).map(w => `<section><h3>${esc(w.name)}</h3>${this.lines(w.fx)}</section>`).join('')}</div>`;
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back" data-first>Back</button><h2>${name(s.me)} ${s.year}</h2></header><div style="max-width:620px">${a.seg('tab', T.map(t => [t, t] as [string, string]), tab)}</div>${body}</div></div>`); a.segs(e, (_, v) => this.results(v)); a.on(e, { back: () => this.hub() }); a.show(e);
  }
  protected form() {
    const s = this.s!, a = this.app, P = folkOf(s), L = s.men.map((m, k) => ({ m, p: P[k] })).sort((x, y) => averageOf(y.m) - averageOf(x.m) || y.p.ovr - x.p.ovr);
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back" data-first>Back</button><h2>Player form</h2></header>${s.men.some(m => m.apps) ? '<p class="status" style="text-align:left">The first number is how good he is, out of 100. A mark is for how he played, out of 10: his average, then his last match.</p>' : '<p class="status" style="text-align:left">Nobody has played yet. Goals and marks appear here after your first match.</p>'}<div class="tbl form"><table><thead><tr><th>Player</th><th><i class="wide">Rating</i><i class="slim">Rate</i></th><th><i class="wide">Played</i><i class="slim">Apps</i></th><th>Goals</th><th><i class="wide">Average mark</i><i class="slim">Mark</i></th><th><i class="wide">Last match</i><i class="slim">Last</i></th></tr></thead><tbody>${L.map(({ m, p }) => `<tr><td>${esc(p.name)} <small>${ROLE_NAME[p.role ?? 'M']}</small></td><td>${p.ovr}</td><td>${m.apps}</td><td>${m.goals || ''}</td><td>${averageOf(m) ? averageOf(m).toFixed(1) : ''}</td><td>${m.rated.at(-1)?.toFixed(1) ?? ''}</td></tr>`).join('')}</tbody></table></div></div></div>`); a.on(e, { back: () => this.hub() }); a.show(e);
  }

  // ---------- the year is over
  protected yearEnd() {
    const s = this.s!, a = this.app, P = folkOf(s), won = s.premier === s.me, my = s.past.flatMap(w => w.fx).filter(f => f.a === s.me || f.b === s.me), w = my.filter(f => f.win === s.me).length, d = my.filter(f => f.win === 'draw').length, by = (v: (m: Man) => number) => s.men.map((m, k) => ({ m, k })).sort((x, y) => v(y.m) - v(x.m))[0], best = by(m => (m.rated.length >= 8 ? averageOf(m) : 0)), top = by(m => m.goals), S = teamOfYear(s), n = S.team.filter(x => x.mine).length, year = s.honours.filter(h => h.year === s.year);
    const e = el(`<div class="screen full"><div class="setup"><header><button class="btn small" data-a="back">Menu</button><h2>${won ? 'Premiers' : `${name(s.me)} ${s.year}`}</h2><button class="btn go" data-a="next" data-first>On to ${s.year + 1}</button></header><p class="status" style="text-align:left">${esc(standingAfl(s))}</p><div class="desk"><section><h3>Your year</h3><ol class="who"><li>Played ${my.length}, won ${w}${d ? `, drew ${d}` : ''}, lost ${my.length - w - d}</li>${year.map(h => `<li><i class="cd gold"></i>${esc(h.what)}</li>`).join('')}${best.m.rated.length >= 8 ? `<li>Best and fairest<b>${esc(P[best.k].name)}</b></li>` : ''}${top.m.goals ? `<li>Leading goalkicker<b>${esc(P[top.k].name)}, ${top.m.goals}</b></li>` : ''}</ol></section><section><h3>${s.year}</h3><ol class="who"><li>Premiers<b>${name(s.premier)}</b></li><li>First on the ladder<b>${name(s.minor)}</b></li></ol></section><section class="xv au"><h3>Team of the year</h3><p class="status" style="text-align:left">${n ? `${n} of your players made it.` : 'None of your players made it this time.'} Picked by the game.</p><ol class="who">${S.team.map(x => `<li class="${x.mine ? 'me' : ''}"><span>${PLACE[x.slot]}</span> ${esc(x.name)}<b>${name(x.team)}</b></li>`).join('')}<li>Player of the year<b>${esc(S.best.name)}</b></li></ol></section>${s.honours.length ? `<section><h3>Roll of honour</h3><ol class="who">${s.honours.slice().reverse().slice(0, 12).map(h => `<li>${esc(h.what)}<b>${h.year}</b></li>`).join('')}</ol></section>` : ''}</div><div class="row"><button class="btn" data-a="results">Ladder and results</button><button class="btn" data-a="stats">Player form</button><button class="btn" data-a="county">Gaelic season</button><button class="btn" data-a="fresh">Take over another club</button></div></div></div>`);
    a.on(e, { back: () => a.home(), next: () => { const W = nextAfl(s); s.news = []; s.last = ''; this.side(); this.keep(); winterNews(a, W, s.year, 'summer', () => this.hub()); }, results: () => this.results(), stats: () => this.form(), county: () => this.county(), fresh: () => { this.s = null; this.keep(); this.open(); } }); a.show(e);
  }
}
