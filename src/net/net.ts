// Playing a friend online, free. Two roads run side by side: straight from one browser to the other (WebRTC, introduced by a public PeerJS server), and through free public message servers (relay.ts) for the many networks that allow no direct line. Whatever works first starts the match, the direct one is used whenever it is there, and if one drops the other carries on.
import Peer, { type DataConnection } from 'peerjs';
import { Relay } from './relay';
export type NetMsg = { t: string; [k: string]: unknown };
/** Raise this whenever a frame or a message changes, so that an old copy of the page is not matched with a new one. */
export const VERSION = 57;
const PRE = 'gaa-hero-2026-', AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', ASK = () => new URLSearchParams(location.search);
/** Run by three different organisations, so that one of them being down doesn't matter. */
const RELAYS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
/** Passes on ten messages a second from each of us and drops the rest without a word (measured 27 December 2026), so it is the last resort, and gets fewer. */
const MEAN = /emqx/;
const opts = () => { const h = ASK().get('broker'); const iceServers = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]; if (h) { const [host, port] = h.split(':'); return { host, port: +port, path: '/', secure: false, config: { iceServers: [] } }; } return { config: { iceServers } }; };
export const relays = () => { const q = ASK(), r = q.get('relay'); return q.get('road') === 'direct' ? [] : r ? r.split(',').map(x => 'ws://' + x) : q.get('broker') ? [] : RELAYS; }, direct = () => ASK().get('road') !== 'relay';
/** How long to look for a friend who isn't there yet, or whose connection has dropped. */
const PATIENCE = 90000;
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), x => (x % 36).toString(36)).join('');
let spare = ''; /** Tells the friend who was here from a stranger with the same code, also after they load the page again. */
const mark = () => { try { let k = sessionStorage.getItem('gaa-hero-me') ?? ''; if (!/^[a-z0-9]{10}$/.test(k)) sessionStorage.setItem('gaa-hero-me', k = rid()); return k; } catch { return spare ||= rid(); } };
const enc = new TextEncoder(), dec = new TextDecoder();
export const hash = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))), x => x.toString(16).padStart(2, '0')).join('').slice(0, 24);

/** The code in whatever a person typed or pasted: the bare code, or the link their friend sent. */
export const codeIn = (t: string) => (/[?&]join=([^&#\s]+)/i.exec(t)?.[1] ?? t).toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Notices a server that drops messages. A line that has only stalled delivers in the end, so something counts as lost when it is still missing three reports later. */
export class Tally {
  private before = 0; private miss: number[] = []; private known = 0;
  /** The friend says how many have arrived, once a second. True when more have really been lost since the last time. */
  report(sent: number, got: number): boolean { this.miss.push(this.before - got); this.before = sent; if (this.miss.length > 3) this.miss.shift(); if (this.miss.length < 3) return false; const lost = Math.min(...this.miss); if (lost - this.known < 4) return false; this.known = lost; this.miss = []; return true; }
}
const fresh = (gap: number, bad = 0) => ({ gap, bad, sent: 0, got: 0, at: 0, asked: 0, tally: new Tally() });

/** One road to the friend. */
interface Road { name: string; direct: boolean; /** Both ends have said hello on it. */ open: boolean; last: number; /** There and back, in milliseconds; 0 until measured. */ rtt: number; /** Whoever is at the other end. */ who: string; /** Milliseconds between pictures of the match, or between the buttons held: more on a road that drops some. */ gap: number; /** How often it was caught dropping them. */ bad: number; sent: number; got: number; tally: Tally; at: number; asked: number; msg(m: NetMsg): boolean; frame(b: ArrayBuffer): boolean; shut(): void }

export class Net {
  /** How long to look for somebody who isn't there yet. */ patience = PATIENCE;
  peer: Peer | null = null; code = ''; host = false; rtt = 0; onMsg: (m: NetMsg) => void = () => {}; onFrame: (b: ArrayBuffer) => void = () => {}; onOpen: () => void = () => {}; /** It is over: the friend left, or never came back. */ onClose: (why: string) => void = () => {}; /** Every road has dropped, and we are looking for each other. */ onAway: () => void = () => {}; onBack: () => void = () => {}; /** Nobody is at that code yet, and we keep trying. */ onWait: () => void = () => {}; open = false; away = 0; closed = false; sent = 0;
  readonly me = mark(); /** The friend we are playing. */ friend = ''; roads: Road[] = []; private relays: Relay[] = []; private topic = ''; private timer = 0; private since = 0; private told = false; private dialled = -1e9; private heard = 0; /** Something out there has answered, so this device is online. */ private online = false; private joined: () => void = () => {}; private failed: (e: Error) => void = () => {};
  // every message that matters is numbered, and sent again until the friend has it, whichever road it took
  private life = rid(); private theirLife = ''; private outN = 0; private inN = 0; private out: { n: number; m: NetMsg; at: number }[] = []; private early = new Map<number, NetMsg>();

  // ---------- meeting
  /** With a code of its own, or one that both know already. */
  create(code = ''): Promise<string> {
    this.host = true; this.code = code || Array.from(crypto.getRandomValues(new Uint8Array(5)), x => AB[x % AB.length]).join('');
    return new Promise((ok, no) => { let up = false; const t = setTimeout(() => { if (!up) no(new Error('timeout')); }, 15000), ready = () => { if (up || this.closed) return; up = true; clearTimeout(t); ok(this.code); }; if (direct()) this.serve(ready); void this.tune(ready); this.watch(); });
  }
  join(code: string): Promise<void> {
    this.code = codeIn(code); this.since = performance.now();
    return new Promise((ok, no) => { this.joined = ok; this.failed = no; if (direct()) this.call(); void this.tune(() => { this.online = true; this.hail(); }); this.watch(); });
  }
  private serve(ready: () => void = () => {}) { const p = this.peer = new Peer(PRE + this.code, opts()); p.on('open', ready); p.on('connection', c => this.wire(c)); p.on('error', () => {}); this.keep(p); }
  private call() { const p = this.peer = new Peer(opts()); this.keep(p); p.on('open', () => { this.online = true; this.dial(); }); p.on('error', () => {}); }
  /** The server that introduces us may drop the line in the middle of a match. Stay on its books, or nobody could come back. */
  private keep(p: Peer) { p.on('disconnected', () => { setTimeout(() => { if (!this.closed && this.peer === p && p.disconnected && !p.destroyed) p.reconnect(); }, 2000); }); }
  private async tune(up: () => void) {
    this.topic = 'gaa-hero/1/' + await hash(PRE + this.code); if (this.closed) return; const mine = this.host ? `${this.topic}/h` : `${this.topic}/${this.me}`;
    this.relays = relays().map((url, i) => { const r: Relay = new Relay(url, [mine], (_t, b) => this.wave(r, i, b), up); return r; });
  }
  /** The page has been asleep, most likely while its owner sent the link. Its lines are probably dead without knowing it, so take new ones at once. */
  woke() { if (this.closed) return; for (const r of this.relays) if (!this.roads.some(x => x.name === r.url && x.open && performance.now() - x.last < 2500)) r.fresh(); const p = this.peer; if (!p || p.destroyed || this.open || this.away) return; if (!p.disconnected) { if (!p.open) return; p.disconnect(); } p.reconnect(); }

  // ---------- the direct road
  private dial() {
    const p = this.peer; if (!p || p.destroyed || !p.open || this.closed) return; this.dialled = performance.now(); for (const r of this.roads.filter(r => r.direct)) this.drop(r); const metadata = { k: this.me };
    const a = p.connect(PRE + this.code, { label: 'ctl', reliable: true, metadata }), b = p.connect(PRE + this.code, { label: 'fast', reliable: false, serialization: 'raw', metadata }); if (a) this.wire(a); if (b) this.wire(b);
  }
  private pairs = new Map<string, { ctl?: DataConnection; fast?: DataConnection; road?: Road }>();
  private wire(c: DataConnection) {
    const who = this.host ? String((c.metadata as { k?: string } | undefined)?.k ?? 'x') : 'host', fast = c.label === 'fast'; let P = this.pairs.get(who); if (!P || (fast ? P.fast : P.ctl)) { if (P?.road) this.drop(P.road); this.pairs.set(who, P = {}); } if (fast) P.fast = c; else P.ctl = c; const Q = P;
    c.on('open', () => { if (Q.road || !Q.ctl?.open || !Q.fast?.open || this.closed) return; const ctl = Q.ctl, quick = Q.fast;
      const R: Road = Q.road = { name: 'direct', direct: true, open: false, last: performance.now(), rtt: 0, who: this.host ? who : '', ...fresh(25), msg: m => { if (!ctl.open) return false; try { void ctl.send(m); return true; } catch { return false; } }, frame: b => { if (!quick.open) return false; const d = quick.dataChannel; if (d && d.bufferedAmount > 60000) return true; try { void quick.send(b); return true; } catch { return false; } }, shut: () => { try { ctl.close(); quick.close(); } catch { /* already gone */ } } }; this.roads.push(R); if (!this.host) R.msg({ t: 'hi', k: this.me, s: this.life }); });
    c.on('data', d => { const R = Q.road; if (!R) return; if (fast) { if (d instanceof ArrayBuffer) this.pic(R, d); else if (ArrayBuffer.isView(d)) this.pic(R, (d.buffer as ArrayBuffer).slice(d.byteOffset, d.byteOffset + d.byteLength)); } else this.hear(R, d as NetMsg); });
    const gone = () => { if (Q.road) this.drop(Q.road); if (this.pairs.get(who) === Q) this.pairs.delete(who); }; c.on('close', gone); c.on('error', gone);
  }

  // ---------- the road through a relay. Each packet says what it is (0 a message, 1 a picture of the match) and who sent it
  private bundle(kind: number, body: Uint8Array) { const b = new Uint8Array(11 + body.length); b[0] = kind; b.set(enc.encode(this.me), 1); b.set(body, 11); return b; }
  private via(r: Relay, who: string): Road {
    const to = `${this.topic}/${this.host ? who : 'h'}`; 
    const R: Road = { name: r.url, direct: false, open: false, last: performance.now(), rtt: 0, who, ...fresh(MEAN.test(r.url) ? 150 : 62 /* every second picture is plenty, and kind to a free server */, +MEAN.test(r.url)), msg: m => r.send(to, this.bundle(0, enc.encode(JSON.stringify(m))), 400000), frame: b => { if (!r.up) return false; const now = performance.now(); if (now - R.at < R.gap - 6) return true; const p = new Uint8Array(4 + b.byteLength); new DataView(p.buffer).setUint32(0, R.got); p.set(new Uint8Array(b), 4); if (r.send(to, this.bundle(1, p), 24000)) { R.at = now; R.sent++; } return true; }, shut: () => {} }; this.roads.push(R); return R;
  }
  /** Knocking on every relay where the friend hasn't answered yet. */
  private hail() { for (const R of this.roads) if (R.direct && !R.open) R.msg({ t: 'hi', k: this.me, s: this.life }); for (const r of this.relays) if (r.up) { let R = this.roads.find(x => x.name === r.url); if (R?.open) continue; R ??= this.via(r, this.friend); R.msg({ t: 'hi', k: this.me, s: this.life }); } }
  private wave(r: Relay, _i: number, b: Uint8Array) {
    if (b.length < 12 || this.closed) return; const who = dec.decode(b.subarray(1, 11)); if (!/^[a-z0-9]{10}$/.test(who)) return; let R = this.roads.find(x => x.name === r.url && (x.who === who || !this.host && !x.who)); if (!R) { if (!this.host || b[0] !== 0) return; R = this.via(r, who); } R.who ||= who;
    if (b[0] === 1) { if (b.length < 16) return; if (R.open) this.arrived(R, new DataView(b.buffer, b.byteOffset + 11, 4).getUint32(0)); this.pic(R, b.slice(15).buffer as ArrayBuffer); } else { let m: unknown; try { m = JSON.parse(dec.decode(b.subarray(11))); } catch { return; } this.hear(R, m as NetMsg); }
  }

  // ---------- listening
  /** The friend's count of what has come. It rides on every picture and every look at the buttons, because a server that drops messages could drop a report sent by itself every time. */
  private arrived(R: Road, got: number) { const now = performance.now(); if (R.direct || now - R.asked < 950) return; R.asked = now; if (R.tally.report(R.sent, got)) { R.gap = Math.min(170, R.gap * 1.6); R.bad++; } }
  private pic(R: Road, b: ArrayBuffer) { if (!R.open) return; R.got++; R.last = this.heard = performance.now(); this.onFrame(b); }
  private hear(R: Road, m: NetMsg) {
    if (this.closed || !m || typeof m !== 'object' || typeof m.t !== 'string') return; const now = performance.now();
    if (m.t === 'hi') { if (!this.host) return; const k = String(m.k), taken = this.friend && this.friend !== k && this.open /* while they are away, whoever comes with the code is let in: it may be them in a new tab */; if (taken) { R.msg({ t: 'full' }); if (!R.direct) this.roads = this.roads.filter(x => x !== R); return; } this.friend = R.who = k; this.meet(String(m.s)); R.msg({ t: 'yo', k: this.me, s: this.life }); return this.opened(R); }
    if (m.t === 'yo') { if (this.host) return; this.friend = R.who = String(m.k); this.meet(String(m.s)); return this.opened(R); }
    if (m.t === 'full') { if (!this.host && !this.open && !this.away) this.fail('full'); return; }
    if (R.direct && !R.open && m.t === 'ping' && m.a === undefined) { R.msg({ t: 'lobby', v: VERSION }); return; } /* a copy of the game from before the relays: tell it so in words it knows */
    if (!R.open || this.host && R.who !== this.friend) { if (this.host && R.who === this.friend && m.t !== 'bye') R.msg({ t: 'who' }); return; } R.last = this.heard = now;
    if (typeof m.a === 'number') { const a = m.a; this.out = this.out.filter(o => o.n > a); }
    if (m.t === 'in') R.got++; if (typeof m.g === 'number') this.arrived(R, m.g);
    if (m.t === 'ping') R.msg({ t: 'pong', at: m.at, a: this.inN }); else if (m.t === 'pong') { const d = now - Number(m.at); if (d >= 0 && d < 60000) R.rtt = R.rtt ? R.rtt * .75 + d * .25 : d; const b = this.best(); if (b) this.rtt = b.rtt; } else if (m.t === 'ack') { /* noted above */ } else if (m.t === 'who') { /* they lost touch with us, and we never noticed */ R.open = false; if (!this.roads.some(x => x.open)) this.gone(); this.hail(); }
    else if (m.t === 'bye') this.finish('Your friend left the match.'); else if (m.t === 'gone') { for (const r of this.roads) r.open = false; this.gone(); }
    else if (m.t === '~') { const n = Number(m.n); if (n > this.inN) this.early.set(n, m.m as NetMsg); for (let x; !this.closed && (x = this.early.get(this.inN + 1)); ) { this.early.delete(++this.inN); if (x && typeof x.t === 'string') this.onMsg(x); } R.msg({ t: 'ack', a: this.inN }); }
    else this.onMsg(m);
  }
  /** A friend who has loaded the page again counts from one again, and so must we. */
  private meet(life: string) { if (life === this.theirLife) return; const again = this.theirLife !== ''; this.theirLife = life; this.inN = 0; this.early.clear(); for (const r of this.roads) Object.assign(r, { sent: 0, got: 0, tally: new Tally() }); if (again) { this.life = rid(); this.outN = 0; this.out = []; if (this.open) this.gone(); } }
  private opened(R: Road) { const was = R.open; R.open = true; R.last = this.heard = performance.now(); if (was || this.open || this.closed) return; this.open = true; for (const o of this.out) o.at = 0; if (this.away) { this.away = 0; this.onBack(); } else if (!this.told) { this.told = true; this.joined(); this.onOpen(); } }

  // ---------- keeping it going
  /** The road to use now: the direct one if it is alive, or else the quickest relay. It keeps to the one it is on unless another is clearly better, so that pictures don't overtake each other. */
  private best(): Road | null { const now = performance.now(); let b: Road | null = null; const cost = (r: Road) => { const quiet = now - r.last; return (quiet > 1400 + r.rtt /* each is asked once a second */ ? 1e6 + quiet : r.direct ? 0 : 1000 + (r.rtt || 400) + Math.min(4, r.bad) * 500) - (r === this.on ? 35 : 0); }; for (const r of this.roads) if (r.open && (!b || cost(r) < cost(b))) b = r; return this.on = b; } private on: Road | null = null;
  /** Whether the match is going through a relay, which is a little slower. */
  get relayed() { const b = this.best(); return !!b && !b.direct; }
  /** Seconds between two reports of the buttons held. */ get beat() { const b = this.best(); return Math.max(25, b?.gap ?? 25) / 1000; }
  private slept = 0; private nap = () => { if (document.hidden) this.slept = Date.now(); else if (this.slept && Date.now() - this.slept > 3000) this.woke(); };
  private watch() { if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.nap); clearInterval(this.timer); let n = 0; this.timer = window.setInterval(() => { n++; this.tend(n); }, 500); }
  private tended = 0;
  private tend(n: number) {
    if (this.closed) return; const now = performance.now(), busy = this.tended ? now - this.tended - 500 : 0; this.tended = now; if (busy > 1000) { for (const r of this.roads) r.last = Math.min(now, r.last + busy); return; /* this phone was busy, with loading a ground for example, and what the friend sent meanwhile is still waiting to be read: that is not silence */ }
    if (this.open) { if (n % 2 === 0) for (const r of this.roads) if (r.open) r.msg({ t: 'ping', at: now, a: this.inN, g: r.got }); for (const r of [...this.roads]) if (r.open && now - r.last > 9000) { if (r.direct) this.drop(r); else r.open = false; } if (!this.roads.some(r => r.open)) return this.gone(); const b = this.best(); if (b) for (const o of this.out) if (now - o.at > 1300 + this.rtt) { o.at = now; b.msg({ t: '~', n: o.n, m: o.m, a: this.inN }); } }
    else if (this.away) { if (now - this.away > PATIENCE) return this.finish('The connection was lost.'); }
    else if (!this.host) { const t = now - this.since; if (t > this.patience) return this.fail(this.online ? 'peer-unavailable' : 'timeout'); if (t > 20000 && !this.online) return this.fail('timeout'); if (t > 4000 && this.online && n % 4 === 0) this.onWait(); }
    if (!this.host && n % 3 === 0) { this.hail(); /* a second road is worth having even when the first one works */ if (direct() && !this.roads.some(r => r.direct && r.open) && now - this.dialled > (this.open ? 25000 : 6000)) this.redial(); } else if (this.host && this.away && direct() && n % 3 === 0) this.redial();
  }
  private redial() { const p = this.peer; if (!p || p.destroyed) { this.dialled = performance.now(); if (this.host) this.serve(); else this.call(); } else if (p.disconnected) p.reconnect(); else if (!this.host && p.open) this.dial(); }
  private drop(R: Road) { this.roads = this.roads.filter(r => r !== R); R.open = false; for (const [k, P] of this.pairs) if (P.road === R) this.pairs.delete(k); R.shut(); if (this.open && !this.roads.some(r => r.open)) this.gone(); }
  /** Every road is gone without a goodbye. Whoever joined keeps knocking, and whoever has the code keeps listening. */
  private gone() { if (this.closed || !this.open) return; this.open = false; this.away = performance.now(); for (const r of this.roads) r.open = false; this.onAway(); }
  /** The page is closing or loading again. Say so, or the friend plays on for nine seconds against nobody. They wait as for any break, since a page that loads again comes straight back. */
  slip() { if (this.open) { this.all({ t: 'gone' }); this.gone(); } }
  private fail(type: string) { if (this.closed) return; this.close(false); this.failed(Object.assign(new Error(type), { type })); }
  private finish(why: string) { if (this.closed) return; this.close(false); this.onClose(why); }
  private all(m: NetMsg) { for (const r of this.roads) if (r.open) r.msg(m); }

  // ---------- speaking
  /** The buttons somebody is holding go out many times a second, and a lost one is made good by the next. Everything else has to arrive. */
  send(m: NetMsg) { if (this.closed) return; const b = this.open ? this.best() : null; if (m.t === 'in') { if (b) for (const r of [b, this.second(b)]) if (r?.msg(r.direct ? m : { ...m, g: r.got })) r.sent++; return; } const o = { n: ++this.outN, m, at: b ? performance.now() : 0 }; this.out.push(o); if (this.out.length > 200) this.out.shift(); b?.msg({ t: '~', n: o.n, m, a: this.inN }); }
  /** While a match is on, the friend is heard many times a second. Half a second of silence means that the road may be gone, so everything goes by a second one too until that is known. */
  private second(r: Road): Road | null { const now = performance.now(); if (now - r.last < 450) return null; let b: Road | null = null; for (const x of this.roads) if (x !== r && x.open && now - x.last < 1400 + x.rtt && (!b || x.rtt < b.rtt)) b = x; return b; }
  frame(b: ArrayBuffer) { const r = this.open ? this.best() : null; if (r?.frame(b)) this.sent++; if (r) this.second(r)?.frame(b); }
  /** For good. Says goodbye first, so that the friend isn't left waiting. */
  close(bye = true) { if (this.closed) return; if (bye) this.all({ t: 'bye' }); this.closed = true; if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.nap); clearInterval(this.timer); this.open = false; const p = this.peer, roads = this.roads, lines = this.relays; setTimeout(() => { try { for (const r of roads) r.shut(); for (const r of lines) r.close(); p?.destroy(); } catch { /* already gone */ } }, bye ? 300 : 0); }
}
