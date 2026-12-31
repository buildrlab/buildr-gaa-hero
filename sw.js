// Lets the installed game open and play without a connection. The newest version always wins while there is one: the copy kept here is only for when there isn't.
const KEEP = 'gaa-hero-1', bare = u => u.origin + u.pathname;
addEventListener('install', e => { skipWaiting(); e.waitUntil((async () => { const u = new URL('./', location.href); if (!(await kept(u))) { const r = await fetch(u); if (r.ok) await keep(u, r); } const look = await kept(u); if (look) for (const n of new Set((await look.text()).match(/look\/[\w.-]+\?v=\w+/g))) { const w = new URL(n.includes('.bin?') ? n.replace('.bin?', '.bin.gz?') : n, location.href), old = await kept(w); if (old && old.headers.get('x-from') === w.href) continue; const r = await fetch(w); if (r.ok) await keep(w, r); } })().catch(() => { /* the next visit keeps it */ })); });
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('gaa-hero-') && k !== KEEP) await caches.delete(k); await clients.claim(); })()));
/** Kept under its plain address, with the whole address beside it, so that a new recording takes the place of the old one. */
async function keep(u, r) { const c = await caches.open(KEEP), h = new Headers(r.headers); h.set('x-from', u.href); await c.put(bare(u), new Response(await r.blob(), { status: 200, headers: h })); }
const kept = async u => (await caches.open(KEEP)).match(bare(u));
/** Some recordings are asked for a piece at a time. */
async function piece(r, range) { const m = /bytes=(\d+)-(\d*)/.exec(range), b = await r.blob(); if (!m) return new Response(b); const from = +m[1], to = m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1; return new Response(b.slice(from, to + 1), { status: 206, headers: { 'Content-Range': `bytes ${from}-${to}/${b.size}`, 'Content-Length': String(to + 1 - from) } }); }
addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || q.cache === 'only-if-cached') return; const range = q.headers.get('range'), fresh = q.mode === 'navigate' || u.pathname.endsWith('.json') || u.pathname.endsWith('.webmanifest');
  e.respondWith((async () => {
    const old = await kept(u); if (old && !fresh && old.headers.get('x-from') === u.href) return range ? piece(old, range) : old; // the same recording as before
    try { const r = await fetch(q); if (r.status === 200 && !range) e.waitUntil(keep(u, r.clone()).catch(() => { /* no room: it still plays online */ })); return r; } catch (x) { if (old) return range ? piece(old, range) : old; throw x; }
  })());
});
