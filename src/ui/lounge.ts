// Play somebody who is looking for a match right now, without knowing them: no code, no name and no typing. Meanwhile there is a match against the computer to be going on with.
import { homeOf } from '../data/grounds';
import { canPlay, team, teamsFor, type Code } from '../data/teams';
import { Lounge as Room, type Match } from '../net/lounge';
import { renew } from '../net/newest';
import { Net, VERSION, type NetMsg } from '../net/net';
import { kitPicture } from '../render/kit';
import type { Setup } from '../game/session';
import { lengthsOf, quarters, usual, CODES, type App } from './app';
import { el, esc } from './hud';
import { cleanPlan } from './tactics';
import { remind } from './whatsnew';
import { eightInIreland } from '../game/diary';

const FAIL = 25000, ORDER: Code[] = ['football', 'hurling', 'rules', 'afl'];
export class LoungeUI {
  private room: Room | null = null; private page: HTMLElement | null = null; private any = false; private meeting: Match | null = null; private timer = 0;
  constructor(private app: App) {}
  /** Looking, or about to start. */ get on() { return !!this.room; }
  stop() { this.room?.close(); this.room = null; this.page = null; this.meeting = null; clearTimeout(this.timer); }
  private get half() { const L = lengthsOf(this.app.p.code); return L[Math.min(1, L.length - 1)]; }
  /** The team last chosen, as long as it can be met by a stranger: a dream team is only for friends. */
  private mine(code: Code) { const p = this.app.p, id = p.code === code ? p.home : p.sides[code]?.[0] ?? usual(code); return id !== 'dream' && id !== 'friend' && canPlay(id, code) ? id : usual(code); }

  /** What to play, and with whom. */
  open() {
    this.stop(); const a = this.app, c = a.p.code, t = team(this.mine(c)), [, mins] = this.half; if (!a.s || a.s.s.mode !== 'demo') a.demo();
    const e = el(`<div class="screen full"><div class="setup" style="max-width:760px"><header><button class="btn small" data-a="back">Back</button><h2>Play somebody online</h2><button class="btn go" data-a="find" data-first>Find somebody</button></header><p class="lead">We find you somebody who is looking for a match now. You don’t need a friend or a code.</p><div class="side" style="--a:${t.kit.a};--b:${t.kit.b}"><div class="who">Your team</div><h3>${esc(t.name)}</h3><div class="ir">${esc(t.irish)}</div><div class="row"><button class="btn small" data-a="pick">Change team</button></div></div><div class="opts"><div class="opt"><span>Game</span>${a.seg('code', CODES, c)}</div><div class="opt"><span>If nobody wants that one</span>${a.seg('any', [[0, 'Keep looking'], [1, 'Play any game']] as [number, string][], +this.any)}</div></div><p class="status" style="text-align:left">${mins} minute${mins === '1' ? '' : 's'} a ${quarters(c) ? 'quarter' : 'half'}, and the weaker team is brought up to the stronger. Neither of you sees a name, only the team. All you can say to each other is a few ready-made lines, such as “Well played!”.</p></div></div>`);
    e.querySelector('.side')!.prepend(kitPicture(t.kit, t.irish, 150, c === 'afl')); a.segs(e, (k, v) => { if (k === 'any') this.any = v === '1'; else { a.recode(v as Code); this.open(); } });
    a.on(e, { back: () => a.home(), find: () => void this.look(), pick: () => a.pick(id => { a.p.home = id; if (a.p.away === id) a.p.away = usual(c, id); a.save(); this.open(); }) }); a.show(e);
  }

  /** Waiting for somebody. */
  async look() {
    const a = this.app; if (await renew({ find: '1' })) return; this.stop(); a.unknown = false; const c = a.p.code, codes = this.any ? [c, ...ORDER.filter(x => x !== c)] : [c]; this.room = new Room(codes, m => void this.meet(m), () => this.tell()); this.wait();
  }
  private wait() {
    const a = this.app, c = a.p.code, e = this.page = el(`<div class="screen full"><div class="setup" style="max-width:760px"><header><button class="btn small" data-a="back">Stop looking</button><h2>Looking for somebody</h2></header><p class="lead" id="st" role="status">Connecting.</p><p class="status" id="more" style="text-align:left"></p><div class="row"><button class="btn go" data-a="cpu" data-first>Play the computer while you wait</button><button class="btn" data-a="eight">Remind me at 8 o’clock</button></div><p class="status" style="text-align:left">Your match against somebody starts by itself the moment they come. The one against the computer is kept for you, to carry on another time.</p>${a.meanwhile(c)}</div></div>`);
    a.on(e, { eight: () => remind(a, { id: `eight-${+eightInIreland(new Date())}`, title: 'Play somebody on GAA Hero', text: 'Open the game and press “Play somebody online now”. This is the time suggested to everybody.', at: eightInIreland(new Date()), mins: 30 }), back: () => { this.stop(); this.open(); }, cpu: () => { const o = a.setup('cpu'), home = this.mine(c), away = o.away !== home && canPlay(o.away, c) ? o.away : usual(c, home); a.kick(Object.assign(o, { home, away, mySide: 0, runs: undefined, boss: undefined, squads: a.sides({ code: c, home, away, even: true }) } as Partial<Setup>)); a.toast('We are still looking. Your match starts by itself when somebody comes.'); } }); a.show(e); this.tell();
  }
  private tell() {
    const r = this.room, e = this.page; if (!r || !e || this.app.screen !== e) return; const c = this.app.p.code, n = r.others, names = (x: Code) => CODES.find(q => q[0] === x)![1].toLowerCase(), other = this.any ? undefined : ORDER.find(x => x !== c && n.by[x] > 0), put = (s: string, t: string) => { const x = e.querySelector(s)!; if (x.textContent !== t) x.textContent = t; };
    put('#st', this.meeting ? 'Somebody is here. Connecting you.' : !r.up ? r.waited > 12000 ? 'No connection yet. Check that you are online. This page keeps trying.' : 'Connecting.' : n.by[c] ? 'Somebody is here. One moment.' : r.waited < 6000 ? 'Looking.' : 'Nobody else is looking at the moment. We keep looking for as long as you are here.');
    put('#more', this.meeting || !r.up || r.waited < 6000 ? '' : other ? `Somebody is looking for a match of ${names(other)}. Go back and choose that, or “Play any game”.` : 'If nobody comes, try again at 8 o’clock some evening, Irish time. That is the time we suggest to everybody.');
  }

  /** Somebody was found: connect, tell each other the team, and start. */
  private meet(m: Match) {
    const a = this.app, R = this.room!; if (this.meeting) return; this.meeting = m; this.tell(); const n = new Net(); a.wire(n); const was = { away: n.onAway, back: n.onBack, close: n.onClose, msg: n.onMsg }; let begun = false;
    const lost = () => { if (begun || a.net !== n && a.net) return; begun = true; clearTimeout(this.timer); a.net = null; n.close(); if (this.room !== R) return; this.meeting = null; R.avoid(m.who); this.tell(); }; this.timer = window.setTimeout(lost, FAIL);
    const hello = () => n.send({ t: 'seat', v: VERSION, team: this.mine(m.code), plan: a.p.plan, simple: a.p.simple });
    n.onAway = () => { if (begun) was.away(); }; n.onBack = () => { if (begun) was.back(); }; n.onClose = why => { if (begun) was.close(why); else lost(); }; n.onOpen = hello;
    n.onMsg = x => { if (a.net !== n) return; if (x.t === 'seat') { if (!begun && n.host) { begun = true; this.start(n, x, m.code); } return; } if (x.t === 'start' && !begun) { begun = true; this.ready(m.code); } was.msg(x); };
    const go = m.host ? n.create(m.room.toUpperCase()) : n.join(m.room.toUpperCase()); go.catch(lost);
  }
  /** From here on it is a match like one against a friend. */
  private ready(code: Code) { const a = this.app; this.stop(); a.recode(code); a.versus = [0, 0, 0]; a.unknown = true; a.toast('Somebody is here. Your match is starting.'); }
  private start(n: Net, x: NetMsg, code: Code) {
    const a = this.app, home = this.mine(code), id = String(x.team); this.ready(code); let away = id !== 'dream' && id !== 'friend' && team(id) && canPlay(id, code) ? id : usual(code, home); if (away === home) away = usual(code, home); if (away === home) away = teamsFor(code).find(t => t.id !== home)!.id;
    a.lobby.simple = !!x.simple; a.lobby.plan = cleanPlan(x.plan); a.lobby.ready = true; const wx = (['sunny', 'cloudy', 'evening', 'sunny'] as const)[Math.floor(Math.random() * 4)], o = Object.assign(a.setup('host'), { code, home, away, halfSecs: this.half[0] * 60, ground: code === 'rules' ? 'croke' : homeOf(team(home), code), weather: wx, wet: 0, extraTime: false, hand: undefined, pair: undefined, squads: a.sides({ code, home, away, even: true }) } as Partial<Setup>);
    a.kick(o); /* after this, so that it carries both sides' tactics */ n.send({ t: 'start', o }); if (n.away) a.apart();
  }
}
