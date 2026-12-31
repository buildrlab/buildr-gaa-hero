// What has come into the game lately, for somebody who hasn't been here for a while. The newest first; raise the number with every new entry.
export interface News { n: number; when: string; items: [string, string][] }
export const NEWS: News[] = [
  { n: 1, when: 'New Year 2027', items: [
    ['Play somebody online', 'No friend or code needed. We find somebody who is looking for a match now.'],
    ['Dare a friend', 'After a match, send a friend the same match and your result to beat. You don’t have to be online together.'],
    ['Everybody’s results', 'The match of the day has a table. It is under Challenges.'],
    ['Will it work here?', 'A check of your connection before you play online.'],
    ['Move to another phone', 'Take your seasons and careers with you, with a code. It is in Settings.'],
    ['Words in Irish', 'Cúl, Cúilín and the other big words on the match screen. Choose it in Settings, under Picture.'],
    ['Quicker', 'The menu opens sooner, and when you join a friend’s match your player answers you at once.'],
  ] },
];
const KEY = 'gaa-hero-news';
interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void }
export const seenNews = (S: Store) => { try { return Number(S.getItem(KEY)) || 0; } catch { return NEWS[0].n; } };
export const unread = (S: Store) => { const n = seenNews(S); return NEWS.filter(x => x.n > n); };
export const readNews = (S: Store) => { try { S.setItem(KEY, String(NEWS[0].n)); } catch { /* it shows again next time */ } };
