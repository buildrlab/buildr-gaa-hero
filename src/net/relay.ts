// A second road between two friends, for the many networks that won't let two devices talk directly. Both open an ordinary secure web connection to a free public message server (MQTT), and it passes on what each says.
const enc = new TextEncoder(), dec = new TextDecoder();
const text = (s: string) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const packet = (head: number, body: Uint8Array | number[]) => { const L: number[] = []; let n = body.length; do { L.push(n % 128 | (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n); const out = new Uint8Array(1 + L.length + body.length); out[0] = head; out.set(L, 1); out.set(body, 1 + L.length); return out; };

/** As much of MQTT 3.1.1 as two friends need: sign in, listen to a few topics, and send. It signs in again by itself whenever the line drops. */
export class Relay {
  up = false; /** When anything last came from the server. */ heard = 0; private ws: WebSocket | null = null; private buf = new Uint8Array(0); private shut = false; private pinger = 0; private again = 0; private tries = 0; private id = 1;
  constructor(readonly url: string, private topics: string[], private onData: (topic: string, b: Uint8Array) => void, private onUp: () => void = () => {}) { this.open(); }
  private open() {
    if (this.shut) return; let w: WebSocket; try { w = new WebSocket(this.url, 'mqtt'); } catch { return; } this.ws = w; w.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0); const slow = window.setTimeout(() => { if (this.ws === w && !this.up) w.close(); }, 9000);
    w.onopen = () => { const me = 'gh' + Array.from(crypto.getRandomValues(new Uint8Array(8)), x => (x % 36).toString(36)).join(''); w.send(packet(0x10, [...text('MQTT'), 4, 2, 0, 50, ...text(me)])); };
    w.onmessage = e => { if (this.ws === w) { this.heard = performance.now(); this.read(new Uint8Array(e.data as ArrayBuffer)); } };
    w.onclose = () => { clearTimeout(slow); if (this.ws !== w) return; this.ws = null; this.up = false; clearInterval(this.pinger); if (!this.shut) this.again = window.setTimeout(() => this.open(), Math.min(6000, 500 * 2 ** this.tries++)); };
  }
  private read(b: Uint8Array) {
    const all = new Uint8Array(this.buf.length + b.length); all.set(this.buf); all.set(b, this.buf.length); let o = 0;
    for (;;) { let n = 0, k = 1, i = o + 1, more = true; while (more && i < all.length && k <= 2097152) { n += (all[i] & 127) * k; k *= 128; more = all[i++] > 127; } if (more || i + n > all.length) break; this.take(all[o], all.subarray(i, i + n)); o = i + n; }
    this.buf = all.slice(o);
  }
  private take(head: number, b: Uint8Array) {
    const kind = head >> 4;
    if (kind === 2) { if (b[1] !== 0) { this.ws?.close(); return; } this.ws?.send(packet(0x82, [this.id >> 8, this.id++ & 255, ...this.topics.flatMap(t => [...text(t), 0])])); clearInterval(this.pinger); this.pinger = window.setInterval(() => { if (performance.now() - this.heard > 50000) this.ws?.close(); else if (this.ws?.readyState === 1) this.ws.send(new Uint8Array([0xc0, 0])); }, 20000); }
    else if (kind === 9) { this.up = true; this.tries = 0; this.onUp(); }
    else if (kind === 3) { const n = b[0] << 8 | b[1], q = head >> 1 & 3; this.onData(dec.decode(b.subarray(2, 2 + n)), b.slice(2 + n + (q ? 2 : 0))); }
  }
  /** False when it could not go: the line is down, or so far behind that this would only arrive late. */
  send(topic: string, body: Uint8Array, late = 60000) { const w = this.ws; if (!this.up || !w || w.readyState !== 1 || w.bufferedAmount > late) return false; const t = text(topic), p = new Uint8Array(t.length + body.length); p.set(t); p.set(body, t.length); w.send(packet(0x30, p)); return true; }
  /** A phone that has been asleep holds a line that is dead without knowing it. Take a new one at once. */
  fresh() { if (this.shut) return; clearTimeout(this.again); this.tries = 0; const w = this.ws; this.ws = null; this.up = false; clearInterval(this.pinger); try { w?.close(); } catch { /* already gone */ } this.open(); }
  close() { this.shut = true; clearTimeout(this.again); clearInterval(this.pinger); const w = this.ws; this.ws = null; this.up = false; try { w?.close(); } catch { /* already gone */ } }
}
