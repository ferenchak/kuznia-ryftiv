// node glove.mjs hero.glb out.glb Left|Right [pale|even] : takes the light of a removed prop off one glove, leather like the rest of it.
// The purple of Fizzwick's tablet (Left); with `pale`, the bit of a light handle baked into Dolgrim's fist (Right).
// v119, `even`: the whole glove goes to one dark leather, the seams stay (Tobbin's, sunlit on one side and purple on the other).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [, , src, out, side, pale] = process.argv; await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot(), joints = root.listSkins()[0].listJoints().map(j => j.getName()), hand = new Set(joints.map((n, i) => n.startsWith(side + 'Hand') ? i : -1).filter(i => i >= 0));
for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) {
  const J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), T = p.getAttribute('TEXCOORD_0'), I = p.getIndices(), m = p.getMaterial(), on = new Uint8Array(J.getCount());
  for (let i = 0; i < on.length; i++) { const j = J.getElement(i, []), w = W.getElement(i, []); if (j.reduce((s, b, k) => s + (hand.has(b) ? w[k] : 0), 0) > 0.4) on[i] = 1; }
  for (const [tex, glow] of [[m.getBaseColorTexture(), 0], [m.getEmissiveTexture(), 1]]) {
    if (!tex) continue; const { data, info } = await sharp(tex.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info, mask = new Uint8Array(w * h); let n = 0;
    for (let t = 0; t < I.getCount(); t += 3) { const v = [0, 1, 2].map(k => I.getScalar(t + k)); if (!v.every(i => on[i])) continue; const u = v.map(i => { const e = T.getElement(i, []); return [e[0] * w, e[1] * h]; });
      const x0 = Math.floor(Math.min(...u.map(a => a[0]))) - 2, x1 = Math.ceil(Math.max(...u.map(a => a[0]))) + 2, y0 = Math.floor(Math.min(...u.map(a => a[1]))) - 2, y1 = Math.ceil(Math.max(...u.map(a => a[1]))) + 2; if (x1 - x0 > 80 || y1 - y0 > 80) continue;
      for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) mask[y * w + x] = 1; }
    for (let i = 0; i < w * h; i++) if (mask[i]) { const [r, g, b] = data.subarray(i * 3, i * 3 + 3); if (pale === 'even') { n++; const l = glow ? 0 : 0.3 * r + 0.55 * g + 0.15 * b, v = 62 * (1 - Math.exp(-l / 62)); data[i * 3] = v * 1.2; data[i * 3 + 1] = v * 0.94; data[i * 3 + 2] = v * 0.76; continue; }
      if (pale ? r < 100 || b < r * 0.5 : b < r * 0.62) continue; n++; const l = glow ? 0 : 0.3 * r + 0.55 * g + 0.15 * b, v = Math.min(l * 0.95, pale ? 52 : 95); data[i * 3] = v * 1.28; data[i * 3 + 1] = v * 0.86; data[i * 3 + 2] = v * 0.58; }
    console.log(tex.getName() || (glow ? 'emissive' : 'base'), n, 'pixels'); tex.setImage(new Uint8Array(await sharp(data, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 84 }).toBuffer())).setMimeType('image/webp');
  }
}
await io.write(out, doc);
