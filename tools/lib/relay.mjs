// A tiny message server (MQTT over a web socket) for tests, so that nothing leaves this computer. relay(port) starts it; .stop() drops everybody and refuses new callers, .start() lets them back.
import { WebSocketServer } from 'ws';
export function relay(port) {
  let S = null, passed = 0; const all = new Set();
  const start = () => { S = new WebSocketServer({ port, host: '127.0.0.1', handleProtocols: () => 'mqtt' }); S.on('connection', w => { const me = { w, topics: [] }; all.add(me); let buf = Buffer.alloc(0); w.on('close', () => all.delete(me)); w.on('error', () => {});
    w.on('message', d => { buf = Buffer.concat([buf, d]); for (;;) { let n = 0, k = 1, i = 1, more = true; while (more && i < buf.length) { n += (buf[i] & 127) * k; k *= 128; more = buf[i++] > 127; } if (more || i + n > buf.length) break; const kind = buf[0] >> 4, b = buf.subarray(i, i + n), whole = Buffer.from(buf.subarray(0, i + n)); buf = buf.subarray(i + n);
      if (kind === 1) w.send(Buffer.from([0x20, 2, 0, 0])); else if (kind === 12) w.send(Buffer.from([0xd0, 0])); else if (kind === 8) { for (let o = 2; o < b.length; ) { const l = b.readUInt16BE(o); me.topics.push(b.subarray(o + 2, o + 2 + l).toString()); o += 3 + l; } w.send(Buffer.from([0x90, 3, b[0], b[1], 0])); } else if (kind === 3) { const t = b.subarray(2, 2 + b.readUInt16BE(0)).toString(); passed++; for (const q of all) if (q.topics.includes(t) && q.w.readyState === 1) q.w.send(whole); } } }); }); };
  start(); return { start, stop() { for (const q of all) q.w.terminate(); all.clear(); S.close(); }, get passed() { return passed; }, close() { this.stop(); } };
}
