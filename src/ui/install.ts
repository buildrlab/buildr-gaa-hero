// Putting the game on the home screen or the desktop, where the browser allows it.
interface Ask extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
let ask: Ask | null = null, tell: (() => void) | null = null;
/** An iPhone or iPad only lets the person do it themselves, from the Share menu. */
const byHand = () => (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) && !(navigator as unknown as { standalone?: boolean }).standalone && !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e as Ask; tell?.(); });
addEventListener('appinstalled', () => { ask = null; tell?.(); });
export const canInstall = () => window.top === window && (!!ask || byHand());
/** Called whenever it becomes possible, or stops being possible. */
export const onInstall = (f: () => void) => { tell = f; };
/** Returns what the person has to do themselves, or nothing when the browser asks them. */
export function install(): string { if (!ask) return 'Press Share, and then Add to Home Screen.'; const a = ask; void a.prompt(); void a.userChoice.then(r => { if (r.outcome === 'accepted') { ask = null; tell?.(); } }); return ''; }
