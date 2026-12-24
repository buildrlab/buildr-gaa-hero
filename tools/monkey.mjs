// Presses every button on every screen, and lists the ones that change nothing. Usage: node tools/monkey.mjs <url> <seconds> <seed> [football|hurling]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/')('playwright');
const [url = 'http://127.0.0.1:5199/', secs = '45', seed = '1', code = 'football'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 900, height: 600 } }); p.on('pageerror', e => console.log('ERROR', e.message, (e.stack ?? '').split('\n')[1])); p.on('dialog', d => d.dismiss());
await p.goto(url); await p.waitForFunction('window.__ready', null, { timeout: 60000 });
const r = await p.evaluate(async ([secs, seed, code]) => {
  app.hold = true; app.p.vol = 0; app.p.code = code; app.p.half = 2; app.R.render = () => {}; let s = seed * 7919; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const seen = {}, dead = {}, end = performance.now() + secs * 1000, view = () => { return [...document.querySelectorAll('.pick')].pop() ?? app.screen; };
  const shot = () => (view()?.innerHTML ?? '') + app.paused + (app.s?.s.mode ?? '') + (app.s?.s.seed ?? '') + location.href + document.querySelectorAll('.cap').length;
  while (performance.now() < end) {
    const c = view(); if (!c) { app.paused = false; if (app.s?.world) app.s.world.ready = true; if (app.s) app.s.intro = 0; const N = rnd() < .4 ? 9000 : 20 + rnd() * 900; for (let i = 0; i < N && !view(); i++) app.s?.update(1 / 30); await new Promise(r => setTimeout(r, 30)); if (['full', 'break'].includes(app.s?.match?.phase) && !view()) { app.results(app.s.match.phase === 'full'); } if (!view()) { if (app.s?.s.mode === 'demo') app.home(); else app.togglePause(true); } continue; }
    const L = [...c.querySelectorAll('button, select, a[href^="#"]')].filter(x => !x.disabled && x.offsetParent && !/full screen|Get a code|Join/i.test(x.textContent)); if (!L.length) { app.home(); continue; }
    for (const t of c.querySelectorAll('input[type=text], input:not([type])')) if (!t.value && !/cd|code/i.test(t.id)) { t.value = 'Tom Walker'; t.dispatchEvent(new Event('input', { bubbles: true })); } const title = c.querySelector('h1, h2')?.innerText.slice(0, 24) ?? '?'; L.sort((x, y) => (seen[title + '|' + x.textContent.trim().slice(0, 28)] ?? 0) - (seen[title + '|' + y.textContent.trim().slice(0, 28)] ?? 0) + rnd() * 1.5 - .75); const x = L[0], k = title + '|' + x.textContent.trim().replace(/\s+/g, ' ').slice(0, 28); seen[title + '|' + x.textContent.trim().slice(0, 28)] = (seen[title + '|' + x.textContent.trim().slice(0, 28)] ?? 0) + 1;
    const was = shot(), on = x.classList.contains('on'); if (x.tagName === 'SELECT') { x.selectedIndex = Math.floor(rnd() * x.options.length); x.dispatchEvent(new Event('change', { bubbles: true })); continue; } x.click(); await new Promise(r => setTimeout(r, 15)); if (shot() === was && !on) { await new Promise(r => setTimeout(r, 250)); if (shot() === was) dead[k] = (dead[k] ?? 0) + 1; }
  }
  return { pressed: Object.keys(seen).length, screens: [...new Set(Object.keys(seen).map(k => k.split('|')[0]))], dead };
}, [+secs, +seed, code]);
console.log(JSON.stringify(r, null, 1)); await b.close();
