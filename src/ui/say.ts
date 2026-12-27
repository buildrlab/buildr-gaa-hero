// A few words between two friends online. Only these lines can be sent, so nobody has to type, and nobody can be sent anything else.
import { el, esc } from './hud';
export const SAYS = ['Good luck!', 'Great score!', 'Great save!', 'Hard luck!', 'Well played!', 'Sorry!', 'Pass it to me!', 'Shoot!', 'Great pass!'];
const AGAINST = [0, 1, 2, 3, 4, 5], BESIDE = [6, 7, 8, 1, 3, 5];
/** What came from the friend's browser, if it is one of the lines. */
export const said = (k: unknown) => (typeof k === 'number' && Number.isInteger(k) ? SAYS[k] : undefined);

export class Say {
  root: HTMLElement; private last = -9e9; private heard = -9e9; private out = 0; private list: HTMLElement; private bubble: HTMLElement; private key: HTMLElement;
  constructor(host: HTMLElement, beside: boolean, touch: boolean, private send: (k: number) => void) {
    const L = beside ? BESIDE : AGAINST;
    this.root = el(`<div class="say"><button class="btn small" aria-expanded="false" aria-label="Say something to your friend">Say${touch ? '' : ' <kbd>Y</kbd>'}</button><div class="lines hide" role="group" aria-label="Say to your friend">${L.map((k, i) => `<button class="btn small" data-k="${k}">${touch ? '' : `<kbd>${i + 1}</kbd> `}${esc(SAYS[k])}</button>`).join('')}</div><p class="hide" role="status"></p></div>`);
    [this.key, this.list, this.bubble] = [...this.root.children] as HTMLElement[]; this.key.onclick = () => { this.key.blur(); this.toggle(); }; for (const b of this.list.children as unknown as HTMLElement[]) b.onclick = () => { b.blur(); this.tell(+b.dataset.k!); }; host.append(this.root);
  }
  get open() { return !this.list.classList.contains('hide'); }
  toggle(on = !this.open) { this.list.classList.toggle('hide', !on); this.key.setAttribute('aria-expanded', String(on)); if (on) this.bubble.classList.add('hide'); }
  /** The number keys choose a line while the list is open. */
  pick(n: number) { const b = this.list.children[n - 1] as HTMLElement | undefined; if (!this.open || !b) return false; this.tell(+b.dataset.k!); return true; }
  private tell(k: number) { this.toggle(false); if (performance.now() - this.last < 1200) return; this.last = performance.now(); this.send(k); this.put(`You: ${SAYS[k]}`, false); }
  hear(t: string) { if (performance.now() - this.heard < 800) return; this.heard = performance.now(); this.put(`Your friend: ${t}`, true); }
  private put(t: string, theirs: boolean) { const b = this.bubble; b.textContent = t; b.classList.remove('hide'); b.classList.toggle('theirs', theirs); clearTimeout(this.out); this.out = window.setTimeout(() => b.classList.add('hide'), theirs ? 5000 : 2200); }
}
