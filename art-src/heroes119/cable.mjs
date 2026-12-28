// node cable.mjs mykyta.glb out.glb : the purple cable on Mogrin's chest passes close to the right arm, and the rig tied its middle to the arm,
// so it broke off when the arm hung down. Its points (purple in the picture) go back to the spine.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
const [, , src, out] = process.argv; await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot(), names = root.listSkins()[0].listJoints().map(j => j.getName()), p = root.listMeshes()[0].listPrimitives()[0], J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), T = p.getAttribute('TEXCOORD_0'), P = p.getAttribute('POSITION'), I = p.getIndices().getArray();
const { data, info } = await sharp(p.getMaterial().getBaseColorTexture().getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), arm = new Set(names.map((n, i) => /^Right(Shoulder|Arm|ForeArm|Hand)/.test(n) ? i : -1).filter(i => i >= 0)), spine = names.findIndex(n => /^Spine0?[12]$/.test(n)); if (spine < 0) throw new Error(names.join());
const share = i => { const j = J.getElement(i, []), w = W.getElement(i, []); return j.reduce((s, b, k) => s + (arm.has(b) ? w[k] : 0), 0); }, purple = i => { const [u, v] = T.getElement(i, []), o = (Math.min(info.height - 1, Math.floor(v * info.height)) * info.width + Math.min(info.width - 1, Math.floor(u * info.width))) * 3; return data[o + 2] > data[o + 1] * 1.35 && data[o] > data[o + 1] * 1.05 && data[o + 2] > 45; };
const pick = new Set(); for (let i = 0; i < J.getCount(); i++) if (share(i) > 0.02 && purple(i)) pick.add(i);
// and the seam copies and the odd dark point between purple ones
const key = i => P.getElement(i, []).map(x => x.toFixed(4)).join(); for (let r = 0; r < 2; r++) { const spots = new Set([...pick].map(key)); for (let i = 0; i < J.getCount(); i++) if (spots.has(key(i))) pick.add(i); const near = new Map(); for (let t = 0; t < I.length; t += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) { const s = near.get(I[t + a]) ?? near.set(I[t + a], []).get(I[t + a]); s.push(I[t + b]); } for (const [i, n] of near) if (!pick.has(i) && n.filter(x => pick.has(x)).length > n.length * 0.6) pick.add(i); }
for (const i of pick) { const j = J.getElement(i, []), w = W.getElement(i, []); let s = 0; j.forEach((b, k) => { if (arm.has(b)) { s += w[k]; w[k] = 0; } }); const k = w.indexOf(Math.min(...w)); if (s > 0) { j[k] = spine; w[k] += s; } J.setElement(i, j); W.setElement(i, w); }
console.log(pick.size, 'points; places', [...pick].slice(0, 4).map(key).join(' | ')); await io.write(out, doc);
