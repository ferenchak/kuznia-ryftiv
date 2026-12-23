// v44: the realistic chest (art-src/chest44: chest.py builds it, tex.py makes the surfaces). One model for the three
// chests; the metal, the wood and the light change with the kind. Used by the opening (chest35.ts) and by the page that
// takes the stills (art-src/chest44/stills.html).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export type ChestKind3 = 'hero' | 'gear' | 'res';
const V = 1, URL3 = `/models/chests/chest.glb?v=${V}`, tex = (n: string) => `/tex/chest44/${n}.webp?v=${V}`;
const small = () => Math.min(innerWidth, innerHeight) < 700;
const DAIS = ['dais', 'dais-n', 'block', 'block-n'], NAMES = ['oak', 'oak-n', 'iron', 'iron-n', 'corner', 'corner-n', 'dial', 'dial-n'];
/** the colours of each kind, multiplied over the photos */
const LOOK: Record<ChestKind3, { oak: number; iron: number; gold: number; leather: number; steel: number; /** how much of the wood's and the trim's own colour is left */ hueWood: number; hueGold: number }> = {
  hero: { oak: 0xffffff, iron: 0xffffff, gold: 0xffeec0, leather: 0x30488f, steel: 0xc8ccd6, hueWood: 1, hueGold: 1 },
  gear: { oak: 0xa9c4ff, iron: 0xb4c4de, gold: 0xe6eefc, leather: 0x5a1622, steel: 0xaab4c4, hueWood: 0.12, hueGold: 0.1 },
  res: { oak: 0xffd2a0, iron: 0xb4ada2, gold: 0xffc8a0, leather: 0x173d2a, steel: 0x8a867e, hueWood: 1.15, hueGold: 1 },
};
/** Asks for the files early, so the first opening does not wait. */
export function warmChest() { for (const u of [URL3, tex(small() ? 'mask-s' : 'mask'), ...NAMES.map(tex), ...DAIS.map(tex)]) void fetch(u).catch(() => { /* asked for again when needed */ }); }

export interface RealChest {
  group: THREE.Group;
  /** the light of the gem, the lines in the iron and the glow inside */
  hue(c: THREE.Color): void;
  /** dial: turn of the dial; gear: turn of the gears; lid: 0 shut .. 1.9 open; bolts: 0..3 drawn, clockwise from the top; yaw: the whole chest */
  pose(p: { dial: number; gear: number; lid: number; bolts: number; yaw: number }): void;
  /** how bright it burns inside, 0..2 */
  fire(v: number): void;
  dispose(): void;
}
const HINGE = new THREE.Vector3(0, 0.646, -0.5), DIAL = new THREE.Vector3(0, 0.425, 0), GEARS = [-52, 52, 180].map(d => d * Math.PI / 180).map(a => new THREE.Vector3(Math.sin(a) * 0.253, 0.425 + Math.cos(a) * 0.253, 0));

export async function realChest(kind: ChestKind3, gl: THREE.WebGLRenderer): Promise<RealChest | null> {
  const L = LOOK[kind], tl = new THREE.TextureLoader(), made: THREE.Texture[] = [], aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
  const load = async (n: string) => { const t = await tl.loadAsync(tex(n)); if (!n.endsWith('-n') && !n.startsWith('mask')) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = n.startsWith('oak') || n.startsWith('iron') ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = aniso; if (n.startsWith('mask')) { t.flipY = false; t.channel = 1; } made.push(t); return t; };
  let scene: THREE.Group, T: THREE.Texture[], mask: THREE.Texture;
  try { const g = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); [scene, mask, ...T] = await Promise.all([g.loadAsync(URL3).then(m => m.scene), load(small() ? 'mask-s' : 'mask'), ...NAMES.map(load)]) as [THREE.Group, THREE.Texture, ...THREE.Texture[]]; } catch { made.forEach(t => t.dispose()); return null; }
  for (const t of T) t.flipY = false; // the model's UVs count from the top, like every GLB
  const [oak, oakN, iron, ironN, corner, cornerN, dial, dialN] = T, v2 = (n: number) => new THREE.Vector2(n, n);
  // The mask: corners gather dirt and lose light, edges are rubbed bright.
  const worn = (m: THREE.MeshStandardMaterial, wear: number, shine: number, dirt = 0.45, own = 1) => { m.aoMap = mask; m.aoMapIntensity = 1; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader
    .replace('#include <map_fragment>', `#include <map_fragment>
      vec3 raw = diffuseColor.rgb / max(diffuse, vec3(.001)); diffuseColor.rgb = mix(vec3(dot(raw, vec3(.45, .4, .15))), raw, ${own.toFixed(2)}) * diffuse; vec3 mk = texture2D(aoMap, vAoMapUv).rgb; float grain = dot(diffuseColor.rgb, vec3(.33)); float rub = clamp(mk.g * 3.2 - .10, 0., 1.) * smoothstep(.0, .35, grain + .12);
      diffuseColor.rgb *= mix(${dirt.toFixed(2)}, 1., smoothstep(.05, .8, mk.r)); diffuseColor.rgb = mix(diffuseColor.rgb, min(vec3(1.), diffuseColor.rgb * ${shine.toFixed(2)} + .05), rub * ${wear.toFixed(2)});`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + (.5 - grain) * .35 - rub * .14 + (1. - mk.r) * .25, .12, 1.);`); }; m.customProgramCacheKey = () => `chest${wear}${shine}${dirt}${own}`; return m; };
  const glow = new THREE.MeshBasicMaterial({ color: 0xffb54a, side: THREE.DoubleSide }), gem = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0, clearcoat: 1, emissive: 0xffb54a, emissiveIntensity: 1, flatShading: true, envMapIntensity: 2 });
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const gold = new THREE.Color(L.gold).multiplyScalar(1.9);
  const M: Record<string, THREE.Material> = {
    oak: worn(std({ color: L.oak, map: oak, normalMap: oakN, normalScale: v2(1.1), roughness: 0.72 }), 0.55, 1.7, 0.45, L.hueWood),
    iron: worn(std({ color: L.iron, map: iron, normalMap: ironN, normalScale: v2(0.3), metalness: 1, roughness: 0.27 }), 0.95, 3.2, 0.5),
    steel: worn(std({ color: L.steel, map: iron, metalness: 1, roughness: 0.24 }), 0.8, 2.4, 0.4),
    claw: std({ color: 0x6d7078, metalness: 0.95, roughness: 0.3 }),
    corner: worn(std({ color: gold, map: corner, normalMap: cornerN, normalScale: v2(1.2), metalness: 1, roughness: 0.42 }), 0.4, 1.4, 0.7, L.hueGold),
    dial: worn(std({ color: gold, map: dial, normalMap: dialN, normalScale: v2(0.9), metalness: 1, roughness: 0.32 }), 0.2, 1.3, 0.7, L.hueGold),
    brass: worn(std({ color: new THREE.Color(L.hueGold < 0.5 ? 0xa4aebe : 0xb98a3e).multiply(new THREE.Color(L.gold)), metalness: 1, roughness: 0.32 }), 0.6, 1.5, 0.35, L.hueGold),
    leather: worn(std({ side: THREE.DoubleSide, color: L.leather, roughness: 0.42, metalness: 0 }), 0, 1, 0.3), glow, gem,
  };
  const group = new THREE.Group(), parts: Record<string, THREE.Group> = {}, meshes: THREE.Mesh[] = [];
  const part = (n: string) => parts[n] ??= (() => { const g = new THREE.Group(), at = n === 'lid' ? HINGE : n === 'dial' ? DIAL : n.startsWith('gear') ? GEARS[+n.slice(4)] : null; if (at) g.position.copy(at); group.add(g); return g; })();
  scene.updateMatrixWorld(true); scene.traverse(o => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  for (const m of meshes) { const nm = (m.name.includes('__') ? m.name : m.parent?.name ?? '').split('__'), p = part(nm[0]), mat = nm[1].replace(/[._\d]+$/, ''); m.geometry = m.geometry.clone(); m.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.position.sub(p.position); m.material = M[mat] ?? M.iron; m.castShadow = mat !== 'glow'; m.receiveShadow = true; p.add(m); }
  // the light on the floor of the chest: bright in the middle, gone at the walls
  const fireC = new THREE.Color(0xffb54a), fireM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: fireC }, k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float k; void main(){ float d = max(0., 1. - length(u)); gl_FragColor = vec4(mix(c, vec3(1., .95, .82), d * d) * (d * 1.6 + d * d) * k, 1.); }' });
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.82).rotateX(-Math.PI / 2), fireM); fire.position.y = 0.4; fire.visible = false; fire.renderOrder = 4; part('body').add(fire);
  const B = [0, 1, 2].map(i => i * 2 * Math.PI / 3);
  return {
    group,
    hue(c) { glow.color.copy(c).multiply(c).multiplyScalar(1.9); gem.emissive.copy(c).multiply(c); fireC.copy(c); gem.emissiveIntensity = 0.42; gem.color.copy(c).multiplyScalar(0.8); },
    pose({ dial: d, gear, lid, bolts, yaw }) {
      group.rotation.y = yaw; part('lid').rotation.x = -lid; part('dial').rotation.z = -d; for (let i = 0; i < 3; i++) { part('gear' + i).rotation.z = i === 2 ? gear : -gear; const k = Math.max(0, Math.min(1, bolts - i)), g = part('bolt' + i); g.position.set(Math.sin(B[i]) * 0.085 * k, Math.cos(B[i]) * 0.085 * k, 0.012 * Math.sin(k * Math.PI)); }
    },
    fire(v) { fireM.uniforms.k.value = v; fire.visible = v > 0.01; },
    dispose() { fire.geometry.dispose(); fireM.dispose(); for (const m of meshes) m.geometry.dispose(); Object.values(M).forEach(m => m.dispose()); made.forEach(t => t.dispose()); },
  };
}
/** The studio the metal mirrors: one big warm window, a blue one behind, a low fill, and darkness between them. */
export function chestStudio(gl: THREE.WebGLRenderer) {
  const s = new THREE.Scene(), add = (c: number, k: number, w: number, h: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(0x0d1018);
  add(0xffe0b8, 9, 5, 3.4, -4, 5, 4.5); add(0xfff0dc, 5, 1.2, 5, 5.5, 2.2, 3.4); add(0x6fc4ff, 5, 2.4, 4, 4.5, 3, -5); add(0x7f93ff, 2.6, 2.4, 3, -5.5, 1.5, -4); add(0xffe9d0, 2.1, 4, 2.2, 0.8, 2.4, 8); add(0xc9bfb8, 1.3, 11, 4, 0, 0.6, 9); add(0xffd9ae, 2.4, 5, 2.4, -1.6, -2.6, 7); add(0x2a241f, 1, 14, 14, 0, -3, 0); add(0xcdd8ff, 2.2, 6, 1.2, 0, 7.5, -1);
  const p = new THREE.PMREMGenerator(gl), t = p.fromScene(s, 0.02); p.dispose(); s.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); return t;
}

/** The stone step the chest stands on, with a ring of runes that lights up. */
export async function realDais(gl: THREE.WebGLRenderer) {
  const tl = new THREE.TextureLoader(), T = await Promise.all(DAIS.map(n => tl.loadAsync(tex(n)))), geos: THREE.BufferGeometry[] = [], group = new THREE.Group();
  T.forEach((t, i) => { if (!(i & 1)) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); });
  const mat = (i: number) => new THREE.MeshStandardMaterial({ map: T[i], normalMap: T[i + 1], normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.78 }), top = mat(0), side = mat(2);
  const lathe = (pts: number[][], m: THREE.Material, y: number, flat: boolean) => { const g = new THREE.LatheGeometry(pts.map(([x, z]) => new THREE.Vector2(x, z)), 96), p = g.attributes.position, u = g.attributes.uv; if (flat) for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 2.8 + 0.5, 0.5 - p.getZ(i) / 2.8); else for (let i = 0; i < p.count; i++) u.setXY(i, u.getX(i) * 4, p.getY(i) * 1.6);
    const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = o.receiveShadow = true; geos.push(g); group.add(o); };
  const step = (r: number, h: number, y: number) => { const b = 0.02; lathe([[r, -b], [r - b * 0.35, -b * 0.35], [r - b, 0], [0, 0]], top, y, true); lathe([[r - b * 0.6, -h], [r, -h + b], [r, -b]], side, y, false); };
  step(1.13, 0.13, 0); step(1.33, 0.16, -0.12);
  const cv = document.createElement('canvas'), N = 1024; cv.width = cv.height = N; const x = cv.getContext('2d')!; x.strokeStyle = '#fff'; x.lineCap = 'round'; x.translate(N / 2, N / 2);
  for (const [r, w] of [[0.485, 5], [0.41, 3]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r * N, 0, 7); x.stroke(); } x.lineWidth = 7;
  const RUNES = ['0,0 0,6 M0,1 3,3 M0,3 3,5', '0,0 0,6 M3,0 3,6 M0,2 3,4', '0,6 0,0 3,2 0,4', '1.5,0 1.5,6 M0,2 1.5,0 3,2', '0,0 3,3 0,6', '0,0 3,6 M3,0 0,6', '0,6 0,0 3,3 0,3 M1,3 3,6', '3,0 0,2 3,4 0,6']; const n = 28;
  for (let i = 0; i < n; i++) { x.save(); x.rotate(i / n * Math.PI * 2); x.translate(-14, -0.468 * N); x.beginPath(); for (const seg of RUNES[(i * 5) % 8].split('M')) seg.trim().split(' ').forEach((q, k) => { const [a, b] = q.split(',').map(Number); k ? x.lineTo(a * 9, b * 6.6) : x.moveTo(a * 9, b * 6.6); }); x.stroke(); x.restore(); }
  const rt = new THREE.CanvasTexture(cv); rt.anisotropy = 8; const rm = new THREE.MeshBasicMaterial({ map: rt, alphaMap: rt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), runes = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 2.24).rotateX(-Math.PI / 2), rm); runes.position.y = 0.004; runes.renderOrder = 2; group.add(runes);
  return { group, hue(c: THREE.Color, k: number) { rm.color.copy(c).multiplyScalar(k); }, spin(a: number) { runes.rotation.y = a; }, dispose() { geos.forEach(g => g.dispose()); runes.geometry.dispose(); top.dispose(); side.dispose(); rm.dispose(); rt.dispose(); T.forEach(t => t.dispose()); } };
}
