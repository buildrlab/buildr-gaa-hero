// Tries every way an online match can go, from this phone and this connection, and says in plain words what to expect.
import { direct, relays } from './net';
import { Relay } from './relay';
import { stores } from './store';

export interface Line { /** Sent and come back. */ sent: number; back: number; /** There and back in milliseconds, the middle one. */ ms: number; up: boolean }
export interface Found { online: boolean; lines: Line[]; /** This network lets two devices talk directly, as far as one side can tell. */ straight: boolean; stores: number; of: number; /** Pictures a second this device manages. */ fps: number }
export type Grade = 'good' | 'fair' | 'poor' | 'none';
/** A line is worth playing on when hardly anything is lost and it is quick enough. */
export const quality = (l: Line): Grade => { if (!l.up || !l.back) return 'none'; const lost = 1 - l.back / l.sent; return lost <= .05 && l.ms < 220 ? 'good' : lost <= .2 && l.ms < 450 ? 'fair' : 'poor'; };
const RANK: Grade[] = ['none', 'poor', 'fair', 'good'];
export function judge(f: Found): { grade: Grade; head: string; text: string; tips: string[] } {
  const best = f.lines.map(quality).sort((a, b) => RANK.indexOf(b) - RANK.indexOf(a))[0] ?? 'none', tips: string[] = [];
  if (!f.online && best === 'none' && !f.straight) return { grade: 'none', head: 'You are offline', text: 'Nothing could be reached from here. Playing the computer works without a connection.', tips: ['Turn on Wi-Fi or mobile data, then check again.'] };
  if (best === 'none') tips.push('This network seems to block online games. Some work, school and hotel networks do. Try mobile data, or another Wi-Fi.'); else if (best !== 'good') tips.push('Move closer to the Wi-Fi, or try mobile data instead.', 'Stop downloads and films on the same connection while you play.');
  if (f.fps < 25) tips.push('This device draws the game slowly. In Settings, set the picture quality to Low, and close other apps.'); if (!f.stores) tips.push('Online competitions can’t be reached just now. Matches against a friend don’t need them.');
  if (best === 'none') return f.straight ? { grade: 'poor', head: 'It may work', text: 'The servers that carry a match can’t be reached, but a direct line to your friend may still be possible.', tips } : { grade: 'none', head: 'It won’t work on this network', text: 'You are online, but none of the ways to reach another player is open from here.', tips };
  return best === 'good' ? { grade: f.fps < 25 ? 'fair' : 'good', head: f.fps < 25 ? 'Your connection is good' : 'Ready to play', text: 'Online matches should run smoothly from here. Your friend’s connection counts as much as yours, so ask them to run this check too.', tips } : best === 'fair' ? { grade: 'fair', head: 'It will work', text: 'You can play, but the buttons may feel a little slow.', tips } : { grade: 'poor', head: 'It will be a struggle', text: 'You can connect, but a lot is lost or late on the way, so a match may stop and start.', tips };
}
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/** What is said comes back to whoever said it, so one phone can measure a server by itself. */
async function tryLine(url: string): Promise<Line> {
  const topic = `gaa-hero/1/check/${Array.from(crypto.getRandomValues(new Uint8Array(8)), x => (x % 36).toString(36)).join('')}`, out = new Map<number, number>(), took: number[] = [], N = 30; let up = false, open: () => void = () => {}; const ready = new Promise<void>(r => { open = r; });
  const r: Relay = new Relay(url, [topic], (_t, b) => { const n = b[0], at = out.get(n); if (at !== undefined) { out.delete(n); took.push(performance.now() - at); } }, () => { up = true; open(); }); await Promise.race([ready, wait(7000)]); let sent = 0;
  /* sixteen a second, as in a match */ if (up) for (; sent < N; sent++) { const b = new Uint8Array(200); b[0] = sent; out.set(sent, performance.now()); r.send(topic, b); await wait(62); } if (up) await wait(1200); r.close(); took.sort((a, b) => a - b); return { up, sent, back: took.length, ms: Math.round(took[took.length >> 1] ?? 0) };
}
/** Whether this network shows an address that somebody else could reach. */
async function tryStraight(): Promise<boolean> {
  if (!direct() || typeof RTCPeerConnection === 'undefined') return false; const p = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }); try { return await Promise.race([new Promise<boolean>(ok => { p.onicecandidate = e => { if (e.candidate && / srflx /.test(e.candidate.candidate)) ok(true); else if (!e.candidate) ok(false); }; p.createDataChannel('x'); void p.createOffer().then(o => p.setLocalDescription(o)).catch(() => ok(false)); }), wait(6000).then(() => false)]); } catch { return false; } finally { p.close(); }
}
const tryStore = (url: string) => new Promise<boolean>(ok => { let w: WebSocket; const end = (y: boolean) => { clearTimeout(t); ok(y); try { w?.close(); } catch { /* gone */ } }, t = setTimeout(() => end(false), 7000); try { w = new WebSocket(url); w.onopen = () => end(true); w.onerror = () => end(false); } catch { end(false); } });
const tryFps = async () => { let n = 0, on = true; const t0 = performance.now(), f = () => { n++; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await wait(2000); on = false; return Math.round(n / (performance.now() - t0) * 1000); };
export async function checkUp(step: (done: number, of: number) => void = () => {}): Promise<Found> {
  const S = stores(), jobs = [Promise.all(relays().map(tryLine)), tryStraight(), Promise.all(S.map(tryStore)), tryFps()] as const; let n = 0; for (const j of jobs) void (j as Promise<unknown>).then(() => step(++n, jobs.length)); const [lines, straight, st, fps] = await Promise.all(jobs); const up = st.filter(Boolean).length; return { online: navigator.onLine && (up > 0 || lines.some(l => l.up) || straight), lines, straight, stores: up, of: S.length, fps };
}
