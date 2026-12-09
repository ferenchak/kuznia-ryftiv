// v15 Town in 3D: an isometric base on a floating island, lazy-loaded from main.ts (homeView).
// One WebGLRenderer, one orthographic camera at a fixed iso angle (PITCH down, 45° yaw). Drag pans, wheel and pinch zoom
// within bounds, a tap picks a plot (alpha-tested raycast on the art, then the platform under the pointer).
// World: a stepped stone island with moss, paved plaza tiles with relief (one instanced mesh), sandstone paths,
// rocks, lamps, raised platforms for every plot and the Rift as a glowing crack at the back with rising motes.
// Buildings are the painted b-<id>-<stage>-sm cut-outs as camera-facing billboards. In an orthographic view a billboard
// can slide toward the camera without changing size or place on screen, so each one is pushed forward by SHIFT and never
// cuts into its own platform. An upright twin of each billboard (layer 1, seen only by the shadow camera) casts the shadow.
// Rendering is on demand: every frame while dragging or animating, ~24 fps for the rift motes otherwise, nothing when
// the canvas is off the page or the tab is hidden. Shadows are re-rendered only when something on the island changes.
// HTML labels (plaques, timers, the vault button) live in main.ts; this module only moves them to their plots.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type PlotState = 'built' | 'empty' | 'locked' | 'building' | 'ready';
export type PlotKind = 'big' | 'bld' | 'chest' | 'npc';
export interface TownPlot { key: string; kind: PlotKind; art?: string; scale?: number; state: PlotState; ring?: boolean;
  /** v16: this plot's land has just risen: the island eases out to show it. */
  fresh?: boolean }
export interface TownOpts { onPick(key: string): void; reduced(): boolean; onFail(): void }
export interface Town {
  /** Move the canvas into a freshly rendered host (main.ts re-renders the view often) and re-read its labels. */
  attach(host: HTMLElement): void;
  update(plots: TownPlot[]): void;
  /** The level-up moment: the new art drops onto its platform, dust rings out. */
  levelUp(key: string, stageUp: boolean): void;
  dispose(): void;
}

const PITCH = 33 * Math.PI / 180, SP = Math.sin(PITCH), CP = Math.cos(PITCH), SQ = Math.SQRT1_2;
const PH = 0.42;          // platform top above the ground
const SHIFT = 1.7;        // billboards slide this far toward the camera
const ART_RATIO = 0.46;   // the painted base discs are drawn as ellipses this flat
// Additive glow that leaves the canvas alpha alone, so glows over the transparent sky add light instead of painting black.
const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const;
// World palette (shared with the run rooms and the UI): ink #141824, gunmetal #3a4252, slate #8e96a8, moss #6c8458,
// brass #c99a4b, ember #ffb35a, rift cyan #3fe6ff, rift violet #9b5cff. Everything below is a shade of one of these.
const PAL = { moss: 0x6c8458, mossHi: 0x7d8a64, earth: 0x5a4e4a, rockHi: 0x7c8294, rockLo: 0x3a4252, plaza: 0x8e96a8, path: 0xa79c8c, stone: 0x9aa0ae, step: 0x6e7486, side: 0x555b6c,
  cobble: 0x4a5060, gun: 0x3a4252, ink: 0x141824, brass: 0xc99a4b, cyan: 0x3fe6ff, violet: 0x9b5cff, ember: 0xffb35a, lamp: 0xffc875, wood: 0x6b5646, iron: 0x3a4252 };

type Spot = [number, number];
type LayoutName = 'tall' | 'wide';
const LAYOUTS: Record<LayoutName, Record<string, Spot>> = {
  tall: { rift: [0, 12.2], furnace: [-2.5, 9.1], hall: [2.5, 9.1], keep: [0, 4.6], gate: [-3.0, 2.1], tower: [3.0, 2.1],
    vault: [-2.1, -2.7], sluice: [2.4, -2.2], plot: [-2.4, -6.7], market: [2.2, -6.6],
    // v16: land the Rift gives back as the Keep grows (main.ts sends these plots only once their land is open)
    armory: [-2.5, -10.9], shrine: [2.5, -10.8], workshop: [-2.6, -15.0], beacon: [2.6, -14.9] },
  wide: { rift: [0, 9.0], furnace: [-3.6, 6.2], hall: [3.6, 6.2], keep: [0, 3.2], gate: [-7.0, 3.0], tower: [7.0, 3.0],
    vault: [-3.8, 0.1], sluice: [3.9, -0.1], plot: [-6.6, -1.9], market: [6.6, -1.9],
    armory: [-10.4, 3.4], shrine: [10.4, 3.4], workshop: [-10.2, -1.6], beacon: [10.2, -1.6] },
};
const KIND: Record<LayoutName, Record<PlotKind, { ws: number; pr: number }>> = {
  tall: { big: { ws: 2.75, pr: 1.55 }, bld: { ws: 2.15, pr: 1.25 }, chest: { ws: 1.2, pr: 0.9 }, npc: { ws: 1.0, pr: 1.05 } },
  wide: { big: { ws: 3.0, pr: 1.75 }, bld: { ws: 2.3, pr: 1.38 }, chest: { ws: 1.3, pr: 0.95 }, npc: { ws: 1.1, pr: 1.15 } },
};
/** Plots that stand on the first island; the rest appear with the land they stand on. */
const BASE = new Set(['keep', 'furnace', 'hall', 'gate', 'tower', 'vault', 'sluice', 'plot', 'market']);
const KIND_OF: Record<string, PlotKind> = { keep: 'big', vault: 'chest', plot: 'npc' };

// Screen-aligned ground coordinates (sx right, sy away from the camera) to world.
const W = (sx: number, sy: number, y = 0) => new THREE.Vector3((sx - sy) * SQ, y, (-sx - sy) * SQ);
const RIGHT = new THREE.Vector3(SQ, 0, -SQ), BACK = new THREE.Vector3(-SQ, 0, -SQ), FRONT = new THREE.Vector3(SQ, 0, SQ);
const UP = new THREE.Vector3(0, CP, 0).addScaledVector(BACK, SP);           // screen up, in world
const TOCAM = new THREE.Vector3(0, SP, 0).addScaledVector(BACK, -CP);       // toward the camera

function rng(seed: number) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash3 = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const s = (t: number) => t * t * (3 - 2 * t), u = s(xf), v = s(yf), w = s(zf);
  const L = (a: number, b: number, t: number) => a + (b - a) * t;
  const h = (a: number, b: number, c: number) => hash3(xi + a, yi + b, zi + c);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const col = (hex: number) => new THREE.Color(hex);

/** Non-indexed copy with flat vertex colours from fn(position, normal). */
function paint(g: THREE.BufferGeometry, fn: (p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color) => void) {
  const geo = g.index ? g.toNonIndexed() : g;
  geo.deleteAttribute('uv'); geo.clearGroups(); geo.computeVertexNormals();
  const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal'), out = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i); fn(p, n, c); out.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return geo;
}
const solid = (hex: number, jitter = 0, seed = 1) => { const base = col(hex); return (p: THREE.Vector3, _n: THREE.Vector3, c: THREE.Color) => { c.copy(base).multiplyScalar(1 - jitter / 2 + jitter * hash3(p.x * 3 + seed, p.y * 3, p.z * 3)); }; };

function inPoly(pts: THREE.Vector2[], x: number, y: number) {
  let ins = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) ins = !ins;
  }
  return ins;
}
function segDist(px: number, py: number, a: Spot, b: Spot) {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- art ----------
interface Art { tex: THREE.Texture; w: number; h: number; alpha: Uint8ClampedArray; bb: { l: number; t: number; r: number; b: number } }
const AN = 96;
const artCache = new Map<string, Promise<Art>>();
function loadArt(url: string): Promise<Art> {
  if (!artCache.has(url)) artCache.set(url, new Promise<Art>((res, rej) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = AN;
      const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0, AN, AN);
      const d = g.getImageData(0, 0, AN, AN).data, alpha = new Uint8ClampedArray(AN * AN);
      let l = AN, t = AN, r = 0, b = 0;
      for (let y = 0; y < AN; y++) for (let x = 0; x < AN; x++) { const a = d[(y * AN + x) * 4 + 3]; alpha[y * AN + x] = a; if (a > 60) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); } }
      const tex = new THREE.Texture(im); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true;
      res({ tex, w: im.naturalWidth, h: im.naturalHeight, alpha, bb: { l: l / AN, t: t / AN, r: r / AN, b: b / AN } });
    };
    im.onerror = rej; im.src = url;
  }));
  return artCache.get(url)!;
}

// ---------- shaders ----------
const CRACK_VS = `attribute float aE; varying float vE; varying vec3 vW; void main(){ vE=aE; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const CRACK_FS = `uniform float uT; varying float vE; varying vec3 vW;
void main(){ float f=.86+.14*sin(uT*2.3+vW.x*1.7-vW.z*1.3);
  if(vE>1.){ float k=vE-1.; vec3 c=mix(vec3(.36,.2,.62)*f,mix(vec3(.2,.15,.28),vec3(.58,.68,.35),smoothstep(.45,1.,k)),smoothstep(0.,.35,k)); gl_FragColor=vec4(c,1.); return; }
  vec3 core=vec3(.85,1.,1.); vec3 cy=vec3(.2,.85,1.); vec3 vi=vec3(.55,.3,1.);
  vec3 c=mix(core,mix(cy,vi,smoothstep(.3,1.,vE)),smoothstep(0.,.4,vE));
  gl_FragColor=vec4(c*f,1.); }`;
// Points: a = (phase, speed, rise, kind). kind 0 = still halo, 1 = mote rising from the crack.
const PTS_VS = `uniform float uT; uniform float uPx; attribute vec4 aA; attribute vec3 aC; attribute float aS; varying vec3 vC; varying float vA;
void main(){ vec3 p=position; float a=1.;
  if(aA.w>.5){ float k=fract(uT*aA.y+aA.x); p.y+=k*aA.z; p.x+=sin(uT*.9+aA.x*6.3)*.25*k; p.z+=cos(uT*.7+aA.x*4.1)*.25*k; a=smoothstep(0.,.15,k)*(1.-smoothstep(.6,1.,k)); }
  vC=aC; vA=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); gl_PointSize=aS*uPx; }`;
const PTS_FS = `varying vec3 vC; varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float r=length(d)*2.; float g=pow(max(0.,1.-r),2.2); gl_FragColor=vec4(vC*g*vA,1.); }`;

interface PlotObj {
  key: string; p: TownPlot; sig: string; top: THREE.Vector3; pr: number; ws: number;
  sprite?: THREE.Mesh; caster?: THREE.Mesh; extra: THREE.Object3D[]; art?: Art; ring?: THREE.Mesh;
  anim?: { t0: number; dur: number; kind: 'drop' | 'tap' }; base?: THREE.Vector3; hs: number; topY: number; sbY: number;
}

export function createTown(opts: TownOpts): Town | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement; canvas.className = 't3-cv'; canvas.setAttribute('aria-hidden', 'true');
  const onLost = (e: Event) => { e.preventDefault(); opts.onFail(); };
  canvas.addEventListener('webglcontextlost', onLost);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const look = new THREE.Vector3();
  const placeCam = () => { camera.position.copy(look).addScaledVector(TOCAM, 80); camera.lookAt(look); camera.updateMatrixWorld(); };
  placeCam();

  // Light: the same rig as the run rooms. Warm key from the back left (the painted art is lit from the top left),
  // a cool sky fill over warm earth bounce, the Rift's own cyan glow.
  const hemi = new THREE.HemisphereLight(0xc4d2f0, 0x4a3e32, 1.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd6a8, 3.0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  sun.shadow.camera.layers.enable(1);
  scene.add(sun, sun.target);
  const riftLight = new THREE.PointLight(PAL.cyan, 14, 9, 1.2); scene.add(riftLight);

  const world = new THREE.Group(); scene.add(world);    // rebuilt when the layout changes
  const plotsG = new THREE.Group(); scene.add(plotsG);
  const uT = { value: 0 }, uPx = { value: 1 };
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => { disposables.push(x); return x; };

  // Shared materials
  const vcStd = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, flatShading: true }));
  const vcSmooth = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }));
  const glowMat = track(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  const brassMat = track(new THREE.MeshStandardMaterial({ color: PAL.brass, roughness: 0.4, metalness: 0.45, emissive: 0x1e1406 }));
  const shared = new Set<THREE.Material>();
  const crackMat = track(new THREE.ShaderMaterial({ uniforms: { uT }, vertexShader: CRACK_VS, fragmentShader: CRACK_FS, toneMapped: false, side: THREE.DoubleSide }));
  const ptsMat = track(new THREE.ShaderMaterial({ uniforms: { uT, uPx }, vertexShader: PTS_VS, fragmentShader: PTS_FS, transparent: true, depthWrite: false, ...ADD }));
  [vcStd, vcSmooth, glowMat, brassMat, crackMat, ptsMat].forEach(m => shared.add(m));
  const glowTex = track(canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#ffffff'); r.addColorStop(0.35, '#ffffff88'); r.addColorStop(1, '#ffffff00'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
  const pillarTex = track(canvasTex(64, 128, g => {
    const v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, '#ffffff00'); v.addColorStop(0.75, '#ffffff66'); v.addColorStop(1, '#ffffffcc');
    g.fillStyle = v; g.fillRect(0, 0, 64, 128); g.globalCompositeOperation = 'destination-in';
    const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, '#0000'); h.addColorStop(0.5, '#000f'); h.addColorStop(1, '#0000'); g.fillStyle = h; g.fillRect(0, 0, 64, 128);
  }));
  const cloudTex = track(canvasTex(256, 128, g => {
    const R = rng(7);
    for (let i = 0; i < 14; i++) { const x = 40 + R() * 176, y = 52 + R() * 36, r = 22 + R() * 30; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#ffffffd0'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }));

  let layout: LayoutName | null = null;
  let baseCh = 1, panTop = false, panBottom = false;
  let content = { u0: 0, u1: 1, v0: 0, v1: 1 }, scale = 40, zoom = 1, pan = { u: 0, v: 0 }, centre = { u: 0, v: 0 };
  let aw = 1, ah = 1;
  let hostEl: HTMLElement | null = null, labels = new Map<string, HTMLElement>(), W0 = 1, H0 = 1;
  const plots = new Map<string, PlotObj>();
  let lastPlots: TownPlot[] = [];
  let landKeys = new Set<string>();

  // ---------- the island ----------
  function buildWorld(name: LayoutName) {
    world.traverse(o => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); if (m.material && !shared.has(m.material as THREE.Material)) (m.material as THREE.Material).dispose(); });
    world.clear();
    const L = LAYOUTS[name], K = KIND[name], R = rng(name === 'tall' ? 11 : 23);
    const keys = Object.keys(L).filter(k => k !== 'rift' && (BASE.has(k) || landKeys.has(k)));
    const prOf = (k: string) => K[KIND_OF[k] ?? 'bld'].pr;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const k of keys) { const [sx, sy] = L[k], r = prOf(k) + 0.35; x0 = Math.min(x0, sx - r); x1 = Math.max(x1, sx + r); y0 = Math.min(y0, sy - r); y1 = Math.max(y1, sy + r); }
    const rift = L.rift, RL = name === 'tall' ? 5.2 : 6.4;
    x0 = Math.min(x0, rift[0] - RL / 2); x1 = Math.max(x1, rift[0] + RL / 2); y1 = Math.max(y1, rift[1] + 1.2);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, ax = (x1 - x0) / 2 + (name === 'wide' ? 0.55 : 0.9), ay = (y1 - y0) / 2 + 1.0;
    const outline: THREE.Vector2[] = [];
    for (let i = 0; i < 84; i++) {
      const t = i / 84 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), n = 3.4;
      const wob = 1 + 0.035 * Math.sin(3 * t + 0.7) + 0.025 * Math.sin(7 * t + 2.1) + 0.015 * Math.sin(13 * t + 0.3);
      outline.push(new THREE.Vector2(cx + ax * Math.sign(c) * Math.abs(c) ** (2 / n) * wob, cy + ay * Math.sign(s) * Math.abs(s) ** (2 / n) * wob));
    }
    const ctrW = W(cx, cy);

    // Terrain: four tiers, each narrower and deeper, jittered into crags. One mesh, vertex colours.
    const tiers: THREE.BufferGeometry[] = [];
    const tierDef: [number, number, number][] = [[1, 0, 1.4], [0.9, -1.2, 2.2], [0.7, -3.2, 2.4], [0.42, -5.4, 2.6]];
    for (const [k, top, depth] of tierDef) {
      const shape = new THREE.Shape(outline.map(p => { const w = W(cx + (p.x - cx) * k, cy + (p.y - cy) * k); return new THREE.Vector2(w.x, -w.z); }));
      const bev = top === 0 ? 0.2 : 0.3;
      const g = new THREE.ExtrudeGeometry(shape, { depth, steps: Math.max(2, Math.round(depth / 0.55)), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: top === 0 ? 2 : 1, curveSegments: 1 });
      g.rotateX(-Math.PI / 2); g.translate(0, top - depth - bev, 0);
      const pos = g.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        if (v.y > -0.12) continue;
        const dx = v.x - ctrW.x, dz = v.z - ctrW.z, d = Math.hypot(dx, dz) || 1;
        const n = noise3(v.x * 0.7, v.y * 0.8, v.z * 0.7) - 0.5, n2 = noise3(v.x * 2.1 + 9, v.y * 2.3, v.z * 2.1) - 0.5;
        const out = (n * 1.1 + n2 * 0.35) * Math.min(1, -v.y / 0.8);
        pos.setXYZ(i, v.x + dx / d * out, v.y + n2 * 0.25 * Math.min(1, -v.y), v.z + dz / d * out);
      }
      tiers.push(paint(g, (p, n, c) => {
        const r = noise3(p.x * 1.3, p.y * 1.3, p.z * 1.3);
        // moss only in patches; between them worn grey earth, so green is an accent and not a lawn
        if (n.y > 0.55 && p.y > -0.35) { const m = THREE.MathUtils.smoothstep(noise3(p.x * 0.33 + 4, 7, p.z * 0.33), 0.38, 0.62);
          c.copy(col(0x646670)).lerp(col(PAL.moss), m).multiplyScalar(0.86 + 0.28 * r).lerp(col(PAL.mossHi), 0.25 * m * noise3(p.x * 0.4, 3, p.z * 0.4)); }
        else if (p.y > -0.5) c.copy(col(PAL.earth)).multiplyScalar(0.9 + 0.2 * r);
        else { const t = Math.min(1, -p.y / 8); c.copy(col(PAL.rockHi)).lerp(col(PAL.rockLo), t).multiplyScalar(0.82 + 0.3 * r + 0.06 * Math.sin(p.y * 5.5)); }
      }));
    }
    const terrain = new THREE.Mesh(mergeGeometries(tiers), vcStd); terrain.receiveShadow = true; world.add(terrain);

    // Paths from the Keep to every plot and to the Rift, plus the front stairs.
    const kp = L.keep, segs: [Spot, Spot][] = keys.filter(k => k !== 'keep').map(k => [kp, L[k]] as [Spot, Spot]);
    segs.push([kp, [rift[0], rift[1] - 0.8]], [kp, [kp[0], y0 - 1.2]]);
    if (name === 'wide') segs.push([L.gate, L.plot], [L.tower, L.market]);
    const crackHit = (sx: number, sy: number) => Math.abs(sx - rift[0]) < RL / 2 + 0.6 && Math.abs(sy - rift[1]) < 1.15;
    const inner = outline.map(p => new THREE.Vector2(cx + (p.x - cx) * 0.93, cy + (p.y - cy) * 0.93));
    // Paving: one instanced mesh of slabs with a little height and tilt each, so the plaza has relief.
    const cells: { m: THREE.Matrix4; c: THREE.Color }[] = [];
    const wx0 = Math.min(...outline.map(p => W(p.x, p.y).x)), wx1 = Math.max(...outline.map(p => W(p.x, p.y).x));
    const wz0 = Math.min(...outline.map(p => W(p.x, p.y).z)), wz1 = Math.max(...outline.map(p => W(p.x, p.y).z));
    const q = new THREE.Quaternion(), e = new THREE.Euler(), s1 = new THREE.Vector3(1, 1, 1);
    for (let x = Math.floor(wx0 / 0.5) * 0.5; x <= wx1; x += 0.5) for (let z = Math.floor(wz0 / 0.5) * 0.5; z <= wz1; z += 0.5) {
      const sx = (x - z) * SQ, sy = -(x + z) * SQ;
      if (!inPoly(inner, sx, sy) || crackHit(sx, sy)) continue;
      const dPath = Math.min(...segs.map(([a, b]) => segDist(sx, sy, a, b)));
      const dPlot = Math.min(...keys.map(k => Math.hypot(sx - L[k][0], sy - L[k][1]) - prOf(k)));
      const nx = (sx - cx) / ax, ny = (sy - cy) / ay, rr = Math.hypot(nx, ny), h = hash3(x, 1, z);
      const isPath = dPath < 0.6, isPlaza = dPlot < 0.75 || (rr < 0.5 && h > 0.25);
      if (!isPath && !isPlaza) continue;
      if (h < 0.04) continue; // a missing slab here and there
      e.set((hash3(x, 2, z) - 0.5) * 0.06, (hash3(x, 5, z) - 0.5) * 0.05, (hash3(x, 3, z) - 0.5) * 0.06); q.setFromEuler(e);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0.05 + hash3(x, 4, z) * 0.035, z), q, s1);
      // worn flagstone: each slab ±8% in value around one stone colour, no chequer of two hues
      const c = col(isPath ? PAL.path : PAL.plaza).multiplyScalar(0.92 + 0.16 * hash3(x, isPath ? 6 : 7, z));
      const dr = Math.hypot(sx - rift[0], sy - rift[1]); if (dr < 4) c.lerp(col(0x7c6aa8), 0.3 * (1 - dr / 4));
      cells.push({ m, c });
    }
    const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.47, 0.11, 0.47), new THREE.MeshStandardMaterial({ roughness: 0.82 }), cells.length);
    cells.forEach((k, i) => { tiles.setMatrixAt(i, k.m); tiles.setColorAt(i, k.c); });
    tiles.receiveShadow = true; world.add(tiles);

    // Platforms: a low step with buttress blocks and a raised drum; a brass rim; a rune ring of rift light.
    const plat: THREE.BufferGeometry[] = [], brass: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [], props: THREE.BufferGeometry[] = [];
    const halo: { p: THREE.Vector3; c: THREE.Color; s: number }[] = [];
    for (const k of keys) {
      const w = W(...L[k]), pr = prOf(k);
      const step = new THREE.CylinderGeometry(pr + 0.26, pr + 0.36, 0.24, 40); step.translate(w.x, 0.12, w.z);
      plat.push(paint(step, (p, n, c) => c.copy(col(n.y > 0.5 ? PAL.gun : PAL.side)).multiplyScalar(0.9 + 0.15 * hash3(p.x, p.y, p.z))));
      const drum = new THREE.CylinderGeometry(pr, pr + 0.05, PH, 40); drum.translate(w.x, PH / 2, w.z);
      plat.push(paint(drum, (p, n, c) => {
        // dark cobble top, so the painted stone base of the art blends into it instead of sitting on a pale disc
        if (n.y > 0.5) { const r = Math.hypot(p.x - w.x, p.z - w.z) / pr; c.copy(col(PAL.cobble)).multiplyScalar(0.9 + 0.08 * Math.cos(r * 9) + 0.08 * hash3(p.x * 4, 1, p.z * 4)); }
        else c.copy(col(PAL.side)).multiplyScalar(0.92 + 0.12 * Math.sin(Math.atan2(p.z - w.z, p.x - w.x) * 12));
      }));
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2 + Math.PI / 8, b = new THREE.BoxGeometry(0.2, 0.34, 0.26);
        b.rotateY(-a); b.translate(w.x + Math.cos(a) * (pr + 0.12), 0.17, w.z + Math.sin(a) * (pr + 0.12));
        plat.push(paint(b, solid(PAL.step, 0.1, i)));
      }
      const rim = new THREE.TorusGeometry(pr + 0.005, 0.035, 5, 48); rim.rotateX(Math.PI / 2); rim.translate(w.x, PH, w.z); brass.push(paint(rim, solid(0xffffff)));
    }
    const platMesh = new THREE.Mesh(mergeGeometries(plat), vcSmooth); platMesh.castShadow = platMesh.receiveShadow = true; world.add(platMesh);
    const brassMesh = new THREE.Mesh(mergeGeometries(brass), brassMat); world.add(brassMesh);

    // Lamps along the paths, rocks near the rim and around the crack, rift crystals.
    const lampSpots: Spot[] = [];
    for (const [a, b] of segs.slice(0, keys.length - 1)) {
      const t = 0.5, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t, len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const ox = -(b[1] - a[1]) / len * 0.75, oy = (b[0] - a[0]) / len * 0.75;
      const sx = px + ox, sy = py + oy;
      if (Math.min(...keys.map(k => Math.hypot(sx - L[k][0], sy - L[k][1]) - prOf(k))) > 0.8 && !crackHit(sx, sy)) lampSpots.push([sx, sy]);
    }
    for (const [sx, sy] of lampSpots) {
      const w = W(sx, sy);
      const post = new THREE.CylinderGeometry(0.05, 0.075, 1.25, 6); post.translate(w.x, 0.62, w.z); props.push(paint(post, solid(PAL.gun, 0.1)));
      const foot = new THREE.CylinderGeometry(0.14, 0.17, 0.12, 6); foot.translate(w.x, 0.06, w.z); props.push(paint(foot, solid(PAL.gun)));
      const cap = new THREE.ConeGeometry(0.17, 0.22, 4); cap.translate(w.x, 1.5, w.z); props.push(paint(cap, solid(PAL.brass)));
      const head = new THREE.BoxGeometry(0.2, 0.24, 0.2); head.translate(w.x, 1.29, w.z); glow.push(paint(head, solid(0xffd38a)));
      halo.push({ p: new THREE.Vector3(w.x, 1.3, w.z), c: col(0xffb85a).multiplyScalar(0.9), s: 2.6 });
    }
    const rockAt = (sx: number, sy: number, r: number, seed: number, tint = 0x6d7384) => {
      const w = W(sx, sy), g = new THREE.DodecahedronGeometry(r, 0), pos = g.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); v.multiplyScalar(0.8 + 0.4 * hash3(v.x * 5 + seed, v.y * 5, v.z * 5)); pos.setXYZ(i, v.x, v.y * 0.7, v.z); }
      g.rotateY(seed); g.translate(w.x, r * 0.25, w.z);
      props.push(paint(g, (p, n, c) => c.copy(col(tint)).multiplyScalar(0.75 + 0.35 * Math.max(0, n.y) + 0.1 * hash3(p.x, p.y, p.z))));
    };
    for (let i = 0, tries = 0; i < 16 && tries < 400; tries++) {
      const t = R() * Math.PI * 2, k = 0.78 + R() * 0.16, o = outline[Math.floor(t / (Math.PI * 2) * outline.length) % outline.length];
      const sx = cx + (o.x - cx) * k, sy = cy + (o.y - cy) * k;
      if (Math.min(...keys.map(kk => Math.hypot(sx - L[kk][0], sy - L[kk][1]) - prOf(kk))) < 0.7 || Math.min(...segs.map(([a, b]) => segDist(sx, sy, a, b))) < 0.8 || crackHit(sx, sy)) continue;
      rockAt(sx, sy, 0.22 + R() * 0.38, i); if (R() < 0.5) rockAt(sx + 0.45, sy - 0.2, 0.15 + R() * 0.15, i + 50); i++;
    }
    // The Rift: a jagged crack, broken rock along its lips, crystals, a pool of light, a faint pillar and rising motes.
    const crackPos: number[] = [], crackE: number[] = [], crackIdx: number[] = [];
    const strip = (pts: Spot[], wid: number[]) => {
      const base = crackPos.length / 3;
      pts.forEach(([sx, sy], i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const nx = -dy / l * wid[i], ny = dx / l * wid[i];
        // five rows across: scorched lip, glowing edge, white-hot core, glowing edge, scorched lip
        const ux = nx / wid[i], uy = ny / wid[i], lip = wid[i] * (1.8 + 0.5 * hash3(sx, sy, 1)) + 0.18;
        for (const [o, e] of [[lip, 2], [wid[i], 1], [0, 0], [-wid[i], 1], [-lip, 2]] as const) { const w = W(sx + ux * o, sy + uy * o, e === 2 ? 0.02 : 0.035); crackPos.push(w.x, w.y, w.z); crackE.push(e); }
        if (i) { const j = base + i * 5, p = j - 5; for (let r = 0; r < 4; r++) crackIdx.push(p + r, j + r, p + r + 1, p + r + 1, j + r, j + r + 1); }
      });
    };
    const N = 22, spine: Spot[] = [], wid: number[] = [];
    for (let i = 0; i <= N; i++) { const t = i / N; spine.push([rift[0] + (t - 0.5) * RL, rift[1] + (R() - 0.5) * 0.5 + Math.sin(t * 9) * 0.12]); wid.push(Math.max(0.04, 0.5 * Math.sin(Math.PI * t) ** 0.7 * (0.65 + 0.5 * R()))); }
    strip(spine, wid);
    for (const [i0, dir] of [[6, 1], [15, -1], [10, 1]] as const) {
      const pts: Spot[] = [], w2: number[] = []; let [sx, sy] = spine[i0];
      for (let i = 0; i < 6; i++) { pts.push([sx, sy]); w2.push(0.16 * (1 - i / 6) + 0.02); sx += (R() - 0.3) * 0.35 * dir; sy += dir * (0.25 + R() * 0.1); }
      strip(pts, w2);
    }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(crackPos, 3)); cg.setAttribute('aE', new THREE.Float32BufferAttribute(crackE, 1)); cg.setIndex(crackIdx);
    world.add(new THREE.Mesh(cg, crackMat));
    spine.forEach(([sx, sy], i) => { if (i % 2 || i === 0 || i === N) return; const s = (R() < 0.5 ? 1 : -1) * (wid[i] + 0.25); rockAt(sx + R() * 0.2, sy + s, 0.14 + R() * 0.18, i + 90, 0x55596e); });
    for (let i = 0; i < 9; i++) {
      const t = R(), sx = rift[0] + (t - 0.5) * RL * 1.05, sy = rift[1] + (R() < 0.5 ? 1 : -1) * (0.75 + R() * 0.5), w = W(sx, sy), h = 0.35 + R() * 0.55;
      const g = new THREE.ConeGeometry(0.09 + R() * 0.07, h, 5); g.rotateZ((R() - 0.5) * 0.6); g.rotateX((R() - 0.5) * 0.6); g.translate(w.x, h / 2, w.z);
      const c = i % 3 ? 0x6ff0ff : 0xb38cff; glow.push(paint(g, (_p, n, cc) => cc.copy(col(c)).multiplyScalar(0.75 + 0.35 * Math.max(0, n.y + n.x * 0.5))));
      halo.push({ p: new THREE.Vector3(w.x, h * 0.6, w.z), c: col(c).multiplyScalar(0.35), s: 1.6 });
    }
    const rw = W(...rift);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(RL + 3, 4.2).rotateX(-Math.PI / 2).rotateY(Math.PI / 4).translate(rw.x, 0.16, rw.z),
      (new THREE.MeshBasicMaterial({ map: glowTex, color: 0x7a5cff, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, ...ADD })));
    const pillar = new THREE.Mesh(new THREE.PlaneGeometry(RL * 0.95, 3.6).translate(0, 1.8, 0).rotateY(Math.PI / 4).translate(rw.x, 0, rw.z),
      (new THREE.MeshBasicMaterial({ map: pillarTex, color: 0x6fd0ff, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, ...ADD })));
    world.add(pool, pillar);
    riftLight.position.set(rw.x, 1.3, rw.z);
    // Points: still halos plus 150 motes.
    const pp: number[] = [], pa: number[] = [], pc: number[] = [], ps: number[] = [];
    for (const h of halo) { pp.push(h.p.x, h.p.y, h.p.z); pa.push(0, 0, 0, 0); pc.push(h.c.r, h.c.g, h.c.b); ps.push(h.s); }
    for (let i = 0; i < 150; i++) {
      const t = R(), w = W(rift[0] + (t - 0.5) * RL * 0.9, rift[1] + (R() - 0.5) * 0.5, 0.1);
      pp.push(w.x, w.y, w.z); pa.push(R(), 0.12 + R() * 0.2, 1.8 + R() * 2.6, 1);
      const c = R() < 0.65 ? col(0x6ff4ff) : col(0xb88cff); c.multiplyScalar(0.9); pc.push(c.r, c.g, c.b); ps.push(0.16 + R() * 0.2);
    }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute('aA', new THREE.Float32BufferAttribute(pa, 4));
    pg.setAttribute('aC', new THREE.Float32BufferAttribute(pc, 3)); pg.setAttribute('aS', new THREE.Float32BufferAttribute(ps, 1));
    const points = new THREE.Points(pg, ptsMat); points.frustumCulled = false; points.renderOrder = 5; world.add(points);

    const propMesh = new THREE.Mesh(mergeGeometries(props), vcStd); propMesh.castShadow = propMesh.receiveShadow = true; world.add(propMesh);
    world.add(new THREE.Mesh(mergeGeometries(glow), glowMat));

    // Clouds drifting far below the island, so the cliffs fall away into evening air.
    const cq: THREE.BufferGeometry[] = [];
    const camQ = camera.quaternion.clone();
    for (let i = 0; i < 7; i++) {
      const sx = cx + (R() - 0.5) * (x1 - x0 + 10), sy = cy + (R() - 0.5) * (y1 - y0 + 6) - 4, w = W(sx, sy, -9 - R() * 5), s = 5 + R() * 6;
      const g = new THREE.PlaneGeometry(s * 2, s); g.applyQuaternion(camQ); g.translate(w.x, w.y, w.z); cq.push(g);
    }
    const clouds = new THREE.Mesh(mergeGeometries(cq), (new THREE.MeshBasicMaterial({ map: cloudTex, color: 0xaeb2c6, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false })));
    clouds.renderOrder = -1; world.add(clouds);

    // Sun and its shadow box fitted to the island.
    const span = Math.max(x1 - x0, y1 - y0) / 2 + 3;
    sun.target.position.copy(ctrW); sun.position.copy(ctrW).add(W(-8, 4.5, 7));
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 50 });
    sun.shadow.camera.updateProjectionMatrix();

    // What the camera frames: the island top, a little cliff below, sprite heights above the back rows.
    const tall = name === 'tall' ? 2.4 : 2.7;
    content = { u0: x0 - 0.5, u1: x1 + 0.5, v0: (y0 - 0.3) * SP - 0.9, v1: Math.max(...keys.map(k => L[k][1] * SP + tall), rift[1] * SP + 1.5) };
    // v16: on a phone the grown island keeps the first island's scale and runs below the view (drag to see it)
    const yb = Math.min(...keys.filter(k => BASE.has(k)).map(k => L[k][1] - prOf(k) - 0.35));
    baseCh = content.v1 - ((yb - 0.3) * SP - 0.9); panTop = true;
    centre = { u: (content.u0 + content.u1) / 2, v: (content.v0 + content.v1) / 2 };
    pan = { u: 0, v: 0 }; zoom = 1;
    shadowDirty();
  }

  // ---------- plots ----------
  const sigOf = (p: TownPlot) => `${p.kind}|${p.art ?? ''}|${(p.scale ?? 1).toFixed(3)}|${p.state}|${p.ring ? 1 : 0}`;
  function clearPlot(o: PlotObj) {
    for (const x of [o.sprite, o.caster, o.ring, ...o.extra]) if (x) { plotsG.remove(x); x.traverse(c => { const m = c as THREE.Mesh; if (m.geometry) m.geometry.dispose(); if (m.material && !shared.has(m.material as THREE.Material)) (m.material as THREE.Material).dispose(); }); }
    o.sprite = o.caster = o.ring = undefined; o.extra = []; o.art = undefined;
  }
  function buildPlot(p: TownPlot) {
    if (!layout) return;
    const L = LAYOUTS[layout], spot = L[p.key]; if (!spot) return;
    const K = KIND[layout][p.kind];
    let o = plots.get(p.key);
    if (!o) { o = { key: p.key, p, sig: '', top: new THREE.Vector3(), pr: K.pr, ws: K.ws, extra: [], hs: 0, topY: 0, sbY: 0 }; plots.set(p.key, o); }
    clearPlot(o);
    o.p = p; o.sig = sigOf(p); o.pr = K.pr; o.ws = K.ws * (p.scale ?? 1); o.top = W(...spot, PH);
    const w = o.top;
    // Empty plot: stacked stone and timber wait for the builder. Locked: a violet seal over the drum.
    if (p.state === 'empty' || p.state === 'locked' || (p.state === 'building' && !p.art)) {
      const parts: THREE.BufferGeometry[] = [];
      if (p.state === 'locked') {
        const seal = new THREE.RingGeometry(o.pr * 0.45, o.pr * 0.62, 6, 1); seal.rotateX(-Math.PI / 2); seal.rotateY(Math.PI / 6); seal.translate(w.x, PH + 0.012, w.z);
        const m = new THREE.Mesh(seal, new THREE.MeshBasicMaterial({ color: 0xb48cff, toneMapped: false, transparent: true, opacity: 0.85 })); plotsG.add(m); o.extra.push(m);
        // four ward stones hold the seal; their tips glow (npc plots keep only the seal, Hordiy sits on it)
        const tips: THREE.BufferGeometry[] = [];
        if (p.kind !== 'npc') for (let i = 0; i < 4; i++) {
          const a = i / 4 * Math.PI * 2 + Math.PI / 4, x = w.x + Math.cos(a) * o.pr * 0.78, z = w.z + Math.sin(a) * o.pr * 0.78;
          const g = new THREE.CylinderGeometry(0.08, 0.12, 0.42, 4); g.rotateY(Math.PI / 4); g.translate(x, PH + 0.21, z); parts.push(paint(g, solid(PAL.rockHi, 0.12, i)));
          const t = new THREE.OctahedronGeometry(0.09); t.scale(1, 1.6, 1); t.translate(x, PH + 0.54, z); tips.push(paint(t, solid(0xc7a4ff)));
        }
        if (tips.length) { const tm = new THREE.Mesh(mergeGeometries(tips), glowMat); plotsG.add(tm); o.extra.push(tm); }
      } else if (p.kind !== 'npc') {
        // v17: an open plot is already a building site for its own building: a laid stone footing, corner stakes with
        // brass caps and a string line, a stack of cut stone, and a faint ghost of what will stand there.
        const slab = new THREE.CylinderGeometry(o.pr * 0.74, o.pr * 0.78, 0.1, 6); slab.rotateY(Math.PI / 6); slab.translate(w.x, PH + 0.05, w.z); parts.push(paint(slab, solid(PAL.plaza, 0.1, 3)));
        const inner = new THREE.CylinderGeometry(o.pr * 0.6, o.pr * 0.6, 0.12, 6); inner.rotateY(Math.PI / 6); inner.translate(w.x, PH + 0.06, w.z); parts.push(paint(inner, solid(PAL.stone, 0.12, 5)));
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * Math.PI * 2, x = w.x + Math.cos(a) * o.pr * 0.76, z = w.z + Math.sin(a) * o.pr * 0.76;
          const st = new THREE.BoxGeometry(0.07, 0.5, 0.07); st.translate(x, PH + 0.25, z); parts.push(paint(st, solid(PAL.wood, 0.1, i)));
          const cap = new THREE.BoxGeometry(0.11, 0.06, 0.11); cap.translate(x, PH + 0.52, z); parts.push(paint(cap, solid(PAL.brass)));
        }
        const stack = (sx: number, sy: number, n: number) => { const v = W(sx, sy); for (let k = 0; k < n; k++) { const g = new THREE.BoxGeometry(0.34, 0.16, 0.22); g.rotateY(0.3 * k); g.translate(w.x + v.x, PH + 0.12 + 0.16 * k + 0.08, w.z + v.z); parts.push(paint(g, solid(PAL.rockHi, 0.12, k))); } };
        stack(o.pr * 0.32, -o.pr * 0.28, 2); stack(-o.pr * 0.36, -o.pr * 0.2, 1);
        const line = new THREE.RingGeometry(o.pr * 0.755, o.pr * 0.77, 6, 1); line.rotateX(-Math.PI / 2); line.rotateY(Math.PI / 6); line.translate(w.x, PH + 0.46, w.z);
        const m = new THREE.Mesh(line, new THREE.MeshBasicMaterial({ color: PAL.cyan, toneMapped: false, transparent: true, opacity: 0.5 })); plotsG.add(m); o.extra.push(m);
      }
      if (parts.length) { const m = new THREE.Mesh(mergeGeometries(parts), vcStd); m.castShadow = true; plotsG.add(m); o.extra.push(m); }
    }
    // One state ring, only when there is something to act on: ready (rift cyan) or upgrading (ember).
    if (p.state === 'ready' || p.state === 'building') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(o.pr + 0.42, 0.06, 4, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: p.state === 'ready' ? PAL.cyan : PAL.ember, toneMapped: false, transparent: true, opacity: 0.6 }));
      ring.position.set(w.x, 0.27, w.z); plotsG.add(ring); o.ring = ring;
    }
    if (p.art) {
      const sig = o.sig, url = p.art;
      loadArt(url).then(a => { const cur = plots.get(p.key); if (cur && cur.sig === sig) { placeSprite(cur, a); syncLabels(); shadowDirty(); invalidate(); } }).catch(() => { /* art missing: the platform stays */ });
    }
  }
  function placeSprite(o: PlotObj, a: Art) {
    o.art = a;
    const ws = o.ws, hs = ws * a.h / a.w, bb = a.bb, disc = o.p.kind === 'big' || o.p.kind === 'bld';
    const rs = disc ? (bb.r - bb.l) * ws / 2 : 0;
    const yBottom = hs / 2 - bb.b * hs;                                   // alpha bottom, in plane units from its centre
    const cv = (disc ? -rs * ART_RATIO : -0.12) - yBottom, cu = -((bb.l + bb.r) / 2 - 0.5) * ws;
    const building = o.p.state === 'building', ghost = o.p.state === 'empty' && o.p.kind === 'bld';
    const mat = new THREE.MeshBasicMaterial({ map: a.tex, transparent: true, alphaTest: 0.04, toneMapped: false, depthWrite: !ghost, opacity: ghost ? 0.3 : 1, color: ghost ? new THREE.Color(0.55, 0.85, 1) : building ? new THREE.Color(0.8, 0.8, 0.86) : new THREE.Color(1.12, 1.12, 1.12) });
    const sprite = new THREE.Mesh(new THREE.PlaneGeometry(ws, hs), mat);
    o.base = o.top.clone().addScaledVector(UP, cv).addScaledVector(RIGHT, cu).addScaledVector(TOCAM, SHIFT);
    sprite.position.copy(o.base); sprite.quaternion.copy(camera.quaternion); sprite.renderOrder = 2;
    sprite.userData.key = o.key; plotsG.add(sprite); o.sprite = sprite;
    o.hs = hs; o.topY = cv + hs / 2 - bb.t * hs; o.sbY = cv - hs / 2;
    // Shadow twin: upright, facing the camera's heading, standing on the drum; only the building above the disc.
    const footF = disc ? bb.b - (rs * ART_RATIO) / hs : bb.b - 0.02, h = Math.max(0.2, (footF - bb.t) * hs / CP), cw = (bb.r - bb.l) * ws;
    const cg = new THREE.PlaneGeometry(cw, h); cg.translate(0, h / 2, 0);
    const uv = cg.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? bb.r : bb.l, uv.getY(i) ? 1 - bb.t : 1 - footF);
    const caster = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    caster.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: a.tex, alphaTest: 0.5 });
    caster.position.copy(o.top); caster.rotation.y = Math.PI / 4; caster.castShadow = !ghost; caster.layers.set(1);
    plotsG.add(caster); o.caster = caster;
    // Soft ink contact shadow on the drum top, a little wider than the art's footprint, so the building sits in the stone.
    const fr = Math.max(disc ? rs : cw * 0.45, o.pr * 0.7) * 1.1;
    const contact = new THREE.Mesh(new THREE.CircleGeometry(fr, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: glowTex, color: PAL.ink, transparent: true, opacity: ghost ? 0 : 0.45, depthWrite: false, toneMapped: false }));
    contact.position.set(o.top.x, PH + 0.012, o.top.z); contact.renderOrder = 1; plotsG.add(contact); o.extra.push(contact);
    // Construction: timber scaffold, the back poles behind the art, the front poles in front of it.
    if (building) {
      const back: THREE.BufferGeometry[] = [], front: THREE.BufferGeometry[] = [], H = h * 0.82, r = Math.min(o.pr * 0.8, cw * 0.42);
      const pole = (sx: number, sy: number, arr: THREE.BufferGeometry[]) => { const v = W(sx, sy); const g = new THREE.BoxGeometry(0.07, H, 0.07); g.translate(o.top.x + v.x, PH + H / 2, o.top.z + v.z); arr.push(paint(g, solid(PAL.iron, 0.12, sx))); };
      const beam = (sy: number, y: number, arr: THREE.BufferGeometry[]) => { const v = W(0, sy); const g = new THREE.BoxGeometry(r * 2.1, 0.06, 0.06); g.rotateY(Math.PI / 4); g.translate(o.top.x + v.x, PH + y, o.top.z + v.z); arr.push(paint(g, solid(PAL.iron, 0.12, y)));
        for (const e of [-1, 1]) { const j = new THREE.BoxGeometry(0.11, 0.11, 0.11); j.translate(o.top.x + v.x + e * r * SQ, PH + y, o.top.z + v.z - e * r * SQ); arr.push(paint(j, solid(PAL.brass))); } };
      pole(-r, r * 0.6, back); pole(r, r * 0.6, back); beam(r * 0.6, H * 0.5, back); beam(r * 0.6, H * 0.85, back);
      pole(-r, -r * 0.6, front); pole(r, -r * 0.6, front); beam(-r * 0.6, H * 0.35, front); beam(-r * 0.6, H * 0.7, front);
      const bm = new THREE.Mesh(mergeGeometries(back), vcStd), fm = new THREE.Mesh(mergeGeometries(front), vcStd);
      fm.position.copy(TOCAM).multiplyScalar(SHIFT + 0.4); bm.castShadow = fm.castShadow = true; fm.renderOrder = 3;
      plotsG.add(bm, fm); o.extra.push(bm, fm);
    }
  }

  // ---------- camera and labels ----------
  function insets() {
    const cs = hostEl ? getComputedStyle(hostEl) : null, n = (k: string) => parseFloat(cs?.getPropertyValue(k) || '0') || 0;
    return { t: n('--t3-top'), b: n('--t3-bottom'), l: n('--t3-left'), r: n('--t3-right') };
  }
  function fit() {
    const ins = insets(); aw = Math.max(80, W0 - ins.l - ins.r); ah = Math.max(80, H0 - ins.t - ins.b);
    // Wide screens see the whole island. On a phone the island fills the width and may run taller than the free
    // area (a drag shows the rest), like the bases of other base builders.
    scale = layout === 'tall' ? Math.min(aw / (content.u1 - content.u0), 1.3 * ah / Math.min(content.v1 - content.v0, baseCh)) : Math.min(aw / (content.u1 - content.u0), ah / (content.v1 - content.v0));
    // centre of the free area, relative to the canvas centre, in px (down and right positive)
    const ox = (ins.l - ins.r) / 2, oy = (ins.t - ins.b) / 2;
    centre = { u: (content.u0 + content.u1) / 2 - ox / scale, v: (content.v0 + content.v1) / 2 + oy / scale };
    const hw = W0 / 2 / scale, hh = H0 / 2 / scale;
    Object.assign(camera, { left: -hw, right: hw, top: hh, bottom: -hh });
    if (panTop || panBottom) { const over = Math.max(0, ((content.v1 - content.v0) - ah / scale) / 2); pan.v = panBottom ? -over : over; panTop = panBottom = false; clampPan(); }
    applyView();
  }
  function clampPan() {
    // the free area (between the HUD buttons) may pan over every part of the island
    const vw = aw / scale / zoom, vh = ah / scale / zoom, cw = content.u1 - content.u0, ch = content.v1 - content.v0;
    const eu = Math.max(0.6, (cw - vw) / 2 + 0.8), ev = Math.max(0.6, (ch - vh) / 2 + 0.8);
    pan.u = Math.max(-eu, Math.min(eu, pan.u)); pan.v = Math.max(-ev, Math.min(ev, pan.v));
  }
  function applyView() {
    clampPan();
    const u = centre.u + pan.u, v = centre.v + pan.v;
    look.copy(W(u, v / SP)); camera.zoom = zoom; camera.updateProjectionMatrix(); placeCam();
    uPx.value = scale * zoom * renderer.getPixelRatio() * 0.6;
    labelsDirty = true;
  }
  const tmp = new THREE.Vector3();
  const toPx = (v: THREE.Vector3) => { tmp.copy(v).project(camera); return [(tmp.x + 1) / 2 * W0, (1 - tmp.y) / 2 * H0]; };
  let labelsDirty = true;
  function syncLabels() {
    labelsDirty = false;
    const k = scale * zoom;
    for (const [key, el] of labels) {
      const o = plots.get(key); if (!o) { el.classList.add('off'); continue; }
      const anchor = o.top.clone().addScaledVector(FRONT, o.pr + 0.15); anchor.y = 0.2;
      const [x, y] = toPx(anchor);
      const [, ty] = o.sprite ? toPx(o.top.clone().addScaledVector(UP, o.topY)) : toPx(o.top.clone().addScaledVector(UP, 0.6));
      const [, by] = o.sprite ? toPx(o.top.clone().addScaledVector(UP, o.sbY)) : [0, y];
      el.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
      el.style.setProperty('--h', `${Math.max(24, Math.round(y - ty))}px`);
      el.style.setProperty('--sb', `${Math.round(y - by)}px`);
      el.style.setProperty('--w', `${Math.round(o.ws * k)}px`);
      // off-view plaques fade out but stay focusable: focusing one pans the island to it
      el.classList.toggle('off', x < -60 || x > W0 + 60 || y < -40 || y > H0 + 80);
      el.dataset.y = String(Math.round(y)); el.dataset.x = String(Math.round(x));
    }
    // Plaques are a fixed size while the island scales, so on small screens a plaque or its timer can land on the
    // plaque of the row behind. Walk the rows from back to front and push a colliding plaque down a little.
    const boxes: DOMRect[] = [];
    const rows = [...labels.values()].filter(el => !el.classList.contains('off')).sort((a, b) => +a.dataset.y! - +b.dataset.y!);
    for (const el of rows) {
      const parts = [...el.querySelectorAll<HTMLElement>(':scope > .tb, :scope > .tb > .btag')].map(e => e.getBoundingClientRect());
      if (!parts.length) continue;
      let l = Math.min(...parts.map(r => r.left)), r = Math.max(...parts.map(r => r.right)), t = Math.min(...parts.map(r => r.top)), b = Math.max(...parts.map(r => r.bottom)), dy = 0;
      for (const o of boxes) if (l < o.right - 2 && r > o.left + 2 && t + dy < o.bottom + 2 && b + dy > o.top) dy = Math.max(dy, o.bottom + 3 - t);
      if (dy > 0 && dy < 48) { el.style.transform = `translate3d(${el.dataset.x}px,${+el.dataset.y! + Math.round(dy)}px,0)`; t += dy; b += dy; }
      boxes.push(new DOMRect(l, t, r - l, b - t));
    }
  }

  // ---------- rendering on demand ----------
  let raf = 0, lastAmb = 0, needs = true, dragging = false, alive = true;
  // Read-only numbers for checks in the console: frames drawn, draw calls and triangles of the last frame.
  const stats = { frames: 0, calls: 0, tris: 0 }; (window as unknown as { __town3d?: typeof stats }).__town3d = stats;
  const anims = new Set<PlotObj>();
  const flashes: { m: THREE.Object3D; t0: number; dur: number; step(k: number): void }[] = [];
  function invalidate() { needs = true; if (!raf && alive) raf = requestAnimationFrame(frame); }
  function shadowDirty() { renderer.shadowMap.needsUpdate = true; invalidate(); }
  function frame(now: number) {
    raf = 0;
    if (!alive || !canvas.isConnected || document.hidden) return;
    const reduced = opts.reduced(), covered = !!document.querySelector('.modal');
    const active = dragging || anims.size > 0 || flashes.length > 0;
    const amb = !reduced && !covered;
    if (needs || active || (amb && now - lastAmb >= 1000 / 24)) {
      needs = false; lastAmb = now;
      if (!reduced) uT.value = now / 1000;
      step(now, reduced);
      if (labelsDirty) syncLabels();
      renderer.render(scene, camera);
      stats.frames++; stats.calls = renderer.info.render.calls; stats.tris = renderer.info.render.triangles;
    }
    if (active || amb) raf = requestAnimationFrame(frame);
  }
  function step(now: number, reduced: boolean) {
    for (const o of plots.values()) if (o.ring) (o.ring.material as THREE.MeshBasicMaterial).opacity = reduced ? 0.6 : 0.5 + 0.12 * Math.sin(now / 420);
    for (const o of [...anims]) {
      if (!o.sprite || !o.base || !o.anim) { anims.delete(o); continue; }
      const k = Math.min(1, (now - o.anim.t0) / o.anim.dur);
      // Scale about the foot of the art: the centre moves down by half the lost height.
      const squash = (sy: number, lift = 0) => { o.sprite!.scale.set(1 + (1 - sy) * 0.6, sy, 1); o.sprite!.position.copy(o.base!).addScaledVector(UP, lift - (1 - sy) * o.hs / 2); };
      if (o.anim.kind === 'tap') squash(1 - 0.05 * Math.sin(Math.PI * k));
      else {
        // drop in (ease-in), then a squash that settles
        const kd = Math.min(1, k / 0.3), ks = Math.max(0, (k - 0.3) / 0.7);
        squash(1 - (ks > 0 ? Math.sin(ks * Math.PI * 2.2) * Math.exp(-ks * 4) * 0.12 : 0), (1 - kd * kd) * 1.4);
        (o.sprite.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 0.35 + kd * 1.5);
      }
      if (k >= 1) { o.sprite.scale.set(1, 1, 1); o.sprite.position.copy(o.base); (o.sprite.material as THREE.MeshBasicMaterial).opacity = 1; o.anim = undefined; anims.delete(o); shadowDirty(); }
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i], k = Math.min(1, (now - f.t0) / f.dur); f.step(k);
      if (k >= 1) { scene.remove(f.m); f.m.traverse(c => { const m = c as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material)?.dispose(); }); flashes.splice(i, 1); }
    }
  }

  // ---------- input ----------
  const ptrs = new Map<number, { x: number; y: number }>();
  let downAt = { x: 0, y: 0, t: 0 }, moved = 0, pinch0 = 0, zoom0 = 1;
  const rect = () => canvas.getBoundingClientRect();
  function zoomAt(z: number, cx: number, cy: number) {
    const nz = Math.max(1, Math.min(2.6, z));
    const dx = cx - W0 / 2, dy = cy - H0 / 2;
    // keep the ground point under (cx, cy) still
    pan.u += dx / (scale * zoom) - dx / (scale * nz); pan.v -= dy / (scale * zoom) - dy / (scale * nz);
    zoom = nz; applyView(); invalidate();
  }
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId); const r = rect();
    ptrs.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    if (ptrs.size === 1) { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = zoom; moved = 99; }
  });
  canvas.addEventListener('pointermove', e => {
    const r = rect(), p = ptrs.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') canvas.style.cursor = pick(e.clientX - r.left, e.clientY - r.top) ? 'pointer' : ''; return; }
    const nx = e.clientX - r.left, ny = e.clientY - r.top;
    if (ptrs.size === 1) {
      moved = Math.max(moved, Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y));
      if (moved > 6) { dragging = true; pan.u -= (nx - p.x) / (scale * zoom); pan.v += (ny - p.y) / (scale * zoom); applyView(); invalidate(); }
    } else if (ptrs.size === 2) {
      p.x = nx; p.y = ny; const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0 > 0) zoomAt(zoom0 * d / pinch0, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    p.x = nx; p.y = ny;
  });
  const up = (e: PointerEvent) => {
    const had = ptrs.has(e.pointerId); ptrs.delete(e.pointerId);
    if (!had) return;
    if (ptrs.size === 0) {
      if (moved <= 6 && e.type === 'pointerup') { const r = rect(), k = pick(e.clientX - r.left, e.clientY - r.top); if (k) tapPlot(k); }
      dragging = false; invalidate();
    }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); const r = rect(); zoomAt(zoom * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  canvas.addEventListener('dblclick', e => e.preventDefault());

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x: number, y: number): string | null {
    ndc.set(x / W0 * 2 - 1, -(y / H0) * 2 + 1); ray.setFromCamera(ndc, camera);
    const sprites = [...plots.values()].map(o => o.sprite).filter(Boolean) as THREE.Mesh[];
    for (const h of ray.intersectObjects(sprites, false)) {
      const o = plots.get(h.object.userData.key); if (!o?.art || !h.uv) continue;
      const ax = Math.min(AN - 1, Math.floor(h.uv.x * AN)), ay = Math.min(AN - 1, Math.floor((1 - h.uv.y) * AN));
      if (o.art.alpha[ay * AN + ax] > 70) return o.key;
    }
    let best: string | null = null, bd = Infinity;
    for (const yPlane of [PH, 0]) {
      const t = (yPlane - ray.ray.origin.y) / ray.ray.direction.y; if (!(t > 0)) continue;
      const g = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
      for (const o of plots.values()) { const d = Math.hypot(g.x - o.top.x, g.z - o.top.z); if (d < o.pr + (yPlane ? 0.1 : 0.45) && d < bd) { bd = d; best = o.key; } }
      if (best) return best;
    }
    return null;
  }
  function tapPlot(key: string) {
    const o = plots.get(key);
    if (o?.sprite && !opts.reduced() && !o.anim) { o.anim = { t0: performance.now(), dur: 170, kind: 'tap' }; anims.add(o); invalidate(); }
    opts.onPick(key);
  }

  const onVis = () => { if (!document.hidden) invalidate(); };
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(() => resize());
  function resize() {
    if (!hostEl) return;
    const w = hostEl.clientWidth || 1, h = hostEl.clientHeight || 1;
    const name: LayoutName = w / h >= 1.1 ? 'wide' : 'tall';
    if (w !== W0 || h !== H0 || !layout) renderer.setSize(w, h, false);
    W0 = w; H0 = h;
    if (name !== layout) { layout = name; buildWorld(name); for (const p of lastPlots) { clearPlotKey(p.key); buildPlot(p); } }
    fit(); invalidate();
  }

  function clearPlotKey(k: string) { const o = plots.get(k); if (o) { clearPlot(o); plots.delete(k); } }
  const api: Town = {
    attach(host) {
      if (hostEl !== host) {
        ro.disconnect(); hostEl = host; host.prepend(canvas); ro.observe(host);
        // focus on a label that sits outside the view pans the island to it
        host.addEventListener('focusin', e => {
          const el = (e.target as HTMLElement).closest<HTMLElement>('[data-pick]'), o = el && plots.get(el.dataset.pick!);
          if (!o) return; const [x, y] = toPx(o.top);
          if (x < 40 || x > W0 - 40 || y < 60 || y > H0 - 120) { pan.u += (x - W0 / 2) / (scale * zoom); pan.v -= (y - H0 / 2) / (scale * zoom); applyView(); invalidate(); }
        });
      }
      labels = new Map([...host.querySelectorAll<HTMLElement>('[data-pick]')].map(el => [el.dataset.pick!, el]));
      resize(); syncLabels(); host.classList.add('ready'); invalidate();
    },
    update(list) {
      lastPlots = list;
      let changed = false;
      // v16: the island grows. New land: rebuild the terrain around every open plot, then ease the camera out
      // from the old island to the new one while the new plots ring out.
      const land = new Set(list.map(p => p.key).filter(k => !BASE.has(k)));
      if ([...land].some(k => !landKeys.has(k)) || land.size !== landKeys.size) {
        const grew = list.filter(p => p.fresh && !landKeys.has(p.key)).map(p => p.key), was = { ...content }, first = false;
        landKeys = land;
        if (layout) {
          buildWorld(layout); for (const p of list) { clearPlotKey(p.key); buildPlot(p); }
          const now = { ...content };
          if (grew.length && !first && !opts.reduced() && was.u1 > was.u0) {
            content = { ...was }; fit();
            flashes.push({ m: new THREE.Object3D(), t0: performance.now() + 200, dur: 1600, step: k => {
              const e = Math.max(0, k), q = e < 0.5 ? 4 * e ** 3 : 1 - (-2 * e + 2) ** 3 / 2;
              content = { u0: was.u0 + (now.u0 - was.u0) * q, u1: was.u1 + (now.u1 - was.u1) * q, v0: was.v0 + (now.v0 - was.v0) * q, v1: was.v1 + (now.v1 - was.v1) * q };
              if (e >= 1) panBottom = true;
              fit(); syncLabels();
            } });
          } else fit();
          for (const k of grew) setTimeout(() => api.levelUp(k, true), opts.reduced() ? 0 : 900);
          changed = true;
        }
      }
      for (const p of list) { const o = plots.get(p.key); if (!o || o.sig !== sigOf(p)) { buildPlot(p); changed = true; } }
      for (const k of [...plots.keys()]) if (!list.some(p => p.key === k)) { clearPlot(plots.get(k)!); plots.delete(k); changed = true; }
      if (changed) shadowDirty();
      syncLabels(); invalidate();
    },
    levelUp(key, stageUp) {
      const o = plots.get(key); if (!o) return;
      const reduced = opts.reduced();
      const start = () => {
        if (!reduced && o.sprite) { o.anim = { t0: performance.now(), dur: 750, kind: 'drop' }; anims.add(o); }
        // A ring of light and dust runs out over the plaza from the platform.
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: stageUp ? 0xffd15c : 0xfff0c8, transparent: true, toneMapped: false, depthWrite: false, ...ADD }));
        ring.position.set(o.top.x, 0.3, o.top.z); scene.add(ring);
        const t0 = performance.now() + (reduced ? 0 : 230);
        flashes.push({ m: ring, t0, dur: reduced ? 400 : 900, step: k => { const kk = Math.max(0, k); ring.scale.setScalar(o.pr * (1 + kk * (stageUp ? 2.2 : 1.5))); (ring.material as THREE.MeshBasicMaterial).opacity = kk <= 0 ? 0 : (1 - kk) ** 1.5; } });
        if (!reduced) {
          const n = 28, pos = new Float32Array(n * 3), aA = new Float32Array(n * 4), aC = new Float32Array(n * 3), aS = new Float32Array(n);
          for (let i = 0; i < n; i++) { aC.set([1, 0.85, 0.6], i * 3); aS[i] = 0.25 + (i % 3) * 0.08; }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.BufferAttribute(aA, 4)); g.setAttribute('aC', new THREE.BufferAttribute(aC, 3)); g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
          const pts = new THREE.Points(g, ptsMat.clone()); pts.frustumCulled = false; scene.add(pts);
          flashes.push({ m: pts, t0, dur: 1000, step: k => { const kk = Math.max(0, k); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = o.pr * (0.9 + kk * 1.3 * (0.7 + 0.3 * ((i * 7) % 5) / 5)); pos.set([o.top.x + Math.cos(a) * r, 0.3 + Math.sin(kk * Math.PI) * 0.5 * ((i % 4) / 4), o.top.z + Math.sin(a) * r], i * 3); aC.set([(1 - kk) * 1, (1 - kk) * 0.85, (1 - kk) * 0.6], i * 3); } g.attributes.position.needsUpdate = true; g.attributes.aC.needsUpdate = true; } });
        }
        invalidate();
      };
      if (o.sprite || !o.p.art) start();
      else { const sig = o.sig; let n = 0; const wait = () => { if (o.sig !== sig || n++ > 60) return; if (o.sprite) start(); else setTimeout(wait, 50); }; wait(); }
    },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis);
      for (const o of plots.values()) clearPlot(o);
      plots.clear(); anims.clear(); labels.clear(); hostEl = null;
      for (const f of flashes) f.m.traverse(c => { const m = c as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material)?.dispose(); });
      flashes.length = 0;
      world.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); });
      disposables.forEach(d => d.dispose());
      // The cached plot art stays in memory for the next Town; only its GPU copy goes (it uploads again on first use).
      for (const a of artCache.values()) a.then(x => x.tex.dispose(), () => {});
      sun.shadow.dispose(); scene.clear(); renderer.renderLists.dispose();
      // Our own context loss below must not count as a failure of the Town.
      canvas.removeEventListener('webglcontextlost', onLost);
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
      delete (window as unknown as { __town3d?: unknown }).__town3d;
    },
  };
  return api;
}
