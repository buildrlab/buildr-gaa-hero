// Everything saved on one phone, locked and cut into pieces small enough for the free message servers, and put together again on another. Only somebody with the whole code can open it: the first four letters say where to meet, and the other eight are the key.
const AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PIECE = 6000, enc = new TextEncoder();
export const newCode = () => { let c = ''; while (c.length < 12) for (const x of crypto.getRandomValues(new Uint8Array(16))) if (x < 248 && c.length < 12) c += AB[x % 31]; return c; };
export const showCode = (c: string) => c.replace(/(.{4})(?=.)/g, '$1 ');
/** The code in whatever was typed or pasted, or nothing. */
export const moveCode = (t: string) => { const c = (/#move=([^&\s]+)/i.exec(t)?.[1] ?? t).toUpperCase().replace(/[\s-]+/g, ''); return /^[A-HJKMNP-Z2-9]{12}$/.test(c) ? c : ''; };
export const meetAt = (code: string) => `MOVE${code.slice(0, 4)}`;
const keyOf = async (code: string, salt: Uint8Array<ArrayBuffer>) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 300000 }, await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const through = async (b: Uint8Array<ArrayBuffer>, s: GenericTransformStream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
const to64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, from64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export async function wrap(text: string, code: string): Promise<string[]> {
  const small = typeof CompressionStream !== 'undefined', body = small ? await through(enc.encode(text), new CompressionStream('gzip')) : enc.encode(text), salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), shut = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(code, salt), body)), all = new Uint8Array(29 + shut.length); all[0] = +small; all.set(salt, 1); all.set(iv, 17); all.set(shut, 29);
  const s = to64(all), out: string[] = []; for (let i = 0; i < s.length; i += PIECE) out.push(s.slice(i, i + PIECE)); return out;
}
/** The text again, or null if the code is wrong or a piece is spoilt. */
export async function unwrap(pieces: string[], code: string): Promise<string | null> {
  try { const all = from64(pieces.join('')), body = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(17, 29) }, await keyOf(code, all.slice(1, 17)), all.slice(29))); return new TextDecoder().decode(all[0] ? await through(body, new DecompressionStream('gzip')) : body); } catch { return null; }
}
