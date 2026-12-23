// The Rift's foes and guardians as jointed 3D figures (v35). art-src/foes/foes.py models them; this file loads the one
// packed file, builds a figure per foe and bends its bones in code: gait from the distance walked, a wind-up for each
// kind of attack, the strike, a hit, a stun, stepping out of the Rift and burning away.
// A figure is about one unit tall, stands at its group's origin and looks along +Z.
import * as THREE from 'three';

/** How a foe attacks, as the figure shows it. */
export type FigAct = '' | 'lunge' | 'shot' | 'spread' | 'slam' | 'charge' | 'burst' | 'mortar' | 'chant' | 'dive' | 'triple' | 'summon' | 'volley' | 'ring' | 'fuse' | 'leap' | 'combo' | 'combo2' | 'rain' | 'burrow' | 'fissure' | 'bounce' | 'spiral' | 'roar';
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
  group: THREE.Group; mesh: THREE.SkinnedMesh; ink: THREE.SkinnedMesh; xray: THREE.SkinnedMesh; art: number; plan: string; top: number; width: number;
  /** Forget the foe this figure played before (figures are reused). */
  reset(): void;
  /** One bone and where it rests, for scenes that move parts by hand (after pose()). */
  bone(name: string): { b: THREE.Bone; rest: THREE.Vector3 } | null;
  /** Shows or hides the part that hangs on one bone. */
  show(bone: string, on: boolean): void;
  hue(c: THREE.Color): void; pose(p: FigPose, scale: number, yaw: number): void; dispose(): void;
}
export interface FoeKit { has(art: number): boolean; top(art: number): number; make(art: number): FoeFig;
  /** The bare shape and its two materials, for things drawn many at a time (InstancedMesh). */
  prop(art: number, hue: THREE.Color): { geo: THREE.BufferGeometry; mat: THREE.Material; ink: THREE.Material };
  dispose(): void }

const V = 10; // bump with every rebuild of foes.bin: the server lets browsers keep it for a year
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { x = c01(x); return x * x * (3 - 2 * x); };
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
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

/** Puts a set's files in the browser's cache ahead of time, so its first scene does not wait for them; `arts` are the chests whose painting is needed too. */
export function warmFoes(set: 'foes' | 'chests', arts: number[] = []) {
  for (const u of [`/models/foes/${set}.json?v=${V}`, `/models/foes/${set}.bin?v=${V}`, ...(set === 'chests' ? [...FINE_ART.map(n => `/tex/chest/${n}.webp?v=1`), ...arts.flatMap(sheetUrls)] : [])]) void fetch(u).catch(() => { /* asked for again when needed */ });
}
const FINE_ART = ['wood', 'metal', 'stone'];
/** Chests that have a painting: art number -> middle height of the square its views were taken in (window.BOX of art-src/chest39/views.html). */
const PAINTED: Record<number, number> = { 40: 0.60725, 41: 0.44975, 42: 0.53025 };
/** That square's depth and half size, the same for all of them, and how a painting takes the light. */
/** The painting and its depth picture. A phone gets the lighter sheet (2048 px), which takes less than half the memory. */
const sheetUrls = (art: number) => [`/tex/chest/paint-${art}${Math.min(innerWidth, innerHeight) < 700 ? '-s' : ''}.webp?v=1`, `/tex/chest/depth-${art}.webp?v=1`];
const PAINT_BOX = { z: 0.031, h: 0.8316 }, PAINT_LIT = { dark: '.84', own: '.34' };

export async function loadFoes(inkPx: { value: THREE.Vector2 }, set: 'foes' | 'forge' | 'chests' | 'gifts' | 'story' | 'loot' | 'powers' = 'foes'): Promise<FoeKit | null> {
  const [meta, buf] = await Promise.all([fetch(`/models/foes/${set}.json?v=${V}`).then(r => r.ok ? r.json() : null), fetch(`/models/foes/${set}.bin?v=${V}`).then(r => r.ok ? r.arrayBuffer() : null)]).catch(() => [null, null]);
  if (!meta || !buf) return null;
  if (buf.byteLength < Math.max(...(meta.foes as Rec[]).map(r => r.o + r.v * 14 + r.i * 2))) return null; // cut short, or not the file asked for
  const recs = new Map<number, Rec>(); for (const r of meta.foes as Rec[]) recs.set(r.art, r);
  const geos = new Map<number, THREE.BufferGeometry>();
  const dv = new DataView(buf);
  const geoOf = (r: Rec) => {
    let g = geos.get(r.art); if (g) return g;
    const n = r.v, pos = new Int16Array(n * 3), nor = new Int8Array(n * 3), sm = new Float32Array(n * 3), col = new Uint8Array(n * 3), mat = new Uint8Array(n), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    const pf = new Float32Array(n * 3), sum = new Map<string, number[]>(), key: string[] = [];
    for (let k = 0, o = r.o; k < n; k++, o += 14) {
      for (let j = 0; j < 3; j++) { pos[k * 3 + j] = dv.getInt16(o + j * 2, true); pf[k * 3 + j] = pos[k * 3 + j] / 2000; nor[k * 3 + j] = dv.getInt8(o + 6 + j); col[k * 3 + j] = dv.getUint8(o + 9 + j); }
      mat[k] = dv.getUint8(o + 12); si[k * 4] = dv.getUint8(o + 13); sw[k * 4] = 255;
      const q = `${pos[k * 3]},${pos[k * 3 + 1]},${pos[k * 3 + 2]},${si[k * 4]}`; key.push(q); const s = sum.get(q) ?? [0, 0, 0]; for (let j = 0; j < 3; j++) s[j] += nor[k * 3 + j]; sum.set(q, s);
    }
    for (let k = 0; k < n; k++) { const s = sum.get(key[k])!, l = Math.hypot(s[0], s[1], s[2]) || 1; for (let j = 0; j < 3; j++) sm[k * 3 + j] = s[j] / l; } // one direction per corner, so the ink edge never splits
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pf, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); g.setAttribute('aSm', new THREE.BufferAttribute(sm, 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 3, true)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(r.o + n * 14, r.o + n * 14 + r.i * 2)), 1));
    geos.set(r.art, g); return g;
  };
  const NOISE = /* glsl */`
    float fh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float fn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(mix(fh(i), fh(i + vec3(1,0,0)), f.x), mix(fh(i + vec3(0,1,0)), fh(i + vec3(1,1,0)), f.x), f.y), mix(mix(fh(i + vec3(0,0,1)), fh(i + vec3(1,0,1)), f.x), mix(fh(i + vec3(0,1,1)), fh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n`;
  interface U { uTop: { value: number }; uHue: { value: THREE.Color }; uGlow: { value: number }; uFlash: { value: THREE.Vector4 }; uDis: { value: number }; uEdge: { value: THREE.Color }; uRim: { value: number } }
  // v38: the chests are seen close, so their boards, metal and stone get real surfaces: a height map per material
  // (art-src/chest38/tex.py), laid on from the side each face looks at. Its slopes bend the light, its hollows hold dirt.
  let fine: Record<'uWood' | 'uMetal' | 'uStone', { value: THREE.Texture }> | null = null;
  if (set === 'chests') try {
    const tl = new THREE.TextureLoader(), get = async (n: string) => { const t = await tl.loadAsync(`/tex/chest/${n}.webp?v=1`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return { value: t }; };
    const got = await Promise.race([Promise.all(FINE_ART.map(get)), new Promise<null>(r => setTimeout(r, 900, null))]);
    if (got) fine = { uWood: got[0], uMetal: got[1], uStone: got[2] }; // too slow: open the chest with the painted surfaces
  } catch { /* without the pictures the painted surfaces stay */ }
  const FINE_FN = /* glsl */`uniform sampler2D uWood, uMetal, uStone;
    vec2 gA, gB; float hm(vec2 p, float k, float wd, float mt){ vec2 a = gA * k, b = gB * k; p *= k; return wd > .5 ? textureGrad(uWood, p, a, b).r : mt > .5 ? textureGrad(uMetal, p, a, b).r : textureGrad(uStone, p, a, b).r; }\n`;
  // v39: a chest may also wear a painting: four straight views (art-src/chest39), each laid on what that view really sees.
  // Everything the views miss (inside, behind the dial) keeps the surfaces above. The sheets arrive when they arrive.
  let gone = false; const sheets = new Map<number, { uPaint: { value: THREE.Texture | null }; uDepth: { value: THREE.Texture | null }; uPa: { value: number }; uPy: { value: number } }>();
  const sheetOf = (art: number) => {
    if (!fine || !PAINTED[art]) return null; let s = sheets.get(art); if (s) return s; s = { uPaint: { value: null }, uDepth: { value: null }, uPa: { value: 0 }, uPy: { value: PAINTED[art] } }; sheets.set(art, s); const to = s, tl = new THREE.TextureLoader();
    void Promise.all([...sheetUrls(art).map(u => tl.loadAsync(u))]).then(([a, d]) => { if (gone) { a.dispose(); d.dispose(); return; } a.colorSpace = THREE.SRGBColorSpace; a.anisotropy = 8; d.minFilter = d.magFilter = THREE.NearestFilter; d.generateMipmaps = false; to.uPaint.value = a; to.uDepth.value = d; to.uPa.value = 1; }).catch(() => { /* the plain surfaces stay */ });
    return s;
  };
  const PAINT_FN = /* glsl */`uniform sampler2D uPaint, uDepth; uniform float uPa, uPy;
    vec4 view(float w, vec2 p, float dep, vec2 cell, vec2 gx, vec2 gy){ if (w < .004) return vec4(0.); /* seen edge-on: no slope to sample by */ vec2 uv = clamp(p / ${(PAINT_BOX.h * 2).toFixed(4)} + .5, .004, .996), at = (uv + cell) * .5;
      return vec4(textureGrad(uPaint, at, gx, gy).rgb, step(textureLod(uDepth, at, 0.).r - .014, dep)); }\n`;
  const paint = (u: U, stone = false, art = 0) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0 });
    const sheet = sheetOf(art);
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u, fine ?? {}, sheet ?? {});
      sh.vertexShader = 'attribute vec3 aCol; attribute float aMat; uniform float uTop; varying vec3 vC; varying float vMt; varying vec3 vO; varying vec3 vN0; varying float vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vN0 = normal; vC = aCol; vMt = aMat; vO = position; vH = .62 + .62 * smoothstep(.05, .75, position.y / uTop);');
      sh.fragmentShader = 'uniform vec3 uHue, uEdge; uniform float uGlow, uDis, uRim; uniform vec4 uFlash; varying vec3 vC; varying float vMt; varying vec3 vO; varying vec3 vN0; varying float vH;\n' + NOISE + (fine ? FINE_FN : '') + (sheet ? PAINT_FN : '') + sh.fragmentShader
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
          ${fine ? `scale = iron = 1.; dent *= .5; scr = seam = 0.;
          float wd = ${stone ? '0.' : '1. - min(1., mt + gl + fx + cr)'}, K = wd > .5 ? 1.35 : mt > .5 ? 1.7 : 1.1, wear = 0., hh = .5, big = fn(vO * 4.3), e1 = 1. / 1024.; vec2 hg = vec2(0.);
          { vec3 dx = dFdx(vO), dy = dFdy(vO); if (an.z > max(an.x, an.y)) { gA = dx.xy; gB = dy.xy; } else if (an.x > an.y) { gA = dx.zy; gB = dy.zy; } else { gA = dx.xz; gB = dy.xz; }
            vec2 o = vec2(e1 / K, 0.); hh = hm(q2, K, wd, mt); hg = vec2(hm(q2 + o.xy, K, wd, mt) - hh, hm(q2 + o.yx, K, wd, mt) - hh);
            float curv = length(fwidth(vN0)) / max(length(fwidth(vO)), 1e-4); wear = smoothstep(14., 55., curv) * smoothstep(.25, .75, hh * .6 + big * .7); }
          ${stone ? 'if (mt + gl + fx + cr < .5) cc = mix(cc, vec3(.095, .105, .150), .8); // the baked shade leaves the step near black: bare stone under it' : ''}
          cc *= wd > .5 ? vec3(mix(.34, 1.42, hh) * (.82 + .36 * big)) : mt > .5 ? vec3(mix(.62, 1.22, hh) * (.74 + .5 * big)) : mix(.45, 1.45, hh) * (.75 + .5 * big) * vec3(${stone ? '1.05' : '1.'});
          cc = mix(cc, cc * (wd > .5 ? vec3(1.7, 1.5, 1.25) : vec3(1.55, 1.5, 1.42)) + .02, wear * (mt > .5 ? .75 : .55));
          float grime = mt * smoothstep(.62, .30, hh * .55 + big * .55) * (1. - wear); cc = mix(cc, cc * vec3(.42, .40, .38), grime * .75);` : ''}
          cc *= mix(1., scale * (1. + .30 * dent), sk) * mix(1., iron, mt) * mix(1., 1. + .34 * dent, 1. - max(sk, mt)); cc = mix(cc * mix(vec3(.98, .96, 1.16), vec3(1.05, 1.24, 1.60), mt) * vH, mix(cc, hu, .72) * .55, cr); cc = mix(cc, hu, gl); ${fine ? 'float glass = 1.; if (gl > .5 || cr > .5) { float sw = fn(vO * 9. + 3. * fn(vO * 5.)), vein = 1. - smoothstep(.0, .10, abs(fn(vO * 13.) - .5)); glass = (.42 + 1.05 * sw * sw + .55 * vein) * (.75 + .5 * smoothstep(.3, .9, hh)); cc *= mix(1., glass, cr > .5 ? .7 : 1.); }' : ''} 
          float pt = 0.; ${sheet ? `if (uPa > .5) { vec3 P = (vO - vec3(0., uPy, ${PAINT_BOX.z})), D = P / ${(PAINT_BOX.h * 2).toFixed(4)} + .5, w3 = pow(an, vec3(14.)) / dot(pow(an, vec3(14.)), vec3(1.)), /* shares of the three directions, so a slope between two views is painted too */ X = dFdx(P) * ${(0.25 / PAINT_BOX.h).toFixed(4)}, Y = dFdy(P) * ${(0.25 / PAINT_BOX.h).toFixed(4)}; float zs = vN0.z < 0. ? -1. : 1.;
            vec4 a = view(w3.z, vec2(P.x * zs, P.y), zs > 0. ? D.z : 1. - D.z, vec2(0., zs > 0. ? 1. : 0.), vec2(X.x * zs, X.y), vec2(Y.x * zs, Y.y)), b = view(w3.x, vec2(-P.z, P.y), abs(P.x) / ${(PAINT_BOX.h * 2).toFixed(4)} + .5, vec2(1., 1.), vec2(-X.z, X.y), vec2(-Y.z, Y.y)), c = view(w3.y * step(0., vN0.y), vec2(P.x, -P.z), D.y, vec2(1., 0.), vec2(X.x, -X.z), vec2(Y.x, -Y.z));
            vec3 ww = vec3(a.a, b.a, c.a) * w3.zxy; float ws = ww.x + ww.y + ww.z; pt = smoothstep(.02, .10, ws); vec3 pc = (a.rgb * ww.x + b.rgb * ww.y + c.rgb * ww.z) / max(ws, 1e-4); pc = max(mix(vec3(dot(pc, vec3(.2126, .7152, .0722))), pc, 1.4), 0.); cc = mix(cc, pc * (.55 + 1.1 * sqrt(pc)), pt); /* the film curve greys colour and lifts shade: give both back */ }` : ''}
          diffuseColor.rgb = cc * (1.0 - .72 * (gl + fx)) * (1. - ${PAINT_LIT.dark} * pt); // a painting brings its own light and shade: the lamps only add to it`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.80, .40, mt); roughnessFactor = mix(roughnessFactor, .16, cr); roughnessFactor = clamp(roughnessFactor + mt * (.30 * dent + .25 * seam * fad - .14 * scr), .08, 1.);' + (fine ? 'if (mt > .5) roughnessFactor = clamp(.46 - .20 * (hh - .5) + .34 * grime - .16 * wear, .16, 1.); else if (wd > .5) roughnessFactor = clamp(.74 - .34 * (hh - .4) - .12 * wear, .34, 1.); else if (gl + cr > .5) roughnessFactor = .14; else if (fx < .5) roughnessFactor = 1. - .12 * hh; roughnessFactor = mix(roughnessFactor, max(roughnessFactor, mt > .5 ? .55 : .92), pt);' : ''))
        .replace('#include <metalnessmap_fragment>', fine ? 'float metalnessFactor = mt * (.92 - .5 * grime) * (1. - .75 * pt);' : 'float metalnessFactor = mt * .62;')
        .replace('#include <normal_fragment_maps>', fine ? `if (gl + fx + cr < .5) { vec3 p0 = dFdx(-vViewPosition), p1 = dFdy(-vViewPosition), c1 = cross(p1, normal), c0 = cross(normal, p0), Tn = c1 * gA.x + c0 * gB.x, Bn = c1 * gA.y + c0 * gB.y;
          float dt = max(dot(Tn, Tn), dot(Bn, Bn)), kn = dt > 0. ? inversesqrt(dt) : 0.; normal = normalize(normal - (Tn * hg.x + Bn * hg.y) * kn * faceDirection * (wd > .5 ? 7. : mt > .5 ? 4.5 : 5.) * (1. - .85 * pt)); }` : '#include <normal_fragment_maps>')
        .replace('#include <emissivemap_fragment>', `
          float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4);
          totalEmissiveRadiance += cc * ((gl + fx) * uGlow * 1.3 + cr * (.22 + .30 * uGlow)) * (1. - .75 * pt) + cc * pt * ${PAINT_LIT.own} + (vec3(.22, .46, .66) + uHue * .16) * rim * uRim * (1. - .9 * pt);
          totalEmissiveRadiance = mix(totalEmissiveRadiance, uFlash.rgb * (.65 + .6 * rim), uFlash.a);
          if (uDis > 0.001) totalEmissiveRadiance += uEdge * smoothstep(.13, .0, dn) * 3.2;`);
    };
    m.customProgramCacheKey = () => fine ? `foe-fine${stone ? 's' : ''}${sheet ? 'p' : ''}` : 'foe-fig'; return m;
  };
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x0b0f14, side: THREE.BackSide, toneMapped: false });
  inkMat.onBeforeCompile = sh => { sh.uniforms.uInk = inkPx; sh.vertexShader = 'uniform vec2 uInk; attribute vec3 aSm;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = aSm;').replace('#include <project_vertex>',
    '#include <project_vertex>\n#ifndef USE_SKINNING\n vec3 objectNormal = aSm;\n#endif\n vec4 nI = vec4(objectNormal, 0.0);\n#ifdef USE_INSTANCING\n nI = instanceMatrix * nI;\n#endif\n vec4 nC = projectionMatrix * modelViewMatrix * nI; if (length(nC.xy) > 0.0) gl_Position.xy += normalize(nC.xy) * uInk * 1.15 * gl_Position.w;'); };
  inkMat.customProgramCacheKey = () => 'foe-ink';
  // Where a pillar hides a foe, a faint warm shape shows through it, so the player still sees what the bolts fly at.
  const xMat = new THREE.MeshBasicMaterial({ color: 0xffb259, transparent: false, blending: THREE.CustomBlending, opacity: 0.32, /* custom blending keeps it in the opaque pass: after the room, before any figure, so a figure never washes itself */ depthWrite: false, depthFunc: THREE.GreaterDepth, toneMapped: false, stencilWrite: true, stencilRef: 7, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });

  function make(art: number): FoeFig {
    const r = recs.get(art)!, geo = geoOf(r), u: U = { uTop: { value: r.top }, uHue: { value: new THREE.Color(0xa050ff) }, uGlow: { value: 1 }, /* wide flat stone catches too much edge light */ uRim: { value: r.plan === 'dais' ? 0.06 : r.plan === 'chest' || r.plan === 'hearth' ? 0.45 : 1 }, uFlash: { value: new THREE.Vector4() }, uDis: { value: 0 }, uEdge: { value: new THREE.Color(0xff8a3a) } };
    const bones: Bone[] = [], B: Record<string, Bone> = {}, rest: THREE.Vector3[] = [];
    for (const [n, p, x, y, z] of r.bones) { const b = new THREE.Bone(); b.name = n; const q = p < 0 ? [0, 0, 0] : r.bones[p].slice(2) as number[]; b.position.set(x - q[0], y - q[1], z - q[2]); rest.push(b.position.clone()); if (p >= 0) bones[p].add(b); bones.push(b); B[n] = b; }
    const mat = paint(u, r.plan === 'dais', art), mesh = new THREE.SkinnedMesh(geo, mat), group = new THREE.Group(), body = new THREE.Group();
    group.add(body); body.add(bones[0], mesh); bones[0].updateMatrixWorld(true);
    const sk = new THREE.Skeleton(bones, r.bones.map(b => new THREE.Matrix4().makeTranslation(-b[2], -b[3], -b[4]))); mesh.bind(sk, new THREE.Matrix4()); mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false;
    const ink = new THREE.SkinnedMesh(geo, inkMat); ink.bind(sk, new THREE.Matrix4()); ink.frustumCulled = false; body.add(ink);
    const xray = new THREE.SkinnedMesh(geo, xMat); xray.bind(sk, new THREE.Matrix4()); xray.frustumCulled = false; xray.renderOrder = 1; mesh.renderOrder = ink.renderOrder = 2; body.add(xray);
    const bx = (n: string) => B[n];
    const restOf = (n: string) => rest[bones.indexOf(B[n])];
    const R = (n: string, x: number, y = 0, z = 0) => { const b = B[n]; if (b) b.rotation.set(x, y, z); };
    const O = (n: string, x: number, y: number, z: number) => { const b = B[n]; if (b) { const q = restOf(n); b.position.set(q.x + x, q.y + y, q.z + z); } };
    const seed = Math.random() * 6.28, HEAVY = art === 2 || art === 11 || (art >= 14 && art < 30);
    // eased copies of the raw state, so no pose ever snaps
    const s = { run: 0, stride: 0, wind: 0, slump: 0, lean: 0, turn: 0, yaw: NaN, hit: 0, act: '' as FigAct };
    const chain: { x: number; z: number }[] = [];
    /** The strike after a wind-up: 0 → 1 in 70 ms, held, then back by `len` s. */
    const strike = (t: number, len: number) => t < 0.07 ? ease(t / 0.07) : 1 - ease((t - 0.16) / Math.max(0.05, len - 0.16));

    function biped(p: FigPose, w: number, k: number) {
      const ph = p.phase, a = s.stride, T0 = p.time * 2.1 + seed, br = sin(T0) * (1 - a), big = HEAVY ? 1 : 0, rn = s.run * a, A = (big ? 0.62 + 0.22 * rn : 0.85 + 0.20 * rn) * a;
      const sn = sin(ph), cs = cos(ph); let up = 0, lean = (big ? 0.12 : 0.24) * a + (big ? 0.20 : 0.18) * rn, tw = sn * (big ? 0.16 : 0.24) * a, armL = sn * A * (0.9 + 0.35 * rn), armR = -sn * A * (0.9 + 0.35 * rn), spread = 0.10 + 0.05 * br, foreL = -0.35 - 0.35 * a - 0.55 * rn, foreR = foreL, head = -lean * 0.7, crouch = 0.03 * (1 - a) + 0.015 * br;
      crouch += (big ? 0.05 : 0.04) * a * (0.5 + 0.5 * cos(2 * ph)); // low as the feet part, high as they pass
      if (r.plan === 'flyer') { // legs trail, wings beat
        const f = p.time * 15 + seed, wb = sin(f), dive = s.act === 'lunge' || s.act === 'dive' ? k : 0, tuck = w * 0.9;
        for (const [q, m] of [['L', 1], ['R', -1]] as const) { R('wing' + q, 0.15 * a, m * (-0.25 * w + 0.5 * dive), m * (0.15 + 0.62 * wb * (1 - 0.6 * dive) + 0.35 * tuck - 0.5 * dive)); R('tip' + q, 0, m * 0.6 * dive, m * (0.45 * sin(f - 1.1) - 0.35 * dive)); R('leg' + q, 0.35 + 0.5 * a + 0.12 * sin(f * 0.5 + m) + dive * 0.5 - w * 0.9, 0, m * 0.08); R('shin' + q, 0.7 - 0.3 * a - dive * 0.4 + w * 0.6); R('arm' + q, -0.4 - 1.0 * w - 1.5 * dive + 0.1 * sin(f * 0.5), 0, m * 0.35); R('fore' + q, -0.7 + 0.5 * dive); }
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
        case 'volley': case 'shot': case 'spread': case 'burst': armR += 0.7 * w - 1.6 * k; foreR += -1.0 * w + 0.9 * k; tw += -0.55 * w + 0.5 * k; tx += -0.12 * w + 0.22 * k; armL += -0.5 * w; break;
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
        case 'charge': tx += 0.35 * w + 0.45 * k; armL += -0.75 * w - 0.7 * k; foreL += -0.5 * w; armR += 1.0 * w + 0.6 * k; tw += 0.35 * w; hipsY -= 0.08 * w + 0.04 * k; head += -0.35 * w - 0.4 * k; break;
        default: // lunge: coil back on the heels, then the whole body and both claws go forward
          tx += 0.55 * w + 0.35 * k; hipsY += -0.10 * w + 0.02 * k; hipsZ += -0.06 * w + 0.05 * k; armL += 0.9 * w - 1.9 * k; armR += 0.9 * w - 1.9 * k; foreL += -0.7 * w + 0.7 * k; foreR += -0.7 * w + 0.7 * k; head += -0.6 * w - 0.35 * k; spread += 0.35 * w; legK = 1 - 0.7 * k;
      }
      if (art === 31) { // the crossbow: held low at a walk, level at the eye to aim, kicked up by the shot
        const aim = Math.max(w > 0 ? ease(w * 2.4) : 0, k); armR = -0.55 - 0.95 * aim - 0.30 * k + 0.05 * sn * a; foreR = -0.35 + 0.35 * aim; armL = -0.75 - 0.75 * aim - 0.2 * k; foreL = -0.6 + 0.1 * aim; tw = 0.10 * sn * a + 0.12 * aim; tx = -0.06 * aim - 0.16 * k; head = -lean * 0.7 + 0.12 * aim; spread = 0.02;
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
    function legsMany(p: FigPose, n: number, w: number, k: number, lift: number) { // tripods: neighbours and opposites out of step
      const a = s.stride;
      for (let i = 0; i < n; i++) {
        const m = i % 2 ? -1 : 1, row = i >> 1, q = p.phase + ((row + (i % 2)) % 2) * PI, sw = Math.max(0, cos(q)), rowF = row / (n / 2 - 1) - 0.5; const idle = 0.05 * sin(p.time * 2 + i * 1.7 + seed) * (1 - a);
        R(`l${i}`, 0, m * (sin(q) * 0.42 * a * -1 * 1 + rowF * 0.25 * w), m * (sw * lift * a + idle - 0.18 * w + 0.12 * k)); R(`s${i}`, 0, 0, m * (-sw * lift * 0.7 * a + 0.30 * w - 0.2 * k));
      }
    }
    function bug(p: FigPose, w: number, k: number) {
      const a = s.stride, sp = !!B.l6, T0 = p.time * 2.3 + seed, chg = s.act === 'charge' || s.act === 'bounce', rear = s.act === 'roar' || s.act === 'fissure' || s.act === 'leap' ? 1 : 0, open = s.act === 'spiral' || s.act === 'roar' || s.act === 'rain' ? 1 : 0, leap = s.act === 'lunge' ? k : 0;
      legsMany(p, sp ? 8 : 6, w, k, sp ? 0.42 : 0.38);
      O('body', 0, 0.012 * sin(T0) * (1 - a) + 0.018 * a * Math.abs(cos(p.phase)) - 0.09 * w * (1 - rear) + 0.13 * w * rear + 0.03 * leap, -0.08 * w + 0.03 * k); R('body', (sp ? -0.30 : -0.1) * w + rear * (-0.55 * w + (s.act === 'roar' ? -0.35 : 0.30) * k) + (chg ? 0.18 * k : 0.25 * leap) + 0.14 * s.slump, 0.05 * a * sin(p.phase) + (s.act === 'spiral' && k > 0 ? p.time * 11 : 0), 0.05 * a * sin(p.phase + 0.6));
      R('head', 0.18 * w * (chg ? 1 : -1) - 0.35 * k + 0.05 * sin(T0 * 1.3), 0.12 * sin(T0 * 0.6) * (1 - w)); const j = 0.12 * sin(T0 * 2.2) + 0.55 * w - 0.35 * k; R('manL', 0, j, 0); R('manR', 0, -j, 0);
      R('abd', 0.07 * sin(T0) - 0.35 * w + 0.5 * k, 0.10 * a * sin(p.phase + 1), 0);
      if (B.t0) { for (let i = 0; i < 4; i++) R(`t${i}`, 0.05 * sin(T0 * 0.9 - i * 0.7) - 0.16 * w + 0.34 * k, 0.07 * sin(T0 * 0.7 - i * 0.8) * (1 - w), 0); R('manL', -0.25 * w, 0.18 * sin(T0) + 0.35 * w - 0.3 * k, 0); R('manR', -0.25 * w, -0.18 * sin(T0 + 1) - 0.35 * w + 0.3 * k, 0); } // the scorpion: the tail rears back, then whips over its head
      if (art === 34) { R('manL', -1.15 * w + 0.35 * k + 0.05 * sin(T0), 0.10 * sin(T0 * 0.7) - 0.25 * k, 0); R('manR', -0.45 * w + 0.2 * k, -0.12 * sin(T0 * 0.9), 0); } // the crab: the great claw goes up and comes down
      const o = open ? w * 0.9 + k * (1.05 + 0.1 * sin(p.time * 45)) : s.act === 'volley' || s.act === 'slam' ? w * 0.8 + k * 0.3 : (p.charging ? 0.35 + 0.1 * sin(p.time * 60) : 0.75 * w * (0.8 + 0.2 * sin(p.time * 40))); // the shell lifts, humming, before it runs
      R('wingL', -0.25 * o, -0.15 * o, -0.42 * o - 0.02 * sin(T0)); R('wingR', -0.25 * o, 0.15 * o, 0.42 * o + 0.02 * sin(T0));
    }
    function quad(p: FigPose, w: number, k: number) { // a run is a bound: fore and hind pairs, the spine flexing
      const a = s.stride, ph = p.phase, T0 = p.time * 2.4 + seed, fl = sin(ph);
      O('body', 0, 0.065 * a * Math.abs(sin(ph + 0.4)) - 0.09 * w + 0.05 * k + 0.008 * sin(T0) * (1 - a), -0.11 * w + 0.08 * k); R('body', -0.20 * a * cos(ph) + 0.20 * w - 0.3 * k + 0.1 * s.slump, 0, 0);
      R('chest', 0.26 * a * cos(ph + 0.5) + 0.12 * w - 0.05 * k, 0.05 * sin(T0 * 0.5) * (1 - a), 0); R('head', -0.12 * a * cos(ph + 0.9) - 0.35 * w + 0.15 * k + 0.05 * sin(T0) + 0.25 * s.slump, 0.18 * sin(T0 * 0.5) * (1 - a) * (1 - w), 0); R('jaw', 0.10 + 0.08 * sin(T0 * 2) + 0.55 * w + 0.4 * k);
      R('tail', 0.15 * sin(ph * 1) * a - 0.4 * w, 0.4 * sin(T0 * 1.6) * (1 - a * 0.6), 0); R('tail2', 0.2 * sin(ph - 0.9) * a, 0.5 * sin(T0 * 1.6 - 0.9), 0);
      for (let i = 0; i < 4; i++) { const back = i > 1, q = ph + (back ? PI * 0.95 : 0) + (i % 2) * 0.5, sw = Math.max(0, cos(q)); R(`l${i}`, -sin(q) * 0.95 * a - 0.25 * sw * a + (back ? -0.35 : 0.55) * w + (back ? 0.9 : -1.1) * k * (1 - a * 0.3), 0, 0); R(`s${i}`, (back ? -1 : 1) * (sw * 1.1 * a) * (back ? -1 : 1) + (back ? 0.55 : -0.5) * w - 0.2 * k * fl * 0, 0, 0); }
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
      const N = 13, gap = 0.112 * scale, gx = group.position.x, gz = group.position.z, cy = cos(yaw), sy = sin(yaw), a = s.stride, T0 = p.time * 2.2 + seed;
      if (chain.length && Math.hypot(chain[0].x - gx, chain[0].z - gz) > scale * 2) chain.length = 0;
      if (!chain.length) for (let i = 0; i < N; i++) { const l = i * gap, side = 0.22 * scale * sin(i * 0.95) * Math.min(1, i / 4); chain.push({ x: gx - sy * l * 0.75 + cy * side, z: gz - cy * l * 0.75 - sy * side }); }
      chain[0].x = gx; chain[0].z = gz;
      const RISE = 5, hUp = 0.50 + 0.03 * sin(T0) + 0.14 * w - 0.26 * k - 0.12 * s.slump - 0.10 * a;
      const hs = (i: number) => i >= RISE ? 0 : hUp * Math.pow(1 - i / RISE, 1.3);
      for (let i = 1; i < N; i++) { const o = chain[i - 1], c = chain[i], dh = (hs(i - 1) - hs(i)) * scale, g = Math.sqrt(Math.max((gap * 0.35) ** 2, gap * gap - dh * dh)); let dx = c.x - o.x, dz = c.z - o.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; c.x = o.x + dx * g; c.z = o.z + dz * g; }
      const wave = (i: number) => 0.075 * scale * Math.min(1, i / 3) * sin(p.phase * 0.9 - i * 0.85) * (0.35 + 0.65 * a) + (i < RISE ? 0.03 * scale * sin(T0 * 0.8 - i * 0.6) * (1 - a) : 0);
      const pts: [number, number, number][] = [];
      for (let i = 0; i < N; i++) { const c = chain[i], pr = chain[Math.max(0, i - 1)], nx = chain[Math.min(N - 1, i + 1)]; let dx = pr.x - nx.x, dz = pr.z - nx.z; const d = Math.hypot(dx, dz) || 1; const o = wave(i); const wx = c.x - gx + (-dz / d) * o, wz = c.z - gz + (dx / d) * o; pts.push([(wx * cy - wz * sy) / scale, 0.10 + hs(i) , (wx * sy + wz * cy) / scale + (i < RISE ? (1 - i / RISE) * (-0.18 * w + 0.34 * k) : 0)]); }
      const look = (b: Bone, at: [number, number, number], f: THREE.Vector3) => { b.position.set(...at); M.lookAt(f, Q.set(0, 0, 0), UP); b.quaternion.setFromRotationMatrix(M); };
      for (let i = 0; i < N; i++) { const q = pts[Math.max(0, i - 1)], z = pts[Math.min(N - 1, i + 1)]; look(B[`c${i}`], pts[i], E.set(q[0] - z[0], q[1] - z[1], q[2] - z[2]).normalize()); }
      const h = pts[0]; look(B.head, [h[0], h[1] + 0.05, h[2] + 0.03], E.set(0.18 * sin(T0 * 0.7) * (1 - w), -0.18 + 0.55 * w - 0.25 * k, 1).normalize()); R('jaw', 0.06 + 0.25 * w + 0.65 * k);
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
    function hearth(p: FigPose) { // the furnace: gears turn, the melt stands as high as `wind`, the bowl shivers with `hit`
      const T0 = p.time; R('gear', 0, 0, p.phase); R('gear2', 0, 0, -p.phase * 1.55 + 0.2); const lv = p.wind; O('melt', 0, 0.03 + 0.14 * Math.sqrt(lv) + 0.004 * sin(T0 * 3), 0); const m = B.melt; m.scale.setScalar(lv > 0.01 ? 0.82 + 0.18 * lv : 0.001); m.rotation.y = T0 * 0.6;
      R('bowl', 0.05 * p.hit * sin(T0 * 46), 0, 0.05 * p.hit * cos(T0 * 39)); O('ring', 0, 0.01 + 0.02 * lv, 0); R('ring', 0, T0 * 0.35, 0);
    }
    function broker(p: FigPose) { // he hangs in the air, the lantern swings, three coins go round his open hand
      const T0 = p.time; O('body', 0, 0.045 * sin(T0 * 1.3) + 0.03, 0); R('body', 0.03 * sin(T0 * 0.9), 0.06 * sin(T0 * 0.5), 0.025 * sin(T0 * 0.7)); R('head', 0.08 * sin(T0 * 0.8) - 0.06, 0.28 * sin(T0 * 0.45), 0.10 * sin(T0 * 0.6)); R('lamp', 0.16 * sin(T0 * 1.7), 0, 0.12 * sin(T0 * 1.3)); R('hand', 0.06 * sin(T0 * 1.1) - 0.05, 0, 0);
      for (let i = 0; i < 8; i++) { const an = PI * 2 * (i + 0.5) / 8, f = 0.13 + 0.10 * sin(T0 * 1.8 - i * 0.8); R(`f${i}`, sin(an) * f, 0, cos(an) * f); }
      for (let i = 0; i < 3; i++) { const an = T0 * 1.5 + i * PI * 2 / 3; O(`c${i}`, 0.33 + 0.13 * cos(an), 0.24 + 0.05 * sin(T0 * 2 + i * 2), 0.22 + 0.13 * sin(an)); R(`c${i}`, 0, T0 * 3 + i, 0); }
    }
    function chest(p: FigPose) { // phase: the dial, stride: the gears, wind: the lid in radians, since: bolts drawn, 0..3
      R('lid', -p.wind, 0, 0); R('dial', 0, 0, p.phase); R('gear', 0, 0, p.stride); R('gear2', 0, 0, -p.stride);
      for (let i = 0; i < 3; i++) { const an = PI * 2 * i / 3 - PI / 6, u = 0.085 * ease(p.since - i); O(`b${i}`, cos(an) * u, sin(an) * u, 0); }
    }
    function dais(p: FigPose) { // phase: the rune ring turns, wind: the standing stones rise
      R('ring', 0, p.phase, 0); for (let i = 0; i < 6; i++) O(`r${i}`, 0, p.wind * (0.34 + 0.05 * sin(p.time * 2.2 + i * 1.05)), 0);
    }
    const FLASH = new THREE.Color();
    return {
      group, mesh, ink, xray, art, plan: r.plan, top: r.top, width: r.w,
      reset() { Object.assign(s, { stride: 0, wind: 0, slump: 0, turn: 0, yaw: NaN, act: '' }); chain.length = 0; },
      show: (n, on) => { B[n]?.scale.setScalar(on ? 1 : 0.0001); },
      bone: n => { const i = bones.indexOf(B[n]); return i < 0 ? null : { b: bones[i], rest: rest[i] }; },
      hue: c => { u.uHue.value.copy(c); },
      pose(p, scale, yaw) {
        const kS = p.dt > 0 ? 1 - Math.exp(-p.dt * 11) : 0, kF = p.dt > 0 ? 1 - Math.exp(-p.dt * 22) : 0;
        if (p.act && (p.wind > 0 || p.since < 0.05)) s.act = p.act; const len = HEAVY ? 0.6 : 0.42;
        s.run += ((p.still ? 0 : p.run ?? 0) - s.run) * kS; s.stride += ((p.still ? 0 : p.stride) - s.stride) * kS; s.slump += ((p.still ? 0 : p.slump) - s.slump) * kS;
        const wT = p.still ? 0 : ease(p.wind * 1.25); s.wind = p.wind > 0 ? wT : s.wind + (0 - s.wind) * Math.min(1, kF * 2.2);
        const k = p.still ? 0 : p.charging ? 1 : p.since < len ? strike(p.since, len) : 0, w = s.wind * (1 - k), q: FigPose = p.still ? { ...p, time: 0 } : p;
        if (Number.isNaN(s.yaw)) s.yaw = yaw; let dy = yaw - s.yaw; dy = Math.atan2(sin(dy), cos(dy)); s.yaw = yaw; s.turn += ((p.dt > 0 ? Math.max(-1, Math.min(1, dy / p.dt * 0.12)) : 0) - s.turn) * kS;
        s.hit = p.hit;
        body.rotation.set(0, yaw, 0);
        ({ biped, flyer: biped, bug, quad, toad, geode: stone, crab: mother, wisp, jelly, smith, broker, hearth, chest, dais } as Record<string, (p: FigPose, w: number, k: number) => void>)[r.plan]?.(q, w, k); if (r.plan === 'snake') snake(q, w, k, scale, yaw);
        // the whole figure: it leans into a turn, a hit throws it back and up on its heels, a stun makes it reel
        const root = bones[0], hb = p.still ? 0 : p.hit, st = p.still ? 0 : p.stun; if (r.plan !== 'snake') { root.rotation.set(0.42 * hb * p.hz + 0.08 * st * sin(p.time * 5), 0.25 * hb * p.hx, -0.42 * hb * p.hx - 0.16 * s.turn + 0.10 * st * cos(p.time * 5)); }
        const born = ease(p.born), gone = p.gone; // it climbs out of the floor whole; it falls apart in embers from the hit side
        root.position.y = r.plan === 'snake' ? 0 : -(1 - born) * r.top * 0.9 + 0.12 * ease(gone * 1.5) * (HEAVY ? -0.6 : 1);
        const sq = 1 + 0.10 * hb, big = 1 + 0.10 * ease(gone * 3) * (HEAVY ? 0 : 1); body.scale.set(scale * sq * big, scale * (2 - sq) * big, scale * sq * big); if (gone > 0 && r.plan !== 'snake') root.rotation.x += ease(gone) * (HEAVY ? 0.55 : -0.5);
        u.uDis.value = Math.max(gone > 0 ? 0.04 + gone * 0.96 : 0, p.born < 1 ? (1 - born) * 0.55 : 0); u.uEdge.value.setHex(gone > 0 ? 0xff8a3a : 0x3fe6d0);
        u.uGlow.value = 0.85 + 0.12 * sin(p.time * 3 + seed) * (p.still ? 0 : 1) + 1.9 * w + 1.2 * k; FLASH.setHex(p.burn > 0.5 ? 0xff9a4a : 0xffffff); u.uFlash.value.set(FLASH.r, FLASH.g, FLASH.b, p.flash);
        mesh.castShadow = gone < 0.35 && p.born > 0.3; ink.visible = gone < 0.12 && p.born > 0.9; xray.visible = gone <= 0 && p.born >= 1;
      },
      dispose() { sk.dispose(); mat.dispose(); group.removeFromParent(); },
    };
  }
  return { has: a => recs.has(a), top: a => recs.get(a)?.top ?? 1, make,
    prop: (a, hue) => { const r = recs.get(a)!; return { geo: geoOf(r), ink: inkMat, mat: paint({ uTop: { value: r.top }, uHue: { value: hue }, uGlow: { value: 1 }, uRim: { value: 0.8 }, uFlash: { value: new THREE.Vector4() }, uDis: { value: 0 }, uEdge: { value: new THREE.Color(0xff8a3a) } }) }; },
    dispose() { gone = true; sheets.forEach(s => { s.uPaint.value?.dispose(); s.uDepth.value?.dispose(); }); geos.forEach(g => g.dispose()); if (fine) Object.values(fine).forEach(t => t.value.dispose()); inkMat.dispose(); xMat.dispose(); } };
}
