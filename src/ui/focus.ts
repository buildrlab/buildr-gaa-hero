// Where somebody with only a keyboard or a controller is on a page. Many pages are drawn again after every change, and without this he would be sent back to the top each time.
const quote = (s: string) => s.replace(/["\\]/g, '\\$&');
/** What an element is called on its page, so that its twin can be found once the page is drawn again. */
export function nameOf(e: Element | null, root: Element): string {
  if (!e || !root.contains(e)) return ''; if (e.id) return `[id="${quote(e.id)}"]`; const seg = e.closest('[data-seg]'), v = e.getAttribute('data-v'); if (seg && v !== null) return `[data-seg="${quote(seg.getAttribute('data-seg')!)}"] [data-v="${quote(v)}"]`;
  for (const k of ['data-a', 'data-s', 'data-id', 'data-p', 'data-n', 'aria-label']) { const x = e.getAttribute(k); if (x !== null) return `${e.tagName.toLowerCase()}[${k}="${quote(x)}"]`; } return '';
}
/** Back to the same button. False when the page no longer has it. */
export function backTo(name: string, root: Element): boolean {
  const e = name ? root.querySelector<HTMLElement>(name) : null; if (!e || (e as HTMLButtonElement).disabled) return false; e.focus({ preventScroll: true }); return document.activeElement === e;
}
/** Draw part of a page again and stay where he was. */
export function redrawn(root: Element, draw: () => void) { const n = nameOf(document.activeElement, root); draw(); if (n) backTo(n, root); }
/** A page that opens over another: he starts on it, and goes back to the button that opened it. */
export function over(ui: HTMLElement, e: HTMLElement) {
  const from = document.activeElement as HTMLElement | null; ui.append(e); e.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  e.remove = () => { Element.prototype.remove.call(e); if (from?.isConnected) from.focus({ preventScroll: true }); };
}
