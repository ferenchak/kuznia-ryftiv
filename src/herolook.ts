// What each hero looks like in 3D (v44). There are seven rigged class models; every hero is one of them with their own
// head (taken from any of the seven, tinted) and their own things on the head, back and shoulders, following the portrait.
// All pieces are placed in the bind pose, in the model's normalised frame (height 2, feet at 0, facing +Z), relative to
// the bone they hang on, and then ride that bone. Check them side by side: art-src/heroes44/looks.html.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { HeroClass } from './data';
import { OWN, OWN_V } from './ownmodels';

/** The hero in a model url (`h=`). */
export const hidFromUrl = (url: string) => /[?&]h=([a-z]+)/.exec(url)?.[1] ?? null;

type Mat = 'brass' | 'steel' | 'dark' | 'leather' | 'wood' | 'plank' | 'cloth' | 'fur' | 'bone' | 'fox' | 'stone' | 'moss' | 'wax' | 'cyan' | 'violet' | 'green' | 'gold' | 'crystal' | 'hair' | 'void' | 'plate' | 'skin';
type Bone = 'Head' | 'Spine' | 'LeftShoulder' | 'RightShoulder' | 'Hips' | 'Spine02';
/** One piece: geometry, material, bone, and where its centre stands from the bone (x to the hero's left, y up, z forward). */
type Piece = [THREE.BufferGeometry, Mat, Bone, number, number, number, number?, number?, number?, number?];
interface HeadPart { from: HeroClass; k?: number; y?: number; z?: number; tint?: number; /** hair colour: dark, saturated pixels only */ hair?: number; cut?: (x: number, y: number, z: number) => boolean }
export interface Look { /** null keeps the body's own head */ head?: HeadPart[]; props?: () => Piece[]; hair?: number; cloth?: number; crystal?: number; /** keep what the class model carries on its back */ keepBack?: boolean; }

// ---------- shapes ----------
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (a: number, b: number, h: number, n = 12, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
const ball = (r: number, sx = 1, sy = 1, sz = 1, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).scale(sx, sy, sz);
const dome = (r: number, part = 0.5, n = 18) => new THREE.SphereGeometry(r, n, 9, 0, Math.PI * 2, 0, Math.PI * part);
const ring = (r: number, t: number, n = 24) => new THREE.TorusGeometry(r, t, 6, n);
const cone = (r: number, h: number, n = 8) => new THREE.ConeGeometry(r, h, n);
const shard = (r: number, h: number) => { const g = new THREE.CylinderGeometry(0, r, h * 0.35, 6).translate(0, h * 0.5, 0), b = new THREE.CylinderGeometry(r, r * 0.6, h * 0.65, 6); return mergeGeometries([g, b])!; };
const horn = (len: number, r: number, bend: number) => {
  const pts = [0, 0.25, 0.5, 0.75, 1].map(t => new THREE.Vector3(Math.sin(t * bend) * len * 0.7, t * len * 0.85, 0));
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, r, 8), p = g.attributes.position, c = new THREE.CatmullRomCurve3(pts), q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 9) / 12; c.getPointAt(Math.min(1, t), q); const s = 1 - t * 0.94; p.setXYZ(i, q.x + (p.getX(i) - q.x) * s, q.y + (p.getY(i) - q.y) * s, q.z + (p.getZ(i) - q.z) * s); }
  g.computeVertexNormals(); return g;
};
/** Short hair: a cap over the skull with tufts swept back. */
const hairCap = (len: number, seed: number): THREE.BufferGeometry => {
  const parts: THREE.BufferGeometry[] = [dome(0.196, 0.6).scale(1, 0.95, 1.1).rotateX(-0.42).translate(0, 0.15, -0.012)]; let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2, e = 0.18 + rnd() * 1.05, r = 0.185, n = new THREE.Vector3(Math.sin(a) * Math.sin(e), Math.cos(e), Math.cos(a) * Math.sin(e) * 1.05);
    if (n.z > 0.72 && n.y < 0.45) continue;
    const t = cone(0.052, len * (0.8 + rnd() * 0.7), 5).scale(1, 1, 0.6), d = n.clone().add(new THREE.Vector3(0, 0.35, -0.55)).normalize();
    t.translate(0, len * 0.3, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)).translate(n.x * r, 0.16 + n.y * r * 0.9, n.z * r); parts.push(t);
  }
  return mergeGeometries(parts.map(g => { const q = g.index ? g.toNonIndexed() : g; return q; }))!;
};
/** A cloth hood round a face: a shell with a point at the back and an opening in front, and a collar on the shoulders. */
const wrap = (r = 0.25, collar = true): Piece[] => {
  const g = new THREE.SphereGeometry(r, 28, 20).toNonIndexed(), p = g.attributes.position, keep: number[] = [];
  for (let i = 0; i < p.count; i += 3) { let cx = 0, cy = 0, cz = 0; for (let j = 0; j < 3; j++) { cx += p.getX(i + j) / 3; cy += p.getY(i + j) / 3; cz += p.getZ(i + j) / 3; }
    if (cz > r * 0.25 && (cx / 0.74 / r) ** 2 + ((cy + 0.03) / 0.86 / r) ** 2 < 1) continue; if (cy < -r * 0.86) continue; for (let j = 0; j < 3; j++) keep.push(p.getX(i + j), p.getY(i + j), p.getZ(i + j)); }
  for (let i = 0; i < keep.length; i += 3) { const y = keep[i + 1], z = keep[i + 2]; if (z < 0.02 && y > -0.05) { const t = Math.max(0, (y + 0.05) / r) * ((0.02 - z) / r); keep[i + 2] -= t * 0.2; keep[i + 1] += t * 0.02; keep[i] *= 1 - t * 0.55; } if (z > 0.02 && y > 0.1) keep[i + 1] += (y - 0.1) * 0.35 * Math.max(0, 1 - Math.abs(keep[i]) / 0.12); if (y < -0.1) { keep[i] *= 1 - (y + 0.1) * 0.6; } }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); h.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(keep.length / 3 * 2), 2)); const v = mergeVertices(h); v.computeVertexNormals();
  const rim = new THREE.TorusGeometry(1, 0.075, 6, 30).scale(0.187, 0.217, 0.14);
  return [[v, 'cloth', 'Head', 0, 0.2, -0.01], [rim.scale(r / 0.25, r / 0.25, 1), 'brass', 'Head', 0, 0.17, 0.165 * r / 0.25, -0.06], ...(collar ? [[cyl(0.19, 0.34, 0.15, 9, true), 'cloth', 'Spine', 0, 0.17, 0] as Piece, [ring(0.34, 0.016, 9).rotateX(Math.PI / 2), 'brass', 'Spine', 0, 0.095, 0] as Piece] : [])];
};
/** The same hood with nobody in it but the dark. */
const empty = (r = 0.25): Piece[] => [...wrap(r, false), [ball(0.19, 1, 1.1, 0.75), 'void', 'Head', 0, 0.17, 0.02]];
/** r: the skull's radius under the strap. */
const goggles = (r = 0.196): Piece[] => { const z = r - 0.006, y = 0.31 + (r - 0.196) * 0.3; return [[cyl(0.052, 0.058, 0.05, 16).rotateX(Math.PI / 2), 'brass', 'Head', -0.07, y, z, -0.35], [cyl(0.052, 0.058, 0.05, 16).rotateX(Math.PI / 2), 'brass', 'Head', 0.07, y, z, -0.35],
  [cyl(0.04, 0.04, 0.055, 16).rotateX(Math.PI / 2), 'cyan', 'Head', -0.07, y + 0.001, z + 0.004, -0.35], [cyl(0.04, 0.04, 0.055, 16).rotateX(Math.PI / 2), 'cyan', 'Head', 0.07, y + 0.001, z + 0.004, -0.35], [ring(r, 0.018).scale(1, 1.1, 1).rotateX(Math.PI / 2), 'leather', 'Head', 0, 0.285, -0.005, -0.12]]; };
const eyes = (y: number, z: number, m: Mat = 'cyan', x = 0.055, r = 0.022): Piece[] => [[ball(r, 1.3, 0.8, 0.6, 10), m, 'Head', -x, y, z], [ball(r, 1.3, 0.8, 0.6, 10), m, 'Head', x, y, z]];
/** A small clockwork flyer above a shoulder. */
const drone = (x: number, y: number, z: number, glow: Mat = 'cyan'): Piece[] => [[ball(0.075), 'steel', 'Spine', x, y, z], [ring(0.078, 0.014), 'brass', 'Spine', x, y, z], [ball(0.03), glow, 'Spine', x, y, z + 0.066],
  [box(0.2, 0.008, 0.055), 'brass', 'Spine', x - 0.12, y + 0.07, z, 0, 0, 0.35], [box(0.2, 0.008, 0.055), 'brass', 'Spine', x + 0.12, y + 0.07, z, 0, 0, -0.35], [cone(0.014, 0.07, 6), 'brass', 'Spine', x, y - 0.1, z, Math.PI]];
const candle = (b: 'LeftShoulder' | 'RightShoulder', x: number, y: number, z: number): Piece[] => [[cyl(0.02, 0.026, 0.09, 8), 'wax', b, x, y, z], [ball(0.016, 1, 1.9, 1, 8), 'gold', b, x, y + 0.07, z]];
/** The steel collar that comes up to a man's chin. */
const gorget = (): Piece[] => [[ball(0.155, 1, 1.15, 1), 'skin', 'Head', 0, 0.07, -0.01], [cyl(0.185, 0.2, 0.13, 18, true).scale(1, 1, 1.12), 'plate', 'Head', 0, -0.045, 0.025], [ring(0.186, 0.014).scale(1, 1.12, 1).rotateX(Math.PI / 2), 'brass', 'Head', 0, 0.02, 0.025]];
const satchel = (m: Mat): Piece[] => [[box(0.2, 0.2, 0.12), m, 'Hips', 0.3, -0.02, 0.02, 0, 0.5], [box(0.21, 0.09, 0.13), 'leather', 'Hips', 0.3, 0.05, 0.02, 0, 0.5], [box(0.04, 0.04, 0.14), 'brass', 'Hips', 0.305, 0, 0.025, 0, 0.5]];

// ---------- who looks like what ----------
const woman = (hair?: number, k = 1): HeadPart => ({ from: 'medic', hair, k });
/** The scout's face without its goggles: hair or a cap covers the gap. */
const man = (k = 1): HeadPart => ({ from: 'scout', k, cut: (_x, y, z) => y > 0.2 && z > 0.02 });
const helm = (tint?: number, k = 1): HeadPart => ({ from: 'hunter', tint, k });

export const LOOKS: Record<string, Look> = {
  lira: {}, olena: {}, pylyp: {},
  tor: { keepBack: true },
  hnat: { head: [man()], hair: 0x15100d, props: () => [[hairCap(0.055, 7), 'hair', 'Head', 0, 0, 0], ...gorget()] },
  danka: { head: [woman(0x7d3148)] },
  bohdan: { head: [helm(0xd8c6a0)], props: () => [...candle('LeftShoulder', 0.2, 0.22, -0.02), ...candle('RightShoulder', -0.2, 0.22, -0.02),
    [cyl(0.05, 0.15, 0.2, 16), 'brass', 'Spine', 0, 0.1, -0.42], [ring(0.15, 0.02).rotateX(Math.PI / 2), 'gold', 'Spine', 0, 0, -0.42], [ball(0.035), 'dark', 'Spine', 0, -0.03, -0.42], [ring(0.04, 0.014), 'brass', 'Spine', 0, 0.23, -0.42], [box(0.4, 0.04, 0.05), 'wood', 'Spine', 0, 0.27, -0.4], [box(0.05, 0.42, 0.05), 'wood', 'Spine', -0.18, 0.08, -0.38], [box(0.05, 0.42, 0.05), 'wood', 'Spine', 0.18, 0.08, -0.38]] },
  ruzha: { head: [woman(0xa5552c, 0.94)], cloth: 0x5e3b1f, props: () => wrap() },
  sava: { props: () => [[ball(0.23, 1.15, 1, 0.75), 'leather', 'Spine', 0, 0.02, -0.36], [cyl(0.07, 0.07, 0.52, 12).rotateZ(Math.PI / 2), 'cloth', 'Spine', 0, 0.25, -0.34], ...drone(0.42, 0.62, -0.1, 'gold')], cloth: 0x7a6a4c },
  mia: { head: [woman(0x9a4a2c)], props: () => [[box(0.2, 0.3, 0.14), 'dark', 'Spine', 0.2, 0.28, -0.32], ...([[0.2, 0.62, 0.42], [0.11, 0.5, 0.24], [0.29, 0.5, 0.24]] as const).flatMap(([x, y, h]): Piece[] => [[cone(0.05, h, 4), 'brass', 'Spine', x, y + h / 2 - 0.1, -0.32], [box(0.055, 0.2, 0.055), 'steel', 'Spine', x, y - 0.18, -0.32], [ball(0.016), 'cyan', 'Spine', x, y + h - 0.09, -0.32]])] },
  nyx: { props: () => [...eyes(0.16, 0.12), [ball(0.024, 0.8, 1.3, 0.6, 10), 'cyan', 'Head', 0, 0.235, 0.13]] },
  ostap: { head: [helm(0xd9b98a)], props: () => [] },
  marta: { head: [], props: () => [[dome(0.24, 0.55), 'steel', 'Head', 0, 0.24, 0], [cyl(0.235, 0.215, 0.26, 20), 'steel', 'Head', 0, 0.11, 0], [cyl(0.24, 0.225, 0.22, 20, true), 'green', 'Head', 0, 0.12, 0.012], [ring(0.235, 0.018).rotateX(Math.PI / 2), 'brass', 'Head', 0, 0.245, 0.004], [ring(0.225, 0.02).rotateX(Math.PI / 2), 'brass', 'Head', 0, -0.01, 0.004], [box(0.018, 0.24, 0.02), 'brass', 'Head', -0.09, 0.12, 0.225], [box(0.018, 0.24, 0.02), 'brass', 'Head', 0.09, 0.12, 0.225]] },
  vira: { head: [woman(0x6a3b4d)], props: () => [...eyes(0.165, 0.215, 'violet', 0.077, 0.03), [cyl(0.09, 0.09, 0.22, 14).rotateZ(Math.PI / 2), 'steel', 'Spine', 0.18, 0.3, -0.3], [ring(0.09, 0.015).rotateY(Math.PI / 2), 'brass', 'Spine', 0.29, 0.3, -0.3], [ball(0.05), 'violet', 'Spine', 0.29, 0.3, -0.3]] },
  yevka: { head: [woman(0x4a2f24)] },
  taras: { head: [man()], hair: 0x351d12, props: () => [[hairCap(0.05, 21), 'hair', 'Head', 0, 0, 0], ...gorget()] },
  zoryana: { head: [helm(0xb8c4d8)], cloth: 0x6d2338, props: () => [[box(0.26, 0.6, 0.03), 'cloth', 'Hips', 0, -0.25, -0.24, 0.12], [ball(0.05), 'cyan', 'LeftShoulder', 0.17, 0.2, 0]] },
  kit: { head: [man()], hair: 0x2b180e, props: () => [[hairCap(0.085, 5), 'hair', 'Head', 0, 0, 0], ...gorget(), ...satchel('leather')] },
  myron: { head: [helm(0xe2c68a, 1.06)], props: () => [[box(0.34, 0.36, 0.18), 'dark', 'Spine', 0, 0.08, -0.32], [cyl(0.045, 0.045, 0.4, 10), 'cyan', 'Spine', -0.1, 0.16, -0.42], [cyl(0.045, 0.045, 0.4, 10), 'cyan', 'Spine', 0.1, 0.16, -0.42], [box(0.36, 0.04, 0.2), 'brass', 'Spine', 0, 0.25, -0.33], [cyl(0.008, 0.012, 0.5, 6), 'brass', 'Spine', 0.17, 0.5, -0.32], [ball(0.03), 'gold', 'Spine', 0.17, 0.76, -0.32]] },
  lesya: { head: [woman(0x4a2f24, 0.94)], cloth: 0x37264f, props: () => [...wrap(), [cyl(0.045, 0.045, 0.34, 10).rotateZ(1.1), 'bone', 'Spine', 0, 0.05, -0.32], [ring(0.047, 0.012).rotateY(Math.PI / 2).rotateZ(1.1 - Math.PI / 2), 'brass', 'Spine', 0, 0.05, -0.32]] },
  yarko: { head: [helm(0xa9b6cf)], props: () => [[ring(0.16, 0.035, 20), 'leather', 'Spine', 0, 0.02, -0.33], [ring(0.12, 0.028, 20), 'leather', 'Spine', 0.02, 0.02, -0.36], ...([-0.8, -0.3, 0.2] as const).map((a, i): Piece => [cone(0.03, 0.18, 4), 'steel', 'Spine', -0.14 + i * 0.1, 0.32, -0.3, 0, 0, a * 0.3])] },
  bila: { head: [], props: () => [[ball(0.215, 1, 0.95, 0.95), 'fur', 'Head', 0, 0.2, 0], [ball(0.15, 1.15, 1, 0.5), 'bone', 'Head', 0, 0.2, 0.14], [cone(0.035, 0.12, 6).rotateX(2.6), 'dark', 'Head', 0, 0.15, 0.235], ...eyes(0.225, 0.215, 'gold', 0.075, 0.036), [ball(0.016), 'dark', 'Head', -0.075, 0.225, 0.235], [ball(0.016), 'dark', 'Head', 0.075, 0.225, 0.235],
    [cone(0.05, 0.16, 5), 'bone', 'Head', -0.13, 0.42, 0.04, 0, 0, 0.45], [cone(0.05, 0.16, 5), 'bone', 'Head', 0.13, 0.42, 0.04, 0, 0, -0.45], ...feathers()] },
  vovk: { head: [man()], hair: 0x3d2616, cloth: 0x59606e, props: () => [[hairCap(0.065, 11), 'hair', 'Head', 0, 0, 0], ...gorget(), ...mane('cloth')] },
  zina: { head: [], cloth: 0x4a3826, props: () => [...empty(), ...eyes(0.18, 0.165), [ring(0.17, 0.02).rotateX(Math.PI / 2), 'brass', 'Hips', 0, 0.1, 0.02]] },
  iryna: { head: [], cloth: 0x2c2147, props: () => [...empty(), [ball(0.13, 0.95, 1.15, 0.7), 'steel', 'Head', 0, 0.16, 0.085], ...eyes(0.18, 0.175), [shard(0.06, 0.3), 'crystal', 'Hips', 0.2, -0.1, 0.24]] },
  svit: { head: [], cloth: 0x45308a, props: () => [...empty(0.275), ...eyes(0.18, 0.165, 'cyan', 0.07, 0.036)] },
  stepan: { head: [{ from: 'smith', hair: 0xb9b4ab }], props: () => [[cyl(0.36, 0.36, 0.16, 28).rotateX(Math.PI / 2), 'stone', 'Spine', 0, -0.05, -0.42], [ring(0.36, 0.03, 30), 'dark', 'Spine', 0, -0.05, -0.42], [cyl(0.09, 0.09, 0.2, 12).rotateX(Math.PI / 2), 'steel', 'Spine', 0, -0.05, -0.43], [box(0.7, 0.05, 0.03), 'dark', 'Spine', 0, -0.05, -0.51], [box(0.05, 0.7, 0.03), 'dark', 'Spine', 0, -0.05, -0.51]] },
  halyna: { head: [woman(0x4d2d2a)], props: () => [[cone(0.03, 0.2, 6), 'brass', 'LeftShoulder', 0.18, 0.27, 0, 0, 0, -0.35], [cone(0.03, 0.2, 6), 'brass', 'RightShoulder', -0.18, 0.27, 0, 0, 0, 0.35], ...([-0.2, -0.07, 0.06, 0.19] as const).map((x, i): Piece => [box(0.11, 0.66 + (i % 2) * 0.08, 0.06), 'wood', 'Spine', x, 0.02, -0.38]), ...([-0.2, -0.07, 0.06, 0.19] as const).map((x, i): Piece => [cone(0.075, 0.12, 4).rotateY(Math.PI / 4).scale(1, 1, 0.55), 'wood', 'Spine', x, 0.41 + (i % 2) * 0.04, -0.38]), [box(0.54, 0.06, 0.03), 'steel', 'Spine', 0, 0.18, -0.42], [box(0.54, 0.06, 0.03), 'steel', 'Spine', 0, -0.16, -0.42]] },
  fedir: { head: [{ from: 'scout', k: 0.95 }], cloth: 0x4a4029, props: () => [...wrap(), ...([[-0.12, 0.3], [-0.04, 0.1], [0.05, -0.12], [0.13, -0.3]] as const).map(([x, a]): Piece => [box(0.065, 0.8, 0.035), 'plank', 'Spine', x, 0.16, -0.36, 0, 0, a * 0.5]), [box(0.42, 0.05, 0.08), 'leather', 'Spine', 0, 0, -0.36]] },
  lada: { head: [woman(0x5a3a26, 0.94)], cloth: 0x2f3a24, props: () => [...wrap(), [ball(0.21, 1.15, 0.95, 0.8), 'leather', 'Spine', 0, 0.05, -0.36], [ball(0.13, 1.3, 0.7, 1), 'moss', 'Spine', -0.08, 0.25, -0.34], [ball(0.11, 1.2, 0.8, 1), 'moss', 'Spine', 0.13, 0.22, -0.36], [ball(0.1, 1.3, 0.6, 1), 'moss', 'LeftShoulder', 0.17, 0.19, 0], [ball(0.022), 'green', 'LeftShoulder', 0.14, 0.255, 0.04], [ball(0.018), 'green', 'LeftShoulder', 0.22, 0.24, 0], [ball(0.028), 'green', 'Spine', -0.1, 0.35, -0.32]] },
  ivo: { props: () => [[ring(0.17, 0.03), 'plank', 'Spine', -0.02, 0, -0.33], [ring(0.15, 0.03), 'plank', 'Spine', 0.02, -0.01, -0.36], ...drone(-0.45, 0.66, -0.05)] },
  orysia: { head: [woman(0x3b2620)], props: () => [...goggles(0.243), [cyl(0.05, 0.065, 0.14, 8), 'violet', 'Hips', 0.36, -0.12, 0.05], [cone(0.085, 0.07, 8), 'brass', 'Hips', 0.36, -0.015, 0.05], [cyl(0.075, 0.075, 0.025, 8), 'brass', 'Hips', 0.36, -0.2, 0.05], [ring(0.035, 0.008), 'brass', 'Hips', 0.36, 0.045, 0.05]] },
  mykyta: { props: () => [[cone(0.13, 0.34, 12), 'steel', 'Spine', 0, 0.2, -0.36, 0, 0, 0.6], [ring(0.12, 0.02).rotateX(Math.PI / 2), 'brass', 'Spine', 0.08, 0.08, -0.36, 0, 0, 0.6], [cyl(0.1, 0.1, 0.2, 12), 'dark', 'Spine', 0.13, -0.0, -0.36, 0, 0, 0.6], ...drone(0.44, 0.6, -0.08)] },
  oles: { head: [man()], props: () => [...gorget(), [dome(0.215, 0.5).scale(1, 0.95, 1.08), 'dark', 'Head', 0, 0.215, -0.012], [ring(0.207, 0.014).scale(1, 1.08, 1).rotateX(Math.PI / 2), 'brass', 'Head', 0, 0.215, -0.008], [box(0.028, 0.05, 0.3), 'brass', 'Head', 0, 0.415, -0.02], ...goggles(0.225), ...drone(0.44, 0.62, -0.05)] },
  alder: { head: [], cloth: 0x3d3a1c, props: () => [...empty(), [ball(0.14, 0.95, 1.15, 0.75), 'wood', 'Head', 0, 0.16, 0.075], ...eyes(0.19, 0.175, 'gold', 0.055, 0.026), [cone(0.095, 0.3, 8).rotateX(Math.PI).scale(1, 1, 0.6), 'moss', 'Head', 0, -0.02, 0.17], [horn(0.3, 0.026, 0.9), 'wood', 'Head', 0.12, 0.33, -0.02, 0, 0, -0.35], [horn(0.18, 0.018, -0.9), 'wood', 'Head', 0.2, 0.47, -0.02, 0, 0, -0.35], [horn(0.3, 0.026, -0.9), 'wood', 'Head', -0.12, 0.33, -0.02, 0, 0, 0.35], [horn(0.18, 0.018, 0.9), 'wood', 'Head', -0.2, 0.47, -0.02, 0, 0, 0.35]] },
};
/** The owl's cloak: rows of feathers over the shoulders and down the back. */
function feathers(): Piece[] {
  const out: Piece[] = [], f = () => ball(0.07, 0.75, 1.9, 0.4, 8);
  for (let r = 0; r < 5; r++) for (let i = -3 + (r % 2) * 0.5; i <= 3; i++) out.push([f(), 'fur', 'Spine', i * (0.1 - r * 0.006), 0.2 - r * 0.17, -0.27 - r * 0.02 + Math.abs(i) * 0.035, 0.2, i * -0.25, i * 0.12]);
  for (const s of [-1, 1] as const) for (let i = 0; i < 7; i++) out.push([f(), 'fur', s < 0 ? 'RightShoulder' : 'LeftShoulder', s * (0.02 + i * 0.045), 0.2 - i * i * 0.004, -0.1, -0.5, 0, s * (0.2 + i * 0.12)]);
  return out;
}
/** A wolf-fur collar round the neck and shoulders. */
function mane(m: Mat): Piece[] {
  const out: Piece[] = [];
  for (let i = 0; i < 16; i++) { const a = Math.PI * (0.62 + i / 15 * 1.76); out.push([cone(0.075, 0.2, 5), m, 'Spine', Math.sin(a) * 0.27, 0.16, Math.cos(a) * 0.23 - 0.03, Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9]); }
  return out;
}

// ---------- materials ----------
const flat: Partial<Record<Mat, [color: number, metal: number, rough: number]>> = { brass: [0xb98d47, 0.85, 0.36], steel: [0x6a7484, 0.8, 0.42], dark: [0x2c313c, 0.6, 0.5], void: [0x05060a, 0, 1], skin: [0xb98470, 0, 0.7], plate: [0x353b47, 0.7, 0.45], leather: [0x402b1c, 0, 0.8], wood: [0x493222, 0, 0.85], plank: [0x6e5233, 0, 0.85], fur: [0xa7a49c, 0, 0.95], bone: [0x908268, 0, 0.7], fox: [0x90471f, 0, 0.9], stone: [0x383b42, 0.1, 0.85], moss: [0x446329, 0, 0.95], wax: [0xa79e8a, 0, 0.6] };
const glow: Partial<Record<Mat, [number, number]>> = { cyan: [0x0fb4d8, 1.1], violet: [0x7a2cff, 1.2], green: [0x1fb866, 0.7], gold: [0xff8a12, 1.1] };
const shared = new Map<string, THREE.MeshStandardMaterial>();
function matOf(m: Mat, L: Look): THREE.MeshStandardMaterial {
  const own = m === 'hair' ? L.hair : m === 'cloth' ? L.cloth : m === 'crystal' ? L.crystal : undefined, key = m + (own ?? ''); const hit = shared.get(key); if (hit) return hit;
  let r: THREE.MeshStandardMaterial;
  const f = flat[m], g = glow[m];
  if (f) r = new THREE.MeshStandardMaterial({ color: f[0], metalness: f[1], roughness: f[2], side: m === 'plate' ? THREE.DoubleSide : THREE.FrontSide });
  else if (g) r = new THREE.MeshStandardMaterial({ color: g[0], emissive: g[0], emissiveIntensity: g[1], roughness: 0.6, envMapIntensity: 0.3 });
  else if (m === 'crystal') r = new THREE.MeshStandardMaterial({ color: own ?? 0x2b7fd0, emissive: own ?? 0x3a38e0, emissiveIntensity: 0.6, roughness: 0.12, metalness: 0.1, flatShading: true });
  else r = new THREE.MeshStandardMaterial({ color: own ?? (m === 'hair' ? 0x2f1d13 : 0x34344a), roughness: 0.9, side: m === 'cloth' ? THREE.DoubleSide : THREE.FrontSide });
  shared.set(key, r); return r;
}

// ---------- heads ----------
const HEADS = /^(Head|head_end|headfront)$/;
const dominant = (m: THREE.SkinnedMesh, re = HEADS) => {
  const W = m.geometry.attributes.skinWeight, J = m.geometry.attributes.skinIndex, on = m.skeleton.bones.map(b => re.test(b.name)), out = new Uint8Array(W.count);
  for (let i = 0; i < W.count; i++) { let s = 0; if (on[J.getX(i)]) s += W.getX(i); if (on[J.getY(i)]) s += W.getY(i); if (on[J.getZ(i)]) s += W.getZ(i); if (on[J.getW(i)]) s += W.getW(i); out[i] = s > 0.5 ? 1 : 0; }
  return out;
};
const eachSkin = (o: THREE.Object3D, f: (m: THREE.SkinnedMesh) => void) => o.traverse(c => { if ((c as THREE.SkinnedMesh).isSkinnedMesh) f(c as THREE.SkinnedMesh); });
const boneOf = (o: THREE.Object3D, n: string) => { let b: THREE.Object3D | null = null; o.traverse(c => { if (!b && (c as THREE.Bone).isBone && c.name === n) b = c; }); return b as THREE.Object3D | null; };
interface HeadGeo { geo: THREE.BufferGeometry; map: THREE.MeshStandardMaterial }
const headCache = new Map<string, HeadGeo[]>();
/** The head of a class model as plain meshes, from the head bone's origin, in the normalised frame. */
function headOf(cls: string, source: THREE.Object3D, normalise: (o: THREE.Object3D, size: number) => THREE.Group): HeadGeo[] {
  const hit = headCache.get(cls); if (hit) return hit;
  const m = cloneSkinned(source), root = normalise(m, 2); root.updateMatrixWorld(true); const hb = boneOf(m, 'Head'), out: HeadGeo[] = []; if (!hb) return out;
  const c = hb.getWorldPosition(new THREE.Vector3()), p = new THREE.Vector3(), q = new THREE.Vector3();
  eachSkin(m, s => {
    const g = s.geometry, idx = g.index, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv; if (!idx) return;
    const face = /scout|smith|medic/.test(cls), on = dominant(s, face ? /^(Head|head_end|headfront|neck)$/ : HEADS), map = new Map<number, number>(), P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [];
    const add = (i: number) => { let k = map.get(i); if (k !== undefined) return k; k = map.size; map.set(i, k);
      p.fromBufferAttribute(pos, i); s.applyBoneTransform(i, p); p.applyMatrix4(s.matrixWorld);
      q.fromBufferAttribute(pos, i).addScaledVector(new THREE.Vector3().fromBufferAttribute(nor, i), 0.01); s.applyBoneTransform(i, q); q.applyMatrix4(s.matrixWorld).sub(p).normalize();
      P.push(p.x - c.x, p.y - c.y, p.z - c.z); N.push(q.x, q.y, q.z); U.push(uv.getX(i), uv.getY(i)); return k; };
    for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i), b = idx.getX(i + 1), d = idx.getX(i + 2); if (on[a] + on[b] + on[d] >= 2) { p.fromBufferAttribute(pos, a); s.applyBoneTransform(a, p); p.applyMatrix4(s.matrixWorld); if (face ? p.y > c.y - 0.05 || Math.hypot(p.x - c.x, p.z - c.z - (cls === 'smith' ? 0.12 : 0.05)) < 0.17 : Math.abs(p.x - c.x) < 0.26) I.push(add(a), add(b), add(d)); } } // the oracle's staff top hangs on the head bone too
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
    out.push({ geo, map: (Array.isArray(s.material) ? s.material[0] : s.material) as THREE.MeshStandardMaterial });
  });
  headCache.set(cls, out); return out;
}
/** The smith's beard hangs over the chest on the spine's bones, so it is found by its colour. */
const beards = new WeakMap<THREE.BufferAttribute | THREE.InterleavedBufferAttribute, Uint8Array>();
function beardOf(s: THREE.SkinnedMesh): Uint8Array | null {
  const uv = s.geometry.attributes.uv, hit = beards.get(uv); if (hit) return hit;
  const t = ((Array.isArray(s.material) ? s.material[0] : s.material) as THREE.MeshStandardMaterial).map, img = t?.image as (CanvasImageSource & { width: number; height: number }) | undefined; if (!img?.width) return null;
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, out = new Uint8Array(uv.count);
  for (let i = 0; i < uv.count; i++) { const u = Math.min(n - 1, Math.floor((uv.getX(i) % 1) * n)), v = Math.min(n - 1, Math.floor((uv.getY(i) % 1) * n)), o = (v * n + u) * 4, r = d[o], g = d[o + 1], b = d[o + 2]; out[i] = r > 90 && r > g * 1.7 && r > b * 2.1 && g > b * 0.9 ? 1 : 0; }
  beards.set(uv, out); return out;
}
const cutCache = new Map<string, THREE.BufferGeometry>();
function cutGeo(key: string, g: THREE.BufferGeometry, cut: NonNullable<HeadPart['cut']>) {
  const hit = cutCache.get(key); if (hit) return hit;
  const r = g.clone(), p = g.attributes.position, I = g.index!, keep: number[] = [];
  for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!t.some(j => cut(p.getX(j), p.getY(j), p.getZ(j)))) keep.push(...t); }
  r.setIndex(keep); cutCache.set(key, r); return r;
}
/** The head's own texture with a new hair colour or an overall tint (a hood's cloth, a helmet's metal). */
const tints = new Map<string, THREE.MeshStandardMaterial>();
function tinted(base: THREE.MeshStandardMaterial, part: HeadPart): THREE.MeshStandardMaterial {
  if (part.tint === undefined && part.hair === undefined) return base;
  const key = base.uuid + (part.tint ?? '') + '|' + (part.hair ?? ''), hit = tints.get(key); if (hit) return hit;
  const m = base.clone(); m.userData = {}; // not the patches the class model already had
  if (part.tint !== undefined) m.color.set(part.tint).multiplyScalar(1.5);
  if (part.hair !== undefined) {
    const h = new THREE.Color(part.hair);
    m.onBeforeCompile = sh => { sh.uniforms.uHair = { value: h }; sh.fragmentShader = 'uniform vec3 uHair;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, 0.001);
        // Red-orange hair is far more saturated than skin; brown hair is far darker.
        float warm = step(c.b, c.r) * max(smoothstep(0.80, 0.90, sat), smoothstep(0.40, 0.55, sat) * smoothstep(0.34, 0.24, mx));
        diffuseColor.rgb = mix(c, uHair * (0.45 + mx * 1.6), warm); }`); };
    m.customProgramCacheKey = () => 'hero-hair';
  }
  tints.set(key, m); return m;
}

/** v77: what a hero with a model of their own carries on the back, on the upper spine (ownmodels.ts). */
async function hangBack(model: THREE.Object3D, root: THREE.Group, hid: string, load: (url: string) => Promise<THREE.Object3D>, normalise: (o: THREE.Object3D, size: number) => THREE.Group) {
  const b = OWN[hid].back, bone = b && boneOf(model, 'Spine02'); if (!b || !bone) return;
  const thing = normalise((await load(`/models/weapons/${b.file}.glb?v=${OWN_V}`)).clone(true), b.height);
  root.updateMatrixWorld(true);
  const base = root.matrixWorld.clone().invert(), k = 2 / (root.userData.size ?? 2) * root.scale.x, frame = new THREE.Matrix4().makeScale(k, k, k).multiply(base), c = bone.getWorldPosition(new THREE.Vector3()).applyMatrix4(frame);
  // normalise() stands it on its foot; it hangs by its middle
  const at = new THREE.Matrix4().compose(new THREE.Vector3(c.x, c.y + b.y, c.z + b.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(b.tilt, Math.PI, 0)), new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(0, -b.height / 2, 0)).multiply(new THREE.Matrix4().makeScale(thing.scale.x, thing.scale.x, thing.scale.x));
  thing.matrix.copy(bone.matrixWorld).invert().multiply(frame.invert()).multiply(at); thing.matrix.decompose(thing.position, thing.quaternion, thing.scale);
  thing.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; m.userData.prop = true; m.material = (m.material as THREE.Material).clone(); m.material.userData.own = true; } });
  bone.add(thing);
}

/** v77: two lights under a hood (ownmodels.ts), on the head bone. */
function eyesOf(model: THREE.Object3D, root: THREE.Group, hid: string) {
  const e = OWN[hid].eyes, bone = e && boneOf(model, 'Head'); if (!e || !bone) return;
  root.updateMatrixWorld(true);
  const k = 2 / (root.userData.size ?? 2) * root.scale.x, frame = new THREE.Matrix4().makeScale(k, k, k).multiply(root.matrixWorld.clone().invert()), c = bone.getWorldPosition(new THREE.Vector3()).applyMatrix4(frame), back = frame.clone().invert();
  const mat = new THREE.MeshBasicMaterial({ color: e.color, toneMapped: false });
  for (const s of [1, -1]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat); o.userData.prop = true; o.frustumCulled = false;
    o.matrix.copy(bone.matrixWorld).invert().multiply(back).multiply(new THREE.Matrix4().compose(new THREE.Vector3(c.x + s * e.x, c.y + e.y, c.z + e.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * 0.35)), new THREE.Vector3(e.r * 1.7, e.r * 0.8, e.r)));
    o.matrix.decompose(o.position, o.quaternion, o.scale); bone.add(o);
  }
}

/** Dress a cloned class model as one hero. `root` is its normalise() pivot; call it before the clips and the weapon.
 *  `load` brings the class models whose heads it needs. */
export async function dressHero(model: THREE.Object3D, root: THREE.Group, hid: string | null, body: string | undefined, load: (url: string) => Promise<THREE.Object3D>, normalise: (o: THREE.Object3D, size: number) => THREE.Group): Promise<void> {
  if (hid && OWN[hid]) {
    // a copy of the materials for each figure: a run lights and flashes its own, the card keeps the painted look
    model.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = (m.material as THREE.Material).clone(); m.material.userData.own = true; m.material.userData.lift = OWN[hid].lift; } });
    eyesOf(model, root, hid);
    await hangBack(model, root, hid, load, normalise); return;
  }
  const L = hid ? LOOKS[hid] : undefined; if (!L) return;
  const parts = L.head ?? [], src = await Promise.all(parts.map(p => load(`/models/heroes/${p.from}.glb?v=3`)));
  root.updateMatrixWorld(true);
  // Bind-pose frame: the pivot's scale is taken out, so 1 unit here is half of a body height whatever the stage's size.
  const base = root.matrixWorld.clone().invert(), k = 2 / (root.userData.size ?? 2) * root.scale.x, frame = new THREE.Matrix4().makeScale(k, k, k).multiply(base), un = frame.clone().invert();
  if (L.head) eachSkin(model, s => {
    const g = s.geometry.clone(), on = dominant(s), I = g.index!, keep: number[] = [], beard = body === 'smith' ? beardOf(s) : null; g.userData = {}; // clone() shares userData, and stow() marks it
    for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), d = I.getX(i + 2); if (on[a] + on[b] + on[d] < 2 && !(beard && beard[a] + beard[b] + beard[d] >= 2)) keep.push(a, b, d); }
    g.setIndex(keep); s.geometry = g; s.userData.ownGeo = true;
  });
  const hang = (mesh: THREE.Mesh, bone: THREE.Object3D, m: THREE.Matrix4) => { mesh.matrix.copy(bone.matrixWorld).invert().multiply(un).multiply(m); mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale); mesh.castShadow = true; mesh.frustumCulled = false; bone.add(mesh); };
  const at = (b: THREE.Object3D) => b.getWorldPosition(new THREE.Vector3()).applyMatrix4(frame);
  const hb = boneOf(model, 'Head');
  if (hb) parts.forEach((p, i) => { const c = at(hb), s = p.k ?? 1;
    headOf(p.from, src[i], normalise).forEach((h, j) => { const g = p.cut ? cutGeo(p.from + j + p.cut.length, h.geo, p.cut) : h.geo; hang(new THREE.Mesh(g, tinted(h.map, p)), hb, new THREE.Matrix4().compose(new THREE.Vector3(c.x, c.y + (p.y ?? 0), c.z + (p.z ?? 0)), new THREE.Quaternion(), new THREE.Vector3(s, s, s))); }); });
  // Things: merged into one mesh per bone and material.
  const plug: Piece[] = L.head ? [[cyl(0.11, 0.15, 0.2, 12), 'dark', 'Head', 0, -0.04, -0.01]] : [];
  const groups = new Map<string, { bone: THREE.Object3D; mat: Mat; geos: THREE.BufferGeometry[] }>();
  for (const [geo, mat, bn, x, y, z, rx = 0, ry = 0, rz = 0] of [...plug, ...(L.props?.() ?? [])]) {
    const pos = boneOf(model, bn), back = bn === 'Spine' && z < -0.25, bone = back ? boneOf(model, 'Spine01') ?? pos : pos; if (!pos || !bone) continue; const c = at(pos); // things on the back ride the lower spine, so they don't tip over when the hero leans to aim
    const g = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(c.x + x, c.y + y, c.z + z + (back ? 0.06 : 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const key = bone.name + mat, e = groups.get(key); if (e) e.geos.push(g); else groups.set(key, { bone, mat, geos: [g] });
  }
  for (const { bone, mat, geos } of groups.values()) { const g = mergeGeometries(geos); if (!g) continue; const m = new THREE.Mesh(g, matOf(mat, L)); m.userData.prop = bone.name !== 'Head'; m.userData.ownGeo = true; hang(m, bone, new THREE.Matrix4()); }
}
export const lookOf = (hid: string | null): Look | undefined => hid ? LOOKS[hid] : undefined;
