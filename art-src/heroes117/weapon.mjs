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
  'sava-cannon': { turn: [4, 8.8, 0], grip: [0, -0.1, -0.39], size: 1.05, tris: 9000 },
  'kit-blaster': { turn: [0, 0, 0], grip: [0, -0.105, -0.215], size: 1.5, tris: 10000 },
  'lada-crossbow': { turn: [0, 90, 0], grip: [0, -0.075, -0.33], size: 1.5, tris: 10000, warm: 'green', gain: 0.6, front: [0.02, 0.55], string: { cut: [0.03, 0.36, 0.036], tips: [[0.226, -0.036, -0.175], [-0.21, -0.038, -0.195]], nock: [0, 0.125, -0.108], r: 0.006 } },
  'zina-staff': { turn: [87.5, 0, 0], grip: [0, 0.0225, 0.08], size: 4, tris: 10000 },
  'ostap-hammer': { turn: [-15.7, -90, 0], grip: [0, 0.088, -0.316], size: 1.45, tris: 9000, steel: true },
};
/** v118, a crossbow: front: what lies ahead of this place is drawn together to this part of its length. string: Tripo strung the bow
 *  toward the muzzle; those strings (between two places along it, further out than the third number) go, and one from limb to limb comes, over the rail and clear of the vial. */
const [, , src, name, out] = process.argv, w = W[name];
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot();
const M = new THREE.Matrix4().makeScale(w.size, w.size, w.size).multiply(new THREE.Matrix4().makeTranslation(...w.grip.map(v => -v))).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...w.turn.map(v => v * Math.PI / 180))));
const at = c => c.map((v, i) => (v - w.grip[i]) * w.size);
function unstring(p, [z0, z1, x0]) {
  const k = w.front?.[0] ?? 9, front = z => ((z > k ? k + (z - k) * w.front[1] : z) - w.grip[2]) * w.size, P = p.getAttribute('POSITION'), I = p.getIndices().getArray(), lo = front(z0), hi = front(z1), e = [], keep = [];
  for (let i = 0; i < I.length; i += 3) if (![0, 1, 2].every(j => { P.getElement(I[i + j], e); return e[2] > lo && e[2] < hi && Math.abs(e[0]) > x0 * w.size; })) keep.push(I[i], I[i + 1], I[i + 2]);
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(keep)).setBuffer(root.listBuffers()[0]));
}
/** The new string: two thin rods in a plain colour, added once the rest is reduced. */
function restring(mesh, { tips, nock, r }) {
  const pos = [], nor = [], idx = [], b = new THREE.Vector3(...at(nock)), v = new THREE.Vector3(), buf = root.listBuffers()[0], acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
  for (const tip of tips) {
    const g = new THREE.CylinderGeometry(r * w.size, r * w.size, 1, 6, 1), a = new THREE.Vector3(...at(tip)), d = b.clone().sub(a), base = pos.length / 3;
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, d.length(), 1)));
    for (let i = 0; i < g.attributes.position.count; i++) { pos.push(...v.fromBufferAttribute(g.attributes.position, i)); nor.push(...v.fromBufferAttribute(g.attributes.normal, i).normalize()); }
    for (const i of g.index.array) idx.push(base + i);
  }
  mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION', acc('VEC3', new Float32Array(pos))).setAttribute('NORMAL', acc('VEC3', new Float32Array(nor))).setIndices(acc('SCALAR', new Uint16Array(idx)))
    .setMaterial(doc.createMaterial('string').setBaseColorFactor([0.52, 0.44, 0.31, 1]).setMetallicFactor(0).setRoughnessFactor(0.8)));
}
// the turn is written into the mesh as plain floats: Tripo's packed normals and tangents do not survive it and leave the weapon black
for (const n of root.listNodes()) if (n.getMesh()) {
  const A = M.clone().multiply(new THREE.Matrix4().fromArray(n.getWorldMatrix())), N = new THREE.Matrix3().getNormalMatrix(A), v = new THREE.Vector3(), e = [];
  for (const p of n.getMesh().listPrimitives()) {
    p.setAttribute('TANGENT', null); // three.js works them out itself
    for (const sem of ['POSITION', 'NORMAL']) { const a = p.getAttribute(sem), o = new Float32Array(a.getCount() * 3); for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); v.fromArray(e); if (sem === 'NORMAL') v.applyMatrix3(N).normalize(); else { v.applyMatrix4(A); if (w.front) { const z0 = (w.front[0] - w.grip[2]) * w.size; if (v.z > z0) v.z = z0 + (v.z - z0) * w.front[1]; } } v.toArray(o, i * 3); } p.setAttribute(sem, doc.createAccessor().setType('VEC3').setArray(o).setBuffer(root.listBuffers()[0])); }
  }
  if (w.string) unstring(n.getMesh().listPrimitives()[0], w.string.cut);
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
await doc.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: w.tris / was, error: 0.01 }), prune());
if (w.string) restring(root.listMeshes()[0], w.string);
await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82, slots: /baseColor/ }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 80, slots: /^(?!baseColor)/ }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(out, doc);
console.log(name, was, '->', root.listMeshes()[0].listPrimitives()[0].getIndices().getCount() / 3, 'triangles', fs.statSync(out).size >> 10, 'KB', lit);
