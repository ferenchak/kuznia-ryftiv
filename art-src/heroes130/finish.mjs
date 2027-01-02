// node finish.mjs hero.glb out.glb : the last touches of paint by the card (v130).
// Pale cyan runes get their colour back and shine; magenta cloth goes down to the deep violet of the card; the dark steel loses its brown wash.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [, , src, out] = process.argv; await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), m = doc.getRoot().listMaterials()[0], tex = m.getBaseColorTexture();
const { data, info } = await sharp(tex.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info, glow = Buffer.alloc(w * h * 3);
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; let runes = 0;
// The finished file is quantized: a cube of -1 to 1 round the hero.
// Strixa's cloak has the violet lining of the card on its inner side (the feathers stay as a border), and the left knee its violet rune (ember=1: hot orange lines shine too; raw=: the file before calm.mjs; violet=1 looks for such runes everywhere; runes=a,b: how blue against red a rune must be; back=1.8 lifts the back, which Tripo paints almost black; own=0.8: not the parts painted here, below that line of the picture; plain=1 clears blue smears off the rear hip plates; tab=1 paints the inner side of a back tabard).
const opt = Object.fromEntries(process.argv.slice(4).map(a => a.split('='))), line = new Uint8Array(w * h), knee = new Uint8Array(w * h), plain = new Uint8Array(w * h), lift = new Uint8Array(w * h);
if (opt.lining || opt.raw) {
  const p = doc.getRoot().listMeshes()[0].listPrimitives()[0], P = p.getAttribute('POSITION'), T = p.getAttribute('TEXCOORD_0'), I = p.getIndices(), K = 2;
  for (let t = 0; t < I.getCount(); t += 3) {
    const q = [0, 1, 2].map(k => I.getScalar(t + k)), c = q.map(i => P.getElement(i, []).map((e, a) => (a === 1 ? e + 1 : e) / K)), u = q.map(i => { const e = T.getElement(i, []); return [e[0] * w, e[1] * h]; }); const [A, B, C] = c, n = [0, 1, 2].map(i => { const a = (i + 1) % 3, b = (i + 2) % 3; return (B[a] - A[a]) * (C[b] - A[b]) - (B[b] - A[b]) * (C[a] - A[a]); }), nz = n[2] / (Math.hypot(...n) || 1);
    const in1 = opt.lining && nz > 0.15 && c.every(e => e[2] < -0.018 && e[2] > -0.12 && e[1] > 0.27 && e[1] < 0.7 && Math.abs(e[0]) < 0.185), in2 = c.every(e => e[0] > 0.07 && e[0] < 0.17 && e[1] > 0.27 && e[1] < 0.37 && e[2] > 0.06); const in3 = opt.tab && nz > 0.2 && c.every(e => e[2] < -0.045 && e[1] > 0.25 && e[1] < 0.49 && Math.abs(e[0]) < 0.07); // the inner side of a back tabard
    const in4 = opt.plain && c.every(e => e[2] < 0.03 && e[1] > 0.42 && e[1] < 0.6), up = opt.back && !(opt.own && u.every(e => e[1] > +opt.own * h || e[0] > +opt.own * w)) ? 255 * S(0.2, -0.4, nz) : 0; if (!in1 && !in2 && !in3 && !in4 && !up) continue;
    const x0 = Math.floor(Math.min(...u.map(a => a[0]))), x1 = Math.ceil(Math.max(...u.map(a => a[0]))), y0 = Math.floor(Math.min(...u.map(a => a[1]))), y1 = Math.ceil(Math.max(...u.map(a => a[1]))), d = (u[1][1] - u[2][1]) * (u[0][0] - u[2][0]) + (u[2][0] - u[1][0]) * (u[0][1] - u[2][1]); if (Math.abs(d) < 1e-6) continue;
    for (let y = Math.max(0, y0); y < Math.min(h, y1 + 1); y++) for (let x = Math.max(0, x0); x < Math.min(w, x1 + 1); x++) { const a = ((u[1][1] - u[2][1]) * (x - u[2][0]) + (u[2][0] - u[1][0]) * (y - u[2][1])) / d, b = ((u[2][1] - u[0][1]) * (x - u[2][0]) + (u[0][0] - u[2][0]) * (y - u[2][1])) / d; if (a > -0.15 && b > -0.15 && a + b < 1.15) { const at = y * w + x; if (in1 || in3) line[at] = 1; else if (in2) knee[at] = 1; if (in4) plain[at] = 1; lift[at] = Math.max(lift[at], up); } }
  }
}
const raw = opt.raw && await sharp((await io.read(opt.raw)).getRoot().listMaterials()[0].getBaseColorTexture().getImage()).removeAlpha().raw().toBuffer();
for (let o = 0; o < data.length; o += 3) {
  let c = [data[o] / 255, data[o + 1] / 255, data[o + 2] / 255]; if (lift[o / 3]) { const k = 1 + (+opt.back - 1) * lift[o / 3] / 255; c = c.map(x => 1 - (1 - x) ** k); } const [r, g, b] = c, v = Math.max(r, g, b), lo = Math.min(r, g, b), s = v ? 1 - lo / v : 0;
  const [c0, c1] = (opt.runes ?? '0.05,0.16').split(',').map(Number), cy = (plain[o / 3] ? 0 : 1) * S(c0, c1, Math.min(g, b) - r) * S(0.34, 0.55, v), mg = S(0.12, 0.25, Math.min(r, b) - g) * S(0.35, 0.55, s);
  const st = S(0, 0.05, r - b) * (1 - S(0.3, 0.42, s)) * (1 - S(0.5, 0.7, v)) * 0.75, l = 0.3 * r + 0.55 * g + 0.15 * b; // brown wash on steel, never brass or feathers
  c = c.map((x, i) => x + (l * [1, 0.99, 1.02][i] - x) * st);
  if (plain[o / 3]) { const k = S(0.02, 0.1, b - r); c = c.map(x => x + (l * 0.6 - x) * k); }
  const deep = [v * 0.52, v * 0.2, v * 0.66], neon = [0.12, 0.62 + 0.3 * v, 0.72 + 0.28 * v];
  c = c.map((x, i) => x + (deep[i] - x) * mg * 0.85).map((x, i) => x + (neon[i] - x) * cy * 0.8);
  const at = o / 3; let ne = neon, gl = cy;
  if (line[at]) { const l2 = 0.3 * r + 0.5 * g + 0.2 * b; c = [0.1 + l2 * 0.2, 0.05 + l2 * 0.1, 0.15 + l2 * 0.27]; }
  if (raw && (knee[at] || opt.violet)) { const [R, G, B] = [raw[o] / 255, raw[o + 1] / 255, raw[o + 2] / 255], k = knee[at] ? S(0.1, 0.24, B - G) * S(0.4, 0.6, B) : S(0.24, 0.36, B - G) * S(0.55, 0.7, B) * S(0.04, 0.12, B - R); ne = [0.62, 0.28, 1]; gl = Math.max(gl, k); c = c.map((x, i) => x + (ne[i] - x) * k * 0.85); }
  if (opt.ember) { const k = S(0.6, 0.78, r - b) * S(0.78, 0.94, r); if (k > gl) { ne = [1, 0.42, 0.08]; gl = k; } }
  if (opt.acid) { const k = S(0.14, 0.3, g - b) * S(0.06, 0.2, g - r) * S(0.35, 0.6, g) * 0.6; if (k > gl) { ne = c; gl = k; } } // acid=1: green glass is lit from inside
  if (cy > 0.5) runes++; c.forEach((x, i) => { data[o + i] = Math.min(255, x * 255); glow[o + i] = 255 * ne[i] * gl; });
}
tex.setImage(new Uint8Array(await sharp(data, { raw: info }).webp({ quality: 86 }).toBuffer())).setMimeType('image/webp');
const lit = new Uint8Array(await sharp(glow, { raw: info }).resize(1024, 1024).webp({ quality: 78 }).toBuffer());
(m.getEmissiveTexture() ?? doc.createTexture('glow')).setImage(lit).setMimeType('image/webp'); m.setEmissiveFactor([0.9, 0.9, 0.9]);
await io.write(out, doc); console.log((100 * runes / w / h).toFixed(1) + '% runes');
