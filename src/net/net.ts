// Playing a friend online, free: the two browsers talk directly (WebRTC). A public PeerJS server only introduces them.
import Peer, { type DataConnection } from 'peerjs';
export type NetMsg = { t: string; [k: string]: unknown };
/** Raise this whenever a frame or a message changes, so that an old copy of the page is not matched with a new one. */
export const VERSION = 4;
const PRE = 'gaa-hero-2026-', AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const opts = () => { const h = new URLSearchParams(location.search).get('broker'); const iceServers = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]; if (h) { const [host, port] = h.split(':'); return { host, port: +port, path: '/', secure: false, config: { iceServers: [] } }; } return { config: { iceServers } }; };
export class Net {
  peer: Peer | null = null; ctl: DataConnection | null = null; fast: DataConnection | null = null; code = ''; host = false; rtt = 0; onMsg: (m: NetMsg) => void = () => {}; onFrame: (b: ArrayBuffer) => void = () => {}; onOpen: () => void = () => {}; onClose: (why: string) => void = () => {}; open = false; last = 0; timer = 0; closed = false; sent = 0;
  create(): Promise<string> { this.host = true; return new Promise((ok, no) => { let tries = 0; const go = () => { this.code = Array.from(crypto.getRandomValues(new Uint8Array(5)), x => AB[x % AB.length]).join(''); const p = this.peer = new Peer(PRE + this.code, opts()); p.on('open', () => ok(this.code)); p.on('error', e => { if ((e as { type?: string }).type === 'unavailable-id' && tries++ < 4) { p.destroy(); go(); } else if (!this.open) no(e); }); p.on('connection', c => this.take(c)); }; go(); }); }
  join(code: string): Promise<void> { this.code = code.toUpperCase().replace(/[^A-Z0-9]/g, ''); return new Promise((ok, no) => { const p = this.peer = new Peer(opts()); const t = setTimeout(() => no(new Error('timeout')), 20000); p.on('error', e => { clearTimeout(t); no(e); }); p.on('open', () => { this.onOpenOnce = () => { clearTimeout(t); ok(); }; this.take(p.connect(PRE + this.code, { label: 'ctl', reliable: true })); this.take(p.connect(PRE + this.code, { label: 'fast', reliable: false, serialization: 'raw' })); }); }); }
  private onOpenOnce: () => void = () => {};
  private take(c: DataConnection) { const fast = c.label === 'fast'; if (this.host && (fast ? this.fast?.open : this.ctl?.open)) { c.on('open', () => { c.close(); }); return; } if (fast) this.fast = c; else this.ctl = c;
    c.on('open', () => { if (this.ctl?.open && this.fast?.open && !this.open) { this.open = true; this.last = performance.now(); this.timer = window.setInterval(() => { this.send({ t: 'ping', at: performance.now() }); if (performance.now() - this.last > 12000) this.drop('The connection went quiet.'); }, 1000); this.onOpenOnce(); this.onOpen(); } });
    c.on('data', d => { this.last = performance.now(); if (fast) { if (d instanceof ArrayBuffer) this.onFrame(d); else if (ArrayBuffer.isView(d)) this.onFrame((d.buffer as ArrayBuffer).slice(d.byteOffset, d.byteOffset + d.byteLength)); return; } const m = d as NetMsg; if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; if (m.t === 'ping') this.send({ t: 'pong', at: m.at }); else if (m.t === 'pong') this.rtt = this.rtt ? this.rtt * .8 + (performance.now() - Number(m.at)) * .2 : performance.now() - Number(m.at); else this.onMsg(m); });
    c.on('close', () => this.drop('Your friend left the match.')); c.on('error', () => this.drop('The connection failed.')); }
  private drop(why: string) { if (this.closed) return; const was = this.open; this.close(); if (was) this.onClose(why); }
  send(m: NetMsg) { if (this.ctl?.open) try { void this.ctl.send(m); } catch { /* closing */ } }
  frame(b: ArrayBuffer) { const c = this.fast; if (!c?.open) return; const dc = c.dataChannel; if (dc && dc.bufferedAmount > 60000) return; try { void c.send(b); this.sent++; } catch { /* closing */ } }
  close() { this.closed = true; clearInterval(this.timer); this.open = false; try { this.ctl?.close(); this.fast?.close(); this.peer?.destroy(); } catch { /* already gone */ } }
}
