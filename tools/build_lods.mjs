// Adds two simplified index lists to people.bin so that far players cost less to draw.
import fs from 'fs'; import { MeshoptSimplifier as S } from 'meshoptimizer';
const dir = process.argv[2]; const head = JSON.parse(fs.readFileSync(dir + '/people.json')); let buf = fs.readFileSync(dir + '/people.bin'); await S.ready;
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length); const a = head.arrays;
const pos = Float32Array.from(new Int16Array(ab, a.pos[0], a.pos[1]), x => x / 16000), tri = Uint32Array.from(new Uint16Array(ab, a.tri[0], a.tri[1])), reg = new Uint8Array(ab, a.region[0], a.region[1]), uv = new Float32Array(ab, a.uv[0], a.uv[1]), nor = new Int8Array(ab, a.nor[0], a.nor[1]);
const at = new Float32Array(head.nv * 5); for (let i = 0; i < head.nv; i++) { at[i * 5] = uv[i * 2]; at[i * 5 + 1] = uv[i * 2 + 1]; for (let k = 0; k < 3; k++) at[i * 5 + 2 + k] = nor[i * 3 + k] / 127; }
head.lods = {};
for (const [name, ratio, err] of [['l1', .30, .02], ['l2', .10, .05]]) {
  // simplify region by region: the face needs fewer triangles than it has, the kit keeps its shape
  const out = []; for (let r = 0; r < 6; r++) { const t = []; for (let i = 0; i < tri.length; i += 3) if (reg[tri[i]] === r) t.push(tri[i], tri[i + 1], tri[i + 2]);
    if (r === 5 && name === 'l2') continue; const k = r === 0 ? ratio * .72 : Math.min(1, ratio * 2.6); const target = Math.floor(t.length * k / 3) * 3;
    const [ix] = S.simplifyWithAttributes(new Uint32Array(t), pos, 3, at, 5, [.2, .2, .1, .1, .1], null, target, err, []); out.push(...ix); }
  while (buf.length % 4) buf = Buffer.concat([buf, Buffer.alloc(1)]); const b = Buffer.from(Uint16Array.from(out).buffer); head.lods[name] = [buf.length, out.length, 'uint16']; buf = Buffer.concat([buf, b]); console.log(name, out.length / 3);
}
fs.writeFileSync(dir + '/people.bin', buf); fs.writeFileSync(dir + '/people.json', JSON.stringify(head)); console.log('bytes', buf.length);
