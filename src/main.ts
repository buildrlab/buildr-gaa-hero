import './ui/style.css';
import { App } from './ui/app';
try { const app = new App(); (window as unknown as { app: App }).app = app; app.start().catch(fail); } catch (e) { fail(e); }
// The game can be installed and played without a connection. Only on its own site: a copy inside another page has no use for it.
if ('serviceWorker' in navigator && window.top === window && /\.github\.io$|^localhost$|^127\./.test(location.hostname)) addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* it still plays */ }); });
function fail(e: unknown) { console.error(e); document.getElementById('first')?.remove(); document.getElementById('ui')!.innerHTML = '<div class="load"><h1 class="logo">GAA<b>Hero</b></h1><p>This browser could not start the 3D match. Try the latest Chrome, Edge, Firefox or Safari, with graphics acceleration turned on.</p></div>'; }
