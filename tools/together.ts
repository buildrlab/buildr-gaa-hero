// Two people on the same team against the computer, both new to it, or both good with BOT=decent. Usage: tsx tools/together.ts <football|hurling|rules|afl> <level>. N= matches, S= seed, SECS= length of a half.
// It also counts what must never happen: both playing the same man, or either playing one of the other team.
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom'; import { Bot } from './bots'; import { total } from '../src/sim/types';
enlistAll(); const [code, level] = process.argv.slice(2) as any[], P = code === 'afl' ? [['afl:geelong', 'afl:sydney'], ['afl:carlton', 'afl:richmond']] : code === 'rules' ? [['ireland', 'australia'], ['australia', 'ireland']] : code === 'hurling' ? [['cork', 'limerick'], ['limerick', 'cork'], ['galway', 'tipperary'], ['tipperary', 'galway']] : [['kerry', 'dublin'], ['dublin', 'kerry'], ['galway', 'armagh'], ['armagh', 'galway']];
const N = +(process.env.N ?? 8), S = +(process.env.S ?? 0), kind = (process.env.BOT ?? 'newcomer') as any, alone = !!process.env.ALONE; let w = 0, f = 0, a = 0, same = 0, wrong = 0, stuck = 0, to = 0, jumps = 0, T = 0; const ball = [0, 0];
for (let k = 0; k < N; k++) {
  const s = (alone ? 0 : k >> 2 & 1) as 0 | 1, o = 1 - s, m = startMatch({ code, home: P[k % P.length][0], away: P[k % P.length][1], seed: S + k + 1, halfSecs: +(process.env.SECS ?? 0) || (code === 'rules' ? 90 : code === 'afl' ? 105 : 180), level, human: [s === 0, s === 1], ...(alone ? {} : { pair: s }), simple: [kind !== 'decent', kind !== 'decent'], wind: { x: 1, z: 1 }, wet: 0, extraTime: false, hawkeye: false } as any) as any, A = new Bot(kind, s, S + k + 9), B = new Bot(kind, s, S + k + 77);
  let n = 0, still = 0, was = '', last = [-1, -1], had = -1;
  while (m.phase !== 'full' && n++ < 400000) {
    const x = A.read(m); let y = m.inputs[o]; if (!alone) { m.swap(s); y = B.read(m); m.swap(s); } m.step(s ? [y, x] : [x, y]); if (m.phase === 'break') m.resume();
    const at = JSON.stringify([m.phase, m.score, Math.round(m.clock)]); still = at === was ? still + 1 : 0; was = at; if (still === 60 * 45) { stuck++; console.log('stuck', k, m.phase, m.set?.type); break; }
    if (alone || m.phase !== 'play') continue; T++; const p = m.hs[s].active, q = m.hs[o].active; if (p === q) same++; if (m.pl[p].side !== s || m.pl[q].side !== s) wrong++;
    if (m.owner === p) ball[0]++; if (m.owner === q) ball[1]++; if (m.owner >= 0 && m.owner !== had) { if (had === p && m.owner === q || had === q && m.owner === p) to++; had = m.owner; } if (last[0] !== p) jumps++; if (last[1] !== q) jumps++; last = [p, q];
  }
  const x = total(m.score[s]), y = total(m.score[o]); if (x > y) w++; f += x; a += y;
}
console.log(code, level, kind, alone ? 'alone' : 'together', `wins ${w}/${N} for ${(f / N).toFixed(1)} against ${(a / N).toFixed(1)}`, alone ? '' : `on the ball ${(ball[0] / T * 100).toFixed(0)}% and ${(ball[1] / T * 100).toFixed(0)}%, passes to each other ${(to / N).toFixed(1)}, changes of man a minute ${(jumps / T * 1800).toFixed(1)}, same man ${same}, wrong side ${wrong}`, 'stuck', stuck);
