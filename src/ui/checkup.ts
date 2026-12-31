// "Will online play work from here?", answered before a match and not in the middle of one.
import { checkUp, judge, quality, type Found } from '../net/checkup';
import { VERSION } from '../net/net';
import type { App } from './app';
import { el, esc } from './hud';

const SAY = { good: 'Good', fair: 'All right', poor: 'Poor', none: 'No' }, sort = () => { const u = navigator.userAgent; return `${/iPhone/.test(u) ? 'iPhone' : /iPad|Macintosh/.test(u) && navigator.maxTouchPoints > 1 ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'another device'}, ${/Edg/.test(u) ? 'Edge' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'another browser'}`; };
export function checkPage(app: App, back: () => void) {
  const e = el('<div class="screen full"><div class="setup" style="max-width:620px"><header><button class="btn small" data-a="back" data-first>Back</button><h2>Will online play work here?</h2></header><p class="lead" role="status" id="st">Checking. It takes about ten seconds.</p><div class="bar"><b style="width:4%"></b></div></div></div>'); app.on(e, { back }); app.show(e);
  void checkUp((n, of) => { const b = e.querySelector<HTMLElement>('.bar b'); if (b) b.style.width = `${n / of * 100}%`; }).then(f => { if (app.screen === e) show(app, back, f); });
}
function show(app: App, back: () => void, f: Found) {
  const j = judge(f), rows: [string, string, string][] = [...f.lines.map((l, i): [string, string, string] => [`Server ${i + 1}, which carries a match`, SAY[quality(l)], !l.up ? 'Can’t be reached' : `${l.back} of ${l.sent} messages came back${l.back ? `, in ${(l.ms / 1000).toFixed(2)} seconds` : ''}`]), ['A direct line to a friend', f.straight ? 'Possible' : 'No', f.straight ? 'If your friend’s network allows it too' : 'The servers are used instead'], ['Online competitions', f.stores ? 'Yes' : 'No', `${f.stores} of ${f.of} stores answer`], ['This device', f.fps >= 45 ? 'Good' : f.fps >= 25 ? 'All right' : 'Slow', `${f.fps} pictures a second`]];
  const text = `GAA Hero online check, ${new Date().toLocaleString('en-IE')}, version ${VERSION}, ${sort()}. ${j.head}. ${rows.map(r => `${r[0]}: ${r[1]} (${r[2]})`).join('. ')}.`;
  const e = el(`<div class="screen full"><div class="setup" style="max-width:620px"><header><button class="btn small" data-a="back">Back</button><h2>${esc(j.head)}</h2></header><p class="lead">${esc(j.text)}</p>${j.tips.length ? `<ul class="status" style="text-align:left">${j.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<div class="desk league"><section><table class="lg"><tbody>${rows.map(r => `<tr><td>${esc(r[0])} <small>${esc(r[2])}</small></td><td><b>${esc(r[1])}</b></td></tr>`).join('')}</tbody><caption>One good server is enough.</caption></table></section></div><div class="row"><button class="btn go" data-a="again" data-first>Check again</button><button class="btn" data-a="copy">Copy this</button></div></div></div>`);
  app.on(e, { back, again: () => checkPage(app, back), copy: () => void app.tell(text) }); app.show(e);
}
