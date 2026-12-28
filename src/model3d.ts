// 3D model stage for GLB assets (Meshy exports). Lazy-loaded like fx.ts.
// Every model is normalised the same way, so any GLB behaves correctly whatever its origin, scale or axis:
//   1. Pivot: the model is wrapped in a pivot group and shifted so its bounding-box centre sits on the
//      vertical axis (x = z = 0) and its lowest point sits on the floor (y = 0). Rotation then turns it
//      around its own centre, never around a corner or a far-away origin.
//   2. Scale: the largest dimension is scaled to `size` world units, so a sword and a chest fill the frame alike.
//   3. Camera: framed from the bounding sphere, so nothing is cropped at any aspect ratio.
//   4. Animation: clips baked in by Meshy rigging/animation play through an AnimationMixer.
import { crisp } from './crisp';
import * as THREE from 'three';
import { PAL } from './scene3d';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GEAR, OWN } from './ownmodels';
import { dressHero, hidFromUrl } from './herolook';
import { armFromUrl, glowFromUrl, lookFromUrl, armHero, classFromUrl, tierFromUrl, weaponFromUrl, RING_COL, type Armed } from './weapons3d';

export interface StageOptions {
  size?: number;          // largest dimension after normalising, in world units (default 2)
  spin?: number;          // turntable speed in radians per second; 0 = still (default 0.5)
  drag?: boolean;         // let the player rotate the model by dragging (default true)
  clip?: string | number; // animation clip to play by name or index (default first clip, if any)
  tilt?: number;          // camera elevation in radians (default 0.18)
  zoom?: number;          // >1 moves the camera closer than the bounding-sphere fit (default 1)
  bright?: boolean;       // showcase light: stronger sky fill and a soft front fill, for cards on a dark backdrop
  weapon?: string | false; // v17: class whose weapon the hero holds (default: from a /models/heroes/<class>.glb url); false = none
  /** v17 round 3: frame the body (not its bounding sphere) so it fills this share of the stage's height, feet clear of any
   *  controls laid over the stage's bottom, on a lit floor disc with a tier ring and a rim light in the tier colour.
   *  Default 0.8 on the showcase (bright) stage, off elsewhere (the portrait crops keep the sphere fit and zoom). */
  fill?: number;
  /** v37: stand the body with its feet this many pixels above the stage's bottom, head near the top; no disc. */
  feet?: number;
}

export interface Stage { dispose(): void; pivot: THREE.Group; play(name: string): void; clips: string[]; /** v17: the class weapon in the hero's hands, if any. */ weapon: Armed | null }

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, Promise<THREE.Group>>();

/** The file behind a model url: a hero's tier (`t=`, v17) only changes how it is dressed, so all tiers share one load. */
/** Waits for a hero's own weapon, but not for long: without it the hero still stands there. */
export const soon = (p?: Promise<unknown>) => Promise.race([p, new Promise(r => setTimeout(r, 2500))]);
const fileOf = (url: string) => url.replace(/([?&])t=\d+&?/, '$1').replace(/([?&])hue=\d+&?/, '$1').replace(/([?&])w=[a-z]+&?/, '$1').replace(/([?&])h=[a-z]+&?/, '$1').replace(/([?&])wt=\d+&?/, '$1').replace(/([?&])wl=\d+&?/, '$1').replace(/([?&])wg=\d+&?/, '$1').replace(/[?&]$/, '');

// v19: a hero's own accent on its class model (`hue=` in the url, data.ts HERO_HUE). The saturated rune light in the
// colour map (cyan ~186 and violet ~275) turns by (hue - 186); brass, steel, leather and skin stay. One canvas per
// texture and hue, shared by every mount.
export const hueFromUrl = (url: string) => { const m = /[?&]hue=(\d+)/.exec(url); return m ? +m[1] : null; };
const hueMaps = new Map<string, THREE.Texture>();
function hueMap(t: THREE.Texture, hue: number): THREE.Texture {
  const key = t.uuid + ':' + hue, hit = hueMaps.get(key); if (hit) return hit;
  const img = t.image as CanvasImageSource & { width: number; height: number }; if (!img?.width) return t;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(img, 0, 0); const id = x.getImageData(0, 0, c.width, c.height), q = id.data, dh = (hue - 186) / 360;
  for (let i = 0; i < q.length; i += 4) {
    const r = q[i] / 255, g = q[i + 1] / 255, b = q[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.18 || mx < 0.3) continue;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; if (h < 160 || h > 320) continue;
    const l = (mx + mn) / 2, sat = d / (1 - Math.abs(2 * l - 1) || 1), hh = ((h / 360 + dh) % 1 + 1) % 1;
    const C = (1 - Math.abs(2 * l - 1)) * sat, X2 = C * (1 - Math.abs((hh * 6) % 2 - 1)), m = l - C / 2, k = Math.floor(hh * 6) % 6;
    const [rr, gg, bb] = [[C, X2, 0], [X2, C, 0], [0, C, X2], [0, X2, C], [X2, 0, C], [C, 0, X2]][k];
    q[i] = (rr + m) * 255; q[i + 1] = (gg + m) * 255; q[i + 2] = (bb + m) * 255;
  }
  x.putImageData(id, 0, 0);
  const n = new THREE.CanvasTexture(c); n.flipY = t.flipY; n.colorSpace = t.colorSpace; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.channel = t.channel;
  n.anisotropy = t.anisotropy; n.needsUpdate = true; hueMaps.set(key, n); return n;
}
/** Give a cloned hero its own rune colour (materials are cloned, the source model is left as it is). */
export function recolour(model: THREE.Object3D, hue: number | null) {
  if (hue === null) return;
  model.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const mats = ([] as THREE.Material[]).concat(m.material).map(mt => {
      const s = mt as THREE.MeshStandardMaterial; if (!s.map && !s.emissiveMap) return mt;
      const c = s.clone(); if (s.map) c.map = hueMap(s.map, hue); if (s.emissiveMap) c.emissiveMap = hueMap(s.emissiveMap, hue); return c;
    });
    m.material = Array.isArray(m.material) ? mats : mats[0];
  });
}
export function load(url: string): Promise<THREE.Group> {
  url = fileOf(url);
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url).then(g => {
    // Meshy idle and victory clips turn the hips around the vertical axis over time, so a still hero
    // slowly faces away from the camera. Keep the hips' lean and sway but hold their heading at the first frame.
    const q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const c of g.animations) if (/^(idle|victory)$/.test(c.name)) for (const t of c.tracks) {
      if (!/hips\.quaternion$/i.test(t.name)) continue;
      const v = t.values; let y0: number | null = null;
      for (let i = 0; i < v.length; i += 4) {
        q.set(v[i], v[i + 1], v[i + 2], v[i + 3]); e.setFromQuaternion(q, 'YXZ');
        if (y0 === null) y0 = e.y; e.y = y0; q.setFromEuler(e); v[i] = q.x; v[i + 1] = q.y; v[i + 2] = q.z; v[i + 3] = q.w;
      }
    }
    (g.scene as any).userData.clips = g.animations;
    return g.scene;
  }));
  return cache.get(url)!;
}

/** Wrap `object` in a pivot so it is centred on the vertical axis, stands on y = 0 and has its largest side = size. */
export function normalise(object: THREE.Object3D, size = 2): THREE.Group {
  // Measure in the space of the future pivot: detach first so the box is not skewed by an old parent's transform.
  object.removeFromParent();
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object, true);
  const dims = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  const scale = size / Math.max(dims.x, dims.y, dims.z, 1e-6);
  object.position.sub(new THREE.Vector3(centre.x, box.min.y, centre.z));
  const pivot = new THREE.Group();
  pivot.add(object);
  pivot.scale.setScalar(scale); pivot.userData.size = size;
  return pivot;
}

/** v44: the hero's own head and things (herolook.ts) on a normalised class model. */
export const dress = (model: THREE.Object3D, pivot: THREE.Group, hid: string | null, body?: string) => dressHero(model, pivot, hid, body, load, normalise).catch(e => console.warn('[look]', hid, e));

/** v17 round 3: the box of what is actually drawn of a (skinned) model, in `space`'s frame: only vertices that a
 *  triangle still uses (the parts stow() dropped from the index don't count), posed by the current skeleton. Box3's
 *  setFromObject counts every vertex, so a warden measured with its removed tower shield framed small and off-centre.
 *  `skip` leaves out meshes under it (the held weapon). */
export function bodyBox(model: THREE.Object3D, space: THREE.Object3D, skip?: (o: THREE.Object3D) => boolean): THREE.Box3 {
  const box = new THREE.Box3(), v = new THREE.Vector3(), inv = new THREE.Matrix4();
  model.updateMatrixWorld(true); space.updateMatrixWorld(true); inv.copy(space.matrixWorld).invert();
  model.traverse(o => {
    const m = o as THREE.SkinnedMesh; if (!m.isMesh || o.userData.fx || !o.visible || skip?.(o)) return;
    const pos = m.geometry.attributes.position; if (!pos) return;
    const idx = m.geometry.index, n = idx ? idx.count : pos.count, seen = new Uint8Array(pos.count);
    for (let i = 0; i < n; i++) {
      const j = idx ? idx.getX(i) : i; if (seen[j]) continue; seen[j] = 1;
      v.fromBufferAttribute(pos, j); if (m.isSkinnedMesh) m.applyBoneTransform(j, v);
      box.expandByPoint(v.applyMatrix4(m.matrixWorld).applyMatrix4(inv));
    }
  });
  return box;
}

/** v78: a hero's own model on the card. The stage's lights are set for the darker class bodies: here they bleached the
 *  painted steel and the hair, so the colours go deeper and the sheen of the plate lies on them more thinly. */
function cardLook(root: THREE.Object3D) {
  root.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (!m?.userData?.own || !m.isMeshStandardMaterial || m.userData.card) return;
    const k = (o as THREE.SkinnedMesh).isSkinnedMesh ? '.5' : '.85'; m.userData.card = true; // a flat hammer face throws the whole key light back
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>\n\tdiffuseColor.rgb = pow(max(vec3(0.0), mix(vec3(dot(diffuseColor.rgb, vec3(.333))), diffuseColor.rgb, 1.12)), vec3(1.25)) * ${(1.05 * Math.min(1.25, m.userData.lift ?? 1)).toFixed(2)};`)
      .replace('#include <opaque_fragment>', `outgoingLight -= totalSpecular * ${k};\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'own-card' + k + (m.userData.lift ?? 1); m.needsUpdate = true; });
}
/** Render the GLB at `url` into `host`. Falls back silently (host keeps its 2D art) if WebGL or the file fails. */
export async function mountModel(host: HTMLElement, url: string, opt: StageOptions = {}): Promise<Stage | null> {
  const { size = 2, spin = 0.5, drag = true, clip, tilt = 0.18, zoom = 1, bright = false, weapon } = opt;
  const fill = opt.fill ?? (bright ? 0.8 : 0);
  let source: THREE.Group;
  try { source = await load(url); } catch { return null; }

  const canvas = document.createElement('canvas');
  canvas.className = 'model3d';
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch { return null; }
  renderer.setPixelRatio(crisp(3));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  let env: THREE.Texture | null = null;
  // Same light rig as scene3d.ts (cool fill, warm forge key from the upper left, rift-teal rim), so models match the arena.
  const sky = new THREE.HemisphereLight(0x8a96a8, PAL.slate, 1.3); scene.add(sky);
  const key = new THREE.DirectionalLight(0xffd2a8, 2.4); key.position.set(-4, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(PAL.tide, 1.6); rim.position.set(3, 3, -5); scene.add(rim);
  if (bright || opt.feet) {
    // The card showcase sits on a dark tier backdrop: lift the shadows and add a soft fill from the camera side.
    scene.add(new THREE.HemisphereLight(0xdfe6f2, 0x3a4252, 1.1));
    scene.add(new THREE.AmbientLight(0xffffff, 0.22)); // p10 r4: less flat fill, so the runes and the steel read
    const fill = new THREE.DirectionalLight(0xf2eee8, 1.5); fill.position.set(1.5, 2.5, 6); scene.add(fill);
    const warm = new THREE.DirectionalLight(0xf2e2cc, 0.75); rim.intensity = 2.4; warm.position.set(-3, 3.5, 6); scene.add(warm); // v20 r8: the portrait's warm front-left key
  }
  // Metal armour and the weapons' gunmetal read black without something to reflect: a soft studio room, made once per
  // stage (brighter on the showcase cards).
  try { const pm = new THREE.PMREMGenerator(renderer); env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); scene.environment = env; scene.environmentIntensity = bright || opt.feet ? 0.55 : 0.35; } catch { /* no PMREM */ }

  // Clone so the cached original stays untouched. SkeletonUtils rebinds bones, so rigged Meshy characters animate correctly.
  const model = cloneSkinned(source) as THREE.Group;
  recolour(model, hueFromUrl(url));
  const pivot = normalise(model, size), hid = hidFromUrl(url);
  await dress(model, pivot, hid, classFromUrl(url));
  scene.add(pivot);

  const cam = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
  const view = new THREE.Vector3(0, Math.sin(tilt), Math.cos(tilt)); // unit direction from the centre to the camera

  const clips: THREE.AnimationClip[] = (source as any).userData.clips ?? [];
  const mixer = clips.length ? new THREE.AnimationMixer(model) : null;
  const chosen = typeof clip === 'string' ? THREE.AnimationClip.findByName(clips, clip) : clips[clip ?? 0];
  let curAct: THREE.AnimationAction | null = null;
  // v17: a rigged hero holds its class weapon (weapons3d.ts), added after framing so the hero keeps its place in the frame.
  // Its "attack" is the weapon's own strike (the clip's empty-handed swing is not played) and "victory" raises the weapon.
  let armed: Armed | null = null;
  // v17: every hero of a class shares its model; the tier shows in the weapon's metal and runes and (round 3) as a ring
  // and rim light on the stage, never as a tint over the body.
  const tier = tierFromUrl(url);
  if (mixer && weapon !== false) armed = armHero(model, pivot, weapon || classFromUrl(url), { reduced: () => reduced, tier, arm: armFromUrl(url), look: lookFromUrl(url), glow: glowFromUrl(url), wcls: weapon ? undefined : weaponFromUrl(url), own: OWN[hid ?? ''], gear: GEAR[hid ?? ''] });
  await soon(armed?.ready); // v77: a hero's own weapon counts in the frame
  if (hid && OWN[hid]) { cardLook(pivot); armed?.ready.then(() => cardLook(pivot)).catch(() => { /* it fights with the class weapon */ }); }
  // Frame from the bounding sphere of the normalised model; or (fill) from the body as drawn, after armHero has stowed
  // the slung weapon (its triangles no longer count), posed in the first frame of the stage's clip.
  if (mixer && chosen) { const a = mixer.clipAction(chosen); a.play(); mixer.update(0); a.stop(); }
  const body = fill || opt.feet ? bodyBox(model, pivot) : null;
  // The held weapon may rise above the head (the oracle's staff, the smith's hammer): its top stays in the frame too.
  let top = body ? body.max.y : 0;
  if (body && armed) { armed.update(0); const wb = new THREE.Box3(); for (const c of pivot.children) if (c !== model) wb.expandByObject(c); if (!wb.isEmpty()) top = Math.max(top, wb.max.y / pivot.scale.x); } // wb is in world units, the body box in the pivot's
  if (body && hid && OWN[hid]) top = Math.max(top, body.min.y + (body.max.y - body.min.y) * 1.16); // v78: room for a raised weapon, and one size on the card for all of them
  const sphere = (body && !body.isEmpty() ? body.clone().applyMatrix4(pivot.matrixWorld) : new THREE.Box3().setFromObject(pivot)).getBoundingSphere(new THREE.Sphere());
  // v80: on the showcase the forge key throws real shadows: the weapon's on the armour, the armour's on itself, the figure's on
  // the floor. Less light from everywhere, so they are not washed out.
  if (fill && body && !body.isEmpty() && armed) {
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 3; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012;
    const k = pivot.scale.x, h = Math.max(top, body.max.y) * k, w = h * 0.75; key.position.set(-2.6, h * 0.55 + 5.2, 4.4); key.target.position.set(0, h * 0.5, 0); scene.add(key.target);
    Object.assign(key.shadow.camera, { left: -w, right: w, top: w, bottom: -w, near: 1, far: 14 }); key.shadow.camera.updateProjectionMatrix();
    const cast = () => pivot.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.fx) { m.castShadow = true; m.receiveShadow = true; } }); cast(); armed.ready.then(cast).catch(() => { /* the class weapon stays */ });
    key.intensity = 3.9; for (const l of scene.children) { const a = l as THREE.Light; if (a === key || a === rim || !a.isLight) continue; a.intensity *= a === sky || (a as THREE.HemisphereLight).isHemisphereLight || (a as THREE.AmbientLight).isAmbientLight ? 0.5 : 0.62; } scene.environmentIntensity *= 0.85;
  }
  // The showcase floor: a dark stone disc with a soft contact shadow, the tier ring on it and a rim light in the tier colour.
  const extra: { dispose(): void }[] = [], soles: { bone: THREE.Object3D; blot: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; rest: number }[] = [];
  if (fill && body && !body.isEmpty()) {
    const k = pivot.scale.x, foot = Math.max(body.max.x - body.min.x, body.max.z - body.min.z) * k;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 63);
    g.addColorStop(0, 'rgba(92,100,122,.78)'); g.addColorStop(0.45, 'rgba(70,78,98,.66)'); g.addColorStop(0.8, 'rgba(58,66,82,.3)'); // v80: lit stone, so the shadow on it shows
    g.addColorStop(1, 'rgba(58,66,82,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const ft = new THREE.CanvasTexture(c); ft.colorSpace = THREE.SRGBColorSpace;
    const fm = new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, toneMapped: false });
    const fg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), floor = new THREE.Mesh(fg, fm);
    floor.scale.setScalar(Math.max(1.4, foot * 2.4)); floor.position.y = 0.002; floor.renderOrder = 1; scene.add(floor);
    extra.push(ft, fm, fg);
    const sg = new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), shm = new THREE.ShadowMaterial({ color: 0x04050a, opacity: 0.6, depthWrite: false }), sh = new THREE.Mesh(sg, shm); sh.position.y = 0.004; sh.renderOrder = 1; sh.receiveShadow = true; scene.add(sh); extra.push(sg, shm);
    // v80: a dark blot under each boot, gone as the boot leaves the floor.
    const bc = document.createElement('canvas'); bc.width = bc.height = 64; const bx = bc.getContext('2d')!, bg = bx.createRadialGradient(32, 32, 4, 32, 32, 32);
    bg.addColorStop(0, 'rgba(3,4,8,.95)'); bg.addColorStop(0.5, 'rgba(3,4,8,.6)'); bg.addColorStop(1, 'rgba(3,4,8,0)'); bx.fillStyle = bg; bx.fillRect(0, 0, 64, 64); const bt = new THREE.CanvasTexture(bc); extra.push(bt);
    model.traverse(o => { if (!(o as THREE.Bone).isBone || !/foot$/i.test(o.name)) return;
      const geo = new THREE.PlaneGeometry(0.34, 0.46).rotateX(-Math.PI / 2), mat = new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, toneMapped: false }), blot = new THREE.Mesh(geo, mat);
      blot.renderOrder = 1; scene.add(blot); extra.push(geo, mat); soles.push({ bone: o, blot, rest: o.getWorldPosition(new THREE.Vector3()).y }); });
    // v18: on the card stage the tier is a thin rim on the dark stone disc (60%), not the run's glowing floor ring.
    if (RING_COL[tier]) { const rr = Math.min(0.62, Math.max(0.42, foot * 0.55)), rg = new THREE.RingGeometry(rr * 0.95, rr, 96).rotateX(-Math.PI / 2);
      const rm = new THREE.MeshBasicMaterial({ color: RING_COL[tier], transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
      const rim = new THREE.Mesh(rg, rm); rim.position.y = 0.006; rim.renderOrder = 2; scene.add(rim); extra.push(rg, rm); }
    const tc = RING_COL[tier] || 0x8e96a8, back = new THREE.DirectionalLight(tc, tier ? 2.2 : 1.2); back.position.set(-2.5, 2.2, -4); scene.add(back);
    const front = new THREE.DirectionalLight(0xc8d2e6, 0.9); front.position.set(1.5, 2, 4); scene.add(front);
    const face = new THREE.SpotLight(0xffd89a, 6, 0, 0.35, 0.6, 1); face.position.set(0.4, body.max.y * k * 0.95, 2.4); face.target.position.set(0, body.max.y * k * 0.85, 0); scene.add(face, face.target); // v18 pass 6: a warm face light, so the hood is not a dark blob
    // v18: the run's cool fill, so dark armour reads on the card stage too
  }
  // v18: the stage frames the body tight (about 65% of its height) and keeps that framing for every move, Strike included.
  const wideK = 1.15;
  let walking = false, cheering = false, wide = 1, need = 1, feetY = -0.9;
  const held = new THREE.Box3(), at = new THREE.Vector3();
  /** v80: a cheer lifts the weapon high: the view opens just enough for all of it, the feet stay where they are. */
  const openUp = (dt: number) => {
    if (cheering && armed) {
      held.makeEmpty(); for (const c of pivot.children) if (c !== model && c.visible) held.expandByObject(c);
      if (!held.isEmpty()) {
        cam.zoom = 1; cam.updateProjectionMatrix(); feetY = at.set(0, 0, 0).project(cam).y;
        const ny = at.set((held.min.x + held.max.x) / 2, held.max.y, held.max.z).project(cam).y, nx = Math.max(Math.abs(at.set(held.min.x, held.max.y, held.max.z).project(cam).x), Math.abs(at.set(held.max.x, held.max.y, held.max.z).project(cam).x));
        need = Math.max(0.6, Math.min(need, ny > feetY ? (0.95 - feetY) / (ny - feetY) : 1, 0.97 / Math.max(0.01, nx)));
      }
    } else need = 1;
    if (wide === 1 && need === 1 && cam.zoom === 1) return;
    wide = reduced ? need : THREE.MathUtils.damp(wide, need, 9, dt); if (Math.abs(wide - need) < 0.002) wide = need;
    cam.zoom = wide; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[9] -= feetY * (1 - wide); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  };
  const play = (name: string) => {
    if (armed && /attack/i.test(name)) { armed.attack(); armed.cheer(false); cheering = false; return; }
    cheering = /victory|cheer/i.test(name); armed?.cheer(cheering);
    const c = THREE.AnimationClip.findByName(clips, name); if (!mixer || !c) return;
    const a = mixer.clipAction(c);
    // Strikes and cheers play once and settle back into the idle; idle and run loop.
    if (!/idle|run|walk/i.test(name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    if (a === curAct) { a.reset().play(); return; }
    a.reset().play(); if (curAct) curAct.crossFadeTo(a, 0.2, false); curAct = a; walking = /run|walk/i.test(name);
  };
  if (mixer && chosen && !reduced) { curAct = mixer.clipAction(chosen); curAct.play(); }
  mixer?.addEventListener('finished', e => { if (e.action === curAct && chosen) play(chosen.name); });

  // Controls laid over the bottom of the stage (the move chips): the body stands above them.
  const reserve = () => {
    if (!fill) return 0;
    const hr = host.getBoundingClientRect(); let r = 0;
    for (const el of Array.from(host.children) as HTMLElement[]) {
      if (el === canvas || el.hidden || getComputedStyle(el).position !== 'absolute') continue;
      const b = el.getBoundingClientRect(); if (b.height > 0 && b.width > hr.width * 0.4 && b.top > hr.top + hr.height * 0.6) r = Math.max(r, hr.bottom - b.top + 10);
    }
    return Math.min(r, hr.height * 0.3);
  };
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.zoom = 1;
    if (fill && body && !body.isEmpty()) {
      // The body's height fills `fill` of the stage above the reserved strip; the camera looks level at its middle, so the
      // feet stand on the strip's top edge. Narrow stages fit the turning body's width (its widest radius) instead.
      const k = pivot.scale.x, bh = (body.max.y - body.min.y) * k, rad = Math.max(Math.abs(body.min.x), Math.abs(body.max.x), Math.abs(body.min.z), Math.abs(body.max.z)) * k;
      const res = reserve() / h, avail = 1 - res, tv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      // Seen a little from above (at least 10 degrees), so the floor disc reads. Solved in a few steps: the distance
      // sets the body's height on screen, the look-at height its place; the width limit can only push the camera back.
      const pitch = Math.max(tilt, 0.17), dir = new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch));
      const yF = -1 + 2 * res + 2 * (1 - fill) * avail * 0.35, yH = yF + 2 * fill * avail;
      const minD = rad * (h > 420 ? 1.0 : wideK) * 1.06 / (tv * cam.aspect) + rad, feet = new THREE.Vector3(), head = new THREE.Vector3();
      let D = Math.max(bh / (fill * avail * 2 * tv) + rad, minD), ty = (body.min.y + body.max.y) * k / 2;
      for (let i = 0; i < 24; i++) {
        cam.position.set(0, ty, 0).addScaledVector(dir, D); cam.lookAt(0, ty, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
        const nf = feet.set(0, body.min.y * k, rad * 0.5).project(cam).y, nh = head.set(0, body.max.y * k, 0).project(cam).y, nt = head.set(0, top * k, 0).project(cam).y;
        if (i < 23) { D = Math.max(minD, D * Math.max((nh - nf) / Math.max(0.05, yH - yF), (nt - nf) / Math.max(0.05, 0.94 - yF))); ty += (nf - yF) * D * tv * 0.9; }
      }
      cam.position.set(0, ty, 0).addScaledVector(dir, D); cam.lookAt(0, ty, 0); cam.updateProjectionMatrix();
      return;
    }
    if (opt.feet && body && !body.isEmpty()) {
      const k = pivot.scale.x, tv = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), y0 = body.min.y * k, y1 = body.max.y * k, f = opt.feet / h, halfW = Math.max(-body.min.x, body.max.x) * k;
      const D = Math.max((y1 - y0) / ((0.86 - f) * 2 * tv), halfW * 1.15 / (tv * cam.aspect)), ty = y0 + (0.5 - f) * 2 * tv * D;
      cam.position.set(0, ty, D); cam.lookAt(0, ty, 0); cam.updateProjectionMatrix(); return;
    }
    // Fit the sphere into the narrower of the vertical and horizontal half-angles (portrait frames are width-limited).
    const vHalf = THREE.MathUtils.degToRad(cam.fov / 2);
    const half = Math.min(vHalf, Math.atan(Math.tan(vHalf) * cam.aspect));
    const dist = sphere.radius / Math.sin(half) * 1.1 / zoom;
    cam.position.copy(sphere.center).addScaledVector(view, dist);
    cam.lookAt(sphere.center); cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  // The move chips show once the stage is ready: frame again when anything over the stage appears or goes.
  const mo = fill ? new MutationObserver(() => resize()) : null; mo?.observe(host, { attributes: true, attributeFilter: ['hidden'], subtree: true, childList: true });

  let dragging = false, lastX = 0, velocity = 0;
  const down = (e: PointerEvent) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (!dragging) return; const dx = (e.clientX - lastX) * 0.01; lastX = e.clientX; pivot.rotation.y += dx; velocity = dx * 60; };
  const up = () => { dragging = false; };
  if (drag) { canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); canvas.style.touchAction = 'pan-y'; }

  const clock = new THREE.Clock();
  let alive = true, visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(host);
  renderer.setAnimationLoop(() => {
    if (!alive || !visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!dragging) {
      velocity *= 0.92;
      pivot.rotation.y += (reduced ? 0 : spin) * dt + velocity * dt;
    }
    mixer?.update(dt);
    armed?.update(dt, undefined, walking);
    for (const s of soles) { s.bone.getWorldPosition(at); s.blot.position.set(at.x, 0.005, at.z); s.blot.rotation.y = pivot.rotation.y; s.blot.material.opacity = Math.max(0, 1 - Math.max(0, at.y - s.rest) * 5); }
    openUp(dt);
    renderer.render(scene, cam);
  });

  return {
    pivot, play, clips: clips.map(c => c.name), weapon: armed,
    dispose() {
      alive = false; renderer.setAnimationLoop(null); ro.disconnect(); io.disconnect(); mo?.disconnect(); for (const e of extra) e.dispose();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      armed?.dispose(); mixer?.stopAllAction(); mixer?.uncacheRoot(model);
      model.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
      env?.dispose(); renderer.forceContextLoss(); renderer.dispose(); canvas.remove();
    },
  };
}
