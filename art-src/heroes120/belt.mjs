// node belt.mjs hero.glb out.glb y:x,y:x,... [Right|Left] [fade] : a pouch or a hip plate close to the hanging arm was tied to it by the rig and tore upward when the arm rose (Harrok).
// Whatever lies nearer to the middle than x (drawn between the heights given, model space at rest, body from -1 to 1) lets go of both arms and holds to the hips.
// fade: over this height above the last point the arm takes hold again little by little (the side under the armpit), so nothing tears there.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
const [, , src, out, line, side, soft = '0'] = process.argv, L = line.split(',').map(a => a.split(':').map(Number)).sort((a, b) => a[0] - b[0]); await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(src), root = doc.getRoot(), names = root.listSkins()[0].listJoints().map(j => j.getName()), p = root.listMeshes()[0].listPrimitives()[0], J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0'), P = p.getAttribute('POSITION');
const arm = new Set(names.map((n, i) => /^(Right|Left)(Arm|ForeArm|Hand)/.test(n) ? i : -1).filter(i => i >= 0)), hips = names.indexOf('Hips');
const edge = y => { if (y >= L.at(-1)[0]) return y < L.at(-1)[0] + +soft ? L.at(-1)[1] : -1; if (y <= L[0][0]) return L[0][1]; const i = L.findIndex(a => a[0] > y), a = L[i - 1], b = L[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); }; let n = 0;
for (let i = 0; i < P.getCount(); i++) {
  const [x, y] = P.getElement(i, []); if (Math.abs(x) >= edge(y) || (side === 'Right' && x > 0) || (side === 'Left' && x < 0)) continue; const j = J.getElement(i, []), w = W.getElement(i, []), f = y > L.at(-1)[0] ? 1 - (y - L.at(-1)[0]) / +soft : 1; let s = 0; j.forEach((b, k) => { if (arm.has(b)) { s += w[k] * f; w[k] *= 1 - f; } }); if (s < 1e-3) continue;
  const up = y > 0.2 ? j.map((b, k) => /^Spine/.test(names[b]) ? w[k] : -1) : [-1]; let k = Math.max(...up) > 0 ? up.indexOf(Math.max(...up)) : j.indexOf(hips); if (k < 0) { k = w.indexOf(Math.min(...w)); j[k] = hips; } w[k] += s; J.setElement(i, j); W.setElement(i, w); n++;
}
console.log(n, 'points let go of the arms'); await io.write(out, doc);
