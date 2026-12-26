// Finds words that are too pale against what is behind them (under 4.5 to 1, or 3 to 1 when large) or smaller than 12 pixels, on every menu page. NODE_PATH=$(npm root -g) node tools/legible.cjs [url]
const { chromium } = require('playwright');
const q = a => `app.screen.querySelector('[data-a=${a}]')?.click()`, CLUB = "app.career.open();document.querySelector('.pick [data-id]').click()";
const PAGES = { home: '1', setup: "app.match('cpu')", 'two players': "app.match('local')", settings: q('set'), how: q('how'), picker: `app.match('cpu');${q('pick-home')}`, dream: q('dream'), cup: 'app.friends.open()', training: q('train'), dares: q('dares'), trophies: q('cups'), season: 'app.season.open()', 'season hub': `app.season.open();${q('go')}`, 'season results': `app.season.open();${q('go')};${q('results')}`, 'season form': `app.season.open();${q('go')};${q('form')};${q('stats')}`, career: CLUB, 'career hub': `${CLUB};${q('go')}`, 'afl season': "app.p.code='afl';app.aflSeason.open();" + q('go'), 'afl career': "app.p.code='afl';app.aflCareer.open();" + `${q('go')};${q('go')}` };
(async () => {
  const b = await chromium.launch(), jobs = [[390, 844], [1280, 720]].flatMap(s => Object.entries(PAGES).map(e => [s, ...e])), seen = {};
  const one = async () => { for (let j; (j = jobs.shift());) { const [[width, height], n, js] = j, p = await b.newPage({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500 }); p.on('pageerror', e => console.log('ERR', n, e.message));
    await p.goto(process.argv[2] ?? 'http://127.0.0.1:5198/'); await p.waitForFunction(() => window.__ready);
    const r = await p.evaluate(async js => {
      app.p.vol = 0; app.R.render = () => {}; app.hold = true; app.home(); app.screen.querySelector('[data-a=more]')?.click(); (0, eval)(js); await new Promise(r => setTimeout(r, 500));
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); cv.canvas.width = cv.canvas.height = 1;
      const rgba = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
      const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, mix = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3]));
      const out = [], root = [...document.querySelectorAll('.pick,.screen,.panel')].filter(e => e.getClientRects().length).pop();
      const W = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let t; (t = W.nextNode());) { const s = t.textContent.trim(), e = t.parentElement; if (!s || !e.getClientRects().length || e.closest('svg,option,[disabled]')) continue;
        const L = []; let op = 1; for (let k = e; k; k = k.parentElement) { const c = getComputedStyle(k); op *= +c.opacity; if (c.backgroundImage !== 'none' && c.backgroundImage.includes('url')) L.push(null); const v = rgba(c.backgroundColor); if (v[3]) L.push(v); if (v[3] > .98) break; }
        const st = getComputedStyle(e); if (st.visibility === 'hidden' || op < .05) continue; let bg = [10, 26, 18]; /* the pitch, darkened */ for (const v of L.reverse()) if (v) bg = mix(v, bg); const f = rgba(st.color); f[3] *= op; const a = lum(mix(f, bg)), c = lum(bg), k = (Math.max(a, c) + .05) / (Math.min(a, c) + .05), px = parseFloat(st.fontSize), big = px >= 24 || (px >= 18.6 && +st.fontWeight >= 700);
        if (k < (big ? 3 : 4.5)) out.push(`pale ${k.toFixed(1)} ${px}px "${s.slice(0, 34)}" .${e.className || e.tagName}`); if (px < 12) out.push(`small ${px}px "${s.slice(0, 34)}" .${e.className || e.tagName}`); }
      return [root.querySelector('h1,h2')?.innerText.replace(/\n/g, ' '), out];
    }, js); for (const x of new Set(r[1])) { const key = x.replace(/"[^"]*"/, ''); (seen[key] ??= []).push(`${n} ${width}: ${x.match(/"[^"]*"/)}`); } if (process.env.V) console.log(n, width, r[0], r[1].length); await p.close(); } };
  await Promise.all([one(), one(), one(), one()]); for (const [k, v] of Object.entries(seen)) console.log(k, '|', v.length, '|', v.slice(0, 3).join(' ; ')); await b.close();
})();
