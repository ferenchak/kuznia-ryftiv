// v17: class weapons for the rigged Meshy heroes, and the upper-body poses that use them.
// Each class holds a small procedural low-poly weapon (shared geometries and materials, a few hundred triangles each),
// gripped in the hand bone found in the skeleton. After the mixer has posed the body (idle, walk or run clip), this layer
// turns the spine toward the target and puts the arms on the weapon with a two-bone IK: a carry pose while running, and
// per weapon an attack: the bow is drawn to the cheek and loosed, the rune rifle comes to the shoulder for a three-shot
// burst, the pistols fire one hand after the other, the staff is raised and thrust, the injector aims and lobs, the hammer
// winds up overhead and slams, the blade sweeps across with the shield held forward. Legs keep the clip, so the hero can
// shoot while running. Positions are written in arm lengths (L) around the middle of the shoulders, in an aim frame
// (F toward the target, R the hero's right, U up), so the same poses fit every model whatever its scale or proportions.
import * as THREE from 'three';

export type WeaponKind = 'bow' | 'rifle' | 'pistols' | 'hammer' | 'blade' | 'staff' | 'injector';
export const CLASS_WEAPON: Record<string, WeaponKind> = { hunter: 'bow', hacker: 'rifle', scout: 'pistols', smith: 'hammer', warden: 'blade', oracle: 'staff', medic: 'injector' };
/** Seconds from the start of an attack to its release or impact (the string let go, the first shot, the hammer landing). */
export const WEAPON_STRIKE: Record<WeaponKind, number> = { bow: 0.22, rifle: 0.12, pistols: 0.1, hammer: 0.24, blade: 0.17, staff: 0.2, injector: 0.15 };
/** Further shots after the first, in seconds after it: the rifle's burst and the left pistol. */
export const WEAPON_FOLLOW: Record<WeaponKind, number[]> = { bow: [], rifle: [0.08, 0.16], pistols: [0.07], hammer: [], blade: [], staff: [], injector: [] };

/** Class name from a hero model url such as /models/heroes/hunter.glb?v=3. */
export const classFromUrl = (url: string) => /\/heroes\/([a-z]+)\.glb/i.exec(url)?.[1]?.toLowerCase();

export interface Armed {
  kind: WeaponKind;
  /** Seconds from attack() to the strike (release, first shot or impact). */
  strikeAt: number;
  /** Start an attack now (a new one restarts the pose). */
  attack(): void;
  /** Raise the weapon for the victory cheer (false: lower it). */
  cheer(on: boolean): void;
  /** True while the weapon is up: attacking, or holding the aim between attacks. */
  aiming(): boolean;
  /** After mixer.update: twist the torso toward aimYaw (yaw in the model root's parent, as the root's rotation.y) and pose the arms. */
  update(dt: number, aimYaw?: number): void;
  /** World position where shot i leaves: the muzzle, the bow, the staff's crystal, the hammer head or the blade's tip. */
  muzzle(out: THREE.Vector3, i?: number): THREE.Vector3;
  dispose(): void;
}

// ---------- shared kit: geometries and materials, made once, released when the last armed hero goes ----------
interface Kit { geo: Map<string, THREE.BufferGeometry>; mat: Record<string, THREE.Material> }
let kit: Kit | null = null, refs = 0;
const getKit = (): Kit => {
  if (kit) return kit;
  const std = (color: number, metal: number, rough: number, emissive = 0, ei = 0) => new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough, emissive, emissiveIntensity: ei, flatShading: true });
  kit = {
    geo: new Map(),
    mat: {
      gun: std(0x3a4252, 0.7, 0.42), brass: std(0xc99a4b, 0.8, 0.32), dark: std(0x1d222c, 0.3, 0.7), wood: std(0x6b4a2b, 0.1, 0.75),
      cyan: std(0x3fe6ff, 0.1, 0.3, 0x3fe6ff, 1.6), violet: std(0x9b5cff, 0.2, 0.25, 0x9b5cff, 1.5), ember: std(0xffb35a, 0.2, 0.4, 0xffb35a, 1.2),
      green: std(0x7ee0a8, 0.1, 0.2, 0x3fbf7a, 1.1), steel: std(0xcfd8e4, 0.85, 0.25),
      string: new THREE.MeshBasicMaterial({ color: 0xbff6ff }),
    },
  };
  return kit;
};
const box = (w: number, h: number, d: number) => { const k = getKit(), key = `b${w},${h},${d}`; let g = k.geo.get(key); if (!g) k.geo.set(key, g = new THREE.BoxGeometry(w, h, d)); return g; };
/** A cylinder along +Z (radius top/bottom at +Z/-Z), centred. */
const cyl = (r0: number, r1: number, len: number, seg = 6) => { const k = getKit(), key = `c${r0},${r1},${len},${seg}`; let g = k.geo.get(key); if (!g) { g = new THREE.CylinderGeometry(r1, r0, len, seg); g.rotateX(Math.PI / 2); k.geo.set(key, g); } return g; };
const oct = (r: number) => { const k = getKit(), key = `o${r}`; let g = k.geo.get(key); if (!g) k.geo.set(key, g = new THREE.OctahedronGeometry(r, 0)); return g; };

function part(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, getKit().mat[mat]); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz);
  m.castShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// Each weapon is built in its own frame: the grip at the origin, +Z forward (barrel, blade, shaft, arrow), +Y up.
// One unit is one arm length, so the same weapon fits any hero. `tip` is the muzzle point, `sup` where the other hand holds.
interface Built { g: THREE.Group; tip: THREE.Vector3; sup?: THREE.Vector3; k: THREE.Vector3 }
// Chibi heroes have big hands: weapons are drawn chunkier than real ones (per-axis scale of the weapon frame).
const BULK: Record<string, [number, number, number]> = { rifle: [2.2, 2.2, 1.6], pistol: [2.6, 2.6, 2.2], hammer: [1.8, 1.7, 1.35], blade: [1.7, 1.9, 1.4], shield: [1.5, 1.5, 1.5], staff: [1.9, 1.9, 1.15], injector: [2.5, 2.5, 2.0], bow: [1.9, 1.6, 1.5] };
function build(kind: WeaponKind | 'pistol' | 'shield'): Built {
  const b = build0(kind); b.k.fromArray(BULK[kind] ?? [1, 1, 1]); return b;
}
function build0(kind: WeaponKind | 'pistol' | 'shield'): Built {
  const g = new THREE.Group(); g.matrixAutoUpdate = false; const k = new THREE.Vector3(1, 1, 1);
  switch (kind) {
    case 'rifle': {
      part(g, box(0.1, 0.15, 0.34), 'gun', 0, -0.03, -0.24); // stock
      part(g, box(0.12, 0.15, 0.46), 'gun', 0, 0.03, 0.14); // receiver
      part(g, box(0.125, 0.025, 0.34), 'cyan', 0, 0.11, 0.14); // rune strip along the top
      part(g, box(0.105, 0.09, 0.28), 'brass', 0, -0.01, 0.48); // handguard
      part(g, cyl(0.035, 0.035, 0.42), 'gun', 0, 0.05, 0.75); // barrel
      part(g, cyl(0.055, 0.055, 0.05), 'cyan', 0, 0.05, 0.92); // muzzle rune ring
      part(g, box(0.07, 0.2, 0.09), 'brass', 0, -0.15, 0.16, 0.25); // magazine
      part(g, box(0.065, 0.15, 0.07), 'dark', 0, -0.1, -0.03, -0.3); // grip
      return { g, k, tip: new THREE.Vector3(0, 0.05, 0.97), sup: new THREE.Vector3(0, -0.06, 0.46) };
    }
    case 'pistol': {
      part(g, box(0.07, 0.1, 0.34), 'gun', 0, 0.04, 0.12); // slide
      part(g, box(0.075, 0.02, 0.26), 'brass', 0, 0.1, 0.1); // brass rib
      part(g, cyl(0.028, 0.028, 0.1), 'cyan', 0, 0.05, 0.31); // rune muzzle
      part(g, box(0.06, 0.15, 0.07), 'dark', 0, -0.06, -0.01, -0.3); // grip
      return { g, k, tip: new THREE.Vector3(0, 0.05, 0.37) };
    }
    case 'hammer': {
      part(g, cyl(0.035, 0.035, 1.3), 'wood', 0, 0, 0.35); // haft, from the pommel (-0.3) to the head (1.0)
      part(g, box(0.09, 0.09, 0.08), 'brass', 0, 0, -0.32); // pommel
      part(g, box(0.07, 0.07, 0.25), 'dark', 0, 0, 0.0); // leather wrap at the grip
      part(g, box(0.3, 0.52, 0.32), 'gun', 0, 0, 1.08); // head: striking faces along +-Y
      part(g, box(0.32, 0.08, 0.34), 'brass', 0, 0.2, 1.08); // brass bands
      part(g, box(0.32, 0.08, 0.34), 'brass', 0, -0.2, 1.08);
      part(g, box(0.305, 0.06, 0.2), 'ember', 0, 0, 1.08); // ember rune core
      return { g, k, tip: new THREE.Vector3(0, 0, 1.08), sup: new THREE.Vector3(0, 0, -0.2) };
    }
    case 'blade': {
      part(g, box(0.05, 0.05, 0.22), 'dark', 0, 0, -0.02); // grip
      part(g, box(0.08, 0.08, 0.06), 'brass', 0, 0, -0.15); // pommel
      part(g, box(0.34, 0.06, 0.06), 'brass', 0, 0, 0.12); // cross guard
      part(g, box(0.13, 0.025, 0.86), 'steel', 0, 0, 0.58); // blade, flat in the X-Z plane
      part(g, box(0.035, 0.03, 0.7), 'cyan', 0, 0, 0.52); // rune fuller
      part(g, box(0.09, 0.025, 0.1), 'steel', 0, 0, 1.04, 0, Math.PI / 4, 0, 1, 1, 1); // point
      return { g, k, tip: new THREE.Vector3(0, 0, 1.05) };
    }
    case 'shield': {
      // Worn on the forearm: +Z is the face (toward the foe), +Y up.
      part(g, cyl(0.42, 0.42, 0.06, 8), 'gun', 0, 0, 0.08, 0, 0, Math.PI / 8);
      part(g, cyl(0.45, 0.45, 0.04, 8), 'brass', 0, 0, 0.05, 0, 0, Math.PI / 8);
      part(g, cyl(0.12, 0.16, 0.06, 8), 'brass', 0, 0, 0.13, 0, 0, Math.PI / 8); // boss
      part(g, box(0.05, 0.62, 0.02), 'cyan', 0, 0, 0.115); // rune cross
      part(g, box(0.62, 0.05, 0.02), 'cyan', 0, 0, 0.115);
      return { g, k, tip: new THREE.Vector3(0, 0, 0.2) };
    }
    case 'staff': {
      part(g, cyl(0.035, 0.03, 2.3), 'wood', 0, 0, 0.05); // shaft, -1.1 .. 1.2
      part(g, cyl(0.05, 0.05, 0.12), 'brass', 0, 0, -1.12); // foot
      part(g, box(0.07, 0.07, 0.24), 'dark', 0, 0, 0.0); // wrap
      part(g, cyl(0.06, 0.1, 0.12), 'brass', 0, 0, 1.22); // crown
      part(g, oct(0.2), 'violet', 0, 0, 1.46, 0, 0, 0, 0.8, 0.8, 1.35); // crystal head
      part(g, box(0.03, 0.03, 0.3), 'brass', 0.1, 0, 1.36, 0, 0.35); // prongs
      part(g, box(0.03, 0.03, 0.3), 'brass', -0.1, 0, 1.36, 0, -0.35);
      return { g, k, tip: new THREE.Vector3(0, 0, 1.5), sup: new THREE.Vector3(0, 0, -0.45) };
    }
    case 'injector': {
      part(g, cyl(0.06, 0.06, 0.42), 'gun', 0, 0.04, 0.16); // barrel
      part(g, cyl(0.075, 0.075, 0.05), 'brass', 0, 0.04, 0.38); // muzzle collar
      part(g, cyl(0.055, 0.055, 0.22), 'green', 0, 0.15, 0.1); // salve flask on top
      part(g, cyl(0.03, 0.03, 0.06), 'brass', 0, 0.15, 0.24);
      part(g, box(0.065, 0.16, 0.07), 'dark', 0, -0.07, -0.01, -0.3); // grip
      part(g, box(0.06, 0.02, 0.3), 'cyan', 0, -0.015, 0.16); // rune line
      return { g, k, tip: new THREE.Vector3(0, 0.04, 0.42) };
    }
    case 'bow': {
      // A recurve in the Y-Z plane, held at the middle; the tips curve toward the archer (-Z). The string is drawn separately.
      const segs: [number, number][] = [[0, 0.02], [0.2, 0.04], [0.42, 0.0], [0.6, -0.1], [0.74, -0.2], [0.8, -0.16]];
      for (const s of [1, -1]) for (let i = 0; i < segs.length - 1; i++) {
        const [y0, z0] = segs[i], [y1, z1] = segs[i + 1], len = Math.hypot(y1 - y0, z1 - z0);
        part(g, box(0.05, len + 0.02, i === 0 ? 0.08 : 0.055), i < 2 ? 'gun' : 'wood', 0, s * (y0 + y1) / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, y1 - y0) * s);
      }
      part(g, box(0.065, 0.2, 0.09), 'dark', 0, 0, 0.0); // grip
      part(g, box(0.06, 0.06, 0.06), 'cyan', 0, 0.42, 0.0); part(g, box(0.06, 0.06, 0.06), 'cyan', 0, -0.42, 0.0); // rune nodes
      part(g, box(0.05, 0.05, 0.05), 'brass', 0, 0.8, -0.16); part(g, box(0.05, 0.05, 0.05), 'brass', 0, -0.8, -0.16); // tips
      return { g, k, tip: new THREE.Vector3(0, 0.02, 0.12) };
    }
  }
  return { g, k, tip: new THREE.Vector3() };
}

// ---------- poses ----------
// A pose in aim-frame coefficients [F, R, U]: positions in arm lengths from the middle of the shoulders, directions unitless.
type C = [number, number, number];
interface Pose {
  m: C; mp: C; d: C; up: C | null;          // main hand target, its elbow pole, main weapon forward and up (null: in the swing plane)
  o: C; op: C; wo: number; sup: number;      // off hand target and pole, its IK weight, and how much it holds the main weapon instead
  d2: C; up2: C;                             // second item (left pistol, shield) forward and up
  st: number; draw: number;                  // stance twist of the torso (radians, - = left shoulder forward), bow draw 0..1
}
const P = (p: Partial<Pose>): Pose => ({ m: [0.3, 0.45, -0.6], mp: [-0.3, 0.7, -1], d: [1, 0, 0], up: [0, 0, 1], o: [0.3, -0.45, -0.6], op: [-0.3, -0.7, -1], wo: 0, sup: 0, d2: [1, 0, 0], up2: [0, 0, 1], st: 0, draw: 0, ...p });
const lerpC = (a: C, b: C, k: number): C => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
function mix(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return a; if (k >= 1) return b;
  return { m: lerpC(a.m, b.m, k), mp: lerpC(a.mp, b.mp, k), d: lerpC(a.d, b.d, k), up: a.up && b.up ? lerpC(a.up, b.up, k) : (k < 0.5 ? a.up : b.up),
    o: lerpC(a.o, b.o, k), op: lerpC(a.op, b.op, k), wo: a.wo + (b.wo - a.wo) * k, sup: a.sup + (b.sup - a.sup) * k,
    d2: lerpC(a.d2, b.d2, k), up2: lerpC(a.up2, b.up2, k), st: a.st + (b.st - a.st) * k, draw: a.draw + (b.draw - a.draw) * k };
}
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeIn = (x: number) => { x = clamp01(x); return x * x * x; };
const easeOut = (x: number) => { x = clamp01(x); return 1 - (1 - x) ** 3; };
/** Recoil of a shot fired at time s: 1 at the shot, gone in ~0.12 s. */
const kickAt = (t: number, s: number) => t < s ? 0 : Math.exp(-(t - s) / 0.04);

const CARRY: Record<WeaponKind, Pose> = {
  rifle: P({ m: [0.45, 0.3, -0.62], mp: [-0.3, 0.8, -1], d: [1, -0.35, -0.45], up: [0, 0, 1], wo: 1, sup: 1, op: [-0.2, -0.8, -1] }),
  pistols: P({ m: [0.32, 0.5, -0.68], d: [1, 0.1, -0.75], o: [0.32, -0.5, -0.68], wo: 1, d2: [1, -0.1, -0.75] }),
  hammer: P({ m: [0.25, 0.5, -0.3], d: [-0.6, 0.12, 0.8], up: null }), // resting on the right shoulder, head behind
  blade: P({ m: [0.35, 0.5, -0.6], d: [0.75, 0.15, 0.65], up: [0, 1, 0], o: [0.4, -0.42, -0.45], op: [-0.2, -1, -0.6], wo: 1, d2: [1, -0.45, 0], up2: [0, 0, 1] }),
  staff: P({ m: [0.3, 0.55, -0.55], d: [0.08, 0.05, 1], up: null }),
  injector: P({ m: [0.35, 0.45, -0.62], d: [1, 0.12, -0.6] }),
  bow: P({ m: [0.3, -0.48, -0.62], mp: [-0.3, -0.8, -1], d: [1, 0, -0.25], up: [0.35, -0.1, 1], o: [0.3, 0.45, -0.6] }),
};
// Held between attacks while a foe is in sight: ranged weapons stay aimed, melee weapons on guard.
const AIM: Record<WeaponKind, Pose> = {
  rifle: P({ m: [0.38, 0.14, -0.14], mp: [-0.3, 0.9, -0.7], d: [1, 0, 0], up: [0, 0, 1], wo: 1, sup: 1, op: [-0.1, -0.7, -1], st: -0.5 }),
  pistols: P({ m: [0.8, 0.32, -0.2], mp: [-0.2, 0.8, -1], d: [1, 0, 0], o: [0.8, -0.32, -0.2], op: [-0.2, -0.8, -1], wo: 1, d2: [1, 0, 0] }),
  hammer: P({ m: [0.5, 0.3, -0.45], d: [0.75, 0.05, 0.62], up: null, wo: 1, sup: 1, op: [-0.2, -0.8, -1] }),
  blade: P({ m: [0.5, 0.42, -0.35], d: [0.8, -0.05, 0.6], up: [0, 1, 0], o: [0.58, -0.22, -0.2], op: [-0.2, -1, -0.5], wo: 1, d2: [1, 0, 0], up2: [0, 0, 1] }),
  staff: P({ m: [0.7, 0.3, -0.05], d: [0.75, 0, 0.66], up: null, wo: 0.8, sup: 1 }),
  injector: P({ m: [0.8, 0.3, -0.2], d: [1, 0, 0.3] }),
  bow: P({ m: [1.28, -0.18, 0.04], mp: [-0.2, -1, -0.4], d: [1, 0, 0], up: [0, 0.22, 1], o: [0.3, 0.1, 0.1], op: [-0.4, 1, -0.2], wo: 1, sup: 1, st: -0.8 }),
};
const CHEER: Record<WeaponKind, Pose> = Object.fromEntries((Object.keys(CARRY) as WeaponKind[]).map(k => [k, {
  ...CARRY[k], ...(k === 'bow' ? { m: [0.2, -0.35, 0.85] as C, d: [0.3, 0, 0.3] as C, up: [0, -0.3, 1] as C } : { m: [0.15, 0.4, 0.85] as C, d: [0.15, 0.1, 1] as C, up: k === 'hammer' || k === 'staff' ? null : [1, 0, 0] as C }),
  sup: 0, wo: k === 'pistols' ? 1 : CARRY[k].wo, o: k === 'pistols' ? [0.15, -0.4, 0.85] as C : CARRY[k].o, d2: k === 'pistols' ? [0.15, -0.1, 1] as C : CARRY[k].d2, mp: [0, 1, -0.4] as C,
}])) as Record<WeaponKind, Pose>;

/** The attack pose at t seconds into the swing (t past the end: the held aim or guard). */
function attackPose(k: WeaponKind, t: number): Pose {
  const S = WEAPON_STRIKE[k];
  switch (k) {
    case 'rifle': {
      // Up to the shoulder in 0.1 s, then a three-shot burst; each shot kicks the muzzle up and the stock back.
      const kk = kickAt(t, S) + kickAt(t, S + 0.08) + kickAt(t, S + 0.16), a = AIM.rifle;
      return { ...a, m: [a.m[0] - 0.07 * kk, a.m[1], a.m[2] + 0.02 * kk], d: [1, 0, 0.16 * kk] };
    }
    case 'pistols': {
      // Right then left, each arm punching forward with its shot and kicking up.
      const kr = kickAt(t, S), kl = kickAt(t, S + 0.07), a = AIM.pistols;
      return { ...a, m: [a.m[0] - 0.14 * kr, a.m[1], a.m[2] + 0.06 * kr], d: [1, 0, 0.55 * kr], o: [a.o[0] - 0.14 * kl, a.o[1], a.o[2] + 0.06 * kl], d2: [1, 0, 0.55 * kl] };
    }
    case 'injector': {
      const kq = kickAt(t, S), a = AIM.injector;
      return { ...a, m: [a.m[0] - 0.1 * kq, a.m[1], a.m[2] + 0.05 * kq], d: [1, 0, 0.3 + 0.6 * kq] };
    }
    case 'staff': {
      // Raised high (0.1 s), then thrust at the foe; the bolt leaves the crystal at the end of the thrust.
      const up = P({ m: [0.22, 0.45, 0.42], d: [0.25, 0.05, 1], up: null, mp: [-0.2, 1, -0.2], wo: 0, sup: 1 });
      const th = P({ m: [0.88, 0.22, 0.02], d: [1, 0, 0.42], up: null, wo: 0.85, sup: 1 });
      if (t < 0.1) return mix(AIM.staff, up, easeOut(t / 0.1));
      if (t < S) return mix(up, th, easeIn((t - 0.1) / (S - 0.1)));
      return mix(th, AIM.staff, ease((t - S - 0.12) / 0.2));
    }
    case 'hammer': {
      // Wind-up overhead with both hands, then a slam down in front; held a moment on the floor, then back on guard.
      const W = P({ m: [-0.02, 0.2, 0.62], mp: [0, 1, 0.3], d: [-0.85, 0.05, 0.5], up: null, o: [0, 0, 0], op: [0, -1, 0.3], wo: 1, sup: 1 });
      const Sl = P({ m: [0.78, 0.12, -0.5], mp: [-0.2, 0.9, -0.4], d: [0.62, 0, -0.78], up: null, op: [-0.2, -0.9, -0.4], wo: 1, sup: 1 });
      if (t < 0.14) return mix(AIM.hammer, W, easeOut(t / 0.14));
      if (t < S) return mix(W, Sl, easeIn((t - 0.14) / (S - 0.14)));
      return mix(Sl, AIM.hammer, ease((t - 0.42) / 0.22));
    }
    case 'blade': {
      // The blade swings back to the right, then sweeps flat across the front to the left; the shield stays forward.
      const th = t < 0.08 ? -0.4 - 1.5 * easeOut(t / 0.08) : -1.9 + 3.2 * ease((t - 0.08) / 0.17);
      const c = Math.cos(th), s = -Math.sin(th), sw = P({ m: [c * 0.72 + 0.08, s * 0.72 + 0.12, -0.3], mp: [-0.3, 0.6, -1], d: [c, s, 0.08], up: [0, 0, 1],
        o: AIM.blade.o, op: AIM.blade.op, wo: 1, d2: [1, 0, 0], up2: [0, 0, 1], st: 0.35 * Math.sin(th) });
      if (t < 0.06) return mix(AIM.blade, sw, t / 0.06);
      return mix(sw, AIM.blade, ease((t - 0.34) / 0.2));
    }
    case 'bow': {
      // Bow arm up toward the target (0.08 s), the right hand draws the string to the cheek, looses at S, follows through.
      const a = AIM.bow, draw = t < S ? ease((t - 0.03) / (S - 0.05)) : 0;
      const anchor: C = [0.28, 0.06, 0.16], after: C = [0.05, 0.3, 0.2];
      let o: C = anchor, sup = 1 - draw;
      if (t >= S) { o = lerpC(anchor, after, ease((t - S) / 0.08)); sup = ease((t - S - 0.25) / 0.25); }
      return { ...a, o, sup, draw };
    }
  }
}

// ---------- the weapon baked on the back ----------
// Some Meshy heroes carry their weapon slung on the back, fused into the body mesh: the smith's hammer, the oracle's staff,
// the medic's rod, the warden's tower shield. Now that the weapon is in the hands, the slung copy would be a double, so its
// triangles are dropped from the index (once per loaded geometry). Regions are in the normalised bind pose: height 2,
// feet on y = 0, facing +Z (so the back is z < 0); found by plotting each model's vertices.
const segD = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) => {
  const dx = x1 - x0, dy = y1 - y0, k = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - x0 - dx * k, y - y0 - dy * k);
};
const STOWED: Record<string, (x: number, y: number, z: number) => boolean> = {
  smith: (x, y, z) => (y > 1.56 && x > 0.24 && z < 0) || (x > 0.55 && y > 1.45 && z < -0.05) || (z < -0.16 && y > 1.45 && x > 0.1) || (z < -0.14 && segD(x, y, 0.47, 1.55, -0.17, 0.72) < 0.07),
  oracle: (x, y, z) => (x > 0.3 && y > 1.55 && z < 0.05) || (z < -0.15 && segD(x, y, 0.4, 1.62, -0.62, 0.18) < 0.07),
  medic: (x, y, z) => z < -0.12 && segD(x, y, 0.76, 2.12, -0.5, 0.62) < 0.1,
  warden: (x, y, z) => z < -0.19 || (y > 1.66 && z < 0) || (Math.abs(x) > 0.27 && z < -0.12 && y > 0.4),
};
function stow(model: THREE.Object3D, root: THREE.Object3D, cls: string) {
  const inside = STOWED[cls]; if (!inside) return;
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), k = root.scale.x, p = V(), c = V();
  model.traverse(o => {
    const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !m.geometry.index || m.geometry.userData.stowed) return;
    const g = m.geometry, pos = g.attributes.position, idx = g.index!, n = pos.count, at = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p.fromBufferAttribute(pos, i); m.applyBoneTransform(i, p); p.applyMatrix4(m.matrixWorld).applyMatrix4(inv).multiplyScalar(k); at[i * 3] = p.x; at[i * 3 + 1] = p.y; at[i * 3 + 2] = p.z; }
    const keep: number[] = [];
    for (let i = 0; i < idx.count; i += 3) {
      // A triangle goes if its centre or any corner is in the region (long thin straps and posts reach out of it).
      const a = idx.getX(i), b = idx.getX(i + 1), d = idx.getX(i + 2);
      c.set(at[a * 3] + at[b * 3] + at[d * 3], at[a * 3 + 1] + at[b * 3 + 1] + at[d * 3 + 1], at[a * 3 + 2] + at[b * 3 + 2] + at[d * 3 + 2]).divideScalar(3);
      if (!inside(c.x, c.y, c.z) && ![a, b, d].some(j => inside(at[j * 3], at[j * 3 + 1], at[j * 3 + 2]))) keep.push(a, b, d);
    }
    g.setIndex(keep); g.userData.stowed = true;
  });
}

// ---------- the rig ----------
const V = () => new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export function armHero(model: THREE.Object3D, root: THREE.Object3D, cls: string | undefined, opts: { reduced?: () => boolean; debug?: boolean } = {}): Armed | null {
  const kind = cls ? CLASS_WEAPON[cls] : undefined; if (!kind) return null;
  const bones: THREE.Object3D[] = []; model.traverse(o => { if ((o as THREE.Bone).isBone) bones.push(o); });
  const find = (...res: RegExp[]) => { for (const re of res) { const b = bones.find(o => re.test(o.name.replace(/^mixamorig:?/i, ''))); if (b) return b; } return undefined; };
  const B = {
    rArm: find(/^right_?arm$/i, /^upperarm_?r$/i, /^r_?upperarm$/i), rFore: find(/^right_?fore_?arm$/i, /^lowerarm_?r$/i, /^forearm_?r$/i), rHand: find(/^right_?hand$/i, /^hand_?r$/i),
    lArm: find(/^left_?arm$/i, /^upperarm_?l$/i, /^l_?upperarm$/i), lFore: find(/^left_?fore_?arm$/i, /^lowerarm_?l$/i, /^forearm_?l$/i), lHand: find(/^left_?hand$/i, /^hand_?l$/i),
    sp0: find(/^spine$/i), sp1: find(/^spine0?1$/i), sp2: find(/^spine0?2$/i), neck: find(/^neck$/i),
  };
  if (opts.debug) console.info('[weapons3d]', cls, kind, 'bones:', bones.map(b => b.name).join(', '));
  if (!B.rArm || !B.rFore || !B.rHand || !B.lArm || !B.lFore || !B.lHand) return null;
  refs++;
  if (cls) stow(model, root, cls);
  const reduced = opts.reduced ?? (() => false);

  // The weapons, children of the model root; their transforms are written in world space each frame from the hand.
  const main = build(kind === 'pistols' ? 'pistol' : kind), second = kind === 'pistols' ? build('pistol') : kind === 'blade' ? build('shield') : null;
  root.add(main.g); if (second) root.add(second.g);
  // The bow's string (two thin bars from the tips to the nock) and the nocked arrow.
  let str: THREE.Mesh[] = [], arrow: THREE.Group | null = null;
  if (kind === 'bow') {
    str = [0, 1].map(() => { const m = new THREE.Mesh(box(1, 1, 1), getKit().mat.string); m.frustumCulled = false; main.g.add(m); return m; });
    arrow = new THREE.Group(); main.g.add(arrow);
    part(arrow, box(0.025, 0.025, 0.9), 'wood', 0, 0, 0.45); part(arrow, oct(0.045), 'steel', 0, 0, 0.92, 0, 0, 0, 1, 1, 1.8); part(arrow, box(0.01, 0.07, 0.14), 'brass', 0, 0, 0.08);
    arrow.visible = false;
  }
  // Muzzle flashes: a small additive star at each muzzle, shown for a few frames per shot (never with reduced motion).
  const flashCol = kind === 'rifle' ? 0x9ff4ff : kind === 'staff' ? 0xd2b8ff : kind === 'injector' ? 0xbff5d6 : 0xffd8a0;
  const flashMat = new THREE.MeshBasicMaterial({ color: flashCol, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const flashes = [main, second].filter((b): b is Built => !!b && kind !== 'blade' && kind !== 'hammer' && kind !== 'bow').map(b => {
    const f = new THREE.Mesh(oct(0.12), flashMat); f.position.copy(b.tip).add(new THREE.Vector3(0, 0, 0.08)); f.scale.set(1, 1, 2.2); f.visible = false; f.frustumCulled = false;
    f.userData.fx = true; f.castShadow = false; b.g.add(f); return f;
  });

  let t = 99, wA = 0, hold = 0, cheerOn = false, wC = 0, twist = 0;
  const S = WEAPON_STRIKE[kind], shots = [S, ...WEAPON_FOLLOW[kind].map(x => S + x)];
  const v = { sm: V(), F: V(), R: V(), a: V(), b: V(), c: V(), d: V(), e: V(), n: V(), p: V(), q: V(), w: V() };
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qI = new THREE.Quaternion(), m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), sc = V();
  let L = 1;
  /** Aim-frame coefficients to a world point (from the middle of the shoulders) or a direction. */
  const pt = (c: C, out: THREE.Vector3) => out.copy(v.sm).addScaledVector(v.F, c[0] * L).addScaledVector(v.R, c[1] * L).addScaledVector(UP, c[2] * L);
  const dir = (c: C, out: THREE.Vector3) => out.set(0, 0, 0).addScaledVector(v.F, c[0]).addScaledVector(v.R, c[1]).addScaledVector(UP, c[2]).normalize();
  /** Turn a bone (in world space) so the direction `from` becomes `to`, by weight w. */
  const turn = (bone: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, w: number) => {
    if (w <= 0 || from.lengthSq() < 1e-12 || to.lengthSq() < 1e-12) return;
    q1.setFromUnitVectors(from.normalize(), to.normalize()); if (w < 1) q1.slerp(qI, 1 - w);
    bone.getWorldQuaternion(q2); q2.premultiply(q1);
    bone.parent!.getWorldQuaternion(q1); bone.quaternion.copy(q1.invert().multiply(q2)); bone.updateMatrixWorld(true);
  };
  /** Two-bone IK: put the wrist of upper/lower/hand at target, the elbow bent toward pole. */
  const ik = (up: THREE.Object3D, lo: THREE.Object3D, hand: THREE.Object3D, target: THREE.Vector3, pole: THREE.Vector3, w: number) => {
    if (w <= 0.001) return;
    const a = up.getWorldPosition(v.a), b = lo.getWorldPosition(v.b), c = hand.getWorldPosition(v.c);
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
    const n = v.n.subVectors(target, a); let d = n.length(); n.divideScalar(Math.max(d, 1e-6)); d = Math.max(Math.abs(l1 - l2) + 1e-4, Math.min(d, (l1 + l2) * 0.999));
    const cosA = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
    const pp = v.p.copy(pole).addScaledVector(n, -pole.dot(n)); if (pp.lengthSq() < 1e-8) pp.set(0, -1, 0); pp.normalize();
    const elbow = v.e.copy(a).addScaledVector(n, l1 * cosA).addScaledVector(pp, l1 * Math.sqrt(1 - cosA * cosA));
    turn(up, v.d.subVectors(b, a), v.q.subVectors(elbow, a), w);
    lo.getWorldPosition(v.b); hand.getWorldPosition(v.c);
    turn(lo, v.d.subVectors(v.c, v.b), v.q.copy(a).addScaledVector(n, d).sub(v.b), w);
  };
  /** Place weapon b at the hand's grip with forward d and up u (world). */
  const place = (b: Built, hand: THREE.Object3D, fore: THREE.Object3D, d: THREE.Vector3, u: THREE.Vector3) => {
    const h = hand.getWorldPosition(v.c), f = fore.getWorldPosition(v.b);
    const grip = v.w.subVectors(h, f).normalize().multiplyScalar(0.09 * L).add(h);
    const z = d, x = v.a.crossVectors(u, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0).cross(z); x.normalize(); const y = v.b.crossVectors(z, x);
    m4.makeBasis(x, y, z); m4.scale(sc.copy(b.k).multiplyScalar(L)); m4.setPosition(grip);
    root.updateWorldMatrix(true, false); m5.copy(root.matrixWorld).invert();
    b.g.matrix.multiplyMatrices(m5, m4); b.g.updateMatrixWorld(true);
  };
  const d1 = V(), u1 = V(), tgt = V(), pole = V(), sp = V();

  return {
    kind, strikeAt: S,
    attack() { t = 0; hold = 1.15; },
    cheer(on) { cheerOn = on; },
    aiming: () => hold > 0,
    update(dt, aimYaw) {
      const red = reduced();
      // Reduced motion: no wind-up (the strike comes at 0.06 s, as the game times it), no recoil or flash.
      t += red && t < S ? dt * S / 0.06 : dt; hold -= dt;
      wA += ((hold > 0 ? 1 : 0) - wA) * Math.min(1, dt / (hold > 0 ? 0.035 : 0.09));
      wC += ((cheerOn && hold <= 0 ? 1 : 0) - wC) * Math.min(1, dt / 0.12);
      root.updateWorldMatrix(true, true);
      // Body heading from the root; the torso turns toward the aim by up to ~75 degrees, spread over the three spine bones.
      root.getWorldDirection(v.F); const body = Math.atan2(v.F.x, v.F.z);
      const rootYaw = root.rotation.y;
      let want = aimYaw === undefined ? 0 : aimYaw - rootYaw; want = Math.atan2(Math.sin(want), Math.cos(want));
      want = Math.max(-1.3, Math.min(1.3, want)) * wA;
      twist += (want - twist) * Math.min(1, dt * 18);
      let pose = mix(CARRY[kind], t < 2 ? attackPose(kind, t) : AIM[kind], wA);
      if (wC > 0) pose = mix(pose, CHEER[kind], wC);
      // Recoil lives in the attack pose; with reduced motion the guns hold the plain aim instead.
      if (red && (kind === 'rifle' || kind === 'pistols' || kind === 'injector')) { const a = mix(CARRY[kind], AIM[kind], wA); pose = { ...pose, m: a.m, d: a.d, o: a.o, d2: a.d2 }; }
      const spin = twist + pose.st, spines = [B.sp0, B.sp1, B.sp2].filter(Boolean) as THREE.Object3D[];
      if (spines.length && Math.abs(spin) > 1e-4) for (const s of spines) { q1.setFromAxisAngle(UP, spin / spines.length); s.getWorldQuaternion(q2); q2.premultiply(q1); s.parent!.getWorldQuaternion(q1); s.quaternion.copy(q1.invert().multiply(q2)); s.updateMatrixWorld(true); }
      // The head keeps looking at the target through the stance turn.
      if (B.neck && Math.abs(pose.st) > 1e-4) { q1.setFromAxisAngle(UP, -pose.st * 0.8); B.neck.getWorldQuaternion(q2); q2.premultiply(q1); B.neck.parent!.getWorldQuaternion(q1); B.neck.quaternion.copy(q1.invert().multiply(q2)); B.neck.updateMatrixWorld(true); }
      // Aim frame.
      const yaw = body + twist; v.F.set(Math.sin(yaw), 0, Math.cos(yaw)); v.R.crossVectors(v.F, UP);
      B.rArm!.getWorldPosition(v.a); B.lArm!.getWorldPosition(v.b); v.sm.addVectors(v.a, v.b).multiplyScalar(0.5);
      L = B.rArm!.getWorldPosition(v.a).distanceTo(B.rFore!.getWorldPosition(v.b)) + v.b.distanceTo(B.rHand!.getWorldPosition(v.c));
      const bow = kind === 'bow';
      const [mUp, mLo, mHand, oUp, oLo, oHand] = bow ? [B.lArm!, B.lFore!, B.lHand!, B.rArm!, B.rFore!, B.rHand!] : [B.rArm!, B.rFore!, B.rHand!, B.lArm!, B.lFore!, B.lHand!];
      // Main hand to its target, then the weapon into it.
      ik(mUp, mLo, mHand, pt(pose.m, tgt), dir(pose.mp, pole), 1);
      dir(pose.d, d1);
      if (pose.up) dir(pose.up, u1); else u1.crossVectors(d1, v.R).normalize();
      place(main, mHand, mLo, d1, u1);
      // Off hand: on the weapon (support point), or its own target (shield, second pistol, bow string).
      if (pose.wo > 0.001) {
        pt(pose.o, tgt);
        if (pose.sup > 0 && main.sup) tgt.lerp(sp.copy(main.sup).applyMatrix4(main.g.matrixWorld), pose.sup);
        else if (pose.sup > 0 && bow) tgt.lerp(sp.set(0, 0, -0.14).applyMatrix4(main.g.matrixWorld), pose.sup);
        ik(oUp, oLo, oHand, tgt, dir(pose.op, pole), pose.wo);
      }
      if (second) place(second, B.lHand!, B.lFore!, dir(pose.d2, d1), dir(pose.up2, u1));
      // The bow string: straight between the tips, or pulled to the drawing hand; the arrow sits on it while drawing.
      if (bow) {
        const nock = sp.set(0, 0, -0.16);
        if (pose.draw > 0.01) { m5.copy(main.g.matrixWorld).invert(); nock.lerp(oHand.getWorldPosition(v.q).applyMatrix4(m5), Math.min(1, pose.draw * 1.4)); nock.x = 0; }
        for (let i = 0; i < 2; i++) {
          const tip = v.q.set(0, i ? -0.8 : 0.8, -0.16), m = str[i], len = tip.distanceTo(nock);
          m.position.addVectors(tip, nock).multiplyScalar(0.5); m.scale.set(0.014, len, 0.014);
          m.quaternion.setFromUnitVectors(UP, v.w.subVectors(tip, nock).normalize());
        }
        if (arrow) { arrow.visible = hold > 0 && t < S && t > 0.02; arrow.position.copy(nock); arrow.updateMatrixWorld(true); }
        for (const m of str) m.updateMatrixWorld(true);
      }
      // Flashes: a few frames per shot, alternating muzzles for the pistols.
      for (let i = 0; i < flashes.length; i++) {
        let on = false;
        if (!red) for (let j = 0; j < shots.length; j++) { if (kind === 'pistols' && j % 2 !== i) continue; const a = t - shots[j]; if (a >= 0 && a < 0.05) on = true; }
        const f = flashes[i]; f.visible = on;
        if (on) { const s = 0.8 + Math.random() * 0.5; f.scale.set(s, s, 2.2 * s); f.rotation.z = Math.random() * 3; f.updateMatrix(); f.updateMatrixWorld(true); }
      }
    },
    muzzle(out, i = 0) {
      const b = kind === 'pistols' && i % 2 === 1 && second ? second : main;
      return out.copy(b.tip).applyMatrix4(b.g.matrixWorld);
    },
    dispose() {
      main.g.removeFromParent(); second?.g.removeFromParent(); flashMat.dispose();
      if (--refs <= 0 && kit) { refs = 0; for (const g of kit.geo.values()) g.dispose(); for (const m of Object.values(kit.mat)) m.dispose(); kit = null; }
    },
  };
}
