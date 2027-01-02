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
import { handOf } from './grip80';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { load as loadGlb } from './model3d';
import type { Gear, OwnModel } from './ownmodels';

export type WeaponKind = 'bow' | 'crossbow' | 'rifle' | 'pistols' | 'hammer' | 'blade' | 'staff' | 'injector';
export const CLASS_WEAPON: Record<string, WeaponKind> = { hunter: 'crossbow', hacker: 'rifle', scout: 'pistols', smith: 'hammer', warden: 'blade', oracle: 'staff', medic: 'injector', archer: 'bow' }; // v128: archer: a hunter whose card shows a bow (HERO_WEAPON)
/** Seconds from the start of an attack to its release or impact (the string let go, the first shot, the hammer landing). */
export const WEAPON_STRIKE: Record<WeaponKind, number> = { bow: 0.3, crossbow: 0.14, rifle: 0.12, pistols: 0.1, hammer: 0.24, blade: 0.17, staff: 0.2, injector: 0.15 };
/** Further shots after the first, in seconds after it: the rifle's burst and the left pistol. */
export const WEAPON_FOLLOW: Record<WeaponKind, number[]> = { bow: [], crossbow: [], rifle: [0.08, 0.16], pistols: [0.07], hammer: [], blade: [], staff: [], injector: [] };

/** Class name from a hero model url such as /models/heroes/hunter.glb?v=3. */
export const classFromUrl = (url: string) => /\/heroes\/([a-z]+)\.glb/i.exec(url)?.[1]?.toLowerCase();
/** v19: `w=<class>` in a hero url: carry that class's weapon on this body (a hero whose portrait holds another class's weapon). */
export const weaponFromUrl = (url: string) => /[?&]w=([a-z]+)/.exec(url)?.[1];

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
  /** Settles when the hero's own weapon (v77) is in the hands; at once for the class weapons. */
  ready: Promise<unknown>;
  /** After mixer.update: twist the torso toward aimYaw (yaw in the model root's parent, as the root's rotation.y) and pose the arms. */
  update(dt: number, aimYaw?: number, moving?: boolean): void;
  /** World position where shot i leaves: the muzzle, the bow, the staff's crystal, the hammer head or the blade's tip. */
  muzzle(out: THREE.Vector3, i?: number): THREE.Vector3;
  dispose(): void;
}

// ---------- tiers ----------
/** v36: the tier of the class weapon the hero carries (url wt=0..4), or -1 when they fight with their own plain one. */
export const armFromUrl = (url: string) => { const m = /[?&]wt=(\d)/.exec(url); return m ? Math.min(4, +m[1]) : -1; };
/** Hero tier from a model url such as /models/heroes/hunter.glb?v=3&t=4 (data.ts TIER: 0 Common .. 4 Legendary). */
/** v55: the arena's weapon look (url wl=1), green-gold metal with laurel light, whatever the weapon's rarity. */
export const lookFromUrl = (url: string) => /[?&]wl=1/.test(url);
/** v109: the hero's own strike colour (url wg=1..6, strike109.ts) as the light of the runes; undefined for the tier's own. */
export const glowFromUrl = (url: string) => { const m = /[?&]wg=([1-6])/.exec(url); return m ? GLOW[+m[1] - 1] : undefined; };
const GLOW = [0xffc94d, 0x8fe36b, 0x9fd8ff, 0xb48cff, 0xff9bd0, 0xf2f4ff];
const LAUREL = 5;
export const tierFromUrl = (url: string) => { const m = /[?&]t=(\d)/.exec(url); return m ? Math.max(0, Math.min(4, +m[1])) : 0; };
// Per tier: the weapon's body metal, its rune colour and how bright the runes burn. Common is plain gunmetal with cyan
// runes; Uncommon moss-green runes, Rare blue, Mythic violet; Legendary gilds the metal and its runes glow gold.
const TIER_METAL = [0x3a4252, 0x3b4842, 0x33486a, 0x3f3366, 0x4a4438, 0x7d8a45]; // v18: Legendary is dark gunmetal under brass trim and gold runes, not a gold slab
export const TIER_RUNE = [0x3fe6ff, 0x9cc47a, 0x3f9cff, 0x9b5cff, 0xffc247, 0xd6f27a];
const TIER_RUNE_I = [1.2, 1.2, 1.3, 1.4, 1.9, 1.7];

/** v17 round 3: the hero's tier is no longer painted over the body (a tier-coloured rim washed every texture out). It
 *  shows as a ring on the floor under the hero (tierRing) and in the weapon: its metal, its rune colour and a faint
 *  fresnel edge on the authored weapon in the tier colour (worn()). One ramp for both, from the shared palette:
 *  moss for Uncommon, rift cyan for Rare, violet for Mythic, brass for Legendary; Common has no ring. */
export const RING_COL = [0, 0x8fb46e, 0x3fe6ff, 0x9b5cff, 0xd9a64e, 0xb7d06a];
/** A tier ring on the floor: a thin bright line round a soft inner glow, in the tier colour, made from one small canvas
 *  texture. Lies flat at y = 0 of its parent (the hero's root), radius 1 (scale it). On mount it swells once from the
 *  hero's feet (0.7 s); after that it is still. With reduced motion it simply shows. Null for Common. */
export function tierRing(tier: number, reduced: () => boolean, stones = 0): { obj: THREE.Mesh; update(dt: number): void; dispose(): void } | null {
  const hex = RING_COL[tier] || (stones ? 0xaab4c6 : 0); if (!hex) return null;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
  const col = new THREE.Color(hex), rgb = (a: number) => `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},${a})`;
  // In sRGB for the canvas: the colour was given as sRGB hex, the material converts back.
  col.convertLinearToSRGB();
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 63);
  g.addColorStop(0, rgb(0)); g.addColorStop(0.55, rgb(0.05)); g.addColorStop(0.8, rgb(0.22)); g.addColorStop(0.87, rgb(0.95)); g.addColorStop(0.92, rgb(0.95)); g.addColorStop(0.97, rgb(0.18)); g.addColorStop(1, rgb(0));
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  // A dark hairline just inside the bright line keeps it readable on a light floor too.
  x.strokeStyle = 'rgba(20,24,36,.7)'; x.lineWidth = 1.5; x.beginPath(); x.arc(64, 64, 63 * 0.84, 0, Math.PI * 2); x.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const obj = new THREE.Mesh(geo, mat); obj.renderOrder = 2; obj.userData.fx = true; obj.frustumCulled = false; obj.castShadow = false; obj.receiveShadow = false;
  // v101: every fifth level sets a cut stone into the ring (marks70.ts)
  let all: THREE.InstancedMesh | null = null, gem: THREE.BufferGeometry | null = null, gmat: THREE.MeshStandardMaterial | null = null;
  if (stones) {
    gem = new THREE.OctahedronGeometry(0.15, 0).scale(1, 1.45, 1); gmat = new THREE.MeshStandardMaterial({ emissive: hex, emissiveIntensity: 0.1, roughness: 0.55, metalness: 0, flatShading: true });
    const col = new THREE.Color(hex); gmat.color.setRGB(col.r ** 1.7 * 0.5, col.g ** 1.7 * 0.5, col.b ** 1.7 * 0.5); // deeper than the ring: the halls' light washes a pale stone white
    all = new THREE.InstancedMesh(gem, gmat, stones); const at = new THREE.Matrix4(); all.castShadow = true; all.userData.fx = true; all.frustumCulled = false;
    for (let i = 0; i < stones; i++) { const a = Math.PI / 2 + (i - (stones - 1) / 2) * Math.PI / 3; all.setMatrixAt(i, at.makeRotationY(a).setPosition(Math.cos(a) * 1.04, 0.24, Math.sin(a) * 1.04)); } // from the front outwards, where the camera looks
    obj.add(all);
  }
  let t = reduced() ? 9 : 0;
  const apply = () => { const k = Math.min(1, t / 0.7), e = 1 - (1 - k) ** 3; obj.scale.setScalar(0.35 + 0.65 * e); mat.opacity = Math.min(1, 0.2 + 1.6 * k) * (1 + 0.35 * Math.sin(Math.min(1, t / 1.4) * Math.PI)); };
  apply();
  return { obj, update(dt) { if (t >= 1.4) return; t = reduced() ? 9 : t + dt; apply(); }, dispose() { obj.removeFromParent(); geo.dispose(); mat.dispose(); tex.dispose(); all?.dispose(); gem?.dispose(); gmat?.dispose(); } };
}
/** How many stones the ring carries (the url's mk=). */
export const stonesFromUrl = (url: string) => { const m = /[?&]mk=(\d)/.exec(url); return m ? Math.min(6, +m[1]) : 0; };

// ---------- shared kit: geometries (all tiers) and materials (per tier), made once, released with the last armed hero ----------
type Mats = Record<'metal' | 'brass' | 'dark' | 'wood' | 'steel' | 'rune' | 'crystal' | 'salve' | 'glass' | 'string', THREE.Material>;
type KitTex = Record<'metalN' | 'metalR' | 'metalD' | 'brassR' | 'leatherN' | 'leatherD', THREE.Texture>;
interface Kit { geo: Map<string, THREE.BufferGeometry>; mats: Map<number, Mats>; flash: THREE.Texture; tex?: KitTex }
let kit: Kit | null = null, refs = 0;
/** The muzzle-flash sprite: a hot core with four soft spikes, white on transparent (tinted by its material). */
const flashTexture = () => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 4; i++) { x.save(); x.translate(32, 32); x.rotate(i * Math.PI / 2 + Math.PI / 4 * (i % 2) * 0); x.beginPath(); x.moveTo(-3, 0); x.lineTo(0, -31); x.lineTo(3, 0); x.closePath(); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const getKit = (): Kit => kit ??= { geo: new Map(), mats: new Map(), flash: flashTexture() };
// v17: shared tiling detail for the authored weapons (public/tex/run, made by art-src/weapons/textures.py from Poly Haven
// CC0 scans): a pitted wear normal and a roughness map for gunmetal and steel, brushed roughness for brass, leather grain.
// The GLB's UVs are box-projected over (-3..3) arm lengths, so a repeat of 18 is three tiles per arm length.
const KIT_TEX = '/tex/run/', KIT_TEX_V = 2;
const kitTex = (): KitTex => {
  const k = getKit(); if (k.tex) return k.tex;
  const L = new THREE.TextureLoader();
  const t = (name: string, rep: number, flat: string, srgb = false) => {
    const x = L.load(`${KIT_TEX}${name}.webp?v=${KIT_TEX_V}`, undefined, undefined, () => {
      // missing file: a flat 1 px stand-in (neutral normal or full roughness), so the shader never samples nothing
      const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d')!; g.fillStyle = flat; g.fillRect(0, 0, 1, 1); (x as THREE.Texture<unknown>).image = c; x.needsUpdate = true;
    });
    x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(rep, rep); x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.anisotropy = 4; return x;
  };
  // v17b: plus albedo detail (grime for the metals, grain for the leather), multiplied into the tier colour, so it
  // survives every tier swap and gives the hero-card close-up a surface to read.
  return k.tex = { metalN: t('metal_n', 18, '#8080ff'), metalR: t('metal_r', 12, '#ffffff'), metalD: t('metal_d', 9, '#ffffff', true), brassR: t('brass_r', 10, '#ffffff'),
    leatherN: t('leather_n', 14, '#8080ff'), leatherD: t('leather_d', 14, '#ffffff', true) };
};
/** A kit material for the authored GLB weapons: the mesh's baked COLOR_0 (R ambient occlusion, G edge wear; see
 *  art-src/weapons/bake.py) darkens the crevices and lifts the worn edges toward a paler, smoother version of the
 *  tier's colour, so the bake follows every tier swap; plus the tiling detail maps. */
const worn = (base: THREE.MeshStandardMaterial, o: { normal?: THREE.Texture; ns?: number; rough?: THREE.Texture; map?: THREE.Texture; wear: number; lift: number; spec?: number; rim?: number }) => {
  const m = base.clone(); m.vertexColors = true;
  if (o.normal) { m.normalMap = o.normal; m.normalScale.setScalar(o.ns ?? 1); }
  if (o.rough) m.roughnessMap = o.rough;
  if (o.map) m.map = o.map;
  const wc = { value: base.color.clone().lerp(new THREE.Color(0xf2f4f8), o.lift) }, wk = { value: o.wear }, sk = { value: o.spec ?? 1 };
  // The tier's fresnel edge (none for Common): no constant term and a tight power, so only the silhouette catches it.
  const rc = { value: new THREE.Color(o.rim ?? 0).multiplyScalar(o.rim ? 0.25 : 0) };
  m.onBeforeCompile = sh => {
    sh.uniforms.wearCol = wc; sh.uniforms.wearK = wk; sh.uniforms.specK = sk; sh.uniforms.rimCol = rc;
    sh.fragmentShader = 'uniform vec3 wearCol;\nuniform float wearK;\nuniform float specK;\nuniform vec3 rimCol;\n' + sh.fragmentShader
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += rimCol * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 5.0);')
      .replace('#include <color_fragment>', 'float kAo = vColor.r, kWear = vColor.g * wearK;\n\tdiffuseColor.rgb = mix(diffuseColor.rgb, wearCol, kWear);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = mix(roughnessFactor, roughnessFactor * 0.55, kWear);')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n\treflectedLight.indirectDiffuse *= kAo; reflectedLight.indirectSpecular *= kAo * specK;\n\treflectedLight.directDiffuse *= mix(1.0, kAo, 0.6); reflectedLight.directSpecular *= mix(1.0, kAo, 0.8);');
  };
  m.customProgramCacheKey = () => 'kitWorn2'; return m;
};
/** The same metal with the runes in another light. Kept by metal and colour, so ten heroes share it. */
const litKit = new Map<Mats, Map<number, Mats>>();
function lit(M: Mats, col: number): Mats {
  const by = litKit.get(M) ?? new Map<number, Mats>(); litKit.set(M, by); const have = by.get(col); if (have) return have;
  const tint = (x: THREE.Material) => { const c = (x as THREE.MeshStandardMaterial).clone(); c.color.set(col); c.emissive.set(col); return c; }, m = { ...M, rune: tint(M.rune), crystal: tint(M.crystal) } as Mats; by.set(col, m); return m;
}
const matsFor = (tier: number, glb = false): Mats => {
  const k = getKit(), key = tier + (glb ? 10 : 0); const have = k.mats.get(key); if (have) return have;
  if (glb) {
    const P = matsFor(tier), T = kitTex();
    const g: Mats = { ...P,
      // v17b: stronger pitting and a brighter reflection on the metals (indirect specular x1.6-1.8), so the roughness
      // breakup shows in the room's dim environment as well as on the bright card stage.
      metal: worn(P.metal as THREE.MeshStandardMaterial, { normal: T.metalN, ns: 0.9, rough: T.metalR, map: T.metalD, wear: 0.9, lift: tier === 4 ? 0.3 : 0.42, spec: 1.8, rim: RING_COL[tier] }),
      steel: worn(P.steel as THREE.MeshStandardMaterial, { normal: T.metalN, ns: 0.55, rough: T.metalR, map: T.metalD, wear: 0.6, lift: 0.5, spec: 1.4, rim: RING_COL[tier] }),
      brass: worn(P.brass as THREE.MeshStandardMaterial, { rough: T.brassR, wear: 0.75, lift: 0.4, spec: 1.6, rim: RING_COL[tier] }),
      dark: worn(P.dark as THREE.MeshStandardMaterial, { normal: T.leatherN, ns: 1.2, map: T.leatherD, wear: 0.5, lift: 0.18 }),
    };
    k.mats.set(key, g); return g;
  }
  const std = (color: number, metalness: number, roughness: number, emissive = 0, emissiveIntensity = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, emissive, emissiveIntensity, ...extra });
  const rune = TIER_RUNE[tier], gold = tier >= 4;
  const m: Mats = {
    metal: std(TIER_METAL[tier], gold ? 0.9 : 0.7, gold ? 0.35 : 0.45),
    brass: std(0xc99a4b, 0.8, 0.35),
    dark: std(0x2a2622, 0.15, 0.75), // leather wraps and grips
    wood: std(0x6e4b2c, 0.05, 0.7),
    steel: std(0xd8e0ea, 0.85, 0.26),
    rune: std(rune, 0.1, 0.35, rune, TIER_RUNE_I[tier], { toneMapped: false }),
    crystal: std(rune, 0.1, 0.12, rune, 0.55 * TIER_RUNE_I[tier], { transparent: true, opacity: 0.92 }),
    salve: std(0x7ee0a8, 0, 0.2, 0x3fbf7a, 1.2, { toneMapped: false }),
    glass: std(0xd8f4ff, 0, 0.05, 0, 0, { transparent: true, opacity: 0.32, depthWrite: false }),
    string: new THREE.MeshBasicMaterial({ color: 0xeaf4ff }),
  };
  k.mats.set(key, m); return m;
};
const geo = (key: string, make: () => THREE.BufferGeometry) => { const k = getKit(); let g = k.geo.get(key); if (!g) k.geo.set(key, g = make()); return g; };
/** Turned along +Z: pts are [radius, z], from one end of the axis to the other. */
const lathe = (key: string, pts: [number, number][], seg = 16) => geo('l' + key, () => new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg).rotateX(Math.PI / 2));
/** Turned along +Y (a hammer head, a flask): pts are [radius, y]. */
const latheY = (key: string, pts: [number, number][], seg = 16) => geo('y' + key, () => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg));
/** A side profile (x forward along +Z, y up) extruded to thickness w across X, its edges rounded by a bevel. */
const prof = (key: string, pts: [number, number][], w: number, bev = 0.014) => geo('p' + key, () => {
  const d = Math.max(0.002, w - 2 * bev);
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: d, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -d / 2).rotateY(-Math.PI / 2); return toCreasedNormals(g, 0.7);
});
/** A top-down profile (x forward along +Z, y across X) extruded to thickness w along Y: blades and guards that lie flat. */
const flat = (key: string, pts: [number, number][], w: number, bev = 0.008) => geo('f' + key, () => prof('_' + key, pts, w, bev).clone().rotateZ(Math.PI / 2));
/** A tapering tube along a smooth curve (bow limbs, cage prongs): radius r0 at the start to r1 at the end. */
const limb = (key: string, pts: THREE.Vector3[], r0: number, r1: number, seg = 24, rad = 8) => geo('t' + key, () => {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, seg, 1, rad, false), p = g.attributes.position, o = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, o); const r = r0 + (r1 - r0) * i / seg; for (let j = 0; j <= rad; j++) { const n = i * (rad + 1) + j; q.fromBufferAttribute(p, n).sub(o).multiplyScalar(r).add(o); p.setXYZ(n, q.x, q.y, q.z); } }
  return g;
});
const rbox = (w: number, h: number, d: number, r = Math.min(w, h, d) * 0.35) => geo(`r${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r));
/** A ring around +Z (radius, tube). */
const ring = (r: number, tube: number) => geo(`o${r},${tube}`, () => new THREE.TorusGeometry(r, tube, 8, 28));
const rod = () => geo('rod', () => new THREE.CylinderGeometry(1, 1, 1, 6)); // unit cylinder along Y, for the bow string

function part(parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz);
  o.castShadow = true; o.frustumCulled = false; parent.add(o); return o;
}

// Each weapon is built in its own frame: the grip at the origin (where the hand closes), +Z forward (barrel, blade,
// shaft, arrow), +Y up. One unit is one arm length, so the same weapon fits any hero. `tip` is the muzzle point, `sup`
// where the other hand holds. A Meshy GLB can replace a built weapon if it keeps that frame (grip at the origin, +Z forward).
interface Built { g: THREE.Group; tip: THREE.Vector3; sup?: THREE.Vector3; k: THREE.Vector3; str?: [THREE.Vector3, THREE.Vector3]; nock?: THREE.Vector3 }
// Uniform size per weapon on top of the arm-length unit: chibi heroes have big hands and heads, so weapons are drawn a
// little larger than life to read at the run camera's distance. v17: the pistol is sized to the hand (the authored GLB
// is longer than the old procedural one: 0.9 x 0.79 is about 0.7 arm lengths).
const SIZE: Record<string, number> = { crossbow: 1.15, rifle: 1.0, pistol: 0.9, hammer: 1.0, blade: 1.05, shield: 1.05, staff: 1.05, injector: 1.7, bow: 1.1 }; // v18: the bow at about the body's height (1.4 spanned 40% of a phone)
function build(kind: WeaponKind | 'pistol' | 'shield', M: Mats): Built {
  // v19: the crossbow shows the rifle's procedural frame until its authored GLB (crossbow.glb) is in.
  const b = build0(kind === 'crossbow' ? 'rifle' : kind, M); b.k.setScalar(SIZE[kind] ?? 1); return b;
}
function build0(kind: WeaponKind | 'pistol' | 'shield', M: Mats): Built {
  const g = new THREE.Group(); g.matrixAutoUpdate = false; const k = new THREE.Vector3(1, 1, 1);
  // Parts are laid out in a design frame and shifted so the grip lands on the origin.
  const body = new THREE.Group(); g.add(body);
  const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).add(body.position);
  switch (kind) {
    case 'rifle': {
      body.position.set(0, 0.13, 0.03);
      // Stock, receiver and the drop of the butt in one bevelled profile; the pistol grip and a curved magazine under it.
      part(body, prof('rifle', [[-0.66, -0.2], [-0.18, -0.05], [0.52, -0.05], [0.54, 0.0], [0.54, 0.12], [0.46, 0.17], [-0.1, 0.17], [-0.2, 0.1], [-0.62, 0.1], [-0.68, 0.02]], 0.13), M.metal);
      part(body, prof('rgrip', [[-0.06, -0.04], [0.06, -0.04], [0.0, -0.26], [-0.12, -0.26]], 0.095), M.dark);
      part(body, prof('rmag', [[0.14, -0.04], [0.29, -0.04], [0.31, -0.3], [0.17, -0.33]], 0.085), M.metal);
      part(body, rbox(0.092, 0.05, 0.1), M.brass, 0, -0.24, 0.235, -0.1); // magazine base plate
      part(body, ring(0.05, 0.011), M.brass, 0, -0.08, 0.05, 0, Math.PI / 2, 0, 1, 1, 1); // trigger guard
      // Barrel shroud (turned, with brass bands and a rune vent on top), the barrel and a muzzle brake.
      part(body, lathe('rshroud', [[0, 0.5], [0.085, 0.5], [0.085, 0.56], [0.072, 0.6], [0.072, 1.06], [0.08, 1.09], [0.06, 1.13], [0, 1.13]]), M.metal, 0, 0.07, 0);
      part(body, ring(0.075, 0.013), M.brass, 0, 0.07, 0.64); part(body, ring(0.075, 0.013), M.brass, 0, 0.07, 1.0);
      part(body, rbox(0.03, 0.014, 0.36), M.rune, 0, 0.145, 0.82);
      part(body, lathe('rbarrel', [[0, 1.12], [0.032, 1.12], [0.03, 1.32], [0, 1.32]], 10), M.metal, 0, 0.07, 0);
      part(body, lathe('rbrake', [[0, 1.3], [0.052, 1.3], [0.058, 1.34], [0.052, 1.41], [0.036, 1.43], [0, 1.43]], 12), M.brass, 0, 0.07, 0);
      part(body, ring(0.058, 0.01), M.rune, 0, 0.07, 1.36);
      // Rune strips along both sides of the receiver, a brass sight and a rune inlay in the stock.
      for (const s of [1, -1]) { part(body, rbox(0.012, 0.03, 0.5), M.rune, s * 0.072, 0.07, 0.18); part(body, rbox(0.012, 0.025, 0.26), M.rune, s * 0.072, 0.0, -0.42, 0.28); }
      part(body, rbox(0.05, 0.06, 0.16), M.brass, 0, 0.21, 0.16);
      return { g, k, tip: at(0, 0.07, 1.46), sup: at(0, 0.0, 0.78) };
    }
    case 'pistol': {
      body.position.set(0, 0.12, 0.07);
      part(body, prof('pslide', [[-0.1, 0.0], [0.5, 0.0], [0.52, 0.03], [0.52, 0.12], [0.48, 0.145], [-0.08, 0.145], [-0.12, 0.1]], 0.095), M.metal);
      part(body, prof('pgrip', [[-0.08, 0.005], [0.12, 0.005], [0.12, -0.03], [0.02, -0.03], [-0.02, -0.26], [-0.15, -0.26], [-0.1, -0.02]], 0.085), M.dark);
      part(body, ring(0.045, 0.01), M.brass, 0, -0.06, 0.05, 0, Math.PI / 2, 0);
      for (const s of [1, -1]) part(body, rbox(0.012, 0.028, 0.44), M.rune, s * 0.05, 0.085, 0.22);
      part(body, lathe('pmuz', [[0, 0.5], [0.04, 0.5], [0.044, 0.56], [0.034, 0.6], [0, 0.6]], 12), M.brass, 0, 0.07, 0);
      part(body, ring(0.043, 0.009), M.rune, 0, 0.07, 0.56);
      part(body, rbox(0.04, 0.05, 0.05), M.brass, 0, 0.14, -0.1, 0.4); // hammer spur
      return { g, k, tip: at(0, 0.07, 0.62) };
    }
    case 'hammer': {
      // A long two-handed haft (wood, leather at the grip, brass ferrules) and a turned octagonal head across it:
      // two flared striking faces with brass bands, a burning rune ring at its waist and a spike on top.
      part(g, lathe('hhaft', [[0, -0.36], [0.04, -0.36], [0.038, 1.42], [0, 1.42]], 10), M.wood);
      part(g, lathe('hwrap', [[0, -0.2], [0.05, -0.2], [0.05, 0.36], [0, 0.36]], 10), M.dark);
      part(g, lathe('hpommel', [[0, -0.5], [0.05, -0.48], [0.075, -0.42], [0.06, -0.35], [0, -0.35]], 10), M.brass);
      part(g, ring(0.046, 0.012), M.brass, 0, 0, 0.62); part(g, ring(0.044, 0.012), M.brass, 0, 0, 1.0);
      part(g, lathe('hsock', [[0, 1.3], [0.05, 1.3], [0.075, 1.4], [0.07, 1.45], [0, 1.45]], 8), M.brass);
      const head = new THREE.Group(); head.position.set(0, 0, 1.6); g.add(head);
      part(head, latheY('hhead', [[0, -0.34], [0.17, -0.34], [0.2, -0.3], [0.2, -0.2], [0.15, -0.12], [0.145, 0], [0.15, 0.12], [0.2, 0.2], [0.2, 0.3], [0.17, 0.34], [0, 0.34]], 8), M.metal, 0, 0, 0, 0, Math.PI / 8, 0);
      for (const y of [-0.25, 0.25]) part(head, ring(0.205, 0.024), M.brass, 0, y, 0, Math.PI / 2);
      part(head, ring(0.15, 0.022), M.rune, 0, 0, 0, Math.PI / 2);
      part(head, lathe('hspike', [[0, 0.12], [0.08, 0.12], [0.05, 0.22], [0, 0.36]], 8), M.metal);
      return { g, k, tip: new THREE.Vector3(0, 0, 1.6), sup: new THREE.Vector3(0, 0, 0.55) };
    }
    case 'blade': {
      // The blade lies flat in the X-Z plane (its broad face up when held level), a rune fuller down both faces.
      part(g, flat('bblade', [[0.13, -0.075], [1.15, -0.068], [1.44, 0], [1.15, 0.068], [0.13, 0.075]], 0.03), M.steel);
      part(g, rbox(0.03, 0.052, 0.86, 0.01), M.rune, 0, 0, 0.64);
      part(g, flat('bguard', [[0.05, -0.27], [0.12, -0.3], [0.16, -0.22], [0.13, 0], [0.16, 0.22], [0.12, 0.3], [0.05, 0.27], [0.08, 0]], 0.08, 0.012), M.brass);
      part(g, lathe('bgrip', [[0, -0.2], [0.048, -0.2], [0.042, 0.07], [0, 0.07]], 10), M.dark);
      part(g, lathe('bpommel', [[0, -0.34], [0.05, -0.32], [0.07, -0.26], [0.05, -0.2], [0, -0.2]], 10), M.brass);
      return { g, k, tip: new THREE.Vector3(0, 0, 1.44) };
    }
    case 'shield': {
      // Worn on the forearm: +Z is the face (toward the foe), +Y up. A domed round shield, brass rim and boss, a rune ring.
      part(g, lathe('sdome', [[0, 0.16], [0.2, 0.145], [0.38, 0.1], [0.48, 0.05], [0.52, 0.0], [0.5, -0.02], [0, -0.02]], 28), M.metal);
      part(g, ring(0.505, 0.035), M.brass, 0, 0, 0.02);
      part(g, ring(0.3, 0.02), M.rune, 0, 0, 0.12);
      part(g, lathe('sboss', [[0, 0.25], [0.06, 0.24], [0.11, 0.19], [0.13, 0.13], [0, 0.13]], 16), M.brass);
      return { g, k, tip: new THREE.Vector3(0, 0, 0.25) };
    }
    case 'staff': {
      part(g, lathe('sshaft', [[0, -1.18], [0.036, -1.18], [0.03, 1.36], [0, 1.36]], 10), M.wood);
      part(g, lathe('sfoot', [[0, -1.3], [0.03, -1.3], [0.05, -1.2], [0.045, -1.12], [0, -1.12]], 10), M.brass);
      part(g, lathe('swrap', [[0, -0.14], [0.046, -0.14], [0.046, 0.22], [0, 0.22]], 10), M.dark);
      for (const z of [-0.6, 0.5, 1.0]) part(g, ring(0.04, 0.011), M.brass, 0, 0, z);
      part(g, lathe('scollar', [[0, 1.3], [0.045, 1.3], [0.085, 1.42], [0.07, 1.46], [0, 1.46]], 12), M.brass);
      // The crystal (six-sided, burning in the tier's rune colour) inside a cage of three curved brass prongs.
      part(g, lathe('scrystal', [[0, 1.46], [0.1, 1.58], [0.11, 1.74], [0, 1.98]], 6), M.crystal);
      for (let i = 0; i < 3; i++) {
        const P = (r: number, z: number) => new THREE.Vector3(r, 0, z);
        part(g, limb('sprong', [P(0.075, 1.42), P(0.17, 1.58), P(0.16, 1.8), P(0.04, 2.0)], 0.02, 0.014, 16, 6), M.brass, 0, 0, 0, 0, 0, i * Math.PI * 2 / 3 + Math.PI / 6);
      }
      part(g, lathe('scap', [[0, 1.98], [0.045, 1.99], [0, 2.07]], 8), M.brass);
      return { g, k, tip: new THREE.Vector3(0, 0, 1.72), sup: new THREE.Vector3(0, 0, -0.45) };
    }
    case 'injector': {
      body.position.set(0, 0.12, 0.07);
      part(body, prof('igrip', [[-0.08, 0.0], [0.08, 0.0], [0.02, -0.26], [-0.12, -0.26]], 0.085), M.dark);
      part(body, lathe('ibody', [[0, -0.14], [0.07, -0.14], [0.085, -0.06], [0.085, 0.34], [0.065, 0.42], [0, 0.42]], 14), M.metal, 0, 0.07, 0);
      part(body, ring(0.087, 0.014), M.brass, 0, 0.07, 0.04); part(body, ring(0.087, 0.014), M.brass, 0, 0.07, 0.3);
      for (const s of [1, -1]) part(body, rbox(0.012, 0.026, 0.22), M.rune, s * 0.088, 0.07, 0.17);
      part(body, lathe('inoz', [[0, 0.42], [0.045, 0.42], [0.03, 0.55], [0.012, 0.64], [0, 0.66]], 12), M.brass, 0, 0.07, 0);
      // A glass flask of green salve on top, brass at its neck.
      const fl = new THREE.Group(); fl.position.set(0, 0.14, 0.12); body.add(fl);
      part(fl, latheY('iflask', [[0, 0], [0.075, 0.01], [0.095, 0.07], [0.075, 0.14], [0.036, 0.17], [0.036, 0.23], [0, 0.23]], 14), M.glass);
      part(fl, latheY('isalve', [[0, 0.012], [0.066, 0.02], [0.082, 0.07], [0.066, 0.12], [0, 0.12]], 14), M.salve);
      part(fl, ring(0.04, 0.012), M.brass, 0, 0.21, 0, Math.PI / 2);
      return { g, k, tip: at(0, 0.07, 0.66) };
    }
    case 'bow': {
      // A recurve in the Y-Z plane, held at the riser: each limb sweeps back toward the archer (-Z) and its tip curls
      // forward again. Gunmetal limbs taper from the riser to brass tips; rune nodes sit on the limbs' faces.
      for (const s of [1, -1]) {
        const P = (y: number, z: number) => new THREE.Vector3(0, s * y, z);
        part(g, limb(s > 0 ? 'bu' : 'bd', [P(0.12, 0.02), P(0.4, -0.01), P(0.68, -0.1), P(0.9, -0.2), P(1.02, -0.17), P(1.08, -0.08)], 0.06, 0.022), M.metal);
        // A rune line down the belly of each limb: the bow's shape stays readable against a dark floor.
        part(g, limb(s > 0 ? 'bru' : 'brd', [P(0.2, 0.055), P(0.42, 0.04), P(0.68, -0.05), P(0.88, -0.14)], 0.016, 0.01, 16, 5), M.rune);
        part(g, rbox(0.05, 0.06, 0.05, 0.02), M.brass, 0, s * 1.08, -0.08);
      }
      part(g, prof('briser', [[-0.06, -0.2], [0.03, -0.22], [0.07, -0.12], [0.05, 0.0], [0.07, 0.12], [0.03, 0.22], [-0.06, 0.2], [-0.04, 0.0]], 0.075), M.dark);
      for (const y of [-0.15, 0.15]) part(g, rbox(0.085, 0.03, 0.1), M.brass, 0, y, 0.0);
      part(g, rbox(0.04, 0.02, 0.05), M.brass, 0.045, 0.05, 0.04); // arrow rest
      return { g, k, tip: new THREE.Vector3(0, 0.05, 0.12), str: [new THREE.Vector3(0, 1.07, -0.1), new THREE.Vector3(0, -1.07, -0.1)], nock: new THREE.Vector3(0, 0.05, -0.1) };
    }
  }
  return { g, k, tip: new THREE.Vector3() };
}
/** The bow's arrow, its nock at the origin, pointing +Z: shaft, steel head, fletching in the rune colour. */
function arrowOf(M: Mats, light?: number) {
  const a = new THREE.Group();
  if (light !== undefined) { // v130: the archers' own arrows are made of light, as on their cards: a white-hot core, a long blade for a head, three feathers of the same light
    const core = new THREE.MeshBasicMaterial({ color: new THREE.Color(light).lerp(new THREE.Color(0xffffff), 0.2) }), skin = new THREE.MeshBasicMaterial({ color: light, side: THREE.DoubleSide });
    part(a, lathe('lshaft', [[0, 0], [0.017, 0.02], [0.017, 0.96], [0, 0.98]], 6), core);
    const head = part(a, lathe('lhead', [[0, 0.86], [0.062, 0.98], [0.03, 1.12], [0, 1.32]], 4), core); head.scale.x = 0.45;
    for (let i = 0; i < 3; i++) part(a, prof('lfl', [[0.02, 0], [0.3, 0], [0.2, 0.07], [-0.03, 0.1]], 0.008, 0.002), skin, 0, 0, 0, 0, 0, i * Math.PI * 2 / 3);
    return a;
  }
  part(a, lathe('ashaft', [[0, 0], [0.02, 0], [0.02, 0.98], [0, 0.98]], 6), M.brass);
  part(a, lathe('ahead', [[0, 0.95], [0.055, 0.97], [0.04, 1.03], [0, 1.16]], 6), M.steel);
  for (let i = 0; i < 3; i++) part(a, prof('afl', [[0.04, 0], [0.24, 0], [0.21, 0.065], [0.06, 0.07]], 0.008, 0.002), M.rune, 0, 0, 0, 0, 0, i * Math.PI * 2 / 3);
  part(a, lathe('anock', [[0, -0.03], [0.02, -0.02], [0.02, 0.02], [0, 0.02]], 6), M.brass);
  return a;
}

// ---------- authored weapons (GLB) ----------
// v17: each weapon is also authored in Blender (art-src/weapons/build.py) in the same frame as build() (grip at the
// origin, +Z forward, one unit = one arm length) and saved to public/models/weapons/<name>.glb with its points in
// weapons.json. The procedural weapon shows at once; the GLB replaces it when loaded (and if it fails, the procedural
// one stays). The GLB's materials are named by role and swapped for this tier's kit materials, so the runes take the
// tier colour and Legendary gilds the metal; its "crystal" node burns like the procedural crystal, "string" is the
// bow string (its middle ring is moved to draw it) and "arrow" the nocked arrow (its nock at its origin, along +Z).
type GlbName = 'crossbow' | 'rifle' | 'pistol' | 'hammer' | 'blade' | 'shield' | 'staff' | 'injector' | 'bow';
interface GlbMeta { tip: number[]; sup?: number[]; nock?: number[]; str?: number[][] ; /** v128: the colour of a bow string */ cord?: string; /** v130: how many strings side by side (Gorhak's bow has three) */ cords?: number }
const GLB_V = 21;
let metaP: Promise<Record<string, GlbMeta>> | null = null;
const glbWeapon = (name: string) => {
  metaP ??= fetch(`/models/weapons/weapons.json?v=${GLB_V}`).then(r => { if (!r.ok) throw new Error('weapons.json ' + r.status); return r.json(); })
    .catch(e => { metaP = null; throw e; });
  return Promise.all([loadGlb(`/models/weapons/${name}.glb?v=${GLB_V}`), metaP]).then(([scene, meta]) => {
    if (!meta[name]) throw new Error('no meta for ' + name);
    return { scene, meta: meta[name] };
  });
};
/** Asks early for the points of all weapons and, v77, for one hero's own weapon. */
export const warmWeapon = (own?: string) => own ? glbWeapon(own) : fetch(`/models/weapons/weapons.json?v=${GLB_V}`).then(r => r.text());
/** True if o or one of its parents up to top is named like re (GLTFLoader may suffix names). */
const under = (o: THREE.Object3D | null, top: THREE.Object3D, re: RegExp) => { for (; o && o !== top; o = o.parent) if (re.test(o.name)) return true; return false; };
/** o's matrix relative to top (an ancestor), from the local matrices. */
const relTo = (o: THREE.Object3D, top: THREE.Object3D, out = new THREE.Matrix4()) => {
  out.identity(); for (let x: THREE.Object3D | null = o; x && x !== top; x = x.parent) { x.updateMatrix(); out.premultiply(x.matrix); } return out;
};
const glbMat = (M: Mats, mesh: THREE.Object3D, top: THREE.Object3D, m: THREE.Material): THREE.Material => {
  if (under(mesh, top, /^crystal/i)) return M.crystal;
  switch (m.name.replace(/[._]\d+$/, '')) {
    case 'metal': return M.metal; case 'brass': return M.brass; case 'leather': return M.dark; case 'rune': return M.rune;
    case 'steel': return M.steel; case 'glass': return M.glass; case 'string': return M.string;
  }
  return M.metal;
};
/** Replace the procedural parts of b with a clone of the GLB (muzzle flashes stay); returns the clone. M null (v77, a
 *  hero's own weapon): it keeps the materials it came with. */
function adopt(b: Built, src: THREE.Object3D, meta: GlbMeta, M: Mats | null, sat?: number): THREE.Object3D {
  const w = src.clone(true); w.name = 'glb'; w.position.set(0, 0, 0); w.quaternion.identity(); w.scale.setScalar(1);
  w.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    if (M) m.material = Array.isArray(m.material) ? m.material.map(x => glbMat(M, m, w, x)) : glbMat(M, m, w, m.material);
    else { m.material = (m.material as THREE.Material).clone(); m.material.userData.own = true; m.material.userData.sat = sat; } // its own copy: room3d.ts lights it
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  });
  // it takes the drawing order of what it replaces: a run gives the hero his own, so his silhouette never shows through his weapon
  const old = b.g.children.filter(c => !c.userData.fx && !c.userData.orn), order = Math.max(0, ...old.map(c => { let n = 0; c.traverse(o => { n = Math.max(n, o.renderOrder); }); return n; }));
  w.traverse(o => { o.renderOrder = order; });
  for (const c of old) b.g.remove(c);
  b.g.add(w);
  b.tip.fromArray(meta.tip);
  if (meta.sup) (b.sup ??= new THREE.Vector3()).fromArray(meta.sup);
  if (meta.nock) (b.nock ??= new THREE.Vector3()).fromArray(meta.nock);
  if (meta.str?.length === 2) b.str = [new THREE.Vector3().fromArray(meta.str[0]), new THREE.Vector3().fromArray(meta.str[1])];
  return w;
}

// ---------- v36: ornaments ----------
// The named weapons of a class (arsenal.ts) share a frame and grow richer with rarity: Rare carries rune shards, Mythic
// adds swept fins, Legendary a brass orbit ring with stones on it. They hang where the weapon is heaviest: z along it,
// r how far out, y up, l their size.
const ORN: Record<string, { z: number; r: number; y: number; l: number; back?: number }> = {
  hammer: { z: 1.6, r: 0.2, y: 0, l: 1.15 }, blade: { z: 0.2, r: 0.09, y: 0, l: 0.8 }, shield: { z: 0, r: 0.3, y: 0, l: 0.9 }, pistol: { z: 0.36, r: 0.085, y: 0.19, l: 0.5 },
  crossbow: { z: 0.72, r: 0.1, y: 0.1, l: 0.8 }, rifle: { z: 0.8, r: 0.1, y: 0.2, l: 0.8 }, staff: { z: 1.32, r: 0.2, y: 0, l: 1 }, injector: { z: 0.42, r: 0.1, y: 0.1, l: 0.55 }, bow: { z: 0.1, r: 0.12, y: 0, l: 0.9 },
};
function ornament(b: Built, name: string, tier: number, M: Mats, far = 1) {
  const a = ORN[name]; if (!a || tier < 2) return;
  const g = new THREE.Group(); g.userData.orn = true; g.position.set(0, a.y, a.z * far); b.g.add(g);
  const shard = geo('ornShard', () => new THREE.OctahedronGeometry(0.062, 0).scale(0.85, 0.85, 2.7)), n = tier - 1;
  // shards stand out along the weapon, two to a side, leaning forward
  for (const s of [1, -1]) for (let i = 0; i < n; i++) part(g, shard, M.crystal, s * (a.r + 0.05 * a.l), (i - (n - 1) / 2) * 0.1 * a.l, -0.1 * i * a.l, 0, s * 0.5, 0, a.l, a.l, a.l * (1 + 0.25 * (n - i)));
  if (tier >= 3) { const fin = flat('ornFin', [[-0.3, 0], [0.02, 0.05], [0.3, 0.3], [0.12, 0.08], [0.16, 0], [-0.1, -0.03]], 0.03);
    for (const s of [1, -1]) part(g, fin, M.metal, s * a.r * 0.9, 0, -0.1 * a.l, 0, 0, s < 0 ? Math.PI : 0, a.l, a.l, a.l); }
  if (tier >= 4) { const R = a.r + 0.17 * a.l; part(g, ring(1, 0.055), M.brass, 0, 0, 0, 0, 0, 0, R, R, R);
    for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3; part(g, shard, M.rune, Math.cos(t) * R, Math.sin(t) * R, 0, 0, 0, 0, 0.55 * a.l, 0.55 * a.l, 0.4 * a.l); } }
}
/** A class weapon on its own, for icons (art-src/arsenal) and cards: tier 0..4. */
export async function weaponProp(cls: string, tier: number): Promise<THREE.Group> {
  refs++; const kind = CLASS_WEAPON[cls], out = new THREE.Group(), names = kind === 'pistols' ? ['pistol', 'pistol'] : kind === 'blade' ? ['blade', 'shield'] : [kind];
  for (let i = 0; i < names.length; i++) { const b = build(names[i] as WeaponKind | 'pistol' | 'shield', matsFor(tier)); ornament(b, names[i], tier, matsFor(tier));
    try { const w = await glbWeapon(names[i] as GlbName); adopt(b, w.scene, w.meta, matsFor(tier, true)); } catch { /* the built one stays */ }
    b.g.matrixAutoUpdate = true; b.g.name = names[i]; out.add(b.g); }
  return out;
}

// ---------- poses ----------
// A pose in aim-frame coefficients [F, R, U]: positions in arm lengths from the middle of the shoulders, directions unitless.
type C = [number, number, number];
interface Pose {
  m: C; mp: C; d: C; up: C | null;          // main hand target, its elbow pole, main weapon forward and up (null: in the swing plane)
  o: C; op: C; wo: number; sup: number;      // off hand target and pole, its IK weight, and how much it holds the main weapon instead
  d2: C; up2: C;                             // second item (left pistol, shield) forward and up
  bn?: number; st: number; draw: number;                  // v121: bow of the torso (radians, forward); stance twist (- = left shoulder forward), bow draw 0..1
}
const P = (p: Partial<Pose>): Pose => ({ m: [0.3, 0.45, -0.6], mp: [-0.3, 0.7, -1], d: [1, 0, 0], up: [0, 0, 1], o: [0.3, -0.45, -0.6], op: [-0.3, -0.7, -1], wo: 0, sup: 0, d2: [1, 0, 0], up2: [0, 0, 1], st: 0, draw: 0, ...p });
const lerpC = (a: C, b: C, k: number): C => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
function mix(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return a; if (k >= 1) return b;
  return { m: lerpC(a.m, b.m, k), mp: lerpC(a.mp, b.mp, k), d: lerpC(a.d, b.d, k), up: a.up && b.up ? lerpC(a.up, b.up, k) : (k < 0.5 ? a.up : b.up),
    o: lerpC(a.o, b.o, k), op: lerpC(a.op, b.op, k), wo: a.wo + (b.wo - a.wo) * k, sup: a.sup + (b.sup - a.sup) * k,
    d2: lerpC(a.d2, b.d2, k), up2: lerpC(a.up2, b.up2, k), bn: (a.bn ?? 0) + ((b.bn ?? 0) - (a.bn ?? 0)) * k, st: a.st + (b.st - a.st) * k, draw: a.draw + (b.draw - a.draw) * k };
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
  // v80: carried in both hands across the body, the head up beside the left shoulder
  hammer: P({ m: [0.42, 0.4, -0.72], d: [0.12, -0.62, 0.76], up: null, wo: 1, sup: 1, op: [-0.1, -1, -0.7] }),
  blade: P({ m: [0.35, 0.5, -0.6], d: [0.75, 0.15, 0.65], up: [0, 1, 0], o: [0.42, -0.5, -0.6], op: [-0.2, -1, -0.6], wo: 1, d2: [1, -0.45, 0], up2: [0, 0, 1] }), // v17: shield low, the helmet clear
  staff: P({ m: [0.45, 0.62, -0.42], mp: [-0.6, 0.6, -1], d: [0.05, 0.06, 1], up: null }), // v80: stood on the ground, the fist at the chest
  injector: P({ m: [0.35, 0.45, -0.62], d: [1, 0.12, -0.6] }),
  // r14: carried low across the body, nose down to the left and the prod rolled up toward the viewer, so it reads as a crossbow, not a gun.
  crossbow: P({ m: [0.45, 0.32, -0.55], mp: [-0.3, 0.8, -1], d: [0.55, -0.6, -0.4], up: [0.75, 0.1, 0.65], wo: 1, sup: 1, op: [-0.2, -0.8, -1] }),
  bow: P({ m: [0.28, -0.78, -0.55], mp: [-0.3, -0.8, -1], d: [0.3, -1, -0.1], up: [0.3, -0.35, 1], o: [0.3, 0.45, -0.6] }), // v128: out at the side, broadside to the one who looks: edge on, it was a line through the leg
};
// Held between attacks while a foe is in sight: ranged weapons stay aimed, melee weapons on guard.
const AIM: Record<WeaponKind, Pose> = {
  rifle: P({ m: [0.38, 0.14, -0.14], mp: [-0.3, 0.9, -0.7], d: [1, 0, 0], up: [0, 0, 1], wo: 1, sup: 1, op: [-0.1, -0.7, -1], st: -0.5 }),
  // v17 round 3: each pistol rolled outward (about 50 degrees), so from the run's camera behind the hero it shows its
  // side, grip and slide, instead of two tubes pointing up the screen.
  pistols: P({ m: [0.8, 0.36, -0.2], mp: [-0.2, 0.8, -1], d: [1, 0, 0], up: [0, 0.75, 0.65], o: [0.8, -0.36, -0.2], op: [-0.2, -0.8, -1], wo: 1, d2: [1, 0, 0], up2: [0, -0.75, 0.65] }),
  hammer: P({ m: [0.28, 0.36, -0.6], d: [0.72, -0.3, 0.62], up: null, wo: 1, sup: 1, op: [-0.2, -0.8, -1] }),
  blade: P({ m: [0.5, 0.42, -0.35], d: [0.8, -0.05, 0.6], up: [0, 1, 0], o: [0.6, -0.32, -0.5], op: [-0.2, -1, -0.5], wo: 1, d2: [1, 0, 0], up2: [0, 0, 1] }), // guard below the eyes
  staff: P({ m: [0.22, 0.42, -0.5], d: [0.86, -0.32, 0.38], up: null, wo: 1, sup: 1, op: [-0.1, -1, -0.7] }), // levelled at the foe, crystal first, a little across the body so its length shows from behind
  injector: P({ m: [0.8, 0.3, -0.2], d: [1, 0, 0.3] }),
  // v19: the crossbow is shouldered like the rifle, rolled a little so its prod shows broadside from the run camera.
  crossbow: P({ m: [0.4, 0.14, -0.12], mp: [-0.3, 0.9, -0.7], d: [1, 0, 0], up: [0, -0.35, 1], wo: 1, sup: 1, op: [-0.1, -0.7, -1], st: -0.5 }),
  // v17 round 3: the drawn bow is canted almost flat (its top toward the right), so from the run's high camera behind
  // the hero it reads broadside as a drawn bow aimed at the foe, not as a stick standing over the head.
  bow: P({ m: [1.28, -0.18, 0.04], mp: [-0.2, -1, -0.4], d: [1, 0, 0], up: [0, 1, 0.42], o: [0.3, 0.1, 0.1], op: [-0.4, 1, -0.2], wo: 1, sup: 1, st: -0.8 }),
};
const CHEER: Record<WeaponKind, Pose> = Object.fromEntries((Object.keys(CARRY) as WeaponKind[]).map(k => [k, {
  ...CARRY[k], ...(k === 'bow' ? { m: [0.2, -0.35, 0.85] as C, d: [0.3, 0, 0.3] as C, up: [0, -0.3, 1] as C } : { m: [0.15, 0.4, 0.85] as C, d: [0.15, 0.1, 1] as C, up: k === 'hammer' || k === 'staff' ? null : [1, 0, 0] as C }),
  sup: 0, wo: k === 'pistols' ? 1 : CARRY[k].wo, o: k === 'pistols' ? [0.15, -0.4, 0.85] as C : CARRY[k].o, d2: k === 'pistols' ? [0.15, -0.1, 1] as C : CARRY[k].d2, mp: [0, 1, -0.4] as C,
}])) as Record<WeaponKind, Pose>;

/** v117: a short hammer in one hand (`one` in ownmodels.ts), as on the hero's card. Held in two, its head came up into the face. */
const ONE = {
  carry: P({ m: [0.2, 0.42, -0.86], mp: [-0.6, 0.7, -0.4], d: [0.8, 0.16, -0.5], up: null }),
  run: P({ m: [0.3, 0.46, -0.66], mp: [-0.7, 0.7, -0.5], d: [0.86, 0.12, 0.3], up: null }),
  aim: P({ m: [0.42, 0.54, -0.42], mp: [-0.3, 0.8, -1], d: [0.3, 0.34, 0.9], up: null }),
  back: P({ m: [-0.05, 0.62, 0.42], mp: [-0.3, 1, -0.1], d: [-0.66, 0.12, 0.7], up: null }),
  hit: P({ m: [0.6, 0.34, -0.62], mp: [-0.6, 0.9, -0.1], d: [0.85, -0.1, -0.36], up: null }),
};
/** The blow with it: up behind the shoulder, down in front, in the time of the two-handed one. */
function oneBlow(t: number): Pose {
  const S = WEAPON_STRIKE.hammer;
  if (t < 0.14) return mix(ONE.aim, ONE.back, easeOut(t / 0.14));
  if (t < S) return mix(ONE.back, ONE.hit, easeIn((t - 0.14) / (S - 0.14)));
  return mix(ONE.hit, ONE.aim, ease((t - 0.42) / 0.22));
}
/** v121: a long hammer, axe or pick of a hero's own, always in both hands: the right low before the hip, the left up the handle, the head
 *  beside the left shoulder and its broad side to the viewer; on guard it slants forward past the face, never before it. */
const TWO = {
  carry: P({ m: [0.56, 0.36, -0.84], mp: [-0.4, 0.9, -0.6], d: [0.1, -0.7, 0.68], up: [0.1, 0.68, 0.7], wo: 1, sup: 1, op: [-0.2, -1, -0.6] }),
  run: P({ m: [0.54, 0.38, -0.76], mp: [-0.4, 0.9, -0.6], d: [0.3, -0.7, 0.6], up: [0.1, 0.62, 0.72], wo: 1, sup: 1, op: [-0.2, -1, -0.6] }),
  aim: P({ m: [0.5, 0.42, -0.66], mp: [-0.4, 0.9, -0.7], d: [0.5, -0.56, 0.66], up: null, wo: 1, sup: 1, op: [-0.2, -1, -0.6] }),
};
// Drawn back over the left shoulder, not overhead: lifted higher, the arms go into the face and the shoulder plates fold.
const TWO_UP = P({ m: [0.58, 0.1, -0.46], mp: [-0.3, 1, -0.4], d: [-0.38, -0.46, 0.8], up: null, op: [-0.3, -1, -0.3], wo: 1, sup: 1, st: 0.4, bn: -0.08 });
const TWO_DOWN = P({ m: [0.5, 0.26, -0.62], mp: [-0.3, 0.9, -0.4], d: [0.74, 0.06, -0.67], up: null, op: [-0.2, -0.9, -0.4], wo: 1, sup: 1, st: -0.18, bn: 0.42 });
/** The blow: from the shoulder down in front, the body bowing after it. */
function twoBlow(t: number): Pose {
  const S = WEAPON_STRIKE.hammer;
  if (t < 0.14) return mix(TWO.aim, TWO_UP, easeOut(t / 0.14));
  if (t < S) return mix(TWO_UP, TWO_DOWN, easeIn((t - 0.14) / (S - 0.14)));
  return mix(TWO_DOWN, TWO.aim, ease((t - 0.42) / 0.22));
}
/** v118: a staff in one hand, the other left open as on the card: it stands on the ground, slants up in a run, points at the foe. */
const ONE_STAFF = {
  run: P({ m: [0.34, 0.6, -0.6], mp: [-0.7, 0.7, -0.5], d: [0.66, 0, 0.75], up: null }),
  aim: P({ m: [0.42, 0.5, -0.4], mp: [-0.3, 0.8, -1], d: [0.78, 0.02, 0.62], up: null }),
  back: P({ m: [0.02, 0.56, -0.26], mp: [-0.4, 1, -0.4], d: [0.6, 0.12, 0.8], up: null }),
  thrust: P({ m: [0.74, 0.36, -0.2], mp: [-0.3, 0.8, -0.8], d: [1, -0.06, 0.34], up: null }),
};
/** v118: a syringe held up beside the shoulder while standing, as on the card. */
const ONE_NEEDLE = P({ m: [0.42, 0.52, -0.42], mp: [-0.5, 0.7, -1], d: [0.12, 0.1, 1], up: null });
/** v118: a blaster in one hand, the other free, as on Fizzwick's card: down at the side, half raised in a run, the arm straight at the foe. */
const ONE_GUN = {
  carry: P({ m: [0.24, 0.46, -0.84], mp: [-0.7, 0.6, -0.3], d: [0.8, 0.12, -0.55] }),
  run: P({ m: [0.56, 0.54, -0.56], mp: [-0.7, 0.7, -0.5], d: [1, 0.08, -0.12] }),
  aim: P({ m: [0.84, 0.42, -0.3], mp: [-0.2, 0.7, -1], d: [1, 0, 0], st: 0.2 }),
};
/** v121: the same with the other hand under the barrel (`prop`). */
const PROP_GUN = {
  carry: P({ m: [0.42, 0.34, -0.74], mp: [-0.6, 0.8, -0.5], d: [0.86, -0.3, -0.42], wo: 1, sup: 1, op: [-0.2, -1, -0.8] }),
  run: P({ m: [0.5, 0.32, -0.62], mp: [-0.6, 0.8, -0.6], d: [1, -0.22, -0.1], wo: 1, sup: 1, op: [-0.2, -1, -0.8] }),
  aim: P({ m: [0.6, 0.2, -0.3], mp: [-0.2, 0.8, -1], d: [1, 0, 0], wo: 1, sup: 1, op: [-0.1, -0.8, -1], st: -0.3 }),
};
/** v142: the same with a tablet held up in the other hand, its pane tilted to the sky and to the eye. */
const READ: Partial<Pose> = { wo: 1, o: [0.66, -0.62, -0.42], op: [-0.5, -1, -0.5], d2: [0.7, 0.05, 0.6], up2: [-0.6, 0, 0.7] };
const READ_GUN = { carry: { ...ONE_GUN.carry, ...READ }, run: { ...ONE_GUN.run, ...READ }, aim: { ...ONE_GUN.aim, ...READ } };
function oneShot(t: number, kind: 'rifle' | 'pistols' = 'rifle', a = ONE_GUN.aim): Pose {
  const S = WEAPON_STRIKE[kind], k = WEAPON_FOLLOW[kind].reduce((sum, x) => sum + kickAt(t, S + x), kickAt(t, S));
  return { ...a, m: [a.m[0] - 0.08 * k, a.m[1], a.m[2] + 0.03 * k], d: [1, 0, Math.min(0.12, 0.12 * k)] };
}
function oneThrust(t: number): Pose {
  const S = WEAPON_STRIKE.staff;
  if (t < 0.07) return mix(ONE_STAFF.aim, ONE_STAFF.back, easeOut(t / 0.07));
  if (t < S) return mix(ONE_STAFF.back, ONE_STAFF.thrust, ease((t - 0.07) / (S - 0.07)));
  return mix(ONE_STAFF.thrust, ONE_STAFF.aim, ease((t - S - 0.12) / 0.2));
}

/** The heroes' own weapons are long: raised outward, so that the whole weapon stays in the picture and clear of the face. */
const OWN_CHEER: Pick<Pose, 'm' | 'd'> = { m: [0.35, 0.62, 0.05], d: [0.3, 0.5, 0.75] };

/** The attack pose at t seconds into the swing (t past the end: the held aim or guard). */
function attackPose(k: WeaponKind, t: number): Pose {
  const S = WEAPON_STRIKE[k];
  switch (k) {
    case 'rifle': {
      // Up to the shoulder in 0.1 s, then a three-shot burst; each shot kicks the muzzle up (~4 degrees) and the stock back.
      const kk = kickAt(t, S) + kickAt(t, S + 0.08) + kickAt(t, S + 0.16), a = AIM.rifle;
      return { ...a, m: [a.m[0] - 0.07 * kk, a.m[1], a.m[2] + 0.02 * kk], d: [1, 0, Math.min(0.07, 0.07 * kk)] }; // ~4 degrees of kick a shot
    }
    case 'crossbow': {
      // One heavy bolt: a hard kick up and back, the stock settling over ~0.2 s.
      const kq = kickAt(t, S) * 0.7 + (t < S ? 0 : Math.exp(-(t - S) / 0.12)) * 0.3, a = AIM.crossbow;
      return { ...a, m: [a.m[0] - 0.1 * kq, a.m[1], a.m[2] + 0.04 * kq], d: [1, 0, Math.min(0.12, 0.12 * kq)] };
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
      // Drawn back to the shoulder (0.07 s), then thrust at the foe; the bolt leaves the crystal at the end of the thrust.
      const up = P({ m: [-0.02, 0.48, -0.4], d: [0.85, -0.2, 0.5], up: null, mp: [-0.2, 1, -0.4], wo: 1, sup: 1, op: [-0.1, -1, -0.7] }); // drawn back at the shoulder, crystal up
      const th = P({ m: [0.48, 0.32, -0.36], d: [1, -0.28, 0.32], up: null, wo: 1, sup: 1, op: [-0.1, -1, -0.7] });
      if (t < 0.07) return mix(AIM.staff, up, easeOut(t / 0.07));
      if (t < S) return mix(up, th, ease((t - 0.07) / (S - 0.07)));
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
      return mix(sw, AIM.blade, ease((t - 0.39) / 0.2)); // the sweep's end held 140 ms, so the cut reads
    }
    case 'bow': {
      // Bow arm up toward the target (0.08 s), the right hand draws the string to the cheek, looses at S, follows through.
      const a = AIM.bow, draw = t < S ? ease((t - 0.03) / 0.15) : 0; // drawn by 0.18 s, held full (arrow on the string) to the release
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
  warden: (x, y, z) => z < -0.19 || (y > 1.66 && z < 0) || (Math.abs(x) > 0.27 && z < -0.12 && y > 0.4) || (Math.abs(x) > 0.16 && y > 1.48 && z < -0.13), // v17: the last, the two strap posts that stood up behind the shoulders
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
const UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1);

/** v17 round 3: how much larger each weapon is drawn in the run (opts.run), on top of SIZE: Archero-style oversized props,
 *  so every class's weapon reads at a phone's distance (about 28 CSS px or more at 390 px). The card stages keep SIZE. */
const RUN_SIZE: Record<string, number> = { crossbow: 0.88, rifle: 1.6, pistol: 1.75, hammer: 1.45, blade: 1.55, shield: 1.3, staff: 1.4, injector: 1.5, bow: 1.3 };
/** v80: where a weapon is held, in its own units: the direction of the handle there (x, y, z of the weapon, toward the thumb),
 *  how thick it is (r; r2 for the second hand) and how high its middle lies over the weapon's own zero. */
interface Handle { a: [number, number, number]; r: number; r2?: number; y: number; z?: number; /** a staff's lower end: standing, it rests on the ground */ foot?: number }
const POLE: Handle = { a: [0, 0, 1], r: 0.055, y: 0 }, STOCK: Handle = { a: [0, 1, 0.25], r: 0.06, r2: 0.09, y: -0.08 };
const STAFF: Handle = { ...POLE, foot: -1.35 };
/** v128: the bar behind a tall shield, a little farther along the fingers than a handle lies in the warden's glove. */
const BAR: Handle = { a: [0, 1, 0], r: 0.05, y: 0, z: -0.15 };
const HANDLE: Record<string, Handle> = {
  hammer: POLE, blade: POLE, staff: STAFF, rifle: STOCK, pistol: STOCK, crossbow: STOCK, injector: STOCK, shield: { a: [0, 1, 0], r: 0.05, y: 0 }, bow: { a: [0, 1, 0], r: 0.05, y: 0 },
  'eos-staff': STAFF, 'nyx-staff': STAFF, 'lira-hammer': { ...POLE, r: 0.07 }, 'bor-hammer': { ...POLE, r: 0.075 }, 'kael-hammer': { ...POLE, r: 0.085 }, 'tor-hammer': { ...POLE, r: 0.07 }, 'hnat-hammer': { ...POLE, r: 0.052 },
  'sava-axe': { ...POLE, r: 0.04 }, 'kit-blaster': { a: [0, 1, 0.4], r: 0.045, y: 0.03 }, 'lada-syringe': { ...POLE, r: 0.034 }, 'zina-staff': { ...POLE, r: 0.064, z: 0.04, foot: -2.3 }, 'ostap-hammer': { ...POLE, r: 0.058 },
  'zoryana-hammer': { ...POLE, r: 0.051 }, 'fedir-staff': { ...POLE, r: 0.066, z: -0.42, foot: -2.27 }, 'iryna-mace': { ...POLE, r: 0.05 }, 'mykyta-pick': { ...POLE, r: 0.051 }, 'oles-pistol': { a: [0, 1, 0.35], r: 0.05, y: 0 },
  'ruzha-staff': { ...POLE, r: 0.055, z: -0.34, foot: -2.72 }, 'yevka-hammer': { ...POLE, r: 0.049 }, 'taras-hammer': { ...POLE, r: 0.057 }, 'ivo-axe': { ...POLE, r: 0.049 }, 'danka-harpoon': { a: [0, 1, 0.1], r: 0.055, y: 0 },
  'bohdan-shield': { ...BAR, z: -0.03 }, 'halyna-shield': { ...BAR, z: 0 }, 'stepan-shield': { ...BAR, z: 0 }, 'vovk-bow': { a: [0, 1, 0], r: 0.05, y: 0 }, 'bila-bow': { a: [0, 1, 0], r: 0.05, y: 0 }, 'bohdan-mace': { ...POLE, r: 0.044 }, 'halyna-mace': { ...POLE, r: 0.04 }, 'stepan-mace': { ...POLE, r: 0.042 },
  'marta-syringe': { ...POLE, r: 0.03, r2: 0.03 }, 'svit-staff': { ...POLE, r: 0.04, r2: 0.036 }, 'alder-staff': { ...POLE, r: 0.046, r2: 0.046 }, 'olena-rod': { ...POLE, r: 0.052, z: -0.1 }, 'pylyp-hook': { ...POLE, r: 0.065, r2: 0.085 }, 'vixen-harpoon': { a: [0, 1, 0.25], r: 0.07, r2: 0.1, y: -0.12, z: -0.1 }, 'myron-blaster': { a: [0, 1, 0.22], r: 0.05, r2: 0.09, y: 0 }, 'myron-tablet': { a: [0, 1, 0], r: 0.045, y: 0 }, 'mia-crystal': { ...POLE, r: 0.04 }, 'mia-tablet': { a: [0, 1, 0], r: 0.042, y: 0 }, 'vira-sceptre': { ...POLE, r: 0.038 }, 'vira-page': { a: [0, 1, 0], r: 0.04, y: 0 }, 'lesya-pen': { ...POLE, r: 0.039 }, 'lesya-tablet': { a: [0, 1, 0], r: 0.04, y: 0 }, 'orysia-pistol': { a: [0, 1, 0.3], r: 0.042, y: 0 }, 'orysia-lantern': { a: [1, 0, 0], r: 0.013, y: -0.03 }, 'yarko-harpoon': { a: [0, 1, 0.22], r: 0.045, r2: 0.1, y: 0 }, 'wren-crossbow': { a: [0, 0.25, 1], r: 0.09, r2: 0.09, y: 0.08 },
};
/** v128: a tall shield (GEAR) stands off to the left between fights, so the hero is seen beside it; the mace is up at the right shoulder. */
const SHIELDED = { ...CARRY.blade, m: [0.38, 0.8, -0.6] as C, mp: [-0.5, 0.9, -1] as C, d: [0.6, 0.45, 0.6] as C, o: [0.5, -0.24, -0.55] as C, op: [-0.2, -1, -0.25] as C, d2: [1, -0.25, 0] as C };
const SHIELD_AIM = { ...AIM.blade, m: [0.42, 0.75, -0.55] as C, d: [0.8, 0.4, 0.42] as C, o: [0.6, -0.18, -0.52] as C, op: [-0.2, -1, -0.25] as C };
// v80: a staff is not walked upright: on the way, and all through a fight seen from above, both hands hold it across the body.
const RUNNING: Partial<Record<WeaponKind, Pose>> = { staff: P({ m: [0.3, 0.42, -0.72], d: [0.5, -0.62, 0.6], up: null, wo: 1, sup: 1, op: [-0.1, -1, -0.7] }) };
export function armHero(model: THREE.Object3D, root: THREE.Object3D, cls: string | undefined, opts: { /** v19: the class whose weapon this hero carries, when it is not the body's (url w=) */ wcls?: string; reduced?: () => boolean; debug?: boolean; /** hero tier 0..4: the weapon's metal and rune colour */ tier?: number;
  /** v17 round 3: the run's dress: oversized weapons (RUN_SIZE). */ run?: boolean; /** v36: the equipped class weapon's tier (url wt=), -1 for none */ arm?: number; /** v55: the arena's look (url wl=) */ look?: boolean; /** v109: the rune light (url wg=) */ glow?: number; /** v77: the hero's own weapon file (ownmodels.ts) */ own?: OwnModel; /** v128: the hero's own weapon and shield in the hands of the class body (ownmodels.ts) */ gear?: Gear } = {}): Armed | null {
  const kind = opts.wcls ? CLASS_WEAPON[opts.wcls] : cls ? CLASS_WEAPON[cls] : undefined; if (!kind) return null;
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
  if (cls && !opts.own) stow(model, root, cls);
  const reduced = opts.reduced ?? (() => false);

  // The weapons, children of the model root; their transforms are written in world space each frame from the hand.
  const arm = opts.arm ?? -1, tierN = Math.max(0, Math.min(4, Math.round(arm >= 0 ? arm : opts.tier ?? 0))), tierM = opts.look ? LAUREL : tierN, M = opts.glow === undefined ? matsFor(tierM) : lit(matsFor(tierM), opts.glow);
  const mainName = kind === 'pistols' ? 'pistol' : kind, secName = opts.own?.off ? 'shield' : kind === 'pistols' ? opts.own?.one ? '' : 'pistol' : kind === 'blade' ? 'shield' : '';
  const main = build(mainName, M), second = secName ? build(secName as 'pistol' | 'shield', M) : null;
  // In the run the weapon grows around its grip; `big` keeps the off hand's hold (sup) at its old distance from the grip,
  // so a two-handed weapon is still held within reach.
  const big = opts.run ? opts.own?.run ?? opts.gear?.run ?? RUN_SIZE[mainName] ?? 1 : 1;
  const twin = kind === 'pistols' && !!second && !opts.own?.off, pair = !!opts.own && twin; // v118: a hero's own pistol is carried in both hands, v119: or in one (`one`)
  if (opts.own?.thin) for (const b of pair ? [main, second!] : [main]) { b.k.x *= opts.own.thin; b.k.y *= opts.own.thin; }
  if (opts.run) { main.k.multiplyScalar(big); second?.k.multiplyScalar(pair ? big : opts.gear?.runShield ?? (opts.own?.off ? big : RUN_SIZE[secName]) ?? 1); }
  const own = opts.own?.weapon ?? opts.gear?.weapon, side = opts.gear?.shield ?? opts.own?.off;
  if (arm >= 0) { if (!own) ornament(main, mainName, arm, M); if (second && secName === 'pistol' && !own) ornament(second, secName, arm, M); }
  root.add(main.g); if (second) root.add(second.g);
  // The bow's string (two thin bars from the tips to the nock) and the nocked arrow.
  let str: THREE.Mesh[] = [], arrow: THREE.Object3D | null = null;
  if (kind === 'bow') {
    str = [0, 1].map(() => { const m = new THREE.Mesh(rod(), M.string); m.frustumCulled = false; m.userData.fx = true; main.g.add(m); return m; });
    arrow = arrowOf(M, own ? 0x6f9bff : undefined); arrow.userData.fx = true; main.g.add(arrow);
    arrow.visible = false;
  }
  // The authored GLB weapons replace the procedural ones once loaded. The bow's GLB string gets its own copy of the
  // geometry in the weapon frame; `mids` are its middle ring (vertex index, offset from the nock), moved to draw it.
  let dead = false, chain: THREE.Object3D | null = null, glbStr: THREE.Mesh | null = null; const mids: [number, number, number, number][] = [];
  const glbName = (kind === 'pistols' ? 'pistol' : kind) as GlbName;
  const take = (b: Built, name: string) => glbWeapon(name).then(({ scene, meta }) => {
    if (dead) return;
    const w = adopt(b, scene, meta, own || side === name ? null : opts.glow === undefined ? matsFor(tierM, true) : lit(matsFor(tierM, true), opts.glow), opts.own?.sat);
    if (own && opts.glow !== undefined) w.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.isMeshStandardMaterial && !m.emissiveMap) { m.emissive.set(opts.glow!); m.emissiveIntensity = .16; } });
    // r15: the crossbow's rune lines burn cyan at every tier (Legendary gold on its brass would vanish); the tier shows in the metal.
    if (kind === 'crossbow' && tierN && !opts.look && opts.glow === undefined) { const gold = matsFor(tierN, true).rune, cyan = matsFor(0, true).rune; w.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.material === gold) m.material = cyan; }); }
    w.traverse(o => { if (o.name === 'chain') chain = o; });
    for (const f of flashes) if (f.parent === b.g) { f.position.copy(b.tip).add(new THREE.Vector3(0, 0, 0.2)); f.updateMatrix(); }
    if (b !== main || kind !== 'bow') return;
    let sNode: THREE.Mesh | null = null, aNode: THREE.Object3D | null = null;
    w.traverse(o => { if (!sNode && (o as THREE.Mesh).isMesh && /^string/i.test(o.name)) sNode = o as THREE.Mesh; if (!aNode && /^arrow/i.test(o.name)) aNode = o; });
    if (sNode) { for (const m of str) m.removeFromParent(); str = []; } if (aNode) { arrow?.removeFromParent(); arrow = null; }
    if (str.length) for (let n = 1; n < (meta.cords ?? 1); n++) for (const _ of [0, 1]) { const m = str[0].clone(); m.frustumCulled = false; main.g.add(m); str.push(m); }
    if (meta.cord) for (const m of str) { m.material = (m.material as THREE.MeshStandardMaterial).clone(); (m.material as THREE.MeshStandardMaterial).color.set(meta.cord); }
    const nk = b.nock ?? new THREE.Vector3();
    if (sNode) {
      const sm = sNode as THREE.Mesh, rel = relTo(sm, w), g = sm.geometry, p = g.attributes.position, n = p.count;
      const pos = new Float32Array(n * 3), q = new THREE.Vector3();
      for (let i = 0; i < n; i++) { q.fromBufferAttribute(p, i).applyMatrix4(rel); pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z; if (Math.abs(q.y - nk.y) < 0.3) mids.push([i, q.x - nk.x, q.y - nk.y, q.z - nk.z]); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); if (g.index) sg.setIndex(Array.from(g.index.array as ArrayLike<number>)); sg.computeVertexNormals();
      glbStr = new THREE.Mesh(sg, M.string); glbStr.frustumCulled = false; glbStr.castShadow = true; glbStr.renderOrder = sm.renderOrder; sm.removeFromParent(); b.g.add(glbStr);
    }
    if (aNode) {
      // A holder at the nock, aimed each frame; the arrow node inside it keeps its own (dequantising) transform.
      const an = aNode as THREE.Object3D, hold = new THREE.Group(), m = relTo(an, w).premultiply(new THREE.Matrix4().makeTranslation(-nk.x, -nk.y, -nk.z));
      an.removeFromParent(); m.decompose(an.position, an.quaternion, an.scale); hold.add(an); hold.visible = false; b.g.add(hold); arrow = hold;
    }
  }).catch(e => { if (opts.debug) console.info('[weapons3d] keeping the procedural', name, e?.message ?? e); });
  // Muzzle flashes: a small additive star at each muzzle, shown for a few frames per shot (never with reduced motion).
  const flashCol = kind === 'rifle' ? 0x9ff4ff : kind === 'staff' ? 0xd2b8ff : kind === 'injector' ? 0xbff5d6 : 0xffd8a0;
  const flashMat = new THREE.MeshBasicMaterial({ color: flashCol, map: getKit().flash, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  // A sprite flash: two crossed quads stretched along the barrel and one facing it, so it reads from any side.
  const quad = geo('flq', () => new THREE.PlaneGeometry(1, 1));
  const flashes = [main, opts.own?.off ? null : second].filter((b): b is Built => !!b && kind !== 'blade' && kind !== 'hammer' && kind !== 'bow' && kind !== 'crossbow').map(b => {
    const f = new THREE.Group(); f.position.copy(b.tip).add(new THREE.Vector3(0, 0, 0.2)); f.visible = false; f.userData.fx = true;
    for (const [ry, rz, sx, sy] of [[Math.PI / 2, 0, 0.55, 0.3], [Math.PI / 2, Math.PI / 2, 0.55, 0.3], [0, 0, 0.4, 0.4]]) {
      const q = new THREE.Mesh(quad, flashMat); q.rotation.set(0, ry, rz, 'ZYX'); q.scale.set(sx, sy, 1); q.frustumCulled = false; q.castShadow = false; q.userData.fx = true; f.add(q);
    }
    b.g.add(f); return f;
  });
  // v77: a hero's own weapon never shows the class's one first
  let ready: Promise<unknown> = Promise.resolve();
  if (own) {
    const len = main.tip.z; main.g.visible = false; if (pair) second!.g.visible = false;
    // the class weapon's ornaments (its tier) sit as far along the hero's own one
    ready = take(main, own).then(() => { if (arm >= 0) ornament(main, mainName, arm, M, main.tip.z / len); main.g.visible = true; });
    if (pair) ready = Promise.all([ready, take(second!, own).then(() => { second!.g.visible = true; })]);
  } else take(main, glbName);
  if (second && !pair) { const s = take(second, side ?? (kind === 'blade' ? 'shield' : glbName)); if (side) { second.g.visible = false; ready = Promise.all([ready, s.then(() => { second.g.visible = true; })]); } }

  let t = 99, wA = 0, hold = 0, cheerOn = false, wC = 0, twist = 0, wR = 0, stand = 0;
  const S = WEAPON_STRIKE[kind], strike = opts.own?.strike ?? S, shots = [S, ...WEAPON_FOLLOW[kind].map(x => S + x)];
  // v80: the hands on the handles (grip80.ts)
  const hands = { r: handOf(model, B.rHand, B.rFore, true, opts.own?.fist?.r), l: handOf(model, B.lHand, B.lFore, false, opts.own?.fist?.l, opts.own?.tuck) }, heldBy = (h: THREE.Object3D) => h === B.rHand ? hands.r : hands.l;
  const g1 = HANDLE[own ?? ''] ?? HANDLE[mainName], g2 = pair ? g1 : secName ? HANDLE[side ?? secName] : null;
  const v = { sm: V(), F: V(), R: V(), a: V(), b: V(), c: V(), d: V(), e: V(), n: V(), p: V(), q: V(), w: V() };
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), qI = new THREE.Quaternion(), m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), sc = V();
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
    const z = d, x = v.a.crossVectors(u, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0).cross(z); x.normalize(); const y = v.b.crossVectors(z, x);
    m4.makeBasis(x, y, z); m4.scale(sc.copy(b.k).multiplyScalar(L)); 
    const H = heldBy(hand), g = b === main ? g1 : g2!, grip = v.w;
    if (H) {
      const k = b.k.x * L, kz = b.k.z * L; // weapon units in the world, across and along
      axis.copy(g.a[0] ? x : y).multiplyScalar(g.a[0] || g.a[1]).addScaledVector(z, g.a[2]).normalize();
      if (opts.debug && !hand.userData.told) { hand.userData.told = 1; console.info('[grip]', opts.own?.weapon ?? kind, 'handle', (g.r * k / H.scale()).toFixed(3), 'finger', H.reach.toFixed(3)); }
      H.turn(axis, 1, g.a[2] === 1 ? v.F : undefined); H.close(axis, g.r * k / H.scale(), 1);
      H.centre(g.r * k / H.scale(), grip); hand.localToWorld(grip).addScaledVector(y, -g.y * k).addScaledVector(z, -(g.z ?? 0) * kz);
      if (g.foot && stand > 0) grip.addScaledVector(z, -(g.foot * kz + grip.y - root.getWorldPosition(v.p).y) * stand);
    } else { const h = hand.getWorldPosition(v.c), f = fore.getWorldPosition(v.b); grip.subVectors(h, f).normalize().multiplyScalar(0.09 * L).add(h); }
    m4.setPosition(grip);
    root.updateWorldMatrix(true, false); m5.copy(root.matrixWorld).invert();
    b.g.matrix.multiplyMatrices(m5, m4); b.g.updateMatrixWorld(true);
  };
  // v128: the ball of a flail hangs from the end of the handle and lags behind it: a weight on a cord, pulled down and along by the hand.
  const bob = V(), was = V(), vel = V(), hook = V(), want = V(); let swung = false;
  const hang = (c: THREE.Object3D, dt: number) => {
    const p = c.parent!; p.updateWorldMatrix(true, false); hook.copy(c.position).applyMatrix4(p.matrixWorld); const far = 0.5 * main.k.z * L;
    if (!swung || reduced() || dt <= 0 || hook.distanceTo(bob) > far * 4) { bob.copy(hook).y -= far; vel.set(0, 0, 0); swung = true; }
    else { const h = Math.min(dt, 0.05); vel.y -= (t > 0.36 && t < 1.2 ? 120 : 52) * far * h; axis.set(0, 0, 1).transformDirection(main.g.matrixWorld); if (t < 0.36) vel.addScaledVector(axis, 160 * far * h); vel.multiplyScalar(Math.exp(-(t > 0.36 && t < 1.2 ? 9 : 5) * h)); was.copy(bob); bob.addScaledVector(vel, h); want.subVectors(bob, hook).normalize(); const fold = want.dot(axis) + 0.35; if (fold < 0) want.addScaledVector(axis, -fold); want.setLength(far); bob.copy(hook).add(want); vel.subVectors(bob, was).divideScalar(h); }
    m5.copy(p.matrixWorld).invert(); want.copy(bob).applyMatrix4(m5).sub(c.position).normalize(); c.quaternion.setFromUnitVectors(FWD, want); c.updateMatrix(); c.updateMatrixWorld(true);
  };
  const axis = V(), ga = V(), gb = V(), DRAW = opts.own && kind === 'bow' ? opts.own.draw?.[1] ?? 0.92 : 0.72; // how far a string is drawn, in arm lengths
  const d1 = V(), u1 = V(), tgt = V(), pole = V(), sp = V();

  // v80: the mixer writes a bone only when its clip's value changes. A bone the clip holds still would keep last frame's turn and
  // take the next one on top, so the torso wound itself round while aiming: each frame starts from what the clip last said.
  const moved = [B.sp0, B.sp1, B.sp2, B.neck, B.rArm, B.rFore, B.rHand, B.lArm, B.lFore, B.lHand].filter((b): b is THREE.Object3D => !!b).map(bone => ({ bone, clip: bone.quaternion.clone(), ours: new THREE.Quaternion(9, 9, 9, 9) }));
  return {
    kind, strikeAt: strike, ready,
    attack() { t = 0; hold = 1.15; },
    cheer(on) { cheerOn = on; },
    aiming: () => hold > 0,
    update(dt, aimYaw, moving) {
      const red = reduced();
      if (opts.own?.hand) for (const h of [B.rHand!, B.lHand!]) h.scale.setScalar(opts.own.hand);
      for (const m of moved) if (m.bone.quaternion.equals(m.ours)) m.bone.quaternion.copy(m.clip); else m.clip.copy(m.bone.quaternion);
      // Reduced motion: no wind-up (the strike comes at 0.06 s, as the game times it), no recoil or flash.
      t += t < S ? dt * S / (red ? 0.06 : strike) : dt * Math.max(1, Math.min(1.5, S / strike)); hold -= dt; // v78: a borrowed motion strikes in the time of the hero's own class
      wA += ((hold > 0 ? 1 : 0) - wA) * Math.min(1, dt / (hold > 0 ? 0.035 : 0.09));
      wC += ((cheerOn && hold <= 0 ? 1 : 0) - wC) * Math.min(1, dt / 0.12);
      root.updateWorldMatrix(true, true);
      // Body heading from the root; the torso turns toward the aim by up to ~75 degrees, spread over the three spine bones.
      root.getWorldDirection(v.F); const body = Math.atan2(v.F.x, v.F.z);
      const rootYaw = root.rotation.y;
      let want = aimYaw === undefined ? 0 : aimYaw - rootYaw; want = Math.atan2(Math.sin(want), Math.cos(want));
      want = Math.max(-1.3, Math.min(1.3, want)) * wA;
      twist += (want - twist) * Math.min(1, dt * 18);
      wR += ((moving || opts.run ? 1 : 0) - wR) * Math.min(1, dt / 0.1); const two = !!opts.own && kind === 'hammer' && !opts.own.one, one = opts.own?.one && !opts.gear?.shield && (kind === 'hammer' || kind === 'staff' || kind === 'injector' || kind === 'rifle' || kind === 'pistols') ? kind : null, gun = one === 'rifle' || one === 'pistols' ? one : null, guns = opts.own?.prop ? PROP_GUN : opts.own?.off ? READ_GUN : ONE_GUN, carry = opts.gear?.shield ? SHIELDED : two ? mix(TWO.carry, TWO.run, wR) : one === 'hammer' ? mix(ONE.carry, ONE.run, wR) : one === 'injector' ? mix(ONE_NEEDLE, CARRY.injector, wR) : gun ? mix(guns.carry, guns.run, wR) : one ? mix(CARRY.staff, ONE_STAFF.run, wR) : RUNNING[kind] && !opts.own?.carry && !opts.gear?.two ? mix(CARRY[kind], RUNNING[kind], wR) : CARRY[opts.own?.carry ?? (opts.gear?.two ? 'hammer' : kind)];
      let pose = mix(carry, two ? t < 2 ? twoBlow(t) : TWO.aim : one === 'hammer' ? t < 2 ? oneBlow(t) : ONE.aim : one === 'staff' ? t < 2 ? oneThrust(t) : ONE_STAFF.aim : gun ? t < 2 ? oneShot(t, gun, guns.aim) : guns.aim : opts.gear?.shield ? { ...(t < 0.06 ? mix(SHIELD_AIM, attackPose(kind, 0.06), t / 0.06) : mix(attackPose(kind, t), SHIELD_AIM, ease((t - 0.39) / 0.2))), o: SHIELD_AIM.o, op: SHIELD_AIM.op } : t < 2 ? attackPose(kind, t) : AIM[kind], wA);
      if (wC > 0) pose = mix(pose, opts.own && kind !== 'bow' ? { ...CHEER[kind], ...OWN_CHEER } : CHEER[kind], wC);
      // Recoil lives in the attack pose; with reduced motion the guns hold the plain aim instead.
      if (red && (kind === 'rifle' || kind === 'crossbow' || kind === 'pistols' || kind === 'injector')) { const a = mix(carry, gun ? guns.aim : AIM[kind], wA); pose = { ...pose, m: a.m, d: a.d, o: a.o, d2: a.d2 }; }
      if (opts.gear?.two && wA) { const S = WEAPON_STRIKE[kind], Z = WEAPON_STRIKE.staff; pose = mix(carry, attackPose('staff', Math.min(1, t / S) * Z), wA); } // v129: a long needle is thrust like a staff, in the needle's own time, and held at the end of the thrust while it aims
      if (opts.own?.two && wA) pose = { ...pose, ...mix(pose, { ...pose, m: [pose.m[0] - 0.5, 0.26, pose.m[2] - 0.32], d: [1, -0.4, pose.d[2]], wo: 1, sup: 1, op: [-0.1, -1, -0.7] }, wA) };
      if (!opts.own?.one && opts.own?.out) pose = { ...pose, m: [pose.m[0], pose.m[1] + opts.own.out, pose.m[2]] };
      else if (opts.own?.out) { const o = opts.own.out; pose = { ...pose, m: [pose.m[0] + o * 0.5, pose.m[1] + o, pose.m[2]], d: [pose.d[0], pose.d[1] + (kind === 'staff' ? 0 : o * 0.6), pose.d[2]] }; }
      if (opts.own && opts.gear?.shield && wA) pose = { ...pose, m: [pose.m[0], pose.m[1] + (Math.max(pose.m[1], 0.8) - pose.m[1]) * wA, pose.m[2]], d: [pose.d[0], pose.d[1] + (Math.max(pose.d[1], 0.1) - pose.d[1]) * wA, pose.d[2]] }; // v139: a tall shield covers the other half of the body: the blow stays on its own side and never goes through the plate
      if (opts.own?.edge) pose = { ...pose, up: null, m: [pose.m[0] - opts.own.edge * 0.45 * Math.max(0, Math.min(1, pose.d[0] * 8)), pose.m[1], pose.m[2]], d: [pose.d[0] + opts.own.edge * Math.max(0, Math.min(1, pose.d[0] * 8)), pose.d[1], pose.d[2]] };
      if (opts.own?.bend !== undefined && pose.bn) pose = { ...pose, bn: pose.bn * opts.own.bend };
      if (opts.own?.offAt) pose = { ...pose, o: opts.own.offAt };
      if (opts.own?.hip) { const k = (1 - wR) * (1 - wA), h = opts.own.hip; pose = { ...pose, m: [0, 1, 2].map(i => pose.m[i] + (h[i] - pose.m[i]) * k) as typeof pose.m }; }
      if (opts.own?.high) pose = { ...pose, m: [pose.m[0], pose.m[1], pose.m[2] + opts.own.high * (1 - wA)] };
      if (opts.own && kind === 'bow') pose = { ...pose, st: pose.st - 0.35 * wA }; // v130: an archer stands side on, so the elbow goes back past the chest and not across it
      stand = (1 - wR) * (1 - wA) * (1 - wC);
      const spin = twist + pose.st, spines = [B.sp0, B.sp1, B.sp2].filter(Boolean) as THREE.Object3D[];
      if (spines.length && Math.abs(spin) > 1e-4) for (const s of spines) { q1.setFromAxisAngle(UP, spin / spines.length); s.getWorldQuaternion(q2); q2.premultiply(q1); s.parent!.getWorldQuaternion(q1); s.quaternion.copy(q1.invert().multiply(q2)); s.updateMatrixWorld(true); }
      if (spines.length && pose.bn) { q3.setFromAxisAngle(v.w.set(Math.cos(body + twist), 0, -Math.sin(body + twist)), pose.bn / spines.length); for (const s of spines) { s.getWorldQuaternion(q2); q2.premultiply(q3); s.parent!.getWorldQuaternion(q1); s.quaternion.copy(q1.invert().multiply(q2)); s.updateMatrixWorld(true); } }
      // The head keeps looking at the target through the stance turn.
      if (B.neck && Math.abs(pose.st) > 1e-4) { q1.setFromAxisAngle(UP, -pose.st * 0.8); B.neck.getWorldQuaternion(q2); q2.premultiply(q1); B.neck.parent!.getWorldQuaternion(q1); B.neck.quaternion.copy(q1.invert().multiply(q2)); B.neck.updateMatrixWorld(true); }
      // v128: a bow of the hero's own is held a little lower, so the face stays clear over the drawing hand
      if (kind === 'bow' && (opts.gear || opts.own) && wA) pose = { ...pose, m: [pose.m[0], pose.m[1] + (opts.own ? 0.24 + (opts.own.draw?.[0] ?? 0) : 0) * wA, pose.m[2] - (opts.own ? 0.4 : 0.26) * wA], op: opts.own ? mix(carry, { ...pose, op: [-1, 0.55, -0.1] }, wA).op : [pose.op[0], pose.op[1], pose.op[2] - 0.3 * wA] };
      if (opts.own?.low && wA) pose = { ...pose, m: [pose.m[0], pose.m[1], pose.m[2] - opts.own.low * wA], ...(pair && { o: [pose.o[0], pose.o[1], pose.o[2] - opts.own.low * wA] as C }) };
      // Aim frame.
      const yaw = body + twist; v.F.set(Math.sin(yaw), 0, Math.cos(yaw)); v.R.crossVectors(v.F, UP);
      B.rArm!.getWorldPosition(v.a); B.lArm!.getWorldPosition(v.b); v.sm.addVectors(v.a, v.b).multiplyScalar(0.5);
      L = B.rArm!.getWorldPosition(v.a).distanceTo(B.rFore!.getWorldPosition(v.b)) + v.b.distanceTo(B.rHand!.getWorldPosition(v.c));
      const bow = kind === 'bow';
      // v128: how far the drawing hand has come (0 at the string at rest, 1 at the cheek) and how far the string is drawn with it
      const back = ease((t - S - 0.2) / 0.15), pull = t < S ? 0.2 + 0.8 * pose.draw : (1 + 0.12 * ease((t - S) / 0.08)) * (1 - back) + 0.2 * back, drawn = wA * (t < S || back === 1 ? pull : 0);
      const [mUp, mLo, mHand, oUp, oLo, oHand] = bow ? [B.lArm!, B.lFore!, B.lHand!, B.rArm!, B.rFore!, B.rHand!] : [B.rArm!, B.rFore!, B.rHand!, B.lArm!, B.lFore!, B.lHand!];
      // Main hand to its target, then the weapon into it.
      ik(mUp, mLo, mHand, pt(pose.m, tgt), dir(pose.mp, pole), 1);
      dir(pose.d, d1);
      if (pose.up) dir(pose.up, u1); else u1.crossVectors(d1, v.R).normalize();
      // The drawn bow leans its top away from the camera (world -Z in the run and on the stages): seen from the run's
      // high camera a bow standing upright beside the hero, or canted toward the lens, shrinks to a line.
      if (bow && opts.run) u1.z -= 0.2 * wA; else if (bow) u1.lerp(dir([0, 0.22, 1], v.q), wA); // v128: seen from eye level it stands upright
      place(main, mHand, mLo, d1, u1);
      // Off hand: on the weapon (support point), or its own target (shield, second pistol, bow string).
      if (pose.wo > 0.001) {
        pt(pose.o, tgt);
        if (pose.sup > 0 && main.sup) {
          sp.copy(main.sup).multiplyScalar(1 / big).applyMatrix4(main.g.matrixWorld);
          // v121: out of reach (a short arm round a wide chest, the end of a blow), the hand slides down the handle toward the other one, as a smith's does
          if (opts.own) { oUp.getWorldPosition(v.q); mHand.getWorldPosition(v.d); const far = 1.04 * L, near = 0.3 * L / Math.max(1e-3, sp.distanceTo(v.d)); for (let k = 1; k > near && sp.distanceTo(v.q) > far; k -= 0.04) sp.copy(main.sup).multiplyScalar(k / big).applyMatrix4(main.g.matrixWorld); }
          tgt.lerp(sp, pose.sup);
        }
        else if (bow) tgt.lerp(sp.copy(main.nock!).setZ(main.nock!.z - pull * DRAW / main.k.z).applyMatrix4(main.g.matrixWorld), wA); // v128: the fingers stay on the string
        if (bow && opts.own && t > S) { const k = ease((t - S) / 0.12) * (1 - back) * wA * L; tgt.addScaledVector(v.R, 0.42 * k).addScaledVector(v.F, -0.12 * k).addScaledVector(UP, 0.08 * k); } // v130: let go, the hand flies open to the side
        const H = heldBy(oHand), on = main.sup ? pose.sup : 0;
        ik(oUp, oLo, oHand, tgt, dir(pose.op, pole), pose.wo);
        if (H && on > 0) { // the palm, not the wrist, comes to the handle: turn, measure, correct
          const rr = (g1.r2 ?? g1.r) * main.k.x * L / H.scale(); ga.copy(tgt); axis.set(0, 0, 1).transformDirection(main.g.matrixWorld);
          for (let i = 0; i < 3; i++) { H.turn(axis, pose.wo * on, g1.a[2] === 1 ? v.F : undefined); oHand.localToWorld(H.centre(rr, gb)); ga.addScaledVector(gb.sub(tgt), -on); ik(oUp, oLo, oHand, ga, dir(pose.op, pole), pose.wo); }
          H.turn(axis, pose.wo * on, g1.a[2] === 1 ? v.F : undefined); H.close(axis, rr, pose.wo * on, Math.max(0, Math.min(1, (pose.bn ?? 0) / 0.3)));
        } else if (H && bow && wA > 0.01) { // v128: the string is held as a thin handle: the fingers, not the wrist, are on it
          const rr = 0.03 * L / H.scale(); ga.copy(tgt); axis.set(0, 1, 0).transformDirection(main.g.matrixWorld);
          for (let i = 0; i < 3; i++) { H.turn(axis, wA); oHand.localToWorld(H.centre(rr, gb)); ga.addScaledVector(gb.sub(tgt), -wA); ik(oUp, oLo, oHand, ga, dir(pose.op, pole), pose.wo); }
          H.turn(axis, wA); H.close(axis, rr, wA);
        } else if (H && !second) H.close(UP, 0.05 * L / H.scale(), 0);
      } else if (!second) {
        // the free arm of a hero with a wide belt hangs a little out, so the fist does not touch the bags
        if (opts.own?.clear && wR < 1) { q1.setFromAxisAngle(v.F, opts.own.clear * (1 - wR)); oUp.getWorldQuaternion(q2); q2.premultiply(q1); oUp.parent!.getWorldQuaternion(q1); oUp.quaternion.copy(q1.invert().multiply(q2)); oUp.updateMatrixWorld(true); }
        const H = heldBy(oHand); H?.close(UP, 0.05 * L / H.scale(), 0);
      }
      if (second) place(second, B.lHand!, B.lFore!, dir(pose.d2, d1), dir(pose.up2, u1));
      if (chain) hang(chain, dt);
      // The bow string: straight between the tips, or pulled to the drawing hand; the arrow sits on it while drawing.
      if (bow) {
        const nock = sp.copy(main.nock!);
        nock.z -= drawn * DRAW / main.k.z;
        if (glbStr) {
          const p = glbStr.geometry.attributes.position as THREE.BufferAttribute;
          for (const [i, x, y, z] of mids) p.setXYZ(i, nock.x + x, nock.y + y, nock.z + z);
          p.needsUpdate = true; glbStr.updateMatrixWorld(true);
        }
        for (let i = 0; i < str.length; i++) {
          const tip = v.q.copy(main.str![i % 2]), m = str[i], beside = i >> 1, at = v.w.copy(nock); tip.z += beside * 0.06; tip.y *= 1 - beside * 0.05; at.z += beside * 0.06 * (1 - Math.min(1, drawn));
          const len = tip.distanceTo(at); m.position.addVectors(tip, at).multiplyScalar(0.5); m.scale.set(0.009, len, 0.009);
          m.quaternion.setFromUnitVectors(UP, at.subVectors(tip, at).normalize());
        }
        // The arrow sits on the string from the nock while it is drawn; at the release it leaves (the game's shot flies on).
        if (arrow) { arrow.visible = drawn > 0.15; arrow.position.copy(nock); arrow.quaternion.setFromUnitVectors(FWD, v.w.copy(main.tip).sub(nock).normalize()); arrow.updateMatrixWorld(true); }
        for (const m of str) m.updateMatrixWorld(true);
      }
      for (const m of moved) m.ours.copy(m.bone.quaternion);
      // Flashes: a few frames per shot, alternating muzzles for the pistols.
      for (let i = 0; i < flashes.length; i++) {
        let on = false;
        if (!red) for (let j = 0; j < shots.length; j++) { if (twin && j % 2 !== i) continue; const a = t - shots[j]; if (a >= 0 && a < 0.05) on = true; }
        const f = flashes[i]; f.visible = on;
        if (on) { const s = 0.85 + Math.random() * 0.4; f.scale.setScalar(s); f.rotation.z = Math.random() * 3; f.updateMatrix(); f.updateMatrixWorld(true); }
      }
    },
    muzzle(out, i = 0) {
      const b = twin && i % 2 === 1 ? second! : main;
      return out.copy(b.tip).applyMatrix4(b.g.matrixWorld);
    },
    dispose() {
      dead = true; main.g.removeFromParent(); second?.g.removeFromParent(); flashMat.dispose(); glbStr?.geometry.dispose();
      if (--refs <= 0 && kit) { refs = 0; for (const by of litKit.values()) for (const l of by.values()) { l.rune.dispose(); l.crystal.dispose(); } litKit.clear(); for (const g of kit.geo.values()) g.dispose(); const seen = new Set<THREE.Material>(); for (const ms of kit.mats.values()) for (const m of Object.values(ms)) if (!seen.has(m)) { seen.add(m); m.dispose(); } kit.flash.dispose(); if (kit.tex) for (const t of Object.values(kit.tex)) t.dispose(); kit = null; }
    },
  };
}
