// The delve room in real 3D, under the 2D canvas of rift.ts. Lazy-loaded like hero3d.ts.
// The world is laid out so that a ground point (gx, gy) of the game is world X = gx / U, Z = gy / (U * sin TILT), and a
// height of h game px is h / (cos TILT * U) world units: seen from TILT, game px read as screen px.
// v15b: a narrow perspective camera close to the action (as in the genre) follows the hero along the room's length and
// shows its full width. The 2D layer no longer maps affinely: rift.ts asks proj() for each object's screen point and
// local scale, and draws it there (shots, numbers, pickups, bars), so both layers stay aligned through the perspective.
// Here: plated floor with relief, gothic far wall with real recesses, battered side walls with buttresses, the gate,
// pylons and cover blocks as geometry, crystals and foes as upright alpha-tested cut-outs, the rigged hero.
// One warm key light from the upper left of the screen (behind and left of the room) casts every shadow toward the
// camera, so shadows show below their figures (one shadow map); a cool fill from the front right.
import { crisp, paceGuard } from './crisp';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { heroActor, type HeroActor } from './hero3d';
import { bodyBox } from './model3d';
import { load as loadGlb, normalise } from './model3d';
import { roomLife } from './roomlife';
import { powers3d, type PowKind, type Powers3D } from './powers3d';
import { auras3d, type GlowKind } from './auras3d';
import { loot3d, hallDoor, type LootKind, type Loot3D } from './loot3d';
import { loadFoes, smithAt, type FigAct, type FoeFig } from './foes3d';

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
  ground: string; floorArt?: string; props: HTMLImageElement[]; foes: HTMLImageElement[]; heroArt: HTMLImageElement;
  heroModel?: string; mateModel?: string; chestModel?: string; phone: boolean; reduced: () => boolean;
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
  setRoom(props: PropLike[], opts: { chest: boolean; heroCap: number; hall?: boolean }): void;
  foe(key: object, p: FoePose): void;
  /** A mark on the floor: shape 0 = disc (len, wid radii), 1 = lane from x, y along a (len, width). k = how full (0..1),
   *  col its colour (tells: red; summons: violet; trap warnings: ember). */
  tell(shape: 0 | 1, x: number, y: number, a: number, len: number, wid: number, k: number, col: string): void;
  /** Feet at game point (x, y), facing game direction (dx, dy), moving at (vx, vy) game px/s. True on a footfall.
   *  (ax, ay), v17: the game direction the weapon aims at; while it is up the torso turns to it over the running legs. */
  hero(x: number, y: number, dx: number, dy: number, moving: boolean, attack: boolean, pace: number, dt: number, flash: boolean, vx?: number, vy?: number, ax?: number, ay?: number): boolean;
  /** Seconds from the start of the hero's swing to its strike frame (from the model's attack clip). */
  heroStrike: number;
  /** Where shot i leaves the hero's weapon (v17: the muzzle, bow, crystal or blade tip; the scout's odd shots from the
   *  left pistol): ground point (x, y) under it and its height h, in game px. False without a model. */
  heroHand(out: { x: number; y: number; h: number }, i?: number): boolean;
  /** v37: the rival of a duel. Same terms as hero(); hasMate is false until its model has loaded (then the 2D layer draws it). */
  hasMate: boolean; mateStrike: number;
  mate(x: number, y: number, dx: number, dy: number, moving: boolean, attack: boolean, pace: number, dt: number, vx: number, vy: number, ax: number, ay: number): boolean;
  mateHand(out: { x: number; y: number; h: number }, i?: number): boolean;
  /** the rival has fallen: it leaves the hall */
  mateOut(): void;
  /** v16: the room's look for a decade of the floor (0..4): floor tint, wall trim, rune and light colour. dark: a dark room. */
  theme(decade: number, dark: boolean): void;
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
  hasPow: boolean; pow(kind: PowKind, hue: number, x: number, y: number, h: number, size: number, yaw: number, pitch?: number, roll?: number): void;
  gate(down: number, lit: number, open: boolean, run: number): void;
  /** v35: a friend in the room this frame (20 the forge spirit, 21 the pale broker), its feet at game (x, y), `px` tall, looking
   *  along (dx, dy); near 0..1: the hero stands close. False if there is no figure for it. */
  /** How many times the smith has struck his anvil by the time t. */
  smithBeat(t: number): number;
  npc(art: number, x: number, y: number, px: number, dx: number, dy: number, near: number, t: number, dt: number): boolean;
  chestOpen(open: boolean): void;
  render(): void;
  hit(): void; cheer(): void;
  debug(): unknown;
  info(): { calls: number; tris: number; textures: number; geometries: number; ms: number };
  dispose(): void;
}

// ---------- small helpers ----------
const img = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/** Non-indexed geometry builder with flat normals, world-planar UVs (one texture tile = T units) and vertex colours. */
class Geo {
  p: number[] = []; uv: number[] = []; c: number[] = [];
  /** Added to every uv from now on (v17: each floor plate shows its own patch of the stone texture). */
  du = 0; dv = 0;
  /** Multiplies the shade from now on (v17: each floor slab a slightly different tone). */
  mul = 1;
  constructor(private T: number, private shade: (x: number, y: number, z: number) => number, private ox = 0, private oz = 0) {}
  tri(a: number[], b: number[], c: number[]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx);
    for (const q of [a, b, c]) {
      this.p.push(q[0], q[1], q[2]);
      const u = (q[0] - this.ox) / this.T, w = (q[2] - this.oz) / this.T; if (ny >= nx && ny >= nz) this.uv.push(u + this.du, -w + this.dv); else if (nz >= nx) this.uv.push(u + this.du, q[1] / this.T + this.dv); else this.uv.push(w + this.du, q[1] / this.T + this.dv);
      const k = this.shade(q[0], q[1], q[2]) * this.mul; this.c.push(k, k, k);
    }
  }
  /** a b c d counter-clockwise seen from the front. */
  quad(a: number[], b: number[], c: number[], d: number[]) { this.tri(a, b, c); this.tri(a, c, d); }
  /** Box without a bottom. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, back = false) {
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); // top
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); // front
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); // right
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); // left
    if (back) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeVertexNormals(); return g;
  }
}
/** Give any geometry the same attribute set as Geo output (non-indexed, uv scaled to world, colour), so it can be merged. */
function conform(g: THREE.BufferGeometry, uvScale: number, shade: (x: number, y: number, z: number) => number, m?: THREE.Matrix4) {
  let n = g.index ? g.toNonIndexed() : g;
  if (m) n.applyMatrix4(m);
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
  if (!n.attributes.normal) n.computeVertexNormals();
  const uv = n.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uvScale, uv.getY(i) * uvScale);
  const pos = n.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const k = shade(pos.getX(i), pos.getY(i), pos.getZ(i)); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; }
  n.setAttribute('color', new THREE.BufferAttribute(col, 3));
  n.clearGroups(); return n;
}
/** A gothic pointed arch from (x0, y0) up to the springing line, over the apex and down to (x1, y0). */
function arch(p: THREE.Path, x0: number, x1: number, y0: number, spring: number, apex: number, start = true) {
  const xm = (x0 + x1) / 2, rise = apex - spring;
  if (start) p.moveTo(x0, y0);
  p.lineTo(x0, spring); p.quadraticCurveTo(x0, spring + rise * 0.78, xm, apex); p.quadraticCurveTo(x1, spring + rise * 0.78, x1, spring); p.lineTo(x1, y0);
}
/** Normal map from the painting's light and dark (rivets, scratches, seams), computed once at 512 px. */
function normalFrom(im: HTMLImageElement, size = 512, strength = 2.2) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0, size, size);
  const d = x.getImageData(0, 0, size, size), src = d.data, L = new Float32Array(size * size);
  for (let i = 0; i < L.length; i++) L[i] = (src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11) / 255;
  const at = (i: number, j: number) => L[((j + size) % size) * size + ((i + size) % size)];
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const dx = (at(i + 1, j) - at(i - 1, j)) * strength, dy = (at(i, j + 1) - at(i, j - 1)) * strength, k = 1 / Math.hypot(dx, dy, 1), o = (j * size + i) * 4;
    src[o] = (-dx * k * 0.5 + 0.5) * 255; src[o + 1] = (dy * k * 0.5 + 0.5) * 255; src[o + 2] = (k * 0.5 + 0.5) * 255; src[o + 3] = 255;
  }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
}
/** The floor painting's own palette: mean of the floor half and its bright accent (cyan on most depths, warm or pink on some). */
function paletteOf(im: HTMLImageElement | null) {
  const out = { tint: new THREE.Color(1, 1, 1), accent: new THREE.Color(PALETTE.cyan), sky: new THREE.Color(0x8a96b8) };
  if (!im) return out;
  const c = document.createElement('canvas'); c.width = 48; c.height = 60; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0, 48, 60);
  const d = x.getImageData(0, 0, 48, 60).data; let r = 0, g = 0, b = 0, n = 0, ar = 0, ag = 0, ab = 0, an = 0;
  for (let i = 0; i < d.length; i += 4) {
    const R = d[i], G = d[i + 1], B = d[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    if (i / 4 / 48 > 33) { r += R; g += G; b += B; n++; }
    if (mx - mn > 80 && mx > 160) { ar += R; ag += G; ab += B; an++; }
  }
  const m = Math.max(r, g, b) || 1;
  out.tint.setRGB(0.62 + 0.38 * r / m, 0.62 + 0.38 * g / m, 0.62 + 0.38 * b / m, THREE.SRGBColorSpace);
  if (an > 12) { const acc = new THREE.Color().setRGB(ar / an / 255, ag / an / 255, ab / an / 255, THREE.SRGBColorSpace); const hsl = { h: 0, s: 0, l: 0 }; acc.getHSL(hsl); out.accent.lerp(new THREE.Color().setHSL(hsl.h, Math.max(0.8, hsl.s), 0.55), 0.6); } // the rift cyan, pulled toward the floor's own accent
  out.sky.copy(out.tint).multiplyScalar(0.75).lerp(new THREE.Color(0x8a96b8), 0.5);
  return out;
}

// After a context loss the GPU stays off for runs until the browser restores that context (the lost canvas is kept
// here so its 'webglcontextrestored' can still arrive); the next run then builds its room in 3D again.
let lostCanvas: HTMLCanvasElement | null = null;
/** False while a lost WebGL context has not been restored yet. */
export const gpuReady = () => lostCanvas === null;

/** Asks for the room's files and the hero's model early, so a run opens on the finished hall. */
export function warmRoom(hero?: string) { for (const n of RUN_FILES) void fetch(`${RUN_TEX}${n}.webp?v=${RUN_V}`).catch(() => { /* asked for again when needed */ }); if (hero) void loadGlb(hero).catch(() => {}); void fetch('/models/weapons/weapons.json?v=4').catch(() => {}); }
const RUN_TEX = '/tex/run/', RUN_V = 2, RUN_FILES = ['floor_d', 'floor_n', 'wall_d', 'wall_n'];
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
  renderer.setPixelRatio(crisp(3)); const pace = paceGuard(() => { renderer.setPixelRatio(crisp(3)); });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; // p10 r1: less wash, the lights do the work
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; // soft since r182 (PCFSoftShadowMap now falls back to it)
  renderer.setClearColor(0x161a24, 1);

  const [groundIm, floorIm] = await Promise.all([img(o.ground), o.floorArt ? img(o.floorArt).catch(() => null) : Promise.resolve(null)]).catch(() => [null, null] as const);
  // v17: stylized stone from Poly Haven CC0 scans (art-src/weapons/textures.py): grey albedo with the scan's AO, tinted
  // by the material colour, and its normal map (v17b: pebbled poured stone on the deck, plaster and field stone on the walls). Any that fails to load leaves the painted ground in its place.
  const [floorD, floorN, wallDi, wallNi] = await Promise.all(RUN_FILES.map(n => img(`${RUN_TEX}${n}.webp?v=${RUN_V}`).catch(() => null)));
  if (!groundIm) { renderer.dispose(); return null; }
  const pal = paletteOf(floorIm);

  const scene = new THREE.Scene();
  const inkPx = { value: new THREE.Vector2(2 / 390, 2 / 844) }; // p10 r7: the hero's outline width in clip units
  const inkFit = () => { const r = o.stage.getBoundingClientRect(); inkPx.value.set(2 / Math.max(1, r.width), 2 / Math.max(1, r.height)); }; inkFit();
  const foeKitP = new URLSearchParams(location.search).has('flatfoes') ? Promise.resolve(null) : loadFoes(inkPx), lootKitP = loadFoes(inkPx, 'loot');
  const { WW, WH, top: FB } = o;
  const zF = Z(FB), zN = Z(WH - 30), xL = X(34), xR = X(WW - 34);
  const gx0 = X(o.door.x - o.door.w / 2), gx1 = X(o.door.x + o.door.w / 2);
  // ---------- light ----------
  // v15b: a light room, as in the genre: a warm key that casts soft shadows toward the camera, a cool sky fill so dark
  // armour still reads, a soft cool fill from the front right and a little image-based light for the metal.
  const hemi = new THREE.HemisphereLight(pal.sky.clone().lerp(new THREE.Color(0xc4d2f0), 0.5), 0x4a3e32, 1.3); scene.add(hemi); // v15: raised with the exposure drop (1.4 to 1.25) so the room stays bright
  const key = new THREE.DirectionalLight(0xffd9a0, 4.9); // same key colour as the Town's sun
  const mid = new THREE.Vector3(X(WW / 2), 0, Z((FB + WH) / 2));
  key.position.copy(mid).add(new THREE.Vector3(-2.2, 12, -2.5).multiplyScalar(2)); key.target.position.copy(mid);
  key.castShadow = true; const sm = o.phone ? 1536 : 2048; key.shadow.mapSize.set(sm, sm); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 5; key.shadow.blurSamples = 12;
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
  hemi.intensity *= 0.8; key.intensity *= 0.96; // p10 r1: less sky wash, deeper shade
  const rmFlicker = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sconces: { l: THREE.PointLight; ph: number; i0: number }[] = [], braziers: { x: number; y: number; z: number }[] = []; // v35: braziers on the buttresses (roomlife.ts draws bowl and flame)
  for (const gy of [330, 790]) for (const gx of [29, WW - 29]) {
    const x = X(gx), z = Z(gy), l = new THREE.PointLight(0xffa860, 16, 6.5, 1.5); l.position.set(x + (gx < WW / 2 ? 0.45 : -0.45), 1.95, z); braziers.push({ x, y: 1.46, z });
    scene.add(l); sconces.push({ l, ph: sconces.length * 1.7, i0: 16 });
  }
  // a cool shaft from the rose window falls on the middle of the deck
  const shaft = new THREE.SpotLight(0xcfe0ff, 40, 16, 0.42, 0.85, 1.2); shaft.position.set((gx0 + gx1) / 2, 9, zF + 1.2); shaft.target.position.set((gx0 + gx1) / 2, 0, zF + (zN - zF) * 0.48); scene.add(shaft, shaft.target);
  const gateLight = new THREE.PointLight(pal.accent, 0, 6.5, 1.4); gateLight.position.set((gx0 + gx1) / 2, 1.1, zF + 0.7); scene.add(gateLight);
  const pmrem = new THREE.PMREMGenerator(renderer); const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04); scene.environment = envRT.texture; scene.environmentIntensity = 0.35; pmrem.dispose();

  // ---------- materials (shared) ----------
  // v17: the painting's near-black grout is lifted toward the plates (about 30% less contrast), so the floor reads as
  // stone plates and not as a black grid drawn over the room. The normal map still comes from the original.
  const groundLift = (() => { try { const c = document.createElement('canvas'); c.width = groundIm.naturalWidth || groundIm.width; c.height = groundIm.naturalHeight || groundIm.height;
    const x = c.getContext('2d')!; x.drawImage(groundIm, 0, 0); x.globalCompositeOperation = 'lighten'; x.fillStyle = '#4a515e'; x.fillRect(0, 0, c.width, c.height); return c; } catch { return groundIm; } })();
  const tex = new THREE.Texture(groundLift); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); tex.needsUpdate = true;
  const nrm = normalFrom(groundIm);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const runTex = (im: HTMLImageElement | null, srgb: boolean, rep: number) => {
    if (!im) return null; const t = new THREE.Texture(im); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep, rep); t.anisotropy = aniso; t.needsUpdate = true; return t;
  };
  // The floor's slabs show half a tile of slate each (plates are a quarter tile: the stone's grain reads at plate scale);
  // the wall courses are cut a little larger than the scan so a block is about a third of the hero's height.
  const tFloor = runTex(floorD, true, 0.75), tFloorN = runTex(floorN, false, 0.75), tWall = runTex(wallDi, true, 0.9), tWallN = runTex(wallNi, false, 0.9);
  const tStone = runTex(floorD, true, 1), tStoneN = runTex(floorN, false, 1);
  const runTexs = [tFloor, tFloorN, tWall, tWallN, tStone, tStoneN].filter(t => !!t) as THREE.Texture[];
  // Light blue-grey stone plates: the painting's own texture, lifted, so the floor reads as a solid lit surface.
  // v17: slate slabs (#8e96a8 family) on the deck, gunmetal plaster (#3a4252 lifted) on the walls; the depth's own tint
  // still leans both a little. v17b: the colours carry extra red and blue to cancel the warm key and teal sky, so the
  // lit deck reads slate and not teal.
  const floorCol = tFloor ? pal.tint.clone().lerp(new THREE.Color(1, 1, 1), 0.94).multiply(new THREE.Color(0x4b5672)).multiply(new THREE.Color(0xd0e0f8)).multiplyScalar(0.86) /* v40: darker than any figure on it; v35: cool slate, so the braziers' pools and the figures carry the warmth */ /* v20 r5: deck toward gunmetal, so the fighters are the brightest values */ : pal.tint.clone().multiply(new THREE.Color(0xb4c0d8)).multiplyScalar(1.1);
  const wallCol = tWall ? pal.tint.clone().lerp(new THREE.Color(1, 1, 1), 0.94).multiply(new THREE.Color(0x50567e)) : pal.tint.clone().multiply(new THREE.Color(0x9aa4ba)).multiplyScalar(1.1);
  const mFloor = new THREE.MeshStandardMaterial({ map: tFloor ?? tex, normalMap: tFloorN ?? nrm, normalScale: new THREE.Vector2(1.1, 1.1).multiplyScalar(tFloorN ? 0.8 : 1), color: floorCol, roughness: tFloor ? 0.7 : 0.55, metalness: tFloor ? 0.05 : 0.15, vertexColors: true });
  const mWall = new THREE.MeshStandardMaterial({ map: tWall ?? tex, normalMap: tWallN ?? nrm, normalScale: new THREE.Vector2(0.8, 0.8).multiplyScalar(tWallN ? 0.9 : 1), color: wallCol, roughness: tWall ? 0.8 : 0.7, metalness: tWall ? 0.05 : 0.15, vertexColors: true });
  // Brass reads as metal only with something to reflect: its own env map at full strength (the scene's is dimmed to 0.35).
  const mBrass = new THREE.MeshStandardMaterial({ color: PALETTE.brass, roughness: 0.35, metalness: 0.8, vertexColors: true, envMap: envRT.texture, envMapIntensity: 1.1 });
  const mRune = new THREE.MeshBasicMaterial({ color: pal.accent.clone().multiplyScalar(1.6), toneMapped: false });
  const mStone = new THREE.MeshStandardMaterial({ map: tStone ?? tex, normalMap: tStoneN ?? nrm, color: tStone ? pal.tint.clone().lerp(new THREE.Color(1, 1, 1), 0.9).multiply(new THREE.Color(0x5c6284)) : pal.tint.clone().multiply(new THREE.Color(0xc4ccdc)), roughness: tStone ? 0.5 : 0.6, metalness: 0.3, vertexColors: true });
  const mDark = new THREE.MeshStandardMaterial({ color: 0x10131c, roughness: 0.9, metalness: 0 });
  const mGlow = new THREE.MeshStandardMaterial({ color: 0x0a0c12, emissive: pal.accent, emissiveIntensity: 0.1, roughness: 1 });
  const mGateGlow = new THREE.MeshStandardMaterial({ color: 0x05060a, emissive: pal.accent, emissiveIntensity: 0, roughness: 1 });
  const mVoid = new THREE.MeshBasicMaterial({ color: 0x2f3644 });
  // v17: wall caps and copings in gunmetal (a brass strip along their edge), so they don't read as flat cream boxes.
  const mCap = new THREE.MeshStandardMaterial({ color: PALETTE.steel, roughness: 0.42, metalness: 0.7, vertexColors: true, envMap: envRT.texture, envMapIntensity: 0.9 });
  const mats: THREE.Material[] = [mStone, mFloor, mWall, mBrass, mRune, mDark, mGlow, mGateGlow, mVoid, mCap];

  // Light pooled in the middle of the deck, darker toward the walls (baked into vertex colours, no extra lights).
  const cx = X(WW / 2), cz = Z((FB + WH) / 2 + 60);
  const shadeFloor = (x: number, _y: number, z: number) => {
    const pool = 0.64 + 0.46 * Math.exp(-(((x - cx) / 3.1) ** 2 + ((z - cz) / 6.2) ** 2)); // v20 r4: a deeper vignette, the fight is the brightest thing
    const ao = (0.62 + 0.38 * smooth(0, 0.7, x - xL)) * (0.62 + 0.38 * smooth(0, 0.7, xR - x)) * (0.6 + 0.4 * smooth(0, 1.1, z - zF)) * (0.75 + 0.25 * smooth(0, 0.6, zN - z));
    // v17: the bevels between plates are lifted toward the plate tops (about 30% less contrast), so the joints read as
    // joints in the stone and not as a black grid drawn over the floor.
    return pool * ao * (1 + 0.42 * (1 - smooth(0.006, 0.03, _y)));
  };
  // Walls fade to the void as they rise, so the top of a tall phone screen is dark under the HUD.
  // v17: and they sink into shadow outside the room's sides (the broad wall tops beyond the side walls stay quiet).
  const shadeWall = (x: number, y: number) => (0.3 + 0.7 * (1 - smooth(2.2, 7.5, y)) * (0.8 + 0.2 * smooth(0, 0.6, y))) * (1 - 0.88 * smooth(0, 1.4, Math.max(xL - 0.45 - x, x - xR - 0.45)));
  const T = (X(WW - 34) - X(34)) / 2; // one painted tile = four plates; the deck is two tiles wide

  // ---------- floor: plates with bevels and a little height and tilt each ----------
  const floor = new Geo(T, shadeFloor, xL, zF), plate = T / 4, gap = 0.006, bev = 0.035; // v17b: tighter joints (gap 0.012, bevel 0.05 before), so the grid stays quiet
  seed = 11;
  const plates = (x0: number, x1: number, z0: number, z1: number) => {
    for (let z = z0; z < z1 - 0.02; z += plate) for (let x = x0; x < x1 - 0.02; x += plate) {
      const a = x + gap, b = Math.min(x1, x + plate) - gap, c = z + gap, d = Math.min(z1, z + plate) - gap;
      const h = 0.03 + rnd() * 0.05, tx = (rnd() - 0.5) * 0.07, tz = (rnd() - 0.5) * 0.07, mx = (a + b) / 2, mz = (c + d) / 2;
      // its own patch of the stone (a hash of the plate's place, so the heights' random sequence is unchanged)
      const hs = Math.sin(mx * 12.9898 + mz * 78.233) * 43758.5453; floor.du = hs - Math.floor(hs); floor.dv = (hs * 7.31) - Math.floor(hs * 7.31); if (tFloor) floor.mul = 0.8 + 0.28 * ((hs * 3.7) - Math.floor(hs * 3.7));
      const y = (px: number, pz: number) => h + tx * (px - mx) + tz * (pz - mz);
      const ia = a + bev, ib = b - bev, ic = c + bev, id = d - bev, lo = 0.006;
      const T0 = [ia, y(ia, id), id], T1 = [ib, y(ib, id), id], T2 = [ib, y(ib, ic), ic], T3 = [ia, y(ia, ic), ic];
      const O0 = [a, lo, d], O1 = [b, lo, d], O2 = [b, lo, c], O3 = [a, lo, c];
      floor.quad(T0, T1, T2, T3); floor.quad(O0, O1, T1, T0); floor.quad(O1, O2, T2, T1); floor.quad(O2, O3, T3, T2); floor.quad(O3, O0, T0, T3);
    }
  };
  plates(xL, xR, zF, zN); plates(gx0, gx1, Z(-160), zF);
  const floorMesh = new THREE.Mesh(floor.geometry(), mFloor); floorMesh.receiveShadow = true; scene.add(floorMesh);
  const base = new THREE.Mesh(new THREE.PlaneGeometry(X(WW) + 8, Z(WH) + 6).rotateX(-Math.PI / 2).translate(X(WW / 2), 0, Z(WH / 2)), mVoid); scene.add(base);

  // ---------- far wall: one extruded face with the gate cut through it and real recesses ----------
  const wallD = 0.28, Hf = 6.8, XL = -4, XR = X(WW) + 4, bevT = 0.03, wallFront = zF - 0.004;
  const cols = [X(105), X(215), X(WW - 215), X(WW - 105)];
  const shape = new THREE.Shape(); shape.moveTo(XL, 0); shape.lineTo(gx0, 0); arch(shape, gx0, gx1, 0, 2.15, 2.95, false); shape.lineTo(XR, 0); shape.lineTo(XR, Hf); shape.lineTo(XL, Hf); shape.lineTo(XL, 0);
  const lowArch: number[][] = [], highArch: number[][] = [];
  for (const c of [X(-5), ...cols, X(WW + 5)]) { lowArch.push([c - 0.33, c + 0.33, 0.55, 1.85, 2.4]); highArch.push([c - 0.22, c + 0.22, 3.05, 3.75, 4.12]); }
  for (const [a, b, y0, sp, ap] of [...lowArch, ...highArch]) { const hp = new THREE.Path(); arch(hp, a, b, y0, sp, ap); hp.lineTo(a, y0); shape.holes.push(hp); }
  { const rose = new THREE.Path(), m = (gx0 + gx1) / 2; arch(rose, m - 0.42, m + 0.42, 3.25, 4.05, 4.6); rose.lineTo(m - 0.42, 3.25); shape.holes.push(rose); }
  const shadeW = (x: number, y: number) => shadeWall(x, y);
  const wallGeo = conform(new THREE.ExtrudeGeometry(shape, { depth: wallD, bevelEnabled: true, bevelThickness: bevT, bevelSize: bevT, bevelSegments: 1, curveSegments: 10 }), 1 / T, shadeW, new THREE.Matrix4().makeTranslation(0, 0, wallFront - wallD - bevT));
  // Pilasters, a brass string course, plinths and the rune strip where the deck meets the wall.
  const wallBits = new Geo(T, shadeW), brassBits = new Geo(T, shadeW), capBits = new Geo(T, shadeW), runeBits = new Geo(T, () => 1), glowBits = new Geo(T, () => 1), darkBits = new Geo(T, () => 1);
  const pil = [X(48), X(160), X(270), X(WW - 270), X(WW - 160), X(WW - 48)];
  const farBits = new Geo(T, shadeW);
  const farBrass = new Geo(T, shadeW);
  for (const px of pil) { farBits.box(px - 0.12, px + 0.12, 0, Hf, wallFront, wallFront + 0.16); farBits.box(px - 0.17, px + 0.17, 0, 0.38, wallFront, wallFront + 0.22); farBrass.box(px - 0.15, px + 0.15, 2.52, 2.66, wallFront, wallFront + 0.2); farBrass.box(px - 0.19, px + 0.19, 0.38, 0.44, wallFront, wallFront + 0.24); }
  for (const [a, b] of [[XL, gx0 - 0.05], [gx1 + 0.05, XR]]) { farBrass.box(a, b, 2.56, 2.62, wallFront, wallFront + 0.07); farBrass.box(a, b, 0, 0.1, wallFront, wallFront + 0.05); }
  runeBits.box(xL, gx0 - 0.08, 0.004, 0.012, wallFront + 0.05, wallFront + 0.075); runeBits.box(gx1 + 0.08, xR, 0.004, 0.012, wallFront + 0.05, wallFront + 0.075);
  // Recess backs: dark in the low arches with a rune strip, lit glass in the high ones and the rose window.
  const back = wallFront - wallD + 0.02;
  for (const [a, b] of lowArch) { darkBits.box(a - 0.02, b + 0.02, 0.5, 2.45, back - 0.05, back); runeBits.box((a + b) / 2 - 0.025, (a + b) / 2 + 0.025, 1.05, 1.75, back, back + 0.03); }
  for (const [a, b] of highArch) glowBits.box(a - 0.02, b + 0.02, 3.0, 4.15, back - 0.05, back);
  glowBits.box((gx0 + gx1) / 2 - 0.46, (gx0 + gx1) / 2 + 0.46, 3.2, 4.65, back - 0.05, back);
  // Gate jamb trim in brass: a U-shaped band around the opening, standing proud of the wall.
  const trim = new THREE.Shape(); arch(trim, gx0 - 0.1, gx1 + 0.1, 0, 2.15, 3.07); trim.lineTo(gx1, 0); arch(trim, gx1, gx0, 0, 2.15, 2.95, false); trim.lineTo(gx0 - 0.1, 0);
  const gateTrim = conform(new THREE.ExtrudeGeometry(trim, { depth: 0.08, bevelEnabled: false, curveSegments: 10 }), 1 / T, shadeW, new THREE.Matrix4().makeTranslation(0, 0, wallFront));
  // ---------- side walls: battered inner faces, buttresses with rune lamps, brass coping ----------
  const Hs = 1.15, zA = wallFront - wallD, zB = Z(WH) + 0.6;
  for (const side of [-1, 1]) {
    const xi = side < 0 ? xL : xR, xt = side < 0 ? X(10) : X(WW - 10), xo = side < 0 ? XL : XR;
    // Inner face leans back as it rises (a battered wall), so the fixed camera sees it; then the top and the near end.
    if (side < 0) { wallBits.quad([xi, 0, zB], [xi, 0, zA], [xt, Hs, zA], [xt, Hs, zB]); wallBits.quad([xo, 0, zB], [xi, 0, zB], [xt, Hs, zB], [xo, Hs, zB]); }
    else { wallBits.quad([xt, Hs, zB], [xt, Hs, zA], [xi, 0, zA], [xi, 0, zB]); wallBits.quad([xi, 0, zB], [xo, 0, zB], [xo, Hs, zB], [xt, Hs, zB]); }
    // The broad top out to the room's edge, in strips so its vertex shade can sink into shadow away from the room.
    { const lo = Math.min(xo, xt), hi = Math.max(xo, xt), n = 8; for (let k = 0; k < n; k++) { const a = lo + (hi - lo) * k / n, b = lo + (hi - lo) * (k + 1) / n; wallBits.quad([a, Hs, zB], [b, Hs, zB], [b, Hs, zA], [a, Hs, zA]); } }
    capBits.box(xt - 0.07, xt + 0.07, Hs - 0.02, Hs + 0.05, zA, zB - 0.02);
    brassBits.box(xt - side * 0.07 - 0.012, xt - side * 0.07 + 0.012, Hs - 0.03, Hs + 0.035, zA, zB - 0.02); // the brass edge on the room side
    for (const gy of [330, 560, 790, 1020]) {
      const z = Z(gy), bx = side < 0 ? [X(4), X(54)] : [X(WW - 54), X(WW - 4)];
      wallBits.box(bx[0], bx[1], 0, Hs + 0.22, z - 0.14, z + 0.14);
      capBits.box(bx[0] - 0.03, bx[1] + 0.03, Hs + 0.24, Hs + 0.32, z - 0.17, z + 0.17);
      brassBits.box(bx[0] - 0.035, bx[1] + 0.035, Hs + 0.215, Hs + 0.245, z - 0.175, z + 0.175); // brass strip under the cap
      brassBits.box(bx[0] - 0.02, bx[1] + 0.02, 0, 0.08, z - 0.16, z + 0.16);
      const lx = (bx[0] + bx[1]) / 2; runeBits.box(lx - 0.05, lx + 0.05, 0.45, 0.78, z + 0.14, z + 0.155);
    }
  }
  // ---------- near ledge, passage behind the gate ----------
  wallBits.box(XL, XR, 0, 0.38, zN, Z(WH) + 2.5); capBits.box(XL, XR, 0.37, 0.42, zN - 0.02, zN + 0.3); brassBits.box(XL, XR, 0.355, 0.385, zN - 0.035, zN - 0.005);
  darkBits.box(gx0 - 0.3, gx1 + 0.3, 0, 3.2, Z(-170) - 0.1, Z(-170));
  const passageGlow = new Geo(T, () => 1); passageGlow.box(gx0, gx1, 0, 2.95, Z(-168), Z(-166));
  const merged = (parts: THREE.BufferGeometry[], m: THREE.Material, cast = true, recv = true) => { const g = mergeGeometries(parts, false)!; const mesh = new THREE.Mesh(g, m); mesh.castShadow = cast; mesh.receiveShadow = recv; scene.add(mesh); parts.forEach(p => p !== g && p.dispose()); return mesh; };
  merged([wallGeo, farBits.geometry()], mWall, false); // the tall far wall would shade half the deck; it only receives
  merged([wallBits.geometry()], mWall);
  merged([brassBits.geometry()], mBrass);
  merged([capBits.geometry()], mCap);
  merged([farBrass.geometry(), gateTrim], mBrass, false);
  // The far wall only shades the deck at its foot: an unseen low slab casts that band, so the tall face never darkens half the room.
  { const sh = new THREE.Mesh(new THREE.BoxGeometry(XR - XL, 1.3, 0.3).translate((XL + XR) / 2, 0.65, wallFront - 0.2), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); sh.castShadow = true; scene.add(sh); mats.push(sh.material as THREE.Material); }
  merged([runeBits.geometry()], mRune, false, false);
  merged([darkBits.geometry()], mDark, false, true);
  merged([glowBits.geometry()], mGlow, false, false);
  merged([passageGlow.geometry()], mGateGlow, false, false);
  // The gate's bars: four iron rods that lift into the arch when the room is clear.
  const bars = new THREE.Group(), barGeo = new THREE.BoxGeometry(0.055, 2.9, 0.055).translate(0, 1.45, 0), mBar = new THREE.MeshStandardMaterial({ color: 0x8a7440, roughness: 0.45, metalness: 0.8 }); mats.push(mBar);
  for (let i = 1; i < 5; i++) { const b = new THREE.Mesh(barGeo, mBar); b.position.set(gx0 + (gx1 - gx0) * i / 5, 0, wallFront - 0.2); bars.add(b); }
  scene.add(bars);
  let gone3 = false;
  const auras = auras3d(scene);
  let pows: Powers3D | null = null, powKit: Awaited<typeof lootKitP> = null;
  void loadFoes(inkPx, 'powers').then(k => { if (!k) return; if (gone3) { k.dispose(); return; } powKit = k; pows = powers3d(scene, k); }).catch(() => { /* the 2D rings stay */ });
  let loot: Loot3D | null = null, door: ReturnType<typeof hallDoor> | null = null, lootKit: Awaited<typeof lootKitP> = null;
  void lootKitP.then(k => { if (!k) return; if (gone3) { k.dispose(); return; } lootKit = k; loot = loot3d(scene, k); door = hallDoor(scene, k, (gx0 + gx1) / 2, wallFront - 0.36, pal.accent); bars.visible = false; });

  // ---------- props ----------
  // Cover blocks and pylons are geometry (instanced, a few draw calls for the whole room); crystals and the forge spirit
  // are upright cut-outs of their painted art.
  const shadeProp = (_x: number, y: number) => 0.55 + 0.45 * smooth(0, 0.5, y);
  const blockStone = new Geo(T, shadeProp), blockBrass = new Geo(T, shadeProp);
  { const w = 0.3, d0 = -Z(22), d1 = Z(10), h = 0.52, c = 0.05; // footprint of a 60 px block, 32 px deep on screen
    blockStone.quad([-w + c, h, d1 - c], [w - c, h, d1 - c], [w - c, h, d0 + c], [-w + c, h, d0 + c]);
    blockStone.quad([-w, h - c, d1], [w, h - c, d1], [w - c, h, d1 - c], [-w + c, h, d1 - c]); blockStone.quad([w, h - c, d1], [w, h - c, d0], [w - c, h, d0 + c], [w - c, h, d1 - c]);
    blockStone.quad([-w, h - c, d0], [-w, h - c, d1], [-w + c, h, d1 - c], [-w + c, h, d0 + c]); blockStone.quad([w, h - c, d0], [-w, h - c, d0], [-w + c, h, d0 + c], [w - c, h, d0 + c]);
    blockStone.box(-w, w, 0, h - c, d0, d1, true);
    blockBrass.box(-w - 0.01, w + 0.01, 0.3, 0.36, d0 - 0.01, d1 + 0.012, true); }
  const pyl = { stone: [] as THREE.BufferGeometry[], brass: [] as THREE.BufferGeometry[], rune: [] as THREE.BufferGeometry[] };
  { const cyl = (r0: number, r1: number, h: number, y: number, n = 8) => new THREE.CylinderGeometry(r1, r0, h, n, 1).translate(0, y + h / 2, 0).rotateY(Math.PI / 8);
    pyl.stone.push(conform(cyl(0.46, 0.42, 0.24, 0), 1, shadeProp), conform(cyl(0.3, 0.27, 1.08, 0.3), 1, shadeProp), conform(cyl(0.36, 0.4, 0.16, 1.44), 1, shadeProp));
    pyl.brass.push(conform(cyl(0.44, 0.44, 0.06, 0.24), 1, shadeProp), conform(cyl(0.33, 0.33, 0.06, 1.38), 1, shadeProp), conform(cyl(0.2, 0.06, 0.22, 1.6, 6), 1, shadeProp));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; pyl.rune.push(conform(new THREE.BoxGeometry(0.06, 0.62, 0.02).translate(0, 0.95, 0.285).rotateY(a), 1, () => 1)); } }
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, cast = true) => { const im = new THREE.InstancedMesh(g, m, n); im.count = 0; im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; };
  const MAXP = 16;
  const iBlock = inst(blockStone.geometry(), mStone, MAXP), iBlockB = inst(blockBrass.geometry(), mBrass, MAXP);
  const iPyl = inst(mergeGeometries(pyl.stone)!, mStone, MAXP), iPylB = inst(mergeGeometries(pyl.brass)!, mBrass, MAXP), iPylR = inst(mergeGeometries(pyl.rune)!, mRune, MAXP, false);
  // Cut-outs: a unit quad standing on y = 0 whose normal leans toward the camera, so painted art takes the key light.
  const quadGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  { const n = quadGeo.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, S, C); }
  const muted = new Map<number, { tex: THREE.Texture; foot: number; ar: number }>();
  const cutTex = (im: HTMLImageElement, sat: number, bri: number) => {
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data; let foot = 0;
    for (let i = 0; i < p.length; i += 4) { const l = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; for (let k = 0; k < 3; k++) p[i + k] = Math.min(255, (l + (p[i + k] - l) * sat) * bri); if (p[i + 3] > 128) foot = Math.max(foot, Math.floor(i / 4 / c.width)); }
    x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return { tex: t, foot: (foot + 1) / c.height, ar: c.height / c.width };
  };
  const propMats = new Map<number, THREE.MeshLambertMaterial>();
  const cutouts: THREE.Mesh[] = [];
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1);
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

  const lifeAcc = pal.accent.clone(); let roomN = 0, gateRun = 0, gateLit = 0;
  const life = roomLife({ scene, floor: mFloor, accent: lifeAcc, still: rmFlicker, deck: { x0: xL, x1: xR, z0: zF, z1: zN }, gate: { x0: gx0, x1: gx1, z: wallFront - 0.16, spring: 2.15, top: 2.95 }, braziers,
    banners: [X(215), X(WW - 215)].map(x => ({ x, y: 2.56, z: wallFront + 0.09 })) });
  function setRoom(list: PropLike[], opt: { chest: boolean; heroCap: number; hall?: boolean }) {
    let nb = 0, np = 0;
    life.room(list.reduce((a, q) => a + q.x * 13 + q.y * 7, 17 + ++roomN * 977), opt.hall ?? false);
    for (const c of cutouts) c.visible = false;
    let ci = 0;
    for (const q of list) {
      if (q.art < 0) { if (nb >= MAXP) continue; m4.compose(v3.set(X(q.x), 0, Z(q.y)), q4.identity(), s3.set(0.62, 0.62, 0.62)); iBlock.setMatrixAt(nb, m4); iBlockB.setMatrixAt(nb, m4); nb++; continue; }
      if (q.art === 0) { if (np >= MAXP) continue; q4.setFromAxisAngle(v3.set(0, 1, 0), (q.x * 7 + q.y) % 1.2); m4.compose(v3.set(X(q.x), 0, Z(q.y + 4)), q4, s3.set(0.62, 0.62, 0.62)); iPyl.setMatrixAt(np, m4); iPylB.setMatrixAt(np, m4); iPylR.setMatrixAt(np, m4); np++; continue; }
      if (q.art === 4 && foeKit?.has(20)) continue; // v35: the forge spirit is a figure (npc)
      const im = o.props[q.art]; if (!im || !im.naturalWidth) continue;
      let mt = propMats.get(q.art); let info = muted.get(q.art);
      if (!info) { info = cutTex(im, 0.62, 0.92); muted.set(q.art, info); }
      if (!mt) { mt = new THREE.MeshLambertMaterial({ map: info.tex, alphaTest: 0.5 }); propMats.set(q.art, mt); mats.push(mt); }
      let mesh = cutouts[ci]; if (!mesh) { mesh = new THREE.Mesh(quadGeo, mt); mesh.castShadow = true; scene.add(mesh); cutouts[ci] = mesh; }
      mesh.material = mt; mesh.visible = true; ci++;
      let w = q.r * 2.6 * q.s, hh = w * info.ar; if (hh > opt.heroCap) { w *= opt.heroCap / hh; hh = opt.heroCap; }
      // As in the 2D layer: the art's foot stands a little below the prop's centre.
      const footY = q.y + q.r * 0.35 - hh * (1 - info.foot);
      mesh.scale.set(w / U, H(hh), 1); mesh.position.set(X(q.x), 0.03 - H(hh) * (1 - info.foot), Z(footY));
    }
    for (const m of [iBlock, iBlockB]) { m.count = nb; m.instanceMatrix.needsUpdate = true; }
    for (const m of [iPyl, iPylB, iPylR]) { m.count = np; m.instanceMatrix.needsUpdate = true; }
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
      void main(){ float a;
        if (uShape < 0.5) { float d = length(vUv * 2.0 - 1.0); if (d > 1.0) discard; a = max(uFill, step(1.0 - uEdge.x, d) * uLine); if (d < uK) a = max(a, uProg); }
        else { vec2 e = step(uEdge, vUv) * step(uEdge, 1.0 - vUv); a = mix(uLine, uFill, e.x * e.y); if (vUv.x < uK) a = max(a, uProg); }
        if (a <= 0.0) discard; gl_FragColor = vec4(uCol, a);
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
  const heroRing = newDecal(); { const u = (heroRing.material as THREE.ShaderMaterial).uniforms; u.uCol.value.set('#3fe6ff'); u.uFill.value = 0.16; u.uProg.value = 0; u.uLine.value = 0.95; u.uEdge.value.set(0.11, 0); mats.push(heroRing.material as THREE.ShaderMaterial); }
  // Contact shadows: one soft dark disc under each figure's feet, all in one instanced draw, so every figure stands on the
  // plates even where its cast shadow is soft or falls behind it.
  const MAXB = 96, blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const blobMat = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; varying float vA; void main(){ vUv = uv; vA = instanceColor.r; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; varying float vA; void main(){ float d = length(vUv * 2.0 - 1.0); float a = (1.0 - smoothstep(0.15, 1.0, d)) * vA; if (a <= 0.003) discard; gl_FragColor = vec4(0.02, 0.025, 0.05, a); }',
    transparent: true, depthWrite: false, toneMapped: false });
  const blobs = new THREE.InstancedMesh(blobGeo, blobMat, MAXB); blobs.count = 0; blobs.frustumCulled = false; blobs.renderOrder = 0;
  blobs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 3), 3); scene.add(blobs); mats.push(blobMat);
  let nBlob = 0; const bCol = new THREE.Color();
  const blob = (x: number, z: number, rx: number, a: number) => {
    if (nBlob >= MAXB || a <= 0.01) return;
    m4.makeScale(rx * 2, 1, rx * 1.1); m4.setPosition(x, DEC_H - 0.01, z + decZ); blobs.setMatrixAt(nBlob, m4); blobs.setColorAt(nBlob, bCol.setScalar(a)); nBlob++;
  };
  // v35: the jointed figures. Until they arrive (or if they fail) the painted cut-outs stand in.
  const foeKit = await Promise.race([foeKitP, new Promise<null>(r => setTimeout(() => r(null), 2500))]); const figRecs = new Map<object, { f: FoeFig; ring: THREE.Mesh; ringMat: THREE.ShaderMaterial; star: THREE.Sprite; stamp: number; yaw: number; col: string }>(), freeFigs: { f: FoeFig; ring: THREE.Mesh; ringMat: THREE.ShaderMaterial; star: THREE.Sprite; stamp: number; yaw: number; col: string }[] = [];
  /** Size of each figure for a footprint radius of one world unit. */
  const FIG_K: Record<number, number> = { 0: 7.6, 1: 7.4, 2: 5.6, 3: 6.6, 4: 6.0, 5: 6.4, 6: 6.4, 8: 5.2, 9: 7.4, 10: 5.9, 11: 5.5, 12: 6.4, 13: 5.6, 14: 5.4, 15: 4.5, 16: 4.7, 17: 5.4, 30: 6.0, 31: 6.7, 32: 6.6, 33: 6.2, 34: 5.6, 35: 6.4, 36: 6.0, 37: 6.3 };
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
    if (p.ring) { r.ring.visible = true; const u = r.ringMat.uniforms; u.uCol.value.set(p.ring); u.uShape.value = 0; u.uFill.value = 0; u.uProg.value = 0; u.uLine.value = 0.75; u.uK.value = 0; u.uEdge.value.set(3 / p.ringRx, 0); placeDecal(r.ring, g.x - p.ringRx, g.y, p.ringRx * 2, 0, 0, p.ringRy * 2); } else r.ring.visible = false;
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
    if (p.ring) { r.ring.visible = true; const u = r.ringMat.uniforms; u.uCol.value.set(p.ring); u.uShape.value = 0; u.uFill.value = 0; u.uProg.value = 0; u.uLine.value = 0.9; u.uK.value = 0; u.uEdge.value.set(3 / p.ringRx, 0);
      placeDecal(r.ring, p.x - p.ringRx, p.ringY, p.ringRx * 2, 0, 0, p.ringRy * 2); } else r.ring.visible = false;
  }
  const tells: THREE.Mesh[] = []; let nTell = 0;
  function tell(shape: 0 | 1, x: number, y: number, a: number, len: number, wid: number, k: number, col: string) {
    let m = tells[nTell]; if (!m) { m = newDecal(); m.renderOrder = 5.5; /* over the light of the hero's powers: a warning is never hidden */ tells[nTell] = m; } nTell++;
    m.visible = true; const u = (m.material as THREE.ShaderMaterial).uniforms;
    u.uCol.value.set(col); u.uShape.value = shape; u.uK.value = k; u.uFill.value = 0.14; u.uProg.value = 0.34; u.uLine.value = 0.9;
    if (shape === 0) { u.uEdge.value.set(3 / len, 0); placeDecal(m, x - len, y, len * 2, 0, 0, wid * 2); }
    else { u.uEdge.value.set(3 / len, 3 / wid); const ca = Math.cos(a), sa = Math.sin(a); placeDecal(m, x, y, ca * len, sa * len, -sa * wid, ca * wid); }
  }

  // ---------- v16: bridge rooms and decade themes ----------
  // A bridge room covers the floor on both sides with the void (flat ink, one draw each) edged with a rune strip.
  // v17 round 3: the void has depth (a faint gunmetal haze at the bridge's lip fading to ink), and the lip is a brass
  // trim, not the decade's neon rune colour.
  const voidTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 4; const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, '#07080d'); g.addColorStop(0.55, '#0b0d14'); g.addColorStop(0.86, '#1a1f2b'); g.addColorStop(1, '#2a3140'); x.fillStyle = g; x.fillRect(0, 0, 64, 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const voidTexR = voidTex.clone(); voidTexR.repeat.x = -1; voidTexR.offset.x = 1; voidTexR.wrapS = THREE.RepeatWrapping; voidTexR.needsUpdate = true; runTexs.push(voidTex, voidTexR);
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
  const look0 = { floor: mFloor.color.clone(), wall: mWall.color.clone(), stone: mStone.color.clone(), accent: pal.accent.clone(), key: key.color.clone(), hemi: hemi.intensity, keyI: key.intensity, exp: renderer.toneMappingExposure };
  const THEMES: { tint: number; accent: number | null; key: number; light: number }[] = [
    { tint: 0xffffff, accent: 0x3fe6ff, key: 0xffd6a8, light: 1 }, // v18: rune light is always a world colour (cyan, ember, violet)
    { tint: 0xc4d4b2, accent: 0x3fe6ff, key: 0xf4e8c8, light: 0.96 }, // v18: moss stone, cyan runes (no lime slits)
    { tint: 0xead2a8, accent: 0xffb35a, key: 0xffc890, light: 0.96 },
    { tint: 0xc6b8ea, accent: 0x9b5cff, key: 0xe6d2ff, light: 0.9 },
    { tint: 0x9098b0, accent: 0x3fe6ff, key: 0xd4dcff, light: 0.72 },
  ];
  const tc = new THREE.Color();
  function theme(decade: number, dark: boolean) {
    const th = THEMES[Math.max(0, Math.min(THEMES.length - 1, decade))];
    tc.set(th.tint); mFloor.color.copy(look0.floor).multiply(tc); mWall.color.copy(look0.wall).multiply(tc); mStone.color.copy(look0.stone).multiply(tc);
    const acc = th.accent === null ? look0.accent : tc.set(th.accent).clone();
    mRune.color.copy(acc).multiplyScalar(0.95); mGlow.emissive.copy(acc); mGateGlow.emissive.copy(acc); rim.color.copy(acc).lerp(new THREE.Color(0x2bd4c8), 0.5); lifeAcc.copy(acc);
    key.color.set(th.key); key.intensity = look0.keyI * th.light * (dark ? 0.45 : 1); hemi.intensity = look0.hemi * th.light * (dark ? 0.4 : 1);
    renderer.toneMappingExposure = look0.exp * (dark ? 0.8 : 1);
  }

  // ---------- the hero ----------
  // Height of the hero's body in game px. v17: the body alone is measured now (the held weapon used to count, which
  // shrank heroes with tall weapons to ~7% of a phone screen); 140 with the closer phone camera puts the hero at about
  // an eighth of the screen's height, as in the genre, about one common foe and a half tall.
  const HERO_PX = 124 * 0.5; // v26: BODY (rift.ts), the room reads with volume // v18: a touch smaller, so the hero and bow leave room around the dash button on phones
  let actor: HeroActor | null = null;
  const heroHold = new THREE.Group(); scene.add(heroHold);
  const heroEmissive: { m: THREE.MeshStandardMaterial; e: THREE.Color }[] = [];
  // v18: the hero's own light rig, so dark armour reads on any floor: a cool fill from the camera side and a warm ember
  // rim from behind, both short-range and following the hero (they also lift the floor right around the hero a little).
  const heroFill = new THREE.PointLight(0xfff1dc, 3.0, 2.6, 2), heroRim = new THREE.PointLight(0xffd27a, 5.0, 2.4, 2); // p10 r3: the hero is the brightest figure
  scene.add(heroFill, heroRim);
  if (o.heroModel) actor = await Promise.race([heroActor(o.heroModel, 2, undefined, { run: true }), new Promise<null>(r => setTimeout(() => r(null), 8000))]).catch(() => null);
  /** Dresses a rigged hero for the run: its size on screen, the x-ray silhouette, the ink outline and the warm rim. */
  const dress = (actor: HeroActor, heroHold: THREE.Group, px: number, glow: typeof heroEmissive) => {
    heroHold.add(actor.root); actor.root.updateMatrixWorld(true);
    // The body alone sets the size (v17: the held weapon, a child of the root, would make heroes with tall weapons small).
    // v17 round 3: measured from the triangles still drawn (bodyBox), so a stowed tower shield doesn't shrink the warden.
    const box = bodyBox(actor.model, heroHold, c => !!c.userData.ol || !!c.userData.prop), hgt = Math.max(0.1, box.max.y - box.min.y);
    heroHold.scale.setScalar(H(px) / hgt);
    // Readable among everything: a cool rim light, and where a wall or prop hides the hero a flat cyan silhouette
    // drawn through it (depth test reversed, drawn before the hero writes its own depth, stencil so it blends once).
    const xray = new THREE.MeshBasicMaterial({ color: 0x7ff0ff, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, opacity: 0.5, depthWrite: false, depthFunc: THREE.GreaterDepth,
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, toneMapped: false });
    mats.push(xray);
    // p10 r7: a 2 px ink outline round the hero (an inverted hull pushed out in screen space), so he reads on the deck
    const ink = new THREE.MeshBasicMaterial({ color: 0x0b0f14, side: THREE.BackSide, toneMapped: false });
    ink.onBeforeCompile = sh => { sh.uniforms.uInk = inkPx; sh.vertexShader = 'uniform vec2 uInk;\n' + sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n#ifdef USE_SKINNING\n vec4 nC = projectionMatrix * modelViewMatrix * vec4(objectNormal, 0.0); if (length(nC.xy) > 0.0) gl_Position.xy += normalize(nC.xy) * uInk * 1.2 * gl_Position.w;\n#endif'); };
    ink.customProgramCacheKey = () => 'hero-ink'; mats.push(ink);
    const skinned: THREE.SkinnedMesh[] = []; actor.root.traverse(c => { const s = c as THREE.SkinnedMesh; if (s.isSkinnedMesh || (c as THREE.Mesh).isMesh) skinned.push(s); });
    for (const s of skinned) {
      if (s.userData.fx) continue; // a weapon's muzzle flash: no shadow, no x-ray
      s.castShadow = true; s.receiveShadow = false; s.frustumCulled = false; s.renderOrder = 6;
      for (const m of ([] as THREE.Material[]).concat(s.material)) { const sm2 = m as THREE.MeshStandardMaterial; if (sm2.isMeshStandardMaterial && !glow.some(q => q.m === sm2)) { glow.push({ m: sm2, e: sm2.emissive.clone() }); sm2.envMapIntensity = 1.4;
        // the pair's weapons share the kit's materials: each is patched once
        if (sm2.userData.heroRim) continue; sm2.userData.heroRim = true;
        // p10 r10: a warm fresnel rim, so the hero's silhouette catches light on the stone deck
        const prev = sm2.onBeforeCompile.bind(sm2), prevKey = sm2.customProgramCacheKey.bind(sm2);
        sm2.onBeforeCompile = (sh, rr) => { prev(sh, rr); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\tfloat hf = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); vec3 hc = diffuseColor.rgb; hc = max(vec3(0.0), mix(vec3(dot(hc, vec3(.333))), hc, 1.6)); float hg = dot(hc, vec3(.333)), hs = max(hc.r, max(hc.g, hc.b)) - min(hc.r, min(hc.g, hc.b)); hc = mix(hc, vec3(1.5, 0.95, 0.46) * hg, 0.8 * (1.0 - smoothstep(0.06, 0.28, hs))); diffuseColor.rgb = hc; /* v40: bare steel takes the bronze of the painted heroes, coloured parts keep their colour */ totalEmissiveRadiance += hc * 0.95 + vec3(1.0, 0.82, 0.48) * 0.8 * pow(hf, 3.0);'); };
        sm2.customProgramCacheKey = () => prevKey() + '|hero-rim'; sm2.needsUpdate = true; } }
      if (!s.isSkinnedMesh) continue;
      for (const [mat, order] of [[xray, 5], [ink, 6]] as [THREE.Material, number][]) {
        const c = new THREE.SkinnedMesh(s.geometry, mat); c.bind(s.skeleton, s.bindMatrix); c.bindMode = s.bindMode;
        c.position.copy(s.position); c.quaternion.copy(s.quaternion); c.scale.copy(s.scale); c.renderOrder = order; c.frustumCulled = false; s.parent!.add(c);
      }
    }
  };
  if (actor) dress(actor, heroHold, HERO_PX, heroEmissive);
  else {
    // No model: the painted hero stands as a cut-out, so it still casts a real shadow.
    const info = cutTex(o.heroArt, 1, 1); const mt = new THREE.MeshLambertMaterial({ map: info.tex, alphaTest: 0.5 }); mats.push(mt);
    const m = new THREE.Mesh(quadGeo, mt); m.castShadow = true; const hh = 118 * FOE_K * 0.5; m.scale.set(hh / info.ar / U, H(hh), 1); m.position.y = -H(hh) * (1 - info.foot); m.renderOrder = 6; heroHold.add(m);
  }
  // v36: the partner, a second hero who fights beside the first. Loads after the room opens, so it never holds up the start.
  let mate: HeroActor | null = null; const mateHold = new THREE.Group(); mateHold.visible = false; scene.add(mateHold);
  const mateRing = newDecal(); { const u = (mateRing.material as THREE.ShaderMaterial).uniforms; u.uCol.value.set('#ff4f7d'); u.uFill.value = 0.16; u.uProg.value = 0; u.uLine.value = 0.8; u.uEdge.value.set(0.09, 0); mats.push(mateRing.material as THREE.ShaderMaterial); }
  mateRing.visible = false;
  if (o.mateModel) heroActor(o.mateModel, 2, undefined, { run: true }).then(a => { if (!a) return; if (disposed) { a.dispose(); return; } dress(a, mateHold, HERO_PX * 0.94, []); mate = a; }).catch(() => { /* the partner stays a picture */ });
  await Promise.race([chestReady, new Promise(r => setTimeout(r, 3000))]);
  const heroPx = actor ? HERO_PX + 5 : 118 * FOE_K * 0.5; // the top of the head sits a little above the body's height on screen (seen from above)

  // ---------- frame ----------
  // A narrow perspective camera pitched like the painted field. Its distance is set by the stage's shape: on a phone the
  // room's full width fills the screen at the focus, on wide screens a fixed depth of the room does. Along the room it
  // follows the hero, clamped so it never looks past the near ledge or drops the far wall under the HUD.
  const FOV = 30, PITCH = 54 * Math.PI / 180, SP = Math.sin(PITCH), CP = Math.cos(PITCH), TF = Math.tan(FOV / 2 * Math.PI / 180);
  const camera = new THREE.PerspectiveCamera(FOV, o.W / o.H, 1, 160);
  setTimeout(() => { if (!gone3) for (const m of auras.warm()) renderer.compile(m, camera, scene); }, 600);
  camera.rotation.set(-PITCH, 0, 0); scene.add(camera);
  // v17 round 3: a vignette to ink (#141824, 35% in the corners) on a quad in front of the lens, drawn last, so the eye
  // goes to the middle of the room; the 2D layer (health bars, numbers) stays above it.
  const vigTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 30, 64, 64, 92);
    g.addColorStop(0, 'rgba(20,24,36,0)'); g.addColorStop(0.55, 'rgba(20,24,36,.16)'); g.addColorStop(1, 'rgba(20,24,36,.5)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const mVig = new THREE.MeshBasicMaterial({ map: vigTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }); mats.push(mVig); runTexs.push(vigTex);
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
  const resize = () => { const r = o.stage.getBoundingClientRect(); const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height)); if (w !== w0 || h !== h0) { w0 = w; h0 = h; renderer.setSize(w, h, false); fitAt = -1; inkFit(); } };
  const ro = new ResizeObserver(resize); ro.observe(o.stage); resize();
  fit(); fz = zHi; placeCam();
  const pv = new THREE.Matrix4(); let pvE = pv.elements; const handV = new THREE.Vector3();
  let ms = 0, flashOn = false;
  // A foe not posed since the last frame (dead, or off screen) goes back to the pool.
  const release = (r: FoeRec, k: object) => { if (r.stamp === frame - 1) return; r.g.visible = false; r.ring.visible = false; r.star.visible = false; foeRecs.delete(k); freeRecs.push(r); };
  const api: Room3D = {
    canvas, heroPx, foeK: FOE_K, hasFig: art => !!foeKit?.has(art), figTop: (art, r) => { const f = foeKit?.top(art) ?? 1; return heightPx(figScale(art, r) * f); }, hasModel: !!actor, get hasChest() { return chest !== null; },
    setRoom, foe, tell, theme, bridge,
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
      heroHold.position.set(X(x), 0.045, Z(y)); heroFill.position.set(X(x) - 0.3, 1.5, Z(y) + 1.1); heroRim.position.set(X(x) + 0.5, 1.3, Z(y) - 0.9); blob(X(x), Z(y), H(HERO_PX) * 0.24, 0.85); placeDecal(heroRing, x - 29, y, 58, 0, 0, 48);
      if (flash !== flashOn) { flashOn = flash; for (const h of heroEmissive) { if (flash) h.m.emissive.setRGB(0.16, 0.06, 0.01); else h.m.emissive.copy(h.e); } }
      // The game's directions live on the screen; on the floor a step down the screen is 1 / sin(TILT) longer.
      // The ground speed goes to the actor in its own units, so the gait clip runs at the speed its feet move.
      if (actor) return actor.step(dt, moving, Math.atan2(dx, dy / S), attack, pace, Math.hypot(vx / U, vy / (U * S)) / heroHold.scale.x, ax === undefined || ay === undefined ? undefined : Math.atan2(ax, ay / S));
      if (Math.abs(dx) > 0.2) heroHold.scale.x = dx < 0 ? -1 : 1;
      return false;
    },
    get hasMate() { return !!mate; },
    mateOut() { mateHold.visible = mateRing.visible = false; },
    get mateStrike() { return mate?.strikeAt ?? 0.14; },
    mateHand(out, i = 0) {
      if (!mate) return false;
      mate.hand(handV, i); out.x = handV.x * U; out.y = handV.z * U * S; out.h = Math.max(20, heightPx(handV.y - 0.045)); return true;
    },
    mate(x, y, dx, dy, moving, attack, pace, dt, vx, vy, ax, ay) {
      if (!mate) return false;
      mateHold.visible = mateRing.visible = true; mateHold.position.set(X(x), 0.045, Z(y)); blob(X(x), Z(y), H(HERO_PX) * 0.24, 0.8); placeDecal(mateRing, x - 25, y, 50, 0, 0, 42);
      return mate.step(dt, moving, Math.atan2(dx, dy / S), attack, pace, Math.hypot(vx / U, vy / (U * S)) / mateHold.scale.x, Math.atan2(ax, ay / S));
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
    gate(down, lit, open, run) { gateRun = run; gateLit = lit; door?.set(1 - down); bars.position.y = (1 - down) * 2.75; bars.visible = !door && down > 0.02; mGateGlow.emissiveIntensity = open ? 0.2 + 0.5 * lit : 0; gateLight.intensity = open ? 2.5 + 6 * lit : 0.8; },
    get hasLoot() { return !!loot; },
    glow(kind, hue, x, y, r, h, a, t, o) { const up = o?.up === undefined ? undefined : 0.05 + H(o.up);
      auras.add(kind, { x: X(x), z: Z(y), rx: r / U, rz: r / (U * S), h: H(h), hue, a, t, k: o?.k, n: o?.n, y: up, x2: o?.x2 === undefined ? undefined : X(o.x2), z2: o?.y2 === undefined ? undefined : Z(o.y2), y2: o?.up2 === undefined ? undefined : 0.05 + H(o.up2) }); },
    get hasPow() { return !!pows; },
    pow(kind, hue, x, y, h, size, yaw, pitch = 0, roll = 0) { pows?.add(kind, hue, X(x), H(h), Z(y), H(size), yaw, pitch, roll); },
    loot(kind, x, y, h, k, spin, tilt) { loot?.add(kind, X(x), H(h), Z(y), k, spin, tilt); },
    chestOpen(open) {
      if (!chest || open === chestOpenNow) return; chestOpenNow = open; chestT0 = performance.now(); chestPose(open ? 0 : -1);
      if (open && chestMixer && chestClips.length) { const a = chestMixer.clipAction(chestClips.find(c => /open/i.test(c.name)) ?? chestClips[0]); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.reset().play(); }
    },
    render() {
      const t0 = performance.now();
      frame++;
      foeRecs.forEach(release); figRecs.forEach((r, k) => { if (r.stamp === frame - 1) return; r.f.group.visible = false; r.ring.visible = false; r.star.visible = false; figRecs.delete(k); freeFigs.push(r); }); npcs.forEach(n => { if (n.stamp !== frame - 1) n.f.group.visible = false; });
      for (let i = nTell; i < tells.length; i++) tells[i].visible = false;
      blobs.count = nBlob; blobs.instanceMatrix.needsUpdate = true; if (blobs.instanceColor) blobs.instanceColor.needsUpdate = true;
      if (chestMixer && chestOpenNow) chestMixer.update(1 / 60);
      if (chest?.visible && (chestOpenNow ? chestT < 2.5 : true)) chestPose(chestOpenNow ? (performance.now() - chestT0) / 1000 : -1);
      if (!rmFlicker) { const t = t0 / 1000; for (const c of sconces) { const k = 1 + 0.07 * Math.sin(t * 9 + c.ph) + 0.05 * Math.sin(t * 23 + c.ph * 2); c.l.intensity = c.i0 * k; } }
      life.tick(t0 / 1000, gateRun, gateLit); loot?.flush(rmFlicker ? 0 : t0 / 1000); pows?.flush(); auras.flush();
      if (!document.hidden && !lost) { pace(); renderer.render(scene, camera); }
      nTell = 0; nBlob = 0; ms = ms * 0.9 + (performance.now() - t0) * 0.1;
    },
    hit() { /* v20 r5: no hit clip in the run (its root motion threw the hero off his ring); the ember flash is enough */ }, cheer() { actor?.cheer(); mate?.cheer(); },
    debug: () => ({ dist, fz, zLo, zHi, inset, pos: camera.position.toArray(), aspect, scene, camera }),
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, ms: +ms.toFixed(2) }),
    dispose() {
      if (disposed) return; disposed = true; gone3 = true; for (const h of heroEmissive) h.m.emissive.copy(h.e); // shared materials: a blow at the end must not stay on them
      loot?.dispose(); door?.dispose(); lootKit?.dispose(); auras.dispose(); pows?.dispose(); powKit?.dispose();
      ro.disconnect(); actor?.dispose(); mate?.dispose();
      scene.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh && m.geometry && !(c as THREE.SkinnedMesh).isSkinnedMesh) m.geometry.dispose(); });
      for (const r of [...figRecs.values(), ...freeFigs]) { r.f.dispose(); r.ringMat.dispose(); } for (const n of npcs.values()) n.f.dispose(); foeKit?.dispose();
      for (const m of mats) m.dispose(); for (const r of [...foeRecs.values(), ...freeRecs]) { r.mat.dispose(); r.depth.dispose(); r.ringMat.dispose(); } foeGeo.dispose(); starTex.dispose(); chasmGeo.dispose(); edgeGeo.dispose();
      for (const t of tells) (t.material as THREE.Material).dispose(); decalMat.dispose();life.dispose();
      for (const m of foeTex.values()) for (const v of m.values()) v.tex.dispose(); for (const v of muted.values()) v.tex.dispose(); tex.dispose(); nrm.dispose(); for (const t of runTexs) t.dispose(); envRT.dispose();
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
