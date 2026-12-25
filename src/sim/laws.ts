// What the rule book of each game says, in one place. The match asks this table instead of asking which game it is.
import type { Code } from '../data/teams';

export interface Laws {
  /** Men on each side. */ men: number; /** Two halves, or four quarters. */ parts: 2 | 4; /** Minutes in each part. */ mins: number; /** Minutes in each half of extra time, if there is any. */ extra: number;
  /** Changes allowed, and whether a man who has gone off may come back. */ subs: number; rolling: boolean; /** Small posts outside the goalposts, worth one. */ behinds: boolean;
  /** A tackle is both arms round the man, not a hand to the ball. */ wrap: boolean; /** A clean catch from a kick of this many metres earns a free. 0 for none. */ mark: number; /** After a goal the ball goes back to the middle. */ throwUp: boolean;
  /** Hand passes in a row before the ball has to be kicked. */ handPasses: number; /** How far a hand pass can go, in metres. */ handFar: number; /** Bounces allowed each time a man has the ball. */ bounces: number; /** A yellow card means ten minutes off. */ sinBin: boolean; /** A man may punch the ball over the bar. */ fist: boolean; /** The wind is on kicks to a team mate as well as on shots. */ windy: boolean;
  /** Kick-outs are taken this far out from the goal line. */ kickOut: number; /** A goalkeeper on each side. */ keeper: boolean; /** The ground's clock ends each part. If not, the referee keeps the time and adds some for stoppages. */ hooter: boolean;
}
export const LAWS: Record<Code, Laws> = {
  football: { men: 15, parts: 2, mins: 35, extra: 10, subs: 5, rolling: false, behinds: false, wrap: false, mark: 0, throwUp: false, handPasses: 99, handFar: 21, bounces: 99, sinBin: false, fist: true, windy: false, kickOut: 20, keeper: true, hooter: true },
  hurling: { men: 15, parts: 2, mins: 35, extra: 10, subs: 5, rolling: false, behinds: false, wrap: false, mark: 0, throwUp: false, handPasses: 99, handFar: 24, bounces: 0, sinBin: false, fist: true, windy: false, kickOut: 4.2, keeper: true, hooter: false },
  rules: { men: 15, parts: 4, mins: 18, extra: 0, subs: 40, rolling: true, behinds: true, wrap: true, mark: 15, throwUp: true, handPasses: 6, handFar: 21, bounces: 2, sinBin: true, fist: false, windy: true, kickOut: 11.5, keeper: true, hooter: true },
  afl: { men: 18, parts: 4, mins: 20, extra: 3, subs: 300, rolling: true, behinds: true, wrap: true, mark: 15, throwUp: true, handPasses: 99, handFar: 14, bounces: 99, sinBin: false, fist: false, windy: true, kickOut: 9, keeper: false, hooter: true },
};
