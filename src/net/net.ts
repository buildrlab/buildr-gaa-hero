// Playing a friend online, free: the two browsers talk directly (WebRTC). A public PeerJS server only introduces them.
import Peer, { type DataConnection } from 'peerjs';
export type NetMsg = { t: string; [k: string]: unknown };
/** Raise this whenever a frame or a message changes, so that an old copy of the page is not matched with a new one. */
export const VERSION = 13;
const PRE = 'gaa-hero-2026-', AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const opts = () => { const h = new URLSearchParams(location.search).get('broker'); const iceServers = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]; if (h) { const [host, port] = h.split(':'); return { host, port: +port, path: '/', secure: false, config: { iceServers: [] } }; } return { config: { iceServers } }; };
/** How long to look for a friend whose connection has dropped. */
const PATIENCE = 90000;
/** Tells the friend who was here from a stranger with the same code, also after they load the page again. */
const mark = () => { try { let k = sessionStorage.getItem('gaa-hero-me'); if (!k) sessionStorage.setItem('gaa-hero-me', k = Math.random().toString(36).slice(2, 12)); return k; } catch { return 'x'; } };
const whose = (c: DataConnection | null) => (c?.metadata as { k?: string } | undefined)?.k ?? '';

/** The code in whatever a person typed or pasted: the bare code, or the link their friend sent. */
export const codeIn = (t: string) => (/[?&]join=([^&#\s]+)/i.exec(t)?.[1] ?? t).toUpperCase().replace(/[^A-Z0-9]/g, '');

export class Net {
  peer: Peer | null = null; ctl: DataConnection | null = null; fast: DataConnection | null = null; code = ''; host = false; rtt = 0; onMsg: (m: NetMsg) => void = () => {}; onFrame: (b: ArrayBuffer) => void = () => {}; onOpen: () => void = () => {}; /** It is over: the friend left, or never came back. */ onClose: (why: string) => void = () => {}; /** The line has dropped, and we are looking for each other. */ onAway: () => void = () => {}; onBack: () => void = () => {}; /** Nobody is at that code yet, and we keep trying. */ onWait: () => void = () => {}; open = false; away = 0; last = 0; timer = 0; seeker = 0; closed = false; sent = 0; private dialled = 0; private joined: () => void = () => {};
  private serve(id: string) { const p = this.peer = new Peer(id, opts()); p.on('connection', c => this.take(c)); this.keep(p); return p; }
  /** The server that introduces us may drop the line in the middle of a match. Stay on its books, or nobody could come back. */
  private keep(p: Peer) { p.on('disconnected', () => { setTimeout(() => { if (!this.closed && this.peer === p && p.disconnected && !p.destroyed) p.reconnect(); }, 2000); }); }
  create(): Promise<string> { this.host = true; return new Promise((ok, no) => { let tries = 0, up = false; /* a network that swallows the call gives no answer at all */ setTimeout(() => { if (!up) no(new Error('timeout')); }, 15000); const go = () => { this.code = Array.from(crypto.getRandomValues(new Uint8Array(5)), x => AB[x % AB.length]).join(''); const p = this.serve(PRE + this.code); p.on('open', () => { up = true; ok(this.code); }); p.on('error', e => { if (up) return; if ((e as { type?: string }).type === 'unavailable-id' && tries++ < 4) { p.destroy(); go(); } else no(e); }); }; go(); }); }
  join(code: string): Promise<void> { this.code = code.toUpperCase().replace(/[^A-Z0-9]/g, ''); return new Promise((ok, no) => { const p = this.peer = new Peer(opts()); this.keep(p); const from = performance.now(), late = () => { this.close(false); no(new Error('timeout')); }; let t = setTimeout(late, 20000), again = 0;
    /* somebody who has just sent a link is often still in the other app, and their phone has put the game to sleep: ring until they are back */
    p.on('error', e => { if (this.open || this.closed) return; clearTimeout(t); if ((e as { type?: string }).type !== 'peer-unavailable' || performance.now() - from > PATIENCE) return no(e); this.onWait(); clearTimeout(again); again = window.setTimeout(() => { if (this.closed || this.open) return; t = setTimeout(late, 20000); this.dial(); }, 2500); });
    this.joined = () => { clearTimeout(t); clearTimeout(again); ok(); }; p.once('open', () => this.dial()); }); }
  /** The page has been asleep, most likely while its owner sent the link. Its line to the server is probably dead without knowing it, so take a new one at once. */
  woke() { const p = this.peer; if (!this.host || this.open || this.closed || this.away || !p || p.destroyed || !this.code) return; if (!p.disconnected) { if (!p.open) return; p.disconnect(); } p.reconnect(); }
  private dial() { const p = this.peer!, old = [this.ctl, this.fast], metadata = { k: mark() }; this.ctl = this.fast = null; this.dialled = performance.now(); for (const c of old) c?.close(); const a = p.connect(PRE + this.code, { label: 'ctl', reliable: true, metadata }), b = p.connect(PRE + this.code, { label: 'fast', reliable: false, serialization: 'raw', metadata }); if (a) this.take(a); if (b) this.take(b); }
  private take(c: DataConnection) {
    const fast = c.label === 'fast', old = fast ? this.fast : this.ctl; if (this.host && old && old !== c && (old.open || this.open)) { if (whose(old) !== whose(c)) { c.on('open', () => { c.close(); }); return; } this.gone(); /* the same friend again: they noticed the break before we did */ } if (fast) this.fast = c; else this.ctl = c; const mine = () => c === (fast ? this.fast : this.ctl);
    c.on('open', () => { if (!mine() || !this.ctl?.open || !this.fast?.open || this.open || this.closed) return; this.open = true; this.last = performance.now(); clearInterval(this.timer); this.timer = window.setInterval(() => { this.send({ t: 'ping', at: performance.now() }); if (performance.now() - this.last > 12000) this.gone(); }, 1000); this.joined(); if (this.away) { this.away = 0; clearInterval(this.seeker); this.onBack(); } else this.onOpen(); });
    c.on('data', d => { if (!mine()) return; this.last = performance.now(); if (fast) { if (d instanceof ArrayBuffer) this.onFrame(d); else if (ArrayBuffer.isView(d)) this.onFrame((d.buffer as ArrayBuffer).slice(d.byteOffset, d.byteOffset + d.byteLength)); return; } const m = d as NetMsg; if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; if (m.t === 'ping') this.send({ t: 'pong', at: m.at }); else if (m.t === 'pong') this.rtt = this.rtt ? this.rtt * .8 + (performance.now() - Number(m.at)) * .2 : performance.now() - Number(m.at); else if (m.t === 'bye') this.finish('Your friend left the match.'); else if (m.t === 'gone') this.gone(); else this.onMsg(m); });
    c.on('close', () => { if (mine()) this.gone(); }); c.on('error', () => { if (mine()) this.gone(); });
  }
  /** The line has dropped without a goodbye. Whoever joined keeps ringing, and whoever has the code keeps listening. */
  private gone() {
    if (this.closed || !this.open) return; this.open = false; this.away = performance.now(); clearInterval(this.timer); const old = [this.ctl, this.fast]; this.ctl = this.fast = null; for (const c of old) try { c?.close(); } catch { /* already gone */ }
    clearInterval(this.seeker); this.seeker = window.setInterval(() => this.seek(), 1500); this.onAway();
  }
  /** The page is closing or loading again. Say so, or the friend plays on for twelve seconds against nobody. They wait as for any break, since a page that loads again comes straight back. */
  slip() { if (this.open) { this.send({ t: 'gone' }); this.gone(); } }
  private seek() {
    if (this.closed || this.open) return; if (performance.now() - this.away > PATIENCE) return this.finish('The connection was lost.'); const p = this.peer!;
    if (p.destroyed) { if (this.host) this.serve(PRE + this.code).on('error', () => {}); else { const q = this.peer = new Peer(opts()); this.keep(q); q.on('error', () => {}); } } else if (p.disconnected) p.reconnect(); else if (!this.host && p.open && performance.now() - this.dialled > 6000) this.dial();
  }
  private finish(why: string) { if (this.closed) return; this.close(false); this.onClose(why); }
  send(m: NetMsg) { if (this.ctl?.open) try { void this.ctl.send(m); } catch { /* closing */ } }
  frame(b: ArrayBuffer) { const c = this.fast; if (!c?.open) return; const dc = c.dataChannel; if (dc && dc.bufferedAmount > 60000) return; try { void c.send(b); this.sent++; } catch { /* closing */ } }
  /** For good. Says goodbye first, so that the friend isn't left waiting. */
  close(bye = true) { if (this.closed) return; if (bye) this.send({ t: 'bye' }); this.closed = true; clearInterval(this.timer); clearInterval(this.seeker); this.open = false; const all = [this.ctl, this.fast], p = this.peer; setTimeout(() => { try { for (const c of all) c?.close(); p?.destroy(); } catch { /* already gone */ } }, bye ? 300 : 0); }
}
