// node calm.mjs hero.glb out.glb [keep=x,y0,y1] [keepz=z0,z1] [to=0.8] [head=1] [pale=0..1] [rough=0..1] [tone=steel] : Tripo bakes the violet rim light of the card into the picture, so one whole side of armour, leather and gloves comes out purple.
// Those places take the warm dark tone of the rest. Neon (bright and deep, or lit in the glow map) stays, and so does violet cloth:
// keep: every triangle nearer to the middle than x and between the heights y0 and y1 at rest (a tabard); keepz: the same along a weapon (a violet wrap).
// The head is left alone (red hair) unless head=1. pale: colourless blown-out plates go back to steel (Danael's gauntlet). rough=0..1: no spot is smoother than this (her armour was a mirror). own=0.8: not the parts painted here, below and to the right of that line of the picture.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [, , src, out, ...rest] = process.argv, opt = Object.fromEntries(rest.map(a => a.split('='))), keep = opt.keep?.split(',').map(Number), kz = opt.keepz?.split(',').map(Number), dark = +(opt.to ?? 0.8), pale = +(opt.pale ?? 0); await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), p = doc.getRoot().listMeshes()[0].listPrimitives()[0], m = p.getMaterial(), tex = m.getBaseColorTexture(), P = p.getAttribute('POSITION'), T = p.getAttribute('TEXCOORD_0'), I = p.getIndices();
const { data, info } = await sharp(tex.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info, skip = new Uint8Array(w * h);
const lit = m.getEmissiveTexture() && await sharp(m.getEmissiveTexture().getImage()).removeAlpha().greyscale().resize(w, h, { fit: 'fill' }).blur(2).raw().toBuffer();
const top = opt.head ? -1 : (doc.getRoot().listSkins()[0]?.listJoints() ?? []).findIndex(j => j.getName() === 'Head'), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), head = i => { const j = J.getElement(i, []), q = W.getElement(i, []); return j.reduce((s, b, k) => s + (b === top ? q[k] : 0), 0) > 0.5; };
for (let t = 0; t < I.getCount(); t += 3) {
  const v = [0, 1, 2].map(k => I.getScalar(t + k)), c = v.map(i => P.getElement(i, [])); if (!(keep && c.every(e => Math.abs(e[0]) < keep[0] && e[1] > keep[1] && e[1] < keep[2])) && !(kz && c.every(e => e[2] > kz[0] && e[2] < kz[1])) && !(top >= 0 && v.some(head))) continue;
  const u = v.map(i => { const e = T.getElement(i, []); return [e[0] * w, e[1] * h]; }), x0 = Math.floor(Math.min(...u.map(a => a[0]))) - 1, x1 = Math.ceil(Math.max(...u.map(a => a[0]))) + 1, y0 = Math.floor(Math.min(...u.map(a => a[1]))) - 1, y1 = Math.ceil(Math.max(...u.map(a => a[1]))) + 1; if (x1 - x0 > 80 || y1 - y0 > 80) continue;
  for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) skip.fill(1, y * w + Math.max(0, x0), y * w + Math.min(w, x1));
}
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; let n = 0;
for (let i = 0; i < w * h; i++) {
  if (skip[i] || (opt.own && (i / w > opt.own * h || i % w > opt.own * w))) continue; const o = i * 3, r = data[o] / 255, g = data[o + 1] / 255, b = data[o + 2] / 255, v = Math.max(r, g, b), s = v ? 1 - Math.min(r, g, b) / v : 0;
  const k = step(-0.02, 0.025, b - g) * step(-0.03, 0.02, r - g) * (1 - step(0.72, 0.85, v) * step(0.45, 0.6, s)) * (1 - step(20, 60, lit ? lit[i] : 0)); const q = pale * step(0.5, 0.7, v) * (1 - step(0.18, 0.32, s)) * (1 - k); if (q > 0.01) { const m = 1 + ((0.36 + (v - 0.5) * 0.45) / v - 1) * q; for (let j = 0; j < 3; j++) data[o + j] *= m; } if (k < 0.01) continue; n++;
  const l = (0.3 * r + 0.5 * g + 0.2 * b) * dark; (opt.tone === 'steel' ? [1.02, 0.97, 0.96] : [1.16, 0.97, 0.82]).forEach((c, j) => { data[o + j] += (Math.min(1, l * c) * 255 - data[o + j]) * k; });
}
tex.setImage(new Uint8Array(await sharp(data, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 86 }).toBuffer())).setMimeType('image/webp'); 
if (opt.rough && m.getMetallicRoughnessTexture()) { const t = m.getMetallicRoughnessTexture(), { data: d, info: q } = await sharp(t.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), least = opt.rough * 255; for (let i = 1; i < d.length; i += 3) d[i] = least + d[i] * (1 - opt.rough); t.setImage(new Uint8Array(await sharp(d, { raw: { width: q.width, height: q.height, channels: 3 } }).webp({ quality: 86 }).toBuffer())).setMimeType('image/webp'); }
await io.write(out, doc);
console.log(src.split('/').pop(), (100 * n / w / h).toFixed(1) + '% of the picture');
