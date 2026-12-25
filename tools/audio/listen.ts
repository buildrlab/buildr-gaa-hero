// Plays a whole computer match through the real sound engine, faster than life, and hands back the recording to be measured or heard.
// listen.mjs opens this page. window.render(code, seed, seconds, half) gives { rate, left, right, log }.
import { Commentary, type Talk } from '../../src/audio/commentary';
import { Sound } from '../../src/audio/sound';
import { team, type Code } from '../../src/data/teams';
import { enlistRules } from '../../src/game/custom';
import { aflId, enlistAfl } from '../../src/afl/league';
import { startMatch } from '../../src/afl/match';
import { leadOf, scoreline, total } from '../../src/sim/types';

async function render(code: Code, seed: number, secs: number, half: number, { recordings = true, talk = true, home = '', away = '', share = .5, stems = false } = {}) {
  if (code === 'rules') enlistRules(); if (code === 'afl') enlistAfl(); const afl = code === 'afl', hurl = code === 'hurling', ir = code === 'rules', H = home || (afl ? aflId('collingwood') : ir ? 'ireland' : hurl ? 'limerick' : 'armagh'), A = away || (afl ? aflId('carlton') : ir ? 'australia' : hurl ? 'cork' : 'kerry'), rate = 32000, c = new OfflineAudioContext(stems ? 5 : 2, secs * rate, rate); if (stems) c.destination.channelInterpretation = 'discrete';
  (window as unknown as { AudioContext: unknown }).AudioContext = function () { return c; }; const snd = new Sound(), com = new Commentary(); com.on = talk; Object.assign(com, { snd }); snd.start(); snd.setVol(.8); snd.code = code; if (recordings) { await snd.deck!.load('fx', 'crowd', 'shout'); await snd.gantry!.load(); if (ir) snd.gantry!.extra('rules', 'totals'); if (afl) snd.gantry!.extra('afl', 'sixes', 'totals'); await snd.gantry!.warm(); } else snd.deck = snd.gantry = null; if (recordings && !(snd.deck!.has('goal') && snd.gantry!.ready)) throw new Error('the recordings did not load');
  if (stems) { // the crowd and the voices on their own, as they are before the last limiter, in the range where speech is understood
    const all = c.createChannelMerger(5); all.connect(c.destination); [[snd.deck!.stands, 2], [snd.deck!.voice, 3], [snd.deck!.crowd, 4]].forEach(([g, ch]) => { const lo = c.createBiquadFilter(), hi = c.createBiquadFilter(), one = c.createGain(); one.channelCount = 1; one.channelCountMode = 'explicit'; lo.type = 'highpass'; lo.frequency.value = 300; hi.type = 'lowpass'; hi.frequency.value = 4000; (g as GainNode).connect(one).connect(lo).connect(hi).connect(all, 0, ch as number); });
  }
  const m = startMatch({ code, home: H, away: A, seed, halfSecs: half, level: 'hard', human: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: true }), who = (i: number) => m.pl[i].who.name;
  const t: Talk = { name: who, last: i => who(i).split(' ').slice(1).join(' ') || who(i), county: s => team([H, A][s]).name, score: () => m.score.map(scoreline).join(' to '), totals: () => [m.score[0], m.score[1]], ir, afl, men: m.pl.length / 2, lead: () => leadOf(m), min: () => m.min, half: () => m.half, ground: 'Croke Park', hurl, num: i => (i % 15) + 1, title: '', cup: false, rain: false, stats: () => m.stats, scorers: () => [...com.tally].sort((x, y) => y[1] - x[1]), where: i => { const u = m.pl[i].x * m.dir[m.pl[i].side], z = Math.abs(m.pl[i].z); return z > 33 && u < 48 ? 'side' : u < -24 ? 'back' : u < 20 ? 'mid' : u < 48 ? 'near' : 'close'; } };
  const g = snd.gantry; if (g) { const meet = g.meet.bind(g); let all: Promise<unknown> = Promise.resolve(); g.meet = s => (all = meet(s)); com.fresh(t); await all; g.meet = meet; } else com.fresh(t); com.welcome(); snd.fans.meet(t.county(0), t.county(1), { size: 1, share }); const log: [at: number, what: string, words?: string, side?: number][] = [], say = com.caption; com.caption = (s, b) => { log.push([c.currentTime, 'say', s]); say(s, b); }; let seen = 0, over = false, shot: unknown = null, set: unknown = null;
  const tick = (dt: number) => {
    for (let i = 0; i < 3 && m.phase !== 'full'; i++) { m.step(); if (m.phase === 'break') m.resume(); }
    snd.ear = { pan: Math.max(-1, Math.min(1, m.ball.x / 60)), far: 45 + m.ball.z * .3 }; for (const e of m.evs) if (e.n > seen) { seen = e.n; if (!over) log.push([c.currentTime, e.type, `${e.v ?? ''} ${e.s ?? ''}`, e.side]); snd.event(e); com.event(e, t); snd.fans.event(e); if (e.type === 'goal') snd.fans.erupt(); } over = m.phase === 'full';
    if (m.shot && m.shot !== shot) log.push([c.currentTime, 'struck', m.set ? 'set' : 'play', m.shot.side]); shot = m.shot; const S = m.set, late = Math.abs(total(m.score[0]) - total(m.score[1])) < 4 && m.half % 2 === 0 && m.min > 26;
    if (m.phase !== 'full') snd.fans.watch(m); if (S?.shot && S !== set) log.push([c.currentTime, 'stand', late ? 'late' : '', S.side]); if (set && !S) log.push([c.currentTime, 'taken']); set = S?.shot ? S : null;
    com.tick(dt); snd.fans.tick(dt, m.phase === 'play'); snd.fans.feel(m, m.ball.x, dt);
  };
  const wide = (n: number) => b.getChannelData(n);
  const run = (at: number) => { if (at >= secs - .05) return; void c.suspend(at).then(() => { tick(.05); run(at + .05); void c.resume(); }); }; run(.05); const b = await c.startRendering(); return { rate, left: wide(0), right: wide(1), crowd: stems ? wide(2) : null, voice: stems ? wide(3) : null, raw: stems ? wide(4) : null, log };
}
Object.assign(window, { render });
