// node bridges.mjs hero.glb out.glb : cuts the skin that Tripo stretched between a forearm or hand and the trunk or a leg.
// In the bind pose they touch, so the triangles look right there; once the arm is raised they become a thin spike.
// Skin tied to a hand and to the spine at once is cut too (the strut that held Fizzwick's tablet), with any crumbs left hanging in the air.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
const [, , src, out] = process.argv; await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot(), names = root.listSkins()[0].listJoints().map(j => j.getName());
const part = n => /^Left(ForeArm|Hand)/.test(n) ? 'L' : /^Right(ForeArm|Hand)/.test(n) ? 'R' : /^(Left|Right)(Arm|Shoulder)$/.test(n) ? n[0].toLowerCase() : 'body', of = names.map(part);
for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) {
  const J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), I = p.getIndices(), share = [];
  for (let i = 0; i < J.getCount(); i++) { const j = J.getElement(i, []), w = W.getElement(i, []), s = { L: 0, R: 0, body: 0, hand: 0, spine: 0 }; j.forEach((b, k) => { if (of[b] in s) s[of[b]] += w[k]; if (/Hand/.test(names[b])) s.hand += w[k]; if (/^Spine/.test(names[b])) s.spine += w[k]; }); share.push(s); }
  let keep = [], cut = 0; const a = I.getArray(), P = p.getAttribute('POSITION');
  for (let t = 0; t < a.length; t += 3) {
    const v = [share[a[t]], share[a[t + 1]], share[a[t + 2]]], far = ['L', 'R'].some(s => v.some(x => x[s] > 0.5) && v.some(x => x.body + (s === 'L' ? x.R : x.L) > 0.5)) || v.some(x => x.hand > 0.06 && x.spine > 0.2);
    if (far) cut++; else keep.push(a[t], a[t + 1], a[t + 2]);
  }
  const key = i => P.getElement(i, []).map(x => x.toFixed(4)).join(), up = new Map(), top = k => { while (up.get(k) !== k) k = up.get(k); return k; }, size = {};
  for (const i of keep) if (!up.has(key(i))) up.set(key(i), key(i));
  for (let t = 0; t < keep.length; t += 3) for (const k of [1, 2]) up.set(top(key(keep[t + k])), top(key(keep[t])));
  for (let t = 0; t < keep.length; t += 3) { const k = top(key(keep[t])); size[k] = (size[k] ?? 0) + 1; }
  const before = keep.length; keep = keep.filter((_, i) => size[top(key(keep[i - i % 3]))] > 60); cut += (before - keep.length) / 3;
  I.setArray(new a.constructor(keep)); console.log(cut, 'of', a.length / 3, 'triangles cut');
}
await io.write(out, doc);
