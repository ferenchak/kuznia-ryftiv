// The Rift's foes and guardians as jointed 3D figures (v35). art-src/foes/foes.py models them; this file loads the one
// packed file, builds a figure per foe and bends its bones in code: gait from the distance walked, a wind-up for each
// kind of attack, the strike, a hit, a stun, stepping out of the Rift and burning away.
// A figure is about one unit tall, stands at its group's origin and looks along +Z.
import * as THREE from 'three';
import { FLOOR_AT } from './deaths58';

/** How a foe attacks, as the figure shows it. */
export type FigAct = '' | 'lunge' | 'shot' | 'spread' | 'slam' | 'charge' | 'burst' | 'mortar' | 'chant' | 'dive' | 'triple' | 'summon' | 'volley' | 'ring' | 'fuse' | 'leap' | 'combo' | 'combo2' | 'rain' | 'burrow' | 'fissure' | 'bounce' | 'spiral' | 'roar' | 'bellows' | 'coil' | 'net' | 'mirror' | 'gears' | 'beat';
export interface FigPose {
  /** Radians of gait (one step per PI) and how much of a full stride, 0..1. */
  phase: number; stride: number; time: number; dt: number;
  /** The attack in hand: wind-up 0..1 (0 when none), then seconds since the strike (big when none). */
  act: FigAct; wind: number; since: number; charging: boolean;
  /** 0..1 each: a fresh hit (hx, hz: its push in the figure's own frame), stunned, slumped after an attack. */
  hit: number; hx: number; hz: number; stun: number; slump: number;
  /** 0..1: how far out of the Rift, and how far burnt away. */
  born: number; gone: number;
  flash: number; burn: number; still: boolean;
  /** 0..1: it runs, not walks. */ run?: number;
}
type Bone = THREE.Bone;
interface Rec { art: number; name: string; plan: string; v: number; i: number; o: number; top: number; w: number; bones: [string, number, number, number, number][] }
export interface FoeFig {
  group: THREE.Group; mesh: THREE.SkinnedMesh; xray: THREE.SkinnedMesh; art: number; plan: string; top: number; width: number;
  /** Forget the foe this figure played before (figures are reused). */
  reset(): void;
  /** One bone and where it rests, for scenes that move parts by hand (after pose()). */
  bone(name: string): { b: THREE.Bone; rest: THREE.Vector3 } | null;
  /** Shows or hides the part that hangs on one bone. */
  show(bone: string, on: boolean): void;
  hue(c: THREE.Color): void; pose(p: FigPose, scale: number, yaw: number): void; dispose(): void;
}
export interface FoeKit { has(art: number): boolean; top(art: number): number; make(art: number): FoeFig;
  /** The bare shape and its material, for things drawn many at a time (InstancedMesh). */
  prop(art: number, hue: THREE.Color, painted?: boolean): { geo: THREE.BufferGeometry; mat: THREE.Material };
  upload(arts: number[], gl: THREE.WebGLRenderer): Promise<void>;
  dispose(): void }

const V = 47; // bump with every rebuild of the figures: the server lets browsers keep it for a year
/** The five painted views on one sheet of 3 x 2 squares: front, left, back / right, top. */
const SKIN_GLSL = /* glsl */`uniform sampler2D uSheet; uniform vec4 uCoat, uBox; uniform float uHas, uLift, uDeep; varying vec4 vSee; varying float vTopW, vTopY; varying vec3 vRaw;
  const float uRelief = .008;
  vec3 view(vec2 q, vec2 cell){ q = clamp(q / uBox.w * .5 + .5, .004, .996); return texture2D(uSheet, vec2((cell.x + q.x) / 3., (1. - cell.y + q.y) / 2.)).rgb; }
  vec3 skin(vec3 base, out float l){ vec3 q = vRaw - uBox.xyz; vec4 w = vSee * uHas; float tp = vTopW * uHas, s = w.x + w.y + w.z + w.w + tp; vec3 c = base * max(0., 1. - s);
    c += view(vec2(q.x, q.y), vec2(0., 0.)) * w.x + view(vec2(-q.z, q.y), vec2(1., 0.)) * w.y + view(vec2(-q.x, q.y), vec2(2., 0.)) * w.z + view(vec2(q.z, q.y), vec2(0., 1.)) * w.w + view(vec2(q.x, -q.z), vec2(1., 1.)) * tp;
    l = dot(c, vec3(.333)); return c; }\n`;
/** The middle and half size of the square every view was drawn in (views.html). */
const viewOf = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); const b = g.boundingBox!, c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()); return new THREE.Vector4(c.x, c.y, c.z, Math.max(z.x, z.y, z.z) * 0.54); };
/** Guardians, the smith and the broker stand tall enough; everyone else is small on a phone and gets more light. */
const BIG = (art: number) => art >= 14 && art < 30;
const smallSheets = () => Math.min(innerWidth, innerHeight) < 700;
const sheetUrl = (art: number, small: boolean) => `/img/v49/foe-${art}${small && !((art >= 14 && art <= 17 || art >= 22 && art <= 27)) /* a guardian fills a third of a phone: the small sheet smeared on it */ ? '-s' : ''}.webp?v=${SKIN_V}`;
const kept = new Map<string, Promise<HTMLImageElement>>();
const keepPic = (u: string) => { let p = kept.get(u); if (!p) { p = new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => { i.decode().catch(() => { /* drawn later */ }).then(() => res(i)); }; i.onerror = rej; i.src = u; }); kept.set(u, p); p.catch(() => kept.delete(u)); } return p; };
const SKIN_V = 24; // bump when a sheet changes
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { x = c01(x); return x * x * (3 - 2 * x); };
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
/** 0 standing, 1 lying: slow to start, then the floor. */
const fallen = (g: number) => Math.pow(c01(g / FLOOR_AT), 2.3);
/** The shudder of a body that digs itself in. */
const dig = (on: boolean, w: number, t: number) => on ? w * sin(t * 42) : 0;

/** The smith's round when nobody else swings his hammer: three heavy blows, then he turns the blade over and starts again.
 *  n counts the blows since time 0, so whoever draws the sparks knows when steel meets steel. */
export function smithAt(t: number): { up: number; wrist: number; since: number; turn: number; side: number; n: number } {
  const HITS = [0.95, 1.95, 2.95], ROUND = 4.5, FALL = 0.13, k = Math.floor(t / ROUND), u = t - k * ROUND;
  let i = -1; for (let j = 0; j < 3; j++) if (u >= HITS[j]) i = j;
  const since = i < 0 ? u + ROUND - HITS[2] : u - HITS[i], next = i < 2 ? HITS[i + 1] - u : u < 9 ? HITS[0] + ROUND - u : 9;
  // up: a rebound off the steel, a slow raise, a breath at the top, then the fall; low and still while the blade is turned
  const h = i === 1 ? 1 : i === 0 ? 0.94 : 0.88, bounce = 0.17 * Math.exp(-since * 6) * Math.abs(sin(since * 15)), raise = next < 0.80 ? ease((0.80 - next) / 0.52) : 0, fall = next < FALL ? 1 - Math.pow((FALL - next) / FALL, 2.2) : 1, late = next < 0.80 ? ease((0.72 - next) / 0.50) : 0, snap = next < FALL ? 1 - Math.pow((FALL - next) / FALL, 3.2) : 1;
  const idle = i === 2 ? 0.46 * ease((since - 0.16) / 0.34) * (1 - ease((u - 4.16) / 0.34)) : 0;
  return { up: Math.max(bounce, h * raise * fall, idle), wrist: Math.max(bounce * 0.8, h * late * snap, idle * 0.5), since, turn: i === 2 ? c01((since - 0.42) / 0.72) : 0, side: k % 2, n: k * 3 + i + 1 };
}

/** Puts the foes' files in the browser's cache ahead of time, so the first fight does not wait for them. */
/** The painted sheets of these figures, fetched and decoded ahead of the room that needs them. */
export const keepSkins = (arts: number[]) => Promise.allSettled(arts.map(a => keepPic(sheetUrl(a, smallSheets()))));
/** v105: one file a figure (art-src/foes/split.py): its shape, then, for every corner, how much it takes from each of the five painted views and
 *  its colour where no view reaches (art-src/foes49/paint.py). A floor asks for its own ten or so and not for all 27. */
const ONE = (art: number) => `/models/foes/f/${art}.bin?v=${V}`;
const bytes = (u: string) => fetch(u).then(r => r.ok ? r.arrayBuffer() : null);
export const warmFoes = (arts: number[] = []) => Promise.allSettled([keepSkins(arts), fetch(`/models/foes/foes.json?v=${V}`).then(r => r.arrayBuffer()), ...arts.map(a => bytes(ONE(a)))]);

/** arts: the figures wanted now; the kit is ready when they are here, and the rest of the set follows quietly. */
export async function loadFoes(set: 'foes' | 'loot' | 'powers' = 'foes', arts: number[] = [], coat = 0): Promise<FoeKit | null> {
  // v122: the crystal that grows on every foe takes the light of the floor's star (coatAt in worlds.ts); 0 leaves it violet.
  const uCoat = { value: new THREE.Vector4(0, 0, 0, 0) }; if (coat) { const c = new THREE.Color(coat); uCoat.value.set(c.r, c.g, c.b, 1); }
  const meta = await fetch(`/models/foes/${set}.json?v=${V}`).then(r => r.ok ? r.json() : null).catch(() => null) as { foes: Rec[] } | null; if (!meta) return null;
  let gone = false; const recs = new Map<number, Rec>(), data = new Map<number, ArrayBuffer>(), skinAt = new Map<number, number>();
  const size = (r: Rec) => r.v * 14 + r.i * 2;
  /** Takes a figure's file in. One cut short, or not the file asked for, is left out. */
  const take = (r: Rec, b: ArrayBuffer | null) => { const n = size(r); if (!b || b.byteLength < n) return; if (b.byteLength === n + r.v * 8 && new Uint8Array(b, n).some(x => x > 0)) skinAt.set(r.art, n); data.set(r.art, b); recs.set(r.art, r); };
  /** A figure nobody asked for yet (a data saver, or a floor that changed under way) is fetched when it first steps in, and wears its flat picture until then. */
  let want: (art: number) => void = () => {};
  if (set === 'foes') {
    const get = (r: Rec) => bytes(ONE(r.art)).catch(() => new Promise(f => setTimeout(f, 1500)).then(() => bytes(ONE(r.art)))).then(b => take(r, b)).catch(() => { /* drawn flat */ }), now = meta.foes.filter(r => !arts.length || arts.includes(r.art));
    await Promise.all(now.map(get)); if (!recs.size) return null;
    const asked = new Set<number>(); want = a => { if (gone || asked.has(a)) return; asked.add(a); const r = meta.foes.find(x => x.art === a); if (r) void get(r); };
    if (now.length < meta.foes.length && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) setTimeout(async () => { for (const r of meta.foes) if (!recs.has(r.art) && !gone) await get(r); }, 9000);
  } else { const all = await bytes(`/models/foes/${set}.bin?v=${V}`).catch(() => null); if (!all) return null; for (const r of meta.foes) take(r, all.slice(r.o, r.o + size(r))); if (recs.size < meta.foes.length) return null; }
  const geos = new Map<number, THREE.BufferGeometry>();
  const geoOf = (r: Rec) => {
    let g = geos.get(r.art); if (g) return g;
    const buf = data.get(r.art)!, dv = new DataView(buf), skin = new Uint8Array(buf), n = r.v, pos = new Int16Array(n * 3), nor = new Int8Array(n * 3), col = new Uint8Array(n * 3), mat = new Uint8Array(n), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    const pf = new Float32Array(n * 3), sum = new Map<string, number[]>(), key: string[] = [];
    for (let k = 0, o = 0; k < n; k++, o += 14) {
      for (let j = 0; j < 3; j++) { pos[k * 3 + j] = dv.getInt16(o + j * 2, true); pf[k * 3 + j] = pos[k * 3 + j] / 2000; nor[k * 3 + j] = dv.getInt8(o + 6 + j); col[k * 3 + j] = dv.getUint8(o + 9 + j); }
      mat[k] = dv.getUint8(o + 12); si[k * 4] = dv.getUint8(o + 13); sw[k * 4] = 255;
      const q = `${pos[k * 3]},${pos[k * 3 + 1]},${pos[k * 3 + 2]},${si[k * 4]}`; key.push(q); const s = sum.get(q) ?? [0, 0, 0]; for (let j = 0; j < 3; j++) s[j] += nor[k * 3 + j]; sum.set(q, s);
    }
    for (let k = 0; k < n; k++) { const s = sum.get(key[k])!, l = Math.hypot(s[0], s[1], s[2]) || 1; let d = 0; for (let j = 0; j < 3; j++) d += nor[k * 3 + j] / 127 * s[j] / l; if (d > 0.62) for (let j = 0; j < 3; j++) nor[k * 3 + j] = Math.round(127 * s[j] / l); } // v48: soft bends are round, hard edges stay sharp
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pf, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 3, true)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(n * 14, n * 14 + r.i * 2)), 1));
    const at = skinAt.get(r.art);
    if (at !== undefined) { const see = new Uint8Array(n * 4), top = new Uint8Array(n); for (let k = 0; k < n; k++) { const o = at + k * 8; for (let j = 0; j < 4; j++) see[k * 4 + j] = skin[o + j]; top[k] = skin[o + 4]; for (let j = 0; j < 3; j++) col[k * 3 + j] = skin[o + 5 + j]; }
      g.setAttribute('aSee', new THREE.BufferAttribute(see, 4, true)); g.setAttribute('aTop', new THREE.BufferAttribute(top, 1, true)); }
    data.delete(r.art); geos.set(r.art, g); return g;
  };
  const NOISE = /* glsl */`
    float fh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float fn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(mix(fh(i), fh(i + vec3(1,0,0)), f.x), mix(fh(i + vec3(0,1,0)), fh(i + vec3(1,1,0)), f.x), f.y), mix(mix(fh(i + vec3(0,0,1)), fh(i + vec3(1,0,1)), f.x), mix(fh(i + vec3(0,1,1)), fh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n`;
  const small = smallSheets(), blank = new THREE.DataTexture(new Uint8Array([90, 90, 96, 255]), 1, 1); blank.needsUpdate = true;
  const sheets = new Map<number, { value: THREE.Texture; has: { value: number }; on?: Promise<void> }>();
  /** The painted sheet of one figure, asked for when the figure is first needed; till it comes the figure wears the paint's own flat colours. */
  const sheetOf = (art: number) => { let u = sheets.get(art); if (!u) { const v: { value: THREE.Texture; has: { value: number }; on?: Promise<void> } = u = { value: blank, has: { value: 0 } }; sheets.set(art, v);
    v.on = keepPic(sheetUrl(art, small)).catch(() => new Promise(r => setTimeout(r, 4000)).then(() => keepPic(sheetUrl(art, small)))).then(im => { if (gone) return; const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; v.value = t; v.has.value = 1; }).catch(() => { /* flat colours stay */ }); } return u; };
  interface U { uTop: { value: number }; uHue: { value: THREE.Color }; uGlow: { value: number }; uFlash: { value: THREE.Vector4 }; uDis: { value: number }; uEdge: { value: THREE.Color }; uRim: { value: number } }
  const paint = (u: U, art = -1) => {
    const box = skinAt.has(art) ? viewOf(geoOf(recs.get(art)!)) : null, uSheet = box ? sheetOf(art) : null;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, envMapIntensity: 0.6 });
    // the abbot alone may turn to glass: his blending is always on, so that no second program is built in the middle of a fight; solid, he writes 1
    if (art === 25) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor; }
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u); if (box) Object.assign(sh.uniforms, { uSheet, uCoat, uHas: uSheet!.has, uBox: { value: box }, uLift: { value: BIG(art) ? 1 : 1.32 }, uDeep: { value: art === 23 ? 1.7 : art === 22 ? 1.35 : art === 27 ? 0.9 : art === 25 ? 1.015 : art === 26 ? 0.985 : art === 24 ? 1.005 : art >= 22 && art <= 27 ? 1 : 0 } });
      sh.vertexShader = 'attribute vec3 aCol; attribute float aMat; uniform float uTop; varying vec3 vC; varying float vMt; varying vec3 vO; varying vec3 vN0; varying float vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vN0 = normal; vC = aCol; vMt = aMat; vO = position; vH = .62 + .62 * smoothstep(.05, .75, position.y / uTop);');
      sh.fragmentShader = 'uniform vec3 uHue, uEdge; uniform float uGlow, uDis, uRim; uniform vec4 uFlash; varying vec3 vC; varying float vMt; varying vec3 vO; varying vec3 vN0; varying float vH;\n' + NOISE + sh.fragmentShader
        .replace('#include <color_fragment>', `
          float dn = 0.0; if (uDis > 0.001) { dn = fn(vO * 11.0) * .7 + fn(vO * 27.0) * .3 - uDis * 1.12 + .06; if (dn < 0.0) discard; }
          float mt = step(.5, vMt) * step(vMt, 1.5), gl = step(1.5, vMt) * step(vMt, 2.5), fx = step(2.5, vMt) * step(vMt, 3.5), cr = step(3.5, vMt);
          vec3 cc = pow(vC, vec3(2.2)); float lum = dot(vC, vec3(.333)); vec3 hu = uHue * (.35 + lum * 1.05);
          // v37: worked surfaces. Hide wears rows of scales, iron wears seams, scratches and dents; both fade when too small to read.
          vec3 an = abs(vN0); vec2 q2 = an.z > max(an.x, an.y) ? vO.xy : an.x > an.y ? vO.zy : vO.xz; float pw = max(fwidth(q2.x), fwidth(q2.y)), fad = 1.0 - smoothstep(.010, .026, pw), sk = (1.0 - min(1., mt + gl + fx + cr)) * step(vC.r, vC.b * 1.02);
          vec2 sc = q2 * vec2(17., 15.); sc.x += .5 * mod(floor(sc.y), 2.); float cell = fh(vec3(floor(sc), 3.)), sd = length((fract(sc) - vec2(.5, 1.)) * vec2(1., .8));
          float scale = 1.0 - (.34 * smoothstep(.40, .60, sd) - .16 * (1. - smoothstep(.0, .38, sd)) - .14 * (cell - .5)) * fad;
          vec2 pn = q2 * vec2(5.2, 6.4); pn.x += .5 * mod(floor(pn.y), 2.); vec2 pe = min(fract(pn), 1. - fract(pn)) / vec2(5.2, 6.4); float seam = 1. - smoothstep(pw * .6, pw * 1.5 + .004, min(pe.x, pe.y)), lip = (1. - smoothstep(pw * 1.5 + .004, pw * 3. + .009, min(pe.x, pe.y))) * (1. - seam);
          float dent = fn(vO * 9.) - .5, scr = smoothstep(.70, .84, fn(vec3(q2.x * 9. + q2.y * 6., q2.y * 70. - q2.x * 30., 1.)));
          float iron = 1.0 + .34 * dent - .42 * seam * fad + .16 * lip * fad + .30 * scr * fad;
          
          cc *= mix(1., scale * (1. + .30 * dent), sk) * mix(1., iron, mt) * mix(1., 1. + .34 * dent, 1. - max(sk, mt)); cc = mix(cc * mix(vec3(.98, .96, 1.16), vec3(.92, .98, 1.12), mt) * vH, mix(cc, hu, .72) * .55, cr); cc = mix(cc, hu, gl); cc = mix(cc, pow(max(cc, 0.), vec3(1.28)) * 1.22, 1. - max(gl, cr));  
          diffuseColor.rgb = cc * (1.0 - .72 * (gl + fx));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.80, .60, mt); roughnessFactor = mix(roughnessFactor, .16, cr); roughnessFactor = clamp(roughnessFactor + mt * (.30 * dent + .25 * seam * fad - .14 * scr), .08, 1.);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mt * .4;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>')
        .replace('#include <emissivemap_fragment>', `
          float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4);
          totalEmissiveRadiance += cc * ((gl + fx) * uGlow * 1.3 + cr * (.22 + .30 * uGlow)) + (vec3(.20, .30, .42) + uHue * .20) * rim * uRim * .85;
          totalEmissiveRadiance = mix(totalEmissiveRadiance, uFlash.rgb * (.65 + .6 * rim), uFlash.a);
          float glass = 1.; if (uDis < -.5) { float fr = 1. - abs(dot(normalize(normal), normalize(vViewPosition))); glass = .46 + .50 * smoothstep(.30, .85, fr) + .25 * gl; totalEmissiveRadiance = totalEmissiveRadiance * .4 + vec3(.46, .46, 1.) * smoothstep(.40, .92, fr) * 1.05 + vec3(.05, .05, .11); } // a glass double: clear in the middle, a bright edge
          if (uDis > 0.001) totalEmissiveRadiance += uEdge * smoothstep(.13, .0, dn) * 3.2;`);
    };
    if (box) { const base = m.onBeforeCompile.bind(m); m.onBeforeCompile = (sh, rr) => { base(sh, rr);
      sh.vertexShader = 'attribute vec4 aSee; attribute float aTop; varying vec4 vSee; varying float vTopW, vTopY; varying vec3 vRaw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSee = aSee; vTopW = aTop; vRaw = position; vTopY = uTop;');
      sh.fragmentShader = SKIN_GLSL + sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a = min(glass, 1.);').replace('diffuseColor.rgb = cc * (1.0 - .72 * (gl + fx));', `
          float pl, bh = 0., steel = 0.; vec3 steelC = vec3(0.); if (uDeep > 0.) { seam = 0.; lip = 0.; } /* v149: a grid of seams laid over a round body looked like the paving seen through it: these figures have their joints in the shape */ { vec3 own = pow(vC, vec3(2.2)), pc = skin(own, pl); if (uDeep > 0.) { float so = own.r + own.g + own.b + .02, sp = pc.r + pc.g + pc.b + .02, off = distance(own / so, pc / sp), r0 = sp / so, r1 = clamp(r0, uDeep > 1.5 ? .55 : .42, uDeep > 1.5 ? 1.35 : 1.75); float free = max(max(gl, max(fx, cr)), step(.85, uDeep) * step(uDeep, .95)); /* v156: the moth's sheet is drawn on her own shape, her wings keep every colour of it */ pc *= mix(r1 / r0, 1., free); sp *= mix(r1 / r0, 1., free); pc = mix(pc, own / so * sp, .88 * smoothstep(.10, .26, off) * (1. - step(.85, uDeep) * step(uDeep, .95))); pc = mix(pc, own, step(.95, uDeep) * step(uDeep, 1.5) * (1. - max(gl, max(fx, cr))) * mix(.45, .74, mt)); /* v138: soft blots of a painted sheet make plate look like glass: iron keeps its own even tone, the wear comes from below */ if (uDeep > 1.5) pc = mix(pc, own * (.55 + .8 * pl), .9 * mt); /* v157: the serpent's crown is gold, not bone */ if (uDeep > 1.01 && uDeep < 1.02) pc = mix(pc, own * vec3(.72, .90, 1.) * (.70 + .7 * pl), .92 * cr * smoothstep(.38, .43, own.r)); /* v143: the abbot's mask and claws stay ice; the painting only gives their facets */ } /* gold that ran off its trim onto the cloth: the light of the paint, the colour of the part */ { float vi = smoothstep(.06, .34, (min(pc.r, pc.b) - pc.g) / max(max(pc.r, pc.b), .02)) * uCoat.w; pc = mix(pc, uCoat.rgb * (pl * 1.5 + .02), vi); } pc = mix(pc, pc * (.55 + .75 * hu / max(max(hu.r, hu.g), max(hu.b, .05))), (gl + cr) * .55); pc = max(mix(vec3(dot(pc, vec3(.333))), pc, (uDeep > 1.5 ? 1.3 - .5 * (1. - max(cr, gl)) : 1.3) + .2 * max(cr, gl)), 0.); /* old bone is pale, not brown */ cc = pow(pc, vec3(1.18)) * .74 * uLift * (uDeep > 1.5 ? .92 : 1. - .24 * uDeep) * mix(uDeep > 1.01 && uDeep < 1.02 ? 1.18 : mix(.62, .84, step(1.01, uLift)), 1.12, smoothstep(.0, .75, vRaw.y / vTopY));
            if (uDeep > .5 && uDeep < .95) { vec2 sq = vec2(vO.x * 58. + .5 * mod(floor(vO.y * 74.), 2.), vO.y * 74.); vec2 sf = fract(sq) - vec2(.5, .15); float row = smoothstep(.62, .30, length(sf * vec2(1., .8))), near = 1. - smoothstep(.10, .45, fwidth(sq.y)), vein = 1. - smoothstep(.0, .05, abs(fn(vO * vec3(7., 4., 7.) + 2.) - .5)); float cloth = (1. - mt) * (1. - max(gl, cr)) * smoothstep(.17, .24, abs(vO.x)) * smoothstep(.02, .0, vO.z * -1. - .02); cc *= 1. + cloth * near * (.75 * row - .42); cc = mix(cc, cc * vec3(.40, .30, .34), cloth * vein * .7); cc += cloth * vec3(.10, .035, .045) * smoothstep(.55, .75, fn(vO * 5.)); } /* the moth: rows of scales, dark veins, a powder of lighter scales */
            if (uDeep > 0.) { float fw = 1. - smoothstep(.010, .030, pw), grain = fn(vec3(q2 * vec2(22., 130.), 2.)) - .5, pit = fn(vO * 46.) - .5, wear = smoothstep(.60, .80, fn(vO * 13. + 4.)); cc *= 1. + min(uDeep, 1.) * fw * (mt * (.34 * grain + .26 * scr - .05 * wear - .46 * seam + .22 * lip) + (1. - mt) * (1. - max(gl, cr)) * (.42 * pit + .22 * grain)); if (uDeep > 1.5 && fw > .01) { float ck = abs(fn(vO * vec3(26., 20., 26.) + 3.) - .5), ck2 = abs(fn(vO * 9. + 11.) - .5); cc *= 1. - fw * (1. - max(mt, max(gl, cr))) * (.62 * (1. - smoothstep(.0, .055, ck)) * smoothstep(.45, .6, fn(vO * 7.)) + .55 * smoothstep(.52, .30, fn(vO * 17. + 5.)) * smoothstep(.2, -.7, vN0.y) + .40 * (1. - smoothstep(.0, .03, ck2))); } /* old bone: cracks */
              float used = (1. - max(gl, max(fx, cr))), g1 = fn(vO * 5.3 + 9.), g2 = fn(vO * 17. + 2.), g3 = fn(vO * 43. + 5.), run = fn(vec3(vO.x * 34., vO.y * 3.6, vO.z * 34.)); /* v135: years of work on it. Iron: soot in the hollows, rust that runs down, bare scratches; cloth and hide: faded folds and dirt toward the floor; bone: stains */
              float joint = smoothstep(.46, .60, g2 * .7 + g1 * .3 - .10 * vN0.y) * .6, iron22 = step(1.02, uDeep); float soot = smoothstep(.40 - .16 * joint, .70 - .12 * joint, g1 * .55 + g2 * .30 + .15 * g3 - .16 * vN0.y), rust = smoothstep(.56, .70, g2 * .40 + run * .45 + .15 * g3 - .08 * vN0.y), bare = smoothstep(.70, .80, g3 * .5 + fn(vec3(q2.x * 60. + q2.y * 22., q2.y * 9., 7.)) * .5) * smoothstep(-.1, .5, vN0.y);
              cc = mix(cc, cc * vec3(.36, .31, .29), soot * mix(.34, .72, joint) * used * mt); cc = mix(cc, vec3(.17, .062, .022) * (.5 + 1.1 * g3), rust * (.10 + .42 * joint) * mix(.7, 1., iron22) * used * mt * step(cc.r, cc.b * 1.9)); 
              cc *= 1. - used * (1. - mt) * (uDeep > 1.5 ? .34 : .44) * smoothstep(.42, .72, g1 * .6 + run * .4); cc += cc * used * (1. - mt) * .35 * smoothstep(.55, .75, run); if (uDeep > 1.5) { float st = smoothstep(.36, .74, g1 * .5 + g2 * .5 - .10 * vN0.y); cc = mix(cc, cc * vec3(.52, .36, .21), .80 * st * used * (1. - mt)); cc = mix(cc, cc * vec3(.42, .46, .30), .45 * smoothstep(.56, .70, g2 * .6 + g3 * .4) * used * (1. - mt)); } /* old bone: brown stains, a breath of moss */ else if (uDeep > .97 && uDeep < 1.03) { vec2 dm = vec2(q2.x * 21., q2.y * 21.); vec2 dc = abs(fract(dm + vec2(.5 * mod(floor(dm.y), 2.), 0.)) - .5); float mo = smoothstep(.10, .05, abs(dc.x + dc.y - .30)) + smoothstep(.12, .06, dc.x + dc.y); mo *= 1. - smoothstep(.02, .05, pw); cc *= 1. + used * (1. - mt) * (.75 * mo - .10 + .35 * (g2 - .5)); } /* cloth: a woven figure, rubbed in places */
              { float cf = pow(clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 1.6), lick = fn(vO * vec3(13., 6., 13.) + 3.) * .6 + fn(vO * vec3(31., 15., 31.)) * .4; cc = mix(cc, cc * mix(vec3(.62, .20, .08), vec3(1.25, 1.12, .9), cf * smoothstep(.22, .62, lick) + .12), fx * step(cc.b, cc.r * .75)); if (uDeep > 1.3 && uDeep < 1.4) { float lava = smoothstep(.02, .15, abs(fn(vO * 15. + 4.) * .7 + fn(vO * 41.) * .3 - .5)); cc = mix(cc, mix(vec3(1., .46, .07), vec3(.16, .022, .006), lava), fx * .9 * smoothstep(.55, .9, vN0.y) * step(vO.z, .24 + 9. * step(vO.y, .40))); } /* v157: slag in the ladle and the stacks has a dark crust with the fire in its cracks */ float cut2 = 1. - smoothstep(.0, .035, abs(fn(vO * 19. + 7.) - .5)); cc = mix(cc, cc * (.55 + .9 * cf) + vec3(.55, .62, .75) * (cut2 * .38 * cf + .34 * pow(1. - cf, 3.)), cr); } /* fire has a hot heart and a red skin; crystal has cracks inside and a bright edge */
              { vec3 vn = normalize(vNormal), rf = reflect(-normalize(vViewPosition), vn); float el = rf.y + .10 * (g2 - .5), sky = smoothstep(-.02, .10, el) * (1. - .55 * smoothstep(.15, .95, el)), low = (1. - smoothstep(-.75, -.10, el)), side = smoothstep(.75, .95, abs(rf.x)); float nick = smoothstep(.61, .70, fn(vec3(q2.x * 15. + q2.y * 6., q2.y * 44. - q2.x * 19., 3.))) + .8 * smoothstep(.66, .74, fn(vec3(q2.y * 13. - q2.x * 8., q2.x * 38. + q2.y * 21., 8.))), worn = smoothstep(.50, .66, g1 * .45 + g2 * .35 + g3 * .20); cc *= 1. + used * mt * (.55 * nick - .10 + .30 * worn - .20 * (1. - worn)); /* scratches and rubbed patches wide enough to be seen on a phone */ float oil = smoothstep(.54, .70, run * .7 + g1 * .3) * smoothstep(.6, -.2, vN0.y); cc *= 1. - used * mt * .45 * oil; steel = (uDeep > .98 && uDeep < .99 ? .38 : uDeep > 1.3 && uDeep < 1.4 ? .42 : 1.) * used * mt * (1. - soot * .8) * (.62 + .76 * smoothstep(.35, .65, g1 * .6 + g2 * .4)) * (1. + .5 * oil) * (.75 + .5 * grain); cc *= 1. - used * mt * (uDeep > .98 && uDeep < .99 ? .12 : .30); steelC = (vec3(.86, .88, .92) * sky + vec3(.40, .22, .11) * low * .5 + vec3(.5, .56, .66) * side * .3) * steel * (cc * 1.9 + .035); if (uDeep > .995 && uDeep < 1.005) steelC += used * (cc + .012) * vec3(3.4, 1.55, .42) * smoothstep(.62, .20, distance(vO, vec3(0., .62, -.30))) * smoothstep(-.05, .6, dot(normalize(vN0), normalize(vec3(0., .62, -.30) - vO))) * (.6 + .4 * fn(vec3(vO.xz * 9., 1.))); else if (uDeep > 1.3 && uDeep < 1.4) steelC += used * (cc + .010) * vec3(3.2, 1.05, .22) * smoothstep(.42, .16, distance(vO, vec3(0., .60, .46))); /* v150: the lantern lights the legs round it, the fire its own mouth */ } /* v136: worn steel mirrors the hall in bands: a bright one over a dark horizon, the warm floor below. Without it iron looks like glass */
              bh = used * fw * (uDeep > 1.5 ? 1.5 * g3 + 1.6 * g2 : mt * (1.9 * g2 + .55 * g3 - .10 * bare) + (1. - mt) * (1.6 * run + .5 * g3)); } } // brushed iron, pores of bone and hide: finer than a painted sheet can hold
          float core = pow(abs(dot(normalize(vNormal), normalize(vViewPosition))), 4.); if (uDeep > 1.5) { float eye = min(1., gl + fx) * step(vC.r, vC.g); cc *= mix(vec3(.62, .59, .55), vec3(1.), smoothstep(-.55, .45, vN0.y + .5 * (fn(vO * 17. + 5.) - .5))) * (1. - eye) + eye; float crust = smoothstep(.0, .10, abs(fn(vO * 31. + 9.) - .5)) * smoothstep(.30, .55, fn(vO * 15.)); cc = mix(cc, mix(vec3(.0, .035, .005), mix(vec3(.14, .74, .05), vec3(.03, .16, .015), crust), core), eye * .95); } /* v143: the serpent's fire is green, not white */ else if (uDeep > 1.01 && uDeep < 1.02) cc = mix(cc, mix(vec3(.01, .14, .30), vec3(.05, .42, .62), core), .92 * fx); /* and the abbot's eyes are cold light */ float warm = 0., wet = 0.;
          if (uDeep > 1.002 && uDeep < 1.008) { // v158: the lamp spider. The fire lights the shell round it; its glass is hot low down and sooty toward the crown; the shell is ridged and mottled
            vec3 to = vec3(0., .66, -.30) - vO; float far = length(to); warm = smoothstep(.62, .20, far) * smoothstep(-.25, .75, dot(normalize(vN0), to / max(far, .01))) * (1. - max(gl, fx));
            float face = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), up = smoothstep(.76, .99, vO.y), smoke = smoothstep(.35, .70, fn(vO * vec3(9., 5., 9.) + 1.)), dom = fx * step(.765, vO.y); cc = mix(cc, mix(vec3(.40, .115, .014), vec3(.085, .011, .003), clamp(up * .95 + .55 * smoke - .55 * face + .30, 0., 1.)) + vec3(.34, .22, .07) * pow(face, 12.) * (1. - up), dom);
            float ridge = fn(vec3(q2.x * 7., q2.y * 58., 4.)) - .5, mott = smoothstep(.48, .66, fn(vO * 12. + 6.)); cc *= 1. + mt * (.55 * ridge * (1. - smoothstep(.012, .03, pw)) - .05); float lan = smoothstep(-.12, -.18, vO.z) * smoothstep(.34, .30, length(vO.xz - vec2(0., -.30))) * step(.44, vO.y); cc = mix(cc, vec3(.115, .034, .016) * (.7 + 1.0 * fn(vO * 30.)), mt * mott * mix(.14, .55, lan) * step(cc.r, cc.b * 2.4)); cc = mix(cc, vec3(dot(cc, vec3(.4, .4, .2))) * vec3(.86, .88, 1.06), mt * (1. - lan) * .62 * step(cc.r, cc.b * 3.));
            vec3 hv = normalize(normalize(vec3(.25, .9, .35)) + normalize(vViewPosition)); wet = mt * (1. - lan) * pow(max(0., dot(normalize(vNormal + .10 * (fn(vO * 40.) - .5)), hv)), 38.) * (.55 + .45 * smoothstep(.35, .6, fn(vO * 20.))); }
          if (uDeep > 1.01 && uDeep < 1.02) { // v158: the abbot's glass is deep and dark inside, bright only along its edges and cracks
            float cold = max(cr, smoothstep(.30, .55, cc.b) * step(cc.r * 1.25, cc.b) * (1. - mt) * (1. - max(gl, fx))), mask = smoothstep(.10, .06, abs(vO.x)) * smoothstep(1.08, 1.14, vO.y) * step(.08, vO.z), face = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), bub = fn(vO * 24.), vein2 = 1. - smoothstep(.0, .05, abs(fn(vO * vec3(21., 9., 21.) + 3.) - .5)); float pur = smoothstep(.02, .16, vC.r - vC.g);
            vec3 inn = mix(vec3(.006, .032, .066), vec3(.030, .006, .070), pur), lit = mix(vec3(.13, .34, .48), vec3(.20, .085, .40), pur); vec3 g_ = mix(lit, inn, smoothstep(.15, .85, face * .9 + .35 * (bub - .5))) + lit * vein2 * .30; cc = mix(cc, g_, cold * mix(.86, .55, mask)); }
          diffuseColor.rgb = cc * (1.0 - .45 * (gl + fx));`)
        .replace('totalEmissiveRadiance += cc * (', 'totalEmissiveRadiance += wet * vec3(.50, .56, .68) * .55; totalEmissiveRadiance += (cc * 1.6 + .035) * vec3(1., .42, .10) * warm * (.9 + .5 * uGlow) * 1.5; totalEmissiveRadiance += cc * (').replace('rim * uRim * .85', 'rim * uRim * .46 * (1. - .45 * uDeep) * (1. - .75 * mt * step(.01, uDeep)) + min(uDeep, 1.) * vec3(.30, .34, .44) * smoothstep(.50, .92, 1. - abs(dot(normalize(normal), normalize(vViewPosition)))) * smoothstep(.0, .6, vN0.y) * .42 * (1. - .7 * mt) + step(.01, uDeep) * mt * vec3(.42, .45, .52) * smoothstep(.70, .95, 1. - abs(dot(normalize(normal), normalize(vViewPosition)))) * smoothstep(.15, .7, vN0.y) * .34 + (vec3(.20, .18, .21) + uHue * .62) * step(1.01, uLift) * smoothstep(.55, .95, 1. - abs(dot(normalize(normal), normalize(vViewPosition)))) * smoothstep(.1, .7, vN0.y) * .55')
        .replace('+ mt * (.30 * dent', '- mt * .24 * min(uDeep, 1.) + mt * (.30 * dent * (1. - .85 * min(uDeep, 1.))') .replace('cr * (.22 + .30 * uGlow)', 'cr * (.34 + .34 * uGlow)')
        .replace('#include <opaque_fragment>', 'outgoingLight += steelC * clamp(dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(.333)) / max(dot(diffuseColor.rgb, vec3(.333)), .01), 0., 1.6); /* no bright bands in the shade */ outgoingLight -= totalSpecular * mix(.72, mix(.25, .60 - .60 * mt, min(uDeep, 1.)), max(mt, cr)); /* painted cloth and hide already hold their own sheen: a second one lies on them like fog */\n#include <opaque_fragment>')
        .replace('float metalnessFactor = mt * .4;', 'float metalnessFactor = mt * .35;')
        .replace('float roughnessFactor = mix(.80, .60, mt);', 'float roughnessFactor = mix(uDeep > 1.5 ? 1. : .92, uDeep > .5 ? .74 : .62, mt) - .16 * smoothstep(.1, .45, pl) * mt * step(uDeep, .5);')
        .replace('#include <normal_fragment_maps>', '{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), a = cross(dy, normal), b = cross(normal, dx); float h = (pl * (1. - .8 * mt * step(.95, uDeep) * step(uDeep, 1.5)) + bh) * uRelief, dt = dot(dx, a); vec3 g = sign(dt) * (dFdx(h) * a + dFdy(h) * b); normal = normalize(abs(dt) * normal - g); }'); };
      const key = 'foe-skin179'; m.customProgramCacheKey = () => key; return m; }
    m.customProgramCacheKey = () => 'foe-fig'; return m;
  };
  // Where a pillar hides a foe, a faint warm shape shows through it, so the player still sees what the bolts fly at.
  const xMat = new THREE.MeshBasicMaterial({ color: 0xffb259, transparent: false, blending: THREE.CustomBlending, opacity: 0.32, /* custom blending keeps it in the opaque pass: after the room, before any figure, so a figure never washes itself */ depthWrite: false, depthFunc: THREE.GreaterDepth, toneMapped: false, stencilWrite: true, stencilRef: 7, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });

  /** v135: a glass double is one shell: its depth is laid first, so no sleeve or fold behind another shows through. The same program as the shape behind a pillar. */
  const shellMat = new THREE.MeshBasicMaterial({ colorWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 4 });

  // v158: what stands under the floor is not "behind a pillar": the tips of sunk legs showed through the stone as pale wedges
  for (const m of [xMat, shellMat]) { m.onBeforeCompile = sh => { sh.vertexShader = 'varying float vGy;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vGy = (modelMatrix * vec4(transformed, 1.)).y;'); sh.fragmentShader = 'varying float vGy;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if (vGy < .5) discard;'); }; m.customProgramCacheKey = () => 'foe-ghost158'; }

  function make(art: number): FoeFig {
    const r = recs.get(art)!, geo = geoOf(r), u: U = { uTop: { value: r.top }, uHue: { value: new THREE.Color(coat || 0xa050ff) }, uGlow: { value: 1 }, /* wide flat stone catches too much edge light */ uRim: { value: r.plan === 'dais' ? 0.06 : r.plan === 'chest' || r.plan === 'hearth' ? 0.45 : 1 }, uFlash: { value: new THREE.Vector4() }, uDis: { value: 0 }, uEdge: { value: new THREE.Color(0xff8a3a) } };
    const bones: Bone[] = [], B: Record<string, Bone> = {}, rest: THREE.Vector3[] = [];
    for (const [n, p, x, y, z] of r.bones) { const b = new THREE.Bone(); b.name = n; const q = p < 0 ? [0, 0, 0] : r.bones[p].slice(2) as number[]; b.position.set(x - q[0], y - q[1], z - q[2]); rest.push(b.position.clone()); if (p >= 0) bones[p].add(b); bones.push(b); B[n] = b; }
    const mat = paint(u, art), mesh = new THREE.SkinnedMesh(geo, mat), group = new THREE.Group(), body = new THREE.Group();
    group.add(body); body.add(bones[0], mesh); bones[0].updateMatrixWorld(true);
    const sk = new THREE.Skeleton(bones, r.bones.map(b => new THREE.Matrix4().makeTranslation(-b[2], -b[3], -b[4]))); mesh.bind(sk, new THREE.Matrix4()); mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false;
    const xray = new THREE.SkinnedMesh(geo, xMat); xray.bind(sk, new THREE.Matrix4()); xray.frustumCulled = false; xray.renderOrder = 1; mesh.renderOrder = 2; body.add(xray); let shell: THREE.SkinnedMesh | null = null; if (art === 25) { shell = new THREE.SkinnedMesh(geo, shellMat); shell.bind(sk, new THREE.Matrix4()); shell.frustumCulled = false; shell.renderOrder = 1.5; shell.visible = false; body.add(shell); }
    const bx = (n: string) => B[n];
    const restOf = (n: string) => rest[bones.indexOf(B[n])];
    const R = (n: string, x: number, y = 0, z = 0) => { const b = B[n]; if (b) b.rotation.set(x, y, z); };
    const O = (n: string, x: number, y: number, z: number) => { const b = B[n]; if (b) { const q = restOf(n); b.position.set(q.x + x, q.y + y, q.z + z); } };
    const seed = Math.random() * 6.28, HEAVY = art === 2 || art === 11 || (art >= 14 && art < 30);
    // eased copies of the raw state, so no pose ever snaps
    const s = { spin: 0, run: 0, stride: 0, wind: 0, last: 0, slump: 0, lean: 0, turn: 0, yaw: NaN, hit: 0, act: '' as FigAct, rx: 0, rz: 0, vx: 0, vz: 0 };
    const chain: { x: number; z: number }[] = [];
    /** The strike after a wind-up: 0 → 1 in 70 ms, held, then back by `len` s. */
    const strike = (t: number, len: number) => t < 0.07 ? ease(t / 0.07) : 1 - ease((t - 0.16) / Math.max(0.05, len - 0.16));

    function biped(p: FigPose, w: number, k: number) {
      const ph = p.phase, a = s.stride, T0 = p.time * 2.1 + seed, br = sin(T0) * (1 - a), big = HEAVY ? 1 : 0, rn = s.run * a, A = (big ? 0.62 + 0.22 * rn : 0.85 + 0.20 * rn) * a;
      const sn = sin(ph), cs = cos(ph); let up = 0, lean = (big ? 0.12 : 0.24) * a + (big ? 0.20 : 0.18) * rn, tw = sn * (big ? 0.16 : 0.24) * a, armL = sn * A * (0.9 + 0.35 * rn), armR = -sn * A * (0.9 + 0.35 * rn), spread = 0.10 + 0.05 * br, foreL = -0.35 - 0.35 * a - 0.55 * rn, foreR = foreL, head = -lean * 0.7, crouch = 0.03 * (1 - a) + 0.015 * br;
      crouch += (big ? 0.05 : 0.04) * a * (0.5 + 0.5 * cos(2 * ph)); // low as the feet part, high as they pass
      if (r.plan === 'flyer') { // legs trail, wings beat
        if (B.lowL) { moth(p, w, k); return; } const f = p.time * 15 + seed, wb = sin(f), dive = s.act === 'lunge' || s.act === 'dive' ? k : 0, tuck = w * 0.9, fold = s.act === 'dive' ? ease((w - 0.55) / 0.4) : 0; // v124: wings wide to climb, then shut to the body: now it drops
        for (const [q, m] of [['L', 1], ['R', -1]] as const) { R('wing' + q, 0.15 * a, m * (-0.25 * w + 0.5 * dive + 1.0 * fold), m * (0.15 + 0.62 * wb * (1 - 0.6 * dive) * (1 - fold) + 0.35 * tuck - 0.5 * dive)); R('tip' + q, 0, m * (0.6 * dive + 0.8 * fold), m * (0.45 * sin(f - 1.1) - 0.35 * dive)); R('leg' + q, 0.35 + 0.5 * a + 0.12 * sin(f * 0.5 + m) + dive * 0.5 - w * 0.9, 0, m * 0.08); R('shin' + q, 0.7 - 0.3 * a - dive * 0.4 + w * 0.6); R('arm' + q, -0.4 - 1.0 * w - 1.5 * dive + 0.1 * sin(f * 0.5), 0, m * 0.35); R('fore' + q, -0.7 + 0.5 * dive); }
        O('hips', 0, 0.05 * -cos(f - 0.4) * 0.6 + 0.04 * sin(p.time * 2.2 + seed) + 0.10 * w, -0.10 * w); R('hips', 0.18 + 0.5 * a - 0.45 * w + 0.7 * dive); R('torso', 0.05 * wb); R('head', -0.3 - 0.35 * a + 0.3 * w - 0.4 * dive, 0.2 * sin(p.time * 1.3 + seed)); R('tail', -0.2 - 0.3 * a, 0.35 * sin(p.time * 4 + seed)); R('tail2', 0.1, 0.5 * sin(p.time * 4 - 1 + seed)); return;
      }
      const heavyTwo = art === 2 || art === 11 || art === 17;
      let hipsY = 0, hipsZ = 0, tx = 0, legK = 1, tuck = 0, whirl = 0, sideL = 0, sideR = 0;
      if (w > 0 || k > 0) switch (s.act) {
        case 'slam': case 'ring': // both fists (or the mace) go up behind the head, then down into the floor
          armL += heavyTwo ? -2.5 * w + 0.35 * k * 1 - 0.95 * k : -0.5 * w; armR += -2.75 * w - 0.75 * k; foreL += heavyTwo ? -0.5 * w + 0.35 * k : 0; foreR += -0.6 * w + 0.4 * k; tx += -0.42 * w + 0.72 * k; hipsY += 0.03 * w - 0.11 * k; hipsZ += -0.05 * w + 0.07 * k; head += 0.35 * w - 0.45 * k; spread += 0.15 * w; break;
        case 'summon': armL += -2.2 * (w + k); armR += -2.2 * (w + k); spread += 0.75 * (w + k * 1.2); tx += -0.3 * w - 0.15 * k; head += -0.35 * (w + k); hipsY += 0.05 * k; break;
        case 'mortar': case 'chant': // the staff goes up in both hands, the bell tips back, then the staff strikes the floor
          armL += -1.9 * w - 0.5 * k; foreL += -0.3 * w + 0.4 * k; armR += -1.0 * w + 0.3 * k; spread += 0.35 * w; tx += -0.22 * w + 0.28 * k; head += -0.30 * w + 0.22 * k * (0.4 + 0.6 * cos(p.time * 26)); hipsY += 0.03 * w - 0.03 * k; break;
        case 'volley': case 'shot': case 'spread': case 'burst': armR += 1.25 * w - 1.6 * k; foreR += -1.0 * w + 0.9 * k; tw += -0.90 * w + 0.6 * k; tx += -0.26 * w + 0.30 * k; armL += -0.9 * w; spread += 0.30 * w; break;
        case 'leap': // right down on the haunches, then up with the knees tucked and both arms over the head
          hipsY += -0.17 * w + 0.05 * k; tx += 0.50 * w + 0.15 * k; armL += 1.0 * w - 2.7 * k; armR += 1.0 * w - 2.7 * k; foreL += -0.2 * w; foreR += -0.2 * w; head += -0.55 * w - 0.2 * k; tuck = k; legK = 1 - k; spread += 0.2 * w + 0.2 * k; break;
        case 'combo': tw += 0.75 * w - 0.95 * k; sideR += 0.95 * w - 0.35 * k; armR += -0.9 * w - 1.35 * k; foreR += -0.3 * w + 0.35 * k; armL += -0.4 * w + 0.5 * k; tx += -0.05 * w + 0.28 * k; hipsZ += 0.07 * k; hipsY += -0.04 * k; break; // a wide cut from its right
        case 'combo2': tw += -0.85 * w + 0.90 * k; armR += -1.35 * w - 0.9 * k; foreR += -0.7 * w + 0.5 * k; sideR += -0.35 * w + 0.95 * k; armL += 0.5 * w - 1.1 * k; tx += 0.10 * w + 0.20 * k; hipsZ += 0.07 * k; break; // and the backhand
        case 'rain': armL += -2.7 * w - 0.5 * k; armR += -2.7 * w - 0.5 * k; spread += 0.35 * w + 0.7 * k + 0.05 * w * sin(p.time * 38); tx += -0.35 * w + 0.30 * k; head += -0.55 * w + 0.2 * k; break; // it pulls the ceiling down
        case 'fissure': armR += -2.9 * w - 0.35 * k; foreR += -0.5 * w + 0.45 * k; armL += 0.5 * w + 0.6 * k; tw += -0.30 * w + 0.45 * k; tx += -0.35 * w + 0.95 * k; hipsY += 0.03 * w - 0.17 * k; hipsZ += 0.05 * k; head += 0.2 * w - 0.6 * k; break; // one arm into the floor, down on a knee
        case 'spiral': armL += -0.3 * w; armR += -0.3 * w; sideL += 1.35 * (w * 0.7 + k); sideR += 1.35 * (w * 0.7 + k); foreL += 0.3 * (w + k); foreR += 0.3 * (w + k); tw += 0.5 * w; hipsY += -0.05 * w; whirl = k; break; // arms out, and round it goes
        case 'burrow': armL += -2.6 * w - 0.4 * k; armR += -2.6 * w - 0.4 * k; tx += 0.25 * w + 0.9 * k; hipsY += -0.12 * w; head += 0.5 * k; break;
        case 'roar': armL += 0.6 * w - 0.2 * k; armR += 0.6 * w - 0.2 * k; sideL += 0.3 * w + 0.75 * k; sideR += 0.3 * w + 0.75 * k; foreL += -0.9 * w - 0.5 * k; foreR += -0.9 * w - 0.5 * k; tx += 0.45 * w - 0.55 * k; head += 0.4 * w - 0.75 * k + 0.04 * k * sin(p.time * 50); hipsY += -0.10 * w + 0.03 * k; break; // it folds up, then throws its chest open
        case 'bounce':
        case 'charge': // v124: down over the front knee, the whole body wound back on one side and rocking, then thrown forward behind the shield arm
          tx += 0.62 * w + 0.45 * k; armL += (art === 6 ? 0.55 : -0.75) * w - (art === 6 ? 1.5 : 0.7) * k; foreL += -0.6 * w + (art === 6 ? 0.4 * k : 0); armR += 1.5 * w + 0.6 * k; tw += (art === 6 ? -0.85 : 0.65) * w + (art === 6 ? 0.45 : 0) * k; hipsY -= 0.12 * w + 0.04 * k; hipsZ += -0.10 * w + 0.03 * w * sin(p.time * 16) + 0.08 * k; head += -0.60 * w - 0.4 * k; spread += 0.25 * w; break;
        case 'bellows': // v133: the furnace leans back and draws breath, then stands over its own belly and pours the fire out
          tx += -0.42 * w - 0.16 * k + 0.035 * k * sin(p.time * 30); hipsY += 0.03 * w - 0.07 * k; hipsZ += -0.05 * w + 0.04 * k; armL += 0.55 * w + 0.75 * k; armR += 0.55 * w + 0.75 * k; sideL += 0.25 * w + 0.55 * k; sideR += 0.25 * w + 0.55 * k; foreL += -0.5 * w - 0.3 * k; foreR += -0.5 * w - 0.3 * k; head += 0.30 * w + 0.10 * k; break;
        default: // lunge: coil back on the heels, then the whole body and both claws go forward
          tx += 0.55 * w + 0.35 * k; hipsY += -0.10 * w + 0.02 * k; hipsZ += -0.06 * w + 0.05 * k; armL += 0.9 * w - 1.9 * k; armR += 0.9 * w - 1.9 * k; foreL += -0.7 * w + 0.7 * k; foreR += -0.7 * w + 0.7 * k; head += -0.6 * w - 0.35 * k; spread += 0.35 * w; legK = 1 - 0.7 * k;
      }
      if (art === 22) B.torso.scale.set(1 + 0.10 * w * (s.act === 'bellows' ? 2.6 : 0.5), 1 + 0.05 * w, 1 + 0.14 * w * (s.act === 'bellows' ? 2.4 : 0.5)); // the belly swells as it draws breath
      if (art === 31) { // the crossbow: held low at a walk, level at the eye to aim, kicked up by the shot
        const aim = Math.max(w > 0 ? ease(w * 2.4) : 0, k); armR = -0.55 - 0.95 * aim - 0.30 * k + 0.05 * sn * a; foreR = -0.35 + 0.35 * aim; armL = -0.75 - 0.75 * aim - 0.2 * k + 0.5 * w; foreL = -0.6 + 0.1 * aim - 0.9 * w; tw = 0.10 * sn * a + 0.12 * aim - 0.30 * w; tx = -0.06 * aim - 0.20 * w - 0.30 * k; head = -lean * 0.7 + 0.12 * aim; spread = 0.02 + 0.45 * w; hipsY -= 0.06 * w; // v124: side-on, one hand draws the string back past the shoulder
      }
      crouch += 0.06 * w + 0.05 * s.slump; tx += 0.30 * s.slump; head += 0.25 * s.slump; armL += 0.15 * s.slump;
      if (whirl) hipsY += 0.02 * whirl; lean += s.lean; up += -crouch + (big ? 0.03 : 0.045) * a * Math.abs(cs) + 0.05 * rn * Math.abs(cs);
      O('hips', 0.022 * a * sn * (big ? 1.6 : 1), up * 1 + hipsY, hipsZ); R('hips', lean * 0.5, -tw * 0.5 + (whirl ? p.time * 11 : 0), (big ? 0.07 : 0.045) * a * sn);
      R('torso', lean * 0.5 + tx + 0.025 * br, tw * 1.5 + 0.02 * sin(T0 * 0.5), -(big ? 0.09 : 0.05) * a * sn); R('head', head + 0.03 * br + 0.05 * a * cos(2 * ph + 0.6), -tw * 0.9 + 0.16 * (1 - a) * (1 - w) * sin(T0 * 0.37), 0);
      const bendRest = Math.max(0, crouch + Math.max(0, -hipsY)) * 5;
      for (const [q, m] of [['L', 1], ['R', -1]] as const) {
        const f = m * sn, sw = Math.max(0, m * cs); // the swinging leg folds at the knee and lifts
        R('leg' + q, (-f * A * 1.0 - sw * 0.35 * a) * legK - bendRest * 0.55 - lean * 0.5 - (s.act === 'lunge' ? -0.55 * k * m : 0) - 1.25 * tuck, 0, m * (0.05 + 0.05 * big + 0.12 * w)); R('shin' + q, (sw * 1.15 * a + Math.max(0, -f) * 0.22 * a) * legK + bendRest * 1.1 + 0.05 + 1.65 * tuck);
      }
      R('armL', armL - 0.05 * br, 0, spread + sideL); R('armR', armR - 0.05 * br, 0, -spread - sideR); R('foreL', foreL, 0, 0); R('foreR', foreR, 0, 0);
      if (r.plan === 'biped' && art === 6 && w === 0 && k === 0) { R('armL', -0.55 + 0.12 * sn * a, 0.15, 0.05); R('foreL', -0.35); } // the shield stays up
    }
    /** The great moth hangs upright: four slow wings, the lower pair half a beat late; every act opens or shuts them round the heart. */
    function moth(p: FigPose, w: number, k: number) {
      const a = s.stride, T0 = p.time + seed, f = T0 * (5.2 + 2.6 * a), wb = sin(f), shut = s.act === 'beat' || s.act === 'burrow' ? w : s.act === 'volley' ? 0.95 * k - 0.62 * w : 0.35 * w, fan = s.act === 'volley' ? w : 0, wide = s.act === 'charge' || s.act === 'leap' ? -0.7 * k : k, call = s.act === 'summon' || s.act === 'ring' || s.act === 'beat' || s.act === 'spiral' || s.act === 'rain' ? 1 : 0.45;
      const thud = s.act === 'beat' && k > 0 ? Math.pow(0.5 + 0.5 * cos(p.since < 0.05 || p.charging ? p.time * 12.57 : 0), 4) * k : 0; // the heart: two thuds a second
      for (const [q, m] of [['L', 1], ['R', -1]] as const) {
        R('wing' + q, 0.10 * a, m * (-0.75 * shut + 0.22 * wide - 0.12 + 0.16 * thud), m * (0.06 + (0.30 + 0.12 * a) * wb * (1 - 0.7 * w) + 0.22 * w + 0.42 * fan + 0.20 * wide)); R('tip' + q, 0, m * (-0.55 * shut + 0.15 * wide), m * (0.22 * sin(f - 0.9) * (1 - 0.6 * w) + 0.12 * wide));
        R('low' + q, 0.05, m * (-0.60 * shut + 0.20 * wide - 0.10), m * (-0.04 + 0.22 * sin(f - 1.3) * (1 - 0.6 * w) - 0.22 * w + 0.10 * wide));
        R('arm' + q, -0.25 - (0.9 * w + 1.5 * k) * call - 0.08 * sin(T0 * 1.4 + m), 0, m * (0.28 + 0.75 * k * call + 0.2 * w + 0.45 * fan)); R('fore' + q, -0.65 - 0.5 * w * (1 - fan) - 1.05 * fan + 0.45 * k); /* the swarm: wings thrown back and high, arms open, then one clap forward that shakes it off */ R('leg' + q, 0.22 + 0.45 * a + 0.06 * sin(T0 * 1.7 + m) - 0.4 * w, 0, m * 0.05); R('shin' + q, 0.45 + 0.35 * w + 0.05 * sin(T0 * 1.7 + m - 1)); }
      O('hips', 0, 0.045 - 0.030 * cos(f - 0.5) + 0.05 * w - 0.03 * k, -0.06 * w + 0.05 * k); R('hips', -0.42 + 0.14 * a + 0.16 * w + (s.act === 'charge' || s.act === 'leap' ? 0.75 : 0.16) * k, 0.05 * sin(T0 * 0.8), 0.04 * sin(T0 * 0.6)); R('torso', -0.10 * w - 0.12 * k * call + 0.03 * wb, 0, 0); R('head', 0.28 - 0.12 * a + 0.05 * w - 0.35 * k, 0.16 * sin(T0 * 0.7) * (1 - w), 0.05 * sin(T0 * 0.9)); R('tail', -0.15 - 0.35 * a + 0.35 * w, 0.18 * sin(T0 * 1.6)); R('tail2', 0.10, 0.28 * sin(T0 * 1.6 - 0.9));
    }
    /** The Abbot: no feet, a robe that breathes, a rose window that turns behind the cowl, six splinters on an orbit. */
    function abbot(p: FigPose, w: number, k: number) {
      const a = s.stride, T0 = p.time + seed, cast = s.act === 'spiral' ? 1 : 0, low = s.act === 'charge' || s.act === 'combo' || s.act === 'leap' ? 1 : 0, up = s.act === 'mirror' || s.act === 'rain' || s.act === 'ring' || s.act === 'summon' || s.act === 'roar' ? 1 : 0, fwd = 1 - up;
      O('body', 0, 0.05 + 0.028 * sin(T0 * 1.6) + 0.10 * w * (1 - low) - 0.05 * k, -0.07 * w + 0.10 * k * fwd); R('body', 0.20 * a - 0.20 * w + (0.24 + 0.02 * low) * k * fwd - 0.12 * k * up + 0.12 * s.slump, 0.05 * sin(T0 * 0.6) + (s.act === 'combo' || s.act === 'combo2' ? (s.act === 'combo' ? 1 : -1) * (0.7 * w - 0.8 * k) : 0), 0.03 * sin(T0 * 0.9));
      R('head', -0.14 * a + (low ? 0.40 : 0.28) * w - 0.22 * k + 0.2 * s.slump, 0.14 * sin(T0 * 0.5) * (1 - w), 0.05 * sin(T0 * 0.7)); R('halo', 0.55 * low * w, 0, T0 * 0.35 + 1.4 * w * w + 0.8 * k); O('halo', 0, 0.02 * sin(T0 * 1.3) + 0.05 * w, 0);
      for (const [q, m] of [['L', 1], ['R', -1]] as const) { R('arm' + q, -0.30 + (low ? 1.05 : -1.15) * w - (up ? 1.25 : 0.95) * k + 0.05 * sin(T0 * 1.2 + m), m * 0.15 * w, m * (0.12 + 0.35 * w + (cast ? 0.95 : up ? 0.75 : 0.10) * k)); R('fore' + q, -0.45 - 0.55 * w + 0.45 * k + 0.05 * sin(T0 * 1.2 + m - 0.6)); }
      for (let i = 0; i < 8; i++) { const an = PI * 2 * (i + 0.5) / 8, f = 0.06 + 0.07 * sin(T0 * 1.7 - i * 0.8) + 0.10 * w + 0.28 * k + 0.05 * a * sin(T0 * 6 - i); R(`f${i}`, -0.25 * a + sin(an) * f * -1, 0, cos(an) * f); }
      for (let i = 0; i < 6; i++) { const an = T0 * (0.9 + 0 * i) + i * PI / 3 + 2.2 * w, q = 0.44 - 0.16 * w + 0.30 * k; O(`c${i}`, q * cos(an), 0.10 * sin(T0 * 1.4 + i * 2.1) + (i % 2 ? 0.16 : -0.12) + 0.28 * w * up, q * sin(an)); R(`c${i}`, 0.25 * sin(an), -an, 0.25 * cos(an) + 1.2 * k * fwd); }
    }
    /** The Engine Knight: four iron legs at a trot, a rider's trunk above them, the key turning in its back and faster when it winds up. */
    function centaur(p: FigPose, w: number, k: number) {
      const a = s.stride, ph = p.phase, T0 = p.time * 1.9 + seed, rn = s.run * a, rear = s.act === 'slam' || s.act === 'roar' || s.act === 'fissure' || s.act === 'leap' || s.act === 'ring' ? 1 : 0, lance = s.act === 'charge' || s.act === 'bounce' || s.act === 'volley' ? 1 : 0, throwG = s.act === 'gears' || s.act === 'combo2' ? 1 : 0, cut = s.act === 'combo' ? 1 : 0;
      s.spin = (s.spin + (p.still ? 0 : p.dt) * (1.6 + 2.5 * a + 13 * w)) % (PI * 200); R('key', 0, s.spin, 0); const shake = w * 0.008 * sin(p.time * 52);
      O('body', shake, 0.028 * a * Math.abs(sin(ph)) + 0.006 * sin(T0) * (1 - a) - 0.05 * w * (1 - rear) + 0.06 * w * rear - 0.05 * k, -(lance ? 0.26 : 0.09) * w + 0.09 * k); R('body', -0.05 * a * cos(ph * 2) - (rear ? 0.62 : lance ? -0.10 : -0.07) * w + (rear ? 0.16 : 0.05) * k, 0, 0.03 * a * sin(ph)); R('chest', 0.05 * a * cos(ph * 2 + 0.5) + 0.05 * w, 0, 0);
      R('torso', 0.10 * a + 0.20 * rn + 0.02 * sin(T0) - (lance ? -0.22 - 0.26 * Math.max(0, w - 0.72) / 0.28 : 0.20) * w + (rear ? 0.45 : 0.34) * k + rear * 0.30 * w + 0.22 * s.slump, throwG * (0.95 * w - 0.95 * k) + cut * (-0.85 * w + 0.95 * k), 0); R('head', -0.08 * a + 0.12 * w * (lance ? -1.4 : 1) - 0.25 * k + 0.2 * s.slump, 0.18 * sin(T0 * 0.4) * (1 - w) - throwG * 0.6 * w, 0);
      const up = Math.max(0, 1 - 1.5 * w - 2 * k) * (1 - 0.5 * rn); // at rest the lance stands up beside it; it comes down level only to strike
      // the right arm carries the lance, the left one the gear
      R('armR', -0.12 + 0.10 * sin(ph) * a + lance * (0.10 * w - 0.45 * k) - rear * (1.9 * w - 0.35 * k * 1) + cut * (0.5 * w - 0.9 * k) + 0.3 * throwG * w, 0, -0.12 - 0.15 * w - cut * (0.95 * w - 0.2 * k)); R('foreR', 0.05 - lance * 0.16 * w + 0.12 * k - 0.95 * up); B.foreR.scale.set(1.22, 1.32, 1.22); /* a lance to be seen from above */ R('armL', -0.30 - 0.10 * sin(ph) * a - throwG * (0.4 * w + 1.35 * k) - rear * 0.7 * w - 0.25 * lance * (w + k), 0, 0.20 + throwG * (1.15 * w - 0.4 * k) + 0.25 * rear * w); R('foreL', -0.55 - 0.45 * w * (1 - throwG) + throwG * 0.45 * k);
      for (let i = 0; i < 4; i++) { const back = i > 1, q = ph + ((i % 2) + (i >> 1)) % 2 * PI, gal = rn * 0.6, sw = Math.max(0, cos(q)), paw = lance && i === 0 ? w * (0.35 + 0.6 * sin(p.time * 14)) : 0; R(`l${i}`, -sin(q) * (0.52 + gal * 0.35) * a - 0.20 * sw * a - (!back && rear ? 1.05 * w - 0.5 * k : 0) + (back && rear ? 0.55 * w : 0) - paw + (rear ? 0 : (back ? 0.22 : -0.28) * w) + (back ? 0.35 : -0.35) * k * (1 - a), 0, 0); R(`s${i}`, sw * 1.05 * a + (!back && rear ? 1.25 * w : 0) + paw * 0.9 + (rear ? 0 : 0.20 * w), 0, 0); }
    }
    function legsMany(p: FigPose, n: number, w: number, k: number, lift: number) { // tripods: neighbours and opposites out of step
      const a = s.stride;
      for (let i = 0; i < n; i++) {
        const m = i % 2 ? -1 : 1, row = i >> 1, q = p.phase + ((row + (i % 2)) % 2) * PI, sw = Math.max(0, cos(q)), rowF = row / (n / 2 - 1) - 0.5; const idle = 0.05 * sin(p.time * 2 + i * 1.7 + seed) * (1 - a);
        R(`l${i}`, 0, m * (sin(q) * 0.42 * a * -1 * 1 + rowF * 0.25 * w), m * (sw * lift * a + idle - 0.18 * w + 0.12 * k)); R(`s${i}`, 0, 0, m * (-sw * lift * 0.7 * a + 0.30 * w - 0.2 * k));
      }
    }
    function bug(p: FigPose, w: number, k: number) {
      const a = s.stride, sp = !!B.l6, T0 = p.time * 2.3 + seed, chg = s.act === 'charge' || s.act === 'bounce', rear = s.act === 'roar' || s.act === 'fissure' || s.act === 'leap' || s.act === 'net' ? 1 : 0, open = s.act === 'spiral' || s.act === 'roar' || s.act === 'rain' ? 1 : 0, leap = s.act === 'lunge' ? k : 0;
      legsMany(p, sp ? 8 : 6, w, k, sp ? 0.42 : 0.38);
      O('body', 0, 0.012 * sin(T0) * (1 - a) + 0.018 * a * Math.abs(cos(p.phase)) - (chg && art === 24 ? 0.23 : 0.09) * w * (1 - rear) + 0.13 * w * rear + 0.03 * leap, -(chg && art === 24 ? 0.32 : 0.08) * w + 0.03 * k); R('body', (sp ? -0.30 : -0.1) * w + rear * (-0.55 * w + (s.act === 'roar' ? -0.35 : 0.30) * k) + (chg ? (art === 24 ? -0.04 : 0.18) * k : 0.25 * leap) + 0.14 * s.slump, 0.05 * a * sin(p.phase) + (s.act === 'spiral' && k > 0 ? p.time * 11 : 0), 0.05 * a * sin(p.phase + 0.6));
      R('head', 0.18 * w * (chg ? 1 : -1) - 0.35 * k + 0.05 * sin(T0 * 1.3), 0.12 * sin(T0 * 0.6) * (1 - w)); const j = 0.12 * sin(T0 * 2.2) + 0.55 * w - 0.35 * k; R('manL', 0, j, 0); R('manR', 0, -j, 0);
      R('abd', 0.07 * sin(T0) - 0.35 * w + 0.5 * k, 0.10 * a * sin(p.phase + 1), 0);
      if (art === 24) R('abd', 0.10 * sin(T0 * 1.1) - 0.30 * w * (1 - rear) + (rear ? 1.0 * k + 0.45 * w : (chg ? -0.25 : 0.25) * k) - (chg ? 0.55 * w : 0), 0.10 * sin(T0 * 0.7) + 0.14 * a * sin(p.phase + 1), 0.07 * sin(T0 * 0.9)); // the lantern swings, and tips forward over its head to throw
      if (art === 24) for (let i = 0; i < 2; i++) { const m = i % 2 ? -1 : 1, c = chg ? w : 0; B[`l${i}`].rotateY(m * (0.30 * (1 - a) * (1 - w) - 0.20 * c)); B[`l${i}`].rotateZ(m * (0.62 + 0.10 * sin(p.time * 22)) * c); }
      if (B.t0) { for (let i = 0; i < 4; i++) R(`t${i}`, 0.05 * sin(T0 * 0.9 - i * 0.7) - 0.16 * w + 0.34 * k, 0.07 * sin(T0 * 0.7 - i * 0.8) * (1 - w), 0); R('manL', -0.25 * w, 0.18 * sin(T0) + 0.35 * w - 0.3 * k, 0); R('manR', -0.25 * w, -0.18 * sin(T0 + 1) - 0.35 * w + 0.3 * k, 0); } // the scorpion: the tail rears back, then whips over its head
      if (art === 34) { R('manL', -1.15 * w + 0.35 * k + 0.05 * sin(T0), 0.10 * sin(T0 * 0.7) - 0.25 * k, 0); R('manR', -0.45 * w + 0.2 * k, -0.12 * sin(T0 * 0.9), 0); } // the crab: the great claw goes up and comes down
      const o = open ? w * 0.9 + k * (1.05 + 0.1 * sin(p.time * 45)) : s.act === 'volley' || s.act === 'slam' ? w * 0.8 + k * 0.3 : (p.charging ? 0.35 + 0.1 * sin(p.time * 60) : 0.75 * w * (0.8 + 0.2 * sin(p.time * 40))); // the shell lifts, humming, before it runs
      R('wingL', -0.25 * o, -0.15 * o, -0.42 * o - 0.02 * sin(T0)); R('wingR', -0.25 * o, 0.15 * o, 0.42 * o + 0.02 * sin(T0));
    }
    function quad(p: FigPose, w: number, k: number) { // a run is a bound: fore and hind pairs, the spine flexing
      const a = s.stride, ph = p.phase, T0 = p.time * 2.4 + seed, fl = sin(ph), boar = art === 30, paw = boar ? w * sin(p.time * 15) : 0; // v124: the boar lowers its tusks and paws the floor, the hound rears back with its jaws open
      O('body', 0, 0.065 * a * Math.abs(sin(ph + 0.4)) - (boar ? 0.13 : 0.09) * w + 0.05 * k + 0.008 * sin(T0) * (1 - a), (boar ? -0.20 : -0.11) * w + 0.08 * k); R('body', -0.20 * a * cos(ph) + (boar ? 0.52 : -0.62) * w - 0.3 * k + 0.1 * s.slump, 0.07 * paw, 0);
      R('chest', 0.26 * a * cos(ph + 0.5) + 0.12 * w - 0.05 * k, 0.05 * sin(T0 * 0.5) * (1 - a), 0); R('head', -0.12 * a * cos(ph + 0.9) + (boar ? 0.05 : -0.45) * w + 0.10 * paw + (boar ? -0.35 : 0.15) * k + 0.05 * sin(T0) + 0.25 * s.slump, 0.18 * sin(T0 * 0.5) * (1 - a) * (1 - w), 0); R('jaw', 0.10 + 0.08 * sin(T0 * 2) + (boar ? 0.4 : 0.95) * w + 0.4 * k);
      R('tail', 0.15 * sin(ph * 1) * a - 0.4 * w, 0.4 * sin(T0 * 1.6) * (1 - a * 0.6), 0); R('tail2', 0.2 * sin(ph - 0.9) * a, 0.5 * sin(T0 * 1.6 - 0.9), 0);
      for (let i = 0; i < 4; i++) { const back = i > 1, q = ph + (back ? PI * 0.95 : 0) + (i % 2) * 0.5, sw = Math.max(0, cos(q)); R(`l${i}`, -sin(q) * 0.95 * a - 0.25 * sw * a + (back ? -0.35 : boar && i === 0 ? 0.2 + 0.85 * sin(p.time * 15) : 0.55) * w + (back ? 0.9 : -1.1) * k * (1 - a * 0.3), 0, 0); R(`s${i}`, (back ? -1 : 1) * (sw * 1.1 * a) * (back ? -1 : 1) + (back ? 0.55 : -0.5) * w - 0.2 * k * fl * 0, 0, 0); }
    }
    function toad(p: FigPose, w: number, k: number) {
      const a = s.stride, hop = Math.abs(sin(p.phase * 0.5)), air = ease((hop - 0.25) / 0.75) * a, land = a * (1 - hop) * (1 - hop), T0 = p.time * 2.6 + seed, puff = 0.5 + 0.5 * sin(T0);
      O('body', 0, 0.30 * air - 0.05 * land - 0.05 * w, -0.06 * w + 0.05 * k); R('body', -0.35 * air * cos(p.phase * 0.5) * (sin(p.phase) > 0 ? 1 : -1) * 0.6 - 0.18 * w + 0.16 * k + 0.1 * s.slump, 0, 0); R('head', -0.12 * w - 0.35 * k + 0.04 * puff, 0.14 * sin(T0 * 0.4) * (1 - w)); 
      const sc = 1 + 0.10 * puff * (1 - w) + 0.65 * w - 0.35 * k; bx('sac').scale.set(sc, sc, 0.9 * sc + 0.1); 
      for (const [q, m] of [['L', 1], ['R', -1]] as const) { R('h' + q, 0.95 * air, m * -0.35 * air, m * 0.1 * land); R('i' + q, 1.35 * air, 0, 0); R('f' + q, -0.9 * air + 0.25 * w, 0, m * 0.25 * land); R('g' + q, 0.5 * air - 0.15 * w, 0, 0); }
    }
    function stone(p: FigPose, w: number, k: number) { // the geode waddles on four stubs; its lid opens to fire
      const a = s.stride, ph = p.phase, T0 = p.time * 1.9 + seed; O('body', 0.03 * a * sin(ph), 0.05 * a * Math.abs(cos(ph)) + 0.008 * sin(T0) - 0.04 * w + 0.05 * k, 0); R('body', 0.05 * sin(T0) * (1 - a) + 0.10 * a, 0.12 * a * sin(ph), 0.16 * a * sin(ph));
      for (let i = 0; i < 4; i++) { const q = ph + ((i % 2) + (i >> 1)) % 2 * PI; O(`l${i}`, 0, Math.max(0, cos(q)) * 0.09 * a - 0.0, sin(q) * 0.09 * a); R(`l${i}`, -sin(q) * 0.4 * a, 0, -0.16 * a * sin(ph)); }
      const o = 0.06 + 0.05 * sin(T0) + 0.95 * w * (0.92 + 0.08 * sin(p.time * 55)) + 1.15 * k; R('lidL', 0, 0, -o); R('lidR', 0, 0, o);
    }
    function mother(p: FigPose, w: number, k: number) {
      const a = s.stride, ph = p.phase, T0 = p.time * 1.6 + seed, rear = s.act === 'slam' || s.act === 'charge' || s.act === 'fissure' || s.act === 'roar' || s.act === 'bounce' || s.act === 'leap', dive = s.act === 'burrow', whirl = s.act === 'spiral' ? k : 0;
      O('body', 0.03 * a * sin(ph), 0.012 * sin(T0) + 0.03 * a * Math.abs(cos(ph)) + (rear ? 0.12 : 0.05) * w - 0.14 * k * (1 - whirl) + 0.02 * dig(dive, w, p.time), -0.08 * w + 0.08 * k); R('body', (rear ? -0.45 : dive ? 0.35 : -0.18) * w + (dive ? 0.5 : 0.22 * (1 - whirl)) * k, 0.06 * a * sin(ph) + (whirl ? p.time * 9 : 0) + dig(dive, w, p.time) * 0.06, 0.06 * a * sin(ph)); R('head', 0.06 * sin(T0) + 0.3 * w - 0.25 * k, 0.12 * sin(T0 * 0.5)); R('jaw', 0.08 + 0.06 * sin(T0 * 1.4) + 0.5 * w + 0.3 * k);
      for (let i = 0; i < 4; i++) { const m = i % 2 ? -1 : 1, q = ph + ((i % 2) + (i >> 1)) % 2 * PI, sw = Math.max(0, cos(q)), fr = i < 2 && rear ? 1 : 0; R(`l${i}`, fr * (-0.9 * w + 0.35 * k), -sin(q) * 0.35 * a * m, m * (sw * 0.32 * a + fr * 0.35 * w)); R(`s${i}`, fr * -0.3 * w, 0, m * (-sw * 0.25 * a)); }
    }
    function wisp(p: FigPose, w: number, k: number) {
      const T0 = p.time + seed, a = s.stride; O('body', 0.03 * sin(T0 * 1.7), 0.07 * sin(T0 * 2.6) + 0.05 * w, 0); R('body', 0.30 * a, 0, 0.10 * sin(T0 * 1.9)); R('eye', 0.10 * sin(T0 * 1.3) - 0.3 * a, 0.30 * sin(T0 * 0.9) * (1 - w), 0);
      const blink = Math.pow(Math.max(0, sin(T0 * 0.8)), 60), shut = blink * 1 - 0.45 * w; R('lidT', 0.95 * shut + 0.06 * sin(T0 * 2)); R('lidB', -0.75 * shut);
      for (let i = 0; i < 9; i++) { const b = B[`f${i}`], f = 8 + i % 3; const h = 1 + 0.22 * sin(T0 * f + i * 2) + 0.12 * sin(T0 * (f * 1.9) + i) + 0.7 * w + 0.5 * k; b.scale.set(1 + 0.12 * sin(T0 * f + i) + 0.35 * w, h, 1 + 0.35 * w); b.rotation.set(-0.55 * a + 0.12 * sin(T0 * 7 + i), 0, 0.20 * sin(T0 * 5.3 + i * 1.3)); }
    }
    function jelly(p: FigPose, w: number, k: number) {
      const T0 = p.time * 2.6 + seed, a = s.stride, pu = Math.pow(0.5 + 0.5 * sin(T0), 2), q = 1 + 0.09 * pu - 0.05 - 0.10 * w; // a slow pulse drives it
      O('body', 0.02 * sin(T0 * 0.4), 0.06 * sin(T0 - 0.9) + 0.06 * w, 0); R('body', 0.22 * a, 0, 0.05 * sin(T0 * 0.5)); bx('body').scale.set(q, 1.05 - 0.10 * pu + 0.14 * w, q); const c = 1 + 0.10 * sin(T0 * 2) + 0.6 * w; bx('core').scale.setScalar(c);
      for (let i = 0; i < 8; i++) { const an = PI * 2 * (i + 0.5) / 8, ca = cos(an), sa = -sin(an), o = 0.10 + 0.20 * pu + 0.75 * w - 0.2 * k, d = i * 0.6; const f = (n: string, g: number, lag: number) => R(n + i, -sa * o * g * -1 * -1 + 0.13 * sin(T0 * 0.9 - lag + d) * g + 0.45 * a * g, 0, ca * o * g + 0.13 * cos(T0 * 0.8 - lag + d) * g); f('t', 0.7, 0); f('u', 0.9, 0.8); f('v', 1.2, 1.7); }
    }
    const M = new THREE.Matrix4(), Q = new THREE.Vector3(), E = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    function snake(p: FigPose, w: number, k: number, scale: number, yaw: number) { // the links are dragged along the head's trail
      const bones = art === 23, N = 13, gap = (bones ? 0.124 : 0.112) * scale, gx = group.position.x, gz = group.position.z, cy = cos(yaw), sy = sin(yaw), a = s.stride, T0 = p.time * 2.2 + seed;
      if (chain.length && Math.hypot(chain[0].x - gx, chain[0].z - gz) > scale * 2) chain.length = 0;
      const fresh = !chain.length; if (fresh) for (let i = 0; i < N; i++) { const l = i * gap, side = 0.22 * scale * sin(i * 0.95) * Math.min(1, i / 4); chain.push({ x: gx - sy * l * 0.75 + cy * side, z: gz - cy * l * 0.75 - sy * side }); }
      chain[0].x = gx; chain[0].z = gz;
      const headSide = chain[4].x - gx > 0 === cy > 0 ? -1 : 1;
      const RISE = 5, dead = p.still ? 0 : fallen(p.gone), hUp = ((bones ? 0.34 : 0.50) + 0.03 * sin(T0) + 0.14 * w - 0.26 * k - 0.12 * s.slump - 0.10 * a) * (1 - dead) + (p.still ? 0 : 0.22 * sin(PI * c01(p.gone / FLOOR_AT)));
      const hs = (i: number) => i >= RISE ? 0 : hUp * Math.pow(1 - i / RISE, 1.3);
      if (bones && a < 0.5 && !dead) { // v133: at rest the body comes round beside the head: straight behind it, seen from above, the head hid it all
        const spring = s.act === 'coil' ? w : 0, q = p.still || fresh ? 1 : 1 - Math.exp(-p.dt * (4.5 + 6 * spring) * (1 - 2 * a)), t = chain[N - 1], sd = (t.x - gx) * cy - (t.z - gz) * sy < 0 ? -1 : 1; let lx = 0, lz = 0;
        for (let i = 1; i < N; i++) { const an = 0.75 + 0.95 * Math.min(1, i / 4) + 1.15 * Math.max(0, (i - 5) / (N - 6)) + 0.10 * sin(T0 * 0.4 - i * 0.5) + 0.62 * sin(i * 1.15) + w * 0.24 * i * (s.act === 'coil' || s.act === 'charge' ? 1 : 0.35); lx += sin(an) * gap * sd; lz -= cos(an) * gap; if (spring > 0) { const st = 0.30 + 0.18 * spring * spring * spring, t = i * st, k0 = Math.min(1, spring * 1.6), R0 = gap / st; lx += ((1 - Math.cos(t)) * R0 * sd - lx) * k0; lz += (-Math.sin(t) * R0 - lz) * k0; } /* a ring laid round the way it will run, pulled tighter as the blow comes */ const c = chain[i]; c.x += (gx + lx * cy + lz * sy - c.x) * q; c.z += (gz - lx * sy + lz * cy - c.z) * q; } }
      for (let i = 1; i < N; i++) { const o = chain[i - 1], c = chain[i], dh = (hs(i - 1) - hs(i)) * scale, g = Math.sqrt(Math.max((gap * 0.35) ** 2, gap * gap - dh * dh)); let dx = c.x - o.x, dz = c.z - o.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; c.x = o.x + dx * g; c.z = o.z + dz * g; }
      const wave = (i: number) => (bones ? 0.15 : 0.075) * scale * Math.min(1, i / 3) * sin(p.phase * 0.9 - i * 0.85) * (0.35 + 0.65 * a) + (i < RISE ? 0.03 * scale * sin(T0 * 0.8 - i * 0.6) * (1 - a) : 0);
      const pts: [number, number, number][] = [];
      for (let i = 0; i < N; i++) { const c = chain[i], pr = chain[Math.max(0, i - 1)], nx = chain[Math.min(N - 1, i + 1)]; let dx = pr.x - nx.x, dz = pr.z - nx.z; const d = Math.hypot(dx, dz) || 1; const o = wave(i); const wx = c.x - gx + (-dz / d) * o, wz = c.z - gz + (dx / d) * o; pts.push([(wx * cy - wz * sy) / scale, 0.10 + hs(i) , (wx * sy + wz * cy) / scale + (i < RISE ? (1 - i / RISE) * (-0.18 * w + 0.34 * k) : 0)]); }
      const look = (b: Bone, at: [number, number, number], f: THREE.Vector3) => { b.position.set(...at); M.lookAt(f, Q.set(0, 0, 0), UP); b.quaternion.setFromRotationMatrix(M); };
      if (bones) for (let i = 0; i < N; i++) B[`c${i}`].scale.set(1.18, 1.14, 1.34);
      for (let i = 0; i < N; i++) { const q = pts[Math.max(0, i - 1)], z = pts[Math.min(N - 1, i + 1)]; look(B[`c${i}`], pts[i], E.set(q[0] - z[0], q[1] - z[1], q[2] - z[2]).normalize()); if (dead > 0) B[`c${i}`].rotateZ(roll * PI * 0.92 * c01(dead * 1.6 - i * 0.05)); } // killed, it rears, drops and rolls belly up from the neck back
      const h = pts[0]; look(B.head, [h[0], h[1] + 0.05, h[2] + 0.03], E.set(0.18 * sin(T0 * 0.7) * (1 - w) + (s.act === 'coil' ? 0.95 * w * headSide : 0), (-0.18 + 0.55 * w - 0.25 * k) * (1 - dead), 1).normalize()); R('jaw', 0.06 + 0.25 * w + 0.65 * k);
    }
    // ---------- the smith ----------
    // Hands and feet are placed where they must be and the elbows and knees follow (two-bone reach), so the hammer always
    // meets the blade, the tongs never let go of it and the boots stay planted while the body works above them.
    const DOWN = new THREE.Vector3(0, -1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qt = new THREE.Quaternion(), qh = new THREE.Quaternion(), eu = new THREE.Euler(), m4 = new THREE.Matrix4();
    const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), hipP = new THREE.Vector3(), torP = new THREE.Vector3();
    /** Bends upper + lower so that the end bone stands at `to` (root space), the joint pushed towards `pole`; the end takes the turn `face`. */
    const reach = (up: string, lo: string, end: string, baseP: THREE.Vector3, baseQ: THREE.Quaternion, to: THREE.Vector3, pole: THREE.Vector3, face: THREE.Quaternion) => {
      const A = -restOf(lo).y, C = -restOf(end).y, S = v1.copy(restOf(up)).applyQuaternion(baseQ).add(baseP), d = v2.copy(to).sub(S), L = Math.min(A + C - 0.004, Math.max(0.09, d.length())); d.normalize();
      const x = (A * A - C * C + L * L) / (2 * L), h = Math.sqrt(Math.max(0, A * A - x * x)), side = v3.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(), elbow = v4.copy(d).multiplyScalar(x).addScaledVector(side, h);
      const lower = v3.copy(d).multiplyScalar(L).sub(elbow).normalize(); qa.setFromUnitVectors(DOWN, elbow.normalize()); qb.setFromUnitVectors(DOWN, lower);
      B[up].quaternion.copy(baseQ).invert().multiply(qa); B[lo].quaternion.copy(qa).invert().multiply(qb); B[end].quaternion.copy(qb).invert().multiply(face);
    };
    const to = new THREE.Vector3(), poleV = new THREE.Vector3(), aim = new THREE.Vector3(), sideV = new THREE.Vector3(), upV = new THREE.Vector3();
    /** The turn that points a tool (it lies along +z) down `aim`, its face kept as level as it can be, then rolled. */
    const point = (out: THREE.Quaternion, roll = 0) => { aim.normalize(); sideV.set(0, 1, 0).cross(aim).normalize(); upV.copy(aim).cross(sideV); out.setFromRotationMatrix(m4.makeBasis(sideV, upV, aim)); if (roll) out.multiply(qa.setFromAxisAngle(v1.set(0, 0, 1), roll)); };
    function smith(p: FigPose) {
      const T0 = p.time, own = p.act === 'slam', near = p.stride, m = own ? null : smithAt(T0);
      // up: how high the hammer is (0 on the blade); hit: the shock of the last blow, 1 → 0; turn: 0..1 while he turns the blade
      const up = own ? p.wind : m!.up, hit = Math.exp(-(own ? p.since : m!.since) * 8), turn = own ? 0 : m!.turn, side = own ? 0 : m!.side, lift = sin(PI * c01(turn)), br = sin(T0 * 1.9), rest = 1 - Math.min(1, up * 3 + hit);
      const coil = ease(up), sink = 0.030 * hit + 0.014 * coil * (own ? 0.6 : 1);
      hipP.copy(restOf('hips')); hipP.x += -0.030 * coil + 0.022 * hit; hipP.y += -0.030 - sink + 0.004 * br; hipP.z += -0.025 * coil + 0.03 * hit; B.hips.position.copy(hipP);
      qh.setFromEuler(eu.set(0.05 + 0.05 * hit, -0.10 * coil + 0.05 * hit, 0.03 * coil)); B.hips.quaternion.copy(qh);
      R('torso', 0.17 - 0.24 * coil + 0.15 * hit + 0.012 * br - 0.05 * lift, -0.30 * coil + 0.14 * hit + 0.12 * lift, -0.10 * coil + 0.05 * hit); qt.copy(qh).multiply(B.torso.quaternion); torP.copy(restOf('torso')).applyQuaternion(qh).add(hipP);
      // the hammer: up and back over the shoulder on an arc, the wrist late on the way up and whipping through on the way down
      const wrist = own ? coil : m!.wrist, a = c01(up), ia = 1 - a, P0 = [-0.185, 0.548, 0.045], P1 = [-0.50, 0.66, 0.19], P2 = [-0.40, 1.09, -0.02];
      to.set(ia * ia * P0[0] + 2 * a * ia * P1[0] + a * a * P2[0], ia * ia * P0[1] + 2 * a * ia * P1[1] + a * a * P2[1] + 0.006 * br * rest, ia * ia * P0[2] + 2 * a * ia * P1[2] + a * a * P2[2]);
      const yawH = 0.80 * (1 - 0.75 * wrist), pit = 2.15 * wrist; aim.set(sin(yawH) * cos(pit), sin(pit), cos(yawH) * cos(pit)); sideV.set(cos(yawH), 0, -sin(yawH)); upV.copy(aim).cross(sideV); qh.setFromRotationMatrix(m4.makeBasis(sideV, upV, aim));
      reach('armR', 'foreR', 'handR', torP, qt, to, poleV.set(-0.9, -0.35 - 0.3 * a, -0.55), qh);
      // the blade: it jumps under a blow; between two rounds the tongs lift it, roll it over and lay it down again
      const by = 0.085 * lift + 0.012 * hit * Math.abs(sin((own ? p.since : m!.since) * 40)), roll = PI * (side + ease(turn)), bl = B.blade, br0 = restOf('blade'), tilt = -0.10 * lift - 0.03 * hit; bl.position.set(br0.x + 0.03 * lift, br0.y + by, br0.z); bl.rotation.set(roll, 0, tilt, 'ZYX');
      const tx = bl.position.x + 0.235 * cos(tilt), ty = bl.position.y + 0.235 * sin(tilt), tz = bl.position.z; to.set(tx + 0.115, ty + 0.115 + 0.02 * lift, tz - 0.125); aim.set(tx - to.x, ty - to.y, tz - to.z); point(qh, roll * 0.5 - PI / 2 * side);
      reach('armL', 'foreL', 'handL', torP, qt, to, poleV.set(0.9, -0.45, -0.5), qh);
      for (const [q, m1] of [['L', 1], ['R', -1]] as const) { const f = restOf('leg' + q); to.set(m1 * 0.155, 0.05, f.z - 0.24 + (m1 > 0 ? 0.075 : -0.03)); qb.setFromEuler(eu.set(0, m1 * 0.32, 0)); qh.copy(B.hips.quaternion); reach('leg' + q, 'shin' + q, 'foot' + q, hipP, qh, to, poleV.set(m1 * 0.35, 0, 1), qb.clone()); }
      // his eyes stay on the work; he looks up at whoever comes close, and at the hammer's height he lifts his chin
      R('head', 0.22 + 0.10 * hit - 0.10 * coil - 0.36 * near * (1 - lift), 0.22 * coil - 0.10 * hit + 0.10 * lift - near * 0.12, 0.06 * lift + 0.03 * sin(T0 * 0.6) * rest);
      R('beard', -0.14 * hit + 0.10 * coil + 0.05 * sin(T0 * 2.6), 0.06 * sin(T0 * 1.7), 0.05 * sin(T0 * 2.1)); B.beard.scale.set(1, 1 + 0.05 * sin(T0 * 6.3) + 0.16 * hit, 1); R('apron', -0.05 - 0.16 * hit + 0.08 * coil + 0.02 * br, 0, 0.03 * sin(T0 * 1.3));
    }
    function broker(p: FigPose) { // he hangs in the air, the lantern swings, three coins go round his open hand
      const T0 = p.time; O('body', 0, 0.045 * sin(T0 * 1.3) + 0.03, 0); R('body', 0.03 * sin(T0 * 0.9), 0.06 * sin(T0 * 0.5), 0.025 * sin(T0 * 0.7)); R('head', 0.08 * sin(T0 * 0.8) - 0.06, 0.28 * sin(T0 * 0.45), 0.10 * sin(T0 * 0.6)); R('lamp', 0.16 * sin(T0 * 1.7), 0, 0.12 * sin(T0 * 1.3)); R('hand', 0.06 * sin(T0 * 1.1) - 0.05, 0, 0);
      for (let i = 0; i < 8; i++) { const an = PI * 2 * (i + 0.5) / 8, f = 0.13 + 0.10 * sin(T0 * 1.8 - i * 0.8); R(`f${i}`, sin(an) * f, 0, cos(an) * f); }
      for (let i = 0; i < 3; i++) { const an = T0 * 1.5 + i * PI * 2 / 3; O(`c${i}`, 0.33 + 0.13 * cos(an), 0.24 + 0.05 * sin(T0 * 2 + i * 2), 0.22 + 0.13 * sin(an)); R(`c${i}`, 0, T0 * 3 + i, 0); }
    }
    const FLASH = new THREE.Color(), AXIS = new THREE.Vector3(), TILT = new THREE.Quaternion(), roll = seed > PI ? 1 : -1;
    /** Adds to the bone's pose of this frame. */
    const T = (n: string, x: number, y = 0, z = 0) => { const b = B[n]; if (b) { b.rotation.x += x; b.rotation.y += y; b.rotation.z += z; } };
    /** v58: how each kind of body goes down before it burns. g: 0..1 over the whole death; dx, dz: where the last blow
     *  pushed it, in its own frame. Returns how high the root stands above the floor (negative: it sinks). */
    function dying(g: number, dx: number, dz: number): number {
      const root = bones[0], f = fallen(g), limp = ease(g / 0.3), jolt = Math.exp(-Math.max(0, g - FLOOR_AT) * 26) * (g > FLOOR_AT ? 1 : 0), l = Math.hypot(dx, dz); if (l < 0.2) { dx = 0; dz = -1; } else { dx /= l; dz /= l; }
      const topple = (a: number) => root.quaternion.premultiply(TILT.setFromAxisAngle(AXIS.set(dz, 0, -dx), a));
      switch (r.plan) {
        case 'abbot': { // the light goes out of him: the cowl drops, the cloth falls in on itself, the glass comes down and breaks out over the floor
          const drop = ease(g / (FLOOR_AT * 0.9)); T('head', 0.95 * limp - 0.25 * f); for (const q of ['L', 'R']) { T('arm' + q, 0.9 * limp, 0, (q === 'L' ? 1 : -1) * 0.2 * f); T('fore' + q, 0.4 * limp); } T('body', 0.40 * limp + 0.55 * f, 0, 0.20 * roll * f); T('halo', 0.35 * f, 0, 2.6 * roll * f); B.halo.position.y -= 0.42 * f; B.body.position.y -= 0.34 * drop;
          for (let i = 0; i < 8; i++) { const an = PI * 2 * (i + 0.5) / 8; T(`f${i}`, -sin(an) * 0.95 * f, 0, cos(an) * 0.95 * f); } for (let i = 0; i < 6; i++) { const b = B[`c${i}`], an = i * PI / 3; b.position.y += (-0.52 - b.position.y) * f; b.position.x += 0.35 * cos(an) * f; b.position.z += 0.35 * sin(an) * f; b.rotation.z += 1.5 * f; } return 0; }
        case 'centaur': { // the forelegs fold first, the lance goes into the floor, then the boiler rolls onto its side and the key runs down
          const kn = ease(g / 0.20); T('l0', -0.75 * kn + 0.4 * f); T('l1', -0.75 * kn + 0.4 * f); T('s0', 1.7 * kn - 0.8 * f); T('s1', 1.7 * kn - 0.8 * f); T('l2', 0.35 * kn); T('l3', 0.35 * kn); T('body', 0.36 * kn * (1 - f)); T('torso', 0.45 * kn - 0.15 * f + 0.08 * jolt, 0.35 * roll * f); T('head', 0.55 * kn, 0.4 * roll * f); T('armR', -0.5 * kn, 0, -0.4 * f); T('armL', -0.3 * kn, 0, 0.5 * f); root.rotation.z += roll * (1.22 * f - 0.07 * jolt); return -0.14 * kn * (1 - f) + 0.10 * f; }
        case 'biped': case 'flyer': if (B.lowL) { // the great moth: the wings shut round her and she comes down through them
          for (const [q, m] of [['L', 1], ['R', -1]] as const) { T('wing' + q, 0, m * -0.9 * limp, m * (0.5 * limp - 1.0 * f)); T('tip' + q, 0, m * -0.4 * limp, m * -0.5 * f); T('low' + q, 0, m * -0.6 * limp, m * 0.3 * f); T('arm' + q, 0.6 * limp - 1.2 * f); T('leg' + q, -0.7 * limp); T('shin' + q, 1.2 * limp); }
          T('head', 0.8 * limp - 0.4 * f); T('torso', 0.35 * limp); root.quaternion.premultiply(TILT.setFromAxisAngle(AXIS.set(1, 0, 0), 1.30 * f - 0.06 * jolt)); return -0.30 * limp * (1 - f) + 0.06 * f; }
          if (HEAVY || art === 6) { // a heavy one goes down on its knees, sways, then the whole weight comes forward
          const kn = ease(g / 0.20), over = c01((g - 0.24) / (FLOOR_AT - 0.24)), fw = over * over; for (const q of ['L', 'R']) { T('leg' + q, -0.35 * kn + 0.35 * fw); T('shin' + q, 1.75 * kn - 1.1 * fw); T('arm' + q, -0.25 * kn - 1.5 * fw, 0, (q === 'L' ? 1 : -1) * (0.15 * kn + 0.45 * fw)); T('fore' + q, 0.5 * kn - 0.6 * fw); }
          T('torso', 0.30 * kn - 0.25 * fw + 0.10 * jolt); T('head', 0.55 * kn - 0.75 * fw); root.quaternion.premultiply(TILT.setFromAxisAngle(AXIS.set(1, 0, 0), 1.42 * fw - 0.07 * jolt)); return -0.24 * kn * (1 - fw) + 0.13 * fw; }
          // a light one is thrown off its feet the way the blow went, arms last
          for (const [q, m] of [['L', 1], ['R', -1]] as const) { const m2 = m * roll; T('arm' + q, -1.5 * dz * limp * (1 - f * 0.4), 0, m * (0.75 * limp + 0.35 * f)); T('fore' + q, -0.5 * limp + 0.5 * f); T('leg' + q, (dz < 0 ? -0.55 : 0.35) * limp * (1 - 0.6 * f) + 0.16 * m2 * f); T('shin' + q, 0.9 * limp * (1 - 0.55 * f) + 0.2 * f * (m2 > 0 ? 1 : 0)); T('wing' + q, 0, m * 0.5 * limp, m * (0.9 * limp - 0.7 * f)); T('tip' + q, 0, 0, m * -0.7 * f); }
          T('torso', dz * -0.30 * limp * (1 - f) + 0.08 * jolt, 0.2 * roll * f); T('head', dz * -0.55 * limp * (1 - f), 0.7 * roll * f); topple(1.50 * f - 0.12 * jolt); return 0.10 * f + 0.10 * sin(PI * c01(g / FLOOR_AT)) * (r.plan === 'flyer' ? 0 : 1);
        case 'quad': { // the legs go from under it and it slides onto its side
          for (let i = 0; i < 4; i++) { const back = i > 1; T(`l${i}`, (back ? 0.5 : -0.6) * limp * (1 - f) + (back ? -0.35 : 0.45) * f, 0, 0); T(`s${i}`, (back ? -0.7 : 0.8) * limp * (1 - 0.55 * f)); }
          T('chest', 0.35 * limp * (1 - f), 0.25 * roll * f); T('head', 0.5 * limp - 0.65 * f + 0.2 * jolt, 0.35 * roll * f); T('jaw', 0.35 * f); T('tail', -0.4 * f, 0.6 * roll * f); root.rotation.z += roll * (1.42 * f - 0.10 * jolt); return -0.10 * limp * (1 - f) + 0.16 * f; }
        case 'bug': if (HEAVY || art === 8 || art === 34) { // the legs slide out from under the shell and it drops flat
          const n = B.l6 ? 8 : 6; for (let i = 0; i < n; i++) { const m = i % 2 ? -1 : 1; T(`l${i}`, 0, 0, m * (0.55 * limp - 0.1 * f + 0.06 * jolt)); T(`s${i}`, 0, 0, m * -0.35 * f); }
          T('wingL', -0.3 * limp, 0, -0.95 * limp + 0.5 * f); T('wingR', -0.3 * limp, 0, 0.95 * limp - 0.5 * f); T('head', 0.45 * f); T('manL', 0.5 * f, 0.5 * limp); T('manR', 0.5 * f, -0.5 * limp); T('manL', 0, 0.5 * f, 0.6 * f); T('manR', 0, -0.5 * f, -0.6 * f); root.rotation.z += roll * (0.30 * sin(PI * c01(g / FLOOR_AT)) + (HEAVY ? 0.30 : 0.55) * f - 0.05 * jolt); return -0.17 * f * (1 - 0.25 * jolt); }
          { const n = B.l6 ? 8 : 6, curl = ease((g - 0.10) / 0.42), kick = Math.exp(-g * 5) * sin(g * 60) * 0.35; // thrown over on its back, the legs curl in
          for (let i = 0; i < n; i++) { const m = i % 2 ? -1 : 1; T(`l${i}`, 0, 0, m * (0.95 * curl + kick * (i % 3 - 1))); T(`s${i}`, 0, 0, m * (-1.25 * curl)); } for (let i = 0; i < 4; i++) T(`t${i}`, 0.35 * curl); T('abd', 0.4 * curl);
          root.rotation.z += roll * PI * (f - 0.05 * jolt); return 0.55 * sin(PI * c01(g / FLOOR_AT)) + 0.40 * f * r.top / 0.8; }
        case 'toad': { const puff = ease(g / 0.3), pop = c01((g - 0.30) / 0.10), sc = pop < 1 ? 1 + 1.5 * puff : 0.25; bx('sac').scale.setScalar(sc * (1 - 0.6 * pop)); T('head', -0.6 * puff + 0.8 * pop); for (const [q, m] of [['L', 1], ['R', -1]] as const) { T('h' + q, 0, 0, m * 0.8 * pop); T('f' + q, 0, 0, m * 0.9 * pop); } root.scale.set(1 + 0.45 * pop, 1 + 0.18 * puff * (1 - pop) - 0.52 * pop, 1 + 0.35 * pop); return 0; } // the sac swells, bursts, and the skin drops
        case 'geode': { T('lidL', 0, 0, -1.9 * f + 0.12 * jolt); T('lidR', 0, 0, 1.9 * f - 0.12 * jolt); T('body', 0.05 * sin(g * 90) * limp * (1 - f), 0, 0.22 * roll * f); for (let i = 0; i < 4; i++) T(`l${i}`, 0, 0, (i % 2 ? -1 : 1) * 0.7 * f); return -0.13 * f; } // it cracks open and settles
        case 'crab': { for (let i = 0; i < 4; i++) { const m = i % 2 ? -1 : 1; T(`l${i}`, 0, 0, m * (0.42 * limp + 0.05 * jolt)); T(`s${i}`, 0, 0, m * 0.35 * f); } T('head', -0.7 * limp * (1 - f) + 0.55 * f); T('jaw', 0.6 * limp); T('body', 0.22 * f); root.rotation.z += 0.10 * roll * f; return -0.26 * f * (1 - 0.2 * jolt); }
        case 'wisp': { const up = ease(g / 0.22), sink = c01((g - 0.22) / 0.30), k = 1 + 0.35 * up - 1.25 * ease(sink); root.scale.setScalar(Math.max(0.08, k)); root.rotation.y += g * 9 * roll; T('eye', -1.1 * up); return 0.15 * up + 0.32 * ease(sink); } // it flares, then falls in on itself
        case 'jelly': { root.scale.set(1 + 0.55 * f, 1 - 0.68 * f + 0.08 * jolt, 1 + 0.55 * f); T('body', 0.25 * limp * dz, 0, -0.25 * limp * dx); return -0.18 * f * r.top; } // the bell loses its air and spreads over the floor
        case 'snake': { B.head?.rotateX(-0.6 * sin(PI * c01(g / FLOOR_AT))); B.head?.rotateZ(roll * PI * 0.92 * f); T('jaw', 0.75 * limp); return 0; }
      }
      return 0;
    }
    return {
      group, mesh, xray, art, plan: r.plan, top: r.top, width: r.w,
      reset() { Object.assign(s, { stride: 0, wind: 0, last: 0, slump: 0, turn: 0, yaw: NaN, act: '', rx: 0, rz: 0, vx: 0, vz: 0, hit: 0 }); bones[0].scale.setScalar(1); chain.length = 0; },
      show: (n, on) => { B[n]?.scale.setScalar(on ? 1 : 0.0001); },
      bone: n => { const i = bones.indexOf(B[n]); return i < 0 ? null : { b: bones[i], rest: rest[i] }; },
      hue: c => { u.uHue.value.copy(c); },
      pose(p, scale, yaw) {
        const kS = p.dt > 0 ? 1 - Math.exp(-p.dt * 11) : 0, kF = p.dt > 0 ? 1 - Math.exp(-p.dt * 22) : 0;
        if (p.act && (p.wind > 0 || p.since < 0.05)) s.act = p.act; const len = HEAVY ? 0.6 : 0.42;
        s.run += ((p.still ? 0 : p.run ?? 0) - s.run) * kS; s.stride += ((p.still ? 0 : p.stride) - s.stride) * kS; s.slump += ((p.still ? 0 : p.slump) - s.slump) * kS;
        // v124: two beats: it winds up to three quarters and holds, then the last fifth coils right down and trembles. That second beat is the one to jump on
        const last = p.still ? 0 : ease((p.wind - 0.78) / 0.18), wT = p.still ? 0 : 0.74 * ease(p.wind * 1.35) + 0.32 * last + 0.03 * last * sin(p.time * 46); s.last += ((p.wind > 0 ? last : 0) - s.last) * (p.wind > 0 ? 1 : Math.min(1, kF * 2)); s.wind = p.wind > 0 ? wT : s.wind + (0 - s.wind) * Math.min(1, kF * 2.2);
        const k = p.still ? 0 : p.charging ? 1 : p.since < len ? strike(p.since, len) : 0, w = s.wind * (1 - k), q: FigPose = p.still ? { ...p, time: 0 } : p;
        if (Number.isNaN(s.yaw)) s.yaw = yaw; let dy = yaw - s.yaw; dy = Math.atan2(sin(dy), cos(dy)); s.yaw = yaw; s.turn += ((p.dt > 0 ? Math.max(-1, Math.min(1, dy / p.dt * 0.12)) : 0) - s.turn) * kS;
        // v58: a hit rocks the body on a spring: thrown back, over the middle and to rest, a heavy one much less
        if (p.hit > s.hit + 0.2 && !p.still) { const j = HEAVY ? 3.2 : 8.5; s.vx += p.hx * j; s.vz += p.hz * j; } s.hit = p.hit;
        if (p.still) s.rx = s.rz = s.vx = s.vz = 0; else for (let left = Math.min(0.1, p.dt); left > 0; left -= 0.012) { const h = Math.min(0.012, left); s.vx += (-230 * s.rx - 15 * s.vx) * h; s.vz += (-230 * s.rz - 15 * s.vz) * h; s.rx += s.vx * h; s.rz += s.vz * h; }
        body.rotation.set(0, yaw, 0);
        ({ biped, flyer: biped, bug, quad, toad, geode: stone, crab: mother, wisp, jelly, smith, broker, abbot, centaur } as Record<string, (p: FigPose, w: number, k: number) => void>)[r.plan]?.(q, w, k); if (r.plan === 'snake') snake(q, w, k, scale, yaw);
        // the whole figure: it leans into a turn, a hit throws it back and up on its heels, a stun makes it reel
        const root = bones[0], hb = p.still ? 0 : p.hit, st = p.still ? 0 : p.stun; if (r.plan !== 'snake') { root.rotation.set(0.85 * s.rz + 0.08 * st * sin(p.time * 5), 0.45 * s.rx, -0.85 * s.rx - 0.16 * s.turn + 0.10 * st * cos(p.time * 5)); }
        const born = ease(p.born), gone = p.gone; // it climbs out of the floor whole; killed, it goes down first (dying) and then burns away where it lies
        root.position.y = r.plan === 'snake' ? 0 : -(1 - born) * r.top * 0.9; root.scale.setScalar(1);
        const sq = 1 + 0.10 * hb; const co = 1 + (HEAVY ? 0.05 : art === 0 ? -0.14 : 0.15) * s.last * (1 - k); // the biter stretches up on its toes, the rest press themselves down
         body.scale.set(scale * sq * co, scale * (2 - sq) * (2 - co), scale * sq * co); if (gone > 0 && !p.still) { const y = dying(gone, p.hx, p.hz); if (r.plan !== 'snake') root.position.y += y; }
        const ash = p.still ? gone : c01((gone - FLOOR_AT - 0.02) / (0.98 - FLOOR_AT));
        u.uDis.value = art === 25 && p.flash > 0.1 && p.flash < 0.2 && !(p.gone > 0) ? -1 : Math.max(ash > 0 ? 0.04 + ash * 0.96 : 0, p.born < 1 ? (1 - born) * 0.55 : 0); if (shell) shell.visible = u.uDis.value < 0; u.uEdge.value.setHex(gone > 0 ? 0xff8a3a : 0x3fe6d0);
        u.uGlow.value = 0.85 + 0.12 * sin(p.time * 3 + seed) * (p.still ? 0 : 1) + (art === 27 ? 0.55 : 1.9) * w + (art === 27 ? 0.35 : 1.2) * k; /* the moth's heart stays red: brighter, it burnt out to white */ if (gone > 0) u.uGlow.value *= 1 - 0.75 * ease(gone / FLOOR_AT); FLASH.setHex(p.burn > 0.5 ? 0xff9a4a : art === 25 && p.flash < 0.2 ? 0x9a86ff : 0xffffff); u.uFlash.value.set(FLASH.r, FLASH.g, FLASH.b, p.flash); /* v129: a guardian is struck several times a second: a full flash made glass of it */
        mesh.castShadow = gone < 0.75 && p.born > 0.3; xray.visible = gone <= 0 && p.born >= 1;
      },
      dispose() { sk.dispose(); mat.dispose(); group.removeFromParent(); },
    };
  }
  return { has: a => { if (!recs.has(a)) want(a); return recs.has(a); }, top: a => recs.get(a)?.top ?? 1, make,
    prop: (a, hue, painted) => { const r = recs.get(a)!; return { geo: geoOf(r), mat: paint({ uTop: { value: r.top }, uHue: { value: hue }, uGlow: { value: 1 }, uRim: { value: 0.8 }, uFlash: { value: new THREE.Vector4() }, uDis: { value: 0 }, uEdge: { value: new THREE.Color(0xff8a3a) } }, painted ? a : -1) }; },
    /** the skins put on the GPU now, behind the cover, not in the middle of a fight */ async upload(arts: number[], gl: THREE.WebGLRenderer) { for (const a of arts) if (skinAt.has(a)) { const u = sheetOf(a); await u.on; if (!gone && u.has.value) gl.initTexture(u.value); } },
    dispose() { gone = true; kept.clear(); geos.forEach(g => g.dispose()); sheets.forEach(u => u.value.dispose()); xMat.dispose(); shellMat.dispose(); } };
}
