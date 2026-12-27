// node elbow.mjs hero.glb out.glb Right|Left [radius] [arm] [fore] : a dark sleeve inside a hollow elbow.
// Where the picture had a gap between the upper arm and the bracer, Tripo left the bracer an open tube. A cloth tube from the middle
// of the upper arm into the bracer closes it; it bends with both bones. radius: in forearm lengths; arm, fore: how far it goes along each.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import sharp from 'sharp';
const [, , src, out, side, radius = '0.2', armPart = '0.6', forePart = '0.45'] = process.argv; await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot(), skin = root.listSkins()[0], names = skin.listJoints().map(j => j.getName()), ibm = skin.getInverseBindMatrices(), p = root.listMeshes()[0].listPrimitives()[0];
const id = n => names.indexOf(side + n), at = n => new THREE.Vector3().applyMatrix4(new THREE.Matrix4().fromArray(ibm.getElement(id(n), [])).invert());
const A = at('Arm'), E = at('ForeArm'), H = at('Hand'), len = E.distanceTo(H), R = +radius * len, start = E.clone().lerp(A, +armPart), end = E.clone().lerp(H, +forePart);
// the colour: the darkest calm place among the sleeve's own points
const J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), T = p.getAttribute('TEXCOORD_0'), n0 = J.getCount(), { data, info } = await sharp(p.getMaterial().getBaseColorTexture().getImage()).removeAlpha().blur(3).raw().toBuffer({ resolveWithObject: true });
let uv = [0, 0], best = 1e9; for (let i = 0; i < n0; i++) { const j = J.getElement(i, []), w = W.getElement(i, []); if (j.reduce((s, b, k) => s + (b === id('Arm') || b === id('ForeArm') ? w[k] : 0), 0) < 0.8) continue; const t = T.getElement(i, []), o = (Math.min(info.height - 1, Math.floor(t[1] * info.height)) * info.width + Math.min(info.width - 1, Math.floor(t[0] * info.width))) * 3, l = Math.abs(data[o] + data[o + 1] + data[o + 2] - 96) + 3 * Math.abs(data[o] - data[o + 2]); if (l < best) { best = l; uv = t; } }
const rings = 13, seg = 14, curve = new THREE.QuadraticBezierCurve3(start, E.clone().multiplyScalar(2).sub(start.clone().add(end).multiplyScalar(0.5)), end), pos = [], nor = [], wei = [], idx = [];
let side0 = null; for (let r = 0; r < rings; r++) {
  const t = r / (rings - 1), c = curve.getPoint(t), d = curve.getTangent(t); side0 = side0 ? side0.addScaledVector(d, -side0.dot(d)).normalize() : new THREE.Vector3(0.3, 0.2, 1).cross(d).normalize(); const up = d.clone().cross(side0), k = r === 0 || r === rings - 1 ? 0.55 : 1 + 0.05 * Math.sin(r * 2.4), f = THREE.MathUtils.smoothstep(t, 0.3, 0.7);
  for (let s = 0; s < seg; s++) { const a = s / seg * Math.PI * 2, n = side0.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); pos.push(c.clone().addScaledVector(n, R * k)); nor.push(n); wei.push(f); if (r) { const b = (r - 1) * seg, s1 = (s + 1) % seg, q = r * seg; idx.push(b + s, b + s1, q + s, b + s1, q + s1, q + s); } }
}
const more = pos.length, grow = (sem, f) => { const a = p.getAttribute(sem); if (!a) return; const old = a.getArray(), arr = new old.constructor(old.length + more * a.getElementSize()); arr.set(old); a.setArray(arr); for (let i = 0; i < more; i++) a.setElement(n0 + i, f(i)); };
for (const sem of p.listSemantics()) if (!/^(POSITION|NORMAL|TANGENT|TEXCOORD_0|JOINTS_0|WEIGHTS_0)$/.test(sem)) throw new Error('unknown ' + sem);
grow('POSITION', i => pos[i].toArray()); grow('NORMAL', i => nor[i].toArray()); grow('TANGENT', () => [1, 0, 0, 1]); grow('TEXCOORD_0', () => uv); grow('JOINTS_0', () => [id('Arm'), id('ForeArm'), 0, 0]); grow('WEIGHTS_0', i => [1 - wei[i], wei[i], 0, 0]);
const I = p.getIndices(), old = I.getArray(), all = n0 + more > 65535 ? new Uint32Array(old.length + idx.length) : new old.constructor(old.length + idx.length); all.set(old); idx.forEach((v, i) => { all[old.length + i] = v + n0; }); I.setArray(all);
await io.write(out, doc); console.log(side, 'sleeve,', idx.length / 3, 'triangles, forearm', len.toFixed(3));
