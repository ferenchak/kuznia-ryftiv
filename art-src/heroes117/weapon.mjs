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
  'hnat-hammer': { turn: [0, 0, 28], grip: [0, 0, -0.42], size: 1.5, tris: 9000, warm: true, steel: true, rod: [0.04, 0.66, 1.35, 0.14] },
  'sava-axe': { turn: [90, 180, -2.6], grip: [0.004, -0.053, -0.27], size: 2.08, tris: 9000, rod: [-0.34, 0.86, 1, -0.17] },
  'kit-blaster': { turn: [0, 0, 0], grip: [0, -0.105, -0.215], size: 1.35, tris: 10000 },
  'lada-syringe': { turn: [81.1, 0, 0], grip: [0, 0.009, -0.174], size: 1.1, tris: 9000, warm: 'green', gain: 0.45, back: [-0.2, -0.05, 0.6] },
  'zina-staff': { turn: [87.5, 0, 0], grip: [0, 0.0225, 0.08], size: 4, tris: 10000 },
  'ostap-hammer': { turn: [-15.7, -90, 0], grip: [0, 0.088, -0.316], size: 1.45, tris: 9000, steel: true, rod: [-0.22, 0.52, 1.45, -0.08] },
  'zoryana-hammer': { turn: [0, 84.3, 90], grip: [-0.04, 0, -0.155], size: 1.6, tris: 9000, rod: [-0.26, 0.4, 1.6, -0.12] },
  'fedir-staff': { turn: [-84.9, 0, -180], grip: [0, -0.011, 0.13], size: 3.6, tris: 10000, warm: 'green' },
  'iryna-mace': { turn: [-131.8, 0, -180], grip: [0, 0.016, -0.282], size: 1, tris: 10000, cut: [0.07, 0.3, -0.1, 0.1, 0.08, 0.245], haft: [0.09, 0.66, 0.42] },
  'mykyta-pick': { turn: [-90, 0, -180], grip: [0, -0.019, -0.22], size: 1.5, tris: 9000, haft: [0.06, 1.1], rod: [-0.27, 0.41, 1.7, -0.13] },
  'oles-pistol': { turn: [0, 0, 0], grip: [0, -0.07, -0.35], size: 0.95, tris: 9000 },
  'ruzha-staff': { turn: [-94, 0, 150.5], grip: [0, 0.029, 0.09], size: 3.4, tris: 10000, warm: 'green', haft: [0.05, 0.8, 0.1], long: [-0.1, 1.274] },
  'yevka-hammer': { turn: [0, -85.7, 90], grip: [0.014, 0, -0.302], size: 1.7, tris: 9000, rod: [0.42, 0.68, 1.6, -0.03] },
  'taras-hammer': { turn: [-90, 0, -180], grip: [0, -0.003, -0.34], size: 1.9, tris: 9000, cut: [-0.04, 0.04, 0.0285, 0.08, -0.415, -0.34], haft: [0.024, 1.4], rod: [0.02, 0.8, 1.45, 0] },
  'ivo-axe': { turn: [90, 0, 0], grip: [0, -0.05, -0.305], size: 1.95, tris: 9000, haft: [0.045, 0.82], long: [-0.32, 1.2], rod: [0.3, 1, 1, -0.03] },
  'danka-harpoon': { turn: [0, 180, 0], grip: [0.05, -0.125, -0.31], size: 1.05, tris: 10000, plumb: { z: -0.19, thin: 0.75, axis: [[-0.3, 0.171, -0.31], [-0.14, 0.146, -0.31], [-0.08, 0.06, -0.3], [-0.03, 0, -0.29]] } },
};
/** v118: back: [a, b, k]: the bare rod between two places behind the hand goes and what ends it is drawn k as large, so it stays out of the hero's strap (game units).
 *  A crossbow: front: what lies ahead of this place is drawn together to this part of its length. string: Tripo strung the bow
 *  toward the muzzle; those strings (between two places along it, further out than the third number) go, and one from limb to limb comes, over the rail and clear of the vial. */
/** v119: cut: a loose scrap in this box goes (x from, to, y, z; the file's units after the turn): a dark splinter at the neck of Irisae's mace.
 *  haft: [r, k]: what lies within r of the handle's middle line is drawn k as thick: a small pick for a big hand (Mogrin); a third number ends it that far ahead of the hand (Irisae's thinner handle under a full orb). */
/** v120: long: [z, k]: what lies behind z is drawn k as long: a staff that reaches the ground from the hand.
 *  plumb: a pistol grip that Tripo set askew comes back under the gun: behind z, below the last height, each [height, how far aside it stands, its middle along the gun] is brought straight, and drawn thin as thick. */
/** v121: rod: [a, b, k, g]: the bare handle between two places (game units, as it lay before) is drawn k as long, so that both hands find room, and the right hand moves to g. */
const [, , src, name, out] = process.argv, w = W[name];
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot();
const M = new THREE.Matrix4().makeScale(w.size, w.size, w.size).multiply(new THREE.Matrix4().makeTranslation(...w.grip.map(v => -v))).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...w.turn.map(v => v * Math.PI / 180))));
function plumb(v) {
  const { z, thin, axis } = w.plumb, [x, y, l] = v.toArray().map((c, i) => c / w.size + w.grip[i]); if (l > z || y > axis.at(-1)[0]) return;
  let i = 0; while (i < axis.length - 2 && y > axis[i + 1][0]) i++;
  const [a, b] = [axis[i], axis[i + 1]], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))), side = a[1] + (b[1] - a[1]) * t, mid = a[2] + (b[2] - a[2]) * t, k = Math.min(1, (axis.at(-1)[0] - y) / 0.05), f = 1 + (thin - 1) * k;
  v.set(((x + side - w.grip[0]) * f) * w.size, v.y, (mid + (l - mid) * f - w.grip[2]) * w.size);
}
const rod = z => { const [a, b, k, g] = w.rod, to = z => z < a ? z : z < b ? a + (z - a) * k : z + (b - a) * (k - 1); return to(z) - to(g); };
const at = c => c.map((v, i) => (v - w.grip[i]) * w.size);
function unstring(p, [z0, z1, x0]) {
  const k = w.front?.[0] ?? 9, front = z => ((z > k ? k + (z - k) * w.front[1] : z) - w.grip[2]) * w.size, P = p.getAttribute('POSITION'), I = p.getIndices().getArray(), lo = front(z0), hi = front(z1), e = [], keep = [];
  for (let i = 0; i < I.length; i += 3) if (![0, 1, 2].every(j => { P.getElement(I[i + j], e); return e[2] > lo && e[2] < hi && Math.abs(e[0]) > x0 * w.size; })) keep.push(I[i], I[i + 1], I[i + 2]);
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(keep)).setBuffer(root.listBuffers()[0]));
}
function uncut(p, b) {
  const P = p.getAttribute('POSITION'), I = p.getIndices().getArray(), [lo, hi] = [at([b[0], b[2], b[4]]), at([b[1], b[3], b[5]])], e = [], keep = [];
  for (let i = 0; i < I.length; i += 3) { const m = [0, 0, 0]; for (let j = 0; j < 3; j++) { P.getElement(I[i + j], e); e.forEach((v, k) => { m[k] += v / 3; }); } if (!m.every((v, k) => v > lo[k] && v < hi[k])) keep.push(I[i], I[i + 1], I[i + 2]); }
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
    for (const sem of ['POSITION', 'NORMAL']) { const a = p.getAttribute(sem), o = new Float32Array(a.getCount() * 3); for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); v.fromArray(e); if (sem === 'NORMAL') v.applyMatrix3(N).normalize(); else { v.applyMatrix4(A); if (w.plumb) plumb(v); if (w.haft && Math.hypot(v.x, v.y) < w.haft[0] * w.size) { const k = 1 + (w.haft[1] - 1) * Math.min(1, Math.max(0, ((w.haft[2] ?? 1e9) - v.z) / 0.1)); v.x *= k; v.y *= k; } if (w.long) { const z0 = (w.long[0] - w.grip[2]) * w.size; if (v.z < z0) v.z = z0 + (v.z - z0) * w.long[1]; } if (w.front) { const z0 = (w.front[0] - w.grip[2]) * w.size; if (v.z > z0) v.z = z0 + (v.z - z0) * w.front[1]; } if (w.back) { const [a, b, k] = w.back; if (v.z < a) v.set(v.x * k, v.y * k, b + (v.z - a) * k); else if (v.z < b) v.z = b; } if (w.rod) v.z = rod(v.z); } v.toArray(o, i * 3); } p.setAttribute(sem, doc.createAccessor().setType('VEC3').setArray(o).setBuffer(root.listBuffers()[0])); }
  }
  if (w.cut) uncut(n.getMesh().listPrimitives()[0], w.cut);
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
