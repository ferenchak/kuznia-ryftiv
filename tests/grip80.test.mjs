// v80: a hand closes on a handle: the palm turns to it, the fingertips lie on its surface, the handle runs through the fist.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { build } from 'esbuild';
const src = join(import.meta.dirname, '../src');
const js = (await build({ stdin: { contents: "export * from './grip80'; export * as THREE from 'three';", resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', write: false })).outputFiles[0].text;
const { handOf, THREE } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
const V = (...a) => new THREE.Vector3(...a);

/** An arm down the x axis with a hand of five fingers; `mirror` makes it a left one. */
function arm(right, wristRoot = false) {
  const s = right ? 1 : -1, root = new THREE.Bone(), fore = new THREE.Bone(), hand = new THREE.Bone(), all = [root, fore, hand]; root.add(fore); fore.add(hand); fore.position.set(0.3, 0, 0); hand.position.set(0.3, 0, 0);
  // along the arm x, the thumb toward z, so the palm looks to -y on the right hand's side of it
  const f = V(1, 0, 0), a = V(0, 0, 1), n = right ? a.clone().cross(f) : f.clone().cross(a);
  const chain = (name, pts) => { let up = hand, from = V(); pts.forEach((p, i) => { const b = new THREE.Bone(); b.name = `Hand${name}${i + 1}`; const at = V().addScaledVector(f, p[0]).addScaledVector(a, p[1]).addScaledVector(n, p[2]); b.position.copy(at).sub(from); up.add(b); all.push(b); up = b; from = at; }); };
  ['Index', 'Middle', 'Ring', 'Pinky'].forEach((k, i) => chain(k, [[wristRoot ? 0.02 : 0.1, 0.03 - i * 0.02, 0], [wristRoot ? 0.1 : 0.14, 0.03 - i * 0.02, 0.002], [0.175, 0.03 - i * 0.02, 0.006]]));
  chain('Thumb', [[0.03, 0.035, 0.01], [0.06, 0.06, 0.02], [0.085, 0.07, 0.03]]);
  const g = new THREE.BoxGeometry(0.1, 0.1, 0.1), c = g.attributes.position.count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(c * 4).fill(0), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Array(c * 4).fill(0).map((_, i) => i % 4 ? 0 : 1), 4));
  const skin = new THREE.SkinnedMesh(g), model = new THREE.Group(); model.add(skin); skin.add(root); model.updateMatrixWorld(true); skin.bind(new THREE.Skeleton(all)); return { model, fore, hand, all, s };
}
const off = (p, at, axis) => { const d = p.clone().sub(at); return d.addScaledVector(axis, -d.dot(axis)).length(); };

for (const [right, wristRoot] of [[true, false], [false, false], [true, true]]) test(`${right ? 'right' : 'left'} hand${wristRoot ? ' whose fingers start at the wrist' : ''} closes round handles in any direction`, () => {
  for (const dir of [V(0, 1, 0), V(0.3, 0.8, 0.5), V(-0.5, 0.2, 0.9), V(0.9, 0.3, 0.1)]) {
    const { model, fore, hand } = arm(right, wristRoot), H = handOf(model, hand, fore, right), axis = dir.normalize(), r = 0.03;
    assert.ok(H.fingers); H.turn(axis, 1); H.close(axis, r, 1); model.updateMatrixWorld(true);
    const mid = hand.localToWorld(H.centre(r, V()));
    for (const k of ['Index', 'Middle', 'Ring', 'Pinky']) { const tip = hand.getObjectByName(`Hand${k}3`).getWorldPosition(V()), far = off(tip, mid, axis); assert.ok(far > r * 0.7 && far < r + 0.03, `${k} ${far.toFixed(3)} from a handle of ${r}, ${dir.toArray().map(v => v.toFixed(1))}`); }
    // the thumb's side of the hand looks along the handle
    assert.ok(V().copy(H.a).transformDirection(hand.matrixWorld).dot(axis) > 0.8);
    // nothing became NaN, and doing it again changes nothing
    const was = hand.getObjectByName('HandMiddle2').quaternion.clone(); H.turn(axis, 1); H.close(axis, r, 1); assert.ok(was.angleTo(hand.getObjectByName('HandMiddle2').quaternion) < 0.05);
  }
});
test('a hand at ease keeps its fingers nearly straight', () => { const { model, fore, hand } = arm(true), H = handOf(model, hand, fore, true); H.close(V(0, 1, 0), 0.03, 0); assert.ok(hand.getObjectByName('HandMiddle1').quaternion.angleTo(new THREE.Quaternion()) < 0.5); });

test('v117: a closed fist keeps its fingers and the handle goes through its middle', () => {
  const { model, fore, hand } = arm(true), was = hand.getObjectByName('HandMiddle1').quaternion.clone(), H = handOf(model, hand, fore, true, [0, 0, 1, 0.5]), axis = V(0.2, 0.9, 0.3).normalize();
  assert.ok(H && !H.fingers); H.turn(axis, 1); H.close(axis, 0.03, 1); model.updateMatrixWorld(true);
  assert.ok(was.angleTo(hand.getObjectByName('HandMiddle1').quaternion) < 1e-6);
  assert.ok(V().copy(H.a).transformDirection(hand.matrixWorld).dot(axis) > 0.8);
  assert.deepEqual(H.centre(0.03, V()).toArray(), H.centre(0.09, V()).toArray()); // however thick the handle is
});
