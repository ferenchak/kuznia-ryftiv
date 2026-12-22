// v15 Town in 3D: an isometric base on a floating island, lazy-loaded from main.ts (homeView).
// One WebGLRenderer, one orthographic camera at a fixed iso angle (PITCH down, 45° yaw). Drag pans, wheel and pinch zoom
// within bounds, a tap picks a plot (alpha-tested raycast on the art, then the platform under the pointer).
// World (v17): a stepped rock island under one textured ground (grass, slate cobble paths, dug earth, mixed by a painted
// mask), low stone footings under buildings, building sites on open plots, Poly Haven props as InstancedMeshes, lamps
// and the Rift as a glowing crack at the back with rising motes.
// Buildings are the painted b-<id>-<stage>-sm cut-outs as camera-facing billboards. In an orthographic view a billboard
// can slide toward the camera without changing size or place on screen, so each one is pushed forward by SHIFT and never
// cuts into its own platform. An upright twin of each billboard (layer 1, seen only by the shadow camera) casts the shadow.
// Rendering is on demand: every frame while dragging or animating, ~24 fps for the rift motes otherwise, nothing when
// the canvas is off the page or the tab is hidden. Shadows are re-rendered only when something on the island changes.
// HTML labels (plaques, timers, the vault button) live in main.ts; this module only moves them to their plots.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export type PlotState = 'built' | 'empty' | 'locked' | 'building' | 'ready';
export type PlotKind = 'big' | 'bld' | 'chest' | 'npc' | 'tap';
export interface TownPlot { key: string; kind: PlotKind; art?: string; scale?: number; state: PlotState; ring?: boolean; /** built level */ lv?: number;
  /** v16: this plot's land has just risen: the island eases out to show it. */
  fresh?: boolean }
export interface TownOpts { onPick(key: string): void; reduced(): boolean; onFail(): void;
  /** v21: a long press on a building (main.ts offers to move it). */
  onHold?(key: string): void }
export type Spot2 = [number, number];
export interface Prologue {
  /** Wide land, no buildings, the hero lying on the far side of the road. */
  open(): Promise<void>;
  /** The seam opens across the land. */
  crack(): Promise<void>;
  /** Resolves once the player has dragged the hero over the seam onto our side. hint(on) shows where to drag. */
  cross(hint: (x: number, y: number) => void): Promise<void>;
  /** The far land falls away; our shard settles. */
  tear(): Promise<void>;
  /** Back to the island with its buildings. */
  close(): void;
}
export interface Town {
  /** Move the canvas into a freshly rendered host (main.ts re-renders the view often) and re-read its labels. */
  attach(host: HTMLElement): void;
  update(plots: TownPlot[]): void;
  /** The level-up moment: the new art drops onto its platform, dust rings out. */
  levelUp(key: string, stageUp: boolean): void;
  /** v21 build anywhere: the player's own spots (null = the designed layout) and the shard's size (0..2, grows with the Keep). */
  setLayout(pos: Record<string, Spot2> | null, stage: number): void;
  /** v38 painted Town: the mist lifts off the newest pad. */
  showPad?(): void;
  /** v23: the first free spot for a plot of this kind (front of the shard first), or null when the shard is full. */
  freeSpot(key: string): Spot2 | null;
  /** v21: lift a building; a ghost follows taps and drags over a snap grid. cb says whether the spot is free. */
  beginMove(key: string, cb: (ok: boolean) => void): boolean;
  /** Put it down (commit and the spot is free: returns the spot) or drop the move. */
  endMove(commit: boolean): Spot2 | null;
  /** v21 prologue: the island before the Rift took the rest of the land. Each beat resolves when it has played. */
  prologue(heroArt: string): Prologue;
  /** v21: show only this plot's building (the others stand as empty sites); null brings them back, one by one. */
  solo(key: string | null): void;
  dispose(): void;
  /** v29 painted Town: every plot's saved spot (a swap moves two buildings at once). */
  layoutNow?(): Record<string, Spot2>;
  /** v29: this plot is part of the painting and cannot move (the Keep, the Listening Well). */
  fixed?(key: string): boolean;
  /** v29: what the move bar says. */
  moveSay?: string;
}

const PITCH = 48 * Math.PI / 180, // v27: steeper, closer to a top view (owner); was 33°
  SP = Math.sin(PITCH), CP = Math.cos(PITCH), SQ = Math.SQRT1_2;
const PH = 0.14;          // v17: footing top above the ground (a low slab, no drum)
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
    vault: [-2.1, -2.7], sluice: [2.4, -2.2], plot: [-2.4, -6.7], market: [2.2, -7.2], relics: [-0.3, -10.4],
    // v16: land the Rift gives back as the Keep grows (main.ts sends these plots only once their land is open)
    armory: [-2.6, -12.1], shrine: [2.9, -12.4], workshop: [-2.6, -16.8], beacon: [3.1, -18.4] },
  wide: { rift: [0, 9.0], furnace: [-3.6, 6.2], hall: [3.6, 6.2], keep: [0, 3.2], gate: [-7.0, 3.0], tower: [7.0, 3.0],
    vault: [-3.8, 0.1], sluice: [3.9, -0.1], plot: [-6.6, -1.9], market: [6.6, -3.6], relics: [0, -4.3],
    armory: [-11.0, 5.0], shrine: [11.0, 5.0], workshop: [-10.6, -4.2], beacon: [10.6, -4.2] },
};
const KIND: Record<LayoutName, Record<PlotKind, { ws: number; pr: number }>> = {
  tall: { big: { ws: 4.4, pr: 1.55 }, bld: { ws: 3.55, pr: 1.25 }, chest: { ws: 1.2, pr: 0.9 }, npc: { ws: 1.0, pr: 1.05 }, tap: { ws: 2.3, pr: 1.0 } },
  wide: { big: { ws: 4.6, pr: 1.75 }, bld: { ws: 3.7, pr: 1.38 }, chest: { ws: 1.3, pr: 0.95 }, npc: { ws: 1.1, pr: 1.15 }, tap: { ws: 2.4, pr: 1.05 } },
};
/** Plots that stand on the first island; the rest appear with the land they stand on. */
const BASE = new Set(['keep', 'furnace', 'hall', 'gate', 'tower', 'vault', 'sluice', 'plot', 'market', 'relics']);
/** v23: Rift Taps are keyed tap1, tap2, ... */
const kindOf = (k: string): PlotKind => k.startsWith('tap') ? 'tap' : KIND_OF[k] ?? 'bld';
const KIND_OF: Record<string, PlotKind> = { keep: 'big', plot: 'npc' }; // v20: the Vault is a building now, the Temple of Keys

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
// v17 round 3: the Rift is a fissure sunk into the island. aE runs across it: 3 the scorched foot of the lip, 2 the stone
// crest, 1 the top of the inner wall (ink), 0.5 the wall lit violet from below, 0 the cyan seam of light at the bottom.
// Colours are written as display values (no tone mapping): ink, gunmetal, violet #9b5cff, cyan #3fe6ff.
const CRACK_VS = `attribute float aE; varying float vE; varying vec3 vW; void main(){ vE=aE; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const CRACK_FS = `uniform float uT; varying float vE; varying vec3 vW;
void main(){ float f=.9+.1*sin(uT*1.6+vW.x*1.3-vW.z*1.1);
  vec3 ink=vec3(.078,.094,.141), gun=vec3(.227,.259,.322), vi=vec3(.608,.361,1.), cy=vec3(.247,.902,1.);
  vec3 c;
  if(vE>=2.) c=mix(vec3(.3,.27,.25)+vi*.08, vec3(.36,.33,.28), vE-2.);
  else if(vE>=1.) c=mix(ink*1.1, gun*.95, smoothstep(1.,2.,vE));
  else if(vE>=.5) c=mix(mix(vi*1.3,cy*1.15,.4)*f, ink, smoothstep(.5,1.,vE)*smoothstep(.5,1.,vE));
  else c=mix(mix(vec3(1.25,1.35,1.35),cy*1.2,smoothstep(0.,.25,vE))*f, mix(vi*1.3,cy*1.15,.4)*f, smoothstep(.25,.5,vE));
  gl_FragColor=vec4(c,1.); }`;
// Points: a = (phase, speed, rise, kind). kind 0 = still halo, 1 = mote rising from the crack.
const PTS_VS = `uniform float uT; uniform float uPx; attribute vec4 aA; attribute vec3 aC; attribute float aS; varying vec3 vC; varying float vA;
void main(){ vec3 p=position; float a=1.;
  if(aA.w>.5){ float k=fract(uT*aA.y+aA.x); p.y+=k*aA.z; p.x+=sin(uT*.9+aA.x*6.3)*.25*k; p.z+=cos(uT*.7+aA.x*4.1)*.25*k; a=smoothstep(0.,.15,k)*(1.-smoothstep(.6,1.,k)); }
  vC=aC; vA=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); gl_PointSize=aS*uPx; }`;
const PTS_FS = `varying vec3 vC; varying float vA; void main(){ vec2 d=gl_PointCoord-.5; float r=length(d)*2.; float g=pow(max(0.,1.-r),2.2); gl_FragColor=vec4(vC*g*vA,1.); }`;

// ---------- v17 environment: Poly Haven (CC0) textures and props, reworked toward the palette (art-src/town) ----------
// The island draws at once with flat palette colours and procedural stand-ins; the textures (public/tex/town) and the
// props GLB (public/models/town/props.glb) swap in when they arrive. A missing file leaves the stand-in.
type TexName = 'grass' | 'grass2' | 'path' | 'path_n' | 'dirt' | 'cliff' | 'wood' | 'metal';
const TEX_NAMES: TexName[] = ['grass', 'grass2', 'path', 'path_n', 'dirt', 'cliff', 'wood', 'metal'];
// stand-in colours: about the mean of each texture, so nothing jumps when it arrives
const TEX_FLAT: Record<TexName, number> = { grass: 0x627a52, grass2: 0x58683f, path: 0x878d9c, path_n: 0x8080ff, dirt: 0x6a5c50, cliff: 0x7a8090, wood: 0x6b5646, metal: 0x4e5666 };
const texCache = new Map<TexName, Promise<THREE.Texture>>();
function loadTex(n: TexName) {
  if (!texCache.has(n)) texCache.set(n, new THREE.TextureLoader().loadAsync(`/tex/town/${n}.webp?v=1`).then(t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = n.endsWith('_n') ? THREE.NoColorSpace : THREE.SRGBColorSpace; return t;
  }));
  return texCache.get(n)!;
}
interface Part { geo: THREE.BufferGeometry; mat: THREE.Material; local: THREE.Matrix4 }
let propsP: Promise<Map<string, Part[]>> | null = null;
function loadProps() {
  propsP ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/town/props.glb?v=1').then(g => {
    const out = new Map<string, Part[]>();
    g.scene.updateMatrixWorld(true);
    for (const node of g.scene.children) {
      const parts: Part[] = [];
      node.traverse(c => {
        const m = c as THREE.Mesh; if (!m.isMesh) return;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat.map) mat.map.anisotropy = 4;
        // grass cards: alpha cut-out instead of blending, so tufts need no sorting and write depth
        if (mat.transparent) { mat.transparent = false; mat.alphaTest = 0.5; mat.side = THREE.DoubleSide; }
        // grass cards lit like the ground under them (normals up), so a tuft reads as grass and not as a dark weed
        if (/^(tuft|fern)/.test(mat.name)) { mat.color.setScalar(1.25); const n = m.geometry.getAttribute('normal'); if (n) { for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); n.needsUpdate = true; } }
        if (mat.name === 'stone') mat.color.setScalar(1.2);
        if (mat.name === 'lantern_glow') { mat.color.set(0xffb35a); mat.emissive.set(0xffb35a); mat.emissiveIntensity = 1.4; }
        parts.push({ geo: m.geometry, mat, local: m.matrixWorld.clone() });
      });
      out.set(node.name, parts);
    }
    return out;
  });
  return propsP;
}
/** One prop placement: a world matrix and an optional tint (multiplied into the material colour). */
interface Inst { m: THREE.Matrix4; c?: THREE.Color }
// Ground: one textured top for the whole island. A mask (R path, G dug earth, B distance from the rim, A contact shade)
// mixes grass, slate cobble and earth; the path edge breaks along the cobbles, the grass darkens to earth at the rim.
const GROUND_HEAD = `uniform sampler2D tGrass, tGrass2, tPath, tPathN, tDirt, tMask, tHole; uniform vec4 uBox; uniform vec2 uKeep; varying vec3 vWP; float gPath = 0.;
float gH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gH(i), gH(i + vec2(1, 0)), f.x), mix(gH(i + vec2(0, 1)), gH(i + vec2(1, 1)), f.x), f.y); }
`;
const GROUND_MAP = `{
  vec2 wuv = vWP.xz;
  if (texture2D(tHole, (wuv - uBox.xy) * uBox.zw).r > .5) discard;
  vec4 mk = texture2D(tMask, (wuv - uBox.xy) * uBox.zw);
  // v28 (owner key art "Grow the town"): a dusty ochre plateau, not grass. Two scales of noise lay darker trodden
  // patches and paler blown dust over the dirt texture; the rim falls to dark earth.
  float nv = gN(wuv * .45) * .6 + gN(wuv * 1.7 + 7.) * .3 + gN(wuv * 5.3 + 3.) * .1;
  vec3 d0 = texture2D(tDirt, wuv * .36).rgb, d1 = texture2D(tDirt, wuv * .11 + .37).rgb;
  float lum = dot(mix(d0, d1, .4), vec3(.3, .59, .11));
  vec3 dust = mix(vec3(.16, .11, .065), vec3(.33, .23, .12), smoothstep(.2, .85, nv)) * (.6 + 1.1 * lum);
  dust = mix(dust, vec3(.11, .11, .045), smoothstep(.62, .85, gN(wuv * .55 + 63.)) * .55);
  dust = mix(dust, vec3(.22, .16, .1), smoothstep(.55, .9, gN(wuv * .7 + 21.)) * .6);
  dust = mix(dust, vec3(.24, .22, .2), smoothstep(.7, .95, gN(wuv * 1.3 + 40.)) * .35);
  vec3 col = mix(vec3(.05, .03, .02), dust, smoothstep(.05, .85, mk.b) * (.55 + .45 * smoothstep(.3, .9, mk.b)));
  col = mix(col, vec3(.3, .22, .14) * (.8 + .5 * lum), smoothstep(.38, .62, mk.g + (nv - .5) * .4));
  col = mix(col, vec3(.11, .11, .035) * (.8 + .6 * lum), smoothstep(.4, .65, gN(wuv * .6 + 63.)) * (1. - smoothstep(.7, 1., mk.b)) * .95);
  col = mix(col, vec3(.6, .41, .2) * (.85 + .4 * lum), (1. - smoothstep(3.2, 6.8, length(wuv - uKeep))) * .95);
  { float cr = abs(gN(wuv * 1.1 + 5.) - gN(wuv * 1.1 + 17.)); col *= 1. - .2 * (1. - smoothstep(.0, .012, cr)) * smoothstep(.3, .7, mk.b) * smoothstep(.45, .7, gN(wuv * .3 + 9.)); }
  // lanes: paler, finer packed dust with a soft edge
  gPath = smoothstep(.45, .7, mk.r + (nv - .5) * .35) * smoothstep(.1, .45, mk.b);
  { float pm = mk.r + (nv - .5) * .35, edge = smoothstep(.3, .47, pm) * (1. - smoothstep(.5, .7, pm)) * smoothstep(.1, .45, mk.b);
    col = mix(col, col * .5, edge * .8); // v28b: the worn lane is pale packed dust with a darker trodden edge
    col = mix(col, vec3(.82, .6, .34) * (.85 + .35 * lum), gPath * .8); }
  col *= .68 + .6 * smoothstep(.25, .75, gN(wuv * .16 + 81.));
  col = mix(col, col * vec3(.72, .7, .74), smoothstep(.55, .75, gN(wuv * .22 + 140.)) * .8);
  col *= .92 + .16 * gN(wuv * .09 + 300.);
  diffuseColor.rgb *= col * vec3(.55, .52, .55) * (1. - .75 * mk.a);
}`;
const GROUND_NOR = `if (gPath > 9.) { vec3 pn = texture2D(tPathN, vWP.xz * .5).xyz * 2. - 1.; pn.xy *= gPath; normal = normalize((viewMatrix * vec4(normalize(vec3(pn.x, pn.z, pn.y)), 0.)).xyz); }`;
// Cliffs: the rock texture projected from three sides (the cliff mesh has no usable UVs), over the tier colours.
const CLIFF_HEAD = `uniform sampler2D tCliff, tHole; uniform vec4 uBox; varying vec3 vWP; varying vec3 vWN;\n`;
const CLIFF_MAP = `{ if (vWP.y > -.08 && texture2D(tHole, (vWP.xz - uBox.xy) * uBox.zw).r > .5) discard;
  vec3 bw = pow(abs(normalize(vWN)), vec3(4.)); bw /= bw.x + bw.y + bw.z;
  vec3 tc = texture2D(tCliff, vWP.zy * .3).rgb * bw.x + texture2D(tCliff, vWP.xz * .3).rgb * bw.y + texture2D(tCliff, vWP.xy * .3).rgb * bw.z;
  diffuseColor.rgb *= tc * 5.6; }`;
const WP_VS = (n: boolean) => `#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;${n ? '\nvWN = normalize(mat3(modelMatrix) * objectNormal);' : ''}`;

// Building sites: what lies ready on each open plot, by building (props from the GLB or stand-in boxes).
// [prop, du, dv (screen-aligned offsets from the pile's corner), turn, scale or box size, lift]
type PileItem = [string, number, number, number, number | [number, number, number], number?];
const PLANKS: PileItem[] = [['box_wood', 0.42, -0.04, 0.75, [0.62, 0.035, 0.11]], ['box_wood', 0.43, -0.02, 0.72, [0.6, 0.035, 0.11], 0.035], ['box_wood', 0.41, -0.06, 0.8, [0.56, 0.035, 0.1], 0.07]];
const BLOCKS: PileItem[] = [['box_stone', 0, 0, 0.12, [0.3, 0.13, 0.3]], ['box_stone', 0.02, 0.01, 0.55, [0.25, 0.12, 0.25], 0.13], ['box_stone', 0.03, 0.01, 0.2, [0.19, 0.11, 0.19], 0.25]];
const PILES: Record<string, PileItem[]> = {
  armory: [['crate', 0, 0, 0.4, 0.5], ['crate', 0.02, 0.01, 0.15, 0.42, 0.175], ['box_metal', 0.44, -0.1, 0.7, [0.36, 0.03, 0.26]], ['box_metal', 0.45, -0.08, 0.62, [0.34, 0.03, 0.24], 0.03], ['box_metal', 0.43, -0.11, 0.82, [0.3, 0.03, 0.22], 0.06]],
  shrine: [['stone', 0, 0, 0, 2.4], ['stone', 0.15, 0.06, 1, 1.9], ['stone', -0.1, 0.11, 2, 1.7], ['rock_c', 0.12, 0.16, 0.5, 0.15]], // v20 r6: no lantern (it lit up over the plaque)
  workshop: [['toolchest', 0, 0, 0.5, 0.48], ...PLANKS],
  beacon: [...BLOCKS, ['box_brass', 0.38, -0.1, 0.6, [0.18, 0.05, 0.08]], ['box_brass', 0.4, -0.05, 0.6, [0.18, 0.05, 0.08]], ['box_brass', 0.39, -0.075, 0.62, [0.18, 0.05, 0.08], 0.05]],
  gate: [['barrel', 0, 0, 0.3, 0.42], ['barrel', 0.36, 0.05, 1.2, 0.38], ['crate', 0.22, -0.26, 0.9, 0.42]],
  furnace: [['firepit', 0, 0, 0, 0.32], ['box_stone', 0.42, -0.08, 0.3, [0.28, 0.12, 0.2]], ['box_stone', 0.44, -0.05, 0.9, [0.26, 0.11, 0.18], 0.12]],
  hall: [['crate', 0, 0, 0.2, 0.48], ...PLANKS],
  tower: [...BLOCKS, ['lantern', 0.34, -0.12, 0.2, 0.6]],
  sluice: [['barrel', 0, 0, 0.2, 0.42], ...PLANKS],
  market: [['crate', 0, 0, 0.3, 0.46], ['barrel', 0.34, 0.02, 0.5, 0.4]],
  keep: BLOCKS,
};
const isV22 = (u?: string) => !!u && u.includes('/img/v22/');
const NOCAST = new Set(['tuft', 'tuft_tall', 'fern', 'string', 'stone']);
interface PlotObj {
  key: string; p: TownPlot; sig: string; top: THREE.Vector3; pr: number; ws: number;
  sprite?: THREE.Mesh; caster?: THREE.Mesh; extra: THREE.Object3D[]; art?: Art; ring?: THREE.Mesh; arena?: THREE.Mesh;
  /** v17: instanced props on this plot (stones, stakes, the material pile); footed: stands on a footing */
  decor: Map<string, Inst[]>; footed: boolean;
  anim?: { t0: number; dur: number; kind: 'drop' | 'tap' }; base?: THREE.Vector3; hs: number; topY: number; sbY: number;
}

export function createTown(opts: TownOpts): Town | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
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
  const hemi = new THREE.HemisphereLight(0xa9b2e8, 0x4a3a2a, 1.15); scene.add(hemi); // v28: a night sky over warm dust
  const sun = new THREE.DirectionalLight(0xffdcb0, 2.7);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  sun.shadow.camera.layers.enable(1); sun.shadow.intensity = 0.6;
  scene.add(sun, sun.target);
  const riftLight = new THREE.PointLight(0x9a7cff, 2, 2.4, 1.6); scene.add(riftLight);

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

  // ---------- v17 environment materials ----------
  const flat = (hex: number, lin: boolean) => { const t = new THREE.DataTexture(new Uint8Array([hex >> 16 & 255, hex >> 8 & 255, hex & 255, 255]), 1, 1); t.colorSpace = lin ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return track(t); };
  const texU = Object.fromEntries(TEX_NAMES.map(n => [n, { value: flat(TEX_FLAT[n], n.endsWith('_n')) as THREE.Texture }])) as Record<TexName, { value: THREE.Texture }>;
  const MN = 512, maskData = new Uint8Array(MN * MN * 4);
  const maskTex = track(new THREE.DataTexture(maskData, MN, MN)); maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter; maskTex.needsUpdate = true;
  const uBox = { value: new THREE.Vector4(0, 0, 1, 1) }, uKeep = { value: new THREE.Vector2() };
  const holeData = new Uint8Array(MN * MN * 4);
  const holeTex = track(new THREE.DataTexture(holeData, MN, MN)); holeTex.magFilter = holeTex.minFilter = THREE.NearestFilter; holeTex.needsUpdate = true;
  const groundMat = track(new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 }));
  groundMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { tGrass: texU.grass, tGrass2: texU.grass2, tPath: texU.path, tPathN: texU.path_n, tDirt: texU.dirt, tMask: { value: maskTex }, tHole: { value: holeTex }, uBox, uKeep });
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', WP_VS(false));
    sh.fragmentShader = GROUND_HEAD + sh.fragmentShader.replace('#include <map_fragment>', GROUND_MAP).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + GROUND_NOR);
  };
  const cliffMat = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true }));
  cliffMat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { tCliff: texU.cliff, tHole: { value: holeTex }, uBox });
    sh.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', WP_VS(true));
    sh.fragmentShader = CLIFF_HEAD + sh.fragmentShader.replace('#include <map_fragment>', CLIFF_MAP);
  };
  // footings: dressed slate with a cobble top; stand-in boxes for timber, cut stone, sheet iron, brass and string
  const footMat = track(new THREE.MeshStandardMaterial({ map: texU.path.value, normalMap: texU.path_n.value, normalScale: new THREE.Vector2(0.7, 0.7), color: 0xc8cedb, roughness: 0.9 }));
  const blockMat = track(new THREE.MeshStandardMaterial({ map: texU.cliff.value, color: new THREE.Color(3.4, 3.4, 3.6), roughness: 0.92 }));
  const woodMat = track(new THREE.MeshStandardMaterial({ map: texU.wood.value, roughness: 0.85 }));
  const metalMat = track(new THREE.MeshStandardMaterial({ map: texU.metal.value, roughness: 0.5, metalness: 0.5 }));
  const stringMat = track(new THREE.MeshStandardMaterial({ color: 0xe6dcc0, roughness: 0.8 }));
  const ringMat = track(new THREE.MeshBasicMaterial({ color: 0xe0b060, toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false }));
  [groundMat, cliffMat, footMat, blockMat, woodMat, metalMat, stringMat, ringMat].forEach(m => shared.add(m));
  // ---------- v28 (owner key art "Grow the town"): runic stone circles, the circuit arena, iron and lanterns ----------
  // Every plot is a round slab of worn grey stone: a raised outer band carved with runes that glow (violet or cyan),
  // a thin inner groove and a plain centre where the building stands. The Keep stands on a wider arena floor cut with
  // cyan circuit lines. Albedo and glow are painted once on canvases; the glow is the material's emissive map.
  const GLYPHS = ['M-4 6L0-6L4 6M-2 1h4', 'M-4-6v12M-4 0l6-6M-4 0l6 6', 'M0-6v12M-4-3l8 6M4-3l-8 6', 'M-4-6h8L-4 6h8', 'M-3-6v12M-3-6l6 3l-6 3', 'M-4 6V-6l8 12V-6', 'M0-6L-4 0L0 6L4 0Z', 'M-4-6l8 12M4-6L0 0', 'M-4-4a4 4 0 1 0 8 0M0 0v6', 'M-4 6l4-12l4 12M-4-2h8'];
  const stoneDisc = (size: number, seed: number, arena: boolean) => (g: CanvasRenderingContext2D) => {
    const c = size / 2, R = rng(seed);
    g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
    const base = g.createRadialGradient(c, c * 0.8, 0, c, c, c); base.addColorStop(0, arena ? '#7a7c88' : '#565262'); base.addColorStop(1, arena ? '#525462' : '#4a4652');
    g.fillStyle = base; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
    // worn speckle and a few flagstone joints
    for (let i = 0; i < size * 6; i++) { const a = R() * 7, r = Math.sqrt(R()) * c * 0.98; g.fillStyle = R() < 0.5 ? '#00000018' : '#ffffff10'; g.fillRect(c + Math.cos(a) * r, c + Math.sin(a) * r, 1 + R() * 3, 1 + R() * 3); }
    g.strokeStyle = '#2a262838'; g.lineWidth = size / 240;
    for (let i = 0; i < 9; i++) { const a = R() * 7; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.2, c + Math.sin(a) * c * 0.2); g.lineTo(c + Math.cos(a + (R() - 0.5) * 0.3) * c * 0.8, c + Math.sin(a + (R() - 0.5) * 0.3) * c * 0.8); g.stroke(); }
    const ring = (r: number, w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); };
    const band = (r0: number, r1: number, fill: string) => { g.fillStyle = fill; g.beginPath(); g.arc(c, c, r1, 0, 7); g.arc(c, c, r0, 0, 7, true); g.fill(); };
    const joints = (r0: number, r1: number, n: number, off: number) => { g.strokeStyle = '#1a181c'; g.lineWidth = size / 200;
      for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2 + (R() - 0.5) * 0.05; g.beginPath(); g.moveTo(c + Math.cos(a) * c * r0, c + Math.sin(a) * c * r0); g.lineTo(c + Math.cos(a) * c * r1, c + Math.sin(a) * c * r1); g.stroke(); } };
    if (arena) {
      band(c * 0.8, c * 0.995, '#4c4c58'); ring(c * 0.8, size / 90, '#1e1b1d'); ring(c * 0.985, size / 110, '#1e1b1d'); joints(0.8, 0.985, 16, 0);
      ring(c * 0.58, size / 150, '#25222a'); ring(c * 0.32, size / 120, '#25222a'); g.fillStyle = '#6a676e'; g.beginPath(); g.arc(c, c, c * 0.3, 0, 7); g.fill();
      return;
    }
    // v28 r6, after the key art's pads: a curb of dark dressed blocks, a rune band, a brass ring, a worn centre
    band(c * 0.87, c * 0.995, '#626068'); joints(0.87, 0.995, 14, 0);
    ring(c * 0.988, size / 120, '#141216'); ring(c * 0.87, size / 100, '#141216'); ring(c * 0.975, size / 260, '#ffffff30');
    band(c * 0.6, c * 0.87, '#45434c'); joints(0.6, 0.87, 10, 0.5); ring(c * 0.86, size / 300, '#ffffff18');
    band(c * 0.555, c * 0.6, '#7a5e36'); ring(c * 0.6, size / 300, '#2a1c0c'); ring(c * 0.555, size / 260, '#2a1c0c'); ring(c * 0.585, size / 400, '#d8b07055');
  };
  const runeGlow = (size: number, seed: number, arena: boolean) => (g: CanvasRenderingContext2D) => {
    const c = size / 2, R = rng(seed);
    g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
    g.lineCap = g.lineJoin = 'round';
    const n = arena ? 0 : 8;
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * Math.PI * 2, x = c + Math.cos(a) * c * 0.735, y = c + Math.sin(a) * c * 0.735;
      g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); const k = size / 185; g.scale(k, k);
      const path = new Path2D(GLYPHS[Math.floor(R() * GLYPHS.length)]);
      g.shadowColor = '#fff'; g.shadowBlur = 6; g.strokeStyle = '#fff'; g.lineWidth = 2.3; g.stroke(path); g.restore();
    }
    if (arena) {
      // circuit lines: traces run out from the centre ring in branches and end in pads, like the key art's arena floor
      g.shadowColor = '#fff'; g.shadowBlur = size / 160; g.strokeStyle = '#fff'; g.lineWidth = size / 200;
      const ring = (r: number) => { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); };
      ring(c * 0.5);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2 + Math.PI / 8, ca = Math.cos(a), sa = Math.sin(a);
        g.beginPath(); g.moveTo(c + ca * c * 0.4, c + sa * c * 0.4); g.lineTo(c + ca * c * 0.93, c + sa * c * 0.93); g.stroke();
        for (const e of [-1, 1]) {
          // a right-angle branch: out sideways from the spoke, then parallel to it, ending in a pad
          const r0 = c * (0.55 + R() * 0.1), d = c * 0.1 * e, px = -sa * d, py = ca * d, r1 = c * (0.86 + R() * 0.05);
          g.beginPath(); g.moveTo(c + ca * r0, c + sa * r0); g.lineTo(c + ca * r0 + px, c + sa * r0 + py); g.lineTo(c + ca * r1 + px, c + sa * r1 + py); g.stroke();
        }
        
      }
    }
  };
  const discTex = [0, 1, 2].map(i => track(canvasTex(512, 512, stoneDisc(512, 31 + i, false))));
  const glowTexR = [0, 1, 2].map(i => track(canvasTex(512, 512, runeGlow(512, 57 + i, false))));
  const arenaTex = track(canvasTex(1024, 1024, stoneDisc(1024, 5, true))), arenaGlow = track(canvasTex(1024, 1024, runeGlow(1024, 9, true)));
  [...discTex, ...glowTexR, arenaTex, arenaGlow].forEach(t => { t.anisotropy = 8; });
  const RUNE_COL = [0x8f7cff, 0x4fe8ff];
  const runeMats = new Map<string, THREE.MeshStandardMaterial>();
  const runeMat = (v: number, tone: number, lit: number, arena: boolean) => {
    const k = `${v}|${tone}|${lit}|${arena}`; let m = runeMats.get(k);
    if (!m) { m = track(new THREE.MeshStandardMaterial({ color: arena ? new THREE.Color(0.82, 0.85, 0.92) : new THREE.Color(1.45, 1.5, 1.65), map: arena ? arenaTex : discTex[v % 3], emissiveMap: arena ? arenaGlow : glowTexR[v % 3], emissive: arena ? 0x3fe6ff : RUNE_COL[tone], emissiveIntensity: lit * (arena ? 0.32 : 1), roughness: 0.92, metalness: 0 }));
      shared.add(m); runeMats.set(k, m); }
    return m;
  };
  const slabSide = track(new THREE.MeshStandardMaterial({ map: texU.cliff.value, color: new THREE.Color(1.7, 1.62, 1.6), roughness: 0.95 })); shared.add(slabSide);
  /** A rune circle at (x, z): radius r, top at height h (a low slab when h > 0.03). */
  function runeCircle(x: number, z: number, r: number, h: number, v: number, tone: number, lit: number, arena = false) {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CircleGeometry(r, 64).rotateX(-Math.PI / 2).rotateY(v * 0.7), runeMat(v, tone, lit, arena));
    top.position.y = h; top.receiveShadow = true; g.add(top);
    const sh = Math.max(0.03, h);
    const side = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.06, sh + 0.04, 64, 1, true).translate(0, sh / 2 - 0.02, 0), slabSide);
    side.receiveShadow = true; side.castShadow = true; g.add(side);
    g.position.set(x, 0, z); return g;
  }
  for (const n of TEX_NAMES) loadTex(n).then(t => {
    if (!alive) return;
    texU[n].value = t;
    if (n === 'path') footMat.map = t; if (n === 'path_n') footMat.normalMap = t; if (n === 'cliff') { blockMat.map = t; slabSide.map = t; }
    if (n === 'wood') woodMat.map = t; if (n === 'metal') metalMat.map = t;
    shadowDirty();
  }).catch(() => { /* the flat colour stays */ });

  // ---------- v17 props: one InstancedMesh per prop part for the whole island ----------
  const unitBox = track(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const unitCyl = track(new THREE.CylinderGeometry(0.5, 0.5, 1, 12).translate(0, 0.5, 0));
  const unitRock = track((() => { const g = new THREE.DodecahedronGeometry(0.5, 0), p = g.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(0.85 + 0.3 * hash3(v.x * 5, v.y * 5, v.z * 5)); p.setXYZ(i, v.x, v.y + 0.5, v.z); }
    g.computeVertexNormals(); return g; })());
  const sc = (x: number, y: number, z: number) => new THREE.Matrix4().makeScale(x, y, z);
  // v20 trees: a gothic pine (three stacked crooked cones on a dark trunk) and a mossy oak (lumpy canopy blobs).
  // Colour darkens toward the bottom of each tier and the inside of the canopy, so they read lit from above.
  const jitter = (g: THREE.BufferGeometry, amt: number, seed: number) => { const p = g.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const h = hash3(v.x * 7 + seed, v.y * 7, v.z * 7) - 0.5; p.setXYZ(i, v.x * (1 + h * amt), v.y + h * amt * 0.3, v.z * (1 + h * amt)); } return g; };
  const merge = (gs: THREE.BufferGeometry[]) => track(mergeGeometries(gs));
  const bark = (p: THREE.Vector3, _n: THREE.Vector3, c: THREE.Color) => c.copy(col(0x4a3d36)).multiplyScalar(0.8 + 0.3 * hash3(p.x * 9, p.y * 9, p.z * 9));
  const pineGeo = merge([
    paint(new THREE.CylinderGeometry(0.05, 0.08, 0.42, 6).translate(0, 0.21, 0), bark),
    ...[[0.5, 0.7, 0.3], [0.38, 0.6, 0.72], [0.24, 0.5, 1.08]].map(([r, h, y], i) => paint(jitter(new THREE.ConeGeometry(r, h, 7, 1).translate(0, y + h / 2, 0), 0.18, i), (p, n, c) => {
      const t = Math.min(1, Math.max(0, (p.y - y) / h)); c.copy(col(0x203430)).lerp(col(0x5f8064), 0.2 + 0.6 * t).multiplyScalar(0.9 + 0.2 * hash3(p.x * 5, p.y * 5, p.z * 5) + 0.12 * Math.max(0, n.y)); })),
  ]);
  const oakGeo = merge([
    paint(new THREE.CylinderGeometry(0.06, 0.1, 0.62, 6).translate(0, 0.31, 0), bark),
    ...[[0, 0.86, 0, 0.42], [0.22, 0.74, 0.12, 0.3], [-0.2, 0.78, -0.1, 0.32], [0.05, 1.08, -0.06, 0.3]].map(([x, y, z, r], i) => paint(jitter(new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), 0.12, i + 4), (p, n, c) => {
      c.copy(col(0x445c3c)).lerp(col(0x9aab6c), 0.25 + 0.6 * Math.max(0, n.y) + 0.2 * (p.y - 0.6)).multiplyScalar(0.9 + 0.2 * hash3(p.x * 5, p.y * 5, p.z * 5)); })),
  ]);
  // Rift crystals: a cluster of long cut shards, lit from within (emissive), cyan with a violet core.
  const crystalGeo = merge([[0, 0, 0, 0.5, 0, 0.1], [0.12, 0, 0.05, 0.34, 0.5, 0.35], [-0.1, 0, 0.06, 0.28, -0.4, -0.3], [0.03, 0, -0.12, 0.24, 0.2, -0.45]].map(([x, , z, h, rx, rz], i) =>
    paint(new THREE.OctahedronGeometry(0.5, 0).scale(0.16, h * 1.6, 0.16).translate(0, h * 0.62, 0).rotateZ(rz * 0.6).rotateX(rx * 0.6).translate(x, 0, z), (p, n, c) => {
      c.copy(col(0x3fe6ff)).lerp(col(0x9b5cff), Math.max(0, 0.6 - p.y) * 0.8 + 0.15 * i).multiplyScalar(0.75 + 0.35 * Math.max(0, n.y + 0.3)); })));
  const crystalMat = track(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.25, metalness: 0.1, emissive: 0x2a6f8a, emissiveIntensity: 0.9 }));
  shared.add(crystalMat);
  // v22 (owner concept 01): lavender clusters, low stone walls with lantern posts
  const flowerGeo = merge([
    ...[[0, 0, 0, 0.2], [0.16, 0, 0.08, 0.15], [-0.14, 0, 0.06, 0.16], [0.04, 0, -0.14, 0.14]].map(([x, , z, r], i) => paint(jitter(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.8, 1).translate(x, r * 0.7, z), 0.2, i + 9), (p, n, c) => {
      c.copy(col(0x4a6a34)).lerp(col(0x7f9a48), 0.4 + 0.4 * Math.max(0, n.y)); })),
    ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.39, rr = 0.06 + (i % 3) * 0.07; return paint(new THREE.OctahedronGeometry(0.055, 0).translate(Math.cos(a) * rr, 0.26 + (i % 2) * 0.06, Math.sin(a) * rr), (_p, n, c) => {
      c.copy(col(i % 4 === 0 ? 0xe27ad0 : 0xa26ae0)).multiplyScalar(0.9 + 0.3 * Math.max(0, n.y)); }); }),
  ]);
  const ironC = (p: THREE.Vector3, _n: THREE.Vector3, c: THREE.Color) => c.copy(col(0x2c2e38)).multiplyScalar(0.85 + 0.3 * hash3(p.x * 9, p.y * 9, p.z * 9));
  const postGeo = merge([
    paint(new THREE.BoxGeometry(0.12, 0.46, 0.12).translate(0, 0.23, 0), (p, _n, c) => c.copy(col(0x56525c)).multiplyScalar(0.85 + 0.25 * hash3(p.x * 9, p.y * 9, p.z * 9))),
    paint(new THREE.BoxGeometry(0.17, 0.04, 0.17).translate(0, 0.46, 0), ironC), paint(new THREE.ConeGeometry(0.13, 0.12, 4).rotateY(Math.PI / 4).translate(0, 0.66, 0), ironC),
  ]);
  const lampTopGeo = track(new THREE.BoxGeometry(0.11, 0.13, 0.11).translate(0, 0.545, 0));
  const lampMat = track(new THREE.MeshBasicMaterial({ color: 0x6ff0ff, toneMapped: false })), lampMat2 = track(new THREE.MeshBasicMaterial({ color: 0xc49cff, toneMapped: false })); shared.add(lampMat); shared.add(lampMat2);
  // v28 key art: a wrought-iron fence (thin bars with spear tips between two rails), dark gunmetal
  const wallGeo = merge([
    ...Array.from({ length: 7 }, (_, i) => paint(new THREE.BoxGeometry(0.022, 0.34, 0.022).translate(-0.45 + i * 0.15, 0.17, 0), ironC)),
    ...Array.from({ length: 7 }, (_, i) => paint(new THREE.ConeGeometry(0.03, 0.07, 4).translate(-0.45 + i * 0.15, 0.37, 0), ironC)),
    paint(new THREE.BoxGeometry(0.98, 0.025, 0.03).translate(0, 0.08, 0), ironC), paint(new THREE.BoxGeometry(0.98, 0.025, 0.03).translate(0, 0.28, 0), ironC),
  ]);
  const villagerGeo = (tunic: number) => merge([
    paint(new THREE.CylinderGeometry(0.07, 0.1, 0.24, 7).translate(0, 0.12, 0), solid(tunic, 0.15)),
    paint(new THREE.SphereGeometry(0.065, 8, 6).translate(0, 0.3, 0), solid(0xe3b48c, 0.1)),
    paint(new THREE.ConeGeometry(0.075, 0.1, 7).translate(0, 0.375, 0), solid(0x5a4636, 0.2)),
  ]);
  const bedGeo = merge([
    ...[[0, -0.28, 0.9, 0.08], [0, 0.28, 0.9, 0.08]].map(([x, z, w, d]) => paint(new THREE.BoxGeometry(w, 0.1, d).translate(x, 0.05, z), solid(0x7a5a3e, 0.15))),
    ...[[-0.45, 0], [0.45, 0]].map(([x]) => paint(new THREE.BoxGeometry(0.08, 0.1, 0.64).translate(x, 0.05, 0), solid(0x7a5a3e, 0.15))),
    paint(new THREE.BoxGeometry(0.82, 0.05, 0.48).translate(0, 0.03, 0), solid(0x4e3a2c, 0.1)),
    ...Array.from({ length: 8 }, (_, i) => paint(new THREE.IcosahedronGeometry(0.07, 0).translate(-0.3 + (i % 4) * 0.2, 0.1, i < 4 ? -0.11 : 0.11), solid(i % 3 === 0 ? 0xd04a3a : 0x5f8a34, 0.2))),
  ]);
  const plazaGeo = merge([
    paint(new THREE.RingGeometry(0.9, 1.0, 40).rotateX(-Math.PI / 2).translate(0, 0.025, 0), solid(PAL.brass)),
    paint(new THREE.RingGeometry(0.28, 0.34, 4).rotateX(-Math.PI / 2).translate(0, 0.026, 0), solid(PAL.brass)),
  ]);
  const I4 = new THREE.Matrix4();
  // v28 crag: a faceted rock with a lit top (#8a7258) over dark sides (#2c2430), like the key art's rim stones
  const cragGeo = merge([paint(jitter(new THREE.DodecahedronGeometry(0.5, 0).translate(0, 0.42, 0), 0.25, 3), (q, n, c) => {
    c.copy(col(0x3a3430)).lerp(col(0x7a6e60), Math.max(0, n.y)).multiplyScalar(0.85 + 0.3 * hash3(q.x * 5, q.y * 5, q.z * 5)); })]);
  // v28b slab: a flat-topped block of layered rock (the key art's mesa cliffs): a lit level top, banded strata down the
  // sides, darker toward the foot. Stacked two or three high along the crest.
  const slabMake = (sides: number, banded: boolean, seed: number) => merge([paint((() => { const g = new THREE.CylinderGeometry(0.5, 0.56, 0.5, sides, banded ? 4 : 2).translate(0, 0.25, 0), p = g.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = (Math.atan2(v.z, v.x) + Math.PI * 2) % (Math.PI * 2), k = 1 + 0.16 * Math.sin(a * 3 + seed) + 0.12 * (hash3(Math.round(a * 4) % 25, 2, seed) - 0.5) - (v.y > 0.49 ? 0.04 : 0) + (banded && Math.round(v.y * 8) % 2 ? 0.035 : 0);
      // a plain block's lid leans a little, like a broken-off mesa top
      p.setXYZ(i, v.x * k, v.y + (!banded && v.y > 0.49 ? v.x * 0.14 : 0), v.z * k); } return g; })(), (q, n, c) => {
    if (n.y > 0.4) { c.copy(col(0x5e6064)).multiplyScalar(0.8 + 0.35 * hash3(q.x * 4, 1, q.z * 4)); return; }
    const band = banded ? Math.floor(q.y * 8 + hash3(q.x * 2, 0, q.z * 2) * 0.6) % 2 : 1;
    const crev = q.y < 0.4 && Math.sin(Math.atan2(q.z, q.x) * 7 + seed * 3) > 0.93 ? 0.35 : 1; // vertical crevices down the faces
    c.copy(col(band ? 0x8a7464 : 0x6e5c50)).multiplyScalar((0.75 + 0.4 * q.y) * crev * (0.9 + 0.2 * hash3(q.x * 6, q.y * 6, q.z * 6)) * (1 + 0.25 * Math.max(0, n.x - n.z))); })]);
  // v28b slab: a flat-topped block of layered rock (the key art's mesa cliffs), banded or plain; stacked along the crest
  const slabGeo = slabMake(7, true, 1.3), slabGeo2 = slabMake(5, false, 2.1), slabGeo3 = slabMake(4, false, 0.4);
  // v28 rune crates: a dark timber box with iron corners; each face carries one glyph that glows (cyan or violet)
  const crateFace = (glow: boolean) => (g: CanvasRenderingContext2D) => {
    g.fillStyle = glow ? '#000' : '#3e3a44'; g.fillRect(0, 0, 128, 128);
    if (!glow) { g.fillStyle = '#56505c'; g.fillRect(12, 12, 104, 104); g.strokeStyle = '#25222a'; g.lineWidth = 8; g.strokeRect(4, 4, 120, 120);
      g.fillStyle = '#1c1a20'; for (const [x, y] of [[4, 4], [108, 4], [4, 108], [108, 108]]) g.fillRect(x, y, 16, 16); }
    g.save(); g.translate(64, 64); g.scale(5, 5); g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = glow ? '#fff' : '#2a2830'; g.lineWidth = 1.6; if (glow) { g.shadowColor = '#fff'; g.shadowBlur = 10; } g.stroke(new Path2D('M0-6L4-1L0 6L-4-1ZM-4-1h8')); g.restore();
  };
  const crateMap = track(canvasTex(128, 128, crateFace(false))), crateGlow = track(canvasTex(128, 128, crateFace(true)));
  const crateMat = track(new THREE.MeshStandardMaterial({ map: crateMap, emissiveMap: crateGlow, emissive: 0x4fe8ff, emissiveIntensity: 1.6, roughness: 0.8 }));
  const crateMat2 = track(new THREE.MeshStandardMaterial({ map: crateMap, emissiveMap: crateGlow, emissive: 0xa874ff, emissiveIntensity: 1.6, roughness: 0.8 }));
  const cableMat = track(new THREE.MeshStandardMaterial({ color: 0x2a2026, roughness: 0.45, metalness: 0.3 }));
  const logGeo = merge([paint(new THREE.CylinderGeometry(0.06, 0.06, 1, 8).rotateZ(Math.PI / 2).translate(0, 0.06, 0), (q, n, c) => {
    c.copy(Math.abs(n.x) > 0.7 ? col(0xb08a5a) : col(0x5a4232)).multiplyScalar(0.85 + 0.25 * hash3(q.x * 9, q.y * 9, q.z * 9)); })]);
  const archMat = track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true, emissive: 0x34323e, emissiveIntensity: 1 }));
  const haloMat = track(new THREE.MeshBasicMaterial({ map: glowTex, color: 0x4fe8ff, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, ...ADD }));
  const poolMat = track(new THREE.MeshBasicMaterial({ map: glowTex, color: 0x3fd8ff, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false, ...ADD }));
  [crateMat, crateMat2, cableMat, archMat, haloMat, poolMat].forEach(m => shared.add(m));
  const STAND: Record<string, Part[]> = {
    box_wood: [{ geo: unitBox, mat: woodMat, local: I4 }], box_stone: [{ geo: unitBox, mat: blockMat, local: I4 }], box_metal: [{ geo: unitBox, mat: metalMat, local: I4 }],
    box_brass: [{ geo: unitBox, mat: brassMat, local: I4 }], string: [{ geo: unitBox, mat: stringMat, local: I4 }],
    crate: [{ geo: unitBox, mat: woodMat, local: sc(0.82, 0.35, 0.41) }], barrel: [{ geo: unitCyl, mat: woodMat, local: sc(0.74, 0.91, 0.74) }],
    lantern: [{ geo: unitBox, mat: woodMat, local: sc(0.2, 0.42, 0.2) }], toolchest: [{ geo: unitBox, mat: metalMat, local: sc(0.69, 0.45, 0.41) }],
    firepit: [{ geo: unitCyl, mat: blockMat, local: sc(1.3, 0.3, 1.3) }], stone: [{ geo: unitRock, mat: blockMat, local: sc(0.15, 0.08, 0.12) }],
    rock_a: [{ geo: unitRock, mat: blockMat, local: sc(2.1, 1.1, 2) }], rock_b: [{ geo: unitRock, mat: blockMat, local: sc(2.1, 1.7, 2) }],
    rock_c: [{ geo: unitRock, mat: blockMat, local: sc(1.2, 0.5, 1) }], rock_d: [{ geo: unitRock, mat: blockMat, local: sc(2.2, 0.75, 1.5) }],
    // v20: trees and rift crystals, low-poly and flat-shaded in the world palette (vertex colours, one material each)
    pine: [{ geo: pineGeo, mat: vcStd, local: I4 }], oak: [{ geo: oakGeo, mat: vcStd, local: I4 }],
    crystal: [{ geo: crystalGeo, mat: crystalMat, local: I4 }],
    flowers: [{ geo: flowerGeo, mat: vcStd, local: I4 }], villager_a: [{ geo: villagerGeo(0x3f6b8a), mat: vcStd, local: I4 }], villager_b: [{ geo: villagerGeo(0x8a3f3f), mat: vcStd, local: I4 }],
    villager_c: [{ geo: villagerGeo(0x6a7a3a), mat: vcStd, local: I4 }], bed: [{ geo: bedGeo, mat: vcStd, local: I4 }], plaza: [{ geo: plazaGeo, mat: vcStd, local: I4 }], wallrun: [{ geo: wallGeo, mat: vcStd, local: I4 }],
    post: [{ geo: postGeo, mat: vcStd, local: I4 }], lamptop: [{ geo: lampTopGeo, mat: lampMat, local: I4 }], lamptop2: [{ geo: lampTopGeo, mat: lampMat2, local: I4 }],
    crag: [{ geo: cragGeo, mat: vcStd, local: I4 }], slab: [{ geo: slabGeo, mat: vcStd, local: I4 }], slab2: [{ geo: slabGeo2, mat: vcStd, local: I4 }], slab3: [{ geo: slabGeo3, mat: vcStd, local: I4 }], runecrate: [{ geo: unitBox, mat: crateMat, local: I4 }], runecrate2: [{ geo: unitBox, mat: crateMat2, local: I4 }], log: [{ geo: logGeo, mat: vcStd, local: I4 }],
  };
  // v20 painted props (public/img/v20/town): one texture and one material each, shared by every placement.
  const PROP_SPR: Record<string, [number, number]> = { pine: [242, 358], deadtree: [267, 359], oak: [273, 348], crystals: [335, 325], crates: [343, 303], barrels: [337, 274] };
  const propMats = new Map<string, THREE.MeshBasicMaterial>();
  const propMat = (n: string) => {
    let m = propMats.get(n);
    if (!m) {
      const t = new THREE.TextureLoader().load(`/img/v20/town/${n}.webp?v=1`, () => { shadowDirty(); invalidate(); }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; track(t);
      m = track(new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.35, toneMapped: false, color: n === 'pine' ? new THREE.Color(0.62, 0.74, 0.8) : new THREE.Color(1.06, 1.06, 1.06) })); // v28: night pines
      shared.add(m); propMats.set(n, m);
    }
    return m;
  };
  let glb: Map<string, Part[]> | null = null;
  loadProps().then(m => { if (!alive) return; glb = m; envDirty = true; invalidate(); }).catch(() => { /* stand-ins stay */ });
  const decorG = new THREE.Group(); scene.add(decorG);
  let worldDecor = new Map<string, Inst[]>(), decorMeshes: THREE.InstancedMesh[] = [], envDirty = true;
  const E3 = new THREE.Euler(), Q4 = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3();
  /** Place a prop at world (x, z): turn about Y, uniform scale or box size, lift, small tilt, tint. */
  function put(into: Map<string, Inst[]>, name: string, x: number, z: number, o: { y?: number; rot?: number; s?: number | [number, number, number]; tilt?: number; c?: number } = {}) {
    const s = o.s ?? 1; if (typeof s === 'number') S3.setScalar(s); else S3.set(...s);
    E3.set(o.tilt ?? 0, o.rot ?? 0, (o.tilt ?? 0) * 0.7); Q4.setFromEuler(E3);
    let list = into.get(name); if (!list) into.set(name, list = []);
    list.push({ m: new THREE.Matrix4().compose(V3.set(x, o.y ?? 0, z), Q4, S3), c: o.c === undefined ? undefined : col(o.c) });
  }
  function rebuildDecor() {
    for (const m of decorMeshes) { decorG.remove(m); m.dispose(); }
    decorMeshes = [];
    const all = new Map<string, Inst[]>();
    const add = (src: Map<string, Inst[]>) => { for (const [k, v] of src) { const l = all.get(k); if (l) l.push(...v); else all.set(k, [...v]); } };
    add(worldDecor); for (const o of plots.values()) add(o.decor);
    const tm = new THREE.Matrix4(), white = new THREE.Color(1, 1, 1);
    for (const [name, list] of all) {
      const parts = glb?.get(name) ?? STAND[name]; if (!parts || !list.length) continue;
      const tinted = list.some(i => i.c);
      for (const part of parts) {
        const im = new THREE.InstancedMesh(part.geo, part.mat, list.length);
        list.forEach((it, i) => { im.setMatrixAt(i, tm.multiplyMatrices(it.m, part.local)); if (tinted) im.setColorAt(i, it.c ?? white); });
        im.castShadow = !NOCAST.has(name); im.receiveShadow = !name.startsWith('slab'); im.computeBoundingSphere(); // crest blocks: no cast shadow specks on their lids
        decorG.add(im); decorMeshes.push(im);
      }
    }
  }
  // The ground mask, painted on a 2D canvas in island coordinates and packed into one RGBA texture.
  const mc = document.createElement('canvas'); mc.width = mc.height = MN;
  const mg = mc.getContext('2d', { willReadFrequently: true })!;
  interface Ground { L: Record<string, Spot>; keys: string[]; outline: THREE.Vector2[]; rift: Spot; RL: number; prOf(k: string): number; x0: number; z0: number; size: number; vertical: boolean; branch: Record<string, [Spot, Spot]>; holes: Spot[][] }
  let gi: Ground | null = null;
  function paintGround() {
    if (!gi) return;
    const { L, keys, outline, rift, RL, prOf, x0, z0, size, vertical, branch, holes } = gi, k = MN / size, kp = L.keep;
    const P = (sx: number, sy: number) => { const w = W(sx, sy); return [(w.x - x0) * k, (w.z - z0) * k] as const; };
    const state = (key: string) => plots.get(key)?.p.state;
    const footed = (key: string) => !!plots.get(key)?.footed;
    const layer = (draw: () => void) => {
      mg.setTransform(1, 0, 0, 1, 0, 0); mg.globalAlpha = 1; mg.globalCompositeOperation = 'source-over'; mg.filter = 'none';
      mg.fillStyle = '#000'; mg.fillRect(0, 0, MN, MN); mg.fillStyle = mg.strokeStyle = '#fff'; draw(); return mg.getImageData(0, 0, MN, MN).data;
    };
    const poly = (pts: (readonly [number, number])[]) => { mg.beginPath(); pts.forEach(([x, y], i) => i ? mg.lineTo(x, y) : mg.moveTo(x, y)); mg.closePath(); };
    // R: slate paths. A spine through the Keep (to the Rift and along the plots) and one branch to every plot that is not locked.
    const open = keys.filter(key => key !== 'keep' && state(key) !== 'locked' && plots.get(key)?.p.kind !== 'npc');
    const segs: [Spot, Spot][] = open.map(key => branch[key]);
    const js = open.map(key => branch[key][0]);
    if (vertical) { const lo = Math.min(kp[1], ...js.map(j => j[1])); segs.push([[kp[0], rift[1] - 0.95], [kp[0], lo]]); }
    else { const xs = js.map(j => j[0]); segs.push([[Math.min(kp[0], ...xs), kp[1]], [Math.max(kp[0], ...xs), kp[1]]], [kp, [rift[0], rift[1] - 0.95]]); }
    const path = layer(() => {
      mg.lineCap = mg.lineJoin = 'round';
      for (const [w, a] of [[1.0, 0.35], [0.62, 1]] as const) {
        mg.globalAlpha = a; mg.lineWidth = w * k;
        // v22: paths bend gently (an S through each long run), like the concept's lanes
        for (const [p0, p1] of segs) {
          const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), nx = -(p1[1] - p0[1]) / (len || 1), ny = (p1[0] - p0[0]) / (len || 1), amp = Math.min(0.32, len * 0.05);
          mg.beginPath(); mg.moveTo(...P(...p0));
          for (let t = 0.1; t <= 1.001; t += 0.1) { const o = Math.sin(t * Math.PI * 2) * amp; mg.lineTo(...P(p0[0] + (p1[0] - p0[0]) * t + nx * o, p0[1] + (p1[1] - p0[1]) * t + ny * o)); }
          mg.stroke();
        }
        mg.beginPath(); mg.arc(...P(...kp), (prOf('keep') + 0.42 + (w - 0.72) * 0.4) * k, 0, 7); mg.fill();
        if (vertical) { mg.beginPath(); mg.arc(...P(kp[0], kp[1] - 2.3), (1.3 + (w - 0.72) * 0.3) * k, 0, 7); mg.fill(); } // the paved plaza before the Keep
      }
    });
    // G: dug earth on open building sites, an irregular square a little larger than the string line
    const ghosts = keys.filter(key => state(key) === 'locked' && plots.get(key)?.p.kind === 'bld');
    const dirt = layer(() => {
      for (const key of [...open, ...ghosts]) {
        if (footed(key) || plots.get(key)?.p.kind === 'chest') continue;
        const dim = ghosts.includes(key) ? 0.5 : 1;
        const w = W(...L[key]), h = prOf(key) * 0.9, R = rng(key.length * 97 + key.charCodeAt(0));
        for (const [g, a] of [[1.12, 0.45], [1, 1]] as const) {
          mg.globalAlpha = a * dim; const pts: [number, number][] = [];
          for (let i = 0; i < 16; i++) { const t = i / 16 * 4, e = Math.floor(t), f = t - e, cx = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
            const a0 = cx[e], a1 = cx[(e + 1) % 4], j = 1 + (R() - 0.5) * 0.12;
            pts.push([(w.x + (a0[0] + (a1[0] - a0[0]) * f) * h * g * j - x0) * k, (w.z + (a0[1] + (a1[1] - a0[1]) * f) * h * g * j - z0) * k]); }
          poly(pts); mg.fill();
        }
      }
    });
    // B: distance from the rim (the grass darkens toward the cliff edge)
    const inner = layer(() => {
      poly(outline.map(p => P(p.x, p.y))); mg.fill();
      mg.strokeStyle = '#000'; mg.lineJoin = 'round';
      for (const [w, a] of [[1.8, 0.22], [1.1, 0.35], [0.5, 0.55]] as const) { mg.globalAlpha = a; mg.lineWidth = w * k; poly(outline.map(p => P(p.x, p.y))); mg.stroke(); }
    });
    // A: contact shade where the footings meet the grass, and the scorched ground along the Rift
    const ao = layer(() => {
      for (const key of keys) {
        if (!footed(key)) continue;
        const [x, y] = P(...L[key]), pr = (prOf(key) + 0.3) * k, g = mg.createRadialGradient(x, y, pr * 0.92, x, y, pr + 0.9 * k);
        g.addColorStop(0, '#ffffffd8'); g.addColorStop(0.45, '#ffffff80'); g.addColorStop(1, '#ffffff00');
        mg.fillStyle = g; mg.beginPath(); mg.arc(x, y, pr + 0.65 * k, 0, 7); mg.fill();
      }
      mg.lineCap = 'round'; mg.strokeStyle = '#fff';
      for (const [w2, a2] of [[1.1, 0.12], [0.6, 0.18]] as const) { mg.globalAlpha = a2; mg.lineWidth = w2 * k; for (const [p0, p1] of segs) { mg.beginPath(); mg.moveTo(...P(...p0)); mg.lineTo(...P(...p1)); mg.stroke(); } }
      mg.globalAlpha = 1;
      const [rx, ry] = P(...rift); mg.save(); mg.translate(rx, ry); mg.rotate(-Math.PI / 4); mg.scale((RL / 2 + 1.2) * k, 1.5 * k);
      const g = mg.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#ffffff90'); g.addColorStop(1, '#ffffff00'); mg.fillStyle = g; mg.beginPath(); mg.arc(0, 0, 1, 0, 7); mg.fill(); mg.restore();
    });
    for (let i = 0, n = MN * MN * 4; i < n; i += 4) { maskData[i] = path[i]; maskData[i + 1] = dirt[i]; maskData[i + 2] = inner[i]; maskData[i + 3] = ao[i]; }
    maskTex.needsUpdate = true;
    // the opening of the fissure: the ground and the rock top are cut away there, so its walls show
    const hole = layer(() => { for (const h of holes) { poly(h.map(q => P(...q))); mg.fill(); } });
    holeData.set(hole); holeTex.needsUpdate = true;
  }
  // Brass ring: the hover / keyboard-focus highlight (one ring, moved to the plot under the pointer).
  const hoverRing = new THREE.Mesh(track(new THREE.TorusGeometry(1, 0.03, 6, 72).rotateX(Math.PI / 2)), ringMat);
  hoverRing.visible = false; hoverRing.renderOrder = 1; scene.add(hoverRing);
  let hoverKey: string | null = null;
  function setHover(key: string | null) {
    if (key === hoverKey) return; hoverKey = key;
    const o = key ? plots.get(key) : undefined;
    hoverRing.visible = !!o && !o.ring;
    if (o) { const big = o.p.kind === 'big'; hoverRing.position.set(o.top.x, big ? o.top.y + 0.03 : 0.04, o.top.z); hoverRing.scale.setScalar(o.pr + (big ? 0.55 : 0.22)); }
    invalidate();
  }
  let layout: LayoutName | null = null;
  // v21: with the player's own spots the island uses one plan (the tall one) on every screen, and the shard has a fixed
  // size per Keep stage, so a building can stand anywhere on it.
  let custom: Record<string, Spot> | null = null, shardStage = 0;
  const LOf = (name: LayoutName): Record<string, Spot> => custom ? { ...LAYOUTS.tall, ...custom } : LAYOUTS[name];
  /** v23: the shard grows a row of cells at a time (stage = rows added: Keep milestones and land brought back from the Rift) */
  const shardOf = (g: number) => ({ x: Math.min(7.2, 5.3 + 0.13 * g), y0: Math.max(-28.6, -12.6 - g) });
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
    const L = LOf(name), K = KIND[name], R = rng(name === 'tall' ? 11 : 23);
    const keys = Object.keys(L).filter(k => k !== 'rift' && (BASE.has(k) || landKeys.has(k)));
    const prOf = (k: string) => K[kindOf(k)].pr;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const k of keys) { const [sx, sy] = L[k], r = prOf(k) + 0.35; x0 = Math.min(x0, sx - r); x1 = Math.max(x1, sx + r); y0 = Math.min(y0, sy - r); y1 = Math.max(y1, sy + r); }
    const rift = L.rift, RL = name === 'tall' ? 5.2 : 6.4;
    x0 = Math.min(x0, rift[0] - RL / 2); x1 = Math.max(x1, rift[0] + RL / 2); y1 = Math.max(y1, rift[1] + 1.2);
    if (custom) { const sh = shardOf(shardStage); x0 = Math.min(x0, -sh.x); x1 = Math.max(x1, sh.x); y0 = Math.min(y0, sh.y0); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, ax = (x1 - x0) / 2 + (name === 'wide' ? 0.55 : 0.9), ay = (y1 - y0) / 2 + 1.0;
    const outline: THREE.Vector2[] = [];
    for (let i = 0; i < 84; i++) {
      const t = i / 84 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), n = 3.4;
      const wob = 1 + 0.035 * Math.sin(3 * t + 0.7) + 0.025 * Math.sin(7 * t + 2.1) + 0.015 * Math.sin(13 * t + 0.3);
      outline.push(new THREE.Vector2(cx + ax * Math.sign(c) * Math.abs(c) ** (2 / n) * wob, cy + ay * Math.sign(s) * Math.abs(s) ** (2 / n) * wob));
    }
    const ctrW = W(cx, cy);

    // Terrain: four tiers, each narrower and deeper, jittered into crags; rock texture projected over tier colours.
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
        // the lip under the grass: dark earth with a little moss; then slate rock darkening into the depths
        // v28 key art: a dust lip, then layered brown-grey rock (lit ledges paler) darkening into violet night below
        if (n.y > 0.55 && p.y > -0.35) c.copy(col(0x8a6a44)).lerp(col(0x5e4a34), 0.4 * r);
        else if (p.y > -0.45) c.copy(col(0x6a5644)).multiplyScalar(0.85 + 0.2 * r);
        else { const t = Math.min(1, -p.y / 8); c.copy(col(0xb09a84)).lerp(col(0x3a3046), t).multiplyScalar((0.85 + 0.25 * r + 0.08 * Math.sin(p.y * 4.2)) * (n.y > 0.4 ? 1.25 : 1)); }
      }));
    }
    const terrain = new THREE.Mesh(mergeGeometries(tiers), cliffMat); terrain.receiveShadow = true; world.add(terrain);
    // One ground top for the whole island (grass, paths and earth come from the mask, see paintGround).
    const gshape = new THREE.Shape(outline.map(p => { const w = W(p.x, p.y); return new THREE.Vector2(w.x, -w.z); }));
    const ground = new THREE.Mesh(new THREE.ShapeGeometry(gshape, 1).rotateX(-Math.PI / 2).translate(0, 0.012, 0), groundMat); ground.receiveShadow = true; world.add(ground);
    const wpts = outline.map(p => W(p.x, p.y)), gx0 = Math.min(...wpts.map(p => p.x)), gz0 = Math.min(...wpts.map(p => p.z));
    const gsize = Math.max(Math.max(...wpts.map(p => p.x)) - gx0, Math.max(...wpts.map(p => p.z)) - gz0) + 0.4;
    uBox.value.set(gx0 - 0.2, gz0 - 0.2, 1 / gsize, 1 / gsize);
    { const kw = W(...L.keep); uKeep.value.set(kw.x, kw.z); }

    // Paths: a spine through the Keep (vertical on a phone, along the row on a wide screen), a short branch to each plot.
    const kp = L.keep, vertical = name === 'tall', branch: Record<string, [Spot, Spot]> = {};
    for (const k of keys) if (k !== 'keep') {
      const [px, py] = L[k], pr = prOf(k), d = vertical ? Math.sign(px - kp[0]) || 1 : Math.sign(py - kp[1]) || 1;
      branch[k] = vertical ? [[kp[0], py], [px - d * pr * 0.82, py]] : [[px, kp[1]], [px, py - d * pr * 0.82]];
    }
    gi = { L, keys, outline, rift, RL, prOf, x0: gx0 - 0.2, z0: gz0 - 0.2, size: gsize, vertical, branch, holes: [] };
    const segs: [Spot, Spot][] = Object.values(branch);
    if (vertical) segs.push([[kp[0], rift[1] - 0.95], [kp[0], Math.min(...keys.map(k => L[k][1]))]]);
    else segs.push([[x0, kp[1]], [x1, kp[1]]], [kp, rift]);
    const crackHit = (sx: number, sy: number) => Math.abs(sx - rift[0]) < RL / 2 + 0.6 && Math.abs(sy - rift[1]) < 1.15;
    const inner = outline.map(p => new THREE.Vector2(cx + (p.x - cx) * 0.9, cy + (p.y - cy) * 0.9));
    const dPlot = (sx: number, sy: number) => Math.min(...keys.map(k => Math.hypot(sx - L[k][0], sy - L[k][1]) - prOf(k)));
    const dPath = (sx: number, sy: number) => Math.min(...segs.map(([a, b]) => segDist(sx, sy, a, b)));
    const free = (sx: number, sy: number, plot: number, path: number) => inPoly(inner, sx, sy) && !crackHit(sx, sy) && dPlot(sx, sy) > plot && dPath(sx, sy) > path;

    // Decor, sparse: moss rocks along the rim with a tuft or a fern at their foot, grass tufts and pebbles between plots.
    const deco = new Map<string, Inst[]>();
    const at = (n: string, sx: number, sy: number, o: Parameters<typeof put>[4] = {}) => { const w = W(sx, sy); put(deco, n, w.x, w.z, o); };
    const ROCKS = ['rock_a', 'rock_b', 'rock_c', 'rock_d'];
    for (let i = 0, tries = 0; i < (vertical ? 9 : 11) && tries < 300; tries++) {
      const t = R() * Math.PI * 2, kk = 0.8 + R() * 0.12, o = outline[Math.floor(t / (Math.PI * 2) * outline.length) % outline.length];
      const sx = cx + (o.x - cx) * kk, sy = cy + (o.y - cy) * kk;
      if (!inPoly(outline, sx, sy) || crackHit(sx, sy) || dPlot(sx, sy) < 0.45 || dPath(sx, sy) < 0.7) continue;
      const s = 0.13 + R() * 0.15;
      at(ROCKS[i % 4], sx, sy, { s, rot: R() * 6.3, y: -0.06, c: 0xdfe2ea });
      const fern = R() > 0.6; at(fern ? 'fern' : 'tuft', sx + 0.32, sy - 0.18, { s: fern ? 0.5 + R() * 0.15 : 1.4 + R() * 0.4, rot: R() * 6.3 });
      if (R() < 0.5) at('stone', sx - 0.35, sy - 0.12, { s: 1.6 + R(), rot: R() * 6.3 });
      i++;
    }
    for (let i = 0, tries = 0; i < (vertical ? 4 : 6) && tries < 400; tries++) {
      const sx = x0 + R() * (x1 - x0), sy = y0 - 0.6 + R() * (y1 - y0 + 0.6);
      if (!free(sx, sy, 0.3, 0.6)) continue;
      const n = 1 + Math.floor(R() * 3);
      for (let j = 0; j < n; j++) at(j === 2 ? 'tuft_tall' : 'tuft', sx + (R() - 0.5) * 0.4, sy + (R() - 0.5) * 0.3, { s: 1.5 + R() * 0.6, rot: R() * 6.3 });
      i++;
    }
    for (let i = 0, tries = 0; i < 5 && tries < 300; tries++) {
      const sx = x0 + R() * (x1 - x0), sy = y0 + R() * (y1 - y0);
      if (!free(sx, sy, 0.2, 0.55)) continue;
      at('stone', sx, sy, { s: 1.2 + R() * 1.2, rot: R() * 6.3, y: -0.01 }); i++;
    }

    const wallLamps: THREE.Vector3[] = [];
    // v22 (owner concept 01): a low stone wall around the rim with lantern posts, open toward the Rift and the road,
    // and lavender clusters beside the buildings and along the paths.
    {
      const ring = outline.map(o => ({ x: cx + (o.x - cx) * 0.9, y: cy + (o.y - cy) * 0.9 })), n = ring.length;
      let seg = 0;
      for (let i = 0; i < n; i++) {
        const a = ring[i], b = ring[(i + 1) % n], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, len = Math.hypot(b.x - a.x, b.y - a.y);
        if (len < 0.3 || crackHit(mx, my) || my > rift[1] - 1.2 || dPath(mx, my) < 0.7 || dPlot(mx, my) < 0.15 || (i % 13) > 10) { seg = 0; continue; }
        const wa = W(a.x, a.y), wb = W(b.x, b.y), rot = Math.atan2(-(wb.z - wa.z), wb.x - wa.x), wl = wa.distanceTo(wb);
        for (let t = 0.5 / Math.ceil(wl); t < 1; t += 1 / Math.ceil(wl)) { const p = wa.clone().lerp(wb, t); put(deco, 'wallrun', p.x, p.z, { rot, s: [Math.min(1, wl) * 1.0, 1, 1] }); }
        if (seg++ % 3 === 0) { const lit2 = seg % 2 === 1; put(deco, 'post', wa.x, wa.z, { rot, s: lit2 ? 1.7 : 1 }); if (lit2) { const v2 = wallLamps.length % 2; put(deco, v2 ? 'lamptop2' : 'lamptop', wa.x, wa.z, { rot, s: 1.7 }); wallLamps.push(new THREE.Vector3(wa.x, 0.93, wa.z)); } }
      }
    }
    const VIL = ['villager_a', 'villager_b', 'villager_c'];
    for (let i = 0, tries = 0; i < 0 && tries < 900; tries++) { // v28: no villagers (dark specks on the dust)
      const sx = x0 + R() * (x1 - x0), sy = y0 + R() * (y1 - y0), dq = dPath(sx, sy), dp = dPlot(sx, sy);
      if (!inPoly(inner, sx, sy) || crackHit(sx, sy) || dp < 0.15 || (dq > 0.45 && dp > 0.6)) continue;
      at(VIL[i % 3], sx, sy, { s: 1.5 + R() * 0.2, rot: R() * 6.3 });
      if (R() < 0.45) at(VIL[(i + 1) % 3], sx + 0.28, sy + 0.12, { s: 1.45, rot: R() * 6.3 });
      i++;
    }
    for (let i = 0, tries = 0; i < 0 && tries < 900; tries++) {
      const sx = x0 + R() * (x1 - x0), sy = y0 + R() * (y1 - y0) * (i < 3 ? 0.4 : 1);
      if (!free(sx, sy, 0.5, 0.6)) continue;
      at('bed', sx, sy, { s: 1.1, rot: Math.PI / 4 + (R() < 0.5 ? 0 : Math.PI / 2) }); i++;
    }
    for (let i = 0, tries = 0; i < 0 && tries < 900; tries++) {
      const sx = x0 + R() * (x1 - x0), sy = y0 + R() * (y1 - y0), dp = dPlot(sx, sy), dq = dPath(sx, sy);
      if (!inPoly(inner, sx, sy) || crackHit(sx, sy) || dp < 0.25 || dq < 0.5 || (dp > 1.0 && dq > 1.0)) continue;
      at('flowers', sx, sy, { s: 1.1 + R() * 0.6, rot: R() * 6.3 }); if (R() < 0.5) at('flowers', sx + 0.35, sy + 0.1, { s: 0.8 + R() * 0.4, rot: R() * 6.3 }); i++;
    }

    // v20: the ground is no longer bare. Painted props in the same render style as the buildings (billboards, one quad
    // each): groves of pines, oaks and dead rune-lantern trees along the back and the sides of the rim (never across the
    // front, where they would cover the plaques), rift crystals by the fissure, crate and barrel stockpiles by the paths.
    const ySpan = y1 - y0, spr: [string, number, number, number][] = [];
    const sprFree = (sx: number, sy: number, r: number) => spr.every(([, x, y, w]) => Math.hypot(x - sx, y - sy) > (w + r) * 0.42);
    for (let i = 0, tries = 0; i < (vertical ? 4 : 5) && tries < 600; tries++) {
      const t = R() * Math.PI * 2, kk = 0.86 + R() * 0.1, o = outline[Math.floor(t / (Math.PI * 2) * outline.length) % outline.length];
      const sx = cx + (o.x - cx) * kk, sy = cy + (o.y - cy) * kk;
      if (sy < y0 + ySpan * 0.2 || !free(sx, sy, 0.5, 0.65) || !sprFree(sx, sy, 1)) continue;
      const n = 1 + Math.floor(R() * 2.4);
      for (let j = 0; j < n; j++) {
        const ox = j ? (R() - 0.5) * 1.3 : 0, oy = j ? (R() - 0.5) * 0.8 : 0;
        if (j && (!free(sx + ox, sy + oy, 0.45, 0.6) || !sprFree(sx + ox, sy + oy, 0.8))) continue;
        const kind = 'pine';
        spr.push([kind, sx + ox, sy + oy, (kind === 'pine' ? 1.05 : 1.2) * (0.9 + R() * 0.3) * (j ? 0.85 : 1)]);
      }
      i++;
    }
    for (let i = 0, tries = 0; i < 0 && tries < 400; tries++) {
      const a = R() * Math.PI * 2, d = 1.3 + R() * 1.6;
      const sx = rift[0] + Math.cos(a) * (RL / 2 + d * 0.45), sy = rift[1] + Math.sin(a) * d - 0.5;
      if (!free(sx, sy, 0.4, 0.5) || !sprFree(sx, sy, 0.9)) continue;
      spr.push(['crystals', sx, sy, 0.85 + R() * 0.35]); i++;
    }
    for (let i = 0, tries = 0; i < (vertical ? 4 : 6) && tries < 800; tries++) {
      const sx = x0 + R() * (x1 - x0), sy = y0 + R() * ySpan;
      if (!free(sx, sy, 0.4, 0.5) || dPath(sx, sy) > 1.0 || !sprFree(sx, sy, 0.9)) continue;
      if (i % 2) spr.push(['barrels', sx, sy, 0.8 + R() * 0.15]); else crateAt(sx, sy); i++;
    }
    // r3: a low stockpile or two on the open grass at the front, where nothing tall may stand
    for (let i = 0, tries = 0; i < (vertical ? 1 : 3) && tries < 600; tries++) {
      const sx = x0 + R() * (x1 - x0), sy = y0 + R() * ySpan * 0.3;
      if (!free(sx, sy, 0.55, 0.45) || !sprFree(sx, sy, 1)) continue;
      if (i % 2) crateAt(sx, sy); else spr.push(['barrels', sx, sy, 0.85]); i++;
    }
    // v28 key art: rune crates (two or three stacked, a glowing glyph on each face) by the lanes
    function crateAt(sx: number, sy: number) {
      if (Math.hypot(sx - kp[0], sy - kp[1]) < prOf('keep') + 2.5) return; // v28b: keep the arena wall and its stair clear
      const n = 2 + Math.floor(R() * 2), w0 = W(sx, sy), rot = R() * 6.3;
      for (let j = 0; j < n; j++) {
        const s2 = 0.27 + R() * 0.06, up = j === 2, ox = up ? 0.08 : j * 0.42, w2 = W(sx + ox, sy + (up ? 0.12 : (R() - 0.5) * 0.2));
        put(deco, j % 2 ? 'runecrate2' : 'runecrate', up ? (w0.x + W(sx + 0.2, sy).x) / 2 : w2.x, up ? (w0.z + W(sx + 0.2, sy).z) / 2 : w2.z, { s: s2, rot: rot + j * 0.5, y: up ? 0.28 : 0 });
      }
    }
    for (let i = 0, tries = 0; i < (vertical ? 7 : 10) && tries < 1200; tries++) {
      const sx = x0 + R() * (x1 - x0), sy = y0 + R() * ySpan;
      if (!free(sx, sy, 0.5, 0.45) || dPath(sx, sy) > 1.2 || !sprFree(sx, sy, 0.9)) continue;
      crateAt(sx, sy); spr.push(['', sx, sy, 0.7]); i++;
    }
    // log piles, as in the key art: a stack of cut trunks lying side by side
    for (let i = 0, tries = 0; i < (vertical ? 4 : 6) && tries < 900; tries++) {
      const sx = x0 + R() * (x1 - x0), sy = y0 + R() * ySpan * 0.8 + ySpan * 0.1;
      if (!free(sx, sy, 0.55, 0.55) || !sprFree(sx, sy, 0.9)) continue;
      const w2 = W(sx, sy), rot = R() * 6.3;
      for (const [dx, dy, dz] of [[0, 0.06, -0.13], [0, 0.06, 0], [0, 0.06, 0.13], [0, 0.17, -0.065], [0, 0.17, 0.065], [0, 0.28, 0]]) {
        const c2 = Math.cos(rot), s2 = Math.sin(rot); put(deco, 'log', w2.x + dz * s2 + dx, w2.z + dz * c2, { rot, y: dy - 0.06, s: [0.75 + R() * 0.15, 1, 1] });
      }
      spr.push(['', sx, sy, 0.8]); i++;
    }
    // rim boulders: warm rock outcrops break the edge of the plateau all the way round, smaller at the front
    for (let i = 0, tries = 0; i < (vertical ? 28 : 40) && tries < 1200; tries++) {
      const t = R() * Math.PI * 2, kk = 0.96 + R() * 0.06, o = outline[Math.floor(t / (Math.PI * 2) * outline.length) % outline.length];
      const sx = cx + (o.x - cx) * kk, sy = cy + (o.y - cy) * kk, front = sy < cy - (y1 - y0) * 0.25;
      if (crackHit(sx, sy) || dPlot(sx, sy) < 0.3 || dPath(sx, sy) < 0.5) continue;
      const back = sy > cy + (y1 - y0) * 0.1, s2 = (front ? 0.16 : back ? 0.5 : 0.32) + R() * (front ? 0.1 : back ? 0.45 : 0.25);
      if (back) at('slab', sx, sy, { s: [s2 * 1.6, s2 * 0.55, s2 * 1.3], rot: R() * 6.3, y: -0.06 }); else at('crag', sx, sy, { s: [s2 * (1.4 + R() * 0.6), s2 * (0.6 + R() * 0.7), s2 * (1.2 + R() * 0.6)], rot: R() * 6.3, y: -0.1 });
      if (!front && R() < 0.5) at('crag', sx + (R() - 0.5) * 0.7, sy + (R() - 0.5) * 0.4, { s: s2 * 1.3, rot: R() * 6.3, y: -0.06 });
      i++;
    }
    // v28 r3: the cliff wall. The key art's plateau is a bowl: a ring of layered rock rises round its back and its
    // sides (highest at the back corners, open at the front and where the Rift lane leaves), with a lit top, a dark
    // inner face toward the town and crags along the crest.
    {
      const n = outline.length, wpos: number[] = [], wcol: number[] = [], idx: number[] = [];
      const hgt = outline.map((o, i) => {
        const ux = (o.x - cx) / ((x1 - x0) / 2 + 1), uy = (o.y - cy) / ((y1 - y0) / 2 + 1);
        let hh = Math.max(0, uy + 0.2) * 2.3 + Math.max(0, Math.abs(ux) - 0.5) * 1.4 + Math.max(0, uy) * Math.max(0, -ux) * 1.2;
        hh *= 0.75 + 0.5 * noise3(i * 0.5, 3, 0.2);
        const mx = cx + (o.x - cx) * 0.9, my = cy + (o.y - cy) * 0.9;
        hh *= Math.min(1, Math.max(0, (dPlot(mx, my) - 0.1) / 0.8));
        if (Math.abs(o.x - rift[0]) < RL / 2 + 0.2 && o.y > cy) hh *= 0.25;
        return Math.min(2.4, hh * (vertical ? 0.75 : 1));
      });
      const ring: [number, number, number, number][] = [[1.015, -0.25, 0, 0], [1.0, 1, 0.1, 1], [0.975, 1.08, 0, 2], [0.94, 0.6, -0.05, 3], [0.89, 0, 0, 4]];
      for (let i = 0; i < n; i++) {
        const o = outline[i], hh = hgt[i], cr = 0.7 + 0.6 * noise3(i * 1.7, 9, 1.1);
        for (const [k, hf, , e] of ring) {
          const w2 = W(cx + (o.x - cx) * k, cy + (o.y - cy) * k, e === 0 ? -0.3 : e === 4 ? 0.01 : 0.01 + hh * hf * (e === 2 ? cr : 1));
          wpos.push(w2.x, w2.y, w2.z);
          const c2 = e === 2 || e === 1 ? col(0x7a6a5a) : e === 3 ? col(0x6a5a4e) : e === 4 ? col(0x5a4c42) : col(0x4a3e36);
          c2.multiplyScalar((0.85 + 0.3 * noise3(w2.x * 2, w2.y * 2, w2.z * 2)) * (e === 3 || e === 0 ? 0.85 + 0.3 * Math.sin(w2.y * 9) : 1)); wcol.push(c2.r, c2.g, c2.b);
        }
      }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (hgt[i] < 0.03 && hgt[j] < 0.03) continue;
        for (let r2 = 0; r2 < ring.length - 1; r2++) { const a = i * 5 + r2, b = j * 5 + r2; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
      if (idx.length) {
        const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(wcol, 3)); wg.setIndex(idx);
        const wn = wg.toNonIndexed(); wn.computeVertexNormals();
        const wm = new THREE.Mesh(wn, cliffMat); wm.castShadow = wm.receiveShadow = true; world.add(wm);
      }
      // v28b: the crest is a continuous wall of level mesa slabs, stacked from the foot of the wall to above its top,
      // each course smaller and stepped in toward the town, as in the key art's cliffs
      for (let i = 0; i < n; i += 2) {
        // behind the Rift a single low course closes the rim, so the crack sits on a shelf with rock behind it
        const byRift = Math.abs(outline[i].x - rift[0]) < RL / 2 + 0.8 && outline[i].y > cy;
        if (!byRift && hgt[i] <= 0.45) continue;
        const o = outline[i], H2 = byRift ? 0.55 : Math.max(0.9, hgt[i] * 1.3), nS = byRift ? 1 : H2 > 1.8 ? 3 : 2;
        let yy = -0.05;
        for (let k3 = 0; k3 < nS; k3++) {
          const hf = 0.7 + R() * 0.6, f = 1 - k3 * 0.16, kk = 0.9 + k3 * 0.035, th = (H2 + 0.05) / nS * (0.9 + R() * 0.25); // terraces climb away from the town
          const sx = cx + (o.x - cx) * kk, sy = cy + (o.y - cy) * kk, sz = (1.6 + R() * 0.45) * f * (vertical ? 0.7 : 1);
          at(['slab', 'slab2', 'slab3'][Math.floor(R() * 3)], sx + (R() - 0.5) * 0.06, sy + (R() - 0.5) * 0.06, { s: [sz * (0.7 + R() * 0.65), th * 2 * hf, sz * (0.7 + R() * 0.55)], rot: R() * 6.3, y: yy });
          yy += th * hf * 0.95;
        }
      }
    }
    // v28b: a backing row of big dark blocks right on the rim behind the crest, so no sky shows between the blocks
    for (let i = 1; i < outline.length; i += 2) {
      const o = outline[i]; if (o.y < cy || Math.abs(o.x - rift[0]) < RL / 2 + 0.8) continue;
      const hh = Math.min(2.4, Math.max(0, (o.y - cy) / ((y1 - y0) / 2)) * 2.0 + 0.3) * (vertical ? 0.75 : 1), sz = (1.5 + R() * 0.5) * (vertical ? 0.7 : 1);
      at('slab2', cx + (o.x - cx) * 1.03, cy + (o.y - cy) * 1.03, { s: [sz, hh * 1.5, sz * 0.9], rot: R() * 6.3, y: -0.3 });
    }
    // v28b: a low ledge of rock blocks right on the rim behind the Rift, so no sky shows through the back of the bowl
    for (let x = rift[0] - RL / 2 - 0.6; x <= rift[0] + RL / 2 + 0.6; x += 0.85) {
      const sz = (1.0 + R() * 0.35) * (vertical ? 0.8 : 1), sy = rift[1] + 1.45 + R() * 0.2;
      at(R() < 0.5 ? 'slab2' : 'slab3', x + 0.4 + (R() - 0.5) * 0.3, sy + 0.25, { s: [sz * (1.0 + R() * 0.4), (vertical ? 1.2 : 1.9) + R() * 0.9, sz], rot: R() * 6.3, y: -0.3 });
    }
    // v28b: the front lip is broken by a few low rock blocks and pines, as in the key art's foreground
    for (let i = 0, tries = 0; i < (vertical ? 5 : 8) && tries < 600; tries++) {
      const o = outline[Math.floor(R() * outline.length)]; if (o.y > cy - (y1 - y0) * 0.22) continue;
      const sx = cx + (o.x - cx) * 0.985, sy = cy + (o.y - cy) * 0.985;
      if (dPlot(sx, sy) < 0.5 || dPath(sx, sy) < 0.6) continue;
      const sz = 0.55 + R() * 0.4; at('slab', sx, sy, { s: [sz * 1.2, 0.5 + R() * 0.5, sz], rot: R() * 6.3, y: -0.15 });
      if (R() < 0.6 && sprFree(sx, sy - 0.3, 0.5)) spr.push(['pine', sx + (R() - 0.5) * 0.6, sy - 0.25, 0.5 + R() * 0.3]);
      i++;
    }
    // a dark pine fringe along the back and the sides of the rim, between the outcrops
    for (let i = 0, tries = 0; i < (vertical ? 8 : 11) && tries < 1500; tries++) {
      const t = R() * Math.PI * 2, o = outline[Math.floor(t / (Math.PI * 2) * outline.length) % outline.length];
      const sx = cx + (o.x - cx) * 0.95, sy = cy + (o.y - cy) * 0.95;
      if (sy < y0 + (y1 - y0) * 0.15 || crackHit(sx, sy) || dPlot(sx, sy) < 0.6) continue;
      const m = 3 + Math.floor(R() * 3);
      for (let j = 0; j < m; j++) { const qx = sx + (R() - 0.5) * 1.4, qy = sy + (R() - 0.5) * 0.7;
        if (dPlot(qx, qy) < 0.45 || dPath(qx, qy) < 0.5 || crackHit(qx, qy) || !sprFree(qx, qy, 0.5)) continue; spr.push(['pine', qx, qy, 0.6 + R() * 0.6]); }
      i++;
    }
    // cables: black power lines snake from the Keep's arena along the lanes to every plot (key art)
    {
      const cab: THREE.BufferGeometry[] = [];
      const cable = (pts: Spot[], r: number) => {
        const v = pts.map(([x, y]) => W(x, y, 0.035));
        if (v.length < 2) return;
        const curve = new THREE.CatmullRomCurve3(v); cab.push(new THREE.TubeGeometry(curve, Math.max(8, v.length * 6), r, 5, false));
      };
      // v28b: a pair of cables from the arena wall to every plot, sagging into a gentle S on the way
      const kR = prOf('keep') + 0.9, kp2 = L.keep;
      for (const bk of keys) {
        if (bk === 'keep' || bk === 'plot' || !L[bk]) continue;
        const q = L[bk], dx = q[0] - kp2[0], dy = q[1] - kp2[1], d = Math.hypot(dx, dy), pr2 = prOf(bk) + 0.15;
        if (d < kR + pr2 + 0.4) continue;
        const ux = dx / d, uy = dy / d, p0: Spot = [kp2[0] + ux * kR, kp2[1] + uy * kR], p1: Spot = [q[0] - ux * pr2, q[1] - uy * pr2];
        // a cable never runs across another plot: skip the plot if one stands on the way
        if (keys.some(o2 => { if (o2 === bk || o2 === 'keep' || !L[o2]) return false; const [ox, oy] = L[o2], t = Math.max(0, Math.min(1, ((ox - p0[0]) * (p1[0] - p0[0]) + (oy - p0[1]) * (p1[1] - p0[1])) / ((p1[0] - p0[0]) ** 2 + (p1[1] - p0[1]) ** 2 || 1)));
          return Math.hypot(ox - p0[0] - (p1[0] - p0[0]) * t, oy - p0[1] - (p1[1] - p0[1]) * t) < prOf(o2) + 0.35; })) continue;
        const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), nx = -uy, ny = ux, side = R() < 0.5 ? 1 : -1;
        for (let c2 = 0; c2 < 2; c2++) {
          const off = side * (0.1 + c2 * 0.13), pts: Spot[] = [], steps = Math.max(3, Math.ceil(len * 1.5));
          for (let j = 0; j <= steps; j++) { const t = j / steps, wv = Math.sin(t * Math.PI * 2) * 0.2 * Math.sin(t * Math.PI); pts.push([p0[0] + (p1[0] - p0[0]) * t + nx * (off + wv), p0[1] + (p1[1] - p0[1]) * t + ny * (off + wv)]); }
          cable(pts, 0.06);
        }
      }
      if (cab.length) { const cm = new THREE.Mesh(mergeGeometries(cab), cableMat); cm.castShadow = false; cm.receiveShadow = true; world.add(cm); }
    }
    // the Rift's bed: a cracked slab of grey rock round the fissure (the fissure itself is cut out of it)
    {
      const pts: THREE.Vector2[] = [];
      for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2, rr = 1 + 0.12 * Math.sin(5 * t + 1) + 0.08 * Math.sin(11 * t);
        const w2 = W(rift[0] + Math.cos(t) * (RL / 2 + 0.9) * rr, rift[1] + 0.25 + Math.sin(t) * 1.35 * rr); pts.push(new THREE.Vector2(w2.x, -w2.z)); }
      const bed = paint(new THREE.ShapeGeometry(new THREE.Shape(pts), 1).rotateX(-Math.PI / 2).translate(0, 0.02, 0), (q, _n, c2) => c2.copy(col(0xb8a688)).multiplyScalar(0.8 + 0.35 * noise3(q.x * 1.5, 0, q.z * 1.5)));
      const bm = new THREE.Mesh(bed, cliffMat); bm.receiveShadow = true; world.add(bm);
      // the fence runs along the front of the bed, with a gap in the middle where the lane comes in
      for (let i = 22; i < 38; i++) {
        if (i >= 28 && i <= 31) continue;
        const a = pts[i], b = pts[i + 1], ax = a.x, az = -a.y, bx = b.x, bz = -b.y, rot = Math.atan2(-(bz - az), bx - ax), wl = Math.hypot(bx - ax, bz - az);
        put(deco, 'wallrun', (ax + bx) / 2, (az + bz) / 2, { rot, s: [wl, 1.7, 1] });
        if (i % 3 === 0) { put(deco, 'post', ax, az, { rot, s: 1.6 }); put(deco, i % 2 ? 'lamptop2' : 'lamptop', ax, az, { rot, s: 1.6 }); }
      }
    }
    // far props first, so nearer ones draw over them
    spr.sort((a, b) => b[2] - a[2]).forEach(([n, sx, sy, w], i) => {
      if (!n) return;
      const [aw, ah] = PROP_SPR[n], hs = w * ah / aw, g = W(sx, sy);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hs), propMat(n));
      m.position.copy(g).addScaledVector(UP, hs * 0.36).addScaledVector(TOCAM, SHIFT);
      m.quaternion.copy(camera.quaternion); m.renderOrder = 2; void i; world.add(m);
    });

    // Lamps at a few path junctions near the Keep.
    const glow: THREE.BufferGeometry[] = [], props: THREE.BufferGeometry[] = [];
    const halo: { p: THREE.Vector3; c: THREE.Color; s: number }[] = [];
    wallLamps.forEach((p, i) => halo.push({ p, c: col(i % 2 ? 0xa874ff : 0x3fe6ff).multiplyScalar(0.6), s: 1.3 }));
    const lampSpots: Spot[] = [];
    const juncs = Object.entries(branch).map(([k, [j, e]]) => ({ k, j, d: vertical ? Math.sign(e[0] - j[0]) : Math.sign(e[1] - j[1]) }))
      .sort((a, b) => Math.hypot(a.j[0] - kp[0], a.j[1] - kp[1]) - Math.hypot(b.j[0] - kp[0], b.j[1] - kp[1]));
    for (const { j, d } of juncs) {
      if (lampSpots.length >= 8) break;
      const s: Spot = vertical ? [j[0] - d * 0.72, j[1] + 0.55] : [j[0] + 0.55, j[1] - d * 0.72];
      if (dPlot(...s) > 0.35 && !crackHit(...s) && lampSpots.every(q => Math.hypot(q[0] - s[0], q[1] - s[1]) > 2.0)) lampSpots.push(s);
    }
    for (const [sx, sy] of lampSpots) {
      const w = W(sx, sy);
      const post = new THREE.CylinderGeometry(0.045, 0.065, 1.15, 6); post.translate(w.x, 0.57, w.z); props.push(paint(post, solid(PAL.gun, 0.1)));
      const foot = new THREE.CylinderGeometry(0.12, 0.15, 0.1, 6); foot.translate(w.x, 0.05, w.z); props.push(paint(foot, solid(PAL.gun)));
      const cap = new THREE.ConeGeometry(0.22, 0.24, 4); cap.translate(w.x, 1.48, w.z); props.push(paint(cap, solid(0x2c2e38)));
      for (const yy of [1.03, 1.37]) { const fr = new THREE.BoxGeometry(0.29, 0.04, 0.29); fr.translate(w.x, yy, w.z); props.push(paint(fr, solid(0x2c2e38))); }
      const lc = (sx + sy) % 2 > 1 || (sx + sy) % 2 < -1 ? 0xc49cff : 0x7af0ff;
      const head = new THREE.BoxGeometry(0.24, 0.32, 0.24); head.translate(w.x, 1.2, w.z); glow.push(paint(head, solid(lc)));
      halo.push({ p: new THREE.Vector3(w.x, 1.2, w.z), c: col(lc).multiplyScalar(0.55), s: 2.4 });
    }
    // The Rift (v17 round 3): a fissure sunk into the island. A raised stone lip, ink walls falling away, violet light
    // on the walls and a cyan seam at the bottom; the ground is cut open over it (holeTex). Broken rock along the
    // lips, a few crystals, a faint pillar and rising motes.
    const crackPos: number[] = [], crackE: number[] = [], crackIdx: number[] = [], holes: Spot[][] = [];
    // rows across one side, from the outside in: [width factor, extra width, height, aE]; the other side mirrors it
    const ROWS: [number, number, number, number][] = [[1, 0.12, 0.016, 3], [1, 0.035, 0.05, 2], [0.8, 0, -0.08, 1], [0.36, 0, -0.3, 0.5]];
    const strip = (pts: Spot[], wid: number[]) => {
      const base = crackPos.length / 3, left: Spot[] = [], right: Spot[] = [];
      pts.forEach(([sx, sy], i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const ux = -dy / l, uy = dx / l, wd = wid[i], deep = Math.min(1, wd / 0.22);
        const row = (o: number, y: number, e: number) => { const w = W(sx + ux * o, sy + uy * o, y); crackPos.push(w.x, w.y, w.z); crackE.push(e); };
        for (const [f, x, y, e] of ROWS) row(wd * f + x, y < 0 ? y * deep : y, e);
        row(0, -0.42 * deep - 0.02, 0);
        for (const [f, x, y, e] of [...ROWS].reverse()) row(-(wd * f + x), y < 0 ? y * deep : y, e);
        left.push([sx + ux * wd * 0.93, sy + uy * wd * 0.93]); right.push([sx - ux * wd * 0.93, sy - uy * wd * 0.93]);
        if (i) { const j = base + i * 9, p = j - 9; for (let r = 0; r < 8; r++) crackIdx.push(p + r, j + r, p + r + 1, p + r + 1, j + r, j + r + 1); }
      });
      holes.push([...left, ...right.reverse()]);
    };
    const N = 22, spine: Spot[] = [], wid: number[] = [];
    // v28b: a shorter wound, off the Keep axis, slanting back across the shelf
    for (let i = 0; i <= N; i++) { const t = i / N; spine.push([rift[0] + RL * 0.2 + (t - 0.5) * RL * 0.42, rift[1] + 0.25 + (t - 0.5) * 0.7 + (R() - 0.5) * 0.25 + Math.sin(t * 9) * 0.14]); wid.push(Math.max(0.03, 0.17 * Math.sin(Math.PI * t) ** 0.6 * (0.75 + 0.4 * R()))); }
    strip(spine, wid);
    for (const [i0, dir] of [[4, 1], [6, -1], [9, 1], [11, -1], [13, 1], [16, -1], [18, 1]] as [number, number][]) { // v28: the crack branches, as in the key art
      const pts: Spot[] = [], w2: number[] = []; let [sx, sy] = spine[i0];
      for (let i = 0; i < 3; i++) { pts.push([sx, sy]); w2.push(0.07 * (1 - i / 3) + 0.02); sx += (R() - 0.3) * 0.3 * dir; sy += dir * (0.24 + R() * 0.1); }
      strip(pts, w2);
    }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(crackPos, 3)); cg.setAttribute('aE', new THREE.Float32BufferAttribute(crackE, 1)); cg.setIndex(crackIdx);
    world.add(new THREE.Mesh(cg, crackMat));
    gi!.holes = holes;
    for (let i = 0; i < 0; i++) {
      const t = 0.15 + 0.7 * R(), sx = rift[0] + (t - 0.5) * RL, sy = rift[1] + 0.55 + R() * 0.35, w = W(sx, sy), h = 0.35 + R() * 0.55;
      const g = new THREE.ConeGeometry(0.09 + R() * 0.07, h, 5); g.rotateZ((R() - 0.5) * 0.6); g.rotateX((R() - 0.5) * 0.6); g.translate(w.x, h / 2, w.z);
      const c = i % 3 ? 0x6ff0ff : 0xb38cff; glow.push(paint(g, (_p, n, cc) => cc.copy(col(c)).multiplyScalar(0.75 + 0.35 * Math.max(0, n.y + n.x * 0.5))));
      halo.push({ p: new THREE.Vector3(w.x, h * 0.6, w.z), c: col(c).multiplyScalar(0.35), s: 1.6 });
    }
    // v28b: thin glowing veins painted on the shelf round the wound (the key art's crack in stone), drawn once on a canvas
    {
      const vt = track(canvasTex(512, 512, g => {
        const VR = rng(77), c = 256; g.lineCap = g.lineJoin = 'round';
        const vein = (x: number, y: number, a: number, len: number, w: number, depth: number) => {
          g.beginPath(); g.moveTo(x, y); let px = x, py = y;
          for (let k = 0; k < 4; k++) { a += (VR() - 0.5) * 0.6; px += Math.cos(a) * len / 4; py += Math.sin(a) * len / 4; g.lineTo(px, py); }
          // a dark crack with a thin lit seam inside it
          g.save(); g.shadowBlur = 0; g.strokeStyle = '#1a0b2a'; g.lineWidth = w * 1.8; g.stroke(); g.restore();
          g.globalAlpha = 0.55; g.lineWidth = w * 0.45; g.stroke(); g.globalAlpha = 1;
          if (depth > 0) for (let k = 0; k < 1; k++) vein(x + (px - x) * (0.3 + VR() * 0.5), y + (py - y) * (0.3 + VR() * 0.5), a + (VR() - 0.5) * 2.2, len * 0.55, w * 0.6, depth - 1);
        };
        g.shadowBlur = 6; g.shadowColor = '#8a3cff'; g.strokeStyle = '#9a6cff';
        for (let i = 0; i < 8; i++) vein(c + (VR() - 0.5) * 60, c + (VR() - 0.5) * 40, i / 8 * Math.PI * 2 + VR() * 0.5, 120 + VR() * 90, 3.2, 2);
        g.shadowColor = '#5fe3ff'; g.strokeStyle = '#7fe8ff';
        for (let i = 0; i < 4; i++) vein(c + (VR() - 0.5) * 40, c + (VR() - 0.5) * 30, i / 4 * Math.PI * 2 + 0.4, 70 + VR() * 40, 2.2, 1);
      }));
      const [mx, my] = spine[N >> 1], vw = W(mx, my, 0.045);
      const vm = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), new THREE.MeshBasicMaterial({ map: vt, transparent: true, depthWrite: false, toneMapped: false }));
      vm.position.copy(vw); vm.renderOrder = 1; world.add(vm);
    }
    // v28b: the crack glows in a few soft pools along its length (cyan at the heart, violet at the ends)
    for (let i = 3; i < N; i += 3) { const [sx, sy] = spine[i], w = W(sx, sy, 0.12), mid = Math.abs(i / N - 0.5) < 0.2; halo.push({ p: w, c: col(mid ? 0x6ff0ff : 0xb38cff).multiplyScalar(0.5), s: 1.4 + wid[i] * 3 }); }
    const rw = W(...rift);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(RL + 3, 4.2).rotateX(-Math.PI / 2).rotateY(Math.PI / 4).translate(rw.x, 0.16, rw.z),
      (new THREE.MeshBasicMaterial({ map: glowTex, color: 0x3f7fd0, transparent: true, opacity: 0.08, depthWrite: false, toneMapped: false, ...ADD })));
    world.add(pool); // v28: no light sheet over the Rift any more (it read as a glass pane)
    riftLight.position.set(rw.x, 0.35, rw.z);
    // v28: every lantern throws a soft pool of its own colour on the dust
    {
      const qs: THREE.BufferGeometry[] = [];
      halo.forEach(hh => { if (hh.p.y < 0.5) return; const g = new THREE.PlaneGeometry(hh.s * 0.9, hh.s * 0.9).rotateX(-Math.PI / 2).translate(hh.p.x, 0.05, hh.p.z);
        const c2 = hh.c.clone().multiplyScalar(0.9), a2 = new Float32Array(12); for (let i = 0; i < 4; i++) a2.set([c2.r, c2.g, c2.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a2, 3)); qs.push(g); });
      if (qs.length) { const pm = new THREE.Mesh(mergeGeometries(qs), new THREE.MeshBasicMaterial({ map: glowTex, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, ...ADD })); pm.renderOrder = 1; world.add(pm); }
    }
    // Points: still halos plus 150 motes.
    const pp: number[] = [], pa: number[] = [], pc: number[] = [], ps: number[] = [];
    for (const h of halo) { pp.push(h.p.x, h.p.y, h.p.z); pa.push(0, 0, 0, 0); pc.push(h.c.r, h.c.g, h.c.b); ps.push(h.s); }
    for (let i = 0; i < 90; i++) {
      const t = R(), w = W(rift[0] + (t - 0.5) * RL * 0.9, rift[1] + (R() - 0.5) * 0.3, -0.1);
      pp.push(w.x, w.y, w.z); pa.push(R(), 0.12 + R() * 0.2, 1.8 + R() * 2.6, 1);
      const c = R() < 0.65 ? col(0x6ff4ff) : col(0xb88cff); c.multiplyScalar(0.9); pc.push(c.r, c.g, c.b); ps.push(0.16 + R() * 0.2);
    }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute('aA', new THREE.Float32BufferAttribute(pa, 4));
    pg.setAttribute('aC', new THREE.Float32BufferAttribute(pc, 3)); pg.setAttribute('aS', new THREE.Float32BufferAttribute(ps, 1));
    const points = new THREE.Points(pg, ptsMat); points.frustumCulled = false; points.renderOrder = 5; world.add(points);

    if (props.length) { const propMesh = new THREE.Mesh(mergeGeometries(props), vcStd); propMesh.castShadow = propMesh.receiveShadow = true; world.add(propMesh); }
    world.add(new THREE.Mesh(mergeGeometries(glow), glowMat));

    // Clouds drifting far below the island, so the cliffs fall away into evening air.
    const cq: THREE.BufferGeometry[] = [];
    const camQ = camera.quaternion.clone();
    for (let i = 0; i < 7; i++) {
      const sx = cx + (R() - 0.5) * (x1 - x0 + 10), sy = cy + (R() - 0.5) * (y1 - y0 + 6) - 4, w = W(sx, sy, -9 - R() * 5), s = 5 + R() * 6;
      const g = new THREE.PlaneGeometry(s * 2, s); g.applyQuaternion(camQ); g.translate(w.x, w.y, w.z); cq.push(g);
    }
    const clouds = new THREE.Mesh(mergeGeometries(cq), (new THREE.MeshBasicMaterial({ map: cloudTex, color: 0x5a6274, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false })));
    clouds.renderOrder = -1; world.add(clouds);

    // Sun and its shadow box fitted to the island.
    const span = Math.max(x1 - x0, y1 - y0) / 2 + 3;
    sun.target.position.copy(ctrW); sun.position.copy(ctrW).add(W(-6, 4, 17)); // v28: high moon-and-lantern light, short soft shadows   // v17: higher sun, shorter shadows across the grass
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
    worldDecor = deco; envDirty = true;
    shadowDirty();
  }

  // ---------- plots ----------
  const sigOf = (p: TownPlot) => `${p.kind}|${p.art ?? ''}|${(p.scale ?? 1).toFixed(3)}|${p.state}|${p.ring ? 1 : 0}`;
  function clearPlot(o: PlotObj) {
    for (const x of [o.sprite, o.caster, o.ring, ...o.extra]) if (x) { plotsG.remove(x); x.traverse(c => { const m = c as THREE.Mesh; if (m.geometry) m.geometry.dispose(); if (m.material && !shared.has(m.material as THREE.Material)) (m.material as THREE.Material).dispose(); }); }
    o.sprite = o.caster = o.ring = o.arena = undefined; o.extra = []; o.art = undefined; o.decor = new Map(); envDirty = true;
  }
  function buildPlot(p: TownPlot) {
    if (!layout) return;
    const L = LOf(layout), spot = L[p.key]; if (!spot) return;
    const K = KIND[layout][p.kind];
    let o = plots.get(p.key);
    if (!o) { o = { key: p.key, p, sig: '', top: new THREE.Vector3(), pr: K.pr, ws: K.ws, extra: [], decor: new Map(), footed: false, hs: 0, topY: 0, sbY: 0 }; plots.set(p.key, o); }
    clearPlot(o);
    // v17: a standing building rests on a low dressed-stone footing that meets the grass; an open plot is a building site
    // dug into the ground; a locked plot is grass with a few stones.
    const footed = p.kind === 'chest' || p.state === 'built' || p.state === 'ready' || p.state === 'building';
    const site = !footed && p.kind !== 'npc', ghost = site && p.state === 'locked';
    o.p = p; o.sig = sigOf(p); o.pr = K.pr; o.ws = K.ws * (p.scale ?? 1); o.footed = footed; o.top = W(...spot, footed ? (p.kind === 'big' ? 0.2 : PH) : p.kind === 'npc' ? 0.02 : 0.1);
    const w = o.top, pr = o.pr, R = rng([...p.key].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    const d = o.decor, put2 = (n: string, x: number, z: number, q: Parameters<typeof put>[4] = {}) => put(d, n, w.x + x, w.z + z, q);
    // v28 key art: every plot is a runic stone circle. Built plots glow, open plots glow softly, locked ones are dark.
    if (p.kind !== 'npc') {
      const hh = [...p.key].reduce((a2, c2) => a2 * 33 + c2.charCodeAt(0), 5) >>> 0, big = p.kind === 'big';
      const lit = ghost ? 0.3 : footed ? 2.2 : 1.4, h = footed ? (big ? 0.2 : PH) : 0.1;
      const rc = runeCircle(w.x, w.z, big ? pr + 0.75 : p.kind === 'chest' ? pr + 0.1 : pr + 0.3, h, hh % 3, (hh >> 3) % 2, lit, big);
      plotsG.add(rc); o.extra.push(rc);
      if (big) {
        // v28b: the Keep is a gothic arena-temple built in 3D (the key art's centre), no painting: a ring wall of dressed
        // blocks, pointed arches all round (tall at the back, low at the front so the circuit floor stays in view),
        // buttress piers with pinnacles and rift lanterns, a raised dais with a brass ring and the Rift heart above it.
        const parts: THREE.BufferGeometry[] = [], glows: THREE.BufferGeometry[] = [];
        const R2 = pr + 0.78, hk = 0.8 * Math.min(1.25, Math.max(0.85, p.scale ?? 1)), lv = Math.round((hk / 0.8 - 0.85) / 0.1);
        const stoneC = (q: THREE.Vector3, n2: THREE.Vector3, c2: THREE.Color) => c2.copy(col(0x6a706c)).multiplyScalar((0.82 + 0.3 * hash3(q.x * 5, q.y * 5, q.z * 5)) * (1.05 + 0.4 * Math.max(0, n2.y)) * (0.78 + 0.22 * Math.min(1, q.y / 1.2)));
        const darkC = solid(0x3b3d42, 0.18, 3), trimC = solid(0x9a6a4a, 0.1, 5);
        const dirOf = (t: number) => FRONT.clone().multiplyScalar(Math.cos(t)).addScaledVector(RIGHT, Math.sin(t));
        // a pointed (equilateral) gothic arch outline: width wd, total height ht, springing at ht - wd * 0.866
        const archPts = (wd: number, ht: number, n = 10) => {
          const s = ht - wd * 0.866, pts: THREE.Vector2[] = [new THREE.Vector2(-wd / 2, 0), new THREE.Vector2(wd / 2, 0), new THREE.Vector2(wd / 2, s)];
          for (let j = 1; j <= n; j++) { const a = Math.PI / 3 * j / n; pts.push(new THREE.Vector2(-wd / 2 + Math.cos(a) * wd, s + Math.sin(a) * wd)); }
          for (let j = n - 1; j >= 1; j--) { const a = Math.PI / 3 * j / n; pts.push(new THREE.Vector2(wd / 2 - Math.cos(a) * wd, s + Math.sin(a) * wd)); }
          pts.push(new THREE.Vector2(-wd / 2, s)); return pts;
        };
        const face = (g: THREE.BufferGeometry, t: number, r: number, y = 0) => { const d2 = dirOf(t); return g.rotateY(Math.atan2(d2.x, d2.z)).translate(d2.x * r, y, d2.z * r); };
        // arches turn to face the viewer wherever they stand on the ring (as in the key art), so none is seen edge-on
        const faceF = (g: THREE.BufferGeometry, t: number, r: number, y = 0) => { const d2 = dirOf(t); return g.rotateY(Math.PI / 4).translate(d2.x * r, y, d2.z * r); };
        // the ring wall: dressed blocks with a cap, open at the front where the steps come up
        const NB = 40;
        for (let i = 0; i < NB; i++) {
          const t = (i + 0.5) / NB * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) < 0.36) continue;
          const bw = 2 * Math.PI * R2 / NB * 0.94, bh = 0.38 + 0.08 * hash3(i, 1, 2);
          parts.push(paint(face(new THREE.BoxGeometry(bw, bh, 0.3), t, R2, h + bh / 2), stoneC));
          parts.push(paint(face(new THREE.BoxGeometry(bw * 1.02, 0.06, 0.36), t, R2, h + bh + 0.025), solid(0x8c9288, 0.12, i)));
        }
        // gothic arches round the ring: [angle from the front, height]
        const AR: [number, number][] = [[0.95, 1.45], [1.65, 2.2], [2.35, 2.6], [Math.PI, 3.5]];
        const gates: [number, number][] = []; for (const [t, ht] of AR) { gates.push([t, ht]); if (t < Math.PI - 0.01) gates.push([-t, ht]); }
        gates.forEach(([t, ht0], gi2) => {
          const ht = ht0 * hk, wd = 0.74 + (ht0 > 2.3 ? 0.14 : 0), fr = 0.12;
          const outer = new THREE.Shape(archPts(wd + fr * 2, ht + fr * 0.9));
          outer.holes.push(new THREE.Path(archPts(wd, ht)));
          const g = new THREE.ExtrudeGeometry(outer, { depth: 0.26, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -0.13);
          parts.push(paint(faceF(g, t, R2, h + 0.02), stoneC));
          // open arches (the arena floor shows through), with a keystone and a small rift light under the point
          parts.push(paint(faceF(new THREE.BoxGeometry(0.1, 0.14, 0.24).translate(0, ht + fr * 0.6, 0), t, R2, h + 0.02), trimC));
          glows.push(paint(faceF(new THREE.CircleGeometry(0.07, 8).translate(0, ht - wd * 0.6, 0.03), t, R2, h + 0.02), solid(gi2 % 2 ? 0x8ff4ff : 0xd2b0ff)));
          // buttress piers with pinnacles on both sides of each arch
          for (const e of [-1, 1]) {
            const d2 = dirOf(t), tg = RIGHT, off = (wd / 2 + fr + 0.09) * e;
            const px = d2.x * R2 + tg.x * off, pz = d2.z * R2 + tg.z * off, ph = ht * 0.82;
            parts.push(paint(new THREE.BoxGeometry(0.24, ph, 0.32).rotateY(Math.PI / 4).translate(px, h + ph / 2, pz), stoneC));
            parts.push(paint(new THREE.BoxGeometry(0.3, 0.07, 0.38).rotateY(Math.PI / 4).translate(px, h + ph, pz), gi2 % 2 ? trimC : solid(0x8c9288, 0.1, e)));
            parts.push(paint(new THREE.ConeGeometry(0.15, 0.6 * hk, 4).rotateY(Math.PI / 2).translate(px, h + ph + 0.33 * hk, pz), solid(0x34363f, 0.15, gi2 + e)));
            parts.push(paint(new THREE.SphereGeometry(0.04, 5, 4).translate(px, h + ph + 0.65 * hk, pz), trimC));
          }
        });
        // rift lanterns on the wall, between the arches (cyan and violet, as in the key art)
        [0.55, 1.3, 2.0, 2.75].forEach((t0, i) => { for (const e of [-1, 1]) {
          const t = t0 * e, d2 = dirOf(t), lx = d2.x * (R2 - 0.02), lz = d2.z * (R2 - 0.02), ly = h + 0.5;
          parts.push(paint(new THREE.BoxGeometry(0.05, 0.22, 0.05).translate(lx, ly - 0.02, lz), darkC));
          parts.push(paint(new THREE.BoxGeometry(0.15, 0.04, 0.15).translate(lx, ly + 0.2, lz), darkC));
          glows.push(paint(new THREE.BoxGeometry(0.1, 0.14, 0.1).translate(lx, ly + 0.11, lz), solid((i + (e > 0 ? 1 : 0)) % 2 ? 0x7af0ff : 0xc49cff)));
        } });
        // the front steps up to the arena floor
        for (let k2 = 0; k2 < 3; k2++) { const sh2 = (h + 0.02) * (3 - k2) / 3 + 0.02, st = new THREE.BoxGeometry(1.5 - k2 * 0.12, sh2, 0.34); const d2 = R2 + 0.2 + k2 * 0.3; parts.push(paint(face(st, 0, d2, sh2 / 2), (q, n2, c2) => c2.set(n2.y > 0.7 ? 0x8a8d94 : 0x2e3036).multiplyScalar(0.9 + 0.2 * hash3(q.x * 5, q.y * 5 + k2, q.z * 5)))); }
        // the dais: two drums, a brass ring and the Rift heart floating over a glow
        const dr = pr * 0.62;
        parts.push(paint(new THREE.CylinderGeometry(dr, dr + 0.08, 0.14, 40).translate(0, h + 0.07, 0), stoneC));
        parts.push(paint(new THREE.CylinderGeometry(dr * 0.62, dr * 0.66, 0.12, 32).translate(0, h + 0.2, 0), solid(0x55585f, 0.12, 9)));
        parts.push(paint(new THREE.TorusGeometry(dr * 0.5, 0.03, 4, 40).rotateX(Math.PI / 2).translate(0, h + 0.265, 0), trimC));
        parts.push(paint(new THREE.TorusGeometry(dr - 0.06, 0.035, 4, 48).rotateX(Math.PI / 2).translate(0, h + 0.145, 0), trimC));
        const hy = h + 0.85 + lv * 0.06;
        glows.push(paint(new THREE.OctahedronGeometry(0.36, 0).scale(1, 1.6, 1).translate(0, hy, 0), (q, n2, c2) => c2.set(0x5ad0e0).multiplyScalar(0.5 + 0.4 * Math.max(0, n2.y + n2.x * 0.4))));
        const am = new THREE.Mesh(mergeGeometries(parts), archMat); am.position.set(w.x, 0, w.z); am.castShadow = true; am.receiveShadow = true;
        const gm = new THREE.Mesh(mergeGeometries(glows), glowMat); gm.position.set(w.x, 0, w.z);
        const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), haloMat); halo.position.set(w.x, hy, w.z); halo.quaternion.copy(camera.quaternion); halo.renderOrder = 4;
        const pool = new THREE.Mesh(new THREE.CircleGeometry(dr * 0.9, 40).rotateX(-Math.PI / 2), poolMat); pool.position.set(w.x, h + 0.27, w.z); pool.renderOrder = 1;
        am.userData.key = p.key; o.arena = am; o.topY = hk * 2.9 + h; o.sbY = 0;
        plotsG.add(am, gm, halo, pool); o.extra.push(am, gm, halo, pool);
      }
    }
    if (footed) {
      for (let i = 0; i < 3; i++) { const a = R() * Math.PI * 2, rr = pr + 0.25 + R() * 0.15; put2('stone', Math.cos(a) * rr, Math.sin(a) * rr, { s: 1.1 + R() * 1.0, rot: R() * 6.3, y: -0.01, c: 0xb8a890 }); }
    } else if (site && !ghost) {
      // an open plot: the materials for this building wait stacked just outside the circle
      const side = spot[0] < (L.keep[0]) ? -1 : 1, an = W(side * pr * 1.05, -pr * 0.2);
      for (const [n, du, dv, rot, s, y] of PILES[p.key] ?? BLOCKS) {
        const q = W(du * side, dv);
        const k = 1.3; put2(n, an.x + q.x * k, an.z + q.z * k, { rot: rot * side + Math.PI / 4, s: typeof s === 'number' ? s * k : [s[0] * k, s[1] * k, s[2] * k], y: (y ?? 0) * k });
      }
    }
    // A brass ring when there is something to take (a finished upgrade); hover and keyboard focus use the same ring.
    if (p.state === 'ready') {
      const big = p.kind === 'big', ring = new THREE.Mesh(new THREE.TorusGeometry(pr + (big ? 0.55 : 0.22), 0.035, 6, 72).rotateX(Math.PI / 2), ringMat);
      ring.position.set(w.x, big ? w.y + 0.03 : 0.04, w.z); ring.renderOrder = 1; plotsG.add(ring); o.ring = ring;
    }
    envDirty = true;
    if (p.art && p.kind !== 'big') { // v28b: the Keep is built in 3D, its painting is not used
      const sig = o.sig, url = p.art;
      loadArt(url).then(a => { const cur = plots.get(p.key); if (cur && cur.sig === sig) { placeSprite(cur, a); syncLabels(); shadowDirty(); invalidate(); } }).catch(() => {
        // art missing: never an empty slab; the building's materials wait stacked on the footing
        const cur = plots.get(p.key); if (!cur || cur.sig !== sig || !cur.footed) return;
        for (const [n, du, dv, rot, s, y] of PILES[p.key] ?? BLOCKS) { const q = W(du - 0.2, dv); put(cur.decor, n, w.x + q.x * 1.4, w.z + q.z * 1.4, { rot: rot + Math.PI / 4, s: typeof s === 'number' ? s * 1.4 : [s[0] * 1.4, s[1] * 1.4, s[2] * 1.4], y: PH + (y ?? 0) * 1.4 }); }
        envDirty = true; invalidate();
      });
    }
  }
  function placeSprite(o: PlotObj, a: Art) {
    o.art = a;
    const ws = o.ws, hs = ws * a.h / a.w, bb = a.bb, disc = (o.p.kind === 'big' || o.p.kind === 'bld') && !isV22(o.p.art);
    const rs = disc ? (bb.r - bb.l) * ws / 2 : 0;
    const yBottom = hs / 2 - bb.b * hs;                                   // alpha bottom, in plane units from its centre
    const cv = (disc ? -rs * ART_RATIO : -0.12) - yBottom, cu = -((bb.l + bb.r) / 2 - 0.5) * ws;
    const building = o.p.state === 'building', ghost = o.p.state === 'empty' && o.p.kind === 'bld' && !o.footed;
    const mat = new THREE.MeshBasicMaterial({ map: a.tex, transparent: true, alphaTest: 0.04, toneMapped: false, depthWrite: !ghost, opacity: ghost ? 0.32 : 1, color: ghost ? new THREE.Color(0.78, 0.88, 1) : building ? new THREE.Color(0.8, 0.8, 0.86) : new THREE.Color(1.12, 1.12, 1.12) });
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
      new THREE.MeshBasicMaterial({ map: glowTex, color: PAL.ink, transparent: true, opacity: ghost ? 0 : o.footed ? 0.4 : 0.3, depthWrite: false, toneMapped: false }));
    contact.position.set(o.top.x, o.top.y + 0.012, o.top.z); contact.renderOrder = 1; plotsG.add(contact); o.extra.push(contact);
    // Construction: timber scaffold, the back poles behind the art, the front poles in front of it.
    if (building) {
      const back: THREE.BufferGeometry[] = [], front: THREE.BufferGeometry[] = [], H = h * 0.82, r = Math.min(o.pr * 0.8, cw * 0.42);
      const pole = (sx: number, sy: number, arr: THREE.BufferGeometry[]) => { const v = W(sx, sy); const g = new THREE.BoxGeometry(0.07, H, 0.07); g.translate(o.top.x + v.x, PH + H / 2, o.top.z + v.z); arr.push(paint(g, solid(PAL.wood, 0.12, sx))); };
      const beam = (sy: number, y: number, arr: THREE.BufferGeometry[]) => { const v = W(0, sy); const g = new THREE.BoxGeometry(r * 2.1, 0.06, 0.06); g.rotateY(Math.PI / 4); g.translate(o.top.x + v.x, PH + y, o.top.z + v.z); arr.push(paint(g, solid(PAL.wood, 0.12, y)));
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
    // v17 round 3: bars across the bottom (the dock, the Enter the Rift bar, the coach bar) are measured, so the island
    // always ends above the highest of them, whatever the safe area or the copy length does to their height
    let b = n('--t3-bottom');
    const cv = canvas.getBoundingClientRect(), k = cv.height / (H0 || 1);
    if (cv.height > 0) for (const e of document.querySelectorAll<HTMLElement>('.dock, .hub-rift, .guide')) {
      const r = e.getBoundingClientRect();
      if (r.height && r.width > cv.width * 0.6 && r.top < cv.bottom && r.bottom > cv.top + cv.height * 0.5) b = Math.max(b, (cv.bottom - r.top) / k + 10);
    }
    return { t: n('--t3-top'), b, l: n('--t3-left'), r: n('--t3-right') };
  }
  function fit() {
    const ins = insets(); aw = Math.max(80, W0 - ins.l - ins.r); ah = Math.max(80, H0 - ins.t - ins.b);
    // Wide screens see the whole island. On a phone the first island fits the free area between the HUD rail and the
    // CTA bar (v17 round 3: no building under any UI); land added later runs below it (a drag shows it).
    // v23: a wide screen (desktop) always sees the whole shard, grown rows included
    scale = layout === 'tall' && W0 / H0 < 1.1 ? Math.min(aw / (content.u1 - content.u0), ah / Math.min(content.v1 - content.v0, baseCh)) : Math.min(aw / (content.u1 - content.u0), ah / (content.v1 - content.v0));
    // centre of the free area, relative to the canvas centre, in px (down and right positive)
    const ox = (ins.l - ins.r) / 2, oy = (ins.t - ins.b) / 2;
    centre = { u: (content.u0 + content.u1) / 2 - ox / scale, v: (content.v0 + content.v1) / 2 + oy / scale };
    const hw = W0 / 2 / scale, hh = H0 / 2 / scale;
    Object.assign(camera, { left: -hw, right: hw, top: hh, bottom: -hh });
    if (panTop || panBottom) { const over = Math.max(0, ((content.v1 - content.v0) - ah / scale) / 2); pan.v = panBottom ? -over : over; panTop = panBottom = false; clampPan(); }
    applyView();
  }
  let freeCam = false; // v21 prologue: the camera may look past the island's edge
  function clampPan() {
    if (freeCam) return;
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
      const pin = o.p.state === 'locked' && o.p.kind === 'bld';
      const anchor = pin ? o.top.clone().setY(0.1) : o.top.clone().addScaledVector(FRONT, isV22(o.p.art) ? o.pr * 0.45 : o.pr * 0.8 + 0.1); anchor.y = pin ? 0.1 : 0.2;
      const [x, y] = toPx(anchor);
      const [, ty] = o.sprite || o.arena ? toPx(o.top.clone().addScaledVector(UP, o.topY)) : toPx(o.top.clone().addScaledVector(UP, 0.6));
      const [, by] = o.sprite || o.arena ? toPx(o.top.clone().addScaledVector(UP, o.sbY)) : [0, y];
      el.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
      el.style.setProperty('--h', `${Math.max(24, Math.round(y - ty))}px`);
      el.style.setProperty('--sb', `${Math.round(y - by)}px`);
      el.style.setProperty('--w', `${Math.round(o.ws * k)}px`);
      // off-view plaques fade out but stay focusable: focusing one pans the island to it
      el.classList.toggle('off', x < -60 || x > W0 + 60 || y < -40 || y > H0 + 80);
      el.dataset.y = String(Math.round(y)); el.dataset.x = String(Math.round(x));
    }
    // Plaques are a fixed size while the island scales, so on small screens a plaque or its timer can land on another
    // plaque, on the HUD, on the coach bar or on a building that stands in front. v17: place them by importance (something
    // to take, then built, then open sites, then locked plots), front rows first; a plaque that still collides after a
    // small push is hidden (it stays focusable, and a tap on the island still opens its plot).
    const rank = (el: HTMLElement) => el.querySelector('.tapq') ? 0.5 : el.querySelector('.has-take, .btag') ? 3 : el.querySelector('.lockpin') ? 0 : el.querySelector('.plaque small') ? 1 : 2;
    const hit = (a: DOMRect, b: DOMRect, m = 2) => a.left < b.right - m && a.right > b.left + m && a.top < b.bottom - m && a.bottom > b.top + m;
    const cv = canvas.getBoundingClientRect();
    const blockers = [...document.querySelectorAll<HTMLElement>('.hud, .hubq, .hub-rift, .guide, .dock')].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(e => e.getBoundingClientRect()).filter(r => r.width && r.height);
    // the painted art of each plot, in page pixels, with how near it stands (larger y: nearer the camera)
    const arts: { key: string; r: DOMRect; y: number }[] = [];
    for (const o of plots.values()) {
      if (!o.sprite || !o.art || (o.sprite.material as THREE.MeshBasicMaterial).opacity < 0.9) continue;
      const bb = o.art.bb, p = o.sprite.position, hs = o.hs, ws = o.ws;
      const [ax, ay] = toPx(p.clone().addScaledVector(RIGHT, -ws / 2 + bb.l * ws).addScaledVector(UP, hs / 2 - bb.t * hs));
      const [bx, by] = toPx(p.clone().addScaledVector(RIGHT, -ws / 2 + bb.r * ws).addScaledVector(UP, hs / 2 - bb.b * hs));
      arts.push({ key: o.key, r: new DOMRect(cv.left + ax, cv.top + ay, bx - ax, by - ay), y: by });
    }
    const boxes: DOMRect[] = [];
    // v23: an empty Rift Tap shows no plaque, so it takes no room; a ready tap's bubble gives way to the buildings' badges
    const rows = [...labels.values()].filter(el => !el.classList.contains('off') && !el.querySelector('.tapq')).sort((a, b) => rank(b) - rank(a) || +b.dataset.y! - +a.dataset.y!);
    for (const el of labels.values()) if (el.classList.contains('off')) el.classList.remove('hid');
    for (const el of rows) {
      const parts = [...el.querySelectorAll<HTMLElement>(':scope > .tb > .plaque, :scope > .tb > .lockpin, :scope > .tb > .npcpin, :scope > .tb > .btag')].map(e => e.getBoundingClientRect());
      if (!parts.length) continue;
      const l0 = Math.min(...parts.map(r => r.left)), r0 = Math.max(...parts.map(r => r.right)), t = Math.min(...parts.map(r => r.top)), b = Math.max(...parts.map(r => r.bottom));
      // keep the whole plaque on the canvas (a plot at the very edge would cut its name)
      const dx = Math.max(0, cv.left + 4 - l0) - Math.max(0, r0 - (cv.right - 4)), l = l0 + dx, r = r0 + dx;
      const box = (dy: number) => new DOMRect(l, t + dy, r - l, b - t);
      const free = (bx: DOMRect) => !boxes.some(o => hit(bx, o, 5)) && !blockers.some(o => hit(bx, o, 0));
      let dy = 0, blocked = false, sx = 0;
      if (!free(box(0))) {
        // v20 r4: try a small sideways or downward nudge first (a plaque under a side button or on a neighbour's plaque)
        const o = boxes.find(o => hit(box(0), o, 5)), cands: [number, number][] = [[0, o ? o.bottom + 3 - t : 0], [28, 0], [-28, 0], [56, 0], [-56, 0], [28, 16], [-28, 16], [0, 22], [84, 0], [-84, 0]];
        const boxAt = (ox: number, oy: number) => new DOMRect(l + ox, t + oy, r - l, b - t);
        const fit = cands.find(([ox, oy]) => (ox || oy) && l + ox >= cv.left + 2 && r + ox <= cv.right - 2 && Math.abs(oy) < 40 && free(boxAt(ox, oy)));
        if (fit) { sx = fit[0]; dy = fit[1]; } else blocked = true;
      }
      const k = rank(el), y = +el.dataset.y!;
      // a back plot's open or locked plaque over a building that stands in front of it reads as clutter: hide it
      const covered = k < 2 && arts.some(a => a.key !== el.dataset.pick && a.y > y + 8 && (() => { const i = box(0), w = Math.min(i.right, a.r.right) - Math.max(i.left, a.r.left), h = Math.min(i.bottom, a.r.bottom) - Math.max(i.top, a.r.top); return w > 0 && h > 0 && w * h > 0.35 * i.width * i.height; })());
      const fin = new DOMRect(l + sx, t + dy, r - l, b - t);
      const ok = !covered && !blocked && free(fin);
      el.classList.toggle('hid', !ok);
      if (!ok) continue;
      if (dy || dx || sx) el.style.transform = `translate3d(${+el.dataset.x! + Math.round(dx + sx)}px,${y + Math.round(dy)}px,0)`;
      boxes.push(fin);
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
      if (envDirty) { envDirty = false; paintGround(); rebuildDecor(); renderer.shadowMap.needsUpdate = true; }
      step(now, reduced);
      if (labelsDirty) syncLabels();
      renderer.render(scene, camera);
      stats.frames++; stats.calls = renderer.info.render.calls; stats.tris = renderer.info.render.triangles;
    }
    if (active || amb) raf = requestAnimationFrame(frame);
  }
  let soloKey: string | null = null;
  /** plots are rebuilt (and their art loads) at any time: keep the others hidden while one stands alone */
  function enforceSolo() {
    if (!soloKey) return;
    for (const o of plots.values()) { if (o.key === soloKey) continue; if (o.sprite?.visible) shadowDirty(); if (o.sprite) o.sprite.visible = false; if (o.caster) o.caster.visible = false; o.extra.forEach(e => e.visible = false); }
  }
  function step(now: number, reduced: boolean) {
    enforceSolo();
    // the brass ring breathes slowly on a ready plot (steady with reduced motion)
    ringMat.opacity = reduced || ![...plots.values()].some(o => o.ring) ? 0.85 : 0.62 + 0.23 * Math.sin(now / 520);
    for (const o of [...anims]) {
      if (!o.sprite || !o.base || !o.anim) { anims.delete(o); continue; }
      if (now < o.anim.t0) { (o.sprite.material as THREE.MeshBasicMaterial).opacity = 0; continue; }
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

  // ---------- v21: moving a building ----------
  let mv: { key: string; spot: Spot; ok: boolean; cb: (ok: boolean) => void; ghost?: THREE.Mesh; disc: THREE.Mesh } | null = null;
  const discMat = new THREE.MeshBasicMaterial({ color: 0x6fdc8c, transparent: true, opacity: 0.55, depthWrite: false, depthTest: false, toneMapped: false });
  // the snap grid: slate dots on every half step around the lifted building, shown only while it moves
  const gridN = 21, gridPos = new Float32Array(gridN * gridN * 3);
  const gridGeo = new THREE.BufferGeometry(); gridGeo.setAttribute('position', new THREE.BufferAttribute(gridPos, 3));
  const gridPts = new THREE.Points(gridGeo, new THREE.PointsMaterial({ map: (() => { // v23: ink diamonds with a brass rim, one per cell, readable on light grass
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!;
    g.beginPath(); g.moveTo(16, 6); g.lineTo(28, 16); g.lineTo(16, 26); g.lineTo(4, 16); g.closePath();
    g.fillStyle = 'rgba(20,24,36,.62)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(201,154,75,.75)'; g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), size: 9, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
  gridPts.visible = false; gridPts.renderOrder = 3; gridPts.frustumCulled = false; scene.add(gridPts);
  /** the shard's outline pulled in a little (k), for keeping the ghost and its grid on the ground */
  const shardIn = (k: number) => { if (!gi) return null; const xs = gi.outline.map(p => p.x), ys = gi.outline.map(p => p.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    return { cx, cy, poly: gi.outline.map(p => new THREE.Vector2(cx + (p.x - cx) * k, cy + (p.y - cy) * k)) }; };
  const placeGrid = (sx: number, sy: number) => { let i = 0; const sh = shardIn(0.9); for (let a = 0; a < gridN; a++) for (let b = 0; b < gridN; b++) { const gx = sx + (a - 10) * 0.5, gy = sy + (b - 10) * 0.5, w = W(gx, gy, 0.04); if (sh && !inPoly(sh.poly, gx, gy)) w.y = -999; gridPos.set([w.x, w.y, w.z], i); i += 3; } (gridGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true; };
  const toSpot = (x: number, z: number): Spot => [(x - z) / SQ / 2, (-x - z) / SQ / 2];
  const snap = (v: number) => Math.round(v / 0.5) * 0.5;
  function spotOk(key: string, sx: number, sy: number) { return spotOkPr(key, plots.get(key)?.pr ?? 1.2, sx, sy); }
  function spotOkPr(key: string, pr: number, sx: number, sy: number) {
    if (!layout || !gi) return false;
    const L = LOf(layout), rift = L.rift, RL = gi.RL;
    const xs = gi.outline.map(p => p.x), ys = gi.outline.map(p => p.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const inner = gi.outline.map(p => new THREE.Vector2(cx + (p.x - cx) * 0.86, cy + (p.y - cy) * 0.86));
    if (!inPoly(inner, sx, sy)) return false;
    if (custom) { const sh = shardOf(shardStage); if (Math.abs(sx) > sh.x - pr * 0.6 || sy < sh.y0 + pr * 0.7) return false; }
    if (Math.abs(sx - rift[0]) < RL / 2 + 0.6 + pr * 0.6 && Math.abs(sy - rift[1]) < 1.15 + pr) return false;
    if (key !== 'keep' && Math.abs(sx - L.keep[0]) < pr * 0.55 + 0.3 && sy < L.keep[1]) return false; // the Keep's road
    for (const q of plots.values()) { if (q.key === key) continue; const [qx, qy] = L[q.key] ?? [99, 99]; if (Math.max(Math.abs(sx - qx), Math.abs(sy - qy)) < (pr + q.pr) * 0.86 + 0.1) return false; }
    return true;
  }
  function moveTo(sx: number, sy: number) {
    if (!mv || !layout) return;
    { // a drag past the edge slides the ghost back along the line to the centre, so it never leaves the shard
      const sh = shardIn(0.84); if (sh && !inPoly(sh.poly, sx, sy)) { let t = 1; while (t > 0 && !inPoly(sh.poly, sh.cx + (sx - sh.cx) * t, sh.cy + (sy - sh.cy) * t)) t -= 0.04; sx = sh.cx + (sx - sh.cx) * t; sy = sh.cy + (sy - sh.cy) * t; } }
    const spot: Spot = [snap(sx), snap(sy)], o = plots.get(mv.key); mv.spot = spot;
    const ok = spotOk(mv.key, ...spot), w = W(...spot);
    mv.disc.position.set(w.x, 0.05, w.z); discMat.color.set(ok ? 0x6fdc8c : 0xff2a2a); discMat.opacity = ok ? 0.55 : 0.75;
    // v23: a blocked ghost is drawn over every building, tinted red, so the player sees where it is and why it is refused
    if (mv.ghost) { const gm = mv.ghost.material as THREE.MeshBasicMaterial; gm.color.setRGB(...(ok ? [0.86, 1.02, 1.12] : [1.0, 0.34, 0.32]) as [number, number, number]); gm.opacity = ok ? 0.8 : 0.9; } placeGrid(...spot); gridPts.visible = true;
    if (mv.ghost && o?.sprite) mv.ghost.position.copy(o.sprite.position).add(new THREE.Vector3(w.x - o.top.x, 0, w.z - o.top.z));
    else if (mv.ghost && o?.arena) mv.ghost.position.set(w.x, 0, w.z);
    if (ok !== mv.ok) { mv.ok = ok; mv.cb(ok); }
    invalidate();
  }
  function groundAt(x: number, y: number): Spot | null {
    ndc.set(x / W0 * 2 - 1, -(y / H0) * 2 + 1); ray.setFromCamera(ndc, camera);
    const t = -ray.ray.origin.y / ray.ray.direction.y; if (!(t > 0)) return null;
    const g = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t); return toSpot(g.x, g.z);
  }
  let holdT = 0;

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
    if (ptrs.size === 1) { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0;
      if (mv) { const g = groundAt(e.clientX - r.left, e.clientY - r.top); if (g) moveTo(...g); }
      else if (opts.onHold) { clearTimeout(holdT); const hx = e.clientX - r.left, hy = e.clientY - r.top; holdT = window.setTimeout(() => { if (moved > 6 || ptrs.size !== 1) return; const k = pick(hx, hy); if (k && k !== 'rift') { moved = 99; opts.onHold!(k); } }, 560); } }
    else clearTimeout(holdT);
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = zoom; moved = 99; }
  });
  canvas.addEventListener('pointermove', e => {
    const r = rect(), p = ptrs.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') { const k = pick(e.clientX - r.left, e.clientY - r.top); canvas.style.cursor = k ? 'pointer' : ''; setHover(k); } return; }
    const nx = e.clientX - r.left, ny = e.clientY - r.top;
    if (ptrs.size === 1) {
      moved = Math.max(moved, Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y));
      if (mv) { const g = groundAt(nx, ny); if (g) moveTo(...g); p.x = nx; p.y = ny; return; }
      if (moved > 6) { clearTimeout(holdT); dragging = true; pan.u -= (nx - p.x) / (scale * zoom); pan.v += (ny - p.y) / (scale * zoom); applyView(); invalidate(); }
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
    clearTimeout(holdT);
    if (ptrs.size === 0) {
      if (!mv && moved <= 6 && e.type === 'pointerup') { const r = rect(), k = pick(e.clientX - r.left, e.clientY - r.top); if (k) tapPlot(k); }
      dragging = false; invalidate();
    }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => setHover(null));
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
    const arenas = [...plots.values()].map(o => o.arena).filter(m => m?.visible) as THREE.Mesh[];
    const ah = arenas.length ? ray.intersectObjects(arenas, false)[0] : undefined; if (ah) return ah.object.userData.key;
    let best: string | null = null, bd = Infinity;
    for (const yPlane of [PH, 0]) {
      const t = (yPlane - ray.ray.origin.y) / ray.ray.direction.y; if (!(t > 0)) continue;
      const g = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
      for (const o of plots.values()) { const d = Math.hypot(g.x - o.top.x, g.z - o.top.z); if (d < o.pr + (yPlane ? 0.1 : o.p.kind === 'big' ? 1.3 : 0.45) && d < bd) { bd = d; best = o.key; } }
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
    const name: LayoutName = !custom && w / h >= 1.1 ? 'wide' : 'tall';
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
          if (!o) return; setHover(o.key); const [x, y] = toPx(o.top);
          if (x < 40 || x > W0 - 40 || y < 60 || y > H0 - 120) { pan.u += (x - W0 / 2) / (scale * zoom); pan.v -= (y - H0 / 2) / (scale * zoom); applyView(); invalidate(); }
        });
        host.addEventListener('focusout', () => setHover(null));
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
        ring.position.set(o.top.x, 0.06, o.top.z); scene.add(ring);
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
      if (o.sprite || !o.p.art || o.p.kind === 'big') start();
      else { const sig = o.sig; let n = 0; const wait = () => { if (o.sig !== sig || n++ > 60) return; if (o.sprite) start(); else setTimeout(wait, 50); }; wait(); }
    },
    setLayout(pos, stage) {
      const next = pos ? pos as Record<string, Spot> : null; // {} = build anywhere on the shard, nothing moved yet
      if (JSON.stringify(next) === JSON.stringify(custom) && stage === shardStage) return;
      custom = next; shardStage = Math.max(0, Math.min(16, stage));
      layout = null; resize(); syncLabels(); shadowDirty();
    },
    freeSpot(key) {
      if (!layout) return null;
      const pr = KIND[layout][kindOf(key)].pr, keep = plots.get(key), sh = shardIn(0.84); let first: Spot2 | null = null;
      for (let sy = -30; sy <= 14; sy += 0.5) for (const sx of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5, 3, -3, 3.5, -3.5, 4, -4, 4.5, -4.5, 5, -5, 5.5, -5.5, 6, -6]) {
        if (keep) continue;
        if (sh && !inPoly(sh.poly, sx, sy)) continue; // the move ghost never goes past this line
        if (!spotOkPr(key, pr, sx, sy)) continue;
        first ??= [sx, sy];
        // v23: a spot picked for the player must stay in view: nothing stands just in front of it (lower sy) in the same column
        const L = LOf(layout); let hidden = false;
        for (const q of plots.values()) { if (q.key === key || q.key === 'rift') continue; const [qx, qy] = L[q.key] ?? [99, 99]; if (Math.abs(qx - sx) < (pr + q.pr) * 1.2 && qy < sy && sy - qy < 4) { hidden = true; break; } }
        if (!hidden) return [sx, sy];
      }
      return first;
    },
    beginMove(key, cb) {
      const o = plots.get(key); if (!o || !layout || key === 'rift') return false;
      if (mv) api.endMove(false);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(o.pr + 0.12, 48).rotateX(-Math.PI / 2), discMat); disc.renderOrder = 10; scene.add(disc);
      let ghost: THREE.Mesh | undefined;
      if (o.sprite) { const gm = (o.sprite.material as THREE.MeshBasicMaterial).clone(); gm.transparent = true; gm.opacity = 0.8; gm.color = new THREE.Color(0.86, 1.02, 1.12); gm.depthTest = false; gm.depthWrite = false; ghost = new THREE.Mesh(o.sprite.geometry, gm); ghost.quaternion.copy(o.sprite.quaternion); ghost.renderOrder = 11; scene.add(ghost); (o.sprite.material as THREE.MeshBasicMaterial).opacity = 0.3; (o.sprite.material as THREE.MeshBasicMaterial).transparent = true; }
      if (!ghost && o.arena) { const gm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, color: new THREE.Color(0.86, 1.02, 1.12), depthTest: false, depthWrite: false, toneMapped: false }); ghost = new THREE.Mesh(o.arena.geometry.clone(), gm); ghost.position.copy(o.arena.position); ghost.renderOrder = 11; scene.add(ghost); o.extra.forEach(e => e.visible = false); }
      const L = LOf(layout); mv = { key, spot: L[key], ok: true, cb, ghost, disc };
      hostEl?.classList.add('t3-moving'); moveTo(...L[key]); cb(mv.ok);
      return true;
    },
    endMove(commit) {
      if (!mv) return null;
      const m = mv, o = plots.get(m.key); mv = null;
      scene.remove(m.disc); m.disc.geometry.dispose();
      if (m.ghost) { scene.remove(m.ghost); (m.ghost.material as THREE.Material).dispose(); if (o?.arena) m.ghost.geometry.dispose(); }
      if (o?.sprite) (o.sprite.material as THREE.MeshBasicMaterial).opacity = 1;
      if (o?.arena && (!soloKey || soloKey === o.key)) o.extra.forEach(e => e.visible = true);
      gridPts.visible = false; hostEl?.classList.remove('t3-moving'); invalidate();
      return commit && m.ok ? m.spot : null;
    },
    prologue(heroArt) {
      const rd = opts.reduced(), L = layout ? LOf(layout) : LAYOUTS.tall, rift = L.rift, savedContent = { ...content }, savedCh = baseCh;
      const far = new THREE.Group(); scene.add(far);
      const wait = (ms: number) => new Promise<void>(r => setTimeout(r, rd ? 0 : ms));
      const tween = (ms: number, step: (k: number) => void) => new Promise<void>(res => { const t0 = performance.now() + 0, dur = rd ? 1 : ms; flashes.push({ m: new THREE.Object3D(), t0, dur, step: k => { const e = Math.max(0, Math.min(1, k)); step(e); if (e >= 1) res(); } }); invalidate(); });
      // the far land: one slab of the same grass and rock beyond the fissure
      const fy0 = rift[1] + 1.35, fy1 = rift[1] + 10;
      // a ragged edge, so the far land reads as ground and not as a board
      const edge: Spot[] = [];
      for (let i = 0; i <= 14; i++) edge.push([-7 + i, fy0 + (i % 2 ? 0.12 : -0.08)]);
      for (let i = 0; i <= 10; i++) { const t = i / 10; edge.push([7 + 0.6 * t + 0.35 * Math.sin(t * 9), fy0 + (fy1 - fy0) * t]); }
      for (let i = 0; i <= 14; i++) edge.push([7.6 - i * (15.2 / 14), fy1 + 0.4 * Math.sin(i * 1.7)]);
      for (let i = 0; i <= 10; i++) { const t = 1 - i / 10; edge.push([-7.6 + 0.4 * Math.sin(t * 7), fy0 + (fy1 - fy0) * t]); }
      const shape = new THREE.Shape(edge.map(([x, y]) => { const w = W(x, y); return new THREE.Vector2(w.x, -w.z); }));
      const slab = new THREE.ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: false }); slab.rotateX(-Math.PI / 2); slab.translate(0, -1.6, 0);
      const farRock = new THREE.Mesh(slab, new THREE.MeshStandardMaterial({ color: 0x5b5450, roughness: 0.95, flatShading: true })); farRock.receiveShadow = true;
      const gTex = texU.grass.value.clone(); gTex.wrapS = gTex.wrapT = THREE.RepeatWrapping; gTex.repeat.set(0.35, 0.35); gTex.needsUpdate = true;
      const topG = new THREE.ShapeGeometry(shape, 1).rotateX(-Math.PI / 2).translate(0, 0.01, 0);
      { // the far land fades into the morning haze: vertex alpha by distance from the seam
        const pa = topG.getAttribute('position') as THREE.BufferAttribute, ca = new Float32Array(pa.count * 4);
        for (let i = 0; i < pa.count; i++) { const [, sy] = toSpot(pa.getX(i), pa.getZ(i)); const t = Math.max(0, Math.min(1, (sy - fy0) / (fy1 - fy0))); ca.set([1, 1, 1, 1 - Math.pow(t, 1.6)], i * 4); }
        topG.setAttribute('color', new THREE.BufferAttribute(ca, 4));
      }
      const top = new THREE.Mesh(topG, new THREE.MeshStandardMaterial({ map: gTex, color: 0xd6dfb4, roughness: 1, vertexColors: true, transparent: true, depthWrite: false }));
      top.receiveShadow = true; far.add(top); farRock.visible = false;
      // painted trees from the island's own set, thinning out toward the haze
      const trees: [string, number, number, number][] = [];
      for (let i = 0; i < 16; i++) {
        const side = i % 2 ? 1 : -1, x = side * (1.5 + ((i * 37) % 47) / 47 * 4.2), y = fy0 + 0.7 + ((i * 53) % 61) / 61 * (fy1 - fy0) * 0.55;
        trees.push([i % 5 === 0 ? 'oak' : i % 7 === 3 ? 'deadtree' : 'pine', x, y, 1.15 + ((i * 29) % 17) / 17 * 0.35]);
      }
      trees.sort((p1, p2) => p2[2] - p1[2]).forEach(([n, sx, sy, w]) => {
        const [aw, ah] = PROP_SPR[n], hs = w * ah / aw, mat = propMat(n).clone();
        const t = new THREE.Mesh(new THREE.PlaneGeometry(w, hs), mat); t.position.copy(W(sx, sy)).addScaledVector(UP, hs * 0.36).addScaledVector(TOCAM, SHIFT);
        t.quaternion.copy(camera.quaternion); t.renderOrder = 2; mat.transparent = true; mat.opacity = 1 - Math.min(1, (sy - fy0) / (fy1 - fy0)) * 0.9; t.userData.op = mat.opacity; far.add(t);
      });
      // the seam: an additive violet-cyan line along the gap
      const seam = new THREE.Mesh(new THREE.PlaneGeometry(15, 0.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, color: 0x9b5cff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, ...ADD }));
      seam.position.copy(W(0, rift[1] + 1.25, 0.05)); seam.rotation.y = Math.PI / 4; scene.add(seam);
      // the hero: a billboard, lying (rotated) until the first beat
      let heroSpot: Spot = [0.6, rift[1] + 3.2];
      const hero = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, toneMapped: false, color: new THREE.Color(1.08, 1.08, 1.08), opacity: 0 }));
      hero.renderOrder = 5; scene.add(hero);
      const foot = new THREE.Mesh(new THREE.CircleGeometry(0.95, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, color: PAL.ink, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
      foot.scale.set(1, 1, 0.45); foot.rotation.y = Math.PI / 4; foot.renderOrder = 4; scene.add(foot);
      const heroH = 3.1; let heroAspect = 0.6;
      const placeHero = () => { hero.scale.set(heroH * heroAspect, heroH, 1); hero.position.copy(W(...heroSpot, 0)).addScaledVector(UP, heroH * 0.5).addScaledVector(TOCAM, SHIFT); hero.quaternion.copy(camera.quaternion); { // the shadow sits where the art's feet meet the ground: the billboard's foot, carried along the view ray to y = 0
        const fb = hero.position.clone().addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), -heroH * 0.39), d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        foot.position.copy(fb).addScaledVector(d, -fb.y / d.y); foot.position.y = 0.03; } (foot.material as THREE.MeshBasicMaterial).opacity = 0.85 * (hero.material as THREE.MeshBasicMaterial).opacity; invalidate(); };
      loadArt(heroArt).then(a => { (hero.material as THREE.MeshBasicMaterial).map = a.tex; (hero.material as THREE.MeshBasicMaterial).needsUpdate = true; heroAspect = a.w / a.h; placeHero(); }).catch(() => {});
      let crossRes: (() => void) | null = null, dragH = false;
      const onDown = (e: PointerEvent) => { if (!crossRes) return; const r = rect(), g = groundAt(e.clientX - r.left, e.clientY - r.top); if (g && Math.hypot(g[0] - heroSpot[0], g[1] - heroSpot[1]) < 2.2) { dragH = true; e.stopImmediatePropagation(); } };
      const onMove = (e: PointerEvent) => { if (!dragH) return; e.stopImmediatePropagation(); const r = rect(), g = groundAt(e.clientX - r.left, e.clientY - r.top); if (!g) return; heroSpot = [Math.max(-5, Math.min(5, g[0])), Math.max(rift[1] - 3.5, Math.min(fy1 - 1, g[1]))]; placeHero(); if (heroSpot[1] < rift[1] - 1.3 && crossRes) { const r2 = crossRes; crossRes = null; dragH = false; const s0: Spot = [...heroSpot]; tween(500, k => { heroSpot = [s0[0] * (1 - k) + 1.7 * k, s0[1] + (rift[1] - 4.6 - s0[1]) * k]; placeHero(); }); r2(); } };
      const onUp = () => { dragH = false; };
      canvas.addEventListener('pointerdown', onDown, true); canvas.addEventListener('pointermove', onMove, true); canvas.addEventListener('pointerup', onUp, true);
      // the camera leans in on the seam: zoom on the land around it (the island's own framing stays underneath)
      const frame = () => { content = savedContent; baseCh = savedCh; pan = { u: 0, v: 0 }; zoom = 1; fit(); freeCam = true; zoom = 1.6; pan = { u: -centre.u, v: (rift[1] + 1.6) * SP - centre.v }; applyView(); invalidate(); };
      return {
        async open() { plotsG.visible = false; hostEl?.classList.add('t3-pro'); await wait(500); frame(); placeHero(); await tween(900, k => { (hero.material as THREE.MeshBasicMaterial).opacity = k; placeHero(); }); },
        async crack() {
          const p0 = { ...pan };
          await tween(1400, k => { const m = seam.material as THREE.MeshBasicMaterial; m.opacity = Math.min(1, k * 1.4); seam.scale.set(0.2 + 0.8 * k, 1, 1 + 0.6 * Math.sin(k * 9) * (1 - k)); m.color.setHex(k < 0.6 ? 0x9b5cff : 0x3fe6ff); if (!rd) { pan.u = p0.u + Math.sin(k * 40) * 0.05 * (1 - k); applyView(); } });
        },
        cross(hint) {
          frame();
          return new Promise<void>(res => {
            crossRes = res;
            const show = () => { if (!crossRes) { hint(-1, -1); return; } const [x, y] = toPx(hero.position); const [, ty] = toPx(W(heroSpot[0], rift[1] - 2.2, 0)); hint(x, (y + ty) / 2); requestAnimationFrame(show); };
            show();
          });
        },
        async tear() {
          const m = seam.material as THREE.MeshBasicMaterial, p0 = { ...pan };
          const pv0 = pan.v, z0 = zoom, mats: THREE.Material[] = []; far.traverse(c => { const mm = (c as THREE.Mesh).material as THREE.Material | undefined; if (mm) { mm.transparent = true; if (mm.userData.op === undefined) mm.userData.op = (c.userData.op as number | undefined) ?? mm.opacity; mats.push(mm); } });
          const away = W(0, 7, 0).sub(W(0, 0, 0));
          await tween(rd ? 1 : 2200, k => {
            const e = 1 - Math.pow(1 - k, 3); far.position.copy(away).multiplyScalar(e); far.position.y = -2.2 * e * e;
            for (const mm of mats) mm.opacity = (mm.userData.op as number) * (1 - e);
            m.opacity = Math.max(0, 1 - k * 1.5); zoom = z0 - 0.1 * e; p0.v = pv0 - 3.6 * SP * e;
            pan.u = p0.u + (!rd && k < 0.3 ? Math.sin(k * 60) * 0.05 * (1 - k / 0.3) : 0); pan.v = p0.v + (!rd && k < 0.3 ? Math.cos(k * 50) * 0.03 * (1 - k / 0.3) : 0); applyView();
          });
          far.visible = false; await wait(300);
        },
        close() {
          canvas.removeEventListener('pointerdown', onDown, true); canvas.removeEventListener('pointermove', onMove, true); canvas.removeEventListener('pointerup', onUp, true);
          for (const o of [far, seam, hero, foot]) { scene.remove(o); o.traverse(c => { const mm = c as THREE.Mesh; mm.geometry?.dispose(); (mm.material as THREE.Material)?.dispose?.(); }); }
          plotsG.visible = true; freeCam = false; hostEl?.classList.remove('t3-pro'); content = savedContent; baseCh = savedCh; pan = { u: 0, v: 0 }; zoom = 1; fit(); shadowDirty();
        },
      };
    },
    solo(key) {
      soloKey = key;
      const others = [...plots.values()].filter(o => o.key !== key && !(mv && mv.key === o.key && o.arena));
      if (key) { enforceSolo(); shadowDirty(); invalidate(); return; }
      const rd = opts.reduced(), t = performance.now();
      others.sort((a, b) => a.top.z - b.top.z).forEach((o, i) => {
        if (o.sprite) o.sprite.visible = true; if (o.caster) o.caster.visible = true; o.extra.forEach(e => e.visible = true);
        if (!rd && o.sprite) { o.anim = { t0: t + 200 + i * 160, dur: 750, kind: 'drop' }; anims.add(o); }
      });
      shadowDirty(); invalidate();
    },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis);
      for (const o of plots.values()) clearPlot(o);
      plots.clear(); anims.clear(); labels.clear(); hostEl = null;
      for (const f of flashes) f.m.traverse(c => { const m = c as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material)?.dispose(); });
      flashes.length = 0;
      world.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); });
      for (const m of decorMeshes) m.dispose();
      // GLB props and ground textures stay cached for the next Town; only their GPU copies go.
      glb?.forEach(parts => parts.forEach(pt => { pt.geo.dispose(); const mm = pt.mat as THREE.MeshStandardMaterial; mm.map?.dispose(); mm.normalMap?.dispose(); mm.dispose(); }));
      for (const t of texCache.values()) t.then(x => x.dispose(), () => {});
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
