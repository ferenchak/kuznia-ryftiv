// v45 live buildings: a photographed building (art-src/town45) that moves. The picture is cut off its background; one small shader
// moves what should move in it (water, cloth, wheels, fire, floating things, by regions listed in photos.json) and lets every lamp
// breathe by its own colour. Smoke, embers, light and the Keep's moon shards are drawn over it in 2D.
// One WebGL context draws every building in turn and copies each picture to that building's own canvas.
import { crisp } from './crisp';
import { photo, photoSrc } from './photos';

export interface Plaza { canvas: HTMLCanvasElement; ready: boolean; /** false when the picture could not be drawn (the GL context is lost) */ draw(t: number): boolean; /** true when the canvas was resized, and so cleared */ size(cssW: number): boolean; /** the building's level: the Keep holds one moon shard in orbit for each */ level(n: number, grow?: number): void; /** plays the building's moment now, unless it is already on */ answer(): void; /** its moment is on */ busy(): boolean; dispose(): void }

/** every building has one moment in each 12 s, at this second of its own loop */
const LOOP = 12, BEAT = 8.4, LASTS = 3;
const MAX = 8, KINDS = ['', 'bob', 'float', 'cloth', 'spin', 'whirl', 'water', 'fire', 'swing'];
const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D map; uniform float t, hit, turn, ar, lod; uniform vec4 box[${MAX}], par[${MAX}];
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
vec2 rot(vec2 q, float a){ float c = cos(a), s = sin(a); return vec2(c * q.x - s * q.y, s * q.x + c * q.y); }
// what shines in the photograph, told by its colour: x warm, y cyan, z violet
vec3 shine(vec3 c){ return vec3(smoothstep(.55, .92, c.r) * smoothstep(.22, .52, c.r - c.b), smoothstep(.42, .85, (c.g + c.b) * .5) * smoothstep(.14, .40, c.b - c.r), smoothstep(.42, .80, c.b) * smoothstep(.14, .36, min(c.r, c.b) - c.g)); }
void main(){
  vec2 d = vec2(0.); float add = 0., cover = 0., lit = 1.; vec4 over = vec4(0.);
  for (int i = 0; i < ${MAX}; i++) {
    int k = int(par[i].x); if (k == 0) break;
    vec2 q = (uv - box[i].xy) / box[i].zw; float a = par[i].y, w = t * par[i].z + par[i].w, in1 = max(abs(q.x), abs(q.y));
    if (in1 > 1.) continue;
    if (k == 1) d.y += a * (sin(w) + 1.4 * hit);                                                       // stands free in the air: moves whole
    else if (k == 2) d.y += a * (sin(w) + 1.2 * hit) * smoothstep(1., .55, length(q));                 // hangs inside something: only its middle moves
    else if (k == 3) { float s = smoothstep(-1., 1., q.y) * smoothstep(1., .8, abs(q.x)); d.x += a * s * (sin(w - q.y * 2.4) + .4 * sin(w * 1.7 - q.y * 4.)) * (1. + hit); }
    else if (k == 4) { if (length(q) < 1. && !(q.y > 0. && abs(q.x) < a) && length(q) > .16) d += (rot(q, w) - q) * box[i].zw; } // a: half the post that stands before the wheel
    else if (k == 5) { float r = length(q); vec2 z = rot(q * (1. - .06 * sin(r * 9. - t * 1.6)), turn * par[i].z); over = textureLod(map, box[i].xy + z * box[i].zw, lod); cover = smoothstep(.99, .88, r); lit *= 1. - .75 * cover; add += cover * hit * .22; }
    else if (k == 6) { float s = shine(textureLod(map, uv, 1.).rgb).y * smoothstep(1., .8, in1), m = n(vec2(uv.x * 60., uv.y * 22. - t * par[i].z)); d += a * s * vec2(m - .5, (m - .5) * 1.6); add += s * (n(vec2(uv.x * 90., uv.y * 16. - t * par[i].z * 1.5)) - .45) * .9; }
    else if (k == 7) { float s = smoothstep(1., .6, length(q)), u = n(vec2(uv.x * 26., uv.y * 20. + t * par[i].z)), v = n(vec2(uv.x * 50. + 9., uv.y * 34. + t * par[i].z * 1.7)); d += a * s * vec2((u - .5) * .8, u + v - .8) * (1. + hit); add += s * (u - .45) * .8 * shine(textureLod(map, uv, 2.).rgb).x + s * hit * .25; }
    else if (k == 8) { vec2 z = vec2(q.x, q.y + 1.) * box[i].zw * vec2(1., ar); z = rot(z, a * hit * sin(w)) / vec2(1., ar); d += z - vec2(q.x, q.y + 1.) * box[i].zw; }
  }
  vec4 c = textureLod(map, uv + d, lod); c = mix(c, over, cover);
  vec3 s = shine(c.rgb / max(c.a, .01)); float fl = n(vec2(uv.x * 5. + t * 1.9, uv.y * 5. - t * 1.3)) + .5 * n(vec2(uv.x * 11. - t * 4.7, t * 3.1)) - .72;
  float cool = sin(t * 1.6 + uv.x * 7. + uv.y * 4.);
  c.rgb *= 1. + add + s.x * (.42 * fl + .30 * hit) + (s.y + s.z) * (.13 * cool + .45 * hit) * lit;
  o = vec4(min(c.rgb, vec3(c.a)), c.a);
}`;

interface GL { g: WebGL2RenderingContext; cv: HTMLCanvasElement; u: Record<string, WebGLUniformLocation | null> }
let G: GL | null = null, users = 0, retryAt = 0;
function gl(): GL {
  if (G && !G.g.isContextLost()) return G;
  if (performance.now() < retryAt) throw new Error('webgl is resting'); // one new try every two seconds, not one for each building and frame
  retryAt = performance.now() + 2000; const made = start(); retryAt = 0; return G = made;
}
function start(): GL {
  const cv = document.createElement('canvas'), g = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); if (!g) throw new Error('no webgl2');
  if (g.isContextLost()) throw new Error('context lost'); try {
  const mk = (type: number, src: string) => { const s = g.createShader(type)!; g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(s) ?? 'shader'); return s; };
  const p = g.createProgram()!; g.attachShader(p, mk(g.VERTEX_SHADER, VERT)); g.attachShader(p, mk(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(p); g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const at = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
  g.enable(g.SCISSOR_TEST); g.clearColor(0, 0, 0, 0);
  const u: GL['u'] = {}; for (const k of ['map', 't', 'hit', 'turn', 'ar', 'lod', 'box', 'par']) u[k] = g.getUniformLocation(p, k);
  return { g, cv, u };
  } catch (e) { g.getExtension('WEBGL_lose_context')?.loseContext(); throw e; }
}

// ---------- light and smoke, drawn once each ----------
const dots = new Map<string, HTMLCanvasElement>();
function dot(c: string, stops: [number, number][]) {
  let cv = dots.get(c); if (cv) return cv; cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, a] of stops) gr.addColorStop(at, `rgba(${c},${a})`); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); dots.set(c, cv); return cv;
}
const TINT: Record<string, string> = { fire: '255,138,46', cyan: '64,222,255', violet: '168,96,255', gold: '255,206,120' };
const light = (c: string) => dot(TINT[c], [[0, 0.9], [0.18, 0.5], [0.45, 0.16], [0.75, 0.04], [1, 0]]);
const puff = () => dot('126,128,146', [[0, 0.5], [0.4, 0.34], [0.75, 0.1], [1, 0]]);
const sm = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const load = async (src: string) => { const i = new Image(); i.decoding = 'async'; i.src = src; await i.decode(); return i; };

// iOS can take the graphics memory away without a word: the picture is then missing and WebGL paints a solid black square.
// Every building has clear corners and a solid middle, so two points of the finished frame tell a good one from a bad one.
let eye: CanvasRenderingContext2D | null = null;
function sane(cv: HTMLCanvasElement) {
  if (!eye) { const c = document.createElement('canvas'); c.width = 3; c.height = 1; eye = c.getContext('2d', { willReadFrequently: true })!; }
  const W = cv.width, H = cv.height; eye.clearRect(0, 0, 3, 1); eye.drawImage(cv, 0, 0, 1, 1, 0, 0, 1, 1); eye.drawImage(cv, W - 1, H - 1, 1, 1, 1, 0, 1, 1); eye.drawImage(cv, W >> 1, H >> 1, 1, 1, 2, 0, 1, 1);
  const d = eye.getImageData(0, 0, 3, 1).data; return d[3] < 40 && d[7] < 40 && d[11] > 40;
}
let woke = 0; if (typeof document !== 'undefined') for (const e of ['visibilitychange', 'pageshow']) addEventListener(e, () => { woke = performance.now(); }, true);

/** src: the still that already stands there, so nothing is loaded twice */
export async function makePlaza(name: string, src = photoSrc(name)): Promise<Plaza> {
  const P = photo(name), [img, shard] = await Promise.all([load(src), P.orbit ? load('/img/v45/shards.webp?v=1').catch(() => null) : null]);
  gl(); users++;
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')!;
  const box = new Float32Array(MAX * 4), par = new Float32Array(MAX * 4); (P.fx ?? []).slice(0, MAX).forEach((f, i) => { box.set([f[1], f[2], f[3], f[4]], i * 4); par.set([KINDS.indexOf(f[0]), f[5], f[6], f[7] ?? 0], i * 4); });
  let tex: WebGLTexture | null = null, of: WebGL2RenderingContext | null = null;
  function texture(g: WebGL2RenderingContext) { // again after a lost context
    if (of === g && tex) return tex; of = g; tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tex); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return tex;
  }
  let looked = -1e9, bad = 0, rest = 0;
  let last = -1, turn = 0, cue = -1, called = false, hit = 0, lv = 1;
  /** seconds into the moment, or -1 */
  function moment(t: number) {
    const own = (t % LOOP) - BEAT;
    if (called) { called = false; if (hit < 0.05) cue = t; }
    if (cue >= 0) { const s = t - cue; if (s >= 0 && s < LASTS) return s; if (own < 0 || own > LASTS) cue = -1; return -1; } // a called moment stands in for the one it ran into
    return own >= 0 && own < LASTS ? own : -1;
  }
  interface Bit { k: string; x: number; y: number; vx: number; vy: number; age: number; life: number; s: number; r: number }
  const bits: Bit[] = []; const due = (P.emit ?? []).map(() => 0);
  function add(k: string, x: number, y: number, sp: number) {
    if (bits.length > 70) return; const r = Math.random;
    if (k === 'smoke') bits.push({ k, x, y, vx: 0.018 + r() * 0.012, vy: -0.05 - r() * 0.02, age: 0, life: 3.4 + r(), s: 0.035 + r() * 0.02, r: r() * 6 });
    else if (k === 'spray') bits.push({ k: 'cyan', x: x + (r() - 0.5) * sp, y, vx: (r() - 0.5) * 0.06, vy: -0.05 - r() * 0.05, age: 0, life: 0.5 + r() * 0.3, s: 0.008 + r() * 0.008, r: 0.22 });
    else bits.push({ k, x: x + (r() - 0.5) * sp, y: y + (r() - 0.5) * sp * 0.3, vx: (r() - 0.5) * 0.04, vy: k === 'fire' ? -0.12 - r() * 0.12 : -0.03 - r() * 0.03, age: 0, life: k === 'fire' ? 0.8 + r() * 0.7 : 2 + r() * 1.6, s: k === 'fire' ? 0.010 + r() * 0.008 : 0.012 + r() * 0.010, r: 0 });
  }
  function step(dt: number) {
    (P.emit ?? []).forEach(([k, x, y, n, sp], i) => { due[i] += dt * n * (1 + (k === 'smoke' ? 0.4 : 3) * hit); while (due[i] >= 1) { due[i]--; add(k, x, y * P.ar, sp ?? 0.03); } });
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.age += dt; if (b.age > b.life) { bits.splice(i, 1); continue; } b.x += b.vx * dt; b.y += b.vy * dt; if (b.k === 'fire') b.vx += (Math.random() - 0.5) * 0.3 * dt; if (b.r === 0.22) b.vy += 0.3 * dt; }
  }
  /** the Keep's moon shards, one for each level: the far half is drawn before the tower, the near half after it */
  function shards(t: number, near: boolean, W: number, H: number) {
    if (!shard || !P.orbit) return; const [ox, oy, rx, ry] = P.orbit, n = Math.min(10, lv), cell = shard.height;
    for (let i = 0; i < n; i++) {
      const a = t * 0.26 + i / n * Math.PI * 2, z = Math.sin(a); if (z > 0 !== near) continue;
      const big = (0.062 + 0.02 * Math.sin(i * 2.7 + 0.6)) * (1 + 0.16 * z) * W, x = (ox + Math.cos(a) * (rx + 0.02 * hit)) * W, y = (oy + z * ry + 0.03 * Math.sin(i * 2.4 + 1) + 0.006 * Math.sin(t + i)) * H;
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.3 * Math.sin(t * 0.4 + i * 2)); ctx.globalAlpha = 1; ctx.drawImage(shard, (i % 6) * cell, 0, cell, cell, -big / 2, -big / 2, big, big); ctx.restore();
    }
  }
  return {
    canvas, ready: true, level(n) { lv = Math.max(1, n); },
    size(cssW) { const d = Math.max(1.5, crisp(3)), w = Math.min(1600, Math.ceil(cssW * d / 60) * 60), h = Math.round(w * P.ar); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; return true; } return false; },
    answer() { called = true; }, busy: () => called || hit > 0.02,
    draw(t) {
      if (bad > 2 && looked < woke) bad = 2; // back from another tab: one more try
      if (bad > 3 || performance.now() < rest) return false; // the still photograph stands instead
      let c: GL; try { c = gl(); } catch { return false; } const { g, cv, u } = c, W = canvas.width, H = canvas.height; if (g.isContextLost()) return false;
      const dt = last < 0 || t < last || t - last > 0.5 ? 0 : t - last, first = last < 0; last = t;
      const m = moment(t); hit = m < 0 ? 0 : sm(0, 0.35, m) * (1 - sm(0.9, LASTS, m)); turn += dt * (1 + 2.5 * hit);
      if (first) for (let i = 0; i < 40; i++) step(0.1); step(dt);
      if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H); }
      g.viewport(0, 0, W, H); g.scissor(0, 0, W, H); g.clear(g.COLOR_BUFFER_BIT); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, texture(g));
      g.uniform1i(u.map, 0); g.uniform1f(u.t, t % 3600); g.uniform1f(u.hit, hit); g.uniform1f(u.turn, turn); g.uniform1f(u.ar, P.ar); g.uniform1f(u.lod, Math.max(0, Math.log2(img.naturalWidth / W) - 0.35)); g.uniform4fv(u.box, box); g.uniform4fv(u.par, par);
      g.drawArrays(g.TRIANGLES, 0, 3);
      // what is behind, the building, then light and smoke
      ctx.clearRect(0, 0, W, H); shards(t, false, W, H); ctx.drawImage(cv, 0, cv.height - H, W, H, 0, 0, W, H);
      { const now = performance.now(), fresh = now - woke < 3000; if (looked < woke || now - looked > (fresh ? 0 : 700)) { looked = now; if (sane(canvas)) { if (!fresh) bad = 0; } else {
        // a bad frame is never seen: clear it, forget the texture, the second time the whole context, and try again a little later
        ctx.clearRect(0, 0, W, H); if (tex && of && !of.isContextLost()) of.deleteTexture(tex); tex = of = null; if (++bad > 1 && G === c) { g.getExtension('WEBGL_lose_context')?.loseContext(); G = null; } rest = now + 600 * bad; return false; } } }
      shards(t, true, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const [x, y, r, col, a, more] of P.glow ?? []) { const R = r * W * (1 + 0.25 * hit), fl = col === 'fire' ? 0.86 + 0.14 * Math.sin(t * 9.1 + x * 9) * Math.sin(t * 5.3) : 0.92 + 0.08 * Math.sin(t * 1.7 + x * 9); ctx.globalAlpha = Math.min(1, (a + more * hit) * fl); ctx.drawImage(light(col), x * W - R, y * H - R, R * 2, R * 2); }
      for (const b of bits) if (b.k !== 'smoke') { const q = b.age / b.life, R = b.s * W; ctx.globalAlpha = Math.min(1, q * 8) * (1 - q) * 0.95; ctx.drawImage(light(b.k), b.x * W - R, b.y * W - R, R * 2, R * 2); }
      ctx.globalCompositeOperation = 'source-over';
      for (const b of bits) if (b.k === 'smoke') { const q = b.age / b.life, R = b.s * W * (0.6 + 1.9 * q); ctx.globalAlpha = Math.min(1, q * 6) * (1 - q) ** 1.4 * 0.62; ctx.drawImage(puff(), b.x * W - R, b.y * W - R, R * 2, R * 2); }
      ctx.globalAlpha = 1; return true;
    },
    dispose() { users--; canvas.width = canvas.height = 0; if (of && tex && !of.isContextLost()) of.deleteTexture(tex); tex = of = null; if (users <= 0 && G) { users = 0; G.g.getExtension('WEBGL_lose_context')?.loseContext(); G = null; } },
  };
}
