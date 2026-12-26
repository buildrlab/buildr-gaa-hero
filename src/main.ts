import './game/storage'; // first, because the others read what was saved as they load
import './ui/style.css';
import { App } from './ui/app';
try { const app = new App(); (window as unknown as { app: App }).app = app; app.start().catch(fail); } catch (e) { fail(e); }
// The game can be installed and played without a connection. Only on its own site: a copy inside another page has no use for it.
if ('serviceWorker' in navigator && window.top === window && /\.github\.io$|^localhost$|^127\./.test(location.hostname)) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* it still plays */ }); });
function fail(e: unknown) {
  console.error(e); document.getElementById('first')?.remove(); let gl = false; try { gl = !!document.createElement('canvas').getContext('webgl2'); } catch { /* none */ }
  document.getElementById('ui')!.innerHTML = `<div class="load"><h1 class="logo">GAA<b>Hero</b></h1><p>${gl ? 'Something went wrong while the game was starting. Loading it again usually helps.' : 'This browser can’t draw in 3D just now. Close other tabs or games and load the page again. If that doesn’t help, update the browser, or turn on “graphics acceleration” in its settings.'}</p><p><button class="btn go" id="again">Load it again</button></p></div>`;
  document.getElementById('again')!.onclick = () => location.reload();
}
