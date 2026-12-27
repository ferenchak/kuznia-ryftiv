// One 3D look for every Three.js view in Riftforge (combat arena now, models and map later).
// Shared here, so all scenes match: the same light rig, the same toon materials with a three-step ramp,
// the same ink outline and the same palette as the 2D interface (see the header of style.css).
import * as THREE from 'three';

export const PAL = {
  slate: 0x12161d, anvil: 0x1b212b, seam: 0x2c3442, bone: 0xece4d4,
  heat: 0xff7a2f, heat2: 0xffb24a, tide: 0x4fd6c8, gold: 0xe3b95c, ink: 0x07090c,
};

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
