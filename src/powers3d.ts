// What a superpower throws, raises or calls, as real things in the hall (v37): modelled in Blender (art-src/foes, set
// "powers"), drawn many at a time. A shape in one colour is a set of its own, made the first time it is asked for.
import * as THREE from 'three';
import type { FoeKit } from './foes3d';

export type PowKind = 'spike' | 'plate' | 'blade' | 'mine' | 'mill' | 'harpoon' | 'stone' | 'bee' | 'leaf' | 'hammer' | 'bell' | 'lantern' | 'stake' | 'frost';
const ART: Record<PowKind, number> = { spike: 110, plate: 111, blade: 112, mine: 113, mill: 114, harpoon: 115, stone: 116, bee: 117, leaf: 118, hammer: 119, bell: 120, lantern: 121, stake: 122, frost: 123 };
/** these turn round their middle; the rest stand on the floor */
const MIDDLE = new Set<PowKind>(['blade', 'mill', 'bee', 'leaf', 'plate', 'harpoon']);
const CAP = 72;

export interface Powers3D {
  /** One thing this frame: room units, its height s, turned yaw, then pitched, then rolled (radians). */
  add(kind: PowKind, hue: number, x: number, h: number, z: number, s: number, yaw: number, pitch: number, roll: number): void;
  flush(): void; dispose(): void;
}

export function powers3d(scene: THREE.Scene, kit: FoeKit): Powers3D {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), v = new THREE.Vector3(), MID = new THREE.Matrix4().makeTranslation(0, -0.5, 0);
  interface Set3 { body: THREE.InstancedMesh; ink: THREE.InstancedMesh; mat: THREE.Material; n: number }
  const sets = new Map<string, Set3>();
  const make = (kind: PowKind, hue: number): Set3 => {
    const r = kit.prop(ART[kind], new THREE.Color(hue)), one = (mat: THREE.Material) => { const im = new THREE.InstancedMesh(r.geo, mat, CAP); im.count = 0; im.frustumCulled = false; im.renderOrder = 2; scene.add(im); return im; };
    const body = one(r.mat), ink = one(r.ink); ink.instanceMatrix = body.instanceMatrix; return { body, ink, mat: r.mat, n: 0 };
  };
  return {
    add(kind, hue, x, h, z, s, yaw, pitch, roll) {
      if (s < 0.01) return; const id = kind + hue; let r = sets.get(id); if (!r) sets.set(id, r = make(kind, hue)); if (r.n >= CAP) return;
      e.set(pitch, yaw, roll, 'YXZ'); q.setFromEuler(e); m.compose(p.set(x, 0.05 + h, z), q, v.set(s, s, s)); if (MIDDLE.has(kind)) m.multiply(MID); r.body.setMatrixAt(r.n++, m);
    },
    flush() { for (const r of sets.values()) { r.body.count = r.ink.count = r.n; r.body.visible = r.ink.visible = r.n > 0; if (r.n) r.body.instanceMatrix.needsUpdate = true; r.n = 0; } },
    dispose() { for (const r of sets.values()) { scene.remove(r.body, r.ink); r.body.dispose(); r.ink.dispose(); r.mat.dispose(); } sets.clear(); },
  };
}
