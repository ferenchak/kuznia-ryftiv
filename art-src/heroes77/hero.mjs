// node hero.mjs in.glb out.glb : a Meshy rigged hero (mixamo names, all clips) -> the game's file
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, resample, quantize, meshopt, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [, , src, out] = process.argv;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot();
for (const n of root.listNodes()) n.setName(n.getName().replace(/^mixamorig:?/, '').replace(/^Spine1$/, 'Spine01').replace(/^Spine2$/, 'Spine02').replace(/^Neck$/, 'neck'));
const NAMES = [[/^run(ning)?$/i, 'run'], [/^walk(ing)?$/i, 'walk'], [/idle/i, 'idle'], [/react/i, 'hit'], [/victory|cheer/i, 'victory']];
for (const a of root.listAnimations()) {
  const n = NAMES.find(([re]) => re.test(a.getName()));
  if (!n) { a.dispose(); continue; } // the weapon layer does the strike, a fall is a tilt of the whole body
  a.setName(n[1]);
  for (const c of a.listChannels()) {
    const t = c.getTargetNode(), p = c.getTargetPath(), nm = t?.getName() ?? '';
    // stay in place: the game moves the hero; only the hips may bob
    if (p === 'scale' || (p === 'translation' && nm !== 'Hips')) { c.dispose(); continue; }
    if (p === 'translation') { const o = c.getSampler().getOutput(), v = o.getArray().slice(), x0 = v[0], z0 = v[2]; if (n[1] === 'run' || n[1] === 'walk') for (let i = 0; i < v.length; i += 3) { v[i] = x0 + (v[i] - x0) * 0.5; }
      // struck or cheering, the hero stays on the spot: the steps aside in the clip would jump back at its end
      else for (let i = 0; i < v.length; i += 3) { v[i] = x0 + (v[i] - x0) * 0.2; v[i + 2] = z0 + (v[i + 2] - z0) * 0.2; }
      o.setArray(v); if (process.env.V) { const r = k => { const q = [...v].filter((_, i) => i % 3 === k); return [Math.min(...q).toFixed(2), Math.max(...q).toFixed(2)].join('..'); }; console.log(n[1], r(0), r(1), r(2)); } }
  }
}
const gl = await (await import('./glow.mjs')).glow(doc, 1024, 1);
await doc.transform(dedup(), resample({ tolerance: 0.0004 }), prune({ keepAttributes: false }), weld(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1536, 1536], quality: 82, slots: /baseColor/ }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 78, slots: /^(?!baseColor)/ }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(out, doc);
const fs = await import('node:fs');
console.log(out, gl, (fs.statSync(out).size / 1024).toFixed(0) + ' KB', root.listAnimations().map(a => a.getName()).join(' '), root.listTextures().map(t => t.getSize()?.join('x') + ' ' + (t.getImage().length / 1024 | 0) + 'KB').join(', '));
