// Plays a whole computer match through the real sound engine, faster than life, and hands back the recording to be measured or heard.
// listen.mjs opens this page. window.render(code, seed, seconds, half) gives { rate, left, right, log }.
import { Commentary, type Talk } from '../../src/audio/commentary';
import { Sound } from '../../src/audio/sound';
import { team, type Code } from '../../src/data/teams';
import { Match } from '../../src/sim/match';
import { leadOf, scoreline, total } from '../../src/sim/types';

async function render(code: Code, seed: number, secs: number, half: number, { recordings = true, talk = true, home = '', away = '' } = {}) {
  const hurl = code === 'hurling', H = home || (hurl ? 'limerick' : 'armagh'), A = away || (hurl ? 'cork' : 'kerry'), rate = 32000, c = new OfflineAudioContext(2, secs * rate, rate);
  (window as unknown as { AudioContext: unknown }).AudioContext = function () { return c; }; const snd = new Sound(), com = new Commentary(); com.on = talk; Object.assign(com, { snd }); snd.start(); snd.setVol(.8); snd.hurl = hurl; if (recordings) { await snd.deck!.load('fx', 'crowd', 'shout'); await snd.gantry!.load(); await snd.gantry!.warm(); } else snd.deck = snd.gantry = null; if (recordings && !(snd.deck!.has('goal') && snd.gantry!.ready)) throw new Error('the recordings did not load');
  const m = new Match({ code, home: H, away: A, seed, halfSecs: half, level: 'hard', human: [false, false], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: true }), who = (i: number) => m.pl[i].who.name;
  const t: Talk = { name: who, last: i => who(i).split(' ').slice(1).join(' ') || who(i), county: s => team([H, A][s]).name, score: () => m.score.map(scoreline).join(' to '), lead: () => leadOf(m), min: () => m.min, half: () => m.half, ground: 'Croke Park', hurl, num: i => (i % 15) + 1, title: '', cup: false, rain: false, stats: () => m.stats, scorers: () => [...com.tally].sort((x, y) => y[1] - x[1]), where: i => { const u = m.pl[i].x * m.dir[m.pl[i].side], z = Math.abs(m.pl[i].z); return z > 33 && u < 48 ? 'side' : u < -24 ? 'back' : u < 20 ? 'mid' : u < 48 ? 'near' : 'close'; } };
  const g = snd.gantry; if (g) { const meet = g.meet.bind(g); let all: Promise<unknown> = Promise.resolve(); g.meet = s => (all = meet(s)); com.fresh(t); await all; g.meet = meet; } else com.fresh(t); com.welcome(); snd.fans.meet(t.county(0), t.county(1), { size: 1, share: .5 }); const log: [number, string, string?][] = [], say = com.caption; com.caption = (s, b) => { log.push([c.currentTime, 'say', s]); say(s, b); }; let seen = 0, tension = 0, over = false;
  const tick = (dt: number) => {
    for (let i = 0; i < 3 && m.phase !== 'full'; i++) { m.step(); if (m.phase === 'break') m.resume(); } const near = Math.max(0, 1 - (72 - Math.abs(m.ball.x)) / 45), close = Math.abs(total(m.score[0]) - total(m.score[1])) < 4 && m.half % 2 === 0 && m.min > 26 ? .22 : 0; tension += ((near * .4 + close + (m.shot ? .35 : 0)) - tension) * Math.min(1, dt * 2);
    snd.ear = { pan: Math.max(-1, Math.min(1, m.ball.x / 60)), far: 45 + m.ball.z * .3 }; for (const e of m.evs) if (e.n > seen) { seen = e.n; if (!over) log.push([c.currentTime, e.type, `${e.v ?? ''} ${e.s ?? ''}`]); snd.event(e); com.event(e, t); snd.fans.event(e); if (e.type === 'goal') tension = 1; } over = m.phase === 'full';
    com.tick(dt); snd.fans.tick(dt, m.phase === 'play'); snd.ambience(.25 + tension * .75, dt);
  };
  const run = (at: number) => { if (at >= secs - .05) return; void c.suspend(at).then(() => { tick(.05); run(at + .05); void c.resume(); }); }; run(.05); const b = await c.startRendering(); return { rate, left: b.getChannelData(0), right: b.getChannelData(1), log };
}
Object.assign(window, { render });
