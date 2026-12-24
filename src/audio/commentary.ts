// The voice in the gantry. Lines are ours; the browser speaks them (an Irish voice if the computer has one) and they always show as captions.
import type { Ev } from '../sim/types';
export interface Talk { name(i: number): string; last(i: number): string; county(s: number): string; score(): string; lead(): number; min(): number; half(): number; ground: string; hurl: boolean; num(i: number): number }
type L = string[]; const pick = (a: L, seen: Map<string, number>) => { const s = a.map(x => [x, seen.get(x) ?? 0] as const).sort((p, q) => p[1] - q[1] + (Math.random() - .5) * .5)[0][0]; seen.set(s, (seen.get(s) ?? 0) + 1); return s; };
export class Commentary {
  on = true; voice: SpeechSynthesisVoice | null = null; seen = new Map<string, number>(); busy = 0; pri = 0; caption: (s: string, big: boolean) => void = () => {}; now = 0; lastPlay = 0; vol = 1; idle = 0;
  constructor() { const load = () => { const v = globalThis.speechSynthesis?.getVoices() ?? []; this.voice = v.find(x => x.lang === 'en-IE') ?? v.find(x => /Moira|Irish/i.test(x.name)) ?? v.find(x => x.lang === 'en-GB' && !/female/i.test(x.name)) ?? v.find(x => x.lang.startsWith('en')) ?? null; }; try { load(); speechSynthesis.addEventListener('voiceschanged', load); } catch { /* no speech here: captions only */ } }
  say(s: string, pri = 1, excited = 0) {
    if (this.now < this.busy && pri <= this.pri) return; this.pri = pri; const len = .9 + s.length * .058; this.busy = this.now + len; this.caption(s, pri > 2); if (!this.on || !globalThis.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s); if (this.voice) { u.voice = this.voice; u.lang = this.voice.lang; } else u.lang = 'en-IE'; u.rate = 1.08 + excited * .14; u.pitch = 1 + excited * .22; u.volume = this.vol; speechSynthesis.speak(u); } catch { /* captions only */ }
  }
  stop() { try { speechSynthesis.cancel(); } catch { /* fine */ } this.busy = 0; }
  tick(dt: number) { this.now += dt; this.idle += dt; }
  event(e: Ev, t: Talk) {
    const p = e.p >= 0 ? t.name(e.p) : t.county(e.side), l = e.p >= 0 ? t.last(e.p) : t.county(e.side), C = t.county(e.side), O = t.county(1 - e.side), S = this.seen, P = (a: L, pri = 1, x = 0) => this.say(pick(a, S), pri, x); if (!['bounce', 'solo', 'hop'].includes(e.type)) this.idle = 0;
    switch (e.type) {
      case 'throwin': P(t.half() === 1 ? [`The ball is thrown in and we are away here at ${t.ground}!`, `Up it goes, and it's game on in ${t.ground}!`] : ['The second half is under way!', 'And we go again.', 'They get us started for the second period.'], 3, .3); break;
      case 'goal': P([`Goal! ${p}! The net is dancing!`, `It's a goal for ${C}! ${p} buries it!`, `${p}... Goal! Would you believe it!`, `He's done it! ${p} rattles the net for ${C}!`, `Green flag! ${p} finds the corner and ${C} supporters are out of their seats!`], 5, 1); break;
      case 'two': P([`Two points! What a strike from ${p}!`, `${p}, from way out... it's over! Orange flag, two points!`, `That is sensational from ${l}. Two for ${C}!`, `Outside the arc, and straight over the black spot! ${p}!`], 4, .8); break;
      case 'point': { const f = e.s === 'free', d = e.v ?? 0; if (f) P([`${p} makes no mistake from the free.`, `${l} strokes it over. Never in doubt.`, `Over it goes. ${l} is deadly from there.`], 3, .15); else if (e.s === '45') P([`Straight over from the forty-five! Lovely technique from ${l}.`, `${p} lands the forty-five.`], 3, .4); else if (d > 36) P([`What a score! ${p} from distance!`, `${l} takes it on from far out, and it's over the bar!`], 3, .6); else P([`${p}... over the bar!`, `${l} with the point for ${C}.`, `White flag! ${p} splits the posts.`, `Lovely score from ${p}.`, `He makes that look easy. ${l}, over the bar.`, `${C} tick over another one through ${l}.`, `${p}, on the run, and it sails over!`], 3, .35); break; }
      case 'wide': if (e.s === 'shot') P([`${l} drags it wide.`, `Wide! ${l} won't be happy with that.`, `It's off target from ${p}.`, `The umpire waves it wide. A let-off for ${O}.`, `Ah, ${l} should do better there.`], 3); break;
      case 'save': P([`What a save! ${p} keeps it out!`, `${p} gets down brilliantly!`, `Denied by ${l}! Magnificent goalkeeping!`], 4, .8); break;
      case 'post': P(['Off the woodwork!', 'It comes back off the post!', 'The upright saves them!'], 4, .7); break;
      case 'block': P([`Blocked down by ${p}!`, `Super block from ${l}! That's worth a score.`], 3, .4); break;
      case 'steal': case 'tackle': P([`${p} strips the ball!`, `Turnover! Great tackle from ${l}.`, `${l} gets a hand in, and ${C} have it.`, `Robbed! ${p} picks his pocket.`], 2, .3); break;
      case 'hit': if ((e.v ?? 0) > 3) P([`That's a fair shoulder from ${l}!`, `You could hear that one in the stand!`], 2, .4); break;
      case 'catch': if (e.v === 1 && e.s === 'contest') P([`What a catch by ${p}!`, `${l} rises highest!`, `Plucked from the clouds by ${p}!`], 2, .5); break;
      case 'mark': P(e.v ? [`${p} claims the mark!`] : [`A clean catch, and a mark for ${l}.`], 2, .2); break;
      case 'foul': if (e.s === 'steps') P([`Too many steps from ${l}. Free out.`], 2); else if (e.s === 'three up' || e.s === 'four back') P([`${C} are caught by the ${e.s === 'three up' ? 'three up' : 'four back'} rule! That's a costly free.`], 3); else P([`Free in. ${l} was the culprit.`, `The referee has seen that one. ${l} is penalised.`, `He's brought down. Free to ${O}.`], 1); break;
      case 'card': P(e.s === 'red' ? [`It's a red card! ${p} is off!`, `Straight to the line for ${p}. ${C} are down a man!`] : e.s === 'black' ? [`Black card for ${p}. Ten minutes in the sin bin.`] : [`Yellow card for ${p}. He'll have to be careful now.`], 4, .5); break;
      case 'penalty': P([`Penalty! Penalty to ${C}!`, `He's pointed to the spot! ${C} have a penalty!`], 4, .8); break;
      case '45': P(t.hurl ? [`That's out for a sixty-five to ${C}.`] : [`${O} get the last touch. Forty-five to ${C}.`, `A forty-five for ${C}.`], 2); break;
      case 'hawk': P(['Was that over? They are going upstairs to Hawk-Eye.', `The umpires aren't sure. Let's see what Hawk-Eye says.`], 4, .3); break;
      case 'verdict': P(e.v ? ['Tá! It is a point!', 'Hawk-Eye says Tá! The score stands!'] : ['Níl! It is wide!', `Hawk-Eye says Níl. No score.`], 5, .6); break;
      case 'go': P([`Quick thinking, the solo and go from ${l}!`, `${l} doesn't wait. He's gone!`], 2, .3); break;
      case 'sub': this.say(`A change for ${C}. ${e.s}.`, 1); break;
      case 'advance': P(['And the free is brought forward fifty metres!'], 3); break;
      case 'back': P(['That is a pass back to the goalkeeper. Free to the opposition.'], 3); break;
      case 'hooter': P(['There goes the hooter!'], 3, .3); break;
      case 'half': this.say(`Half-time at ${t.ground}. It's ${t.score()}.`, 5); break;
      case 'full': { const d = t.lead(); this.say(d === 0 ? `It's all over and there is nothing between them! ${t.score()}.` : `It's all over! ${t.county(d > 0 ? 0 : 1)} win it! ${t.score()}.`, 6, .7); break; }
      case 'shot': if (e.s === 'low') this.say(`${l} goes for goal!`, 2, .7); else if (e.s === 'two' && Math.random() < .5) this.say(`${l} from outside the arc...`, 1, .3); break;
      case 'kick': case 'hand': case 'pickup': case 'strike': if (this.now - this.lastPlay > 3.6 && e.p >= 0 && this.now > this.busy + .3) { this.lastPlay = this.now; const c = t.last(e.p); this.say(pick(e.type === 'pickup' ? [`${c} gathers.`, `${c} wins the break.`] : [`${c}.`, `${p}.`, `${c} moves it on.`, `${c} for ${C}.`, `Here's ${c}.`, `Popped off by ${c}.`], S), 0); } break;
    }
    if (this.idle === 0 && Math.random() < .004 && this.now > this.busy + 1.5) { const d = t.lead(), m = t.min(); if (m > 25 && t.half() === 2) this.say(d === 0 ? 'Level, and time is running out. This is what it is all about.' : `${t.county(d > 0 ? 0 : 1)} lead by ${Math.abs(d)} with the clock ticking down.`, 1); }
  }
}
