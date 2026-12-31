// "What's new", for somebody who comes back.
import { NEWS, readNews } from '../game/news';
import { calendar, type Entry } from '../game/diary';
import type { App } from './app';
import { el, esc } from './hud';
export function whatsNew(app: App, back: () => void) {
  readNews(localStorage); const e = el(`<div class="screen full"><div class="setup" style="max-width:760px"><header><button class="btn small" data-a="back" data-first>Back</button><h2>What’s new</h2></header>${NEWS.map(n => `<h3 class="hd">${esc(n.when)}</h3><ul class="news">${n.items.map(([a, b]) => `<li><b>${esc(a)}</b> ${esc(b)}</li>`).join('')}</ul>`).join('')}</div></div>`); app.on(e, { back }); app.show(e);
}
/** Gives a reminder to the phone's own calendar. */
export function remind(app: App, x: Omit<Entry, 'url'>) {
  const f = new File([calendar({ ...x, url: `${location.origin}${location.pathname}` })], 'gaa-hero.ics', { type: 'text/calendar' }), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); app.toast('Open the file “gaa-hero.ics” and your calendar takes it from there.');
}
