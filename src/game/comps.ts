// Competitions between people online, shaped like the real ones. Nothing here talks to anybody: from who entered, the draw and the results so far, every device works out the same fixtures, tables and winner.
import type { Code } from '../data/teams';
import type { Level } from '../sim/types';

export type Kind = 'sam' | 'league' | 'liam' | 'hleague' | 'series' | 'afl';
export interface KindInfo { kind: Kind; code: Code; name: string; /** When the real one is played. */ when: string; note: string; sizes: number[] }
export const KINDS: KindInfo[] = [
  { kind: 'sam', code: 'football', name: 'Sam Maguire', when: 'May to July', note: 'As in the real championship, you have to lose twice to go out before the last rounds. The final is in Croke Park.', sizes: [8, 16] },
  { kind: 'league', code: 'football', name: 'Football League', when: 'January to March', note: 'Everybody plays everybody once, and the top two meet in the final.', sizes: [4, 6, 8] },
  { kind: 'liam', code: 'hurling', name: 'Liam MacCarthy', when: 'April to July', note: 'Two groups, then the knock-out. The group winners go straight to the semi-finals. The final is in Croke Park.', sizes: [8] },
  { kind: 'hleague', code: 'hurling', name: 'Hurling League', when: 'January to April', note: 'Everybody plays everybody once, and the top two meet in the final.', sizes: [4, 6, 8] },
  { kind: 'series', code: 'rules', name: 'International Rules series', when: 'October and November', note: 'Ireland against Australia over two tests. Everybody’s points count for their side.', sizes: [2, 4, 6, 8, 12] },
  { kind: 'afl', code: 'afl', name: 'AFL season', when: 'March to September', note: 'Seven rounds, then the top four play finals, up to the Grand Final at the MCG.', sizes: [8] },
];
export const kindOf = (k: Kind) => KINDS.find(x => x.kind === k)!;
/** How long each round stays open, in hours. 0: until everybody has played, or the organiser moves it on. */
export const PACES: [number, string][] = [[0, 'No limit'], [24, 'A day'], [72, '3 days'], [168, 'A week']];
export interface Comp { v: 1; id: string; /** The organiser. */ by: string; kind: Kind; name: string; half: number; level: Level; pace: number; size: number; /** Listed for anybody to join. */ open: boolean; made: number; /** The weaker team in a match is brought up to the stronger. */ even?: boolean; /** Anybody the organiser has taken out before the draw. */ out?: string[]; /** Called off. */ off?: boolean }
export interface Entry { who: string; name: string; team: string; at: number }
/** A place in the draw. No `who` for the computer's teams. `v` is how strong the team was on the day, so that a later version of the game changes nothing. */
export interface Place { who: string; name: string; team: string; v: number }
export interface Draw { seed: number; at: number; field: Place[] }
/** What somebody reports. Goals and points as the scoreboard shows them, and in points. */
export interface Report { fx: string; who: string; text: [string, string]; pts: [number, number]; /** Who won it, 0 or 1, or -1 for a draw. */ win: -1 | 0 | 1; pens?: boolean; at: number }
export interface Fx { key: string; /** Places in the draw. */ a: number; b: number; /** A group, or what the match is. */ tag: string; ko: boolean; final: boolean; done?: { text: [string, string]; pts: [number, number]; win: -1 | 0 | 1; pens?: boolean; /** Nobody played it in time, or both are the computer's. */ auto?: boolean } }
export interface Round { name: string; fx: Fx[]; from: number; /** When it closes, or 0. */ till: number }
export interface Row { i: number; p: number; w: number; d: number; l: number; f: number; a: number; pts: number }
export interface State { rounds: Round[]; /** The round being played, or the number of rounds when it is all over. */ now: number; champion: number; /** The two sides' points in a series. */ sides?: [number, number]; tables: { name: string; rows: Row[] }[] }

/** Small and repeatable. It uses nothing that one browser might work out differently from another. */
const dice = (seed: number, key: string) => { let s = seed >>> 0 || 1; for (let i = 0; i < key.length; i++) s = Math.imul(s ^ key.charCodeAt(i), 16777619) >>> 0; const next = () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 1831565813 >>> 0; return (s >>> 8) / 16777216; }; for (let i = 0; i < 4; i++) next(); return next; };
/** Close to a bell curve, from plain sums. */
const bell = (r: () => number) => { let t = 0; for (let i = 0; i < 12; i++) t += r(); return t - 6; };
export function shuffled<T>(L: T[], seed: number, key = 'hat'): T[] { const r = dice(seed, key), out = [...L]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; }

/** A result for a match nobody played, about as long as the ones people play. */
export function made(code: Code, half: number, A: number, B: number, ko: boolean, seed: number, key: string): NonNullable<Fx['done']> {
  const r = dice(seed, key), k = half * (code === 'afl' ? 4 : 2) / 30, soft = 1 / (.6 + .4 * k), [mean, spread, per] = code === 'football' ? [19, 5.5, .32] : code === 'hurling' ? [26, 6, .34] : code === 'rules' ? [38, 11, .5] : [62, 20, 1.6], n = k * soft;
  const edge = (A - B) * per * n + bell(r) * spread * n * .7, base = Math.max(2, (mean + bell(r) * 2) * n); let a = Math.max(0, Math.round(base + edge / 2)), b = Math.max(0, Math.round(base - edge / 2)); if (ko && a === b) { if (A >= B) a++; else b++; }
  const text = (t: number) => { if (code === 'afl') { let g = Math.floor(t * (.78 + r() * .14) / 6); if (t - g * 6 > g + 6) g++; g = Math.min(g, Math.floor(t / 6)); return `${g}.${t - g * 6} (${t})`; } if (code === 'rules') { let left = t; const g = t > 14 && r() < .4 ? 1 : 0; left -= g * 6; const o = Math.floor(left * (.6 + r() * .25) / 3); return `${g}.${o}.${left - o * 3}`; } let g = 0; const want = t * (code === 'hurling' ? .07 : .06); for (let i = 0; i < 4; i++) if (r() < want / 4) g++; g = Math.min(g, Math.floor(t / 4)); return `${g}-${String(t - g * 3).padStart(2, '0')}`; };
  return { text: [text(a), text(b)], pts: [a, b], win: a > b ? 0 : a < b ? 1 : -1, auto: true };
}

// ---------- the draw
export const smallest = (k: Kind, people: number) => kindOf(k).sizes.find(s => s >= people) ?? kindOf(k).sizes.at(-1)!;
/** Puts people in the draw, far apart from each other where it matters, and fills it with the computer's teams, best first. */
export function drawUp(c: Pick<Comp, 'kind' | 'size'>, people: Entry[], spare: { team: string; v: number }[], strength: (team: string) => number, seed: number, at: number): Draw {
  const P = [...people].sort((x, y) => x.at - y.at || (x.who < y.who ? -1 : 1)).map(e => ({ ...e })), man = (e: Entry): Place => ({ who: e.who, name: e.name, team: e.team, v: strength(e.team) });
  if (c.kind === 'series') { // pairs: an Ireland man and an Australian, and the computer wherever a side is short
    const I = shuffled(P.filter(e => e.team === 'ireland'), seed), A = shuffled(P.filter(e => e.team !== 'ireland'), seed + 1), n = Math.max(1, I.length, A.length), field: Place[] = []; for (let i = 0; i < n; i++) field.push(I[i] ? man(I[i]) : { who: '', name: '', team: 'ireland', v: strength('ireland') }, A[i] ? man(A[i]) : { who: '', name: '', team: 'australia', v: strength('australia') }); return { seed, at, field };
  }
  const n = Math.max(c.size, smallest(c.kind, P.length)), used = new Set(P.map(e => e.team)), had = new Set<string>(); for (const e of P) { /* two people chose the same team at the same moment: the later one gets the best that is free */ if (had.has(e.team)) { const s = spare.find(s => !used.has(s.team)); if (s) { e.team = s.team; used.add(s.team); } } had.add(e.team); } const rest = spare.filter(s => !used.has(s.team)), field: (Place | null)[] = Array(n).fill(null), men = shuffled(P.slice(0, n), seed), places = c.kind === 'sam' ? apart(n) : c.kind === 'liam' ? [0, 4, 1, 5, 2, 6, 3, 7] : shuffled([...Array(n).keys()], seed + 2);
  men.forEach((e, i) => { field[places[i]] = man(e); }); for (let i = 0; i < n; i++) field[i] ??= { who: '', name: '', ...rest.shift()! }; return { seed, at, field: field as Place[] };
}
/** With uneven teams brought up, matches the computer settles are even too. */
export const levelled = (d: Draw): Draw => { const m = d.field.reduce((a, p) => a + p.v, 0) / d.field.length; return { ...d, field: d.field.map(p => ({ ...p, v: Math.round((m + (p.v - m) * .4) * 10) / 10 })) }; };
/** Different first-round matches for as long as there are any. */
const apart = (n: number) => [...Array(n / 2).keys()].map(i => i * 2).concat([...Array(n / 2).keys()].map(i => i * 2 + 1));

/** Everybody against everybody once, turn about at home. */
export function circle(ids: number[]): [number, number][][] { const L = [...ids], n = L.length, out: [number, number][][] = []; for (let r = 0; r < n - 1; r++) { const R: [number, number][] = []; for (let i = 0; i < n / 2; i++) { const a = L[i], b = L[n - 1 - i]; R.push((r + i) % 2 ? [b, a] : [a, b]); } out.push(R); L.splice(1, 0, L.pop()!); } return out; }

export function tableOf(ids: number[], fx: Fx[], win = 2, seed: number[] = ids): Row[] {
  const R = new Map(ids.map(i => [i, { i, p: 0, w: 0, d: 0, l: 0, f: 0, a: 0, pts: 0 }])); for (const f of fx) if (f.done) { const A = R.get(f.a), B = R.get(f.b); if (!A || !B) continue; const [x, y] = f.done.pts; A.p++; B.p++; A.f += x; A.a += y; B.f += y; B.a += x; if (f.done.win < 0) { A.d++; B.d++; A.pts += win / 2; B.pts += win / 2; } else { const [W, L] = f.done.win ? [B, A] : [A, B]; W.w++; W.pts += win; L.l++; } }
  return [...R.values()].sort((x, y) => y.pts - x.pts || (win === 4 ? y.f * (x.a || 1) - x.f * (y.a || 1) : (y.f - y.a) - (x.f - x.a)) || y.f - x.f || seed.indexOf(x.i) - seed.indexOf(y.i));
}

// ---------- where it stands
/** `moved`: when the organiser closed a round early, by its number. */
export function stateOf(c: Comp, d: Draw, reports: Report[], moved: Map<number, number>, now: number): State {
  const info = kindOf(c.kind), code = info.code, F = d.field, all = [...F.keys()], S: State = { rounds: [], now: 0, champion: -1, tables: [] }, half = c.half; let from = d.at, over = false;
  const said = new Map<string, Report[]>(); for (const r of reports) { const L = said.get(r.fx); if (L) L.push(r); else said.set(r.fx, [r]); }
  /** Plays a round as far as it has got. Returns false while it is still going on. */
  const play = (name: string, L: [number, number, string?, boolean?][], ko: boolean): Fx[] | null => {
    const n = S.rounds.length, cut = moved.get(n), limit = c.pace ? from + c.pace * 3600e3 : 0, shut = Math.min(cut && cut >= from ? cut : Infinity, limit || Infinity), past = now >= shut; let last = from, going = false;
    const fx = L.map(([a, b, tag = '', final = false], i): Fx => { const key = `${n}.${i}`, f: Fx = { key, a, b, tag, ko, final }, A = F[a], B = F[b];
      if (A.who || B.who) { const R = (said.get(key) ?? []).filter(r => r.at <= shut && (r.who === A.who || r.who === B.who) && !(ko && r.win < 0)), r = R.find(x => x.who === A.who) ?? R[0]; /* the home side's phone ran the match */ if (r) { f.done = { text: r.text, pts: r.pts, win: r.win, ...(r.pens ? { pens: true } : {}) }; last = Math.max(last, r.at); } else if (past) f.done = made(code, half, A.v, B.v, ko, d.seed, key); else going = true; }
      else f.done = made(code, half, A.v, B.v, ko, d.seed, key); return f; });
    const timedOut = fx.some(f => f.done?.auto && (F[f.a].who || F[f.b].who)); S.rounds.push({ name, fx, from, till: limit }); if (going) { over = true; return null; } from = Math.max(from, timedOut ? shut : last); S.now = S.rounds.length; return fx;
  };
  const W = (f: Fx) => (f.done!.win ? f.b : f.a), L = (f: Fx) => (f.done!.win ? f.a : f.b), winner = (f: Fx[] | null) => { if (f) S.champion = W(f[0]); };
  const league = (T: { name: string; ids: number[] }[], pay: number, word: string) => { const G = T.map(t => circle(t.ids)), done: Fx[] = [], set = () => { S.tables = T.map(t => ({ name: t.name, rows: tableOf(t.ids, S.rounds.flatMap(r => r.fx.filter(f => !f.ko)), pay) })); }; for (let r = 0; r < G[0].length; r++) { const R = play(`${word} ${r + 1}`, G.flatMap((g, k) => g[r].map(([a, b]): [number, number, string] => [a, b, T.length > 1 ? T[k].name : ''])), false); set(); if (!R) return null; done.push(...R); } set(); return S.tables.map(t => t.rows.map(r => r.i)); };

  if (c.kind === 'series') { const add = () => { S.sides = [0, 0]; for (const r of S.rounds) for (const f of r.fx) if (f.done) { const flip = F[f.a].team !== 'ireland'; S.sides[0] += f.done.pts[flip ? 1 : 0]; S.sides[1] += f.done.pts[flip ? 0 : 1]; } }, P = all.filter(i => i % 2 === 0).map((i): [number, number] => [i, i + 1]); if (play('First test', P, false)) play('Second test', P.map(([a, b]) => [b, a]), false); add(); if (!over) S.champion = S.sides![0] === S.sides![1] ? -1 : S.sides![0] > S.sides![1] ? 0 : 1; return S; }
  if (c.kind === 'league' || c.kind === 'hleague') { const T = league([{ name: '', ids: all }], 2, 'Round'); if (T) winner(play('Final', [[T[0][0], T[0][1], 'Final', true]], true)); return S; }
  if (c.kind === 'liam') { const T = league([{ name: 'Group A', ids: all.slice(0, 4) }, { name: 'Group B', ids: all.slice(4) }], 2, 'Group round'); if (!T) return S; const [A, B] = T, q = play('Quarter-finals', [[A[1], B[2], 'Quarter-final'], [B[1], A[2], 'Quarter-final']], true); if (!q) return S; const s = play('Semi-finals', [[A[0], W(q[1]) /* second in the other group, or whoever beat them */, 'Semi-final'], [B[0], W(q[0]), 'Semi-final']], true); if (s) winner(play('Final', [[W(s[0]), W(s[1]), 'Final', true]], true)); return S; }
  if (c.kind === 'afl') { const T = league([{ name: '', ids: all }], 4, 'Round'); if (!T) return S; const [a, b, x, y] = T[0], w = play('Finals, week 1', [[a, b, 'Qualifying final'], [x, y, 'Elimination final']], true); if (!w) return S; const p = play('Preliminary final', [[L(w[0]), W(w[1]), 'Preliminary final']], true); if (p) winner(play('Grand Final', [[W(w[0]), W(p[0]), 'Grand Final', true]], true)); return S; }
  // Sam Maguire: lose twice and you are out, and then the knock-out
  const pair = (X: number[], tag: string): [number, number, string][] => X.filter((_, i) => i % 2 === 0).map((v, i) => [v, X[i * 2 + 1], tag]), one = play('Round 1', pair(all, ''), true); if (!one) return S; const up = one.map(W), down = one.map(L), two = play('Round 2', [...pair(up, 'Winners of round 1'), ...pair(down, 'Second chance')], true); if (!two) return S; const h = two.length / 2, high = two.slice(0, h), low = two.slice(h), back = [...low].reverse().map(W), three = play('Round 3', high.map((f, i) => [L(f), back[i], 'Last chance']), true); if (!three) return S;
  let left = high.flatMap((f, i) => [W(f), W(three[three.length - 1 - i])]); for (;;) { const n = left.length, name = n === 2 ? 'Final' : n === 4 ? 'Semi-final' : 'Quarter-final', R = play(name + (n > 2 ? 's' : ''), pair(left, name).map(([a, b, t]) => [a, b, t, n === 2]), true); if (!R) return S; if (n === 2) { winner(R); return S; } left = R.map(W); }
}
/** The match somebody has to play now, or null. */
export const mineIn = (S: State, d: Draw, who: string): Fx | null => S.rounds[S.now]?.fx.find(f => !f.done && (d.field[f.a].who === who || d.field[f.b].who === who)) ?? null;
/** Is anybody waiting on this person, or are they out of it? */
export const outOf = (S: State, d: Draw, who: string) => S.champion < 0 && S.now < S.rounds.length && !S.rounds[S.now].fx.some(f => d.field[f.a].who === who || d.field[f.b].who === who) && S.rounds[S.now].fx.some(f => f.ko);

// ---------- what comes from other people is checked before it is believed
const str = (x: unknown, n: number) => typeof x === 'string' && x.length <= n, num = (x: unknown, a: number, b: number) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b;
export const cleanName = (s: unknown) => String(s ?? '').replace(/[^\p{L}\p{N} .'’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
export function validComp(x: unknown): x is Comp { const c = x as Comp; return !!c && c.v === 1 && /^[A-Z0-9]{6}$/.test(c.id) && KINDS.some(k => k.kind === c.kind) && str(c.name, 40) && num(c.half, 1, 40) && ['easy', 'medium', 'hard', 'advanced'].includes(c.level) && PACES.some(p => p[0] === c.pace) && kindOf(c.kind).sizes.includes(c.size) && num(c.made, 1, 9e15) && (c.out === undefined || Array.isArray(c.out) && c.out.length < 200 && c.out.every(w => str(w, 64))); }
export function validDraw(x: unknown, c: Comp, known: (team: string) => boolean): x is Draw { const d = x as Draw, n = d?.field?.length; return !!d && num(d.seed, 0, 4294967295) && num(d.at, 1, 9e15) && Array.isArray(d.field) && (c.kind === 'series' ? n >= 2 && n <= 24 && n % 2 === 0 : kindOf(c.kind).sizes.includes(n)) && d.field.every(p => p && str(p.who, 64) && str(p.name, 24) && str(p.team, 60) && known(p.team) && num(p.v, 0, 100)); }
export function validReport(x: unknown): x is Omit<Report, 'who' | 'at'> { const r = x as Report; return !!r && /^\d{1,2}\.\d{1,2}$/.test(r.fx) && Array.isArray(r.text) && r.text.length === 2 && r.text.every(t => typeof t === 'string' && /^[\d.\-() ]{1,16}$/.test(t)) && Array.isArray(r.pts) && r.pts.length === 2 && r.pts.every(p => num(p, 0, 999) && Number.isInteger(p)) && [-1, 0, 1].includes(r.win) && (r.win < 0 ? r.pts[0] === r.pts[1] : !!r.pens || (r.win ? r.pts[1] > r.pts[0] : r.pts[0] > r.pts[1])); }
