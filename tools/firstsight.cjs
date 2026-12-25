// What somebody sees while the page is still coming down a phone connection: node tools/firstsight.cjs <url> [megabits a second] [picture]
const { chromium } = require('playwright'); const [url = 'http://127.0.0.1:5198/', mbit = '6', pic] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 390, height: 844 } }), c = await p.context().newCDPSession(p); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 80, downloadThroughput: +mbit * 125000, uploadThroughput: 1e6 });
  const t0 = Date.now(); let open = false; const go = p.goto(url, { timeout: 90000 }).catch(() => {}); let first = 0; const seen = async () => p.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0).catch(() => 0); while (!open && Date.now() - t0 < 60000) { await p.waitForTimeout(250); if (!first && (first = await seen()) && pic) await p.screenshot({ path: pic }); open = await p.evaluate(() => !!window.__ready).catch(() => false); }
  console.log(`at ${mbit} Mbit/s: something to see after ${(first / 1000).toFixed(1)} s, the menu after ${((Date.now() - t0) / 1000).toFixed(1)} s`); await go; await b.close();
})();
