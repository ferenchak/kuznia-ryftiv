// One 3D look for every Three.js view in Riftforge (combat arena now, models and map later).
// Shared here, so all scenes match: the same light rig, the same toon materials with a three-step ramp,
// the same ink outline and the same palette as the 2D interface (see the header of style.css).
import * as THREE from 'three';

export const PAL = {
  slate: 0x12161d, anvil: 0x1b212b, seam: 0x2c3442, bone: 0xece4d4,
  heat: 0xff7a2f, heat2: 0xffb24a, tide: 0x4fd6c8, gold: 0xe3b95c, ink: 0x07090c,
};

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let ramp: THREE.DataTexture | null = null;
function toonRamp() {
  if (ramp) return ramp;
  const d = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]);
  ramp = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
  return ramp;
}

/** Matte toon material from the shared ramp. `glow` makes it self-lit (crystals, hot metal). */
export function toon(color: number, glow = 0): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(), emissive: glow ? color : 0x000000, emissiveIntensity: glow });
}

const inkMat = new THREE.MeshBasicMaterial({ color: PAL.ink, side: THREE.BackSide });
/** Ink outline: an inverted hull a little larger than the mesh. Adds it as a child and returns the mesh. */
export function inked<T extends THREE.Mesh>(mesh: T, width = 0.045): T {
  const hull = new THREE.Mesh(mesh.geometry, inkMat);
  mesh.geometry.computeBoundingSphere();
  const r = mesh.geometry.boundingSphere?.radius || 1;
  hull.scale.setScalar(1 + width / r);
  mesh.add(hull);
  mesh.castShadow = true;
  return mesh;
}

/** Convenience: an inked toon mesh. */
export function part(geo: THREE.BufferGeometry, color: number, glow = 0, width = 0.045) {
  return inked(new THREE.Mesh(geo, toon(color, glow)), width);
}

export interface Stage {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer; canvas: HTMLCanvasElement;
  onFrame(fn: (t: number, dt: number) => void): void;
  dispose(): void;
}

/** Canvas filling `host`, with the shared light rig, a floor disc and a render loop that pauses when hidden. */
export function createStage(host: HTMLElement, opt: { cam?: [number, number, number]; look?: [number, number, number]; fov?: number; floor?: number } = {}): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement; canvas.className = 'stage3d';
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(PAL.slate, 9, 20);
  const camera = new THREE.PerspectiveCamera(opt.fov ?? 32, 1, 0.1, 60);
  camera.position.set(...(opt.cam ?? [0, 2.8, 7.2]));
  camera.lookAt(new THREE.Vector3(...(opt.look ?? [0, 0.7, 0])));

  // Light rig: cool sky fill, warm forge key from the upper left (casts shadows), rift-teal rim from behind.
  scene.add(new THREE.HemisphereLight(0x3a4658, PAL.slate, 1.1));
  const key = new THREE.DirectionalLight(0xffd2a8, 2.2);
  key.position.set(-4, 6, 4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
  scene.add(key);
  const rim = new THREE.DirectionalLight(PAL.tide, 1.4); rim.position.set(3, 3, -5); scene.add(rim);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(opt.floor ?? 4.6, 48), toon(PAL.anvil));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const ring = new THREE.Mesh(new THREE.RingGeometry((opt.floor ?? 4.6) - 0.06, opt.floor ?? 4.6, 64), new THREE.MeshBasicMaterial({ color: PAL.seam }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.005; scene.add(ring);

  const fns: ((t: number, dt: number) => void)[] = [];
  let raf = 0, last = performance.now(), alive = true;
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  const loop = (now: number) => {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!document.hidden) { fns.forEach(f => f(now / 1000, dt)); renderer.render(scene, camera); }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return {
    scene, camera, renderer, canvas,
    onFrame: fn => { fns.push(fn); },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => x !== inkMat && x?.dispose()); } });
      renderer.forceContextLoss(); renderer.dispose(); canvas.remove();
    },
  };
}
