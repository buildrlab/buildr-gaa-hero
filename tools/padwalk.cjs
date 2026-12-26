// With only a controller: which buttons on each page can never be reached, and does B go back? NODE_PATH=$(npm root -g) node tools/padwalk.cjs http://127.0.0.1:5198/
const { chromium } = require('playwright');
const q = a => `app.screen.querySelector('[data-a=${a}]')?.click()`;
const CLUB = "app.career.open();document.querySelector('.pick [data-id]').click()";
const PAGES = { setup: "app.match('cpu')", settings: q('set'), how: q('how'), 'team picker': `app.match('cpu');${q('pick-home')}`, dream: q('dream'), cup: 'app.friends.open()', season: 'app.season.open()', 'season hub': `app.season.open();${q('go')}`, 'season form': `app.season.open();${q('go')};${q('form')};${q('stats')}`, 'season training': `app.season.open();${q('go')};${q('squad')}`, career: `${CLUB}`, 'career hub': `${CLUB};${q('go')}`, 'career form': `${CLUB};${q('go')};${q('stats')}`, 'afl season': "app.p.code='afl';app.aflSeason.open();" + q('go'), 'afl career': "app.p.code='afl';app.aflCareer.open();" + `${q('go')};${q('go')}` };
(async () => {
  const b = await chromium.launch(); const jobs = Object.entries(PAGES).filter(([n]) => !process.argv[3] || n.includes(process.argv[3])); let bad = 0;
  const one = async () => { for (let j; (j = jobs.shift());) { const [n, js] = j, p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => console.log('ERR', n, e.message));
    await p.addInitScript(() => { window.PAD = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), index: 0 }; navigator.getGamepads = () => [window.PAD, null, null, null]; });
    await p.goto(process.argv[2] ?? 'http://127.0.0.1:5198/'); await p.waitForFunction(() => window.__ready);
    const r = await p.evaluate(async js => {
      const W = n => new Promise(r => setTimeout(r, n)); app.p.vol = 0; app.R.render = () => {}; app.hold = true; app.home(); app.screen.querySelector('[data-a=more]')?.click(); (0, eval)(js); await W(300);
      const F = n => { for (let i = 0; i < n; i++) app.frame(1 / 60); }, tap = k => { PAD.buttons[k].pressed = true; F(2); PAD.buttons[k].pressed = false; F(2); }, T = [...document.querySelectorAll('.pick,.screen,.panel')].filter(e => e.getClientRects().length && (e.matches('.pick,.screen') || !e.closest('.screen'))).pop(), H = T.querySelector('h1,h2')?.innerText.replace(/\n/g, ' ');
      const now = () => [...document.querySelectorAll('.pick,.screen,.panel')].filter(e => e.getClientRects().length && (e.matches('.pick,.screen') || !e.closest('.screen'))).pop(), id = e => e.id || [...e.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name + a.value).join() + (e.closest('[data-seg]')?.dataset.seg ?? '') + (e.ariaLabel ?? ''), seen = new Set();
      tap(13); const todo = [document.activeElement], met = new Set(todo); // every step from every button he can get to, but a list or a slider turns with left and right, so up and down only
      while (todo.length) { const e = todo.pop(); for (const [x, y] of e.matches('select, input[type=range]') ? [[0, 1], [0, -1]] : [[0, 1], [1, 0], [0, -1], [-1, 0]]) { e.focus(); app.nav(x, y); const a = document.activeElement; if (!met.has(a)) { met.add(a); todo.push(a); } } }
      for (const e of met) seen.add(id(e));
      const A = [...now().querySelectorAll('button,input,select')].filter(e => e.getClientRects().length && !e.disabled), miss = A.filter(e => !seen.has(id(e))), moved = now() !== T && now().querySelector('h1,h2')?.innerText !== H; const at = now(); if (document.activeElement?.tagName !== 'BUTTON') at.querySelector('button')?.focus(); tap(1); await W(80);
      return { title: H, buttons: A.length, missed: miss.map(e => (e.innerText || id(e)).replace(/\n/g, ' ').slice(0, 26)), moved, back: now() !== at };
    }, js);
    const ok = !r.missed.length && r.back && !r.moved; bad += +!ok; console.log(ok ? 'ok  ' : 'BAD ', n, `"${r.title}"`, r.buttons, ok ? '' : JSON.stringify({ ...r, missed: r.missed.length + ': ' + r.missed.slice(0, 6).join(', ') })); await p.close(); } };
  await Promise.all([one(), one(), one(), one()]); await b.close(); console.log(bad, 'pages with a fault');
})().catch(e => { console.log(e.message.slice(0, 400)); process.exit(1); });
