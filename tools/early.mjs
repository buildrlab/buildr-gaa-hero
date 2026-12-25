// The friend opens the link while whoever sent it is still in another app and their phone has put the game to sleep. Usage: node tools/early.mjs <url>
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = createRequire(`${process.env.NODE_PATH ?? ''}/`)('playwright'); }
const [url = 'http://127.0.0.1:5198/'] = process.argv.slice(2), port = 9124, broker = spawn('node_modules/.bin/peerjs', ['--port', String(port), '--host', '127.0.0.1', '--path', '/'], { stdio: 'ignore', detached: true }); await new Promise(r => setTimeout(r, 1500));
const bs = await Promise.all([0, 1].map(() => pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=WebRtcHideLocalIpsWithMdns'] }))); let bad = 0;
try {
  const [H, G] = await Promise.all(bs.map(b => b.newPage({ viewport: { width: 390, height: 760 } }))); for (const p of [H, G]) { p.on('pageerror', e => { bad++; console.log('BAD ', e.message); }); p.setDefaultTimeout(40000); }
  const still = p => p.evaluate(() => { app.p.q = 0; app.pickQuality(); app.hold = true; app.R.render = () => {}; }), u = `${url}?broker=127.0.0.1:${port}`;
  await H.goto(u); await H.waitForFunction('window.__ready'); await still(H); await H.evaluate(() => { app.online(); document.querySelector('[data-a=host]').click(); }); await H.waitForSelector('.code'); const c = await H.textContent('.code');
  await H.evaluate(() => { const p = app.net.peer; window.ring = p.reconnect.bind(p); p.reconnect = () => {}; p.disconnect(); }); // asleep
  await G.goto(`${u}&join=${c}`); await G.waitForFunction('window.__ready'); await still(G); await G.waitForFunction(() => /Nobody is at/.test(document.querySelector('#st')?.textContent)); console.log('ok   the friend is told to wait'); await G.waitForTimeout(6000);
  await H.evaluate(() => { app.net.peer.reconnect = window.ring; app.net.woke(); }); await G.waitForFunction(() => /connected/.test(app.screen?.textContent)); console.log('ok   and is let in when the sender comes back');
} catch (e) { bad++; console.log('BAD ', e.message.slice(0, 300)); } finally { await Promise.all(bs.map(b => b.close())); process.kill(-broker.pid); process.exit(bad ? 1 : 0); }
