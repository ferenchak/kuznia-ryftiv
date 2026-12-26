// v99: the things superpowers throw (powers3d.ts), photographed for the arena: one picture for every pair of thing and colour in LOOK.
// Run: npx vite --port 4199, then node art-src/arena99/shoot.cjs <out>. The page puts every picture into window.SHOTS as a data URL.
import * as THREE from 'three';
import { loadFoes } from '../../src/foes3d';
import { LOOK } from '../../src/powerfx';
const ART: Record<string, number> = { spike: 110, plate: 111, blade: 112, mine: 113, mill: 114, harpoon: 115, stone: 116, bee: 117, leaf: 118, hammer: 119, bell: 120, lantern: 121, stake: 122, frost: 123 };
/** how each one is turned to the eye: yaw, pitch, roll */
const TURN: Record<string, [number, number, number]> = { spike: [.4, .12, 0], plate: [.35, 0, 0], blade: [.5, 0, 0], mine: [.4, .35, 0], mill: [.55, 0, 0], harpoon: [.6, 0, 0], stone: [.5, .1, 0], bee: [.9, .15, 0], leaf: [.5, .2, .3], hammer: [.6, 0, 0], bell: [.3, 0, 0], lantern: [.4, 0, 0], stake: [.4, 0, 0], frost: [.5, .1, 0] };
const S = 256, gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.setSize(S, S); gl.setPixelRatio(1); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15; document.body.append(gl.domElement);
const out: Record<string, string> = {};
const kit = (await loadFoes('powers'))!;
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50); cam.position.set(0, 1.5, 6); cam.lookAt(0, 0, 0);
for (const [prop, hue] of new Set(Object.values(LOOK).map(l => `${l.prop} ${l.hue}`).values().map(x => x.split(' ') as [string, string]))) {
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xcfe0ff, 0x3a3040, 2.2)); const k = new THREE.DirectionalLight(0xfff0dc, 4.2); k.position.set(-3, 5, 4); sc.add(k); const r = new THREE.DirectionalLight(0x9fd8ff, 3); r.position.set(4, 2, -3); sc.add(r);
  const { geo, mat } = kit.prop(ART[prop], new THREE.Color(+hue)), m = new THREE.InstancedMesh(geo, mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.frustumCulled = false; const g = new THREE.Group(); g.add(m); g.rotation.set(TURN[prop][1], TURN[prop][0], TURN[prop][2]); sc.add(g); g.updateMatrixWorld(true);
  const p = geo.getAttribute('position'), v = new THREE.Vector3(), b = new THREE.Box2(), q = new THREE.Vector2(); cam.updateMatrixWorld(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(g.matrixWorld).applyMatrix4(cam.matrixWorldInverse); b.expandByPoint(q.set(v.x, v.y)); }
  const c = b.getCenter(new THREE.Vector2()), h = Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 2 * 1.04; cam.left = c.x - h; cam.right = c.x + h; cam.top = c.y + h; cam.bottom = c.y - h; cam.updateProjectionMatrix();
  gl.render(sc, cam); out[`${prop}-${(+hue).toString(16).padStart(6, '0')}`] = gl.domElement.toDataURL('image/png');
}
// the wolf of the helpers, in a run to the right
const foes = (await loadFoes())!; await foes.upload([1], gl);
for (const [name, art, hue] of [['wolf', 1, 0x2fd8ff]] as const) {
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xcfe0ff, 0x3a3040, 2.4)); const k = new THREE.DirectionalLight(0xfff0dc, 4); k.position.set(-3, 5, 4); sc.add(k); const f = foes.make(art); f.hue(new THREE.Color(hue)); sc.add(f.group);
  f.pose({ phase: 1.2, stride: 1, time: 1, act: 'lunge', wind: 0, since: 0.12, charging: false, hit: 0, hx: 0, hz: 0, stun: 0, slump: 0, born: 1, gone: 0, flash: 0, burn: 0, dt: 0.016, still: false, run: 1 }, 1, 1.15); f.group.visible = true; f.xray.visible = false; f.mesh.frustumCulled = false; f.group.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(f.mesh, true), c3 = b.getCenter(new THREE.Vector3()), h = b.getSize(new THREE.Vector3()).length() / 2 * 1.02; cam.position.set(c3.x, c3.y + 1.5, c3.z + 6); cam.lookAt(c3); cam.left = cam.bottom = -h; cam.right = cam.top = h; cam.updateProjectionMatrix(); gl.render(sc, cam); out[name] = gl.domElement.toDataURL('image/png');
}
(window as unknown as { SHOTS: unknown }).SHOTS = out;
