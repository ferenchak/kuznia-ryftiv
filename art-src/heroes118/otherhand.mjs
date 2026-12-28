// node otherhand.mjs hero.glb out.glb [0.05 -0.16 [Left]] : gives the right arm the left hand, mirrored, from above the elbow down.
// For a hand that came out torn because the card hid it behind a weapon (Dolgrim's: his index finger was a flat blade).
// v119: a last word, Left, does the other arm (Tobbin's left hand was grown into his bag).
// The numbers: how far down the forearm the old skin stays, and where the new one begins (a little higher, so no gap shows); 0 is the
// elbow, 1 the wrist. Join them where the sleeve is plain and dark, not at a cuff. Where both lie, the old skin is drawn in under the new.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import sharp from 'sharp';
const [, , src, out, stay = '0.05', from = '-0.16', side = 'Right'] = process.argv, other = side === 'Right' ? 'Left' : 'Right'; await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const DEEP = 0.24, NARROW = 0.19; // the lining: how far down it goes, how wide it is there
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot(), skin = root.listSkins()[0], names = skin.listJoints().map(j => j.getName()), ibm = skin.getInverseBindMatrices();
const at = n => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(ibm.getElement(names.indexOf(n), [])).invert());
const flip = new THREE.Vector3(-1, 1, 1), lf = at(other + 'ForeArm'), lh = at(other + 'Hand'), rf = at(side + 'ForeArm'), rh = at(side + 'Hand');
const turn = new THREE.Quaternion().setFromUnitVectors(lh.clone().sub(lf).multiply(flip).normalize(), rh.clone().sub(rf).normalize());
const down = (v, a, b) => { const d = b.clone().sub(a); return v.clone().sub(a).dot(d) / d.lengthSq(); };
for (const p of root.listMeshes()[0].listPrimitives()) {
  const A = Object.fromEntries(p.listSemantics().map(s => [s, p.getAttribute(s)])), n = A.POSITION.getCount(), I = [...p.getIndices().getArray()], pos = i => new THREE.Vector3(...A.POSITION.getElement(i, []));
  const held = (i, side, up) => { const j = A.JOINTS_0.getElement(i, []), w = A.WEIGHTS_0.getElement(i, []); return j.reduce((s, b, k) => s + (names[b].startsWith(`${side}ForeArm`) || names[b].startsWith(`${side}Hand`) || up && names[b] === `${side}Arm` ? w[k] : 0), 0) > 0.5; };
  const tris = f => { const o = []; for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]]; if (f(v)) o.push(...v); } return o; };
  // above the elbow only what lies close to the arm is touched, not the shoulder plate that hangs over it
  const wide = (i, a, b) => { const v = pos(i), k = down(v, a, b); return v.distanceTo(a.clone().addScaledVector(b.clone().sub(a), k)); };
  const { data, info } = await sharp(p.getMaterial().getBaseColorTexture().getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), px = (x, n) => Math.min(n - 1, Math.max(0, Math.floor(x * n)));
  const shade = i => { const [u, v] = A.TEXCOORD_0.getElement(i, []), k = (px(v, info.height) * info.width + px(u, info.width)) * 3; return Math.max(data[k], data[k + 1], data[k + 2]); }, sleeve = i => shade(i) < 75;
  const old = i => (held(i, side) || held(i, side, true) && sleeve(i) && wide(i, rf, rh) < 0.2) && down(pos(i), rf, rh) > (sleeve(i) ? +stay : +from), take = i => (held(i, other) || held(i, other, true) && sleeve(i) && wide(i, lf, lh) < 0.2) && down(pos(i), lf, lh) > +from;
  const keep = tris(v => !v.some(old)), gone = tris(v => v.some(old)), more = tris(v => v.every(take)), map = new Map(), list = [];
  for (const i of more) if (!map.has(i)) { map.set(i, n + list.length); list.push(i); }
  for (let t = 0; t < more.length; t += 3) keep.push(map.get(more[t]), map.get(more[t + 2]), map.get(more[t + 1])); // mirrored: the other way round
  for (const [s, a] of Object.entries(A)) {
    const size = a.getElementSize(), was = a.getArray(), b = new was.constructor((n + list.length) * size); b.set(was); a.setArray(b);
    list.forEach((i, k) => {
      let e = a.getElement(i, []);
      if (s === 'POSITION') e = pos(i).sub(lh).multiply(flip).applyQuaternion(turn).add(rh).toArray();
      else if (s === 'NORMAL') e = new THREE.Vector3(...e).multiply(flip).applyQuaternion(turn).toArray();
      else if (s === 'JOINTS_0') e = e.map(b => { const m = names.indexOf(names[b].replace(other, side)); return m < 0 ? b : m; });
      a.setElement(n + k, e);
    });
  }
  const axis = rh.clone().sub(rf);
  // the old skin under the new
  for (let i = 0; i < n; i++) if (held(i, side, true) && wide(i, rf, rh) < 0.2) { const v = pos(i), k = down(v, rf, rh); if (k > +from && k < 0.1 && sleeve(i)) { const c = rf.clone().addScaledVector(axis, k); A.POSITION.setElement(i, v.sub(c).multiplyScalar(0.94).add(c).toArray()); } }
  // a dark lining from the cut edge of the old sleeve down inside the new glove, so that no pose opens a gap
  const key = i => A.POSITION.getElement(i, []).map(x => Math.round(x * 1e4)).join(), cut = new Set(), dark = [...Array(n).keys()].filter(i => old(i) && sleeve(i)), rim = [], cloth = A.TEXCOORD_0.getElement(dark.sort((a, b) => shade(a) - shade(b))[dark.length * 0.4 | 0], []);
  for (let t = 0; t < gone.length; t += 3) for (let e = 0; e < 3; e++) cut.add(key(gone[t + (e + 1) % 3]) + '|' + key(gone[t + e]));
  for (let t = 0; t < keep.length; t += 3) for (let e = 0; e < 3; e++) { const a = keep[t + e], b = keep[t + (e + 1) % 3]; if (a < n && b < n && cut.has(key(a) + '|' + key(b))) rim.push(a, b); }
  const all = n + list.length, near = v => { let at = n, d = 9; for (let k = n; k < all; k++) { const e = pos(k).distanceToSquared(v); if (e < d) { d = e; at = k; } } return at; };
  const low = rim.map(i => { const v = pos(i), c = rf.clone().addScaledVector(axis, down(v, rf, rh)), out = v.sub(c); return rf.clone().addScaledVector(axis, DEEP).add(out.setLength(Math.min(out.length(), NARROW))); }), mate = low.map(near);
  for (const [s, a] of Object.entries(A)) {
    const was = a.getArray(), b = new was.constructor((all + rim.length * 2) * a.getElementSize()); b.set(was); a.setArray(b);
    rim.forEach((i, k) => [i, mate[k]].forEach((from, end) => a.setElement(all + k * 2 + end, s === 'TEXCOORD_0' ? cloth : s === 'POSITION' && end ? low[k].toArray() : a.getElement(s === 'NORMAL' ? i : from, []))));
  }
  // and a dark lid across the mouth of the new sleeve, inside it: the skin is drawn from one side only, so an open mouth shows the background
  const sides = new Set(), mouth = [], fresh = keep.slice(-more.length); for (let t = 0; t < fresh.length; t += 3) for (let e = 0; e < 3; e++) sides.add(key(fresh[t + e]) + '|' + key(fresh[t + (e + 1) % 3]));
  for (let t = 0; t < fresh.length; t += 3) for (let e = 0; e < 3; e++) { const a = fresh[t + e], b = fresh[t + (e + 1) % 3]; if (!sides.has(key(b) + '|' + key(a)) && down(pos(a), rf, rh) < 0.3) mouth.push(a, b); }
  const base = all + rim.length * 2, mid = rf.clone().addScaledVector(axis, -0.05), heart = near(mid), tuck = i => { const v = pos(i), k = down(v, rf, rh), o = v.sub(rf.clone().addScaledVector(axis, k)); return rf.clone().addScaledVector(axis, Math.max(k, -0.08)).add(o.setLength(Math.min(o.length(), NARROW))); };
  for (const [s, a] of Object.entries(A)) {
    const was = a.getArray(), b = new was.constructor((base + mouth.length + 1) * a.getElementSize()); b.set(was); a.setArray(b);
    [...mouth, heart].forEach((i, k) => a.setElement(base + k, s === 'TEXCOORD_0' ? cloth : s === 'POSITION' ? (k === mouth.length ? mid : tuck(i)).toArray() : a.getElement(i, [])));
  }
  for (let k = 0; k < mouth.length; k += 2) keep.push(base + k, base + k + 1, base + mouth.length, base + k + 1, base + k, base + mouth.length);
  for (let k = 0; k < rim.length; k += 2) { const a = all + k * 2, b = a + 2; keep.push(b, a, a + 1, b, a + 1, b + 1, a, b, a + 1, a + 1, b, b + 1); }
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(keep)).setBuffer(root.listBuffers()[0]));
  console.log(other + ' hand mirrored:', rim.length / 2, 'edges lined,', mouth.length / 2, 'closed,', more.length / 3, 'triangles in,', (I.length + more.length - keep.length) / 3, 'out');
}
await doc.transform(prune()); await io.write(out, doc);
