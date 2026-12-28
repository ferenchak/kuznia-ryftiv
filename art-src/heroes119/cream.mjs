// node cream.mjs hero.glb out.glb [strength 0..1] [head] : Tripo bakes the card's sunlight into the picture, so the lit side of dark armour comes out cream.
// Pale warm places go back to the depth of the rest, runes and purple stay. The head is left alone (faces) unless `head` is given (a helmet, a hood, a weapon).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [, , src, out, strength = '0.6', head] = process.argv; await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot(), top = (root.listSkins()[0]?.listJoints() ?? []).findIndex(j => j.getName() === 'Head'), p = root.listMeshes()[0].listPrimitives()[0], tex = p.getMaterial().getBaseColorTexture();
const { data, info } = await sharp(tex.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info, skip = new Uint8Array(w * h);
if (!head) {
  const J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), T = p.getAttribute('TEXCOORD_0'), I = p.getIndices(), on = i => { const j = J.getElement(i, []), k = W.getElement(i, []); return j.reduce((s, b, q) => s + (b === top ? k[q] : 0), 0) > 0.5; };
  for (let t = 0; t < I.getCount(); t += 3) {
    const v = [0, 1, 2].map(k => I.getScalar(t + k)); if (!v.some(on)) continue; const u = v.map(i => { const e = T.getElement(i, []); return [e[0] * w, e[1] * h]; });
    const x0 = Math.floor(Math.min(...u.map(a => a[0]))) - 2, x1 = Math.ceil(Math.max(...u.map(a => a[0]))) + 2, y0 = Math.floor(Math.min(...u.map(a => a[1]))) - 2, y1 = Math.ceil(Math.max(...u.map(a => a[1]))) + 2; if (x1 - x0 > 80 || y1 - y0 > 80) continue;
    for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) skip.fill(1, y * w + Math.max(0, x0), y * w + Math.min(w, x1));
  }
}
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; let n = 0;
for (let i = 0; i < w * h; i++) {
  if (skip[i]) continue; const o = i * 3, r = data[o] / 255, g = data[o + 1] / 255, b = data[o + 2] / 255, v = Math.max(r, g, b);
  const k = +strength * step(0.4, 0.66, v) * step(-0.02, 0.05, r - b) * step(-0.03, 0.02, g - b); if (k < 0.01) continue; n++; // warm and pale: red over blue, green not under it (purple stays)
  const to = 0.36 + (v - 0.4) * 0.5, m = 1 + (to / v - 1) * k, l = (r + g + b) / 3;
  [r, g, b].forEach((c, j) => { data[o + j] = Math.max(0, Math.min(255, (l + (c - l) * (1 + 0.25 * k)) * m * 255)); });
}
tex.setImage(new Uint8Array(await sharp(data, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 86 }).toBuffer())).setMimeType('image/webp'); await io.write(out, doc);
console.log(src.split('/').pop(), (100 * n / w / h).toFixed(1) + '% of the picture');
