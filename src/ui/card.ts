// The final score as a picture, to save or to send to somebody.
import type { Code, Kit } from '../data/teams';
import { kitPicture } from '../render/kit';
import { scoreline, total, type Score, type Scorer } from '../sim/types';

export interface CardOf { code: Code; names: [string, string]; words: [string, string]; kits: [Kit, Kit]; score: [Score, Score]; scorers: Scorer[]; head: string; /** The match, if it has a name. */ title: string; place: string; pens: [number, number] | null }
const EMPTY = (code: Code): Score => ({ g: 0, p: 0, two: 0, ...(code === 'afl' ? { six: true } : code === 'rules' ? { o: 0 } : {}) }) as Score;
/** Everybody on one side who scored, the highest first, with what they got written as the game writes it. */
export function tallies(L: Scorer[], side: 0 | 1, code: Code): { who: string; what: string; n: number }[] {
  const by = new Map<string, Score>(); for (const q of L) { if (q.side !== side) continue; const s = by.get(q.p) ?? EMPTY(code); if (q.kind === 'goal') s.g++; else if (q.kind === 'two') s.two++; else if (q.kind === 'over') s.o = (s.o ?? 0) + 1; else s.p++; by.set(q.p, s); }
  return [...by].map(([who, s]) => ({ who, what: scoreline(s).replace(/ \(.*/, ''), n: total(s) })).sort((a, b) => b.n - a.n);
}
/** `Diarmuid O'Connor` as `D. O'Connor`, when there is no room for all of it. */
const brief = (n: string) => n.replace(/^(\S)\S*\s+(?=\S)/, '$1. ');

export async function resultCard(o: CardOf): Promise<Blob | null> {
  await document.fonts?.ready; const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { alpha: false })!;
  const say = (t: string, X: number, Y: number, size: number, col = '#f3f6f2', o: { w?: number; at?: CanvasTextAlign; max?: number; plain?: boolean } = {}) => { x.fillStyle = col; x.textAlign = o.at ?? 'center'; const f = (s: number) => (x.font = `${o.w ?? 800} ${s}px ${o.plain ? 'Barlow' : '"Barlow Condensed"'}, sans-serif`); f(size); const m = o.max ?? 980, w = x.measureText(t).width; if (w > m) f(size * m / w); x.fillText(t, X, Y); };
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12321f'); g.addColorStop(1, '#06110b'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  /* mown stripes, and each side's colours along the top */ x.fillStyle = 'rgba(255, 255, 255, .022)'; for (let k = 0; k < 6; k++) x.fillRect(0, k * 225, W, 112); for (const k of [0, 1]) { x.fillStyle = o.kits[k].a; x.fillRect(k * W / 2, 0, W / 2, 18); x.fillStyle = o.kits[k].b; x.fillRect(k * W / 2, 18, W / 2, 7); }
  say(o.title || 'Full time', W / 2, 108, 42, '#ffc93c', { w: 700 }); say(o.head, W / 2, 196, 88);
  for (const k of [0, 1] as const) {
    const X = k ? 800 : 280, j = kitPicture(o.kits[k], o.words[k], 220, o.code === 'afl'); x.drawImage(j, X - 150, 236, 300, 341); say(o.names[k], X, 640, 62, undefined, { max: 440 }); const t = scoreline(o.score[k]), [big, rest] = [t.replace(/ \(.*/, ''), total(o.score[k])]; say(big, X, 786, 150, undefined, { max: 440 });
    say(`${rest} ${rest === 1 ? 'point' : 'points'}${o.pens ? `, ${o.pens[k]} in the shoot-out` : ''}`, X, 840, 36, '#a9b8ae', { w: 400, plain: true, max: 440 });
    const L = tallies(o.scorers, k, o.code).slice(0, 6); L.forEach((q, i) => { const Y = 930 + i * 47; say(brief(q.who), X - 205, Y, 36, '#f3f6f2', { w: 400, plain: true, at: 'left', max: 310 }); say(q.what, X + 205, Y, 38, '#ffc93c', { w: 700, at: 'right' }); });
  }
  x.fillStyle = 'rgba(255, 255, 255, .16)'; x.fillRect(W / 2 - 1, 660, 2, 520); say(o.place, W / 2, 1238, 32, '#a9b8ae', { w: 400, plain: true });
  say('Played in GAA Hero, a free fan game. Not a real result.', W / 2, 1282, 28, '#a9b8ae', { w: 400, plain: true }); say('buildrlab.github.io/buildr-gaa-hero', W / 2, 1322, 30, '#ffc93c', { w: 700 });
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', .92));
}
