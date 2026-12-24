// Screenshot helper. One browser, many pictures:
//   node tools/shot.mjs <url> <w>x<h> out1.jpg "js to run" out2.jpg "js to run" ...
// Each js may return a JPEG data URL (saved) or anything else (page is photographed and the value printed).
import { createRequire } from 'module'; import { writeFileSync } from 'fs'; const { chromium } = createRequire('/')('playwright');
const [url, size, ...rest] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const kill = setTimeout(() => { console.log('timed out'); b.close(); process.exit(1); }, 100000);
const p = await b.newPage({ viewport: { width: w, height: h } }); let bad = null;
p.on('console', m => { if (!/GL Driver|vite\]/.test(m.text())) console.log('[page]', m.text().slice(0, 900)); }); p.on('pageerror', e => { bad = e; console.log('[error]', (e.stack || e.message).slice(0, 700)); });
await p.goto(url); for (let i = 0; i < 180 && !bad; i++) { if (await p.evaluate('window.__ready')) break; await p.waitForTimeout(400); }
if (!bad && process.env.PLAY) await p.addScriptTag({ path: 'tools/play.js' });
if (!bad) for (let i = 0; i < rest.length; i += 2) { const t = Date.now(), r = await p.evaluate(rest[i + 1] || '0').catch(e => console.log('[js]', e.message.slice(0, 500))); if (typeof r === 'string' && r.startsWith('data:image')) writeFileSync(rest[i], Buffer.from(r.split(',')[1], 'base64')); else { await p.screenshot({ path: rest[i], type: 'jpeg', quality: 88 }); if (r) console.log(typeof r === 'string' ? r : JSON.stringify(r)); } console.log(rest[i], Date.now() - t, 'ms'); }
clearTimeout(kill); await b.close();
