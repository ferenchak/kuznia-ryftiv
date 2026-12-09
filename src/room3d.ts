// The delve room in real 3D, under the 2D canvas of rift.ts. Lazy-loaded like hero3d.ts.
// One fixed orthographic camera tilted down by TILT, so the floor maps affinely to the screen. The world is laid out so
// that a ground point (gx, gy) of the game lands on exactly the screen pixel the 2D canvas uses for it:
//   world X = gx / U, world Z = gy / (U * sin TILT), heights show at h * cos TILT * U px.
// The 2D layer keeps its own transform (translate by the camera), so shots, numbers and pickups line up with no change.
// Here: plated floor with relief, gothic far wall with real recesses, battered side walls with buttresses, the gate,
// pylons and cover blocks as geometry, crystals and foes as upright alpha-tested cut-outs, the rigged hero.
// One warm key light from the upper left of the screen (behind and left of the room) casts every shadow toward the
// camera, so shadows show below their figures (one shadow map); a cool fill from the front right.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { heroActor, type HeroActor } from './hero3d';
import { load as loadGlb, normalise } from './model3d';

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
  sx: number; sy: number; alpha: number; flash: number; ring: string; ringRx: number; ringRy: number; ringY: number;
}
export interface Room3DOpts {
  stage: HTMLElement; WW: number; WH: number; top: number; door: { x: number; w: number }; spot: { x: number; y: number };
  ground: string; floorArt?: string; props: HTMLImageElement[]; foes: HTMLImageElement[]; heroArt: HTMLImageElement;
  heroModel?: string; chestModel?: string; phone: boolean; reduced: () => boolean;
}
export interface Room3D {
  canvas: HTMLCanvasElement;
  /** Screen height of the hero in px, for the health bar. */
  heroPx: number; hasModel: boolean; hasChest: boolean;
  setRoom(props: PropLike[], opts: { chest: boolean; heroCap: number }): void;
  foe(key: object, p: FoePose): void;
  /** A tell on the floor: shape 0 = disc (rx, ry radii), 1 = lane from x, y along a (len, width). k = how full. */
  tell(shape: 0 | 1, x: number, y: number, a: number, len: number, wid: number, k: number, violet: boolean): void;
  /** Feet at game point (x, y), facing game direction (dx, dy). */
  hero(x: number, y: number, dx: number, dy: number, moving: boolean, attack: boolean, pace: number, dt: number, flash: boolean): void;
  gate(down: number, lit: number, open: boolean): void;
  chestOpen(open: boolean): void;
  render(ox: number, oy: number, W: number, H: number): void;
  hit(): void; cheer(): void;
  info(): { calls: number; tris: number; textures: number; geometries: number; ms: number };
  dispose(): void;
}

// ---------- small helpers ----------
const img = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
const ready = (i: HTMLImageElement) => i.complete && i.naturalWidth > 0 ? Promise.resolve(i) : new Promise<HTMLImageElement>((res, rej) => { i.addEventListener('load', () => res(i), { once: true }); i.addEventListener('error', rej, { once: true }); });
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/** Non-indexed geometry builder with flat normals, world-planar UVs (one texture tile = T units) and vertex colours. */
class Geo {
  p: number[] = []; uv: number[] = []; c: number[] = [];
  constructor(private T: number, private shade: (x: number, y: number, z: number) => number, private ox = 0, private oz = 0) {}
  tri(a: number[], b: number[], c: number[]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx);
    for (const q of [a, b, c]) {
      this.p.push(q[0], q[1], q[2]);
      const u = (q[0] - this.ox) / this.T, w = (q[2] - this.oz) / this.T; if (ny >= nx && ny >= nz) this.uv.push(u, -w); else if (nz >= nx) this.uv.push(u, q[1] / this.T); else this.uv.push(w, q[1] / this.T);
      const k = this.shade(q[0], q[1], q[2]); this.c.push(k, k, k);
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

export async function createRoom3D(o: Room3DOpts): Promise<Room3D | null> {
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true, powerPreference: 'high-performance' }); } catch { return null; }
  if (!renderer.getContext()) return null;
  const canvas = renderer.domElement; canvas.className = 'hr-3d'; canvas.setAttribute('aria-hidden', 'true');
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, o.phone ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; // soft since r182 (PCFSoftShadowMap now falls back to it)
  renderer.setClearColor(PALETTE.void, 1);

  const [groundIm, floorIm] = await Promise.all([img(o.ground), o.floorArt ? img(o.floorArt).catch(() => null) : Promise.resolve(null)]).catch(() => [null, null] as const);
  if (!groundIm) { renderer.dispose(); return null; }
  const pal = paletteOf(floorIm);

  const scene = new THREE.Scene();
  const { WW, WH, top: FB } = o;
  const zF = Z(FB), zN = Z(WH - 30), xL = X(34), xR = X(WW - 34);
  const gx0 = X(o.door.x - o.door.w / 2), gx1 = X(o.door.x + o.door.w / 2);
  // ---------- light ----------
  const hemi = new THREE.HemisphereLight(pal.sky, 0x1a1410, 0.6); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe4cc, 2.8);
  const mid = new THREE.Vector3(X(WW / 2), 0, Z((FB + WH) / 2));
  key.position.copy(mid).add(new THREE.Vector3(-4, 10, -2.5).multiplyScalar(2)); key.target.position.copy(mid);
  key.castShadow = true; const sm = o.phone ? 1536 : 2048; key.shadow.mapSize.set(sm, sm); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025;
  scene.add(key, key.target);
  { // Fit the shadow camera to the room (walls included) in the light's own space.
    const lc = new THREE.OrthographicCamera(); lc.position.copy(key.position); lc.lookAt(mid); lc.updateMatrixWorld(); const inv = lc.matrixWorldInverse;
    const b = new THREE.Box3(); for (const x of [-0.6, X(WW) + 0.6]) for (const y of [0, 5]) for (const z of [Z(40), Z(WH) + 0.4]) b.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(inv));
    Object.assign(key.shadow.camera, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: -b.max.z - 1, far: -b.min.z + 1 }); key.shadow.camera.updateProjectionMatrix();
  }
  const rim = new THREE.DirectionalLight(pal.accent, 1.0); rim.position.set(5, 3, 6); scene.add(rim);
  const pmrem = new THREE.PMREMGenerator(renderer); const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04); scene.environment = envRT.texture; scene.environmentIntensity = 0.22; pmrem.dispose();

  // ---------- materials (shared) ----------
  const tex = new THREE.Texture(groundIm); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); tex.needsUpdate = true;
  const nrm = normalFrom(groundIm);
  const floorCol = pal.tint.clone().multiplyScalar(0.4), wallCol = pal.tint.clone().multiply(new THREE.Color(0x8a93a6));
  const mFloor = new THREE.MeshStandardMaterial({ map: tex, normalMap: nrm, normalScale: new THREE.Vector2(0.9, 0.9), color: floorCol, roughness: 0.62, metalness: 0.25, vertexColors: true });
  const mWall = new THREE.MeshStandardMaterial({ map: tex, normalMap: nrm, normalScale: new THREE.Vector2(0.7, 0.7), color: wallCol, roughness: 0.75, metalness: 0.2, vertexColors: true });
  const mBrass = new THREE.MeshStandardMaterial({ color: PALETTE.brass, roughness: 0.38, metalness: 0.85, vertexColors: true });
  const mRune = new THREE.MeshBasicMaterial({ color: pal.accent.clone().multiplyScalar(1.6), toneMapped: false });
  const mStone = new THREE.MeshStandardMaterial({ map: tex, normalMap: nrm, color: pal.tint.clone().multiply(new THREE.Color(0xc4ccdc)), roughness: 0.6, metalness: 0.3, vertexColors: true });
  const mDark = new THREE.MeshStandardMaterial({ color: 0x10131c, roughness: 0.9, metalness: 0 });
  const mGlow = new THREE.MeshStandardMaterial({ color: 0x0a0c12, emissive: pal.accent, emissiveIntensity: 0.1, roughness: 1 });
  const mGateGlow = new THREE.MeshStandardMaterial({ color: 0x05060a, emissive: pal.accent, emissiveIntensity: 0, roughness: 1 });
  const mVoid = new THREE.MeshBasicMaterial({ color: 0x10131a });
  const mats: THREE.Material[] = [mStone, mFloor, mWall, mBrass, mRune, mDark, mGlow, mGateGlow, mVoid];

  // Light pooled in the middle of the deck, darker toward the walls (baked into vertex colours, no extra lights).
  const cx = X(WW / 2), cz = Z((FB + WH) / 2 + 60);
  const shadeFloor = (x: number, _y: number, z: number) => {
    const pool = 0.78 + 0.32 * Math.exp(-(((x - cx) / 3.2) ** 2 + ((z - cz) / 6.5) ** 2));
    const ao = (0.5 + 0.5 * smooth(0, 0.9, x - xL)) * (0.5 + 0.5 * smooth(0, 0.9, xR - x)) * (0.45 + 0.55 * smooth(0, 1.4, z - zF)) * (0.6 + 0.4 * smooth(0, 0.8, zN - z));
    return pool * ao;
  };
  // Walls fade to the void as they rise, so the top of a tall phone screen is dark under the HUD.
  const shadeWall = (_x: number, y: number) => 0.18 + 0.82 * (1 - smooth(1.2, 6.4, y)) * (0.75 + 0.25 * smooth(0, 0.6, y));
  const T = (X(WW - 34) - X(34)) / 2; // one painted tile = four plates; the deck is two tiles wide

  // ---------- floor: plates with bevels and a little height and tilt each ----------
  const floor = new Geo(T, shadeFloor, xL, zF), plate = T / 4, gap = 0.012, bev = 0.05;
  seed = 11;
  const plates = (x0: number, x1: number, z0: number, z1: number) => {
    for (let z = z0; z < z1 - 0.02; z += plate) for (let x = x0; x < x1 - 0.02; x += plate) {
      const a = x + gap, b = Math.min(x1, x + plate) - gap, c = z + gap, d = Math.min(z1, z + plate) - gap;
      const h = 0.03 + rnd() * 0.05, tx = (rnd() - 0.5) * 0.07, tz = (rnd() - 0.5) * 0.07, mx = (a + b) / 2, mz = (c + d) / 2;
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
  const wallBits = new Geo(T, shadeW), brassBits = new Geo(T, shadeW), runeBits = new Geo(T, () => 1), glowBits = new Geo(T, () => 1), darkBits = new Geo(T, () => 1);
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
    if (side < 0) { wallBits.quad([xi, 0, zB], [xi, 0, zA], [xt, Hs, zA], [xt, Hs, zB]); wallBits.quad([xo, Hs, zB], [xt, Hs, zB], [xt, Hs, zA], [xo, Hs, zA]); wallBits.quad([xo, 0, zB], [xi, 0, zB], [xt, Hs, zB], [xo, Hs, zB]); }
    else { wallBits.quad([xt, Hs, zB], [xt, Hs, zA], [xi, 0, zA], [xi, 0, zB]); wallBits.quad([xt, Hs, zB], [xo, Hs, zB], [xo, Hs, zA], [xt, Hs, zA]); wallBits.quad([xi, 0, zB], [xo, 0, zB], [xo, Hs, zB], [xt, Hs, zB]); }
    brassBits.box(xt - 0.06, xt + 0.06, Hs - 0.03, Hs + 0.04, zA, zB - 0.02);
    for (const gy of [330, 560, 790, 1020]) {
      const z = Z(gy), bx = side < 0 ? [X(4), X(54)] : [X(WW - 54), X(WW - 4)];
      wallBits.box(bx[0], bx[1], 0, Hs + 0.22, z - 0.14, z + 0.14);
      brassBits.box(bx[0] - 0.03, bx[1] + 0.03, Hs + 0.22, Hs + 0.3, z - 0.17, z + 0.17);
      brassBits.box(bx[0] - 0.02, bx[1] + 0.02, 0, 0.08, z - 0.16, z + 0.16);
      const lx = (bx[0] + bx[1]) / 2; runeBits.box(lx - 0.05, lx + 0.05, 0.45, 0.78, z + 0.14, z + 0.155);
    }
  }
  // ---------- near ledge, passage behind the gate ----------
  wallBits.box(XL, XR, 0, 0.38, zN, Z(WH) + 2.5); brassBits.box(XL, XR, 0.36, 0.42, zN - 0.02, zN + 0.05);
  darkBits.box(gx0 - 0.3, gx1 + 0.3, 0, 3.2, Z(-170) - 0.1, Z(-170));
  const passageGlow = new Geo(T, () => 1); passageGlow.box(gx0, gx1, 0, 2.95, Z(-168), Z(-166));
  const merged = (parts: THREE.BufferGeometry[], m: THREE.Material, cast = true, recv = true) => { const g = mergeGeometries(parts, false)!; const mesh = new THREE.Mesh(g, m); mesh.castShadow = cast; mesh.receiveShadow = recv; scene.add(mesh); parts.forEach(p => p !== g && p.dispose()); return mesh; };
  merged([wallGeo, farBits.geometry()], mWall, false); // the tall far wall would shade half the deck; it only receives
  merged([wallBits.geometry()], mWall);
  merged([brassBits.geometry()], mBrass);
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
  const chestReady = !o.chestModel ? Promise.resolve() : loadGlb(o.chestModel).then(src => {
    const m = src.clone(true); const p = normalise(m, 1.0); const holder = new THREE.Group(); holder.add(p); holder.visible = false;
    holder.position.set(X(o.spot.x), 0.03, Z(o.spot.y + 20)); p.rotation.y = -0.35;
    holder.traverse(c => { const me = c as THREE.Mesh; if (me.isMesh) { me.castShadow = true; me.receiveShadow = true; } });
    chestClips = ((src as unknown as { userData: { clips?: THREE.AnimationClip[] } }).userData.clips) ?? []; if (chestClips.length) chestMixer = new THREE.AnimationMixer(m);
    scene.add(holder); chest = holder; if (wantChest) holder.visible = true;
  }).catch(() => {});
  let wantChest = false;

  function setRoom(list: PropLike[], opt: { chest: boolean; heroCap: number }) {
    let nb = 0, np = 0;
    for (const c of cutouts) c.visible = false;
    let ci = 0;
    for (const q of list) {
      if (q.art < 0) { if (nb >= MAXP) continue; m4.makeTranslation(X(q.x), 0, Z(q.y)); iBlock.setMatrixAt(nb, m4); iBlockB.setMatrixAt(nb, m4); nb++; continue; }
      if (q.art === 0) { if (np >= MAXP) continue; q4.setFromAxisAngle(v3.set(0, 1, 0), (q.x * 7 + q.y) % 1.2); m4.compose(v3.set(X(q.x), 0, Z(q.y + 6)), q4, s3.set(1, 1, 1)); iPyl.setMatrixAt(np, m4); iPylB.setMatrixAt(np, m4); iPylR.setMatrixAt(np, m4); np++; continue; }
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
    wantChest = opt.chest; if (chest) chest.visible = opt.chest; chestOpenNow = false; chestMixer?.stopAllAction();
  }
  let chestOpenNow = false;

  // ---------- foes: upright cut-outs with the role rim baked in, shadows from their own silhouette ----------
  // FOE_MODEL: a later rigged GLB per foe kind plugs in here (art index -> model url); until then every foe is a cut-out.
  interface FoeRec { g: THREE.Group; m: THREE.Mesh; mat: THREE.MeshLambertMaterial; ring: THREE.Mesh; ringMat: THREE.ShaderMaterial; art: number; col: string; stamp: number }
  const foeTex = new Map<number, Map<string, { tex: THREE.Texture; foot: number; ar: number; padX: number; padY: number }>>();
  const bake = (art: number, col: string, w: number) => {
    const byCol = foeTex.get(art)?.get(col); if (byCol) return byCol;
    const im = o.foes[art]; if (!im || !im.naturalWidth) return null;
    // A solid 3 px rim in the role colour with a thin dark edge outside it, as in the 2D layer, baked once.
    const s = im.naturalWidth / Math.max(24, w), pad = Math.max(2, Math.round(4 * s)), inner = Math.max(1, Math.round(3 * s));
    const c = document.createElement('canvas'); c.width = im.naturalWidth + pad * 2; c.height = im.naturalHeight + pad * 2; const x = c.getContext('2d', { willReadFrequently: true })!;
    const ring = (r: number, fill: string) => { const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const y = t.getContext('2d')!;
      for (let a = 0; a < 16; a++) y.drawImage(im, pad + Math.round(Math.cos(a * Math.PI / 8) * r), pad + Math.round(Math.sin(a * Math.PI / 8) * r));
      y.globalCompositeOperation = 'source-in'; y.fillStyle = fill; y.fillRect(0, 0, t.width, t.height); x.drawImage(t, 0, 0); };
    ring(pad, '#0b0d14'); ring(inner, col); x.drawImage(im, pad, pad);
    const d = x.getImageData(0, 0, c.width, c.height).data; let foot = 0; for (let j = c.height - 1; j >= 0 && !foot; j--) for (let i = 0; i < c.width; i++) if (d[(j * c.width + i) * 4 + 3] > 128) { foot = j + 1; break; }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const r = { tex, foot: foot / c.height, ar: c.height / c.width, padX: c.width / im.naturalWidth, padY: c.height / im.naturalHeight };
    if (!foeTex.has(art)) foeTex.set(art, new Map()); foeTex.get(art)!.set(col, r); return r;
  };
  // Floor decals (tells, elite and frost rings): one small shader that draws fill, outline and the filling part.
  const decalGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
  const decalMat = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color() }, uK: { value: 0 }, uShape: { value: 0 }, uEdge: { value: new THREE.Vector2(0.05, 0.05) }, uFill: { value: 0.14 }, uProg: { value: 0.32 }, uLine: { value: 0.9 } },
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
  const DEC_H = 0.075, decZ = DEC_H * C / S; // decals float just above the plates; shift back so they land on the 2D spot
  const placeDecal = (m: THREE.Mesh, x0: number, y0: number, ax: number, ay: number, bx: number, by: number) => {
    // Local x (0..1) runs along (ax, ay) game px, local z (-.5..+.5) along (bx, by); the game plane maps affinely to the floor.
    m.matrix.set(ax / U, 0, bx / U, X(x0), 0, 1, 0, DEC_H, ay / (U * S), 0, by / (U * S), Z(y0) + decZ, 0, 0, 0, 1); m.matrixWorldNeedsUpdate = true;
  };
  const newDecal = () => { const m = new THREE.Mesh(decalGeo, decalMat.clone()); m.matrixAutoUpdate = false; m.renderOrder = 1; m.frustumCulled = false; scene.add(m); return m; };
  const foeRecs = new Map<object, FoeRec>(), freeRecs: FoeRec[] = [];
  let frame = 0;
  function foe(keyObj: object, p: FoePose) {
    const b = bake(p.art, p.col, p.w); if (!b) return;
    let r = foeRecs.get(keyObj);
    if (!r) {
      r = freeRecs.pop();
      if (!r) {
        const mat = new THREE.MeshLambertMaterial({ map: b.tex, alphaTest: 0.1, transparent: true, emissive: 0xffffff, emissiveIntensity: 0 });
        const m = new THREE.Mesh(quadGeo, mat); m.castShadow = true; m.frustumCulled = false;
        const g = new THREE.Group(); g.add(m); scene.add(g);
        const ring = newDecal(); r = { g, m, mat, ring, ringMat: ring.material as THREE.ShaderMaterial, art: -1, col: '', stamp: 0 };
      }
      foeRecs.set(keyObj, r);
    }
    if (r.art !== p.art || r.col !== p.col) { r.art = p.art; r.col = p.col; r.mat.map = b.tex; }
    r.stamp = frame; r.g.visible = true;
    // The quad's bottom row of opaque pixels (the feet) stands on the floor; lift raises flyers and the hop of a step.
    const w = p.w * b.padX, h = p.h * b.padY, feet = p.top - (h - p.h) / 2 + b.foot * h;
    r.g.position.set(X(p.x), 0.03 + H(p.lift), Z(feet)); r.g.rotation.z = -p.rot; r.g.scale.set(w / U * p.flip * p.sx, H(h) * p.sy, 1);
    r.m.position.y = -(1 - b.foot);
    r.mat.opacity = p.alpha; r.mat.emissiveIntensity = p.flash; r.m.castShadow = p.alpha > 0.5;
    if (p.ring) { r.ring.visible = true; const u = r.ringMat.uniforms; u.uCol.value.set(p.ring); u.uShape.value = 0; u.uFill.value = 0; u.uProg.value = 0; u.uLine.value = 0.9; u.uK.value = 0; u.uEdge.value.set(3 / p.ringRx, 0);
      placeDecal(r.ring, p.x - p.ringRx, p.ringY, p.ringRx * 2, 0, 0, p.ringRy * 2); } else r.ring.visible = false;
  }
  const tells: THREE.Mesh[] = []; let nTell = 0;
  function tell(shape: 0 | 1, x: number, y: number, a: number, len: number, wid: number, k: number, violet: boolean) {
    let m = tells[nTell]; if (!m) { m = newDecal(); m.renderOrder = 0; tells[nTell] = m; } nTell++;
    m.visible = true; const u = (m.material as THREE.ShaderMaterial).uniforms;
    u.uCol.value.set(violet ? '#b48cff' : '#ff4d6d'); u.uShape.value = shape; u.uK.value = k; u.uFill.value = 0.14; u.uProg.value = 0.34; u.uLine.value = 0.9;
    if (shape === 0) { u.uEdge.value.set(3 / len, 0); placeDecal(m, x - len, y, len * 2, 0, 0, wid * 2); }
    else { u.uEdge.value.set(3 / len, 3 / wid); const ca = Math.cos(a), sa = Math.sin(a); placeDecal(m, x, y, ca * len, sa * len, -sa * wid, ca * wid); }
  }

  // ---------- the hero ----------
  const HERO_PX = 112; // screen height of the hero, about a common foe's, as in the genre
  let actor: HeroActor | null = null;
  const heroHold = new THREE.Group(); scene.add(heroHold);
  const heroEmissive: { m: THREE.MeshStandardMaterial; e: THREE.Color }[] = [];
  if (o.heroModel) actor = await Promise.race([heroActor(o.heroModel, 2), new Promise<null>(r => setTimeout(() => r(null), 8000))]).catch(() => null);
  if (actor) {
    heroHold.add(actor.root); actor.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(actor.root, true), hgt = Math.max(0.1, box.max.y - box.min.y);
    heroHold.scale.setScalar(H(HERO_PX) / hgt);
    // Readable among everything: a cool rim light, and where a wall or prop hides the hero a flat cyan silhouette
    // drawn through it (depth test reversed, drawn before the hero writes its own depth, stencil so it blends once).
    const xray = new THREE.MeshBasicMaterial({ color: 0x7ff0ff, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, opacity: 0.5, depthWrite: false, depthFunc: THREE.GreaterDepth,
      stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, toneMapped: false });
    mats.push(xray);
    const skinned: THREE.SkinnedMesh[] = []; actor.root.traverse(c => { const s = c as THREE.SkinnedMesh; if (s.isSkinnedMesh || (c as THREE.Mesh).isMesh) skinned.push(s); });
    for (const s of skinned) {
      s.castShadow = true; s.receiveShadow = false; s.frustumCulled = false; s.renderOrder = 6;
      for (const m of ([] as THREE.Material[]).concat(s.material)) { const sm2 = m as THREE.MeshStandardMaterial; if (sm2.isMeshStandardMaterial) { heroEmissive.push({ m: sm2, e: sm2.emissive.clone() }); sm2.envMapIntensity = 1.4; } }
      if (!s.isSkinnedMesh) continue;
      { const mat = xray, order = 5;
        const c = new THREE.SkinnedMesh(s.geometry, mat); c.bind(s.skeleton, s.bindMatrix); c.bindMode = s.bindMode;
        c.position.copy(s.position); c.quaternion.copy(s.quaternion); c.scale.copy(s.scale); c.renderOrder = order; c.frustumCulled = false; s.parent!.add(c);
      }
    }
  } else {
    // No model: the painted hero stands as a cut-out, so it still casts a real shadow.
    const info = cutTex(o.heroArt, 1, 1); const mt = new THREE.MeshLambertMaterial({ map: info.tex, alphaTest: 0.5 }); mats.push(mt);
    const m = new THREE.Mesh(quadGeo, mt); m.castShadow = true; const hh = 118; m.scale.set(hh / info.ar / U, H(hh), 1); m.position.y = -H(hh) * (1 - info.foot); m.renderOrder = 6; heroHold.add(m);
  }
  await Promise.race([chestReady, new Promise(r => setTimeout(r, 3000))]);
  const heroPx = actor ? HERO_PX + 8 : 118; // the top of the head sits a little above the body's height on screen (seen from above)

  // ---------- frame ----------
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, 20, 110);
  camera.position.set(0, 60 * S, 60 * C); camera.rotation.x = -TILT;
  scene.add(camera);
  let w0 = 0, h0 = 0;
  const resize = () => { const r = o.stage.getBoundingClientRect(); const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height)); if (w !== w0 || h !== h0) { w0 = w; h0 = h; renderer.setSize(w, h, false); } };
  const ro = new ResizeObserver(resize); ro.observe(o.stage); resize();
  let ms = 0, flashOn = false;
  // A foe not posed since the last frame (dead, or off screen) goes back to the pool.
  const release = (r: FoeRec, k: object) => { if (r.stamp === frame - 1) return; r.g.visible = false; r.ring.visible = false; foeRecs.delete(k); freeRecs.push(r); };
  const api: Room3D = {
    canvas, heroPx, hasModel: !!actor, get hasChest() { return chest !== null; },
    setRoom, foe, tell,
    hero(x, y, dx, dy, moving, attack, pace, dt, flash) {
      heroHold.position.set(X(x), 0.045, Z(y));
      // The game's directions live on the screen; on the floor a step down the screen is 1 / sin(TILT) longer.
      if (actor) actor.step(dt, moving, Math.atan2(dx, dy / S), attack, pace); else if (Math.abs(dx) > 0.2) heroHold.scale.x = dx < 0 ? -1 : 1;
      if (flash !== flashOn) { flashOn = flash; for (const h of heroEmissive) { if (flash) h.m.emissive.setRGB(0.16, 0.16, 0.16); else h.m.emissive.copy(h.e); } }
    },
    gate(down, lit, open) { bars.position.y = (1 - down) * 2.75; bars.visible = down > 0.02; mGateGlow.emissiveIntensity = open ? 0.35 + 1.6 * lit : 0; },
    chestOpen(open) {
      if (!chest || open === chestOpenNow) return; chestOpenNow = open;
      if (open && chestMixer && chestClips.length) { const a = chestMixer.clipAction(chestClips.find(c => /open/i.test(c.name)) ?? chestClips[0]); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.reset().play(); }
    },
    render(ox, oy, W, Hh) {
      const t0 = performance.now();
      frame++;
      foeRecs.forEach(release);
      for (let i = nTell; i < tells.length; i++) tells[i].visible = false;
      camera.left = ox / U; camera.right = (ox + W) / U; camera.top = -oy / U; camera.bottom = -(oy + Hh) / U; camera.updateProjectionMatrix();
      if (chestMixer && chestOpenNow) chestMixer.update(1 / 60);
      if (!document.hidden) renderer.render(scene, camera);
      nTell = 0; ms = ms * 0.9 + (performance.now() - t0) * 0.1;
    },
    hit() { actor?.hit(); }, cheer() { actor?.cheer(); },
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, ms: +ms.toFixed(2) }),
    dispose() {
      ro.disconnect(); actor?.dispose();
      scene.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh && m.geometry && !(c as THREE.SkinnedMesh).isSkinnedMesh) m.geometry.dispose(); });
      for (const m of mats) m.dispose(); for (const r of foeRecs.values()) { r.mat.dispose(); r.ringMat.dispose(); } for (const r of freeRecs) { r.mat.dispose(); r.ringMat.dispose(); }
      for (const t of tells) (t.material as THREE.Material).dispose(); decalMat.dispose();
      for (const m of foeTex.values()) for (const v of m.values()) v.tex.dispose(); for (const v of muted.values()) v.tex.dispose(); tex.dispose(); nrm.dispose(); envRT.dispose();
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    },
  };
  // Foes are drawn after the hero (transparent list), so a foe in front hides the hero normally, without the x-ray.
  return api;
}
