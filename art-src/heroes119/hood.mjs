// node hood.mjs iryna.glb out.glb : the sun of the card left a rust-coloured patch on Irisae's purple hood; the cloth behind the gold edge takes the purple of the rest, the face stays.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [, , src, out, z0 = '0.06', y0 = '1.625', slope = '0.6', faceTop = '1.74'] = process.argv; await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot(), skin = root.listSkins()[0], names = skin.listJoints().map(j => j.getName()), top = names.indexOf('Head'), neck = names.indexOf('neck'), p = root.listMeshes()[0].listPrimitives()[0], tex = p.getMaterial().getBaseColorTexture();
const { data, info } = await sharp(tex.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info, mask = Buffer.alloc(w * h);
const P = p.getAttribute('POSITION'), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), T = p.getAttribute('TEXCOORD_0'), I = p.getIndices();
// a finished file is quantized: the node or the skin holds the scale, so the height is taken from the picture's own box (1.9 high, standing on 0)
const lo = P.getMinNormalized([]), hi = P.getMaxNormalized([]), k = 1.9 / (hi[1] - lo[1]), at = i => { const e = P.getElement(i, []); return [(e[1] - lo[1]) * k, (e[2] - (lo[2] + hi[2]) / 2) * k, Math.abs(e[0] - (lo[0] + hi[0]) / 2) * k]; };
const on = i => { const j = J.getElement(i, []), q = W.getElement(i, []); return j.reduce((s, b, n) => s + (b === top || b === neck ? q[n] : 0), 0) > 0.5; };
for (let t = 0; t < I.getCount(); t += 3) {
  const v = [0, 1, 2].map(n => I.getScalar(t + n)); if (!v.every(on)) continue; const m = v.map(at), y = (m[0][0] + m[1][0] + m[2][0]) / 3, z = (m[0][1] + m[1][1] + m[2][1]) / 3; if (y < 1.5 || y < +faceTop && m[0][2] < 0.1 && z > 0 || z > +z0 + (y - y0) * slope) continue;
  const u = v.map(i => { const e = T.getElement(i, []); return [e[0] * w, e[1] * h]; }), x0 = Math.floor(Math.min(...u.map(a => a[0]))) - 1, x1 = Math.ceil(Math.max(...u.map(a => a[0]))) + 1, a0 = Math.floor(Math.min(...u.map(a => a[1]))) - 1, a1 = Math.ceil(Math.max(...u.map(a => a[1]))) + 1; if (x1 - x0 > 80 || a1 - a0 > 80) continue;
  for (let r = Math.max(0, a0); r < Math.min(h, a1); r++) mask.fill(255, r * w + Math.max(0, x0), r * w + Math.min(w, x1));
}
const soft = await sharp(mask, { raw: { width: w, height: h, channels: 1 } }).blur(1.5).raw().toBuffer(); let n = 0;
for (let i = 0; i < w * h; i++) { const m = soft[i * (soft.length / (w * h))] / 255; if (m < 0.02) continue; const o = i * 3, [r, g, b] = data.subarray(o, o + 3), warm = Math.min(1, Math.max(0, (r - b + 12) / 50)) * m; if (!warm) continue; n++; const v = Math.min(120, 0.4 * r + 0.4 * g + 0.2 * b); [0.94, 0.62, 1.3].forEach((c, j) => { data[o + j] += (v * c - data[o + j]) * warm; }); }
tex.setImage(new Uint8Array(await sharp(data, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 86 }).toBuffer())).setMimeType('image/webp'); await io.write(out, doc); console.log(n, 'pixels of cloth');
