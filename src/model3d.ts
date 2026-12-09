// 3D model stage for GLB assets (Meshy exports). Lazy-loaded like fx.ts.
// Every model is normalised the same way, so any GLB behaves correctly whatever its origin, scale or axis:
//   1. Pivot: the model is wrapped in a pivot group and shifted so its bounding-box centre sits on the
//      vertical axis (x = z = 0) and its lowest point sits on the floor (y = 0). Rotation then turns it
//      around its own centre, never around a corner or a far-away origin.
//   2. Scale: the largest dimension is scaled to `size` world units, so a sword and a chest fill the frame alike.
//   3. Camera: framed from the bounding sphere, so nothing is cropped at any aspect ratio.
//   4. Animation: clips baked in by Meshy rigging/animation play through an AnimationMixer.
import * as THREE from 'three';
import { PAL } from './scene3d';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { armHero, classFromUrl, tierFromUrl, trimHero, type Armed } from './weapons3d';

export interface StageOptions {
  size?: number;          // largest dimension after normalising, in world units (default 2)
  spin?: number;          // turntable speed in radians per second; 0 = still (default 0.5)
  drag?: boolean;         // let the player rotate the model by dragging (default true)
  clip?: string | number; // animation clip to play by name or index (default first clip, if any)
  tilt?: number;          // camera elevation in radians (default 0.18)
  zoom?: number;          // >1 moves the camera closer than the bounding-sphere fit (default 1)
  bright?: boolean;       // showcase light: stronger sky fill and a soft front fill, for cards on a dark backdrop
  weapon?: string | false; // v17: class whose weapon the hero holds (default: from a /models/heroes/<class>.glb url); false = none
}

export interface Stage { dispose(): void; pivot: THREE.Group; play(name: string): void; clips: string[]; /** v17: the class weapon in the hero's hands, if any. */ weapon: Armed | null }

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, Promise<THREE.Group>>();

/** The file behind a model url: a hero's tier (`t=`, v17) only changes how it is dressed, so all tiers share one load. */
const fileOf = (url: string) => url.replace(/([?&])t=\d+&?/, '$1').replace(/[?&]$/, '');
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
  pivot.scale.setScalar(scale);
  return pivot;
}

/** Render the GLB at `url` into `host`. Falls back silently (host keeps its 2D art) if WebGL or the file fails. */
export async function mountModel(host: HTMLElement, url: string, opt: StageOptions = {}): Promise<Stage | null> {
  const { size = 2, spin = 0.5, drag = true, clip, tilt = 0.18, zoom = 1, bright = false, weapon } = opt;
  let source: THREE.Group;
  try { source = await load(url); } catch { return null; }

  const canvas = document.createElement('canvas');
  canvas.className = 'model3d';
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  let env: THREE.Texture | null = null;
  // Same light rig as scene3d.ts (cool fill, warm forge key from the upper left, rift-teal rim), so models match the arena.
  scene.add(new THREE.HemisphereLight(0x8a96a8, PAL.slate, 1.3));
  const key = new THREE.DirectionalLight(0xffd2a8, 2.4); key.position.set(-4, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(PAL.tide, 1.6); rim.position.set(3, 3, -5); scene.add(rim);
  if (bright) {
    // The card showcase sits on a dark tier backdrop: lift the shadows and add a soft fill from the camera side.
    scene.add(new THREE.HemisphereLight(0xdfe6f2, 0x3a4252, 1.1));
    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const fill = new THREE.DirectionalLight(0xfff1e0, 1.5); fill.position.set(1.5, 2.5, 6); scene.add(fill);
  }
  // Metal armour and the weapons' gunmetal read black without something to reflect: a soft studio room, made once per
  // stage (brighter on the showcase cards).
  try { const pm = new THREE.PMREMGenerator(renderer); env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); scene.environment = env; scene.environmentIntensity = bright ? 0.55 : 0.35; } catch { /* no PMREM */ }

  // Clone so the cached original stays untouched. SkeletonUtils rebinds bones, so rigged Meshy characters animate correctly.
  const model = cloneSkinned(source) as THREE.Group;
  const pivot = normalise(model, size);
  scene.add(pivot);

  // Frame from the bounding sphere of the normalised model.
  const sphere = new THREE.Box3().setFromObject(pivot).getBoundingSphere(new THREE.Sphere());
  const cam = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
  const view = new THREE.Vector3(0, Math.sin(tilt), Math.cos(tilt)); // unit direction from the centre to the camera

  const clips: THREE.AnimationClip[] = (source as any).userData.clips ?? [];
  const mixer = clips.length ? new THREE.AnimationMixer(model) : null;
  const chosen = typeof clip === 'string' ? THREE.AnimationClip.findByName(clips, clip) : clips[clip ?? 0];
  let curAct: THREE.AnimationAction | null = null;
  // v17: a rigged hero holds its class weapon (weapons3d.ts), added after framing so the hero keeps its place in the frame.
  // Its "attack" is the weapon's own strike (the clip's empty-handed swing is not played) and "victory" raises the weapon.
  let armed: Armed | null = null;
  // v17: every hero of a class shares its model; the tier shows as a rim of tier colour and the weapon's metal and runes.
  const tier = tierFromUrl(url), untrim = trimHero(model, tier);
  if (mixer && weapon !== false) armed = armHero(model, pivot, weapon || classFromUrl(url), { reduced: () => reduced, tier });
  const play = (name: string) => {
    if (armed && /attack/i.test(name)) { armed.attack(); armed.cheer(false); return; }
    armed?.cheer(/victory|cheer/i.test(name));
    const c = THREE.AnimationClip.findByName(clips, name); if (!mixer || !c) return;
    const a = mixer.clipAction(c);
    // Strikes and cheers play once and settle back into the idle; idle and run loop.
    if (!/idle|run|walk/i.test(name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    if (a === curAct) { a.reset().play(); return; }
    a.reset().play(); if (curAct) curAct.crossFadeTo(a, 0.2, false); curAct = a;
  };
  if (mixer && chosen && !reduced) { curAct = mixer.clipAction(chosen); curAct.play(); }
  mixer?.addEventListener('finished', e => { if (e.action === curAct && chosen) play(chosen.name); });

  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    // Fit the sphere into the narrower of the vertical and horizontal half-angles (portrait frames are width-limited).
    const vHalf = THREE.MathUtils.degToRad(cam.fov / 2);
    const half = Math.min(vHalf, Math.atan(Math.tan(vHalf) * cam.aspect));
    const dist = sphere.radius / Math.sin(half) * 1.1 / zoom;
    cam.position.copy(sphere.center).addScaledVector(view, dist);
    cam.lookAt(sphere.center); cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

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
    armed?.update(dt);
    renderer.render(scene, cam);
  });

  return {
    pivot, play, clips: clips.map(c => c.name), weapon: armed,
    dispose() {
      alive = false; renderer.setAnimationLoop(null); ro.disconnect(); io.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      armed?.dispose(); untrim(); mixer?.stopAllAction(); mixer?.uncacheRoot(model);
      model.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
      env?.dispose(); renderer.forceContextLoss(); renderer.dispose(); canvas.remove();
    },
  };
}
