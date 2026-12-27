// v121, run from a folder with gltf-transform, meshoptimizer and sharp:
// node tidy.mjs in.glb out.glb snip=x0,x1,y0,y1,z0,z1   the triangles in this box go (the vial that stood off Rosael's staff like a stiff flag)
// node tidy.mjs in.glb out.glb dim=x0,x1,y0,y1,z0,z1    bright violet in this box becomes dark leather and stops shining (the torn violet strip at Zoriel's waist)
//   with cool=1 everything cold in the box, light blue too, becomes brown leather (Zoriel's left glove: the hammer's glow was baked into it)
// The box is in the file's own units, before the node's scale.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [, , src, out, ...rest] = process.argv, opt = Object.fromEntries(rest.map(a => a.split('='))), box = s => s?.split(',').map(Number), snip = box(opt.snip), dim = box(opt.dim);
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), p = doc.getRoot().listMeshes()[0].listPrimitives()[0], P = p.getAttribute('POSITION'), T = p.getAttribute('TEXCOORD_0'), I = p.getIndices(), m = p.getMaterial();
const tris = Array.from({ length: I.getCount() / 3 }, (_, t) => [0, 1, 2].map(k => I.getScalar(t * 3 + k))), within = (v, b) => v.every(i => P.getElement(i, []).every((c, j) => c >= b[j * 2] && c <= b[j * 2 + 1]));
if (snip) { const left = tris.filter(v => !within(v, snip)); console.log('snipped', tris.length - left.length); I.setArray(new (I.getArray().constructor)(left.flat())); }
if (opt.rough) { // rough=0..1: no spot of the whole picture is smoother than this (Zoriel's hammer shone like glass)
  const t = m.getMetallicRoughnessTexture(), { data: d, info: q } = await sharp(t.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), least = opt.rough * 255;
  for (let i = 1; i < d.length; i += 3) d[i] = least + d[i] * (1 - opt.rough);
  t.setImage(new Uint8Array(await sharp(d, { raw: { width: q.width, height: q.height, channels: 3 } }).webp({ quality: 88 }).toBuffer())).setMimeType('image/webp');
}
if (dim) {
  const inside = tris.filter(v => within(v, dim));
  const base = m.getBaseColorTexture(), glow = m.getEmissiveTexture(), pic = async t => sharp(t.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const B = await pic(base), G = glow && await pic(glow); let n = 0;
  const touch = ({ info: { width: w, height: h } }, f) => {
    const seen = new Uint8Array(w * h);
    for (const v of inside) {
      const u = v.map(i => { const e = T.getElement(i, []); return [e[0] * w, e[1] * h]; }), xs = u.map(a => a[0]), ys = u.map(a => a[1]), x0 = Math.max(0, Math.floor(Math.min(...xs)) - 1), x1 = Math.min(w - 1, Math.ceil(Math.max(...xs)) + 1), y0 = Math.max(0, Math.floor(Math.min(...ys)) - 1), y1 = Math.min(h - 1, Math.ceil(Math.max(...ys)) + 1);
      if (x1 - x0 > w / 6 || y1 - y0 > h / 6) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!seen[y * w + x]) { seen[y * w + x] = 1; f((y * w + x) * 3); }
    }
  };
  if (G) touch(G, o => { if (opt.cool || G.data[o + 2] > G.data[o + 1] * 1.2) G.data.fill(0, o, o + 3); });
  touch(B, o => { const d = B.data, [r, g, b] = [d[o], d[o + 1], d[o + 2]]; if (opt.cool ? b > r * 1.04 : b > g * 1.15 && r > g) { const l = opt.cool ? 26 + (r + g + b) / 3 * 0.3 : Math.min(70, (r + g + b) / 3 * 0.35); [1.15, 0.95, 0.8].forEach((c, j) => { d[o + j] = l * c; }); n++; } });
  const mr = opt.cool && m.getMetallicRoughnessTexture(), M = mr && await pic(mr);
  if (M) touch(M, o => { M.data[o + 1] = Math.max(M.data[o + 1], 150); M.data[o + 2] = Math.min(M.data[o + 2], 60); }); // leather is not a mirror
  for (const [t, d] of [[base, B], [glow, G], [mr, M]]) if (t) t.setImage(new Uint8Array(await sharp(d.data, { raw: { width: d.info.width, height: d.info.height, channels: 3 } }).webp({ quality: 88 }).toBuffer())).setMimeType('image/webp');
  console.log('dimmed', n, 'pixels');
}
await io.write(out, doc);
