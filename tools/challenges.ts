// How often each challenge is won by somebody new and by a capable player. Usage: tsx tools/challenges.ts <code> <newcomer|decent> <level> [seconds]
import { startMatch } from '../src/afl/match'; import { enlistAll } from '../src/game/custom'; import { challengesFor, takeOver, wonIt } from '../src/game/challenges'; import type { Setup } from '../src/game/session'; import { noInput, type Level } from '../src/sim/types'; import type { Code } from '../src/data/teams'; import { Bot, type BotKind } from './bots';
enlistAll(); const [code, kind, level, secs = '45'] = process.argv.slice(2) as [Code, BotKind, Level, string?], L = challengesFor(code), W = L.map(() => 0), N = L.map(() => 0), end = Date.now() + +secs * 1000;
for (let k = 0; Date.now() < end; k++) L.forEach((c, i) => {
  const o = takeOver(c, { hawkeye: true, simple: [kind === 'newcomer', false] } as Setup, level, k * 31 + i), m = startMatch({ ...o, human: [true, false] }), b = new Bot(kind, 0, k + i); let n = 0; while (m.phase !== 'full' && n++ < 40000) m.step([b.read(m), noInput()]); N[i]++; if (m.phase === 'full' && wonIt(m)) W[i]++; if (m.phase !== 'full') console.log('NEVER ENDED', c.id);
});
console.log(code, kind, level, L.map((c, i) => `${c.id.split('-')[1]} ${W[i]}/${N[i]}`).join('  '));
