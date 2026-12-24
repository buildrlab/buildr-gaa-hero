// The voice in the gantry. Lines are ours; the browser speaks them (an Irish voice if the computer has one) and they always show as captions.
import type { Ev, Stats } from '../sim/types';
export interface Talk { name(i: number): string; last(i: number): string; county(s: number): string; score(): string; lead(): number; min(): number; half(): number; ground: string; hurl: boolean; num(i: number): number; /** What the match is, such as a final. */ title: string; /** A cup goes to the winner. */ cup: boolean; rain: boolean; stats(): [Stats, Stats] | null; scorers(): [number, number][]; /** Which part of the field this man is in, the way he is playing. */ where(i: number): 'back' | 'mid' | 'near' | 'close' | 'side' }
type L = string[]; const pick = (a: L, seen: Map<string, number>) => { const s = a.map(x => [x, seen.get(x) ?? 0] as const).sort((p, q) => p[1] - q[1] + (Math.random() - .5) * .5)[0][0]; seen.set(s, (seen.get(s) ?? 0) + 1); return s; };
const NOBODY = { p: -1, at: -99, long: false };
export class Commentary {
  on = true; voice: SpeechSynthesisVoice | null = null; /** The second voice, for the analysis. */ mate: SpeechSynthesisVoice | null = null; seen = new Map<string, number>(); busy = 0; pri = 0; caption: (s: string, big: boolean) => void = () => {}; now = 0; lastPlay = 0; vol = 1; idle = 0;
  constructor() { const load = () => { const v = globalThis.speechSynthesis?.getVoices() ?? []; this.voice = v.find(x => x.lang === 'en-IE') ?? v.find(x => /Moira|Irish/i.test(x.name)) ?? v.find(x => x.lang === 'en-GB' && !/female/i.test(x.name)) ?? v.find(x => x.lang.startsWith('en')) ?? null; this.mate = v.find(x => x !== this.voice && x.localService && /^en-(IE|GB|AU)/.test(x.lang)) ?? null; }; try { load(); speechSynthesis.addEventListener('voiceschanged', load); } catch { /* no speech here: captions only */ } }
  say(s: string, pri = 1, excited = 0, second = false) {
    if (this.now < this.busy && pri <= this.pri) return; this.pri = pri; const len = .9 + s.length * .058; this.busy = this.now + len; this.caption(s, pri > 2); if (!this.on || !globalThis.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s); const voice = second ? this.mate ?? this.voice : this.voice; if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-IE'; u.rate = 1.08 + excited * .14; u.pitch = (second && !this.mate ? .82 : 1) + excited * .22; u.volume = this.vol; speechSynthesis.speak(u); } catch { /* captions only */ }
  }
  private oneTwo = -99; private pulled = -99;
  /** The last few to give a hand pass, for spotting a give and go. */ hands: { p: number; at: number }[] = [];
  run = { side: -1, n: 0 }; tally = new Map<number, number>(); before = 0; extra = '';
  /** What the score means: a run, a lead taken, a level match, a man on fire. Said once the score itself has been called. */
  private score(e: Ev, t: Talk) {
    if (this.run.side === e.side) this.run.n++; else this.run = { side: e.side, n: 1 }; const n = (this.tally.get(e.p) ?? 0) + 1; this.tally.set(e.p, n); const d = t.lead() * (e.side ? -1 : 1), was = d - (e.type === 'goal' ? 3 : e.type === 'two' ? 2 : 1), C = t.county(e.side), O = t.county(1 - e.side), l = e.p >= 0 ? t.last(e.p) : C;
    this.extra = d === 0 ? ['All square!', `${C} are level.`][n % 2] : was <= 0 && d > 0 ? (this.run.n > 1 || was < 0 ? `And that puts ${C} in front.` : d > 1 ? `${C} lead by ${d}.` : `${C} edge ahead.`) : this.run.n === 3 ? `That's three in a row for ${C}. ${O} need a response.` : this.run.n === 5 ? `Five without reply. ${C} are running away with it.` : this.run.n > 5 && this.run.n % 3 === 0 ? `${this.run.n} in a row now for ${C}. ${O} can't lay a hand on them.` : n >= 4 && e.p >= 0 ? `That is ${n} scores for ${l}. He's having some day.` : d < 0 && d >= -2 && was < -2 ? `${C} are right back in this.` : d >= 9 ? `${C} are pulling well clear now.` : '';
    if (e.type === 'goal' || !this.extra && Math.random() < .6) this.extra = this.how(e, t) || this.extra;
  }
  /** Where a score came from: the ball that was won back, or the pass before it. */
  private how(e: Ev, t: Talk): string {
    if (e.s === 'free' || e.s === '45' || e.s === 'penalty' || e.p < 0) return ''; const w = this.won, g = this.gave.find(q => q.p !== e.p) ?? NOBODY, S = this.seen, mine = (p: number) => p >= 0 && (p < 15 ? 0 : 1) === e.side && p !== e.p;
    if (w.p >= 0 && (w.p < 15 ? 0 : 1) === e.side && this.now - w.at < 14) return w.p === e.p ? `He won that ball back himself, and he finished it too.` : pick([`It all came from the turnover. ${t.last(w.p)} did the hard work there.`, `Give ${t.last(w.p)} the credit. He won the ball back.`], S);
    if (mine(g.p) && this.now - g.at < 6) return pick(g.long ? [`What a ball in from ${t.last(g.p)}. He put it on a plate for him.`, `Watch the delivery from ${t.last(g.p)}. That's what made it.`] : [`Lovely hands from ${t.last(g.p)} to set him up.`, `${t.last(g.p)} drew his man and gave it at the right time.`], S);
    return e.type === 'goal' ? pick([`The goalkeeper had no chance with that.`, `You give a man that much room and he'll punish you.`, `That's a finish you'd be proud of.`], S) : '';
  }
  private won = { p: -1, at: -99 }; private gave: { p: number; at: number; long: boolean }[] = []; private missed = new Map<number, number>();
  stop() { try { speechSynthesis.cancel(); } catch { /* fine */ } this.busy = 0; }
  tick(dt: number) { this.now += dt; this.idle += dt; if (this.extra && this.now > this.busy + .25) { const s = this.extra; this.extra = ''; this.say(s, 3, .15, true); } this.colour(); }
  /** Naming the man on the ball, and often where he is. */
  private about(t: Talk, i: number, c: string, p: string, C: string): L {
    const near: Record<string, L> = { back: [`${c}, deep in his own half.`, `${c} brings it out of defence.`, `${C} build from the back through ${c}.`], mid: [`${c}, in the middle of the field.`, `${c} looks up and wants options.`, `${c} drives them on.`], near: [`${c}, inside the forty-five now.`, `${c} is probing for a way in.`, `${C} work it across to ${c}.`], close: [`${c}, close to goal!`, `This is dangerous. ${c}!`, `${c} with a sight of it!`], side: [`${c}, out by the sideline.`, `${c}, hugging the line.`, `${c} is hemmed in on the wing.`] };
    return [`${c}.`, `${p}.`, `Here's ${c}.`, `${c} for ${C}.`, `${c} moves it on.`, ...near[t.where(i)]];
  }
  talk: Talk | null = null; told = new Set<string>(); quietT = 0;
  /** A new match: everything said so far is forgotten. */
  fresh(t: Talk) { this.talk = t; this.told.clear(); this.tally.clear(); this.missed.clear(); this.won = { p: -1, at: -99 }; this.gave = []; this.run = { side: -1, n: 0 }; this.extra = ''; this.quietT = 0; this.asked = 0; }
  asked = 0;
  /** In a lull, the second voice says what the numbers show. Each thing is said once a half. */
  private colour() {
    const t = this.talk; if (!t || t.half() < 1 || this.now < this.busy + 2.2 || this.now - this.asked < 24 || t.min() < 4) return; const S = t.stats(); if (!S) return; this.asked = this.now; const h = t.half(), out: [string, string][] = [], add = (k: string, s: string) => { if (!this.told.has(k + h)) out.push([k + h, s]); }, pc = (a: number, all: number) => Math.round(100 * a / Math.max(1, all)), kick = t.hurl ? 'puck-out' : 'kick-out';
    for (const s of [0, 1]) {
      const o = 1 - s, C = t.county(s), O = t.county(o), A = S[s], B = S[o], poss = pc(A.poss, A.poss + B.poss);
      if (poss >= 58 && poss <= 85) add('poss' + s, `${C} have had ${poss} per cent of the ball. ${O} are chasing shadows.`);
      if (A.wides >= 4 && A.wides >= B.wides + 2) add('wides' + s, `That's ${A.wides} wides for ${C} now. You can't win a match like that.`);
      if (B.koAll >= 4 && pc(B.koWon, B.koAll) <= 45) add('ko' + s, `${O} are in trouble on their own ${kick}s. They have won only ${B.koWon} of ${B.koAll}.`);
      if (A.shots >= 5 && pc(A.scores, A.shots) >= 75) add('eff' + s, `${C} have been very sharp. ${A.scores} scores from ${A.shots} shots.`);
      if (A.turnovers >= 6 && A.turnovers >= B.turnovers + 3) add('to' + s, `${C} are coughing up the ball. ${A.turnovers} turnovers already.`);
      if (A.frees >= 5 && A.frees >= B.frees + 3) add('fr' + s, `The free count is ${A.frees} to ${B.frees} against ${C}. The manager won't like that.`);
      if (A.saves >= 2) add('sv' + s, `The ${C} goalkeeper has kept them in this. ${A.saves} saves.`);
      if (!t.hurl && A.twoHit >= 2) add('two' + s, `That's ${A.twoHit} two-point scores for ${C}. ${O} have to push out to the arc.`);
    }
    const top = t.scorers()[0]; if (top && top[1] >= 4) add('top' + top[0], `${t.name(top[0])} has ${top[1]} scores to his name. They can't get near him.`);
    if (t.rain) add('rain', `It's greasy out there. The ball is like a bar of soap.`); if (t.cup) add('cup', `You can see what it means. There is a cup on the line here.`); const d = t.lead(); if (h === 2 && t.min() > 22 && Math.abs(d) <= 3) add('tight', 'There is only a kick of the ball in this now.');
    if (!out.length) return; const [k, s] = out[Math.floor(Math.random() * Math.min(3, out.length))]; this.told.add(k); this.say(s, 1, 0, true);
  }
  event(e: Ev, t: Talk) {
    const p = e.p >= 0 ? t.name(e.p) : t.county(e.side), l = e.p >= 0 ? t.last(e.p) : t.county(e.side), C = t.county(e.side), O = t.county(1 - e.side), S = this.seen, P = (a: L, pri = 1, x = 0) => this.say(pick(a, S), pri, x); if (!['bounce', 'solo', 'hop'].includes(e.type)) this.idle = 0;
    const scored = e.type === 'goal' || e.type === 'two' || e.type === 'point'; if (scored && e.s !== 'pens') this.score(e, t); if (e.type === 'throwin' && t.half() === 1) this.run = { side: -1, n: 0 };
    if (e.type === 'half' || e.type === 'full') this.extra = ''; if (e.type === 'tackle' || e.type === 'steal' || e.type === 'block') this.won = { p: e.p, at: this.now }; if (e.type === 'hand' || ((e.type === 'kick' || e.type === 'strike') && t.where(e.p) !== 'close')) this.gave = [{ p: e.p, at: this.now, long: e.type !== 'hand' }, ...this.gave].slice(0, 2);
    switch (e.type) {
      case 'throwin': P(t.half() === 1 ? [`The ball is thrown in and we are away here at ${t.ground}!`, `Up it goes, and it's game on in ${t.ground}!`] : t.half() > 2 ? ['Extra time is under way. Tired legs out there now.', 'Another ten minutes to find a winner.'] : ['The second half is under way!', 'And we go again.', 'They get us started for the second period.'], 3, .3); break;
      case 'goal': P([`Goal! ${p}! The net is dancing!`, `It's a goal for ${C}! ${p} buries it!`, `${p}... Goal! Would you believe it!`, `He's done it! ${p} rattles the net for ${C}!`, `Green flag! ${p} finds the corner and ${C} supporters are out of their seats!`], 5, 1); break;
      case 'two': P([`Two points! What a strike from ${p}!`, `${p}, from way out... it's over! Orange flag, two points!`, `That is sensational from ${l}. Two for ${C}!`, `Outside the arc, and straight over the black spot! ${p}!`], 4, .8); break;
      case 'point': { const f = e.s === 'free', d = e.v ?? 0; if (f) P([`${p} makes no mistake from the free.`, `${l} strokes it over. Never in doubt.`, `Over it goes. ${l} is deadly from there.`], 3, .15); else if (e.s === '45') P(t.hurl ? [`${p} sends the sixty-five over the bar!`, `Clean as a whistle from the sixty-five. ${l}.`] : [`Straight over from the forty-five! Lovely technique from ${l}.`, `${p} lands the forty-five.`], 3, .4); else if (d > 36) P([`What a score! ${p} from distance!`, `${l} takes it on from far out, and it's over the bar!`], 3, .6); else P([`${p}... over the bar!`, `${l} with the point for ${C}.`, `White flag! ${p} splits the posts.`, `Lovely score from ${p}.`, `${l}... that's a beauty.`, `Curling, curling, and over from ${l}!`, `${p} has the time, and he has the point.`, `He makes that look easy. ${l}, over the bar.`, `${C} tick over another one through ${l}.`, `${p}, on the run, and it sails over!`], 3, .35); break; }
      case 'wide': if (e.s === 'shot') P([`${l} drags it wide.`, `Wide! ${l} won't be happy with that.`, `It's off target from ${p}.`, `${l} snatched at that one.`, `Plenty of legs, but no accuracy from ${l}.`, `The umpire waves it wide. A let-off for ${O}.`, `Ah, ${l} should do better there.`], 3); if (e.s === 'shot' && e.p >= 0) { const n = (this.missed.get(e.p) ?? 0) + 1; this.missed.set(e.p, n); if (n >= 2) this.extra = pick(n === 2 ? [`That's the second one ${l} has missed.`, `Two wides for ${l} now. He'll be annoyed with himself.`] : [`${n} wides from ${l}. Someone else should take the next one.`, `That's ${n} he has missed. He needs to look for a pass.`], S); } break;
      case 'save': P([`What a save! ${p} keeps it out!`, `${p} gets down brilliantly!`, `Denied by ${l}! Magnificent goalkeeping!`], 4, .8); break;
      case 'post': P(['Off the woodwork!', 'It hits the post!', 'It clips the upright!'], 4, .7); break;
      case 'block': P(e.s === 'hook' ? [`Hooked by ${p}!`, `Great hook from ${l}! He never got the strike away.`, `${l} gets the hurley in, and that's a brilliant hook.`] : [`Blocked down by ${p}!`, `Super block from ${l}! That's worth a score.`], 3, .4); break;
      case 'steal': case 'tackle': P([`${p} strips the ball!`, `Turnover! Great tackle from ${l}.`, `${l} gets a hand in, and ${C} have it.`, `Robbed! ${p} picks his pocket.`], 2, .3); break;
      case 'hit': if ((e.v ?? 0) > 3) P([`That's a fair shoulder from ${l}!`, `You could hear that one in the stand!`], 2, .4); break;
      case 'catch': if (e.v === 1 && e.s === 'contest' && Math.random() < .65) P([`What a catch by ${p}!`, `${l} rises highest!`, `Plucked from the clouds by ${p}!`, `Great hands from ${l}.`, `${p} goes up among them and comes down with it.`, `${C} win the one that matters, through ${l}.`], 2, .5); break;
      case 'mark': P(e.v ? [`${p} claims the mark!`] : [`A clean catch, and a mark for ${l}.`], 2, .2); break;
      case 'foul': if (e.s === 'steps') P([`Too many steps from ${l}. Free out.`], 2); else if (e.s === 'three up' || e.s === 'four back') P([`${C} are caught by the ${e.s === 'three up' ? 'three up' : 'four back'} rule! That's a costly free.`], 3); else P([`Free in. ${l} was the culprit.`, `The referee has seen that one. ${l} is penalised.`, `He's brought down. Free to ${O}.`], 1); break;
      case 'card': P(e.s === 'red' ? [`It's a red card! ${p} is off!`, `Straight to the line for ${p}. ${C} are down a man!`] : e.s === 'black' ? [`Black card for ${p}. Ten minutes in the sin bin.`] : [`Yellow card for ${p}. He'll have to be careful now.`], 4, .5); break;
      case 'pens': this.say(`Still nothing between them after extra time! This will be settled by penalties, five each. ${C} go first.`, 6, .5); break;
      case 'pen': if (!e.v) P([`${l} has missed! Oh, the agony!`, `No goal! ${C} have not scored from this one.`, `It stays out! What a moment for ${O}!`], 5, .8); break;
      case 'penalty': if (e.s === 'Shoot-out') { P([`Up steps the next man for ${C}.`, `${C} to take.`, `The long walk for the ${C} man.`], 2); break; } P([`Penalty! Penalty to ${C}!`, `He's pointed to the spot! ${C} have a penalty!`], 4, .8); break;
      case '45': P(t.hurl ? [`That's out for a sixty-five to ${C}.`] : [`${O} get the last touch. Forty-five to ${C}.`, `A forty-five for ${C}.`], 2); break;
      case 'hawk': P(['Was that over? They are going upstairs to Hawk-Eye.', `The umpires aren't sure. Let's see what Hawk-Eye says.`], 4, .3); break;
      case 'verdict': P(e.v ? ['Tá! It is a point!', 'Hawk-Eye says Tá! The score stands!'] : ['Níl! It is wide!', `Hawk-Eye says Níl. No score.`], 5, .6); break;
      case 'go': P([`Quick thinking, the solo and go from ${l}!`, `${l} doesn't wait. He's gone!`], 2, .3); break;
      case 'injury': P([`${p} is down, and he looks to be in some bother.`, `There's a stop for ${l}. The medics are having a look.`, `${l} has taken a knock there.`], 3); break;
      case 'sub': this.say(`A change for ${C}. ${e.s}.`, 1); break;
      case 'advance': P(['And the free is brought forward fifty metres!'], 3); break;
      case 'back': P(['That is a pass back to the goalkeeper. Free to the opposition.'], 3); break;
      case 'adv': P([`The referee plays the advantage to ${C}.`, `Arm out, play on. Advantage ${C}.`], 2); break;
      case 'advback': P([`Nothing came of it, so back we go for the ${C} free.`, `No advantage there. Free to ${C}.`], 2); break;
      case 'hooter': P(['There goes the hooter!'], 3, .3); break;
      case 'half': this.say(/[1-9]/.test(t.score()) ? `Half-time at ${t.ground}. It's ${t.score()}.` : `Half-time at ${t.ground}, and we are still waiting for a score.`, 5); { const d = t.lead(), q = t.scorers()[0]; this.extra = q && q[1] >= 3 ? `${t.name(q[0])} has been the difference so far, with ${q[1]} scores.` : Math.abs(d) >= 7 ? `${t.county(d > 0 ? 1 : 0)} need something big from their dressing room.` : 'All to play for in the second half.'; } break;
      case 'full': { const d = t.lead(); this.say(d === 0 ? `It's all over and there is nothing between them! ${t.score()}.` : e.s === 'pens' ? `${t.county(d > 0 ? 0 : 1)} win it on penalties! Scenes here in ${t.ground}!` : `It's all over! ${t.county(d > 0 ? 0 : 1)} win it! ${t.score()}.`, 6, .7); if (d) { const w = t.county(d > 0 ? 0 : 1), title = t.title.replace(/, \d{4}$/, ''); this.extra = t.cup ? `The cup is on its way home with ${w}. What a day for them.` : title ? `A big result for ${w} in the ${/division|league/i.test(title) ? 'league' : 'championship'}.` : Math.abs(d) <= 2 ? `You couldn't take your eyes off that one.` : `${w} were well worth it in the end.`; } break; }
      case 'shot': if (e.s === 'low') this.say(`${l} goes for goal!`, 2, .7); else if (e.s === 'two' && Math.random() < .5) this.say(`${l} from outside the arc...`, 1, .3); break;
      case 'hand': { this.hands = [...this.hands.slice(-2), { p: e.p, at: this.now }]; const [a, b, c] = this.hands; if (c && a.p === c.p && b.p !== a.p && c.at - a.at < 6 && this.now - this.oneTwo > 25 && this.now > this.busy) { this.oneTwo = this.now; this.lastPlay = this.now; const A = t.last(a.p), B = t.last(b.p); this.say(pick([`Lovely give and go from ${A}.`, `${A} and ${B} are playing one-twos out there.`, `${A} gives it, goes, and gets it back.`], S), 1, .1); break; } }
      // falls through
      case 'strike': if (e.s === 'pull' && this.now - this.pulled > 14 && this.now > this.busy) { this.pulled = this.now; this.lastPlay = this.now; this.say(pick([`${t.last(e.p)} pulls on it first time.`, `Ground hurling from ${t.last(e.p)}!`, `${t.last(e.p)} lets fly on the ground.`], S), 1, .15); break; }
      // falls through
      case 'kick': case 'pickup': if (this.now - this.lastPlay > 3.6 && e.p >= 0 && this.now > this.busy + .3) { this.lastPlay = this.now; const c = t.last(e.p); this.say(pick(e.type === 'pickup' ? [`${c} gathers.`, `${c} wins the break.`] : this.about(t, e.p, c, p, C), S), 0); } break;
    }
    if (this.idle === 0 && Math.random() < .004 && this.now > this.busy + 1.5) { const d = t.lead(), m = t.min(); if (m > 25 && t.half() === 2) this.say(d === 0 ? 'Level, and time is running out. This is what it is all about.' : `${t.county(d > 0 ? 0 : 1)} lead by ${Math.abs(d)} with the clock ticking down.`, 1); }
  }
}
