// v54: the light the living powers are made of (live54.ts): flames, ice splinters, sparks, lightning, trails, smoke, black stars.
// In the 3D hall every one of them is an instance of a single quad with a single shader, so eight powers at once cost one draw call.
// A light either faces the camera (at), lies on the floor (on) or is stretched between two points (line). flat54() draws the
// same calls on a 2D canvas for a phone without WebGL.
import * as THREE from 'three';

export const K54 = { glow: 0, flame: 1, shard: 2, flare: 3, smoke: 4, bolt: 5, streak: 6, hole: 7, scorch: 8, rime: 9, orb: 10, eye: 11, dial: 12, crescent: 13, drop: 14,
  // v124, what foes attack with (foefx.ts): a ball of liquid, a puddle, a web, three claw marks, a shadow on the floor, a ring of sound, a chunk of stone, a thread, burning ground.
  // Only what stays on the floor and still harms (pool, web, ember) has a red edge.
  glob: 15, pool: 16, web: 17, claw: 18, shade: 19, ripple: 20, rock: 21, thread: 22, ember: 23, /** v133: a curved tooth of bone */ tooth: 24, /** v133: a small moth, seen from above, that beats its wings */ moth: 25, /** v133: a ball of wound silk */ silk: 26, splat: 27, /** v133: plates broken by a blow */ crack: 28 } as const;
export type Kind54 = typeof K54[keyof typeof K54];
/** Everything in game px: (x, y) on the floor, h above it, `size` the half width, a how strongly it shows, k the shape's own dial (its age, its seed). */
export interface Lights54 {
  at(kind: Kind54, hue: number, x: number, y: number, h: number, size: number, a: number, rot?: number, k?: number): void;
  on(kind: Kind54, hue: number, x: number, y: number, r: number, a: number, rot?: number, k?: number): void;
  line(kind: Kind54, hue: number, x1: number, y1: number, h1: number, x2: number, y2: number, h2: number, w: number, a: number, k?: number): void;
  /** how strongly everything shows: turned down while a foe's mark lies on the floor */ dim?: number;
}
export interface Lights3D extends Lights54 { mesh: THREE.Mesh; flush(t: number): void; dispose(): void; readonly drawn: number }

const CAP = 1200;
const VERT = `attribute vec4 iA, iB, iC; attribute vec2 iD; varying vec2 vUv; varying vec4 vC; varying vec2 vD; varying float vL;
void main(){ vUv = position.xy; vC = iC; vD = iD; vL = 1.0; vec4 p;
  if (iB.w < 0.5) { p = viewMatrix * vec4(iA.xyz, 1.0); float c = cos(iB.x), s = sin(iB.x); p.xy += mat2(c, s, -s, c) * position.xy * iA.w; p.z += iA.w * 0.35; }
  else if (iB.w < 1.5) { float c = cos(iB.x), s = sin(iB.x); vec2 q = mat2(c, s, -s, c) * position.xy * iA.w; p = viewMatrix * vec4(iA.xyz + vec3(q.x, 0.0, q.y * iB.y), 1.0); }
  else { vec4 a = viewMatrix * vec4(iA.xyz, 1.0), b = viewMatrix * vec4(iB.xyz, 1.0); vec2 d = b.xy - a.xy; float l = max(length(d), 0.0001); d /= l; vL = l / iA.w;
    p = mix(a, b, position.x * 0.5 + 0.5); p.xy += d * position.x * iA.w * 0.3 + vec2(-d.y, d.x) * position.y * iA.w; p.z += 0.12; }
  gl_Position = projectionMatrix * p; }`;
const FRAG = `uniform float uT; varying vec2 vUv; varying vec4 vC; varying vec2 vD; varying float vL;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
float ss(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
void main(){
  vec2 p = vUv; float d = length(p), a = 0.0, heat = 0.0, cover = 0.35, k = vD.y; int kind = int(vD.x + 0.5); vec3 hot = vec3(1.0, 0.95, 0.82), base = vC.rgb;
  if (kind == 0) { a = exp(-d * d * 4.6) * ss(1.0, 0.6, d); heat = ss(0.30, 0.0, d) * 0.55; cover = 0.1; }
  else if (kind == 1) { // a tongue of flame: a drop worn away by noise that runs upwards
    // v133: torn by turbulence and run through the colours of a real fire: near white low down, then its own hue, then a dark red tip that lets go in shreds
    float y = p.y * 0.5 + 0.5, w = 0.66 * pow(max(0.0, 1.0 - y), 0.5) * ss(-0.02, 0.24, y); vec2 q = vec2(p.x * 1.7, y * 1.9 - uT * 1.7) + vec2(k * 17.0, k * 31.0); q += (n2(q * 1.4 + 5.0) - 0.5) * vec2(1.3, 0.7); float n = n2(q * 1.6) * 0.52 + n2(q * 3.6 + vec2(0.0, -uT * 1.5)) * 0.31 + n2(q * 8.0 + vec2(0.0, -uT * 2.0)) * 0.17;
    float x = p.x + (n - 0.5) * 0.9 * y, f = 1.0 - abs(x) / max(w, 0.001), dn = f * 1.2 + (n - 0.5) * (1.3 + 2.2 * y) - y * y * 0.35; a = ss(0.02, 0.60, dn) * ss(0.0, 0.14, y) * ss(1.0, 0.75, y); float ht = dn * (1.12 - 0.75 * y);
    base = mix(vC.rgb * vec3(0.52, 0.22, 0.16), vC.rgb * vec3(1.15, 1.05, 0.9), ss(0.05, 0.62, ht)); hot = vec3(1.0, 0.88, 0.56); heat = ss(0.55, 1.25, ht); a = a * 0.92 + exp(-d * d * 5.0) * 0.14; cover = 0.60; }
  else if (kind == 2) { // a splinter of ice: two lit faces and a bright edge
    float w = 0.24 * (1.0 - abs(p.y - (p.y > 0.0 ? 0.0 : 0.0)) * (p.y > 0.0 ? 1.0 : 1.7)), e = w - abs(p.x); float fc = step(0.03 * sin(p.y * 9.0), p.x), cutE = ss(w * 0.42, w * 0.30, e) * step(0.0, e); a = step(0.0, e) * (0.62 + 0.30 * cutE); base = vC.rgb * (mix(0.80, 0.34, fc) + cutE * mix(0.55, 0.20, fc) + 0.25 * ss(0.02, 0.0, abs(p.x - 0.10 * p.y - 0.03))); a += ss(0.05, 0.0, abs(e)) * step(-0.05, e) * 0.8; heat = ss(0.05, 0.0, abs(e)) * mix(0.9, 0.35, fc) + 0.10; a += exp(-dot(p * vec2(2.6, 1.3), p * vec2(2.6, 1.3)) * 2.2) * 0.25; hot = mix(base, vec3(1.0), 0.45); cover = 0.85; }
  else if (kind == 3) { vec2 q = abs(p); float r = max(exp(-q.x * 26.0) * ss(1.0, 0.0, q.y), exp(-q.y * 26.0) * ss(1.0, 0.0, q.x)); a = r + exp(-d * d * 9.0) * 0.9; heat = ss(0.35, 1.0, a); cover = 0.05; }
  else if (kind == 4) { float n = n2(p * 1.7 + vec2(k * 13.0, k * 5.0 - uT * 0.5)) * 0.6 + n2(p * 4.3 + vec2(k * 3.0, -uT * 0.9)) * 0.4; a = ss(1.0, 0.15, d + (n - 0.5) * 0.9) * (0.35 + 0.65 * n) * 0.8; heat = n * 0.35; hot = min(vC.rgb * 1.5 + 0.10, vec3(1.0, 0.95, 0.82)); cover = 0.85; }
  else if (kind == 5) { // lightning: one ragged thread and a fainter one beside it, new several times a second
    float s = floor(uT * 13.0 + k * 9.0), u = (p.x * 0.5 + 0.5) * vL, env = ss(1.0, 0.72, abs(p.x)); a = 0.0;
    for (int i = 0; i < 2; i++) { float q = float(i), y = ((n2(vec2(u * 0.55 + q * 9.0, s * 3.7 + k * 5.0)) - 0.5) * 1.25 + (n2(vec2(u * 1.9, s * 5.1 + q * 7.0 + k)) - 0.5) * 0.5) * env; float g = abs(p.y - y); a += (ss(0.11, 0.0, g) + 0.30 * exp(-g * 7.0)) * (i == 0 ? 1.0 : 0.45); }
    a *= ss(1.0, 0.75, abs(p.y)); heat = ss(0.55, 1.1, a); hot = vec3(0.94, 0.98, 1.0); cover = 0.15; }
  else if (kind == 6) { float u = p.x * 0.5 + 0.5, w = 0.16 + 0.84 * u; a = pow(u, 1.7) * exp(-pow(p.y / w, 2.0) * 5.0) * ss(1.0, 0.96, u); a += exp(-pow(p.y / (w * 0.35), 2.0) * 5.0) * pow(u, 3.0) * ss(1.0, 0.96, u) * 0.7; heat = ss(0.75, 1.4, a); cover = 0.1; }
  else if (kind == 7) { // the black star: nothing in the middle, light bent round it, a torn disc turning
    float an = atan(p.y * 1.0, p.x), sw = n2(vec2(an * 2.55 + log(d + 0.02) * 3.4 + uT * 3.0, d * 6.0)); float core = ss(0.40, 0.36, d), ring = exp(-pow((d - 0.43) * 26.0, 2.0)), disc = ss(1.0, 0.45, d) * ss(0.40, 0.47, d) * (0.15 + ss(0.42, 0.85, sw));
    a = ring * 1.2 + disc * 0.75; heat = ring * 0.85; cover = 0.4; if (core > 0.0) { gl_FragColor = vec4(vec3(0.0), core * vC.a); if (ring < 0.05) return; } }
  else if (kind == 8) { float n = n2(p * 5.0 + k * 9.0) * 0.6 + n2(p * 12.0) * 0.4, m = ss(1.0, 0.35, d + (n - 0.5) * 0.6), cr = ss(0.10, 0.0, abs(n - 0.5)); a = m * (cr * 0.9 + 0.05); heat = cr * 0.4 * ss(0.8, 0.1, d); cover = 0.75 * m / max(a, 0.02); cover = min(cover, 9.0); }
  else if (kind == 9) { // frost creeping over the stone: feathers along six arms
    float an = atan(p.y, p.x), arm = abs(sin(an * 6.0 + n2(p * 5.0) * 1.6)), n = n2(p * 9.0 + 3.0); a = ss(1.0, 0.82, d) * ss(0.30, 0.95, d) * (0.18 + 0.55 * ss(0.35, 0.0, abs(arm - 0.5 * d)) + 0.35 * ss(0.62, 0.9, n)); heat = ss(0.7, 0.95, n) * 0.6; cover = 0.3; }
  else if (kind == 10) { // a glass orb: a lit rim, a spark inside, a highlight
    float rim = ss(0.55, 0.78, d) * ss(0.84, 0.79, d), hi = exp(-dot(p - vec2(-0.26, 0.32), p - vec2(-0.26, 0.32)) * 46.0), n = n2(p * 3.0 + vec2(uT * 0.7, k * 5.0)); a = rim * 0.95 + hi * 1.2 + ss(0.8, 0.0, d) * (0.22 + 0.4 * n) + exp(-d * d * 3.4) * 0.16; heat = hi + rim * 0.45; cover = 0.55; }
  else if (kind == 11) { float e = 1.0 - (abs(p.y) + p.x * p.x * 0.75) * 1.9; a = ss(0.0, 0.25, e); heat = 0.75 * ss(0.0, 0.5, e) - ss(0.12, 0.0, abs(p.x)) * 0.9; a += exp(-d * d * 4.0) * 0.4; heat = max(0.0, heat); cover = 0.3; }
  else if (kind == 12) { // a dial written on the floor: twelve marks and two hands
    float an = atan(p.y, p.x), px = fwidth(d) * 1.4, m = abs(fract(an / 6.2831853 * 12.0 + 0.5) - 0.5) / 12.0 * 6.2831853 * d; a = ss(px + 0.012, 0.004, abs(d - 0.95)) + ss(px + 0.008, 0.002, abs(d - 0.74)) * 0.6 + ss(0.022, 0.008, m) * step(0.78, d) * step(d, 0.92);
    for (int i = 0; i < 2; i++) { float q = uT * (i == 0 ? -0.9 : -0.16) + float(i) * 2.0, l = i == 0 ? 0.70 : 0.46; vec2 v = vec2(cos(q), sin(q)); float al = dot(p, v), of = abs(p.x * v.y - p.y * v.x); a += ss(0.03, 0.006, of) * step(0.0, al) * step(al, l); } a = min(a, 1.1) + 0.07 * ss(1.0, 0.0, d) * step(d, 0.96); heat = 0.2; cover = 0.3; }
  else if (kind == 13) { float an = atan(p.y, p.x), w = 0.16 * ss(1.35, 0.0, abs(an)); float g = abs(d - 0.80) / max(w, 0.001); a = ss(1.0, 0.0, g) * step(0.002, w); heat = ss(0.5, 0.0, g) * 0.8; cover = 0.1; }
  else if (kind == 15) { // a ball of liquid that wobbles: dark at the rim, lit from above
    float an = atan(p.y, p.x), r = 0.80 + 0.06 * sin(an * 3.0 + uT * 9.0 + k * 20.0) + 0.04 * sin(an * 5.0 - uT * 13.0), e = d / r; a = ss(1.0, 0.92, e); float up = p.y * 0.55 - p.x * 0.35; base = vC.rgb * (0.30 + 0.75 * ss(-0.7, 0.8, up)) * (1.0 - 0.55 * ss(0.65, 1.0, e)); base += vC.rgb * 0.5 * ss(0.5, 0.95, e) * ss(0.2, -0.6, up); heat = exp(-dot(p - vec2(-0.26, 0.34), p - vec2(-0.26, 0.34)) * 30.0) * 0.95; cover = 1.0; }
  else if (kind == 16) { // a puddle: an edge that has eaten into the plates, dark red where it bites, a dark skin, bubbles that swell and burst
    float an = atan(p.y, p.x), r = 0.69 + 0.10 * (n2(vec2(cos(an), sin(an)) * 2.2 + k * 9.0) - 0.5) * 2.0, e = d / r, n = n2(p * 4.0 + vec2(uT * 0.25, k * 7.0)); a = ss(1.0, 0.95, e) * 0.92; base = vC.rgb * (0.26 + 0.42 * n);
    vec2 g = p * 4.2 + k * 11.0, c = floor(g), f = fract(g) - 0.5; float q = h2(c), age = fract(uT * (0.5 + 0.6 * q) + q * 7.0), b = length(f - (vec2(h2(c + 3.0), h2(c + 7.0)) - 0.5) * 0.4), br = 0.30 * age * step(0.45, q); base += vC.rgb * (ss(0.07, 0.0, abs(b - br)) * step(0.02, br) * (1.0 - age) + 0.35 * ss(br, 0.0, b)) * ss(1.0, 0.8, e);
    float bite = ss(0.86, 1.0, e + (n - 0.5) * 0.10); base = mix(base, vec3(0.45, 0.05, 0.02), bite * 0.85); base = mix(base, vec3(0.86, 0.95, 0.30), ss(0.06, 0.0, abs(e + (n - 0.5) * 0.10 - 0.82)) * 0.28); a += ss(1.35, 1.0, e) * step(1.0, e) * 0.55 * (0.5 + n); if (e > 1.0) base = vec3(0.10, 0.03, 0.02); { float dn = n2(p * 7.0 + k * 5.0), wv = n2(p * 5.0 + vec2(uT * 0.4, -uT * 0.3)); base *= 0.55 + 0.55 * dn; base *= mix(1.0, 0.45, ss(0.75, 0.15, e)); base += vec3(0.75, 0.9, 0.55) * ss(0.62, 0.72, wv) * ss(0.95, 0.6, e) * 0.15; } cover = 0.95; }
  else if (kind == 17) { // a web: fourteen threads out, eight rounds that sag between them, dust and dew on the threads (it holds and does not burn: no red)
    float an = atan(p.y, p.x) + k * 3.0, wob = n2(p * 2.6 + k * 11.0) - 0.5, seg = 0.4487990; an += wob * 0.55; float id = floor(an / seg), u = abs(fract(an / seg) - 0.5) * 2.0, sag = 1.0 - 0.20 * (1.0 - u * u) + wob * 0.16, px = fwidth(d) * 1.2;
    float dsp = (1.0 - u) * 0.5 * seg * d, wsp = 0.014 + px + 0.018 * h1(id + 3.0), sp = ss(wsp, wsp * 0.25, dsp), rg = 0.0, rr = 0.0; for (int i = 1; i < 9; i++) { float q = float(i), w = 0.010 + px + 0.008 * h1(q + id * 7.0), g = abs(d - (q * 0.108 + 0.03 * h1(q + 5.0)) * sag) * (h1(q * 3.0 + id) < 0.16 ? 9.0 : 1.0); rg = max(rg, ss(w, w * 0.25, g)); }
    float th = max(sp * ss(1.0, 0.88, d), rg * 0.85) * step(d, 0.99), clot = ss(0.52, 0.80, n2(p * 6.0 + k * 9.0)) * ss(0.95, 0.35, d), film = (0.16 + 0.30 * clot) * ss(0.97, 0.3, d); // sticky: threads of uneven weight, clots and a thin skin between them, some rounds torn
    a = max(th * 0.92, film); base = vC.rgb * mix(0.36 + 0.35 * clot, 0.52 + 0.44 * n2(p * 14.0 + k), th); float dew = ss(0.82, 0.93, n2(p * 17.0 + k * 3.0)) * th; heat = 0.12 * th + dew * 0.6; cover = 0.75; }
  else if (kind == 18) { // three claw marks, torn from top to bottom; k: how far
    float g = 0.0; for (int i = 0; i < 3; i++) { float q = float(i) - 1.0, y = p.y + abs(q) * 0.10, x = p.x - q * 0.44 - y * y * 0.16, w = 0.105 * sqrt(max(0.0, 1.0 - y * y * 1.1)); g = max(g, ss(1.0, 0.25, abs(x) / max(w, 0.001)) * step(0.004, w)); } a = g * ss(1.0 - k * 2.3 - 0.12, 1.0 - k * 2.3 + 0.12, p.y) * 1.2; heat = ss(0.35, 1.0, g) * 0.9; cover = 0.4; }
  else if (kind == 19) { a = ss(1.0, 0.35, d); base = vec3(0.0); cover = 0.9; }
  else if (kind == 20) { float n = 0.8 + 0.2 * sin(atan(p.y, p.x) * 18.0 + uT * 14.0); a = (ss(0.055, 0.0, abs(d - 0.90)) + 0.55 * ss(0.035, 0.0, abs(d - 0.74)) + 0.30 * ss(0.03, 0.0, abs(d - 0.60)) + 0.16 * ss(0.3, 0.9, d) * step(d, 0.9)) * n; heat = 0.45 * ss(0.03, 0.0, abs(d - 0.90)); cover = 0.3; }
  else if (kind == 21) { // a chunk of broken stone: three flat faces
    float an = atan(p.y, p.x) + k * 6.0, r = 0.62 + 0.26 * h1(floor(an * 1.1 + 9.0) + floor(k * 50.0)), e = max(abs(p.x * 0.9 + p.y * 0.35), max(abs(p.y * 0.95 - p.x * 0.25), abs(p.x * 0.6 - p.y * 0.75))) / r; a = ss(1.0, 0.94, e); float g = n2(p * 5.0 + k * 9.0) * 0.6 + n2(p * 13.0 + k * 5.0) * 0.4, ln = p.y - p.x * 0.35 + (g - 0.5) * 0.22; float fc = mix(0.24, p.x + (g - 0.5) * 0.2 < -0.10 ? 0.92 : 0.60, ss(-0.05, 0.05, ln)); base = vC.rgb * fc * (0.62 + 0.75 * g) + vC.rgb * 0.35 * ss(0.05, 0.0, abs(ln)) * g; base *= 1.0 - 0.5 * ss(0.06, 0.0, abs(n2(p * 3.0 + k * 21.0) - 0.5)); base *= 1.0 - 0.45 * ss(0.78, 1.0, e); cover = 1.0; }
  else if (kind == 22) { float w = 0.30 + 0.10 * sin(p.x * vL * 3.0); a = ss(w + 0.25, w, abs(p.y)); heat = 0.4 * ss(0.25, 0.0, abs(p.y)); cover = 0.7; }
  else if (kind == 23) { // ground that burns: char, coals that breathe, a red edge
    float an = atan(p.y, p.x), r = 0.69 + 0.11 * (n2(vec2(cos(an), sin(an)) * 2.6 + k * 9.0) - 0.5) * 2.0, e = d / r, n = n2(p * 5.0 + k * 9.0) * 0.6 + n2(p * 11.0 + vec2(0.0, uT * 0.3)) * 0.4, cr = ss(0.11, 0.0, abs(n - 0.5)); a = ss(1.0, 0.8, e) * 0.9; base = vec3(0.03, 0.02, 0.02) + vC.rgb * cr * (0.7 + 0.4 * sin(uT * 4.0 + n * 20.0)); float br = 0.65 + 0.35 * sin(uT * 3.0 + n * 14.0), rim = ss(0.70, 0.95, e + (n - 0.5) * 0.35) * ss(1.10, 0.92, e + (n - 0.5) * 0.25); base += vec3(1.0, 0.16, 0.03) * rim * br * 0.8 + vec3(1.0, 0.45, 0.12) * ss(0.05, 0.0, abs(n - 0.5)) * ss(0.9, 0.3, e) * br * 0.8; a += ss(1.45, 1.0, e + (n - 0.5) * 0.3) * step(1.0, e) * 0.45; if (e > 1.0) base = vec3(0.03, 0.02, 0.02); cover = 0.9; }
  else if (kind == 24) { // a curved tooth: thick at the root, a dark groove, a wet edge
    float y = p.y * 0.5 + 0.5, x = p.x - 0.34 * (y - 0.35) * (y - 0.35) + 0.04, w = 0.27 * pow(max(0.0, 1.0 - y), 0.62) * ss(-0.01, 0.10, y), f = x / max(w, 0.001); a = ss(1.0, 0.86, abs(f)) * step(0.003, w); float g = n2(vec2(p.x * 9.0 + k * 7.0, p.y * 3.0));
    base = vC.rgb * (0.42 + 0.55 * ss(-1.0, 0.35, -f)) * (0.75 + 0.4 * g) * mix(vec3(0.42, 0.30, 0.18), vec3(1.0), ss(0.02, 0.45, y)) * mix(vec3(1.0), vec3(0.30, 0.24, 0.18), ss(0.55, 0.95, y)) * (0.80 + 0.20 * sin(p.y * 24.0 + g * 5.0)); base *= 1.0 - 0.35 * ss(0.16, 0.0, abs(f - 0.25)); heat = ss(0.14, 0.0, abs(f + 0.5)) * ss(0.1, 0.4, y) * 0.55; cover = 1.0; }
  else if (kind == 25) { // a small moth: velvet wings with veins, an eye spot and a brass edge, a furred body with a lit heart
    float fl = 0.42 + 0.58 * abs(cos(uT * 13.0 + k * 40.0)); vec2 q = vec2(abs(p.x) / fl, p.y); float an = atan(q.y + 0.05, q.x), v = 0.0, spot = 9.0, e = 9.0;
    vec2 f = q - vec2(0.50, 0.30); f = mat2(0.88, -0.47, 0.47, 0.88) * f; float e1 = length(f * vec2(1.95, 3.7 + 1.5 * f.x)) + 0.035 * sin(an * 34.0); vec2 b = q - vec2(0.34, -0.34); b = mat2(0.77, 0.64, -0.64, 0.77) * b; float e2 = length(b * vec2(2.3, 3.3)) + 0.05 * sin(an * 26.0);
    bool fore = e1 < 1.0; e = min(e1, e2); spot = length((fore ? f - vec2(0.16, 0.0) : b - vec2(0.12, 0.0)) * (fore ? 1.0 : 1.25)); v = ss(0.10, 0.0, abs(fract(an * 3.6) - 0.5)) * ss(0.1, 0.5, length(q)); float n = n2(q * 13.0 + k * 9.0); a = ss(1.0, 0.93, e);
    base = vC.rgb * (fore ? 1.0 : 0.62) * (0.55 + 0.6 * n) * mix(1.25, 0.45, ss(0.35, 0.95, e)) * (0.65 + 0.5 * fl); base = mix(base, vec3(0.62, 0.38, 0.12), v * 0.55); base = mix(base, vec3(0.05, 0.01, 0.04), ss(0.15, 0.12, spot)); base = mix(base, vec3(1.0, 0.62, 0.72), ss(0.105, 0.08, spot) * ss(0.045, 0.06, spot)); if (fore) base = mix(base, vec3(0.86, 0.60, 0.24), ss(0.80, 0.94, e) * step(0.02, f.y));
    float bd = length((p - vec2(0.0, 0.02)) * vec2(8.5, 2.1)); if (bd < 1.0) { a = 1.0; base = mix(vec3(0.85, 0.74, 0.62), vec3(0.24, 0.10, 0.14), ss(0.25, -0.25, p.y)) * (1.15 - 0.6 * bd) * (0.75 + 0.5 * n2(p * vec2(24.0, 12.0))); heat = ss(0.12, 0.0, length(p - vec2(0.0, 0.05))); hot = vec3(1.0, 0.70, 0.78); }
    float af = abs(abs(p.x) - 0.05 - (p.y - 0.45) * 0.42); if (p.y > 0.44 && p.y < 0.86 && af < 0.022) { a = max(a, 0.9); base = vec3(0.80, 0.66, 0.44); } cover = 1.0; }
  else if (kind == 28) { // plates broken by a blow: crooked cracks out of a crushed middle, heat (or venom) down in them that fades last
    float an = atan(p.y, p.x), jag = (n2(p * 6.0 + k * 9.0) - 0.5) * 0.9 * d + (n2(p * 17.0) - 0.5) * 0.25, q = (an + jag) * 1.432 + k * 3.0, id = floor(q), fr = abs(fract(q) - 0.5), len = 0.62 + 0.36 * h1(mod(id, 9.0) + 2.0), wd = (0.050 / (d + 0.10)) * ss(len, len * 0.35, d); wd = max(wd, 1e-4); float cr = ss(wd, wd * 0.45, fr) * step(d, len);
    float an2 = abs(fract(q * 2.0 + 0.3 * sin(d * 14.0 + id)) - 0.5), w2 = (0.034 / (d + 0.12)) * ss(0.62, 0.30, d) * ss(0.16, 0.30, d) + 1e-4; cr = max(cr, 0.8 * ss(w2, w2 * 0.4, an2)); float hub = ss(0.26, 0.10, d + (n2(p * 11.0 + k) - 0.5) * 0.16); cr = max(cr, hub * ss(0.35, 0.6, n2(p * 13.0 + k * 5.0)));
    float du = ss(0.75, 0.0, d) * 0.34 * n2(p * 5.0 + 3.0); a = max(cr, du) * ss(1.0, 0.92, d); base = mix(vec3(0.02, 0.016, 0.014), vC.rgb * 0.8, cr * ss(0.55, 0.1, d) * ss(0.35, 1.0, vC.a) * 0.75); heat = 0.0; cover = 1.0; }
  else if (kind == 27) { // spilt venom lying on the plates: a few round lobes and stray drops run together, a wet rim, a thin slick of light
    float m = 0.0; for (int i = 0; i < 6; i++) { float q = float(i) * 1.05 + k * 9.0, w = 0.5 + 0.5 * sin(q * 5.3 + k * 17.0); vec2 c = vec2(cos(q), sin(q)) * (0.22 + 0.44 * w); m += (0.055 - 0.032 * w) / (dot(p - c, p - c) + 0.012); } m += 0.10 / (d * d + 0.03);
    a = ss(1.35, 1.65, m) * 0.86; float rim = ss(1.45, 1.8, m) * ss(3.0, 1.9, m); base = vC.rgb * (0.42 + 0.18 * ss(2.0, 6.0, m) + 0.55 * rim * ss(-0.5, 0.6, p.y - p.x * 0.6)); heat = ss(1.6, 1.8, m) * ss(2.2, 1.9, m) * ss(0.25, 0.7, p.y - p.x * 0.6) * 0.8; hot = min(vC.rgb * 1.4 + 0.45, vec3(1.0)); cover = 1.0; }
  else if (kind == 26) { // a ball of silk: threads wound round it every way, lit from above
    float an = atan(p.y, p.x), lump = n2(vec2(cos(an), sin(an)) * 1.7 + k * 9.0), r = 0.60 + 0.26 * lump, e = d / r, z = sqrt(max(0.0, 1.0 - e * e)); vec2 b = p / (0.55 + 0.55 * z); float w1 = n2(p * 2.2 + k * 7.0) * 2.4, m1 = ss(0.42, 0.58, n2(p * 2.6 + k * 3.0)), t = mix(pow(0.5 + 0.5 * sin((b.x * 0.55 + b.y) * 56.0 + w1 * 9.0), 2.5), pow(0.5 + 0.5 * sin((b.x - b.y * 0.7) * 50.0 - w1 * 10.0), 2.5), m1) * (0.55 + 0.75 * n2(p * 7.0 + k)); // wound unevenly, with loose ends
    float fray = pow(0.5 + 0.5 * sin(an * 9.0 + d * 7.0 + k * 20.0), 14.0) * ss(1.0, 0.7, d) * step(1.0, e) * 0.5; a = max(ss(1.0, 0.90, e), fray); base = vC.rgb * (0.24 + 0.56 * z + 0.26 * p.y) * (0.62 + 0.62 * min(t, 1.1)); if (e > 1.0) base = vC.rgb * 0.8; heat = 0.10 * t * z; cover = 1.0; }
  else { float y = p.y, w = 0.42 * sqrt(max(0.0, 1.0 - y * y)) * ss(1.0, -0.4, y); a = ss(0.10, -0.02, abs(p.x) - w); heat = exp(-dot(p - vec2(-0.12, -0.25), p - vec2(-0.12, -0.25)) * 40.0); cover = 0.7; }
  a *= vC.a; if (a < 0.004) discard; vec3 c = mix(base, hot, clamp(heat, 0.0, 1.0));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * min(a, 1.3), min(1.0, a * cover)); }`;

/** px to the hall's units: across, along the floor, up. */
export interface Units54 { X(gx: number): number; Z(gy: number): number; H(px: number): number; U: number; S: number }
export function lights3d(scene: THREE.Scene, u: Units54): Lights3D {
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const mk = (n: number) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(CAP * n), n); b.setUsage(THREE.DynamicDrawUsage); return b; };
  const A = mk(4), B = mk(4), C = mk(4), D = mk(2); geo.setAttribute('iA', A); geo.setAttribute('iB', B); geo.setAttribute('iC', C); geo.setAttribute('iD', D); geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: VERT, fragmentShader: FRAG, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.visible = false; scene.add(mesh);
  const a = A.array as Float32Array, b = B.array as Float32Array, c = C.array as Float32Array, d = D.array as Float32Array, col = new Map<number, THREE.Color>(); let n = 0, last = 0, dim = 1;
  const colOf = (hue: number) => { let q = col.get(hue); if (!q) col.set(hue, q = new THREE.Color(hue)); return q; };
  const put = (kind: number, hue: number, x: number, h: number, z: number, s: number, bx: number, by: number, bz: number, mode: number, al: number, k: number) => {
    al *= dim; if (n >= CAP || al < 0.012 || s < 0.5) return; const i = n * 4, q = colOf(hue); a[i] = x; a[i + 1] = h; a[i + 2] = z; a[i + 3] = s / u.U; b[i] = bx; b[i + 1] = by; b[i + 2] = bz; b[i + 3] = mode; c[i] = q.r; c[i + 1] = q.g; c[i + 2] = q.b; c[i + 3] = al; d[n * 2] = kind; d[n * 2 + 1] = k; n++; };
  const FL = 0.06;
  return {
    mesh, get drawn() { return last; }, set dim(v: number) { dim = v; },
    at(kind, hue, x, y, h, size, al, rot = 0, k = 0) { put(kind, hue, u.X(x), FL + u.H(h), u.Z(y), size, rot, 0, 0, 0, al, k); },
    on(kind, hue, x, y, r, al, rot = 0, k = 0) { put(kind, hue, u.X(x), FL + 0.05 + (n % 16) * 0.0012, u.Z(y), r, rot, 1 / u.S, 0, 1, al, k); },
    line(kind, hue, x1, y1, h1, x2, y2, h2, w, al, k = 0) { put(kind, hue, u.X(x1), FL + u.H(h1), u.Z(y1), w, u.X(x2), FL + u.H(h2), u.Z(y2), 2, al, k); },
    flush(t) { last = geo.instanceCount = n; mesh.visible = n > 0; mat.uniforms.uT.value = t % 600; if (n) for (const q of [A, B, C, D]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * q.itemSize); q.needsUpdate = true; } n = 0; },
    dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); },
  };
}

/** The same lights on the flat hall: soft stamps, needles, ragged threads. */
export function flat54(ctx: CanvasRenderingContext2D, now: () => number): Lights54 {
  const stamps = new Map<number, HTMLCanvasElement>(), css = (h: number) => '#' + h.toString(16).padStart(6, '0');
  const stamp = (hue: number) => { let c = stamps.get(hue); if (!c) { stamps.set(hue, c = document.createElement('canvas')); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff6e0'); g.addColorStop(0.22, css(hue)); g.addColorStop(0.55, css(hue) + '66'); g.addColorStop(1, css(hue) + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } return c; };
  const add = (a: number) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, Math.min(1, a)); };
  return {
    at(kind, hue, x, y, h, s, a, rot = 0, k = 0) {
      if (a < 0.02) return; const cy = y - h;
      if (kind === K54.hole) { ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = '#05040a'; ctx.beginPath(); ctx.arc(x, cy, s * 0.4, 0, 7); ctx.fill(); ctx.strokeStyle = css(hue); ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); return; }
      if (kind === K54.glob || kind === K54.rock || kind === K54.silk) { ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = css(hue); ctx.strokeStyle = '#141824'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, cy, s * 0.8, s * (kind === K54.rock ? 0.62 : 0.8), rot, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(x - s * 0.25, cy - s * 0.3, s * 0.16, 0, 7); ctx.fill(); ctx.restore(); return; }
      if (kind === K54.claw) { add(a); ctx.translate(x, cy); ctx.rotate(-rot); ctx.strokeStyle = css(hue); ctx.lineCap = 'round'; ctx.lineWidth = s * 0.12; for (let i = -1; i < 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.44, -s * 0.85); ctx.lineTo(i * s * 0.44, s * (-0.85 + 1.7 * Math.min(1, k))); ctx.stroke(); } ctx.restore(); return; }
      add(a); ctx.translate(x, cy);
      if (kind === K54.shard || kind === K54.drop || kind === K54.tooth || kind === K54.moth) { ctx.rotate(-rot); ctx.fillStyle = css(hue); ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.24, 0); ctx.lineTo(0, s * 0.6); ctx.lineTo(-s * 0.24, 0); ctx.closePath(); ctx.fill(); }
      else if (kind === K54.crescent) { ctx.rotate(-rot); ctx.strokeStyle = css(hue); ctx.lineWidth = s * 0.14; ctx.beginPath(); ctx.arc(0, 0, s * 0.8, -1, 1); ctx.stroke(); }
      else if (kind === K54.flame) { const w = Math.sin(now() * 9 + k * 20) * s * 0.1; ctx.rotate(-rot); ctx.drawImage(stamp(hue), -s * 0.55 + w, -s, s * 1.1, s * 1.9); }
      else { ctx.drawImage(stamp(hue), -s, -s, s * 2, s * 2); if (kind === K54.orb) { ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, s * 0.8, 0, 7); ctx.stroke(); } }
      ctx.restore();
    },
    on(kind, hue, x, y, r, a) {
      if (kind === K54.shade || kind === K54.pool || kind === K54.ember || kind === K54.web) { if (a < 0.02) return; ctx.save(); ctx.globalAlpha = Math.min(1, a) * (kind === K54.shade ? 0.6 : 0.7); ctx.beginPath(); ctx.ellipse(x, y, r * 0.85, r * 0.72, 0, 0, 7); ctx.fillStyle = kind === K54.shade ? '#05060a' : kind === K54.ember ? '#2a120a' : css(hue) + (kind === K54.web ? '55' : ''); ctx.fill(); if (kind !== K54.shade) { ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 3; ctx.stroke(); } ctx.restore(); return; }
      if (a < 0.02) return; add(a * (kind === K54.scorch ? 0.4 : 0.6)); ctx.translate(x, y); ctx.scale(1, 0.85);
      if (kind === K54.rime || kind === K54.dial) { ctx.strokeStyle = css(hue); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, 7); ctx.stroke(); } else if (kind === K54.crescent || kind === K54.ripple) { ctx.strokeStyle = css(hue); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, 7); ctx.stroke(); } else ctx.drawImage(stamp(hue), -r, -r, r * 2, r * 2);
      ctx.restore();
    },
    line(kind, hue, x1, y1, h1, x2, y2, h2, w, a, k = 0) {
      if (a < 0.02) return; add(a); const ay = y1 - h1, by = y2 - h2, dx = x2 - x1, dy = by - ay, l = Math.hypot(dx, dy) || 1; ctx.strokeStyle = css(hue); ctx.lineCap = 'round'; ctx.lineWidth = Math.max(2, w * 0.35); ctx.beginPath(); ctx.moveTo(x1, ay);
      if (kind === K54.bolt) { const n = Math.max(2, Math.min(9, l / 26 | 0)), s = Math.floor(now() * 13 + k * 9); for (let i = 1; i < n; i++) { const o = (Math.sin(s * 12.9 + i * 78.2 + k * 31) * 43758.5 % 1) * w * 0.8, u = i / n; ctx.lineTo(x1 + dx * u - dy / l * o, ay + dy * u + dx / l * o); } }
      ctx.lineTo(x2, by); ctx.stroke(); if (kind === K54.bolt) { ctx.strokeStyle = '#f2faff'; ctx.lineWidth = Math.max(1, w * 0.1); ctx.stroke(); } ctx.restore();
    },
  };
}
