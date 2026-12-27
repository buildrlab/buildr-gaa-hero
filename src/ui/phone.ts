// What a phone does around the game: the screen that dims, and the Back button or swipe.
type Lock = { released: boolean; release(): Promise<void>; addEventListener(t: 'release', f: () => void): void };
let lock: Lock | null = null, asking = false;
/** Keep the screen lit while a match is going on, and let it dim again in the menus. */
export function awake(want: boolean) {
  const w = (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<Lock> } }).wakeLock; if (!w || asking) return;
  if (want && !lock && !document.hidden) { asking = true; w.request('screen').then(l => { lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); }, () => { /* a phone low on battery says no */ }).finally(() => { asking = false; }); }
  else if (!want && lock) { const l = lock; lock = null; l.release().catch(() => { /* it had gone already */ }); }
}
let able = true;
/** Anywhere but the first page, Back has a step to take inside the game before it can leave it. */
export function holdBack(deep: boolean) { if (!able || !deep || (history.state as { deep?: 1 } | null)?.deep) return; try { history.pushState({ deep: 1 }, ''); } catch { able = false; /* a page shown inside another may not */ } }
/** Somebody pressed Back. `step` goes one step back in the game, and answers no on the first page, where there is none. */
export function onBack(step: () => boolean) { addEventListener('popstate', e => { if ((e.state as { deep?: 1 } | null)?.deep) return; if (!step()) history.back(); }); }
/** On an iPhone or iPad the silent switch mutes a game in the browser, though not a film, so it looks like a fault. */
export const onApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const hush = () => (onApple() ? `<p class="status"><b>No sound?</b> ${'audioSession' in navigator ? 'Turn the volume up with the buttons on the side of your iPhone or iPad.' : 'Turn off silent mode on your iPhone or iPad, then turn the volume up.'}</p>` : '');
