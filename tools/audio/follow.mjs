// Does the crowd follow the match, and can the commentator be heard over it? Plays whole computer matches and prints decibels.
// node tools/audio/follow.mjs [half seconds] [matches]
import { createServer } from 'vite';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [half = '240', games = '4'] = process.argv.slice(2), STEP = .05, s = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }); await s.listen();
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('page:', e.message)); const T = {}, put = (k, v) => { if (Number.isFinite(v)) (T[k] ??= []).push(v); }, db = x => 10 * Math.log10(x + 1e-9);
for (let g = 0; g < +games; g++) {
  const code = g % 2 ? 'hurling' : 'football', secs = +half * 2 + 40; await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/tools/audio/listen.html`); await p.waitForFunction(() => window.render);
  const r = await p.evaluate(async ([code, seed, secs, half, STEP]) => {
    let q = seed * 7919 + 1; Math.random = () => { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // the same match and the same crowd every time
    const r = await window.render(code, seed, secs, half, { stems: true, share: .65 }), w = Math.round(r.rate * STEP), env = d => { const o = []; for (let i = 0; i + w <= d.length; i += w) { let e = 0; for (let j = i; j < i + w; j++) e += d[j] * d[j]; o.push(e / w); } return o; }; let top = 0; for (const x of r.left) top = Math.max(top, Math.abs(x)); return { crowd: env(r.crowd), voice: env(r.voice), raw: env(r.raw), log: r.log, top };
  }, [code, g + 21, secs, +half, STEP]);
  const C = r.raw, /* before it drops back for the commentary */ H = r.crowd, V = r.voice, at = t => Math.round(t / STEP), mean = (A, a, z) => { const q = A.slice(Math.max(0, at(a)), at(z)); return q.length ? db(q.reduce((x, y) => x + y, 0) / q.length) : NaN; }, peak = (a, z) => { let m = -99; for (let t = a; t < z - .5; t += .25) m = Math.max(m, mean(C, t, t + .5)); return m; };
  const end = (r.log.find(e => e[1] === 'full') ?? [secs])[0], usual = db([...C.slice(at(10), at(end))].sort((x, y) => x - y)[Math.floor(at(end - 10) / 2)]); console.log(`${code}: ${r.log.filter(e => ['point', 'two', 'goal'].includes(e[1])).length} scores, usual crowd ${usual.toFixed(1)} dB, top ${r.top.toFixed(2)}, ended ${end.toFixed(0)} s`);
  const L = r.log.filter(e => e[0] < end); L.forEach((e, i) => {
    const [t, k, w, side] = e, who = side ? 'away' : 'home';
    if (k === 'struck' && w === 'play') { put('4 s to 3 s before a shot from play', mean(C, t - 4, t - 3) - usual); put('second before a shot from play', mean(C, t - 1, t) - usual); put('ball in the air', mean(C, t + .3, t + 1.1) - usual); }
    if (['point', 'two', 'goal'].includes(k)) { put(`${k}, ${who}: loudest`, peak(t, t + 3) - usual); if (k === 'goal') put('goal: crowd as heard, under the call', mean(H, t + .3, t + 2.3) - db([...H].sort((x, y) => x - y)[H.length >> 1])); put(`${k}, ${who}: 8 s on`, mean(C, t + 7, t + 9) - usual); }
    if (k === 'wide' && w.includes('shot')) { put('wide: loudest', peak(t, t + 2.5) - usual); }
    if (k === 'save' || k === 'post') put('save or post: loudest', peak(t, t + 2.5) - usual);
    if (k === 'stand') { const f = L.slice(i).find(q => q[1] === 'taken'); if (f) { put(`free, ${w || 'usual'}: standing over it`, mean(C, t, f[0]) - usual); put(`free, ${w || 'usual'}: last second`, mean(C, f[0] - 1, f[0]) - usual); } }
    if (k === 'say') { const next = L.slice(i + 1).find(q => q[1] === 'say'); let a = at(t), z = at(Math.min(next?.[0] ?? t + 6, t + 6)); const loud = Math.max(...V.slice(a, z)), J = []; for (let j = a; j < z; j++) if (V[j] > loud * .05) J.push(j); if (loud < 1e-6) return; const near = L.slice(0, i).reverse().find(q => ['goal', 'point', 'two', 'wide', 'save', 'full'].includes(q[1]) && t - q[0] < .2), d = J.map(j => db(V[j]) - db(H[j])), name = near ? near[1] : 'play'; put(`voice over crowd, ${name}`, db(J.reduce((x, j) => x + V[j], 0)) - db(J.reduce((x, j) => x + H[j], 0))); put(`share of words under the crowd, ${name} (%)`, 100 * d.filter(x => x < 0).length / d.length); }
  });
}
console.log('\n' + 'dB from the usual, unless it says otherwise'.padEnd(56) + '   n  low  mid  high'); for (const k of Object.keys(T).sort()) { const A = T[k].sort((x, y) => x - y), q = f => A[Math.floor(f * (A.length - 1))].toFixed(1).padStart(5); console.log(k.padEnd(56), String(A.length).padStart(3), q(.1), q(.5), q(.9)); }
await b.close(); await s.close(); process.exit(0);
