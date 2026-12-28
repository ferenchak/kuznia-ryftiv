// The delve room in real 3D, under the 2D canvas of rift.ts. Lazy-loaded like hero3d.ts.
// The world is laid out so that a ground point (gx, gy) of the game is world X = gx / U, Z = gy / (U * sin TILT), and a
// height of h game px is h / (cos TILT * U) world units: seen from TILT, game px read as screen px.
// v15b: a narrow perspective camera close to the action (as in the genre) follows the hero along the room's length and
// shows its full width. The 2D layer no longer maps affinely: rift.ts asks proj() for each object's screen point and
// local scale, and draws it there (shots, numbers, pickups, bars), so both layers stay aligned through the perspective.
// Here: the photographed hall (hall48.ts), cover and crystals as photographed cut-outs, jointed foes, the rigged hero.
// One warm key light from the upper left of the screen (behind and left of the room) casts every shadow toward the
// camera, so shadows show below their figures (one shadow map); a cool fill from the front right.
import { crisp, paceGuard, sharpness } from './crisp';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { heroActor, type HeroActor } from './hero3d';
import { bodyBox } from './model3d';
import { load as loadGlb, normalise } from './model3d';
import { hidFromUrl } from './herolook';
import { HERO_K, OWN, OWN_V } from './ownmodels';
import { warmWeapon } from './weapons3d';
import { roomLife } from './roomlife';
import { hallPics, photoHall, warmHall, RUNE_GLSL, type HallName, type HallPics } from './hall48';
import { powers3d, type PowKind, type Powers3D } from './powers3d';
import { auras3d, type GlowKind } from './auras3d';
import { lights3d, type Lights54 } from './lights54';
import { loot3d, type LootKind, type Loot3D } from './loot3d';
import { keepSkins, loadFoes, smithAt, type FigAct, type FoeFig } from './foes3d';

export const TILT = 52 * Math.PI / 180;
const S = Math.sin(TILT), C = Math.cos(TILT), U = 100;
const X = (gx: number) => gx / U, Z = (gy: number) => gy / (U * S);
/** World height whose picture spans `px` screen pixels. */
const H = (px: number) => px / (C * U);
/** Screen pixels a world height spans. */
export const heightPx = (h: number) => h * C * U;

// The v11 palette (see the header of style.css): gunmetal, brass, rift cyan, a violet accent.
const PALETTE = { void: 0x0b0d14, iron: 0x11141c, steel: 0x3a4252, brass: 0xc99a4b, cyan: 0x3fe6ff, violet: 0x9b5cff };

export interface PropLike { x: number; y: number; r: number; art: number; s: number; block?: boolean }
export interface FoePose {
  art: number; col: string; x: number; top: number; w: number; h: number; lift: number; flip: number; rot: number;
  sx: number; sy: number; alpha: number; flash: number; burn?: number; ring: string; ringRx: number; ringRy: number; ringY: number;
  /** Gait, read by the vertex shader: phase (radians, from distance walked), stride 0..1, wind-up crouch 0..1,
   *  hit recoil 0..1, breath -1..1 (scaled by stillness), time in s (flaps, flicker). */
  phase: number; stride: number; crouch: number; recoil: number; breathe: number; time: number;
  /** > 0 while stunned: a small spinning frost star rides above the head (spin angle in radians). */
  stun?: number;
  /** v35, for the jointed figures: the foot point, the heading (game px direction), the body's own radius, the attack in
   *  hand, the push of a hit (game direction), how far out of the Rift and how far burnt away (see foes3d.ts). */
  fig?: { x: number; y: number; dx: number; dy: number; r: number; act: FigAct; wind: number; since: number; charging: boolean; hit: number; kx: number; ky: number; slump: number; born: number; gone: number; dt: number; still: boolean; run?: number };
}
/** Figures in 3D stand this much larger than their 2D footprint, so hero and foes read at thumb size. */
export const FOE_K = 1.55;
/** Body plan per foe art: 0 biped, 1 quadruped / many legs, 2 winged flyer, 3 floater, 4 serpent, 5 hopper. */
const PLAN = [0, 1, 0, 5, 5, 3, 0, 0, 1, 2, 1, 0, 4, 3, 0, 1, 1, 0];
export interface ViewBox { x: number; y: number; w: number; h: number }
export interface Proj { x: number; y: number; k: number }
export interface Room3DOpts {
  stage: HTMLElement; W: number; H: number; WW: number; WH: number; top: number; door: { x: number; w: number }; spot: { x: number; y: number };
  /** the figures this floor will bring, the first room's first */ arts?: number[]; /** how many of them stand in the first room */ first?: number;
  hall: HallName; /** v122: the colour of the crystal on the foes; 0: violet */ coat?: number; props: HTMLImageElement[]; foes: HTMLImageElement[]; heroArt: HTMLImageElement;
  heroModel?: string; chestModel?: string; phone: boolean; reduced: () => boolean;
  /** The WebGL context was lost mid-run: the caller drops this room and draws the rest of the run in 2D. */
  onLost?: () => void;
}
export interface Room3D {
  canvas: HTMLCanvasElement;
  /** Height of the hero in game px (screen px at scale 1), for the health bar. */
  heroPx: number; hasModel: boolean; hasChest: boolean;
  /** How much larger figures stand in 3D than their 2D footprint. */
  foeK: number;
  /** v35: this foe has a jointed figure; `figTop` is its height on screen in game px for a footprint radius r. */
  hasFig(art: number): boolean; figTop(art: number, r: number): number;
  /** Camera follow along the room toward game y `gy` (snap: jump there); writes the ground area in view (game px). */
  frame(gy: number, dt: number, snap: boolean, out: ViewBox): void;
  /** Start a draw: shake in canvas px. Then proj() maps a ground point to canvas px and canvas px per game px there. */
  begin(shx: number, shy: number): void;
  proj(gx: number, gy: number, out: Proj, h?: number): void;
  setRoom(props: PropLike[], opts: { chest: boolean; heroCap: number; hall?: boolean; /** false: the same room again, one thing fewer */ enter?: boolean }): void;
  foe(key: object, p: FoePose): void;
  /** A mark on the floor: shape 0 = disc (len, wid radii), 1 = lane from x, y along a (len, width). k = how full (0..1),
   *  col its colour (tells: red; summons: violet; trap warnings: ember). */
  tell(shape: 0 | 1, x: number, y: number, a: number, len: number, wid: number, k: number, col: string, /** a mark of ours, not a danger */ calm?: boolean): void;
  /** Feet at game point (x, y), facing game direction (dx, dy), moving at (vx, vy) game px/s. True on a footfall.
   *  (ax, ay), v17: the game direction the weapon aims at; while it is up the torso turns to it over the running legs. */
  hero(x: number, y: number, dx: number, dy: number, moving: boolean, attack: boolean, pace: number, dt: number, flash: boolean, vx?: number, vy?: number, ax?: number, ay?: number): boolean;
  /** Seconds from the start of the hero's swing to its strike frame (from the model's attack clip). */
  heroStrike: number;
  /** Where shot i leaves the hero's weapon (v17: the muzzle, bow, crystal or blade tip; the scout's odd shots from the
   *  left pistol): ground point (x, y) under it and its height h, in game px. False without a model. */
  heroHand(out: { x: number; y: number; h: number }, i?: number): boolean;
  /** v16: the room's look for a decade of the floor (0..4): floor tint, wall trim, rune and light colour. dark: a dark room. */
  theme(decade: number, dark: boolean): void;
  /** v108: a guardian below half health: the hall's light turns the colour of embers, until it falls or the room changes */ rage(on: boolean): void;
  /** v16: a bridge over the void: only |x - centre| < half game px is floor (0: the whole room). */
  bridge(half: number): void;
  /** v35: a guardian falls at game (x, y): a wave of light runs out along the deck's runes. */
  boom(x: number, y: number): void;
  /** v36: what lies on the floor or flies to the hero, at game (x, y) and h game px above it. hasLoot is false until its
   *  models have loaded (then the 2D layer draws it). k: size 0..1; tilt: 0 a coin lies flat, 1 it stands. */
  hasLoot: boolean; loot(kind: LootKind, x: number, y: number, h: number, k: number, spin: number, tilt: number): void;
  /** v37: a superpower's things at game (x, y), h game px up, `size` game px tall. hasPow is false until their models load. */
  /** v42: a power's light (auras3d.ts) at game (x, y): radius r, `h` game px tall, `up` px above the floor; strands run to (x2, y2). */
  glow(kind: GlowKind, hue: number, x: number, y: number, r: number, h: number, a: number, t: number, o?: { k?: number; n?: number; up?: number; x2?: number; y2?: number; up2?: number }): void;
  /** v54: the lights of the living powers (lights54.ts) */ lights: Lights54;
  /** v54: the hero's shadow number i, (dx, dy) game px away, doing what the hero does. False without a model. */ ghost(i: number, dx: number, dy: number, a: number): boolean;
  /** v97: the light of a superpower at game (x, y): one swell that dies in under a second */ flare(x: number, y: number, hue: number): void;
  hasPow: boolean; pow(kind: PowKind, hue: number, x: number, y: number, h: number, size: number, yaw: number, pitch?: number, roll?: number): void;
  gate(down: number, lit: number, open: boolean, run: number): void;
  /** v35: a friend in the room this frame (20 the forge spirit, 21 the pale broker), its feet at game (x, y), `px` tall, looking
   *  along (dx, dy); near 0..1: the hero stands close. False if there is no figure for it. */
  /** How many times the smith has struck his anvil by the time t. */
  smithBeat(t: number): number;
  npc(art: number, x: number, y: number, px: number, dx: number, dy: number, near: number, t: number, dt: number): boolean;
  chestOpen(open: boolean): void;
  render(): void;
  /** v58: the hero is struck (the push, in game directions); the hero goes down. */
  jolt(dx: number, dy: number): void; fall(): void;
  cheer(): void;
  debug(): unknown;
  info(): { calls: number; tris: number; textures: number; geometries: number; ms: number };
  dispose(): void;
}

// After a context loss the GPU stays off for runs until the browser restores that context (the lost canvas is kept
// here so its 'webglcontextrestored' can still arrive); the next run then builds its room in 3D again.
let lostCanvas: HTMLCanvasElement | null = null;
/** False while a lost WebGL context has not been restored yet. */
export const gpuReady = () => lostCanvas === null;

/** v77: the light on a hero with a model of their own. Its dark plate and strong colours come from its painted texture, so
 *  they are only lifted off the dark floor, never turned to bronze. */
const ownGrade = (m: THREE.Material) => 'hc = max(vec3(0.0), mix(vec3(dot(hc, vec3(.333))), hc, ' + (m.userData.sat ?? 1.5).toFixed(2) + ')); hc = pow(hc, vec3(1.2)) * ' + (2.35 * (m.userData.lift ?? 1)).toFixed(2) + ';';
/** Asks for the room's files and the hero's model early, so a run opens on the finished hall. */
export function warmRoom(hall: HallName, hero?: string) { const own = OWN[hero && hidFromUrl(hero) || '']; return Promise.allSettled([warmHall(hall), hero ? loadGlb(hero) : null, warmWeapon(own?.weapon), own?.back ? loadGlb(`/models/weapons/${own.back.file}.glb?v=${OWN_V}`) : null]); }
export async function createRoom3D(o: Room3DOpts): Promise<Room3D | null> {
  if (lostCanvas) return null;
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true, powerPreference: 'high-performance' }); } catch { return null; }
  const gl = renderer.getContext(); if (!gl) return null;
  const canvas = renderer.domElement; canvas.className = 'hr-3d'; canvas.setAttribute('aria-hidden', 'true');
  let lost = false, disposed = false, built: Room3D | null = null;
  const onLost = (e: Event) => {
    e.preventDefault(); // ask the browser to restore it; this room still ends here and the run goes on in 2D
    if (lost || disposed) return;
    lost = true; lostCanvas = canvas;
    o.onLost?.();
  };
  const onRestored = () => {
    canvas.removeEventListener('webglcontextrestored', onRestored); canvas.removeEventListener('webglcontextlost', onLost);
    if (lostCanvas === canvas) lostCanvas = null;
    if (!disposed) built?.dispose(); // frees what three.js still holds for the restored context
    else gl.getExtension('WEBGL_lose_context')?.loseContext(); // already disposed: release the restored context at once
  };
  canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onRestored);
  if (location.search.includes('debug3d')) (globalThis as { __rd?: unknown }).__rd = renderer; // for tests
  renderer.setPixelRatio(crisp(3)); const pace = paceGuard(() => { renderer.setPixelRatio(crisp(3)); lighten(); });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2; // p10 r1: less wash, the lights do the work
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; // soft since r182 (PCFSoftShadowMap now falls back to it)
  renderer.setClearColor(0x161a24, 1);

  // v48: the hall is photographed (hall48.ts). Without its pictures there is no 3D room, and the run is drawn flat.
  const q = new URLSearchParams(location.search), got = await hallPics((q.has('debug3d') && q.get('hall') as HallName) || o.hall); // ?debug3d&hall=glass: look at any hall
  if (!got) { renderer.dispose(); return null; }
  const pics: HallPics = got;
  const pal = { accent: new THREE.Color(pics.art.accent), sky: new THREE.Color(pics.art.sky) };

  const scene = new THREE.Scene();
  const foeKitP = new URLSearchParams(location.search).has('flatfoes') ? Promise.resolve(null) : loadFoes('foes', o.arts, (o.coat = q.has('debug3d') && q.has('coat') ? parseInt(q.get('coat')!, 16) : o.coat)), lootKitP = loadFoes('loot'), arts = o.arts ?? [], first = arts.slice(0, o.first ?? 5), skinsP = keepSkins(first);
  // One deadline for everything the cover waits for: it lifts by itself at 25 s, and the room must be there first.
  const t0 = performance.now(), wait = (ms: number, by = 21000) => new Promise<null>(r => setTimeout(() => r(null), Math.max(0, Math.min(ms, t0 + by - performance.now()))));
  const heroP = o.heroModel ? heroActor(o.heroModel, 2, undefined, { run: true }).catch(() => null) : null;
  const { WW, WH, top: FB } = o;
  const zF = Z(FB), zN = Z(WH - 30), xL = X(34), xR = X(WW - 34);
  const gx0 = X(o.door.x - o.door.w / 2), gx1 = X(o.door.x + o.door.w / 2);
  // ---------- light ----------
  // v15b: a light room, as in the genre: a warm key that casts soft shadows toward the camera, a cool sky fill so dark
  // armour still reads, a soft cool fill from the front right and a little image-based light for the metal.
  const hemi = new THREE.HemisphereLight(pal.sky.clone().lerp(new THREE.Color(0xc4d2f0), 0.5), 0x4a3e32, 1.3); scene.add(hemi); // v15: raised with the exposure drop (1.4 to 1.25) so the room stays bright
  const key = new THREE.DirectionalLight(0xffd9a0, 4.9); // same key colour as the Town's sun
  const mid = new THREE.Vector3(X(WW / 2), 0, Z((FB + WH) / 2));
  key.position.copy(mid).add(new THREE.Vector3(-4.6, 10.5, -5).multiplyScalar(2)); key.target.position.copy(mid);
  key.castShadow = true; const shadowPx = () => sharpness() < 100 ? 1024 : o.phone ? 2048 : 3072, sm = shadowPx(); key.shadow.mapSize.set(sm, sm); key.shadow.bias = -0.00015; key.shadow.normalBias = 0.01; key.shadow.radius = 2.2; // v98: a shadow starts at the foot that throws it, with a firm edge
  /** v99: a device that could not keep up gets a coarser shadow with its coarser picture, and the fine one back when that helped nothing */
  function lighten() { const n = shadowPx(); if (key.shadow.mapSize.x === n) return; key.shadow.mapSize.set(n, n); key.shadow.map?.dispose(); key.shadow.map = null; }
  scene.add(key, key.target);
  { // Fit the shadow camera to the room (walls included) in the light's own space.
    const lc = new THREE.OrthographicCamera(); lc.position.copy(key.position); lc.lookAt(mid); lc.updateMatrixWorld(); const inv = lc.matrixWorldInverse;
    const b = new THREE.Box3(); for (const x of [-0.6, X(WW) + 0.6]) for (const y of [0, 5]) for (const z of [Z(40), Z(WH) + 0.4]) b.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(inv));
    Object.assign(key.shadow.camera, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: -b.max.z - 1, far: -b.min.z + 1 }); key.shadow.camera.updateProjectionMatrix();
  }
  const rim = new THREE.DirectionalLight(pal.accent.clone().lerp(new THREE.Color(0x2bd4c8), 0.5), 1.4); rim.position.set(X(WW / 2) + 2, 5, zF - 6); rim.target.position.copy(mid); scene.add(rim, rim.target); // p10 r1: a teal rim from behind the gate edges every figure
  const fill = new THREE.DirectionalLight(0xb8c8ff, 0.6); fill.position.set(X(WW) + 6, 7, Z(WH) + 12); fill.target.position.copy(mid); scene.add(fill, fill.target);
  // v27 light (owner: "improve the lighting"): the flat wash becomes light and shade. The sky and key drop a little;
  // four wall sconces throw warm pools on the deck (each a short-range light and a flame glow that flickers), and the
  // gate spills its rune colour onto the floor once it opens. Rooms read deeper toward the corners.
  // v97: the light was there but five others filled every shadow it threw. Now the key leads (about four fifths of the light on the
  // floor) and the rest only colour the shade, so each figure, chest and pier throws a real shadow to the lower right.
  hemi.intensity *= 0.42; key.intensity = 13.5; fill.intensity = 0.8;
  const rmFlicker = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sconces: { l: THREE.PointLight; ph: number; i0: number }[] = [], braziers: { x: number; y: number; z: number }[] = []; // v35: braziers on the buttresses (roomlife.ts draws bowl and flame)
  for (const gy of [330, 790]) for (const gx of [29, WW - 29]) {
    const x = X(gx), z = Z(gy), l = new THREE.PointLight(0xffa860, 7, 6.5, 1.5); l.position.set(x + (gx < WW / 2 ? 0.45 : -0.45), 1.95, z); braziers.push({ x, y: 1.46, z });
    scene.add(l); sconces.push({ l, ph: sconces.length * 1.7, i0: 7 });
  }
  const gateLight = new THREE.PointLight(pal.accent, 0, 6.5, 1.4); gateLight.position.set((gx0 + gx1) / 2, 1.1, zF + 0.7); scene.add(gateLight);
  const pmrem = new THREE.PMREMGenerator(renderer); const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04); scene.environment = envRT.texture; scene.environmentIntensity = 0.3; pmrem.dispose();

  const mats: THREE.Material[] = [], sheets: THREE.Texture[] = [], aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // ---------- the hall itself: deck, walls and gate, all photographs ----------
  const wallFront = zF - 0.004, PIERS = [330, 560, 790, 1020].map(Z);
  const hall = photoHall(scene, pics, { xL, xR, zF: wallFront, zN, xl: X(10), xr: X(WW - 10), zEnd: Z(WH) + 0.6, gx0, gx1, pillars: PIERS, aniso });
  const base = new THREE.Mesh(new THREE.PlaneGeometry(X(WW) + 30, Z(WH) + 20).rotateX(-Math.PI / 2).translate(X(WW / 2), -0.02, Z(WH / 2)), new THREE.MeshBasicMaterial({ color: 0x05060a })); mats.push(base.material as THREE.Material); scene.add(base);
  // The far wall only shades the deck at its foot: an unseen low slab casts that band, so the tall face never darkens half the room.
  { const sh = new THREE.Mesh(new THREE.BoxGeometry(X(WW) + 8, 1.3, 0.3).translate(X(WW / 2), 0.65, wallFront - 0.2), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); sh.castShadow = true; scene.add(sh); mats.push(sh.material as THREE.Material); }
  let gone3 = false;
  const auras = auras3d(scene), lights = lights3d(scene, { X, Z, H, U, S });
  let pows: Powers3D | null = null, powKit: Awaited<typeof lootKitP> = null;
  void loadFoes('powers').then(k => { if (!k) return; if (gone3) { k.dispose(); return; } powKit = k; pows = powers3d(scene, k); }).catch(() => { /* the 2D rings stay */ });
  let loot: Loot3D | null = null, lootKit: Awaited<typeof lootKitP> = null;
  void lootKitP.then(k => { if (!k) return; if (gone3) { k.dispose(); return; } lootKit = k; loot = loot3d(scene, k); });

  // ---------- props ----------
  // Everything that stands on the deck is a photograph taken from the run camera's own angle: an upright cut-out with a
  // real cast shadow and a dark contact patch.
  // Cut-outs: a unit quad standing on y = 0 whose normal leans toward the camera, so painted art takes the key light.
  // v98: a flat picture throws the shadow of a card, set apart from the round foot it is painted with. So each piece of cover has a body
  // nobody sees, as thick as it looks, and that body throws the shadow.
  const castMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), castGeo = { round: new THREE.CylinderGeometry(1, 1, 1, 24).translate(0, 0.5, 0), box: new THREE.BoxGeometry(2, 1, 2).translate(0, 0.5, 0), spike: new THREE.CylinderGeometry(0.3, 1, 1, 7).translate(0, 0.5, 0) }, casters: THREE.Mesh[] = []; mats.push(castMat);
  const quadGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  { const n = quadGeo.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, S, C); }
  const cutTex = (im: HTMLImageElement, sat: number, bri: number) => {
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data; let foot = 0;
    for (let i = 0; i < p.length; i += 4) { const l = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; for (let k = 0; k < 3; k++) p[i + k] = Math.min(255, (l + (p[i + k] - l) * sat) * bri); if (p[i + 3] > 128) foot = Math.max(foot, Math.floor(i / 4 / c.width)); }
    x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return { tex: t, foot: (foot + 1) / c.height, ar: c.height / c.width };
  };
  const propMats = new Map<string, THREE.MeshLambertMaterial>(), shots = new Map<string, { tex: THREE.Texture; foot: number; ar: number }>();
  const cutouts: THREE.Mesh[] = [];
  /** A photographed prop: its picture is cut tight, so its foot is the picture's lower edge. Its cyan takes the room's accent. */
  const shot = (key: string, im: HTMLImageElement) => {
    let mt = propMats.get(key), info = shots.get(key);
    if (!mt || !info) {
      const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.needsUpdate = true; sheets.push(t); info = { tex: t, foot: 1, ar: im.naturalHeight / im.naturalWidth }; shots.set(key, info);
      mt = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, color: key === 'brazier' ? 0xb0b0b0 : 0xd4d4da }); mats.push(mt); propMats.set(key, mt);
      mt.onBeforeCompile = sh => { sh.uniforms.uRune = hall.accent; sh.fragmentShader = 'uniform vec3 uRune; float rk; vec3 pc;\n' + RUNE_GLSL + sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n pc = diffuseColor.rgb; rk = runeOf(pc); diffuseColor.rgb *= (1.0 - .8 * rk) * mix(.42, 1.3, smoothstep(.1, .85, vMapUv.y)); /* lit from above, dark at the foot */')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uRune * rk * (.25 + 1.5 * max(pc.g, pc.b));'); };
      mt.customProgramCacheKey = () => 'prop48';
    }
    return { mt, info };
  };
  const m4 = new THREE.Matrix4();
  let chest: THREE.Group | null = null, chestMixer: THREE.AnimationMixer | null = null, chestClips: THREE.AnimationClip[] = [];
  // v28 (owner: "the chest in the run has no animation at all"): the Meshy chest is one mesh, so it is cut at load into
  // a body and a lid (triangles wholly above 47% of its height, the seam under the iron rim), the lid hung on a hinge at
  // the back. Opening is the room's one moment: three knocks with light leaking from the seam, a hop, the lid thrown
  // back with an overshoot, a column of light and a warm glow inside that stays. Reduced motion: the lid simply opens.
  let lidHinge: THREE.Group | null = null, chestBody: THREE.Group | null = null, chestT = -1;
  // the column of light fades up and out (a vertical alpha ramp), and the open box glows gold from inside
  const beamTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 128, 0, 0);
    gr.addColorStop(0, '#ffffffff'); gr.addColorStop(0.25, '#ffffffaa'); gr.addColorStop(1, '#ffffff00'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const chestGlow = new THREE.PointLight(0xffc56a, 0, 3.2, 1.6), beamMat = new THREE.MeshBasicMaterial({ color: 0xffc56a, map: beamTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const coreTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, '#fff1c4'); gr.addColorStop(0.45, '#ffb347'); gr.addColorStop(1, '#5a2a0000'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, map: coreTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.2, 20, 1, true).translate(0, 1.6, 0), beamMat); beam.visible = false;
  function splitChest(src: THREE.Object3D): THREE.Object3D {
    src.updateMatrixWorld(true);
    const mesh = src.getObjectByProperty('isMesh', true) as THREE.Mesh | undefined; if (!mesh) return src;
    const g0 = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), g = g0.index ? g0.toNonIndexed() : g0;
    g.computeBoundingBox(); const bb = g.boundingBox!, seam = bb.min.y + (bb.max.y - bb.min.y) * 0.47, P = g.attributes.position;
    const body: number[] = [], lid: number[] = [];
    for (let t = 0; t < P.count; t += 3) (Math.min(P.getY(t), P.getY(t + 1), P.getY(t + 2)) > seam ? lid : body).push(t);
    if (lid.length < 20 || body.length < 20) return src;
    const take = (ids: number[]) => { const o = new THREE.BufferGeometry();
      for (const k in g.attributes) { const a = g.attributes[k], n = a.itemSize, arr = new Float32Array(ids.length * 3 * n);
        ids.forEach((t, i) => { for (let j = 0; j < 3; j++) for (let c = 0; c < n; c++) arr[(i * 3 + j) * n + c] = a.getComponent(t + j, c); });
        o.setAttribute(k, new THREE.BufferAttribute(arr, n)); }
      return o; };
    const grp = new THREE.Group(), bodyM = new THREE.Mesh(take(body), mesh.material), lidM = new THREE.Mesh(take(lid), mesh.material);
    const hinge = new THREE.Group(); hinge.position.set(0, seam, bb.min.z); lidM.position.set(0, -seam, -bb.min.z); hinge.add(lidM);
    chestGlow.position.set(0, seam - 0.05, (bb.min.z + bb.max.z) / 2);
    const core = new THREE.Mesh(new THREE.PlaneGeometry((bb.max.x - bb.min.x) * 0.8, (bb.max.z - bb.min.z) * 0.72).rotateX(-Math.PI / 2), coreMat); core.position.set(0, seam - 0.04, (bb.min.z + bb.max.z) / 2); core.renderOrder = 2;
    grp.add(bodyM, hinge, chestGlow, core);
    lidHinge = hinge; g.dispose(); g0.dispose(); return grp;
  }
  const chestReady = !o.chestModel ? Promise.resolve() : loadGlb(o.chestModel).then(src => {
    const inner = splitChest(src.clone(true)), wrap = new THREE.Group(); wrap.add(inner); const p = normalise(wrap, 1.25), m = inner;
    const holder = new THREE.Group(); holder.add(p); holder.visible = false; chestBody = inner as THREE.Group; holder.add(beam);
    holder.position.set(X(o.spot.x), 0.03, Z(o.spot.y + 20)); p.rotation.y = -0.35;
    holder.traverse(c => { const me = c as THREE.Mesh; if (me.isMesh) { me.castShadow = true; me.receiveShadow = true; } });
    chestClips = ((src as unknown as { userData: { clips?: THREE.AnimationClip[] } }).userData.clips) ?? []; if (chestClips.length) chestMixer = new THREE.AnimationMixer(m);
    scene.add(holder); chest = holder; if (wantChest) holder.visible = true;
  }).catch(() => {});
  let wantChest = false;

  let roomN = 0, gateRun = 0, gateLit = 0;
  const life = roomLife({ scene, floor: hall.floor, accent: hall.accent, still: rmFlicker, deck: { x0: xL, x1: xR, z0: wallFront, z1: zN }, gate: { x0: gx0, x1: gx1, z: wallFront - 0.42, spring: hall.arch.spring, top: hall.arch.top }, braziers });
  if (pics.brazier) { // the braziers on the piers
    const { mt, info } = shot('brazier', pics.brazier), w = 0.52, h = w * info.ar / C;
    for (const b of braziers) { const m = new THREE.Mesh(quadGeo, mt); m.scale.set(w, h, 1); m.position.set(b.x, 1.36, b.z + 0.1); scene.add(m); }
  }
  const feet: [number, number, number, number][] = []; // where cover stands: its dark foot on the stone
  function setRoom(list: PropLike[], opt: { chest: boolean; heroCap: number; hall?: boolean; enter?: boolean }) {
    life.room(opt.hall ?? false); if (opt.enter !== false) hall.turn(++roomN, opt.hall ?? false); // a broken crystal lays the room out again: the floor stays as it was
    for (const c of cutouts) c.visible = false; for (const c of casters) c.visible = false;
    let ci = 0; feet.length = 0;
    for (const q of list) {
      if (q.art === 4 && foeKit?.has(20)) continue; // v35: the forge spirit is a figure (npc)
      const im = q.art < 0 ? pics.block : q.art === 0 ? pics.pillar : q.art === 4 ? o.props[4] : pics.crystal; if (!im || !im.naturalWidth) continue;
      const { mt, info } = shot(q.art < 0 ? 'block' : q.art === 0 ? 'pillar' : q.art === 4 ? 'spirit' : 'crystal', im);
      let mesh = cutouts[ci]; if (!mesh) { mesh = new THREE.Mesh(quadGeo, mt); scene.add(mesh); cutouts[ci] = mesh; const k = new THREE.Mesh(castGeo.round, castMat); k.castShadow = true; k.frustumCulled = false; scene.add(k); casters[ci] = k; }
      mesh.material = mt; mesh.visible = true; ci++;
      // Seen from above, a round pillar's foot reaches below its centre by a third of its radius.
      let w = q.r * (q.art < 0 ? 3 : q.art === 0 ? 2.1 : q.art === 4 ? 2.6 : 3.1) * q.s, hh = w * info.ar * (q.art < 0 ? 1.9 : 1); if (hh > opt.heroCap && q.art === 4) { w *= opt.heroCap / hh; hh = opt.heroCap; }
      mesh.scale.set(w / U * (q.art > 0 && (Math.round(q.x) & 1) ? -1 : 1), H(hh), 1); mesh.position.set(X(q.x), 0.05, Z(q.y + q.r * (q.art === 0 ? 0.45 : 0.4)));
      // The painted foot is an ellipse: its front touches the picture's lower edge, its middle lies half its depth behind. What is left of the picture's height is the body's own.
      const k = casters[ci - 1], half = w / U / 2 * (q.art < 0 ? 0.94 : q.art === 0 ? 0.92 : 0.9), deep = q.art < 0 ? half * 0.6 : q.art === 0 ? half : half * 0.75, zc = mesh.position.z - deep;
      k.geometry = q.art < 0 ? castGeo.box : q.art === 0 ? castGeo.round : castGeo.spike; k.visible = true; k.position.set(mesh.position.x, 0.04, zc); k.scale.set(half, Math.max(0.2, H(hh) - 2 * deep * S / C), deep); feet.push([mesh.position.x, zc, half * 1.28, deep * 1.28]);
    }
    wantChest = opt.chest; if (chest) chest.visible = opt.chest; chestOpenNow = false; chestMixer?.stopAllAction(); chestPose(-1);
  }
  let chestOpenNow = false;
  const easeBack = (k: number) => { const c = 1.9; k = Math.min(1, Math.max(0, k)) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
  /** t < 0: shut (a slow breath of light at the seam); t >= 0: seconds since the lid was touched. */
  function chestPose(t: number) {
    chestT = t; if (!chestBody) return;
    const now = performance.now() / 1000;
    if (t < 0) { chestBody.position.set(0, 0, 0); chestBody.rotation.set(0, 0, 0); chestBody.scale.set(1, 1, 1); if (lidHinge) lidHinge.rotation.x = 0; chestGlow.intensity = rmFlicker ? 0.5 : 0.35 + 0.3 * Math.sin(now * 2.2) ** 2; coreMat.opacity = 0; beam.visible = false; return; }
    if (rmFlicker || !lidHinge) { if (lidHinge) lidHinge.rotation.x = -1.15; chestGlow.intensity = 2.2; coreMat.opacity = 0.7; beam.visible = false; return; }
    // 0-0.75 s: three knocks, each a small lift and twist, light leaking harder each time
    const kn = Math.min(t, 0.75), i = Math.floor(kn / 0.25), f = (kn % 0.25) / 0.25, bump = t < 0.75 ? Math.sin(f * Math.PI) * (0.5 + i * 0.25) : 0;
    let lift = bump * 0.07, twist = bump * 0.05 * (i % 2 ? -1 : 1), lidA = bump * 0.12;
    // 0.75-1.05 s: a hop; the lid flies back with an overshoot and settles
    if (t >= 0.75) { const h = Math.min(1, (t - 0.75) / 0.3); lift = Math.sin(h * Math.PI) * 0.3; lidA = 1.15 * easeBack((t - 0.8) / 0.45); }
    chestBody.position.y = lift; chestBody.rotation.z = twist; lidHinge.rotation.x = -lidA;
    const sq = t >= 0.75 && t < 1.15 ? Math.sin(Math.min(1, (t - 0.75) / 0.4) * Math.PI) * 0.06 : 0; chestBody.scale.set(1, 1 + sq, 1); // a stretch on the hop
    chestGlow.intensity = t < 0.75 ? 0.6 + i * 0.7 + bump * 1.2 : Math.max(2.2, 7 * Math.exp(-(t - 0.85) * 2.2));
    const bk = t < 0.8 ? 0 : Math.min(1, (t - 0.8) / 0.15) * Math.exp(-Math.max(0, t - 1.0) * 1.6);
    coreMat.opacity = t < 0.8 ? 0 : Math.min(0.75, (t - 0.8) * 4);
    beam.visible = bk > 0.01; beamMat.opacity = 0.5 * bk; beam.scale.set(1 + (t - 0.8) * 0.3, 0.6 + bk * 0.6, 1 + (t - 0.8) * 0.3);
  }
  let chestT0 = 0;

  // ---------- foes: upright cut-outs with the role rim baked in, shadows from their own silhouette ----------
  // FOE_MODEL: a later rigged GLB per foe kind plugs in here (art index -> model url); until then every foe is a cut-out.
  interface FoeRec { g: THREE.Group; m: THREE.Mesh; mat: THREE.MeshLambertMaterial; depth: THREE.MeshDepthMaterial; uG: { value: THREE.Vector4 }; uA: { value: THREE.Vector4 }; uS: { value: THREE.Vector4 };
    ring: THREE.Mesh; ringMat: THREE.ShaderMaterial; star: THREE.Sprite; art: number; col: string; stamp: number }
  const foeTex = new Map<number, Map<string, { tex: THREE.Texture; foot: number; ar: number; padX: number; padY: number }>>();
  const bake = (art: number, col: string, w: number) => {
    if (!/^h-?\d+$/.test(col)) col = ''; const byCol = foeTex.get(art)?.get(col); if (byCol) return byCol;
    const im = o.foes[art]; if (!im || !im.naturalWidth) return null;
    // v15 cohesion: only a 1 px ink edge (the floor decal ring under the foe shows its role), baked once per art.
    const s = im.naturalWidth / Math.max(24, w), pad = Math.max(2, Math.round(2 * s)); // p10 r1: a 2 px ink edge, so foes read against the deck
    const c = document.createElement('canvas'); c.width = im.naturalWidth + pad * 2; c.height = im.naturalHeight + pad * 2; const x = c.getContext('2d', { willReadFrequently: true })!;
    const ring = (r: number, fill: string) => { const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const y = t.getContext('2d')!;
      for (let a = 0; a < 16; a++) y.drawImage(im, pad + Math.round(Math.cos(a * Math.PI / 8) * r), pad + Math.round(Math.sin(a * Math.PI / 8) * r));
      y.globalCompositeOperation = 'source-in'; y.fillStyle = fill; y.fillRect(0, 0, t.width, t.height); x.drawImage(t, 0, 0); };
    ring(pad, '#141824'); x.drawImage(im, pad, pad);
    { // p10 r1: +25% saturation and a little contrast, so painted foes don't read grey on the slate deck
      const id = x.getImageData(0, 0, c.width, c.height), q = id.data;
      for (let i = 0; i < q.length; i += 4) { if (q[i + 3] < 8) continue; const l = 0.3 * q[i] + 0.59 * q[i + 1] + 0.11 * q[i + 2];
        for (let j = 0; j < 3; j++) q[i + j] = Math.max(0, Math.min(255, (l + (q[i + j] - l) * 1.25 - 128) * 1.06 + 128)); }
      x.putImageData(id, 0, 0); }
    if (col) { // v18: only violet pixels (hue 235..310) move to the floor's palette hue, at 80% saturation; reds and skin stay
      const tgt = +col.slice(1) / 360, id = x.getImageData(0, 0, c.width, c.height), q = id.data;
      for (let i = 0; i < q.length; i += 4) { if (q[i + 3] < 8) continue;
        const r = q[i] / 255, g = q[i + 1] / 255, b = q[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.06) continue;
        let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; if (h < 235 || h > 310) continue;
        const l = (mx + mn) / 2 * 0.92, sat = Math.min(1, d / (1 - Math.abs(2 * l - 1)) * 0.8), C = (1 - Math.abs(2 * l - 1)) * sat, X2 = C * (1 - Math.abs((tgt * 6) % 2 - 1)), m = l - C / 2, k = Math.floor(tgt * 6) % 6;
        const [rr, gg, bb] = [[C, X2, 0], [X2, C, 0], [0, C, X2], [0, X2, C], [X2, 0, C], [C, 0, X2]][k];
        q[i] = (rr + m) * 255; q[i + 1] = (gg + m) * 255; q[i + 2] = (bb + m) * 255; }
      x.putImageData(id, 0, 0); }
    const d = x.getImageData(0, 0, c.width, c.height).data; let foot = 0; for (let j = c.height - 1; j >= 0 && !foot; j--) for (let i = 0; i < c.width; i++) if (d[(j * c.width + i) * 4 + 3] > 128) { foot = j + 1; break; }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const r = { tex, foot: foot / c.height, ar: c.height / c.width, padX: c.width / im.naturalWidth, padY: c.height / im.naturalHeight };
    if (!foeTex.has(art)) foeTex.set(art, new Map()); foeTex.get(art)!.set(col, r); return r;
  };
  // Floor decals (tells, elite and frost rings): one small shader that draws fill, outline and the filling part.
  const decalGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
  const decalMat = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color() }, uK: { value: 0 }, uShape: { value: 0 }, uEdge: { value: new THREE.Vector2(0.05, 0.05) }, uFill: { value: 0.24 }, uProg: { value: 0.5 }, uLine: { value: 0.9 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uCol; uniform float uK, uShape, uFill, uProg, uLine; uniform vec2 uEdge; varying vec2 vUv;
      void main(){ float a, ink = 0.0; // the outer third of every line is dark, so it reads on any stone and any metal
        if (uShape < 0.5) { float d = length(vUv * 2.0 - 1.0); if (d > 1.0) discard; a = max(uFill, step(1.0 - uEdge.x, d) * uLine); ink = step(1.0 - uEdge.x * .36, d); if (d < uK) a = max(a, uProg); }
        else { vec2 e = step(uEdge, vUv) * step(uEdge, 1.0 - vUv); a = mix(uLine, uFill, e.x * e.y); vec2 o = step(uEdge * .36, vUv) * step(uEdge * .36, 1.0 - vUv); ink = 1.0 - o.x * o.y; if (vUv.x < uK) a = max(a, uProg); }
        if (a <= 0.0) discard; gl_FragColor = vec4(mix(uCol, vec3(.01, .008, .015), ink), mix(a, .8, ink));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  const DEC_H = 0.11, decZ = DEC_H * C / S; // decals float just above the tallest plate (v16: raised so thin aim lines are not cut by the relief); shifted back so they land on the 2D spot
  const placeDecal = (m: THREE.Mesh, x0: number, y0: number, ax: number, ay: number, bx: number, by: number) => {
    // Local x (0..1) runs along (ax, ay) game px, local z (-.5..+.5) along (bx, by); the game plane maps affinely to the floor.
    m.matrix.set(ax / U, 0, bx / U, X(x0), 0, 1, 0, DEC_H, ay / (U * S), 0, by / (U * S), Z(y0) + decZ, 0, 0, 0, 1); m.matrixWorldNeedsUpdate = true;
  };
  const newDecal = () => { const m = new THREE.Mesh(decalGeo, decalMat.clone()); m.matrixAutoUpdate = false; m.renderOrder = 1; m.frustumCulled = false; scene.add(m); return m; };
  // The hero's own ring, in the player's cyan: one look finds him in any crowd.
  const heroRing = newDecal(); { const u = (heroRing.material as THREE.ShaderMaterial).uniforms; u.uCol.value.set('#3fe6ff'); u.uFill.value = 0.05; /* v99: his shadow shows inside it and beyond it */ u.uProg.value = 0; u.uLine.value = 1; u.uEdge.value.set(0.13, 0); mats.push(heroRing.material as THREE.ShaderMaterial); }
  // Contact shadows: one soft dark disc under each figure's feet, all in one instanced draw, so every figure stands on the
  // plates even where its cast shadow is soft or falls behind it.
  const MAXB = 96, blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const blobMat = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; varying float vA; void main(){ vUv = uv; vA = instanceColor.r; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; varying float vA; void main(){ float d = length(vUv * 2.0 - 1.0); float a = (1.0 - smoothstep(0.3, 1.0, d)) * vA; if (a <= 0.003) discard; gl_FragColor = vec4(0.02, 0.025, 0.05, a); }',
    transparent: true, depthWrite: false, toneMapped: false });
  const blobs = new THREE.InstancedMesh(blobGeo, blobMat, MAXB); blobs.count = 0; blobs.frustumCulled = false; blobs.renderOrder = 0;
  blobs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 3), 3); scene.add(blobs); mats.push(blobMat);
  let nBlob = 0; const bCol = new THREE.Color();
  const blob = (x: number, z: number, rx: number, a: number, rz = rx * 0.8) => { // v98: a round foot, not a flat smear
    if (nBlob >= MAXB || a <= 0.01) return;
    m4.makeScale(rx * 2, 1, rz * 2); m4.setPosition(x, DEC_H - 0.01, z + decZ); blobs.setMatrixAt(nBlob, m4); blobs.setColorAt(nBlob, bCol.setScalar(a)); nBlob++;
  };
  // v35: the jointed figures. Until they arrive (or if they fail) the painted cut-outs stand in.
  const foeKit = await Promise.race([foeKitP, wait(arts.length ? 15000 : 2500)]); if (foeKit) { await Promise.race([skinsP.then(() => foeKit.upload(first, renderer)), wait(5000)]); if (!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) void keepSkins(arts); } const figRecs = new Map<object, { f: FoeFig; ring: THREE.Mesh; ringMat: THREE.ShaderMaterial; star: THREE.Sprite; stamp: number; yaw: number; col: string }>(), freeFigs: { f: FoeFig; ring: THREE.Mesh; ringMat: THREE.ShaderMaterial; star: THREE.Sprite; stamp: number; yaw: number; col: string }[] = [];
  /** Size of each figure for a footprint radius of one world unit. */
  const FIG_K: Record<number, number> = { 0: 7.6, 1: 7.4, 2: 5.6, 3: 6.6, 4: 6.0, 5: 6.4, 6: 6.4, 8: 5.2, 9: 7.4, 10: 5.9, 11: 5.5, 12: 6.4, 13: 5.6, 14: 5.4, 15: 4.5, 16: 4.7, 17: 5.4, 23: 6.3, 26: 5.3, 30: 6.0, 31: 6.7, 32: 6.6, 33: 6.2, 34: 5.6, 35: 6.4, 36: 6.0, 37: 6.3 };
  const npcs = new Map<number, { f: FoeFig; stamp: number; yaw: number; near: number }>();
  const figScale = (art: number, r: number) => (FIG_K[art] ?? 5) * r / U;
  const foeRecs = new Map<object, FoeRec>(), freeRecs: FoeRec[] = [];
  let frame = 0;
  // v15b: foes walk. Each is a subdivided quad (8 x 12) bent in the vertex shader by its own gait: the legs (the lower
  // ~40 %) scissor along the facing and lift the swinging foot while the feet row stays planted, the body bobs twice a
  // stride and leans into the run, the head lags the bob, a wind-up crouches, a hit recoils. Quadrupeds scissor front and
  // back halves out of phase and rock the spine; flyers flap their outer top; floaters pulse and trail; serpents wave;
  // hoppers squash and stretch. The shadow pass bends the same way (customDepthMaterial with the same chunk).
  const foeGeo = new THREE.PlaneGeometry(1, 1, 8, 12).translate(0, 0.5, 0);
  // The stun mark: a small four-point frost star (#bfe9ff) on an ink edge, one texture shared by every stunned foe.
  const starTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
    const star = () => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? 9 : 26; g.lineTo(32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr); } g.closePath(); };
    star(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#141824'; g.stroke(); g.fillStyle = '#bfe9ff'; g.fill();
    g.beginPath(); g.arc(32, 32, 4, 0, 7); g.fillStyle = '#ffffff'; g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const starMat = new THREE.SpriteMaterial({ map: starTex, transparent: true, depthTest: false, toneMapped: false });
  mats.push(starMat);
  { const n = foeGeo.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, S, C); }
  const GAIT = /* glsl */`
    uniform vec4 uG; uniform vec4 uA; uniform vec4 uS;
    vec3 gaitBend(vec3 p) {
      float u = p.x, vf = uS.y, H1 = max(0.2, 1.0 - vf), t = clamp((p.y - vf) / H1, 0.0, 1.0), ar = uS.x, plan = uS.z;
      float ph = uG.x, gs = min(1.4, uG.y * 1.35), tm = uG.w, crouch = uA.x, recoil = uA.y, br = uA.z;
      float legs = 1.0 - smoothstep(0.0, 0.42, t), hips = smoothstep(0.06, 0.45, t), head = smoothstep(0.55, 1.0, t);
      float s1 = sin(ph), c1 = cos(ph);
      vec2 d = vec2(0.0); float wx = 0.0; // d in body heights; wx widens x around the centre line
      if (plan < 0.5) { // biped: halves scissor, the swinging foot lifts, the body rides high as the legs pass
        float side = clamp(u * 5.0, -1.0, 1.0), sw = smoothstep(0.05, 0.35, uG.y); // v27: a fixed stride; the phase carries speed
        d.x += side * s1 * 0.11 * sw * legs;
        d.y += max(0.0, side * c1) * 0.11 * sw * legs * (1.0 - legs * 0.3);
        d.y += hips * gs * (0.055 * abs(c1) - 0.02);
        d.x += gs * (0.09 * t + 0.025 * s1 * t);
        d.y += head * gs * 0.022 * cos(2.0 * ph - 1.1); d.x -= head * gs * 0.025 * sin(2.0 * ph - 1.1);
      } else if (plan < 1.5) { // four or more legs: front and back pairs out of phase, the spine rocks
        float front = smoothstep(-0.08, 0.08, u), q = ph + (1.0 - front) * 1.9, cq = cos(q);
        float sub = clamp((u - mix(-0.25, 0.25, front)) * 8.0, -1.0, 1.0), lg = 1.0 - smoothstep(0.0, 0.5, t);
        float sw = smoothstep(0.05, 0.35, uG.y);
        d.x += sub * sin(q) * 0.11 * sw * lg;
        d.y += max(0.0, sub * cq) * 0.07 * sw * lg;
        d.y += hips * gs * (0.035 * u * 2.0 * sin(ph + 0.7) + 0.03 * abs(c1));
        d.x += gs * 0.04 * t;
        d.y += head * gs * 0.02 * cos(2.0 * ph - 1.0);
      } else if (plan < 2.5) { // winged flyer: the outer top flaps, the legs dangle behind the beat
        float wing = smoothstep(0.14, 0.42, abs(u)) * smoothstep(0.3, 0.75, t), f = tm * 13.0 + ph;
        d.y += wing * sin(f) * 0.16; wx -= wing * 0.18 * (0.5 + 0.5 * sin(f));
        d.x -= legs * 0.05 * sin(f - 1.2) + legs * gs * 0.05;
        d.x += gs * 0.08 * t;
      } else if (plan < 3.5) { // floater: a slow pulse and a trailing lower edge
        float f = tm * 3.2 + ph * 0.5, low = 1.0 - smoothstep(0.0, 0.55, t);
        wx += 0.05 * sin(f) * (1.0 - low * 0.5); d.y += 0.025 * sin(f) * t;
        d.x += low * (0.06 * sin(tm * 5.0 - t * 9.0) - gs * 0.08 * low);
      } else if (plan < 4.5) { // serpent: a wave travels up the coils
        d.x += (0.3 + 0.7 * gs) * 0.055 * sin(ph * 1.5 - t * 7.0) * (0.3 + 0.7 * t);
        d.y += hips * gs * 0.02 * abs(c1);
      } else { // hopper: crouch, spring, stretch in the air, squash on landing
        float hop = abs(s1), air = smoothstep(0.35, 1.0, hop);
        d.y += hips * gs * (0.12 * air - 0.05 * (1.0 - hop));
        wx += gs * (0.07 * (1.0 - hop) - 0.04 * air) * (1.0 - t * 0.3);
        d.x += gs * 0.05 * t * s1;
      }
      // breathing when still, the wind-up crouch of a tell, the recoil of a hit
      float chest = smoothstep(0.2, 0.5, t) * (1.0 - smoothstep(0.8, 1.0, t));
      wx += br * 0.05 * chest; d.y += br * 0.022 * smoothstep(0.3, 1.0, t); d.x += br * 0.03 * head;
      d.y -= crouch * 0.15 * hips; wx += crouch * 0.14 * legs; d.x -= crouch * 0.07 * t;
      d.x -= recoil * 0.16 * t * t; d.y -= recoil * 0.05 * hips;
      p.x += d.x * H1 * ar + u * wx; p.y += d.y * H1;
      return p;
    }`;
  const bend = (sh: { uniforms: Record<string, THREE.IUniform>; vertexShader: string }, r: { uG: THREE.IUniform; uA: THREE.IUniform; uS: THREE.IUniform }) => {
    sh.uniforms.uG = r.uG; sh.uniforms.uA = r.uA; sh.uniforms.uS = r.uS;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GAIT + '\n').replace('#include <begin_vertex>', 'vec3 transformed = gaitBend(vec3(position));');
  };
  const camPos = new THREE.Vector3();
  // r16: each foe its own small variation (size +-8%, palette hue -12/0/+12), fixed for its life, so a pack never reads as clones.
  const foeVar = new WeakMap<object, { k: number; dh: number; t: number }>();
  // r18: and a light tint step (warm key light, a cool cyan cast, a violet cast), which also tells apart foes with no violet to move.
  const WHITE = new THREE.Color(0xffffff);
  const FOE_TINT = [new THREE.Color(0xffffff).lerp(new THREE.Color(0xffd6a8), 0.35), new THREE.Color(0xc4f4ff), new THREE.Color(0xe2c8ff)];
  const FIG_HUE = new THREE.Color();
  function figure(keyObj: object, p: FoePose, g: NonNullable<FoePose['fig']>, vary: number) {
    let r = figRecs.get(keyObj);
    if (!r) {
      const i = freeFigs.findIndex(q => q.f.art === p.art);
      if (i >= 0) r = freeFigs.splice(i, 1)[0];
      else { const f = foeKit!.make(p.art), ring = newDecal(), star = new THREE.Sprite(starMat); star.scale.setScalar(0.42); star.renderOrder = 6; star.visible = false; scene.add(f.group, star); r = { f, ring, ringMat: ring.material as THREE.ShaderMaterial, star, stamp: 0, yaw: 0, col: '?' }; }
      r.yaw = Math.atan2(g.dx, g.dy / S); r.col = '?'; r.f.reset(); figRecs.set(keyObj, r);
    }
    r.stamp = frame; r.f.group.visible = true;
    if (r.col !== p.col) { r.col = p.col; if (/^h-?\d+$/.test(p.col)) FIG_HUE.setHSL(+p.col.slice(1) / 360, 0.95, 0.5); else FIG_HUE.setHex(0x8f35ff); r.f.hue(FIG_HUE); }
    // It turns to its heading at a body's pace, a big one slower, so no figure ever flips.
    const big = g.r > 22, want = Math.atan2(g.dx, g.dy / S); let d = want - r.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const cap = (big ? 5 : 11) * g.dt; r.yaw += Math.max(-cap, Math.min(cap, d * (1 - Math.exp(-g.dt * 12))));
    const sc = figScale(p.art, g.r) * vary, x = X(g.x), z = Z(g.y), c = Math.cos(r.yaw), sn = Math.sin(r.yaw), kx = g.kx, kz = g.ky / S;
    r.f.group.position.set(x, 0.045 + H(p.lift), z);
    r.f.pose({ phase: p.phase, stride: p.stride, time: p.time, dt: g.dt, act: g.act, wind: g.wind, since: g.since, charging: g.charging, hit: g.hit, hx: kx * c - kz * sn, hz: kx * sn + kz * c, stun: p.stun ? 1 : 0, slump: g.slump, born: g.born, gone: g.gone, run: g.run ?? 0, flash: p.flash, burn: p.burn ?? 0, still: g.still }, sc, r.yaw);
    const solid = Math.min(1, g.born * 1.4) * (1 - g.gone); if (solid > 0.05) blob(x, z, sc * r.f.width * 0.42, 0.72 * solid * Math.max(0.35, 1 - p.lift / 70));
    if (p.stun && g.gone <= 0) { r.star.visible = true; r.star.position.set(x, 0.05 + H(p.lift) + sc * r.f.top + 0.22, z); (r.star.material as THREE.SpriteMaterial).rotation = p.stun; } else r.star.visible = false;
    if (p.ring) { r.ring.visible = true; const u = r.ringMat.uniforms; u.uCol.value.set(p.ring); u.uShape.value = 0; u.uFill.value = 0; u.uProg.value = 0; u.uLine.value = 0.75; u.uK.value = 0; u.uEdge.value.set(4.5 / p.ringRx, 0); placeDecal(r.ring, g.x - p.ringRx, g.y, p.ringRx * 2, 0, 0, p.ringRy * 2); } else r.ring.visible = false;
  }
  function foe(keyObj: object, p: FoePose) {
    let fv = foeVar.get(keyObj); if (!fv) { fv = { k: 0.92 + Math.random() * 0.16, dh: [-12, 0, 12][Math.floor(Math.random() * 3)], t: Math.floor(Math.random() * 3) }; foeVar.set(keyObj, fv); }
    if (/^h-?\d+$/.test(p.col) && fv.dh) p = { ...p, col: `h${(+p.col.slice(1) + fv.dh + 360) % 360}` };
    if (p.fig && foeKit?.has(p.art)) { figure(keyObj, p, p.fig, fv.k); return; }
    const b = bake(p.art, p.col, p.w); if (!b) return;
    let r = foeRecs.get(keyObj);
    if (!r) {
      r = freeRecs.pop();
      if (!r) {
        const u = { uG: { value: new THREE.Vector4() }, uA: { value: new THREE.Vector4() }, uS: { value: new THREE.Vector4() } };
        // tinted toward the key light, so the painted foes sit in the same warm light as the room and the hero
        const mat = new THREE.MeshLambertMaterial({ map: b.tex, color: new THREE.Color(0xffffff).lerp(new THREE.Color(0xffd6a8), 0.35), alphaTest: 0.1, transparent: true, emissive: 0x3fe6ff, emissiveIntensity: 0 });
        mat.onBeforeCompile = sh => bend(sh, u); mat.customProgramCacheKey = () => 'foe-gait';
        const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: b.tex, alphaTest: 0.5 });
        depth.onBeforeCompile = sh => bend(sh, u); depth.customProgramCacheKey = () => 'foe-gait-depth';
        const m = new THREE.Mesh(foeGeo, mat); m.castShadow = true; m.frustumCulled = false; m.customDepthMaterial = depth;
        // r14: where a pillar or prop hides a foe, a faint warm silhouette shows through it (depth test reversed), so
        // the player still sees what the bolts are flying at. Drawn after the foe, never writes depth.
        const xmat = new THREE.MeshBasicMaterial({ map: b.tex, color: 0xffffff, transparent: true, opacity: 0.45, alphaTest: 0.35, depthWrite: false, depthFunc: THREE.GreaterDepth, toneMapped: false });
        xmat.onBeforeCompile = sh => { bend(sh, u); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = vec3(1.0, 0.70, 0.35);'); }; xmat.customProgramCacheKey = () => 'foe-gait-xray2';
        // renderOrder -1: drawn after the opaque room (walls, pillars, props) and before every foe, so only the room can hide it.
        const xm = new THREE.Mesh(foeGeo, xmat); xm.frustumCulled = false; xm.renderOrder = -1; m.add(xm); m.userData.xmat = xmat;
        const g = new THREE.Group(); g.add(m); scene.add(g);
        const star = new THREE.Sprite(starMat); star.scale.setScalar(0.42); star.renderOrder = 6; star.visible = false; scene.add(star);
        const ring = newDecal(); r = { g, m, mat, depth, ...u, ring, ringMat: ring.material as THREE.ShaderMaterial, star, art: -1, col: '', stamp: 0 };
      }
      foeRecs.set(keyObj, r);
    }
    if (r.art !== p.art || r.col !== p.col) { r.art = p.art; r.col = p.col; r.mat.map = b.tex; r.depth.map = b.tex; (r.m.userData.xmat as THREE.MeshBasicMaterial).map = b.tex; }
    r.stamp = frame; r.g.visible = true;
    // The quad's bottom row of opaque pixels (the feet) stands on the floor; lift raises flyers.
    const w = p.w * b.padX, h = p.h * b.padY, feet = p.top - (h - p.h) / 2 + b.foot * h;
    const x = X(p.x), z = Z(feet);
    r.g.position.set(x, 0.03 + H(p.lift), z); r.g.rotation.z = -p.rot; r.g.scale.set(w / U * p.flip * p.sx * fv.k, H(h) * p.sy * fv.k, 1);
    // Turned toward the camera around the vertical, so figures at the sides of the room don't read as thin cards.
    r.g.rotation.y = Math.atan2(camPos.x - x, camPos.z - z) * 0.85;
    r.m.position.y = -(1 - b.foot);
    r.uG.value.set(p.phase, p.stride, 0, p.time); r.uA.value.set(p.crouch, p.recoil, p.breathe, 0);
    r.uS.value.set(H(h) / (w / U), 1 - b.foot, PLAN[p.art] ?? 0, 0);
    r.mat.color.copy(FOE_TINT[fv.t]); r.mat.opacity = p.alpha; r.mat.transparent = p.alpha < 0.99; /* p10 r7: solid once it has stepped out */ (r.m.userData.xmat as THREE.MeshBasicMaterial).opacity = 0.45 * p.alpha; r.mat.emissiveIntensity = p.flash; if (p.burn) r.mat.emissive.setHex(0xff8a3a); else r.mat.emissive.setHex(0x3fe6ff).lerp(WHITE, Math.min(1, p.flash * 1.1)); /* p10 r1: white-hot at the hit, cooling to cyan */ r.m.castShadow = p.alpha > 0.5;
    if (p.alpha > 0.3) blob(x, z, w / U * 0.32 * Math.abs(p.sx), 0.7 * p.alpha * Math.max(0.3, 1 - p.lift / 70));
    // Stunned: the frost star sits just over the head and turns (the angle comes from rift.ts, still under reduced motion).
    if (p.stun !== undefined && p.stun > 0 && !(p.alpha < 0.3)) {
      r.star.visible = true; r.star.position.set(x, 0.03 + H(p.lift) + H(h) * p.sy * b.foot + 0.28, z); (r.star.material as THREE.SpriteMaterial).rotation = p.stun;
    } else r.star.visible = false;
    if (p.ring) { r.ring.visible = true; const u = r.ringMat.uniforms; u.uCol.value.set(p.ring); u.uShape.value = 0; u.uFill.value = 0; u.uProg.value = 0; u.uLine.value = 0.9; u.uK.value = 0; u.uEdge.value.set(4.5 / p.ringRx, 0);
      placeDecal(r.ring, p.x - p.ringRx, p.ringY, p.ringRx * 2, 0, 0, p.ringRy * 2); } else r.ring.visible = false;
  }
  const tells: THREE.Mesh[] = []; let nTell = 0, nWarn = 0;
  function tell(shape: 0 | 1, x: number, y: number, a: number, len: number, wid: number, k: number, col: string, calm = false) {
    let m = tells[nTell]; if (!m) { m = newDecal(); m.renderOrder = 5.5; /* over the light of the hero's powers: a warning is never hidden */ tells[nTell] = m; } nTell++;
    m.visible = true; const u = (m.material as THREE.ShaderMaterial).uniforms;
    u.uCol.value.set(col); u.uShape.value = shape; u.uK.value = k; u.uFill.value = 0.26; u.uProg.value = 0.5; u.uLine.value = 1; if (!calm) nWarn++;
    if (shape === 0) { u.uEdge.value.set(4.5 / len, 0); placeDecal(m, x - len, y, len * 2, 0, 0, wid * 2); }
    else { u.uEdge.value.set(4.5 / len, 4.5 / wid); const ca = Math.cos(a), sa = Math.sin(a); placeDecal(m, x, y, ca * len, sa * len, -sa * wid, ca * wid); }
  }

  // ---------- v16: bridge rooms and decade themes ----------
  // A bridge room covers the floor on both sides with the void (flat ink, one draw each) edged with a rune strip.
  // v17 round 3: the void has depth (a faint gunmetal haze at the bridge's lip fading to ink), and the lip is a brass
  // trim, not the decade's neon rune colour.
  const voidTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 4; const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, '#07080d'); g.addColorStop(0.55, '#0b0d14'); g.addColorStop(0.86, '#1a1f2b'); g.addColorStop(1, '#2a3140'); x.fillStyle = g; x.fillRect(0, 0, 64, 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const voidTexR = voidTex.clone(); voidTexR.repeat.x = -1; voidTexR.offset.x = 1; voidTexR.wrapS = THREE.RepeatWrapping; voidTexR.needsUpdate = true; sheets.push(voidTex, voidTexR);
  const mChasm = new THREE.MeshBasicMaterial({ color: 0xffffff, map: voidTex }), mChasmR = new THREE.MeshBasicMaterial({ color: 0xffffff, map: voidTexR }); mats.push(mChasm, mChasmR);
  const mEdge = new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.brass).multiplyScalar(0.9), toneMapped: false }); mats.push(mEdge);
  const chasmGeo = new THREE.BoxGeometry(1, 0.13, 1).translate(0.5, 0.065, 0.5), edgeGeo = new THREE.BoxGeometry(1, 0.02, 1).translate(0.5, 0.13, 0.5);
  const chasm: THREE.Mesh[] = [], edges: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) { const c = new THREE.Mesh(chasmGeo, i ? mChasmR : mChasm); c.visible = false; c.renderOrder = -1; scene.add(c); chasm.push(c); const e = new THREE.Mesh(edgeGeo, mEdge); e.visible = false; scene.add(e); edges.push(e); }
  function bridge(half: number) {
    const on = half > 0 && half < WW / 2 - 40, cxg = WW / 2;
    for (let i = 0; i < 2; i++) {
      chasm[i].visible = edges[i].visible = on; if (!on) continue;
      const x0 = i ? X(cxg + half) : xL - 0.05, x1 = i ? xR + 0.05 : X(cxg - half), z0 = zF + 0.02, z1 = zN - 0.02;
      chasm[i].position.set(x0, 0, z0); chasm[i].scale.set(x1 - x0, 1, z1 - z0);
      const ex = i ? x0 : x1 - 0.04; edges[i].position.set(ex, 0, z0); edges[i].scale.set(0.04, 1, z1 - z0);
    }
  }
  // Each decade of the floor shifts the room within the world palette: 1 gunmetal and cyan, 2 moss, 3 brass and ember,
  // 4 violet warp, 5 deep ink around the guardian. Only colours and light strengths change; nothing is rebuilt.
  const look0 = { hemi: hemi.intensity, keyI: key.intensity, exp: renderer.toneMappingExposure };
  const THEMES: { tint: number; accent: number; key: number; light: number }[] = [
    { tint: 0xffffff, accent: 0x3fe6ff, key: 0xffd6a8, light: 1 }, // v18: rune light is always a world colour (cyan, ember, violet)
    { tint: 0xc4d4b2, accent: 0x3fe6ff, key: 0xf4e8c8, light: 0.96 }, // v18: moss stone, cyan runes (no lime slits)
    { tint: 0xead2a8, accent: 0xffb35a, key: 0xffc890, light: 0.96 },
    { tint: 0xc6b8ea, accent: 0x9b5cff, key: 0xe6d2ff, light: 0.9 },
    { tint: 0x9098b0, accent: 0x3fe6ff, key: 0xd4dcff, light: 0.72 },
  ];
  const tc = new THREE.Color();
  let last: [number, boolean] = [0, false]; const EMBER = new THREE.Color(0xff3a1c);
  function rage(on: boolean) {
    theme(...last); if (!on) return;
    key.color.lerp(EMBER, 0.34); rim.color.copy(EMBER); rim.intensity = 2.4; hemi.intensity *= 0.72; hall.accent.value.copy(EMBER); gateLight.color.copy(EMBER);
  }
  function theme(decade: number, dark: boolean) {
    last = [decade, dark]; rim.intensity = 1.4;
    const th = THEMES[Math.max(0, Math.min(THEMES.length - 1, decade))];
    tc.set(th.tint).lerp(new THREE.Color(1, 1, 1), 0.6); hall.floor.color.copy(tc).multiplyScalar(pics.art.deck); hall.stone.color.copy(hall.floor.color); hall.stone.color.multiplyScalar(1.25); hall.wall.color.copy(tc).multiplyScalar(0.8); // the photographed stone keeps its own colour; a decade only leans it
    const acc = decade === 0 ? pal.accent : tc.set(th.accent).clone();
    hall.accent.value.copy(acc); gateLight.color.copy(acc); rim.color.copy(acc).lerp(new THREE.Color(0x2bd4c8), 0.5);
    key.color.set(th.key).lerp(new THREE.Color(1, 1, 1), 0.5); key.intensity = look0.keyI * th.light * (dark ? 0.55 : 1); hemi.intensity = look0.hemi * th.light * (dark ? 0.6 : 1);
    renderer.toneMappingExposure = look0.exp * (dark ? 0.8 : 1);
  }

  // ---------- the hero ----------
  // Height of the hero's body in game px. v17: the body alone is measured now (the held weapon used to count, which
  // shrank heroes with tall weapons to ~7% of a phone screen); 140 with the closer phone camera puts the hero at about
  // an eighth of the screen's height, as in the genre, about one common foe and a half tall.
  const HERO_PX = 124 * 0.5 * HERO_K; // v26: BODY (rift.ts), the room reads with volume // v18: a touch smaller, so the hero and bow leave room around the dash button on phones
  let actor: HeroActor | null = null;
  const heroHold = new THREE.Group(); scene.add(heroHold);
  const heroEmissive: { m: THREE.MeshStandardMaterial; e: THREE.Color }[] = [];
  // v18: the hero's own light rig, so dark armour reads on any floor: a cool fill from the camera side and a warm ember
  // rim from behind, both short-range and following the hero (they also lift the floor right around the hero a little).
  const heroFill = new THREE.PointLight(0xffe6c0, 3.4, 2.6, 2), heroRim = new THREE.PointLight(0xffd27a, 3.2, 2.4, 2); // p10 r3: the hero is the brightest figure
  scene.add(heroFill, heroRim);
  // v97: a superpower throws real light on the floor and on whoever stands near. Always in the scene (dark), so no shader is built mid-fight;
  // it took the place of the shaft from the rose window, so a pixel costs what it did.
  const burst = new THREE.PointLight(0xffc060, 0, 7, 1.3); let burstT = 1e9; scene.add(burst);
  if (heroP) actor = await Promise.race([heroP, wait(8000)]);
  /** Dresses a rigged hero for the run: its size on screen, the x-ray silhouette and the warm rim. */
  const dress = (actor: HeroActor, heroHold: THREE.Group, px: number, glow: typeof heroEmissive) => {
    heroHold.add(actor.root); actor.root.updateMatrixWorld(true);
    // The body alone sets the size (v17: the held weapon, a child of the root, would make heroes with tall weapons small).
    // v17 round 3: measured from the triangles still drawn (bodyBox), so a stowed tower shield doesn't shrink the warden.
    const box = bodyBox(actor.model, heroHold, c => !!c.userData.prop), hgt = Math.max(0.1, box.max.y - box.min.y);
    heroHold.scale.setScalar(H(px) / hgt);
    // Readable among everything: a cool rim light, and where a wall or prop hides the hero a flat cyan silhouette
    // drawn through it (depth test reversed, drawn before the hero writes its own depth, stencil so it blends once).
    const xray = new THREE.MeshBasicMaterial({ color: 0x7ff0ff, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, opacity: 0.5, depthWrite: false, depthFunc: THREE.GreaterDepth,
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, toneMapped: false });
    mats.push(xray);
    const skinned: THREE.SkinnedMesh[] = []; actor.root.traverse(c => { const s = c as THREE.SkinnedMesh; if (s.isSkinnedMesh || (c as THREE.Mesh).isMesh) skinned.push(s); });
    const light = (s: THREE.SkinnedMesh) => {
      if (s.userData.fx) return; // a weapon's muzzle flash: no shadow, no x-ray
      s.castShadow = true; s.receiveShadow = true; s.frustumCulled = false; s.renderOrder = 6;
      for (const m of ([] as THREE.Material[]).concat(s.material)) { const sm2 = m as THREE.MeshStandardMaterial; if (sm2.isMeshStandardMaterial && !glow.some(q => q.m === sm2)) { glow.push({ m: sm2, e: sm2.emissive.clone() }); sm2.envMapIntensity = 0.55;
        // the pair's weapons share the kit's materials: each is patched once
        if (sm2.userData.heroRim) continue; sm2.userData.heroRim = true;
        if (sm2.userData.own) sm2.userData.hit = { value: 0 }; // the painted glow map would hide a flash of the plain emissive colour
        // p10 r10: a warm fresnel rim, so the hero's silhouette catches light on the stone deck
        const prev = sm2.onBeforeCompile.bind(sm2), prevKey = sm2.customProgramCacheKey.bind(sm2);
        sm2.onBeforeCompile = (sh, rr) => { prev(sh, rr); sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\troughnessFactor = max(roughnessFactor, .55); metalnessFactor *= .45; /* worn plate, not a mirror: a mirror takes the floor\'s grey and reads as glass */').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\tfloat hf = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); vec3 hc = diffuseColor.rgb; hc = max(vec3(0.0), mix(vec3(dot(hc, vec3(.333))), hc, 1.25)); ' + (sm2.userData.own ? ownGrade(sm2) : `hc = pow(hc, vec3(1.4)) * 2.1; float hg = dot(hc, vec3(.333)), hs = max(hc.r, max(hc.g, hc.b)) - min(hc.r, min(hc.g, hc.b)); hc = mix(hc, vec3(1.16, 0.98, 0.74) * hg, 0.45 * (1.0 - smoothstep(0.03, 0.2, hs))) * 1.15; `) + 'diffuseColor.rgb = hc; /* v40: bare steel takes the bronze of the painted heroes, coloured parts keep their colour */ totalEmissiveRadiance += hc * 0.3 + vec3(1.0, 0.8, 0.46) * 0.5 * pow(hf, 3.5) * smoothstep(-.1, .7, normal.y); /* v78: a warm, thin edge; the wide blue one lay on the colours like fog */' + (sm2.userData.own ? ' totalEmissiveRadiance += vec3(.16, .06, .01) * uHit;' : '')).replace('#include <opaque_fragment>', 'outgoingLight -= totalSpecular * .88;\n#include <opaque_fragment>');
          if (sm2.userData.own) { sh.uniforms.uHit = sm2.userData.hit; sh.fragmentShader = 'uniform float uHit;\n' + sh.fragmentShader; } };
        sm2.customProgramCacheKey = () => prevKey() + (sm2.userData.own ? '|hero-own78' + (sm2.userData.lift ?? 1) + ',' + (sm2.userData.sat ?? 1.5) : '|hero-rim78'); sm2.needsUpdate = true; } }
    };
    skinned.forEach(light);
    actor.ready.then(() => actor.root.traverse(c => { const m = c as THREE.SkinnedMesh; if (m.isMesh && !m.isSkinnedMesh) light(m); })).catch(() => { /* the class weapon stays */ }); // a weapon that came late
    for (const s of skinned) {
      if (s.userData.fx || !s.isSkinnedMesh) continue;
      for (const [mat, order] of [[xray, 5]] as [THREE.Material, number][]) {
        const c = new THREE.SkinnedMesh(s.geometry, mat); c.bind(s.skeleton, s.bindMatrix); c.bindMode = s.bindMode;
        c.position.copy(s.position); c.quaternion.copy(s.quaternion); c.scale.copy(s.scale); c.renderOrder = order; c.frustumCulled = false; s.parent!.add(c);
      }
    }
  };
  // v54, Your double: the hero's own meshes once more on the same bones, moved aside in the vertex shader, in violet light.
  const ghosts: { off: THREE.Vector3; mats: THREE.MeshLambertMaterial[]; parts: THREE.Mesh[]; stamp: number }[] = [];
  const newGhost = () => {
    const off = new THREE.Vector3(), parts: THREE.Mesh[] = [], src: THREE.Mesh[] = [], own = new Map<THREE.Texture | null, THREE.MeshLambertMaterial>();
    const matOf = (m: THREE.Mesh) => { const map = ((Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial).map ?? null; let mat = own.get(map); if (mat) return mat; own.set(map, mat = new THREE.MeshLambertMaterial({ map, color: 0xa080ff, emissive: 0x1a0c50, transparent: true, opacity: 0.7 })); mats.push(mat);
    mat.onBeforeCompile = sh => { sh.uniforms.uOff = { value: off }; sh.vertexShader = 'uniform vec3 uOff;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tmvPosition.xyz += (viewMatrix * vec4(uOff, 0.0)).xyz; gl_Position = projectionMatrix * mvPosition;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vec3(0.62, 0.42, 1.0) * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.4) * 1.5;'); };
    mat.customProgramCacheKey = () => 'ghost54'; return mat; };
    actor!.root.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh && !m.userData.fx && m.castShadow) src.push(m); });
    for (const m of src) { const k = m as THREE.SkinnedMesh; const mat = matOf(m); let c: THREE.Mesh; if (k.isSkinnedMesh) { const q = new THREE.SkinnedMesh(k.geometry, mat); q.bind(k.skeleton, k.bindMatrix); q.bindMode = k.bindMode; c = q; } else c = new THREE.Mesh(m.geometry, mat);
      c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.scale.copy(m.scale); c.renderOrder = 7; c.frustumCulled = false; m.parent!.add(c); parts.push(c); }
    const g = { off, mats: [...own.values()], parts, stamp: 0 }; ghosts.push(g); return g;
  };
  if (actor) dress(actor, heroHold, HERO_PX, heroEmissive);
  else {
    // No model: the painted hero stands as a cut-out, so it still casts a real shadow.
    const info = cutTex(o.heroArt, 1, 1); const mt = new THREE.MeshLambertMaterial({ map: info.tex, alphaTest: 0.5 }); mats.push(mt);
    const m = new THREE.Mesh(quadGeo, mt); m.castShadow = true; const hh = 118 * FOE_K * 0.5; m.scale.set(hh / info.ar / U, H(hh), 1); m.position.y = -H(hh) * (1 - info.foot); m.renderOrder = 6; heroHold.add(m);
  }
  // v36: the partner, a second hero who fights beside the first. Loads after the room opens, so it never holds up the start.
  await Promise.race([chestReady, wait(3000, 23000)]);
  const heroPx = actor ? HERO_PX + 5 : 118 * FOE_K * 0.5; // the top of the head sits a little above the body's height on screen (seen from above)

  // ---------- frame ----------
  // A narrow perspective camera pitched like the painted field. Its distance is set by the stage's shape: on a phone the
  // room's full width fills the screen at the focus, on wide screens a fixed depth of the room does. Along the room it
  // follows the hero, clamped so it never looks past the near ledge or drops the far wall under the HUD.
  const FOV = 30, PITCH = 54 * Math.PI / 180, SP = Math.sin(PITCH), CP = Math.cos(PITCH), TF = Math.tan(FOV / 2 * Math.PI / 180);
  const camera = new THREE.PerspectiveCamera(FOV, o.W / o.H, 1, 160);
  setTimeout(() => { if (!gone3) { for (const m of auras.warm()) renderer.compile(m, camera, scene); renderer.compile(lights.mesh, camera, scene); } }, 600);
  camera.rotation.set(-PITCH, 0, 0); scene.add(camera);
  // v17 round 3: a vignette to ink (#141824, 35% in the corners) on a quad in front of the lens, drawn last, so the eye
  // goes to the middle of the room; the 2D layer (health bars, numbers) stays above it.
  const vigTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 30, 64, 64, 92);
    g.addColorStop(0, 'rgba(6,7,12,0)'); g.addColorStop(0.55, 'rgba(6,7,12,.14)'); g.addColorStop(1, 'rgba(6,7,12,.55)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const mVig = new THREE.MeshBasicMaterial({ map: vigTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }); mats.push(mVig); sheets.push(vigTex);
  const vig = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mVig); vig.renderOrder = 99; vig.frustumCulled = false; vig.position.z = -1.2; camera.add(vig);
  { const vh = 2 * 1.2 * Math.tan(FOV / 2 * Math.PI / 180) * 1.02; vig.scale.set(vh * o.W / o.H, vh, 1); }
  const aspect = o.W / o.H, cxW = X(WW / 2);
  let dist = 20, fz = Z(WH * 0.6), zLo = 0, zHi = 0, inset = 0.18, fitAt = -1;
  // NDC y of a point at height y, dz ahead of the focus (see the header of this block), and the ground dz at NDC y n.
  const ndcY = (y: number, dz: number) => (y * CP - dz * SP) / ((dist - y * SP - dz * CP) * TF);
  const groundDz = (n: number) => n * TF * dist / (n * TF * CP - SP);
  const solveDz = (y: number, n: number) => { let a = -60, b = (dist - y * SP) / CP - 0.2; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (ndcY(y, m) > n) a = m; else b = m; } return (a + b) / 2; };
  const fit = () => {
    const r = o.stage.getBoundingClientRect(), hud = o.stage.querySelector('.hr-top')?.getBoundingClientRect();
    inset = hud && r.height > 0 ? Math.min(0.32, Math.max(0.06, (hud.bottom - r.top) / r.height)) : 0.18;
    // Room width shown at the focus (portrait), or room depth shown (wide); whichever puts the camera farther.
    const dW = X(WW - 40) / (2 * TF * aspect), dH = (Z(1050) * SP) / (2 * TF);
    dist = Math.max(dW, dH);
    // v17: on a phone the camera comes in a tenth closer (with HERO_PX the hero stands at about an eighth of the screen's
    // height, as in the genre); the view then pans across the room with the hero (frame()), so both side walls stay reachable.
    // Far: the top of the gate arch sits just under the HUD. Near: the ledge sits on the bottom edge.
    zLo = zF - solveDz(3.1, 1 - 2 * inset - 0.02); zHi = (zN + 0.5) - solveDz(0.4, -1);
  };
  let camX = cxW;
  const placeCam = () => { camera.position.set(camX, dist * SP, fz + dist * CP); camera.updateMatrixWorld(); camPos.copy(camera.position); };
  let w0 = 0, h0 = 0;
  const resize = () => { const r = o.stage.getBoundingClientRect(); const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height)); if (w !== w0 || h !== h0) { w0 = w; h0 = h; renderer.setSize(w, h, false); fitAt = -1; } };
  const ro = new ResizeObserver(resize); ro.observe(o.stage); resize();
  fit(); fz = zHi; placeCam();
  const pv = new THREE.Matrix4(); let pvE = pv.elements; const handV = new THREE.Vector3();
  let ms = 0, flashOn = false;
  // A foe not posed since the last frame (dead, or off screen) goes back to the pool.
  const release = (r: FoeRec, k: object) => { if (r.stamp === frame - 1) return; r.g.visible = false; r.ring.visible = false; r.star.visible = false; foeRecs.delete(k); freeRecs.push(r); };
  const api: Room3D = {
    canvas, heroPx, foeK: FOE_K, hasFig: art => !!foeKit?.has(art), figTop: (art, r) => { const f = foeKit?.top(art) ?? 1; return heightPx(figScale(art, r) * f); }, hasModel: !!actor, get hasChest() { return chest !== null; },
    setRoom, foe, tell, theme, rage, bridge,
    heroStrike: actor ? actor.strikeAt : 0.14,
    heroHand(out, i = 0) {
      if (!actor) return false;
      actor.hand(handV, i);
      out.x = handV.x * U; out.y = handV.z * U * S; out.h = Math.max(20, heightPx(handV.y - 0.045)); return true;
    },
    frame(gy, dt, snap, out) {
      if (fitAt !== w0 * 7919 + h0) { fit(); fitAt = w0 * 7919 + h0; snap = true; }
      // The hero sits a little below the middle, so more of the room ahead shows.
      const ahead = groundDz(-0.16), want = zLo <= zHi ? Math.max(zLo, Math.min(zHi, Z(gy) - ahead)) : zHi;
      fz = snap ? want : fz + (want - fz) * Math.min(1, dt * 5);
      // Across: follow the hero only as far as keeps the room's side walls at the screen's edges.
      const slack = Math.max(0, X(WW) / 2 + 0.25 - dist * TF * aspect), wx = Math.max(cxW - slack, Math.min(cxW + slack, heroHold.position.x || cxW));
      camX = snap ? wx : camX + (wx - camX) * Math.min(1, dt * 5);
      placeCam();
      // The ground in view, for the game's culling: from the top edge (widest) to the bottom edge.
      const top = groundDz(1), bot = groundDz(-1), half = (dist - top * CP) * TF * aspect;
      out.x = (camX - half) * U; out.w = 2 * half * U; out.y = (fz + top) * U * S; out.h = (bot - top) * U * S;
    },
    begin(shx, shy) {
      camera.aspect = aspect; camera.updateProjectionMatrix();
      // Shake moves the picture on the screen (both layers), not the camera in the room.
      const e = camera.projectionMatrix.elements; e[8] -= 2 * shx / o.W; e[9] += 2 * shy / o.H; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); pvE = pv.elements;
    },
    proj(gx, gy, out, h = 0) {
      const x = gx / U, y = H(h), z = gy / (U * S), w = pvE[3] * x + pvE[7] * y + pvE[11] * z + pvE[15];
      if (w <= 0.01) { out.x = -1e4; out.y = -1e4; out.k = 0; return; } // at or behind the camera: off screen
      out.x = ((pvE[0] * x + pvE[4] * y + pvE[8] * z + pvE[12]) / w + 1) * 0.5 * o.W; out.y = (1 - (pvE[1] * x + pvE[5] * y + pvE[9] * z + pvE[13]) / w) * 0.5 * o.H;
      out.k = pvE[0] / w * 0.5 * o.W / U;
    },
    hero(x, y, dx, dy, moving, attack, pace, dt, flash, vx = 0, vy = 0, ax, ay) {
      heroHold.position.set(X(x), 0.045, Z(y)); heroFill.position.set(X(x) - 0.3, 1.5, Z(y) + 1.1); heroRim.position.set(X(x) + 0.5, 1.3, Z(y) - 0.9); blob(X(x), Z(y), H(HERO_PX) * 0.42, 0.95); placeDecal(heroRing, x - 31, y, 62, 0, 0, 52);
      if (flash !== flashOn) { flashOn = flash; for (const h of heroEmissive) { if (h.m.userData.own) h.m.userData.hit.value = flash ? 1 : 0; else if (flash) h.m.emissive.setRGB(0.16, 0.06, 0.01); else h.m.emissive.copy(h.e); } }
      // The game's directions live on the screen; on the floor a step down the screen is 1 / sin(TILT) longer.
      // The ground speed goes to the actor in its own units, so the gait clip runs at the speed its feet move.
      if (actor) return actor.step(dt, moving, Math.atan2(dx, dy / S), attack, pace, Math.hypot(vx / U, vy / (U * S)) / heroHold.scale.x, ax === undefined || ay === undefined ? undefined : Math.atan2(ax, ay / S));
      if (Math.abs(dx) > 0.2) heroHold.scale.x = dx < 0 ? -1 : 1;
      return false;
    },
    smithBeat: t => smithAt(t).n,
    npc(art, x, y, px, dx, dy, near, t, dt) {
      if (!foeKit?.has(art)) return false; let n = npcs.get(art);
      if (!n) { n = { f: foeKit.make(art), stamp: -9, yaw: 0, near: 0 }; n.f.hue(FIG_HUE.setHex(0xa050ff)); scene.add(n.f.group); npcs.set(art, n); }
      const want = Math.max(-0.7, Math.min(0.7, Math.atan2(dx, dy / S))); if (n.stamp !== frame - 1) { n.yaw = 0; n.near = 0; n.f.reset(); }
      n.stamp = frame; n.yaw += (want - n.yaw) * Math.min(1, dt * 3); n.near += (near - n.near) * Math.min(1, dt * 5); n.f.group.visible = true; const sc = H(px) / foeKit.top(art);
      n.f.group.position.set(X(x), 0.045, Z(y)); n.f.pose({ phase: 0, stride: n.near, time: rmFlicker ? 0.9 : t, dt, act: '', wind: 0, since: 9, charging: false, hit: 0, hx: 0, hz: 0, stun: 0, slump: 0, born: 1, gone: 0, flash: 0, burn: 0, still: false }, sc, art === 20 ? 0.25 : n.yaw);
      blob(X(x), Z(y), sc * 0.42, 0.7); return true;
    },
    boom(x, y) { life.boom(X(x), Z(y)); },
    gate(down, lit, open, run) { gateRun = run; gateLit = lit; hall.gate(1 - down); gateLight.intensity = open ? 2.5 + 6 * lit : 0.8; },
    get hasLoot() { return !!loot; },
    glow(kind, hue, x, y, r, h, a, t, o) { const up = o?.up === undefined ? undefined : 0.05 + H(o.up);
      auras.add(kind, { x: X(x), z: Z(y), rx: r / U, rz: r / (U * S), h: H(h), hue, a, t, k: o?.k, n: o?.n, y: up, x2: o?.x2 === undefined ? undefined : X(o.x2), z2: o?.y2 === undefined ? undefined : Z(o.y2), y2: o?.up2 === undefined ? undefined : 0.05 + H(o.up2) }); },
    lights,
    ghost(i, dx, dy, a) { if (!actor) return false; let g = ghosts[i]; while (!g) { newGhost(); g = ghosts[i]; } g.off.set(dx / U, 0, dy / (U * S)); for (const m of g.mats) m.opacity = a; if (g.stamp !== frame) { g.stamp = frame; for (const c of g.parts) c.visible = true; } return true; },
    flare(x, y, hue) { burst.color.set(hue).lerp(new THREE.Color(0xffffff), 0.25); burst.position.set(X(x), 1.5, Z(y)); burstT = performance.now(); },
    get hasPow() { return !!pows; },
    pow(kind, hue, x, y, h, size, yaw, pitch = 0, roll = 0) { pows?.add(kind, hue, X(x), H(h), Z(y), H(size), yaw, pitch, roll); },
    loot(kind, x, y, h, k, spin, tilt) { loot?.add(kind, X(x), H(h), Z(y), k, spin, tilt); },
    chestOpen(open) {
      if (!chest || open === chestOpenNow) return; chestOpenNow = open; chestT0 = performance.now(); chestPose(open ? 0 : -1);
      if (open && chestMixer && chestClips.length) { const a = chestMixer.clipAction(chestClips.find(c => /open/i.test(c.name)) ?? chestClips[0]); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.reset().play(); }
    },
    render() {
      const t0 = performance.now();
      for (const g of ghosts) if (g.stamp !== frame && g.parts[0]?.visible) for (const c of g.parts) c.visible = false;
      frame++;
      foeRecs.forEach(release); figRecs.forEach((r, k) => { if (r.stamp === frame - 1) return; r.f.group.visible = false; r.ring.visible = false; r.star.visible = false; figRecs.delete(k); freeFigs.push(r); }); npcs.forEach(n => { if (n.stamp !== frame - 1) n.f.group.visible = false; });
      for (let i = nTell; i < tells.length; i++) tells[i].visible = false;
      for (const [x, z, r, d] of feet) blob(x, z, r, 0.95, d);
      life.warn(nWarn > 0); nWarn = 0;
      { const q = (t0 - burstT) / 900; burst.intensity = q >= 0 && q < 1 ? (rmFlicker ? 40 : 130) * Math.min(1, q * 9) * (1 - q) ** 1.6 : 0; }
      blobs.count = nBlob; blobs.instanceMatrix.needsUpdate = true; if (blobs.instanceColor) blobs.instanceColor.needsUpdate = true;
      if (chestMixer && chestOpenNow) chestMixer.update(1 / 60);
      if (chest?.visible && (chestOpenNow ? chestT < 2.5 : true)) chestPose(chestOpenNow ? (performance.now() - chestT0) / 1000 : -1);
      if (!rmFlicker) { const t = t0 / 1000; for (const c of sconces) { const k = 1 + 0.07 * Math.sin(t * 9 + c.ph) + 0.05 * Math.sin(t * 23 + c.ph * 2); c.l.intensity = c.i0 * k; } }
      life.tick(t0 / 1000, gateRun, gateLit); loot?.flush(rmFlicker ? 0 : t0 / 1000); pows?.flush(); auras.flush(); lights.flush(rmFlicker ? t0 / 4000 : t0 / 1000);
      if (!document.hidden && !lost) { pace(); renderer.render(scene, camera); }
      nTell = 0; nBlob = 0; ms = ms * 0.9 + (performance.now() - t0) * 0.1;
    },
    jolt(dx, dy) { const l = Math.hypot(dx, dy / S) || 1; actor?.jolt(dx / l, dy / S / l); }, /* v20 r5: no hit clip in the run (its root motion threw the hero off his ring) */
    fall() { actor?.fall(); }, cheer() { actor?.cheer(); },
    debug: () => ({ dist, fz, zLo, zHi, inset, pos: camera.position.toArray(), aspect, scene, camera }),
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, ms: +ms.toFixed(2) }),
    dispose() {
      if (disposed) return; disposed = true; gone3 = true; for (const h of heroEmissive) h.m.emissive.copy(h.e); // shared materials: a blow at the end must not stay on them
      loot?.dispose(); hall.dispose(); lootKit?.dispose(); auras.dispose(); lights.dispose(); pows?.dispose(); powKit?.dispose();
      ro.disconnect(); actor?.dispose();
      scene.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh && m.geometry && !(c as THREE.SkinnedMesh).isSkinnedMesh) m.geometry.dispose(); });
      for (const r of [...figRecs.values(), ...freeFigs]) { r.f.dispose(); r.ringMat.dispose(); } for (const n of npcs.values()) n.f.dispose(); foeKit?.dispose();
      for (const g of Object.values(castGeo)) g.dispose();
      for (const m of mats) m.dispose(); for (const r of [...foeRecs.values(), ...freeRecs]) { r.mat.dispose(); r.depth.dispose(); r.ringMat.dispose(); } foeGeo.dispose(); starTex.dispose(); chasmGeo.dispose(); edgeGeo.dispose();
      for (const t of tells) (t.material as THREE.Material).dispose(); decalMat.dispose();life.dispose();
      for (const m of foeTex.values()) for (const v of m.values()) v.tex.dispose(); for (const t of sheets) t.dispose(); envRT.dispose();
      // A lost context keeps its listeners until it is restored (see onRestored); a live one is released now.
      if (!lost) { canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored); }
      renderer.dispose(); if (!lost) renderer.forceContextLoss(); canvas.remove();
    },
  };
  // Foes are drawn after the hero (transparent list), so a foe in front hides the hero normally, without the x-ray.
  built = api;
  if (lost) { api.dispose(); return null; } // lost while the room was still being built
  return api;
}
