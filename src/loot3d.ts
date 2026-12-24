// What a run drops, as real things on the floor (v36): splinters, coins, ore, draughts, Rift Hearts and keys from the
// same modelled set as the purse icons (art-src/foes, set "loot"). Two draw calls a kind, a glow on the floor under
// each, and a shaft of light over the rare ones, so they are seen across the hall.
import * as THREE from 'three';
import type { FoeKit } from './foes3d';

export type LootKind = 'xp' | 'gold' | 'ore' | 'heal' | 'heart' | 'key';
/** art: the model; size: its height in room units; hue: its light; cap: how many at once; stand: it stays upright. */
const KIND: Record<LootKind, { art: number; size: number; hue: number; cap: number; rare?: boolean; flat?: boolean }> = {
  xp: { art: 81, size: 0.37, hue: 0x18c8bc, cap: 270 }, gold: { art: 80, size: 0.24, hue: 0xffa820, cap: 120, flat: true }, ore: { art: 82, size: 0.46, hue: 0xff9020, cap: 24, rare: true },
  heal: { art: 83, size: 0.44, hue: 0x18b030, cap: 24 }, heart: { art: 84, size: 0.50, hue: 0xff3468, cap: 12, rare: true }, key: { art: 85, size: 0.56, hue: 0x8a5cff, cap: 12, rare: true } };
const GLOW: Record<LootKind, number> = { xp: 0x3fe6d0, gold: 0xffb02e, ore: 0xff9a2e, heal: 0x6cff6a, heart: 0xff5a88, key: 0xffd070 };

export interface Loot3D {
  /** One thing this frame: x, z on the floor and h above it (room units), k its size (0..1), spin in radians, tilt 0..1. */
  add(kind: LootKind, x: number, h: number, z: number, k: number, spin: number, tilt: number): void;
  /** Uploads what was added and starts the next frame. */
  flush(t: number): void; dispose(): void;
}

export function loot3d(scene: THREE.Scene, kit: FoeKit): Loot3D {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color(), MID = new THREE.Matrix4().makeTranslation(0, -0.5, 0); // things turn round their middle
  const inst = (g: THREE.BufferGeometry, mat: THREE.Material, n: number, order: number) => { const im = new THREE.InstancedMesh(g, mat, n); im.count = 0; im.frustumCulled = false; im.renderOrder = order; scene.add(im); return im; };
  const sets = (Object.keys(KIND) as LootKind[]).map(k => { const d = KIND[k], r = kit.prop(d.art, new THREE.Color(d.hue)), body = inst(r.geo, r.mat, d.cap, 2); return { k, d, body, mat: r.mat, n: 0 }; });
  const by = Object.fromEntries(sets.map(x => [x.k, x])) as Record<LootKind, typeof sets[number]>;

  const uT = { value: 0 }, glowG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), GN = 400;
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false } as const;
  const glowM = new THREE.ShaderMaterial({ ...add, vertexShader: 'varying vec2 vU; varying vec3 vC; void main(){ vU = uv - .5; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vU; varying vec3 vC; void main(){ float d = length(vU) * 2.0, a = max(0.0, 1.0 - d); gl_FragColor = vec4(vC * a * a * .55, 1.0); }' });
  const glow = inst(glowG, glowM, GN, 1); glow.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(GN * 3), 3);
  const beamG = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), beamM = new THREE.ShaderMaterial({ ...add, uniforms: { uT }, vertexShader: 'varying vec2 vU; varying vec3 vC; void main(){ vU = uv; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vU; varying vec3 vC; uniform float uT; void main(){ float x = abs(vU.x - .5) * 2.0, a = pow(max(0.0, 1.0 - x), 2.2) * smoothstep(1.0, .1, vU.y) * smoothstep(0.0, .06, vU.y); a *= .82 + .18 * sin(uT * 2.2 + vU.y * 9.0); gl_FragColor = vec4(vC * a * .60, 1.0); }' });
  const BN = 48, beam = inst(beamG, beamM, BN, 4); beam.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BN * 3), 3);
  let ng = 0, nb = 0;
  return {
    add(kind, x, h, z, k, spin, tilt) {
      const r = by[kind], d = r.d; if (r.n >= d.cap || k <= 0.01) return; const sc = d.size * k;
      // a coin at rest lies down; everything else stands and leans a little toward the camera, so its face is seen
      e.set(d.flat ? -1.35 * (1 - tilt) : -0.32, spin, 0, 'YXZ'); q.setFromEuler(e); m.compose(p.set(x, 0.05 + h + sc * (d.flat ? 0.09 + 0.41 * tilt : 0.5), z), q, s.set(sc, sc, sc)).multiply(MID); r.body.setMatrixAt(r.n++, m);
      col.setHex(GLOW[kind]);
      if (ng < GN) { const w = (d.rare ? 1.15 : 0.62) * k * (1 - Math.min(0.7, h * 0.4)); q.identity(); m.compose(p.set(x, 0.052, z), q, s.set(w, 1, w)); glow.setMatrixAt(ng, m); glow.setColorAt(ng++, col); }
      if (d.rare && nb < BN && h < 0.9) { q.identity(); m.compose(p.set(x, 0.06, z - 0.05), q, s.set(0.42 * k, 1.9 * k * (1 - h / 0.9), 1)); beam.setMatrixAt(nb, m); beam.setColorAt(nb++, col); }
    },
    flush(t) {
      uT.value = t;
      for (const r of sets) { r.body.count = r.n; r.body.visible = r.n > 0; if (r.n) r.body.instanceMatrix.needsUpdate = true; r.n = 0; }
      for (const [im, n] of [[glow, ng], [beam, nb]] as const) { im.count = n; im.visible = n > 0; if (n) { im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true; } } ng = nb = 0;
    },
    dispose() { for (const r of sets) { r.body.dispose(); r.mat.dispose(); } for (const x of [glow, beam]) x.dispose(); glowG.dispose(); glowM.dispose(); beamG.dispose(); beamM.dispose(); },
  };
}
