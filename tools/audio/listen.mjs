// Records a computer match to a wav file, with what happened when. node tools/audio/listen.mjs out.wav [football|hurling|rules|afl] [seed] [seconds] [half seconds] [old]
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out = 'match.wav', code = 'football', seed = '3', secs = '60', half = '60', old = ''] = process.argv.slice(2);
const s = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }); await s.listen(); const port = s.httpServer.address().port;
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('page:', e.message)); p.on('console', m => m.type() === 'error' && console.log('page:', m.text()));
await p.goto(`http://127.0.0.1:${port}/tools/audio/listen.html`); await p.waitForFunction(() => window.render); const t0 = Date.now();
const r = await p.evaluate(async ([code, seed, secs, half, old]) => { const r = await window.render(code, +seed, +secs, +half, { recordings: !old }), n = r.left.length, d = new Int16Array(n * 2); for (let i = 0; i < n; i++) { d[i * 2] = Math.max(-1, Math.min(1, r.left[i])) * 32767; d[i * 2 + 1] = Math.max(-1, Math.min(1, r.right[i])) * 32767; } const u = new Uint8Array(d.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { rate: r.rate, pcm: btoa(s), log: r.log }; }, [code, seed, secs, half, old]);
const pcm = Buffer.from(r.pcm, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(r.rate, 24); h.writeUInt32LE(r.rate * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
writeFileSync(out, Buffer.concat([h, pcm])); writeFileSync(out.replace(/\.wav$/, '.json'), JSON.stringify(r.log)); console.log(`${out}: ${secs} s in ${((Date.now() - t0) / 1000).toFixed(1)} s, ${r.log.length} events`); await b.close(); await s.close(); process.exit(0);
