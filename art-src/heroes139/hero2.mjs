// node hero.mjs rig.glb moves.glb out.glb [triangles] [warm|green] : a Tripo hero -> the game's file, with borrowed moves.
// rig.glb   Tripo's own rig with the mixamo names (up to 150,000 triangles, facing +X, one unit high, no clips)
// moves.glb a finished hero of the game (public/models/heroes/kael.glb): its idle, walk, run, hit and victory are carried over
// The triangles are reduced here and the moves are free, so a hero costs only the body and the rig in Tripo.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, resample, meshopt, simplify, textureCompress, weld, compactPrimitive } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import sharp from 'sharp';
import fs from 'node:fs';
import { glow } from './glow.mjs';
const [, , src, from, out, tris = '30000', warm = '', upright = '1'] = process.argv; // upright: how much of the lean of the back and the head stays (v130: a head deep in a feather mantle drowns in it when it nods)
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot(), don = (await io.read(from)).getRoot();
const V = a => new THREE.Vector3(...a), Q = a => new THREE.Quaternion(...a);
for (const n of root.listNodes()) n.setName(n.getName().replace(/^mixamorig:?/, '').replace(/^Spine1$/, 'Spine01').replace(/^Spine2$/, 'Spine02').replace(/^Neck$/, 'neck'));

// ---------- the bind pose of a skin: bone -> world place and turn, from the inverse bind matrices ----------
const bind = r => {
  const s = r.listSkins()[0], ibm = s.getInverseBindMatrices(), m = new Map();
  s.listJoints().forEach((j, i) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), k = new THREE.Vector3(); new THREE.Matrix4().fromArray(ibm.getElement(i, [])).invert().decompose(p, q, k); m.set(j.getName(), { node: j, p, q }); });
  return m;
};
const D = bind(don), T = bind(root);
// A finished file is quantized, and its bind matrices hold that scale too: the bones themselves stand at rest in the bind pose, so their places come from them.
for (const [n, b] of D) { const q = Q(b.node.getWorldRotation()), off = 2 * Math.acos(Math.min(1, Math.abs(q.dot(b.q)))) * 180 / Math.PI; if (off > 2) console.warn('not at rest:', n, off.toFixed(1)); b.p.fromArray(b.node.getWorldTranslation()); }

// ---------- turn to +Z and grow to the other hero's size: vertices, bones and the bind matrices ----------
const box = r => { let lo = 1e9, hi = -1e9; for (const m of r.listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'), e = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); lo = Math.min(lo, e[1]); hi = Math.max(hi, e[1]); } } return [lo, hi]; };
const [lo, hi] = box(root), k = 1.9 / (hi - lo), R = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
const A = new THREE.Matrix4().compose(new THREE.Vector3(0, -lo * k, 0), R, new THREE.Vector3(k, k, k));
for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) for (const [sem, point] of [['POSITION', 1], ['NORMAL', 0]]) {
  const a = p.getAttribute(sem), v = new THREE.Vector3(), o = new Float32Array(a.getCount() * 3), e = [];
  for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); v.fromArray(e); if (point) v.applyMatrix4(A); else v.applyQuaternion(R).normalize(); v.toArray(o, i * 3); }
  p.setAttribute(sem, doc.createAccessor().setType('VEC3').setArray(o).setBuffer(root.listBuffers()[0]));
}
const skin = root.listSkins()[0], joints = skin.listJoints(), ibm = new Float32Array(joints.length * 16);
for (const b of T.values()) { b.p.applyMatrix4(A); b.q.premultiply(R); }
joints.forEach((j, i) => {
  const b = T.get(j.getName()), up = T.get(j.getParentNode()?.getName()), iq = up ? up.q.clone().invert() : new THREE.Quaternion();
  j.setTranslation((up ? b.p.clone().sub(up.p).applyQuaternion(iq) : b.p.clone()).toArray()).setRotation(iq.multiply(b.q).normalize().toArray()).setScale([1, 1, 1]);
  new THREE.Matrix4().compose(b.p, b.q, new THREE.Vector3(1, 1, 1)).invert().toArray(ibm, i * 16);
});
for (let n = T.get('Hips').node.getParentNode(); n; n = n.getParentNode()) n.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
skin.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(ibm).setBuffer(root.listBuffers()[0]));

// ---------- the moves: each bone turns in the world as the other hero's does; arms and legs first line up with theirs ----------
const LIMB = { LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand', LeftHand: 'LeftHandMiddle1', LeftUpLeg: 'LeftLeg', LeftLeg: 'LeftFoot' };
for (const [a, b] of Object.entries(LIMB)) LIMB[a.replace('Left', 'Right')] = b.replace('Left', 'Right');
const TORSO = { Spine: .5, Spine01: .75, Spine02: 1, neck: 1, Head: 1 }; // the lean is taken off gradually from the hips up
const straight = (n, q, rest) => { const k = 1 - (1 - +upright) * (TORSO[n] ?? 0); if (k === 1) return q; const d = q.clone().multiply(rest.clone().invert()), yaw = new THREE.Quaternion(0, d.y, 0, d.w).normalize(), lean = d.multiply(yaw.clone().invert()); if (lean.w < 0) lean.set(-lean.x, -lean.y, -lean.z, -lean.w); return new THREE.Quaternion().slerp(lean, k).multiply(yaw).multiply(rest); };
const names = joints.map(j => j.getName()).filter(n => D.has(n) && !/Hand(Index|Middle|Ring|Pinky|Thumb)/.test(n));
const line = new Map(); // how far the bind pose of a limb is from the other's
for (const n of names) { const c = LIMB[n], q = new THREE.Quaternion(); if (c && D.has(c) && T.has(c)) { const t = T.get(c).p.clone().sub(T.get(n).p).normalize(), d = D.get(c).p.clone().sub(D.get(n).p).normalize(); q.setFromUnitVectors(t, d); } line.set(n, q); }
const lift = T.get('Hips').p.y / D.get('Hips').p.y, FPS = 30;
for (const a of don.listAnimations()) {
  const tr = new Map(); let end = 0;
  for (const c of a.listChannels()) {
    const s = c.getSampler(), t = s.getInput().getArray(), path = c.getTargetPath(), o = s.getOutput(), n = o.getCount(), v = new Float32Array(n * o.getElementSize()), e = [];
    for (let i = 0; i < n; i++) { o.getElement(i, e); v.set(e, i * o.getElementSize()); }
    end = Math.max(end, t[t.length - 1]);
    const I = path === 'rotation' ? new THREE.QuaternionLinearInterpolant(Float32Array.from(t), v, 4) : new THREE.LinearInterpolant(Float32Array.from(t), v, 3);
    tr.set(c.getTargetNode().getName() + '.' + path, I);
  }
  const N = Math.max(2, Math.round(end * FPS) + 1), time = Float32Array.from({ length: N }, (_, i) => Math.min(end, i / FPS)); time[N - 1] = end;
  const rot = new Map(names.map(n => [n, new Float32Array(N * 4)])), hips = new Float32Array(N * 3);
  for (let f = 0; f < N; f++) {
    const world = new Map(), W = node => { // the other hero's world turn at this time
      const n = node.getName(); if (world.has(n)) return world.get(n);
      const I = tr.get(n + '.rotation'), q = I ? Q(I.evaluate(time[f])).normalize() : Q(node.getRotation()), up = node.getParentNode(); if (up) q.premultiply(W(up)); world.set(n, q); return q; };
    const mine = new Map(), M = node => { const n = node.getName(), hit = mine.get(n); if (hit) return hit; const up = node.getParentNode(), q = Q(node.getRotation()); if (up) q.premultiply(M(up)); mine.set(n, q); return q; };
    for (const n of names) { // joints are listed parents first
      const d = D.get(n), t = T.get(n), q = W(d.node).clone().multiply(d.q.clone().invert()).multiply(line.get(n)).multiply(t.q); q.copy(straight(n, q, t.q)); mine.set(n, q);
      const up = t.node.getParentNode(), l = (up ? M(up).clone().invert() : new THREE.Quaternion()).multiply(q).normalize(), o = rot.get(n);
      if (f && l.x * o[f * 4 - 4] + l.y * o[f * 4 - 3] + l.z * o[f * 4 - 2] + l.w * o[f * 4 - 1] < 0) l.set(-l.x, -l.y, -l.z, -l.w); l.toArray(o, f * 4);
    }
    const h = tr.get('Hips.translation'), p = (h ? V(h.evaluate(time[f])) : D.get('Hips').p.clone()).sub(D.get('Hips').p).multiplyScalar(lift).add(T.get('Hips').p); p.toArray(hips, f * 3);
  }
  const buf = root.listBuffers()[0], anim = doc.createAnimation(a.getName()), input = doc.createAccessor().setType('SCALAR').setArray(time).setBuffer(buf);
  const add = (n, path, type, arr) => { const s = doc.createAnimationSampler().setInput(input).setOutput(doc.createAccessor().setType(type).setArray(arr).setBuffer(buf)).setInterpolation('LINEAR'); anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(T.get(n).node).setTargetPath(path).setSampler(s)); };
  for (const n of names) add(n, 'rotation', 'VEC4', rot.get(n));
  add('Hips', 'translation', 'VEC3', hips);
}

// ---------- weight ----------
const count = () => root.listMeshes().flatMap(m => m.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0), was = count();
const lit = await glow(doc, 1024, 1, warm);
// v140: made-up plates (kit.py) have few triangles and straight lines of paint: whatever lies in this part of the picture [from u, from v] stays as it is
const KEEP = process.env.keep?.split(',').map(Number);
const thin = ratio => KEEP ? d => {
  const p = d.getRoot().listMeshes()[0].listPrimitives()[0], P = p.getAttribute('POSITION'), U = p.getAttribute('TEXCOORD_0'), n = P.getCount(), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), lock = new Uint8Array(n), e = [];
  for (let i = 0; i < n; i++) { P.getElement(i, e); pos.set(e, i * 3); U.getElement(i, e); uv.set(e.slice(0, 2), i * 2); lock[i] = e[0] > KEEP[0] && e[1] > KEEP[1] ? 1 : 0; }
  const I = new Uint32Array(p.getIndices().getArray()), [o] = MeshoptSimplifier.simplifyWithAttributes(I, pos, 3, uv, 2, [.4, .4], lock, Math.floor(I.length * ratio / 3) * 3, .02, []);
  p.setIndices(d.createAccessor().setType('SCALAR').setArray(o.slice()).setBuffer(d.getRoot().listBuffers()[0])); compactPrimitive(p);
} : simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.01 });
await doc.transform(dedup(), weld(), thin(Math.min(1, +tris / was)), resample({ tolerance: 0.0004 }), prune({ keepAttributes: false, keepLeaves: true }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1920, 1920], quality: 82, slots: /baseColor/ }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 78, slots: /^(?!baseColor)/ }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(out, doc);
console.log(out, was, '->', count(), 'triangles,', lit, (fs.statSync(out).size / 1024).toFixed(0) + ' KB', root.listAnimations().map(a => a.getName()).join(' '), root.listTextures().map(t => t.getSize()?.join('x') + ' ' + (t.getImage().length / 1024 | 0) + 'KB').join(', '));
