// v42: the light a power leaves in the hall. Rings of fire and ice that stand up from the floor, a rune circle under a
// cast, a shield dome, rising light, blood drawn towards its hero, the arc a circling sword leaves behind it.
// Everything here is one open band, one disc, one dome or one ribbon with a small shader; each shape is pooled, so a
// frame asks for what it needs with add() and flush() hides the rest. Pictures only: rift.ts and arts.ts do the harm.
import * as THREE from 'three';

export type GlowKind = 'fire' | 'ice' | 'storm' | 'rise' | 'thorn' | 'rune' | 'blood' | 'burst' | 'arc' | 'dome' | 'strand';
/** What a glow needs: where (room units), how wide and tall, how strongly it shows (a), and its clock (t). `k` is the shape's own dial. */
export interface Glow { x: number; z: number; rx: number; rz: number; h: number; hue: number; a: number; t: number; k?: number; n?: number; y?: number; /** a ribbon's other end */ x2?: number; z2?: number; y2?: number }
export interface Auras3D { add(kind: GlowKind, g: Glow): void; /** one of each, unseen, so the first cast does not stop to build its shader */ warm(): THREE.Object3D[]; flush(): void; dispose(): void; readonly drawn: number }

const NOISE = `float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p, float w){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 j = vec2(mod(i.x + 1.0, w), i.y); i.x = mod(i.x, w);
  return mix(mix(h2(i), h2(j), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(j + vec2(0.0, 1.0)), f.x), f.y); }`;
const HEAD = `uniform vec3 uCol; uniform float uA, uT, uK, uN; varying vec2 vUv; varying vec3 vP; varying vec3 vNv; ${NOISE}
const float TAU = 6.2831853;`;
// Each body sets `a` (how much) and `heat` (0 the power's own colour, 1 white-hot).
const BODY: Record<GlowKind, string> = {
  // tongues of flame: noise that runs upwards and is worn away with height
  fire: `float n = n2(vec2(vUv.x * 26.0, vUv.y * 1.7 - uT * 2.3), 26.0) * 0.62 + n2(vec2(vUv.x * 60.0, vUv.y * 3.4 - uT * 3.9 + 7.0), 60.0) * 0.38;
    float tall = 0.62 + 0.38 * n2(vec2(vUv.x * 11.0 + uT * 0.5, 3.0), 11.0), v = vUv.y / tall, f = n * 1.25 + 0.34 - v * 1.12;
    a = smoothstep(0.10, 0.42, f); heat = smoothstep(0.5, 1.05, f) * (0.72 - v * 0.5); a *= smoothstep(0.0, 0.03, vUv.y);`,
  // a crown of ice: tall and short splinters with a lit edge
  ice: `float w = 34.0, c = floor(vUv.x * w), f = fract(vUv.x * w), top = 0.36 + 0.64 * h1(c + 3.0), lean = 0.5 + 0.24 * (h1(c + 9.0) - 0.5);
    float sideW = f < lean ? f / lean : (1.0 - f) / (1.0 - lean), e = sideW - vUv.y / top; a = step(0.0, e) * (0.34 + 0.5 * (1.0 - vUv.y / top)); a += smoothstep(0.16, 0.0, abs(e)) * step(0.0, e) * 0.7; a += (f < lean ? 0.16 : 0.0) * step(0.0, e); heat = smoothstep(0.14, 0.0, e) * 0.85 + 0.12;`,
  // lightning that runs round: three ragged threads
  storm: `a = 0.0; for (int i = 0; i < 3; i++) { float q = float(i), s = floor(uT * 11.0 + q * 3.7), y = 0.18 + 0.27 * q + 0.30 * (n2(vec2(vUv.x * 18.0, s * 7.0 + q * 13.0), 18.0) - 0.5) + 0.12 * (n2(vec2(vUv.x * 52.0, s * 3.0 + q), 52.0) - 0.5);
    float d = abs(vUv.y - y), on = step(0.35, n2(vec2(vUv.x * 6.0, s + q * 5.0), 6.0)); a += (smoothstep(0.035, 0.0, d) + 0.35 * smoothstep(0.16, 0.0, d)) * on; } heat = smoothstep(0.7, 1.1, a);`,
  // light that rises: thin streaks, long gone before the top
  rise: `float c = floor(vUv.x * 30.0), f = fract(vUv.x * 30.0), sp = 0.55 + 0.9 * h1(c), y = fract(vUv.y * 0.8 - uT * sp + h1(c + 5.0)); a = smoothstep(0.5, 0.0, abs(f - 0.5) * (1.3 + h1(c + 2.0) * 2.0)) * smoothstep(0.0, 0.75, y) * step(0.3, h1(c + 11.0)) * (1.0 - vUv.y) * 1.1 + 0.16 * pow(1.0 - vUv.y, 3.0); heat = smoothstep(0.75, 1.0, y) * 0.7;`,
  // teeth of light, short and heavy
  thorn: `float c = floor(vUv.x * 22.0), f = fract(vUv.x * 22.0), e = (1.0 - abs(f * 2.0 - 1.0)) - vUv.y / (0.5 + 0.5 * h1(c)); a = step(0.0, e) * (0.5 + 0.5 * (1.0 - vUv.y)); heat = smoothstep(0.2, 0.0, e) * step(0.0, e);`,
  // the circle a cast is written in: two rims, a band of marks that turns, a seven-pointed line star turning the other way
  rune: `vec2 p = vUv * 2.0 - 1.0; float d = length(p), an = atan(p.y, p.x), px = 0.012; if (d > 1.0) discard;
    #define RIM(r, w) smoothstep(w + px, w, abs(d - (r)))
    a = RIM(0.965, 0.016) + RIM(0.76, 0.009) * 0.8 + RIM(0.36, 0.009) * 0.7;
    float u = fract(an / TAU + uT * 0.035) * 24.0, c = floor(u), f = fract(u), v = (d - 0.80) / 0.13;
    if (v > 0.0 && v < 1.0) { float g = 0.0; for (int i = 0; i < 3; i++) { float q = h1(c * 3.1 + float(i)); vec2 m = vec2(f - 0.5, v - 0.5); float w = q < 0.33 ? abs(m.x + (q - 0.16) * 1.6) : q < 0.66 ? abs(m.y - (q - 0.5) * 2.4) : abs(m.x * 0.8 + m.y * (q < 0.83 ? 0.7 : -0.7)); g = max(g, smoothstep(0.10, 0.03, w)); } a += g * step(abs(f - 0.5), 0.33) * 0.9; }
    float b = an - uT * 0.16, seg = TAU / 7.0, star = 9.0; for (int i = 0; i < 7; i++) { float q = b + float(i) * seg; star = min(star, abs(cos(q) * d - 0.76 * cos(seg * 1.5))); } if (d < 0.76) a += smoothstep(0.012 + px, 0.006, star) * 0.7;
    a += 0.10 * smoothstep(1.0, 0.2, d); a *= smoothstep(uK + 0.02, uK - 0.04, fract((an + 3.14159) / TAU)) ; heat = 0.25;`,
  // red threads winding in to the middle, a soft dark-red floor and a wet rim
  blood: `vec2 p = vUv * 2.0 - 1.0; float d = length(p), an = atan(p.y, p.x) / TAU; if (d > 1.0) discard;
    float tw = an + d * 0.55 + uT * 0.10, n = n2(vec2(tw * 14.0, d * 3.6 + uT * 1.3), 14.0) * 0.6 + n2(vec2(tw * 33.0, d * 7.0 + uT * 2.1), 33.0) * 0.4;
    a = smoothstep(0.52, 0.80, n) * smoothstep(1.0, 0.72, d) * smoothstep(0.10, 0.34, d) * 0.95 + 0.20 * smoothstep(1.0, 0.3, d);
    float edge = 0.94 + 0.045 * (n2(vec2(an * 20.0 + uT * 0.6, 1.0), 20.0) - 0.5); a += smoothstep(0.035, 0.0, abs(d - edge)) * 0.95; heat = smoothstep(0.78, 0.98, n) * 0.3;`,
  // a wave over the floor: a bright front, a torn tail behind it
  burst: `vec2 p = vUv * 2.0 - 1.0; float d = length(p), an = atan(p.y, p.x) / TAU; if (d > 1.0) discard; float n = n2(vec2(an * 40.0, d * 5.0 - uT * 2.0), 40.0);
    a = smoothstep(0.80, 0.96, d) * smoothstep(1.0, 0.97, d) + smoothstep(0.25, 0.95, d) * smoothstep(0.45, 0.9, n) * 0.55; heat = smoothstep(0.88, 0.97, d) * 0.42;`,
  // what a turning blade leaves in the air: uN heads, each with a tail behind it
  arc: `vec2 p = vUv * 2.0 - 1.0; float d = length(p); if (d > 1.0) discard; float an = atan(p.y, p.x), u = fract((an - uT) / TAU * uN); float w = smoothstep(0.66, 0.72 + 0.16 * (1.0 - u), d) * smoothstep(1.0, 0.93, d);
    a = w * pow(u, 2.6) * 0.9; heat = smoothstep(0.82, 1.0, u) * 0.7;`,
  // a dome of plates: bright where it turns away, brighter along the seams
  dome: `float rim = pow(1.0 - abs(normalize(vNv).z), 2.2); vec2 q = vec2(vUv.x * 12.0, vUv.y * 5.0); q.x += mod(floor(q.y), 2.0) * 0.5; vec2 f = abs(fract(q) - 0.5); float seam = smoothstep(0.44, 0.49, max(f.x, f.y)); float lit = h2(floor(q) + floor(uT * 1.5)) ;
    a = rim * 0.75 + seam * (0.20 + rim * 0.5) + step(0.86, lit) * 0.12 + 0.045; heat = rim * 0.35 + uK; a += uK * 0.4;`,
  // a ribbon from one body to another, its light running to the far end
  strand: `float w = abs(vUv.y - 0.5) * 2.0, n = n2(vec2(vUv.x * 9.0 - uT * 5.0, 2.0), 64.0); a = smoothstep(1.0, 0.0, w) * (0.35 + 0.9 * smoothstep(0.35, 0.8, n)) * smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.9, vUv.x); heat = smoothstep(0.5, 0.0, w) * smoothstep(0.55, 0.9, n) * 0.7;`,
};
const FLAT = new Set<GlowKind>(['rune', 'blood', 'burst', 'arc']);
const CAP = 14;

export function auras3d(scene: THREE.Scene): Auras3D {
  const band = new THREE.CylinderGeometry(1.06, 1, 1, 56, 1, true).translate(0, 0.5, 0), disc = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), dome = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), rib = new THREE.PlaneGeometry(1, 1, 18, 1).translate(0.5, 0, 0);
  const VERT = 'varying vec2 vUv; varying vec3 vP; varying vec3 vNv; void main(){ vUv = uv; vP = position; vNv = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  // the ribbon hangs between two points and bows upwards; its width stands up, so it reads from the hall's high camera
  const VRIB = 'uniform vec3 uP, uQ; uniform float uW; varying vec2 vUv; varying vec3 vP; varying vec3 vNv; void main(){ vUv = uv; float u = position.x; vec3 p = mix(uP, uQ, u); p.y += sin(u * 3.14159) * uW * 3.0; float w = uW * (0.35 + 0.65 * sin(u * 3.14159)); p += vec3(0.0, 0.78, -0.62) * position.y * w; vP = p; vNv = vec3(0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }';
  const base = (k: GlowKind) => new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color() }, uA: { value: 1 }, uT: { value: 0 }, uK: { value: 1 }, uN: { value: 3 }, ...(k === 'strand' ? { uP: { value: new THREE.Vector3() }, uQ: { value: new THREE.Vector3() }, uW: { value: 0.1 } } : {}) },
    vertexShader: k === 'strand' ? VRIB : VERT,
    fragmentShader: `${HEAD} void main(){ float a = 0.0, heat = 0.0; ${BODY[k]} a = clamp(a, 0.0, 1.25) * uA${k === 'dome' || k === 'strand' || FLAT.has(k) ? '' : ' * mix(1.0, 0.42, smoothstep(-0.1, 0.7, vP.z))'}; if (a < 0.004) discard; gl_FragColor = vec4(mix(uCol, vec3(1.0, 0.95, 0.82), clamp(heat, 0.0, 1.0)), 1.0);
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, min(1.0, a * ${FLAT.has(k) ? '0.7' : '0.45'}));
    }`,
    // the near half of a standing band is thinner, so the one inside it stays in sight; premultiplied: it adds its light and darkens a little of what is behind, so it still shows on a pale floor
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: true, depthWrite: false, side: k === 'dome' ? THREE.FrontSide : THREE.DoubleSide, toneMapped: false });
  interface Pool { mats: THREE.ShaderMaterial[]; list: THREE.Mesh[]; n: number }
  const pools = new Map<GlowKind, Pool>(); let last = 0, now = 0;
  const get = (k: GlowKind) => {
    let p = pools.get(k); if (!p) pools.set(k, p = { mats: [], list: [], n: 0 }); if (p.n >= CAP) return null;
    let m = p.list[p.n]; if (!m) { const mat = base(k); m = new THREE.Mesh(k === 'strand' ? rib : k === 'dome' ? dome : FLAT.has(k) ? disc : band, mat); m.frustumCulled = false; m.renderOrder = FLAT.has(k) && k !== 'arc' ? 1 : 5; scene.add(m); p.list.push(m); p.mats.push(mat); }
    p.n++; now++; return m;
  };
  return {
    get drawn() { return last; },
    add(kind, g) {
      if (g.a < 0.01) return; const m = get(kind); if (!m) return; const u = (m.material as THREE.ShaderMaterial).uniforms;
      m.visible = true; u.uCol.value.set(g.hue); u.uA.value = g.a; u.uT.value = g.t; u.uK.value = g.k ?? (kind === 'dome' ? 0 : 1.1); u.uN.value = g.n ?? 3;
      if (kind === 'strand') { u.uP.value.set(g.x, g.y ?? 0.4, g.z); u.uQ.value.set(g.x2 ?? g.x, g.y2 ?? 0.4, g.z2 ?? g.z); u.uW.value = g.h; return; }
      m.position.set(g.x, g.y ?? 0.13, g.z); m.scale.set(Math.max(0.01, g.rx), FLAT.has(kind) ? 1 : Math.max(0.01, g.h), Math.max(0.01, g.rz));
    },
    warm() { return (Object.keys(BODY) as GlowKind[]).map(k => { const m = get(k)!; m.visible = false; pools.get(k)!.n = 0; now = 0; return m; }); },
    flush() { last = now; now = 0; for (const p of pools.values()) { for (let i = p.n; i < p.list.length; i++) p.list[i].visible = false; p.n = 0; } },
    dispose() { for (const p of pools.values()) { p.list.forEach(m => scene.remove(m)); p.mats.forEach(m => m.dispose()); } pools.clear(); band.dispose(); disc.dispose(); dome.dispose(); rib.dispose(); },
  };
}
