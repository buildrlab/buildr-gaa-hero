// Is every button on a phone what a finger would really hit where it lies? Both ways up, both hands, both sets of controls, all modes.
// NODE_PATH=$(npm root -g) node tools/reach.cjs http://127.0.0.1:5198/
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] ?? 'http://127.0.0.1:5198/', b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0, seen = 0;
  const jobs = []; for (const [w, h] of [[390, 844], [667, 375], [360, 640], [844, 390], [768, 1024], [1024, 768]]) for (const lefty of [false, true]) for (const simple of [true, false]) jobs.push([w, h, lefty, simple]);
  const one = async () => { for (let j; (j = jobs.shift());) {
    const [w, h, lefty, simple] = j, p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto(url); await p.waitForFunction(() => window.__ready);
    const r = await p.evaluate(async ([lefty, simple]) => {
      const W = n => new Promise(r => setTimeout(r, n)); app.hold = true; app.p.vol = 0; app.save = () => {}; app.R.render = () => {}; Object.assign(app.p, { lefty, simple, code: 'football' }); const o = app.setup('cpu'); app.kick(o);
      for (let i = 0; i < 900 && !(app.s?.match && app.s.s.mode !== 'demo' && app.s.world.ready); i++) { app.frame(1 / 60); await W(12); } app.s.intro = 0; app.s.world.override = null; const out = {}; let n = 0;
      for (let i = 0; i < 1500; i++) {
        app.frame(1 / 60); if (i % 60) continue; await W(260); // let captions finish sliding
        for (const e of document.querySelectorAll('.hud button, .hud .tb, .pausebtn, .askbtn, .bench-call, .tb')) {
          const c = getComputedStyle(e), q = e.getBoundingClientRect(); if (c.visibility === 'hidden' || c.pointerEvents === 'none' || !q.width || !q.height) continue; n++;
          for (const [fx, fy] of [[.5, .5], [.25, .5], [.75, .5], [.5, .25], [.5, .75]]) { const x = q.x + q.width * fx, y = q.y + q.height * fy, t = document.elementFromPoint(x, y); if (!t || !(t === e || e.contains(t))) { const k = `${e.textContent || e.className} hits ${t?.className || t?.tagName || 'nothing'}`; out[k] = (out[k] ?? 0) + 1; } }
          if (Math.min(q.width, q.height) < 38) out[`${e.textContent || e.className} is small, ${Math.round(q.width)} x ${Math.round(q.height)}`] = 1;
        }
      }
      return [n, out];
    }, [lefty, simple]);
    seen += r[0]; const L = Object.entries(r[1]); bad += L.length; console.log(`${w}x${h}${lefty ? ' left-handed' : ''}${simple ? '' : ' full controls'}: ${L.length ? L.map(([k, n]) => `${k} (${n})`).join('; ') : 'ok'}`); await p.close();
  } };
  await Promise.all([one(), one(), one(), one()]); await b.close(); console.log(seen, 'buttons looked at,', bad, 'faults');
})().catch(e => { console.log(e.message.slice(0, 300)); process.exit(1); });
