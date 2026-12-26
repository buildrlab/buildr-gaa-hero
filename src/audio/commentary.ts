// The two people in the gantry: who says what, and when. The words are in lines.ts and the recorded voices in gantry.ts.
// Until the recordings have arrived, or without them, the browser reads the same words. They always show as captions.
import type { Drill } from '../sim/drills';
import { total, type Ev, type Score, type Stats } from '../sim/types';
import { countySlug, slug, type Part } from './gantry';
import { bits, BLANK, count, GAELIC, GOALS, type Key, LINES, packOf, POINTS, type Say, SIXES, welcomeTo } from './lines';
import type { Sound } from './sound';
export interface Talk { name(i: number): string; last(i: number): string; county(s: number): string; score(): string; totals(): [Score, Score]; /** Compromise rules, with its four quarters. */ ir?: boolean; /** Aussie rules, with four quarters of twenty minutes. */ afl?: boolean; /** Players on each side: 15, or 18 in Aussie rules. */ men?: number; lead(): number; min(): number; half(): number; ground: string; hurl: boolean; num(i: number): number; /** What the match is, such as a final. */ title: string; /** A cup goes to the winner. */ cup: boolean; rain: boolean; /** Taken up in the middle, as in a challenge. */ taken?: boolean; stats(): [Stats, Stats] | null; scorers(): [number, number][]; /** Which part of the field this man is in, the way he is playing. */ where(i: number): 'back' | 'mid' | 'near' | 'close' | 'side' }
interface Whom { p?: number; /** The side it is about. */ side?: number }
interface Next { key: Key; who: Whom; /** Seconds of quiet to leave first, so the crowd can be heard. */ wait: number; n?: number }
const WHERE = { back: 'hasBack', mid: 'hasMid', near: 'hasNear', close: 'hasClose', side: 'hasSide' } as const;
/** The surname, which is all a commentator uses. A second first name goes too. */
const surname = (n: string) => n.split(' ').slice(1).join(' ').replace(/^(Óg|Bán|Aodh|Michael|C) (?=\S)/, '').replace(/ Jr\.$/, '') || n;
/** The last `m` minutes of the half that settles it, or as much of a last quarter. */
const late = (t: Talk, m: number) => (t.ir ? t.half() === 4 && t.min() > 18 - m * .7 : t.afl ? t.half() > 4 || t.half() === 4 && t.min() > 20 - m * .7 : t.half() % 2 === 0 && t.min() > 35 - m);

/** Compromise rules shares the calls for a ball over the bar, but not those that speak of a point or a white flag. */
/** A few lines only make sense at some point of a match: nobody has covered much ground after two minutes, and no score wins a match before the end is near. */
export const timely = (line: string, t: Talk) => /wins the match/.test(line) ? late(t, 14) && Math.abs(t.lead()) <= 4 : /Three-quarter time, and|This will decide it/.test(line) ? Math.abs(t.lead()) <= 24 : /some ground today/.test(line) ? t.half() > 1 || t.min() >= 20 : true;
const fit = (k: 'point' | 'far' | 'free'): [Key, number][] => LINES[k].t.map((l, i) => [l, i] as const).filter(([l]) => !/point|white flag/i.test(l)).map(([, i]) => [k, i]);
const OVERS = { point: fit('point'), far: fit('far'), free: fit('free') };

const FINAL = /final/i, opening = (t: Talk): Key => (t.cup ? 'aflCup' : FINAL.test(t.title) ? 'aflFinal' : t.rain ? 'welcomeRain' : 'aflWelcome');

export class Commentary {
  on = true; /** Set when the advice is read out loud instead, so that the two never talk over each other. */ aloud: { on: boolean; say(s: string): void } | null = null; /** For the browser's own voices only. */ vol = 1; /** The sound engine, which holds the recorded voices. */ snd: Sound | null = null;
  voice: SpeechSynthesisVoice | null = null; /** The browser's second voice, for the analysis. */ mate: SpeechSynthesisVoice | null = null;
  caption: (s: string, big: boolean) => void = () => {}; seen = new Map<string, number>(); now = 0; busy = 0; pri = 0; lastPlay = 0; idle = 0; talk: Talk | null = null; tally = new Map<number, number>();
  private sideOf(p: number) { return p < (this.talk?.men ?? 15) ? 0 : 1; }
  private next: Next | null = null; private free = 0; /** When a shot last went wide: nobody praises the shooting straight after one. */ private wideAt = -99; /** Who has the last scores in a row, and how many. */ run = { side: -1, n: 0 }; private won = { p: -1, at: -99 }; private gave = { p: -1, at: -99 }; private missed = new Map<number, number>(); private told = new Set<string>(); private asked = 0; private hands: { p: number; at: number }[] = []; private oneTwo = -99; private pulled = -99; private loose = -99; private named = -1; private late = -99; private sold = -99;
  constructor() { const load = () => { const v = globalThis.speechSynthesis?.getVoices() ?? []; this.voice = v.find(x => x.lang === 'en-IE') ?? v.find(x => /Moira|Irish/i.test(x.name)) ?? v.find(x => x.lang === 'en-GB' && !/female/i.test(x.name)) ?? v.find(x => x.lang.startsWith('en')) ?? null; this.mate = v.find(x => x !== this.voice && x.localService && /^en-(IE|GB|AU)/.test(x.lang)) ?? null; }; try { load(); speechSynthesis.addEventListener('voiceschanged', load); } catch { /* no speech here: captions only */ } }

  private get gantry() { const g = this.snd?.gantry; return g?.ready ? g : null; }
  /** A line that isn't in the bank, such as what to do in a drill. */
  say(s: string, pri = 1, excited = 0, second = false) { if (this.aloud?.on) { this.aloud.say(s); this.caption(s, pri > 2); return; } const g = this.gantry, v = ([1, 0] as const).find(k => g?.knows({ say: s, v: k })); this.speak(v === undefined ? null : [{ say: s, v }], s, pri, excited, second); }
  private speak(parts: Part[] | null, text: string, pri: number, x: number, second: boolean): boolean {
    if (this.now < this.busy && pri <= this.pri) return false; this.pri = pri; const g = this.gantry, real = !!parts && !!g && this.on; this.busy = this.now + (real ? g.secs(parts) + .15 : .9 + text.length * .058); this.caption(text, pri > 2); if (!this.on) return true;
    if (real) { try { speechSynthesis.cancel(); } catch { /* none */ } void g.speak(parts, x >= .55, .9); return true; /* the sound engine sets how loud he is */ } g?.hush();
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text), voice = second ? this.mate ?? this.voice : this.voice; if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-IE'; u.rate = 1.08 + x * .14; u.pitch = (second && !this.mate ? .82 : 1) + x * .22; u.volume = this.vol; speechSynthesis.speak(u); } catch { /* captions only */ } return true;
  }
  /** Say something of this kind: the line heard least, among those that can be said about these people. With n, that very line. */
  private call(key: Key, who: Whom = {}, n = -1, pri = LINES[key].pri): boolean {
    const L: Say = LINES[key], t = this.talk!; if (!t && (who.p !== undefined || who.side !== undefined) || this.now < this.busy && pri <= this.pri) return false; const side = who.side ?? (who.p !== undefined && who.p >= 0 ? this.sideOf(who.p) : -1);
    const fill = (raw: string, g = this.gantry): [string, Part[], boolean] | null => {
      if (raw.includes('{K}') && (side < 0 || t.afl) || t?.afl && !key.startsWith('afl') && GAELIC.test(raw)) return null; if (t && !timely(raw, t)) return null; const line = raw.replace('{K}', () => t.county(side)), P: Part[] = []; let named = false; for (const b of bits(line)) { if ('say' in b) { const q: Part = { say: b.say, v: L.v }; if (g && !g.knows(q)) return null; P.push(q); continue; } const s = b.who === 'P' ? (who.p !== undefined && who.p >= 0 ? slug(surname(t.name(who.p))) : '') : side < 0 ? '' : countySlug(t.county(b.who === 'C' ? side : 1 - side)); if (!s || (g && !g.knows({ who: s }))) return null; if (b.who === 'P') named = true; P.push({ who: s }); }
      return [line.replace('{P}', () => surname(t.name(who.p!))).replace('{C}', () => t.county(side)).replace('{O}', () => t.county(1 - side)), P, named];
    };
    const some = (g = this.gantry) => (n >= 0 ? [L.t[n]] : L.t).map(l => [l, fill(l, g)] as const).filter((q): q is [string, [string, Part[], boolean]] => !!q[1]);
    let all = some(), real = true; if (!all.length && this.gantry && packOf(key)) { all = some(null); real = false; /* not recorded, so the browser reads it */ } if (!all.length) return false;
    // a name is worth hearing, but not the same one over and over
    const rank = ([l, [, , named]]: (typeof all)[number]) => (this.seen.get(l) ?? 0) + Math.random() * .6 + (named ? (who.p === this.named ? .35 : -.3) : 0), [line, [text, parts, named]] = all.map(q => [rank(q), q] as const).sort((a, b) => a[0] - b[0])[0][1];
    this.seen.set(line, (this.seen.get(line) ?? 0) + 1); if (named) this.named = who.p!; return this.speak(real ? parts : null, text, pri, L.x, L.v === 1);
  }
  /** What to say after this, once there has been a moment to hear the crowd. */
  private then(key: Key, who: Whom = {}, wait = .5, n?: number) { this.next = { key, who, wait, n }; }

  /** A new match: everything said so far is forgotten, and the names of the players are fetched. */
  fresh(t: Talk) {
    this.talk = t; this.told.clear(); this.tally.clear(); this.missed.clear(); this.won = { p: -1, at: -99 }; this.gave = { p: -1, at: -99 }; this.run = { side: -1, n: 0 }; this.next = null; this.shotAt = -99; this.free = this.asked = 0; this.named = -1; this.late = -99; this.reading = this.changed = this.margin = null; this.live = this.over = false; this.begin = true; const g = this.snd?.gantry; if (!g) return;
    g.clear(); g.extra(...(t.ir ? ['rules', 'totals'] : t.afl ? ['afl', 'sixes', 'totals'] : [])); const w = new Set([countySlug(t.county(0)), countySlug(t.county(1))]); for (let i = 0; i < (t.men ?? 15) * 2; i++) w.add(slug(surname(t.name(i)))); void g.meet([...w]);
  }
  /** As the teams come out. */
  welcome() { const t = this.talk; if (!t) return; if (this.snd?.fans.solemn) { this.caption(`The last lines of the anthem at ${t.ground}.`, true); return; } const w = welcomeTo(t.ground), g = this.gantry; if (!g || g.knows({ say: w, v: 0 })) { this.speak([{ say: w, v: 0 }], w, 3, .3, false); this.then(t.afl ? opening(t) : t.cup ? 'welcomeCup' : t.rain ? 'welcomeRain' : 'welcome', {}, .35, t.cup || t.rain || t.afl ? undefined : 1); } else this.call(t.afl ? opening(t) : t.cup ? 'welcomeCup' : t.rain ? 'welcomeRain' : 'welcome'); }
  /** Something a manager changed at half-time, to be mentioned once the second half has been called. */
  notice(key: 'press' | 'drop', side: number) { this.changed = { key, who: { side }, wait: .4 }; }
  private changed: Next | null = null;
  // ---- the training ground
  private drill: Drill | null = null; private tries = 0; private praised = 0;
  /** The coach, watching a drill: a word after some of the good tries, and a nudge before one that has to be right. Call it every frame. */
  coach(D: Drill) {
    if (D !== this.drill) { this.drill = D; this.tries = 0; this.praised = -9; this.talk = this.next = null; /* nothing more about the last match */ }
    const n = D.log.length, need = D.need - D.hits; if (n === this.tries) return; this.tries = n; if (n === D.s.of || need <= 0) return;
    // the caption already says what went wrong, so the voice leaves a miss alone
    if (n === D.s.of - 1) this.then('cLast', {}, 1); else if (D.ok && n - this.praised >= 2) { this.praised = n; this.call('cOne', {}, -1, 3); }
  }
  /** What the coach makes of the drill. */
  verdict(D: Drill, everyDrill: boolean) { this.next = null; this.then(!D.passed ? 'cNot' : everyDrill ? 'cAll' : D.hits === D.log.length ? 'cPerfect' : 'cPass', {}, .6); }
  stop() { try { speechSynthesis.cancel(); } catch { /* fine */ } this.snd?.gantry?.hush(); this.busy = 0; this.next = this.reading = this.margin = null; }
  tick(dt: number) {
    this.now += dt; this.idle += dt; if (this.now < this.busy) { this.free = 0; return; } this.free += dt; const r = this.reading; if (r) { if (this.free >= .3) { this.reading = null; this.speak(r.P, r.text, 6, .3, false); } return; } const M = this.margin; if (M) { if (this.free >= M.wait) { this.margin = null; if (this.talk) this.lead(this.talk, M.side, M.by); } return; } const q = this.next; if (q) { if (this.free >= q.wait) { this.next = null; this.call(q.key, q.who, q.n); } return; } this.colour();
  }

  /** A score from before the page was closed, so that he knows who has scored and doesn't call the next one the first. */
  recall(e: Ev) { if (e.type === 'throwin') this.begin = false; if (e.type === 'half') this.begin = true; if (!['goal', 'point', 'two', 'over'].includes(e.type) || e.s === 'pens') return; if (this.run.side === e.side) this.run.n++; else this.run = { side: e.side, n: 1 }; this.tally.set(e.p, (this.tally.get(e.p) ?? 0) + 1); }
  /** What the score means: a run, a lead taken, a level match, a man on fire. Said once the score itself has been called. */
  private score(e: Ev, t: Talk) {
    if (this.run.side === e.side) this.run.n++; else this.run = { side: e.side, n: 1 }; const n = (this.tally.get(e.p) ?? 0) + 1; this.tally.set(e.p, n); const d = t.lead() * (e.side ? -1 : 1), was = d - (e.type === 'goal' ? t.ir || t.afl ? 6 : 3 : e.type === 'over' ? 3 : e.type === 'two' ? 2 : 1), R = this.run.n, w = { side: e.side }, first = [...this.tally.values()].reduce((a, b) => a + b, 0) === 1, wait = e.type === 'goal' ? 2.4 : e.type === 'two' ? 1 : .45, end = late(t, 10);
    if (t.afl) { this.sixes(e, t, { d, was, n, R, wait, end, first }); return; }
    if (e.type === 'goal') { if (Math.random() < .75) this.then(this.how(e) ?? 'mGoal', {}, wait); else this.then(d === 0 ? 'level' : was <= 0 && d > 0 ? 'front' : 'mGoal', w, wait); }
    else if (first && !(t.ir && t.totals()[0].p + t.totals()[1].p)) this.then('first', {}, wait); else if (d === 0) this.then('level', w, wait); else if (was <= 0 && d > 0) this.then('front', w, wait); else if (R === 3) this.then('mRun3', {}, wait); else if (R === 5) this.then('mRun5', {}, wait, d >= (t.afl ? 30 : t.ir ? 18 : t.hurl ? 8 : 6) ? -1 : 1); else if (n >= 4 && n % 2 === 0 && e.p >= 0) this.then('mHot', {}, wait); else if (d < 0 && d >= (t.ir ? -4 : -2) && was < (t.ir ? -4 : -2) && (t.half() > 1 || t.min() > 18)) this.then(Math.random() < .5 ? 'back' : 'mClose', w, wait); else if (d >= (t.ir ? 18 : 9) && was < (t.ir ? 18 : 9)) this.then('mClear', {}, wait);
    else if (end && Math.abs(d) <= (t.ir ? 6 : 2) && this.now - this.late > 60) { this.late = this.now; this.then('tight', {}, wait, d ? Math.floor(Math.random() * 3) : 3); } else { const how = Math.random() < .3 ? this.how(e) : null; if (how) this.then(how, {}, wait); else if (d > 0 && d <= 10 && Math.random() < .55) this.then('leadBy', w, wait, d - 1); }
  }
  /** After a goal in Aussie rules: what it did to the match, how it came about, or how far in front they are. */
  private sixes(e: Ev, t: Talk, { d, was, n, R, wait, end, first }: { d: number; was: number; n: number; R: number; wait: number; end: boolean; first: boolean }) {
    const w = { side: e.side }; if (first) this.then('aflFirst', {}, wait); else if (d === 0) this.then('level', w, wait); else if (was <= 0 && d > 0) this.then('front', w, wait); else if (n >= 4 && e.p >= 0) this.then('mHot', {}, wait); else if (R === 3) this.then('mRun3', {}, wait); else if (R === 5) this.then('mRun5', {}, wait, d >= (t.afl ? 30 : t.ir ? 18 : t.hurl ? 8 : 6) ? -1 : 1);
    else if (end && Math.abs(d) <= 6 && this.now - this.late > 60) { this.late = this.now; this.then('tight', {}, wait, Math.floor(Math.random() * 3)); } else if (d < 0 && d >= -9 && was < -9 && t.half() > 1) this.then(Math.random() < .5 ? 'back' : 'mClose', w, wait); else if (d >= 36 && was < 36) this.then('mClear', {}, wait);
    else if (Math.random() < .3) this.margin = { side: d > 0 ? e.side : 1 - e.side, by: Math.abs(d), wait }; else this.then(this.how(e) ?? (e.s ? 'aflMSet' : 'aflMGoal'), {}, wait);
  }
  /** "Carlton. Twelve points. That's the difference now." */
  private margin: { side: number; by: number; wait: number } | null = null;
  private lead(t: Talk, side: number, by: number) { const C = t.county(side), end = LINES.aflSecond.t[0], P: Part[] = [{ who: countySlug(C) }, { say: POINTS[by], v: 0 }, { say: end, v: 0 }], g = this.gantry; if (by < POINTS.length && (!g || P.every(p => g.knows(p)))) this.speak(P, `${C}, ${POINTS[by].toLowerCase()}. ${end}`, 2, .3, false); }
  /** Where a score came from: the ball that was won back, or the pass before it. */
  private how(e: Ev): Key | null { if (e.s === 'free' || e.s === '45' || e.s === 'penalty' || e.s === 'sideline' || e.p < 0) return null; const mine = (p: number) => p >= 0 && this.sideOf(p) === e.side; return mine(this.won.p) && this.now - this.won.at < 14 ? 'mWon' : mine(this.gave.p) && this.gave.p !== e.p && this.now - this.gave.at < 6 ? 'mPass' : null; }
  /** In a lull, the second voice says what the numbers show. Each thing is said once a half. */
  private colour() {
    const t = this.talk; if (!t || this.over || t.half() < 1 || this.free < 2 || this.now - this.asked < 22 || t.min() < 4) return; const S = t.stats(); if (!S) return; this.asked = this.now; const h = t.half(), part = t.afl ? '' : t.ir ? Math.ceil(h / 2) : h, /* once a half, not once a quarter; in Aussie rules there is one line for each, so once a match */ once = (k: Key) => k + (t.ir && k === 'mKick' ? '' : part), out: Key[] = [], add = (k: Key, when: boolean) => { if (when && !this.told.has(once(k))) out.push(k); }, pc = (a: number, all: number) => 100 * a / Math.max(1, all), d = Math.abs(t.lead());
    if (t.afl) { this.numbers(t, S, add, d, pc); const k = out[Math.floor(Math.random() * Math.min(3, out.length))]; if (k) { this.told.add(k + part); this.call(k); } return; }
    for (const s of [0, 1]) { const A = S[s], B = S[1 - s], poss = pc(A.poss, A.poss + B.poss); add('mPoss', (t.min() > 10 || h > 1) && poss >= 58 && poss <= 85); add('mWides', A.wides >= 4 && A.wides >= B.wides + 2); add(t.hurl ? 'mPuck' : 'mKick', B.koAll >= 4 && pc(B.koWon, B.koAll) <= 45); add('mSharp', this.now - this.wideAt > 20 && A.shots >= 5 && pc(A.scores, A.shots) >= 75); add('mTurn', A.turnovers >= 6 && A.turnovers >= B.turnovers + 3); add('mFrees', A.frees >= 5 && A.frees >= B.frees + 3); add('mKeeper', A.saves >= 2); add('mTwos', !t.hurl && A.twoHit >= 2); }
    add('mRain', t.rain); add('mCup', t.cup); if (t.ir) { add('irMTackle', S[0].tackles + S[1].tackles > 12); add('irMBall', h < 3 && !this.told.has('irMBall1')); add('irMBehind', S.some(A => A.behinds >= 4)); } add('mTight', late(t, 13) && d <= (t.ir ? 6 : 3)); add('done', late(t, 7) && d >= (t.ir ? 19 : 10)); if (!out.length) return; const k = out[Math.floor(Math.random() * Math.min(3, out.length))]; this.told.add(once(k)); if (k === 'mWides' || k === 'mSharp') this.told.add(once(k === 'mWides' ? 'mSharp' : 'mWides')); /* both can be true, of different sides, but nobody could tell which he meant */ this.call(k, {}, t.ir && k === 'mKick' ? 1 : -1); /* nobody may go short in compromise rules */
  }
  /** What the numbers show in Aussie rules. */
  private numbers(t: Talk, S: [Stats, Stats], add: (k: Key, when: boolean) => void, d: number, pc: (a: number, all: number) => number) {
    add('mTight', late(t, 13) && d <= 9); add('done', late(t, 7) && d >= 37); add('mRain', t.rain); for (const s of [0, 1]) { const A = S[s], B = S[1 - s], ahead = (k: 'taps' | 'clear' | 'in50' | 'marks' | 'poss', n: number, share: number) => A[k] >= n && pc(A[k], A[k] + B[k]) >= share; add('aflMTaps', ahead('taps', 5, 64)); add('aflMClear', ahead('clear', 5, 62)); add('aflMIn50', ahead('in50', 7, 60)); add('aflMMarks', ahead('marks', 10, 60)); add('mPoss', ahead('poss', 20, 58)); add('aflMBehinds', t.totals()[s].p >= 4 && t.totals()[s].p > t.totals()[s].g); add('mTurn', A.turnovers >= 8 && A.turnovers >= B.turnovers + 4); add('mSharp', this.now - this.wideAt > 20 && t.totals()[s].g >= 4 && t.totals()[s].g >= t.totals()[s].p * 3); } add('aflMTackle', S[0].tackles + S[1].tackles > 14);
  }
  /** The score, read out: "Kerry. One goal and twelve points. Cork. Eleven points." */
  private read(t: Talk, first: Key, who: Whom = {}) { this.margin = null;
    this.call(first, who); const sc = t.totals().map(s => (t.ir ? [0, total(s)] : [s.g, s.p + s.two * 2])); const g = this.gantry, P: Part[] = [], T: string[] = [];
    for (const s of t.lead() < 0 ? [1, 0] : [0, 1]) { if (t.afl) { const q = t.totals()[s], all = total(q), C = t.county(s); if (q.g >= SIXES.length || q.p > 40 || all > 199) return; if (!all) { P.push({ who: countySlug(C) }, { say: BLANK, v: 0 }); T.push(`${C}, ${BLANK.toLowerCase()}.`); continue; } P.push({ who: countySlug(C) }, ...[SIXES[q.g], ...count(q.p), ...count(all)].map(say => ({ say, v: 0 as const }))); T.push(`${C}, ${SIXES[q.g].toLowerCase()} ${count(q.p).join(' ').toLowerCase()}, ${count(all).join(' ').toLowerCase()}.`); continue; } const [G, p] = sc[s], C = t.county(s); if (G >= GOALS.length || p >= POINTS.length) return; P.push({ who: countySlug(C) }); if (G) P.push({ say: GOALS[G], v: 0 }); P.push({ say: POINTS[p], v: 0 }); T.push(`${C}, ${G ? GOALS[G].toLowerCase() + ' ' : ''}${POINTS[p].toLowerCase()}.`); }
    const known = !g || P.every(p => g.knows(p)); if (!known && !t.afl) return; this.reading = { P: known ? P : null, text: T.join(' ') };
  }
  /** Set by a goal in compromise rules, so that the throw-up after it isn't called as a new quarter. */ private live = false; /** The match has been played, so there is nothing more to advise. */ private over = false;
  private reading: { P: Part[] | null; text: string } | null = null;

  /** A penalty shoot-out or a free-taking contest is on, where nobody runs off anybody. */ private spotKicks = false;
  event(e: Ev, t: Talk) {
    if (e.type === 'pens') this.spotKicks = true; else if (e.type === 'throwin') this.spotKicks = false; if (this.spotKicks && ['pickup', 'hand', 'catch', 'kick', 'strike'].includes(e.type)) return;
    const s = e.side, hurl = t.hurl, me: Whom = { p: e.p, side: s }, end = late(t, 8), close = Math.abs(t.lead()) <= (t.ir ? 6 : 3), scored = e.type === 'goal' || e.type === 'two' || e.type === 'point' || e.type === 'over'; if (!['bounce', 'solo', 'hop'].includes(e.type)) this.idle = 0;
    if (e.type === 'throwin' && t.half() === 1) this.run = { side: -1, n: 0 }; if (['tackle', 'steal', 'block'].includes(e.type)) this.won = { p: e.p, at: this.now }; if (e.type === 'hand' || (e.type === 'kick' || e.type === 'strike') && t.where(e.p) !== 'close') this.gave = { p: e.p, at: this.now }; if (scored || ['shot', 'behind', 'held', 'wide', 'save', 'card', 'penalty', 'half', 'full', 'hawk', 'throwin'].includes(e.type)) this.next = this.margin = null;
    if (e.type === 'throwin' && t.taken && this.begin) { this.begin = false; this.live = true; return; } // it had started long before
    if (scored && this.pri < 5) this.pri = 0; // whatever else he was saying, a score breaks in
    if (e.type === 'hawk') this.asked = this.now; // nobody chats while everybody waits for Hawk-Eye
    if (t.afl) { this.footy(e, t, me, end); return; }
    if (e.type === 'shot') this.shotAt = this.now;
    switch (e.type) {
      case 'throwin': if (t.ir && this.live) { this.live = false; this.call('irUp'); break; } /* after a goal */ if (t.ir && t.half() > 1) { this.call((['irS2', 'irS3', 'irS4'] as const)[t.half() - 2] ?? 'irS4'); this.changed = null; break; } this.call(t.half() === 1 ? hurl ? 'throwinHurl' : 'throwin' : t.half() > 3 ? 'extra2' : t.half() > 2 ? 'extra' : 'second'); if (t.half() > 1 && this.changed) { this.next = this.changed; this.changed = null; } break;
      case 'goal': this.live = !!t.ir; this.call(end && close && Math.random() < .7 ? 'goalLate' : t.ir && Math.random() < .6 ? 'irGoal' : hurl && Math.random() < .4 ? 'goalHurl' : 'goal', me); if (e.s !== 'pens') this.score(e, t); break;
      case 'over': { const own = e.s === 'free' || e.s === '45' ? 'irFree' : (e.v ?? 0) > 38 ? 'irFar' : 'irOver'; if (Math.random() < (own === 'irFree' ? .5 : .7) && this.call(own, me)) { this.score(e, t); break; } const L = OVERS[e.s === 'free' || e.s === '45' ? 'free' : (e.v ?? 0) > 38 ? 'far' : 'point'], [k, n] = L[Math.floor(Math.random() * L.length)]; this.call(k, me, n); this.score(e, t); break; }
      case 'behind': if (e.p >= 0) this.call('irBehind', me); else this.call('irRushed'); break;
      case 'held': if (Math.random() < .65) this.call('irHeld', me); break;
      case 'two': this.call('two', me); this.score(e, t); break;
      case 'point': if (hurl && e.s === 'sideline') { this.call('cut', me); this.score(e, t); if (!this.next || Math.random() < .6) this.then('mCut', {}, .9); break; } this.call(e.s === 'free' ? 'free' : e.s === '45' ? hurl ? 'sixtyfive' : 'fortyfive' : (e.v ?? 0) > (hurl ? 58 : 36) ? 'far' : 'point', me); this.score(e, t); break;
      case 'wide': if (e.s !== 'shot') break; this.wideAt = this.now; this.call(end && close ? 'wideLate' : 'wide', me); if (e.p >= 0) { const n = (this.missed.get(e.p) ?? 0) + 1; this.missed.set(e.p, n); if (n >= 2) this.then(n === 2 ? 'mMiss2' : 'mMiss3'); else if (Math.random() < .25) this.then('mWide'); } break;
      case 'short': this.call('short'); break;
      case 'save': this.call('save', me); if (Math.random() < .5) this.then('mSave', {}, 1); break;
      case 'post': this.call('post'); break;
      case 'block': this.call(e.s === 'hook' ? 'hook' : 'block', me); break;
      case 'steal': case 'tackle': this.call(hurl ? 'stealHurl' : 'steal', me); break;
      case 'hit': if ((e.v ?? 0) > 3) this.call('hit', me); break;
      case 'catch': if (e.v === 1 && e.s === 'contest' && Math.random() < .7) this.call(hurl ? 'catchHurl' : 'catch', me); break;
      case 'mark': if (!t.ir || Math.random() < .4) this.call('mark', me); break;
      case 'foul': if (e.s === 'steps') this.call('steps'); else if (e.s === 'holding') this.call('irHolding'); else if (e.s === 'hands') this.call('irHands'); else if (e.s === 'short') this.call('irShort'); else if (e.s === 'three up' || e.s === 'four back') this.call('breach'); else this.call('foul'); break;
      case 'card': this.call(e.s === 'red' ? e.v ? 'red2' : 'red' : e.s === 'black' ? 'black' : 'yellow', me); break;
      case 'pens': if (!e.s) this.call('pens'); /* that line speaks of extra time */ break;
      case 'pen': if (!e.v && e.s !== 'frees') this.call('penMiss'); break;
      case 'penalty': this.call(e.s === 'Shoot-out' ? 'penStep' : 'penalty'); break;
      case '45': this.call(hurl ? 'sixty' : 'forty'); break;
      case 'sideline': if (Math.random() < .5) this.call(hurl ? 'lineCut' : 'lineBall', { side: s }); break;
      case 'hawk': this.call('hawk'); break;
      case 'verdict': this.call(e.v ? 'ta' : 'nil', {}, -1, 5); break;
      case 'go': this.call('go', me); break;
      case 'step': if (this.now - this.sold > 40) { this.sold = this.now; this.call('step', me); } break;
      case 'ruck': if (Math.random() < .65) this.call('ruck'); break;
      case 'injury': this.call('injury', me); break;
      case 'sub': { const on = slug(surname((e.s ?? '').split(' for ')[0])); void this.snd?.gantry?.meet([on]); this.call('sub'); break; }
      case 'advance': this.call('advance'); break;
      case 'back': this.call('backpass'); break;
      case 'adv': this.call('adv'); break;
      case 'advback': this.call('advback'); break;
      case 'hooter': if (!t.ir || t.half() === 4) this.call(e.v ? 'hooterKick' : 'hooter', {}, e.v && this.now - this.shotAt < 5 ? 1 : -1); /* a quarter ends in words of its own */ break;
      case 'added': this.added(e.v ?? 0, t); break;
      case 'kickout': if (this.now > this.busy + 1 && !this.next && Math.random() < .25) this.call(hurl ? 'puckout' : 'kickout'); break;
      case 'half': this.live = false; if (t.ir && t.half() !== 2) { this.read(t, t.half() === 1 ? 'irQ1' : 'irQ3'); break; } if (!t.ir && t.half() === 2) { this.read(t, 'toExtra'); this.then('mExtra', {}, .5); break; } if (!t.ir && t.half() > 2) { this.call('halfExtra'); break; } if (/[1-9]/.test(t.score())) { this.read(t, 'half'); this.then(Math.abs(t.lead()) >= (t.ir ? 13 : 7) ? 'mHalfBig' : 'mHalfTight', {}, .5); } else this.call('halfBlank'); break;
      case 'full': { this.over = true; const d = t.lead(); if (!d) this.read(t, 'fullDraw'); else if (e.s === 'pens') this.call('fullPens'); else this.read(t, t.cup ? 'fullCup' : 'fullWin', me); if (d) this.then(t.cup ? 'mCupWon' : Math.abs(d) <= (t.ir ? 6 : 2) ? 'mFullTight' : 'mFullBig', {}, 1.2); break; }
      case 'shot': if (e.s === 'low') this.call('shot', me); else if (e.s === 'two' && Math.random() < .5) this.call('shotTwo'); break;
      case 'hand': { this.hands = [...this.hands.slice(-2), { p: e.p, at: this.now }]; const [a, b, c] = this.hands; if (c && a.p === c.p && b.p !== a.p && c.at - a.at < 6 && this.now - this.oneTwo > 25 && this.now > this.busy) { this.oneTwo = this.lastPlay = this.now; this.call('oneTwo'); break; } }
      // falls through
      case 'strike': if (e.s === 'pull' && this.now - this.pulled > 14 && this.now > this.busy) { this.pulled = this.lastPlay = this.now; this.call('ground'); break; }
      // falls through
      case 'kick': case 'pickup':
        if (e.s === 'ruck' && e.type === 'pickup') { if (Math.random() < .7) { this.lastPlay = this.now; if (this.now < this.busy) this.then('ruckOut', me, .05); else this.call('ruckOut', me); } break; }
        if (this.now - this.lastPlay < 3.2 || e.p < 0 || this.now < this.busy + .25 || this.next) break; this.lastPlay = this.now;
        if (e.type === 'pickup' && this.now - this.loose > 20 && Math.random() < .3) { this.loose = this.now; this.call('scramble'); } else if (e.type === 'pickup') this.call('wins', me); else { const x = Math.random(); if (x < .38) this.call('has', me) || this.call('hasNobody'); else if (x < .85) this.call(WHERE[t.where(e.p)], me); else this.call('hasNobody'); } break;
    }
  }
  /** The board goes up near the end of a half in hurling. If it settles the match, the second voice says what is left to play for. */
  private added(min: number, t: Talk) {
    if (!LINES.added.t[min - 1]) return; if (!this.call('added', {}, min - 1)) { this.then('added', {}, .3, min - 1); return; } /* he is calling a score, so it waits */
    const d = Math.abs(t.lead()); if (t.half() % 2 === 0 && (d <= 3 || d >= 10)) { this.late = this.now; this.then(d <= 3 ? 'mAddTight' : 'mAddWon', {}, .7); }
  }
  /** Aussie rules: no goalkeeper and no bar, but a mark to talk about every few seconds. */
  private footy(e: Ev, t: Talk, me: Whom, end: boolean) {
    if (e.type === 'mark' || e.type === 'foul') this.still = true; else if (['go', 'pickup', 'hand', 'kick', 'throwin', 'steal'].includes(e.type)) this.still = false;
    const close = Math.abs(t.lead()) <= 9, quiet = this.now > this.busy + .25 && !this.next && !this.margin, x = Math.random();
    switch (e.type) {
      case 'throwin': if (!this.begin) { if (this.live && quiet && x < .5) this.call('aflUp'); this.live = false; break; } this.begin = this.live = false; this.call(t.half() > 4 ? t.half() % 2 ? 'aflExtra' : 'aflExtra2' : (['aflStart', 'aflS2', 'aflS3', 'aflS4'] as const)[t.half() - 1]); break;
      case 'goal': this.live = true; this.call(end && close && x < .7 ? 'aflGoalLate' : (e.v ?? 0) > 50 && x < .8 ? 'aflGoalFar' : e.s ? 'aflGoalSet' : 'aflGoal', me); this.score(e, t); break;
      case 'behind': if (this.now - this.struck < 1.5) break; /* off the post, which has been said */ if (e.p < 0) this.call('aflRushed'); else { const n = (this.missed.get(e.p) ?? 0) + 1; this.missed.set(e.p, n); this.call(end && close ? 'aflBehindLate' : 'aflBehind', me); if (n === 2 || n === 3) this.then(n === 2 ? 'mMiss2' : 'mMiss3', {}, .5); else if (x < .25) this.then('aflMMiss'); } break;
      case 'post': this.struck = this.now; this.call('aflPost'); break;
      case 'wide': this.call('aflFull', me); break;
      case 'mark': if (e.v === 1) { if (this.call('aflBigMark', me) && x < .2) this.then('aflMMark', {}, .8); } else if (t.where(e.p) === 'close' && x < .7) this.call('aflSet', me); else if (quiet && x < .5 && this.now - this.lastPlay > 2.5) { this.lastPlay = this.now; this.call('aflMark', me); } break;
      case 'tap': if (e.v === 1 && x < .6) this.call('aflTap', me); break;
      case 'spoil': if (x < .35) this.call('aflSpoil', me); break;
      case 'ballup': if (x < .7) this.call('aflBallup'); break;
      case 'boundary': if (x < .6) this.call('aflBoundary'); break;
      case 'fifty': this.call('aflFifty'); break;
      case 'held': if (x < .6) this.call('aflTackle', me); break;
      case 'steal': case 'tackle': if (x < .5) this.call('steal', me); break;
      case 'foul': this.call(e.s === 'holding' ? 'aflBall' : e.s === 'steps' ? 'aflSteps' : e.s === 'rushed' ? 'aflOver' : e.s === 'high' ? 'aflHigh' : e.s === 'push' ? 'aflPush' : 'aflFoul'); break;
      case 'go': if (quiet && x < .35) this.call('aflGo'); break;
      case 'kickout': if (quiet && x < .3) this.call('aflIn'); break;
      case 'hop': if (quiet && this.now - this.lastPlay > 3 && x < .6) { this.lastPlay = this.now; this.call('aflHop', me); } break;
      case 'shot': if (!this.still && x < .6) this.call('aflShot', me); break;
      case 'step': if (this.now - this.sold > 40) { this.sold = this.now; this.call('step', me); } break;
      case 'hit': if ((e.v ?? 0) > 3) this.call('hit', me); break;
      case 'block': this.call('block', me); break;
      case 'injury': this.call('injury', me); break;
      case 'sub': void this.snd?.gantry?.meet([slug(surname((e.s ?? '').split(' for ')[0]))]); break; // they come and go all day, so nobody remarks on it
      case 'half': this.live = false; this.begin = true; if (t.half() >= 4) { if (t.half() % 2) this.call('aflEnds'); else this.read(t, t.half() === 4 ? 'aflLevel' : 'aflAgain'); break; } this.read(t, (['aflQ1', 'aflQ2', 'aflQ3'] as const)[Math.min(2, t.half() - 1)]); if (t.half() === 2 || Math.abs(t.lead()) >= 24) this.then(Math.abs(t.lead()) >= 24 ? 'aflMBig' : 'aflMBreak', {}, .5); break;
      case 'full': { this.over = true; const d = Math.abs(t.lead()); this.read(t, !d ? 'aflDraw' : t.cup ? 'aflFlag' : FINAL.test(t.title) ? 'aflFinalWin' : 'aflWin', me); if (d) this.then(t.cup ? 'aflMFlag' : d <= 9 ? 'mFullTight' : 'mFullBig', {}, 1.2); break; }
      case 'hand': case 'kick': case 'pickup': {
        if (!quiet || this.now - this.lastPlay < 3.2 || e.p < 0) break; this.lastPlay = this.now; const at = t.where(e.p); if (e.type === 'pickup') { if (this.now - this.loose > 20 && x < .3) { this.loose = this.now; this.call('scramble'); } else this.call('wins', me); break; }
        if (at === 'close') this.call('hasClose', me); else if (at === 'near' && x < .5) this.call('aflIn50', me); else if (x < .38) this.call(e.type === 'kick' ? 'aflKick' : 'aflHand', me); else if (x < .62) this.call('has', me); else if (x < .88) this.call(WHERE[at], me); else this.call('hasNobody'); break;
      }
    }
  }
  /** When a shot was last taken: it may still be in the air at the hooter. */ private shotAt = -99; /** When the post was last hit. */ private struck = -99; /** A man is standing over a mark or a free. */ private still = false; /** The next bounce opens a quarter. */ private begin = true;
}
