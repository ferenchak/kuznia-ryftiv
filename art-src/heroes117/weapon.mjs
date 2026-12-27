// node weapon.mjs raw.glb name out.glb : a Tripo weapon -> the game's grip frame (README, v77: grip at zero, +Z forward, +Y up, one unit = one arm length)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, meshopt, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import sharp from 'sharp';
import fs from 'node:fs';
import { glow } from './glow.mjs';
/** turn: degrees round x, y, z; grip: the place of the hand in the file's units (after the turn); size: the scale; tris; warm: ember runes ('green': potions); gain: how bright they are, 1 if left out; steel: pale sunlit faces of the picture become the dark steel of the rest. */
const W = {
  'hnat-hammer': { turn: [0, 0, 28], grip: [0, 0, -0.42], size: 1.5, tris: 9000, warm: true, steel: true },
  'sava-pick': { turn: [0, 0, 0], grip: [0, 0, -0.26], size: 1.45, tris: 9000 },
  'kit-wrench': { turn: [0, 180, 0], grip: [0, -0.01, -0.05], size: 1.3, tris: 7000, waist: [-0.2, 0.12, 0.55] },
  'lada-syringe': { turn: [81.1, 0, 0], grip: [0, 0.009, -0.174], size: 1.1, tris: 9000, warm: 'green', gain: 0.45 },
  'zina-staff': { turn: [87.5, 0, 0], grip: [0, 0.0225, 0.08], size: 4, tris: 10000 },
  'ostap-hammer': { turn: [-15.7, -90, 0], grip: [0, 0.088, -0.316], size: 1.45, tris: 9000, steel: true },
};
/** waist: a flat handle wider than a hand is narrowed between two places along it (from the grip, before the size), to this part of its height */
const narrow = z => { const [a, b, k] = w.waist, s = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; return 1 - (1 - k) * s((z - a + 0.06) / 0.06) * s((b + 0.06 - z) / 0.06); };
const [, , src, name, out] = process.argv, w = W[name];
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot();
const M = new THREE.Matrix4().makeScale(w.size, w.size, w.size).multiply(new THREE.Matrix4().makeTranslation(...w.grip.map(v => -v))).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...w.turn.map(v => v * Math.PI / 180))));
// the turn is written into the mesh as plain floats: Tripo's packed normals and tangents do not survive it and leave the weapon black
for (const n of root.listNodes()) if (n.getMesh()) {
  const A = M.clone().multiply(new THREE.Matrix4().fromArray(n.getWorldMatrix())), N = new THREE.Matrix3().getNormalMatrix(A), v = new THREE.Vector3(), e = [];
  for (const p of n.getMesh().listPrimitives()) {
    p.setAttribute('TANGENT', null); // three.js works them out itself
    for (const sem of ['POSITION', 'NORMAL']) { const a = p.getAttribute(sem), o = new Float32Array(a.getCount() * 3); for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); v.fromArray(e); if (sem === 'NORMAL') v.applyMatrix3(N).normalize(); else { v.applyMatrix4(A); if (w.waist) v.y *= narrow(v.z / w.size); } v.toArray(o, i * 3); } p.setAttribute(sem, doc.createAccessor().setType('VEC3').setArray(o).setBuffer(root.listBuffers()[0])); }
  }
  for (let p = n; p; p = p.getParentNode()) p.setMatrix(new THREE.Matrix4().toArray());
}
if (w.steel) {
  const t = root.listMaterials()[0].getBaseColorTexture(), { data, info } = await sharp(t.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const mx = Math.max(data[i], data[i + 1], data[i + 2]) / 255, sat = mx ? 1 - Math.min(data[i], data[i + 1], data[i + 2]) / 255 / mx : 0, k = Math.min(1, Math.max(0, (0.62 - sat) / 0.14)) * Math.min(1, Math.max(0, (mx - 0.28) / 0.12));
    if (!k) continue; const v = (0.28 + (mx - 0.28) * 0.36) * 255; [0.96, 0.97, 1].forEach((c, j) => { data[i + j] += (v * c - data[i + j]) * k; });
  }
  t.setImage(new Uint8Array(await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer())).setMimeType('image/png');
}
const was = root.listMeshes()[0].listPrimitives()[0].getIndices().getCount() / 3, lit = await glow(doc, 512, w.gain ?? 1, w.warm);
await doc.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: w.tris / was, error: 0.01 }), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82, slots: /baseColor/ }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 80, slots: /^(?!baseColor)/ }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(out, doc);
console.log(name, was, '->', root.listMeshes()[0].listPrimitives()[0].getIndices().getCount() / 3, 'triangles', fs.statSync(out).size >> 10, 'KB', lit);
