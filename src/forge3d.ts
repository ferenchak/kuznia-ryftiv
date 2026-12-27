// The Forge's living scene (v44): a photographed room in layers (art-src/forge44), in the picture's own pixels.
// The room's fire, melt and runes move in its shader; the smith is a puppet between the room and his anvil: his body,
// and an arm of three parts under the shoulder guard. The page drives it: the melt takes the colours of the ore in the
// crucible, a known mix lights the runes under it, and in the strike the player's own hammer blows land on the anvil.
// One renderer, kept while the Forge is open.
import { crisp, paceGuard } from './crisp';
import * as THREE from 'three';
import { FORGE_STILL, forgeView } from './forgeview';
import { smithAt } from './foes3d';

export interface ForgeStage {
  /** Puts the picture into `host` (the page redraws its HTML; the scene goes on). */
  attach(host: HTMLElement): void;
  /** The ore now in the crucible, as colours; `known`: they make something. */
  fill(cols: string[], known: boolean): void;
  /** Ore dropped into the bowl: a splash. */
  splash(col: string): void;
  /** Strike mode: the smith waits for the player's blows. */
  duel(on: boolean, piece?: { src: string; blade: boolean }): void;
  /** How high the hammer is held, 0..1. */
  lift(k: number): void;
  /** The hammer falls; score 0..100 sets the sparks. */
  /** down: called on the frame the hammer meets the steel */ strike(score: number, down?: () => void): void;
  /** Where a part stands, in percent of the host's box. */
  at(part: 'bowl' | 'anvil'): { x: number; y: number };
  dispose(): void;
}

const DIR = '/img/v44/forge/', url = (n: string) => `${DIR}${n}.webp?v=1`;
/** The room's size and the places in it, in picture pixels: the blow, the melt's middle; how long the player's hammer falls, in seconds. */
const W = 1536, H = 1024, HIT = [1240, 627] as const, BOWL = [333, 621] as const, FALL = 0.075;
/** Each part's box in the smith's sheet (printed by art-src/forge44/smith.py), and where the sheet lies in the room. */
const PART = { body: [25, 10, 725, 1235], guard: [25, 221, 181, 211], upper: [850, 279, 219, 341], fore: [841, 485, 158, 322], hand: [805, 755, 425, 234] } as const;
const AT = { x: 1100, y: 196, k: 0.48 }, SHOULDER = [1153, 356] as const;
/** The arm's joints in the sheet: shoulder, elbow, wrist. */
const J = { s: [985, 345], e: [920, 550], w: [945, 785] } as const;
const VIOLET = new THREE.Color(0x8f35ff);
/** Asks for the pictures early, so the first visit does not wait. */
export function warmForge() { void fetch(FORGE_STILL).catch(() => { /* asked for again when needed */ }); for (const n of ['room', 'anvil', ...Object.keys(PART)]) void fetch(url(n)).catch(() => { /* asked for again when needed */ }); }

const VERT = 'varying vec2 vU, vP; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }';
/** The light every layer shares: the glow of a blow, falling off from the anvil. */
const LIT = 'uniform float uFlash, uFire; vec3 lit(vec3 c, vec2 p){ float d = length((p - vec2(1240., 627.)) * vec2(1., .85)); return c * (1. + uFire * .10) + c * vec3(1., .56, .24) * uFlash * 3.4 * exp(-d * d / 52000.); }';
const ROOM = `varying vec2 vU, vP; uniform sampler2D map; uniform float uT, uLevel, uKnown, uShiver; uniform vec3 uHue; ${LIT}
  float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
  vec3 tex(vec2 p){ return texture2D(map, vec2(p.x / 1536., 1. - p.y / 1024.)).rgb; }
  /* inside an arch: middle x, half width, where it starts to close, its point */
  float arch(vec2 p, float cx, float w, float y1, float y0){ float u = clamp((y1 - p.y) / (y1 - y0), 0., 1.), h = w * (1. - u * u * .62 - u * .38); return smoothstep(0., 9., h - abs(p.x - cx)) * smoothstep(y0, y0 + 14., p.y) * smoothstep(636., 620., p.y); }
  void main(){ vec2 p = vP; vec3 c = tex(p);
    float a = max(arch(p, 768., 124., 500., 340.), max(arch(p, 456., 64., 520., 425.), arch(p, 1091., 62., 520., 425.)));
    if (a > 0.) { /* the fire climbs: the picture's own flames, carried up in two waves that take turns */
      float free = clamp(528. - p.y, 0., 90.), seed = floor(p.x / 300.) * .37, w1 = fract(uT * .85 + seed), w2 = fract(w1 + .5), sway = (noise(vec2(p.x * .018, p.y * .014 + uT * 2.6)) - .5) * free * .42;
      vec3 f1 = tex(p + vec2(sway, free * .62 * w1)), f2 = tex(p + vec2(-sway * .8, free * .62 * w2)); vec3 f = mix(f1, f2, abs(w1 * 2. - 1.));
      float lick = .82 + .42 * noise(vec2(p.x * .03, p.y * .02 + uT * 3.4)) ; c = mix(c, f * lick, a * smoothstep(0., 26., free)); c *= mix(1., .92 + .2 * noise(vec2(p.x * .01, uT * 4.)), a * step(p.y, 636.)); }
    vec2 b = (p - vec2(333., 622.)) / vec2(149., 18.); float r = length(b), m = smoothstep(1.02, .9, r);
    if (m > 0.) { float l = dot(c, vec3(.34, .33, .33)), q = noise(vec2(p.x * .03 + uT * .25, p.y * .16 - uT * .35)), wave = sin(r * 15. - uT * 13.) * uShiver * (1. - r);
      vec3 hot = uHue * (.42 + 1.5 * smoothstep(.42, .85, q) * uLevel + .55 * uLevel + wave * 1.4) + vec3(1., .95, .9) * pow(q, 7.) * 2.4 * uLevel; c = mix(c, c * .5 + hot * (.22 + .85 * uLevel) + l * .5, m * (.30 + .70 * uLevel)); }
    vec2 g = (p - vec2(333., 628.)) / vec2(230., 105.); c += uHue * uLevel * .20 * exp(-dot(g, g) * 2.2) * (.4 + dot(c, vec3(1.)));
    vec2 s = (p - vec2(334., 912.)) / vec2(300., 92.); float sr = length(s), band = smoothstep(.76, .82, sr) * smoothstep(1., .95, sr), carve = smoothstep(.10, .34, dot(c, vec3(.33)));
    c += uHue * uKnown * band * (.10 + 1.5 * carve) * (.8 + .2 * sin(uT * 3.));
    c = lit(c, p); vec2 e = min(p, vec2(1536., 1024.) - p); float al = smoothstep(0., 120., e.x) * smoothstep(0., 90., e.y); gl_FragColor = vec4(c, al); 
    #include <colorspace_fragment>
  }`;
const PARTF = `varying vec2 vU, vP; uniform sampler2D map; uniform vec3 uDim; ${LIT} void main(){ vec4 t = texture2D(map, vU); if (t.a < .01) discard; gl_FragColor = vec4(lit(t.rgb * uDim, vP), t.a); 
    #include <colorspace_fragment>
  }`;
// The piece under the hammer: its own picture laid flat, white hot at first and cooling blow by blow; without a picture, a hot bar.
const PIECE = `varying vec2 vU; uniform sampler2D map; uniform float uHeat, uFlash, uBar; void main(){
    if (uBar > .5) { // a drawn-out billet lying on the anvil: a bright top face, a darker front face, scale on it, a tapered end
      vec2 q = (vU - .5) * vec2(1., .30); float th = mix(.030, .016, smoothstep(.12, .37, q.x)), d = length(max(abs(q) - vec2(.36, th), 0.)) - .010, a = smoothstep(.007, 0., d);
      float scale = smoothstep(.55, 1., sin(q.x * 61. + sin(q.y * 190.) * 1.7) * sin(q.x * 23. + 1.3)) * (.75 - .5 * uHeat), core = 1. - smoothstep(.05, .38, abs(q.x + .04)), top = smoothstep(-.006, .002, q.y - th * .05);
      vec3 front = mix(vec3(.62, .09, .01), vec3(1., .40, .07), core * (.5 + .5 * uHeat)), face = mix(vec3(1., .34, .05), vec3(1., .90, .62), core * (.45 + .55 * uHeat)), c = mix(front, face, top) * (1. - .5 * scale);
      c += vec3(1., .85, .5) * exp(-abs(q.y - th * .05) * 300.) * .25; float g = exp(-max(d, 0.) * 22.) * .5; gl_FragColor = vec4(mix(vec3(1., .38, .08) * g, c, a), max(a, g * .75)); }
    else { vec4 t = texture2D(map, vU); if (t.a < .04) discard; float l = dot(t.rgb, vec3(.3, .59, .11)); vec3 hot = mix(vec3(.75, .10, .01), vec3(1., .42, .06), smoothstep(.0, .22, l)); hot = mix(hot, vec3(1., .86, .5), smoothstep(.18, .7, l)); gl_FragColor = vec4(mix(t.rgb, hot * (1.05 + .3 * uHeat), clamp(uHeat * 1.25, 0., 1.)) + vec3(1., .8, .5) * uFlash * .7, t.a); }
    #include <colorspace_fragment>
  }`;

export async function forgeStage(first: HTMLElement): Promise<ForgeStage | null> {
  const tl = new THREE.TextureLoader(), names = ['room', 'anvil', ...Object.keys(PART)];
  // the pictures first: a renderer made for nothing would hold one of the browser's few WebGL contexts
  const tex = await Promise.all(names.map(n => tl.loadAsync(url(n)))).catch(() => null); if (!tex) return null;
  let gl: THREE.WebGLRenderer;
  try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power', premultipliedAlpha: false }); } catch { tex.forEach(t => t.dispose()); return null; }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, el = gl.domElement; el.className = 'fg-canvas'; el.setAttribute('aria-hidden', 'true'); gl.setClearColor(0, 0); gl.sortObjects = true;
  const T = Object.fromEntries(names.map((n, i) => { const t = tex[i]; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return [n, t]; })) as Record<string, THREE.Texture>;
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, W, 0, H, -10, 10); // y runs down, as in the picture
  const both = THREE.DoubleSide, uT = { value: 0 }, uFlash = { value: 0 }, uFire = { value: 0 }, L = { uFlash, uFire };
  const R = { map: { value: T.room }, uT, uLevel: { value: 0 }, uKnown: { value: 0 }, uShiver: { value: 0 }, uHue: { value: VIOLET.clone() }, ...L };
  const mats: THREE.Material[] = [], geos: THREE.BufferGeometry[] = [];
  const quad = (x: number, y: number, w: number, h: number, m: THREE.Material, order: number) => { const g = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); const q = new THREE.Mesh(g, m); q.position.set(x, y, 0); q.scale.set(w, h, 1); q.renderOrder = order; q.frustumCulled = false; geos.push(g); if (!mats.includes(m)) mats.push(m); return q; };
  const shader = (frag: string, uniforms: Record<string, THREE.IUniform>, add = false) => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: both, uniforms, vertexShader: VERT, fragmentShader: frag, ...(add ? { blending: THREE.AdditiveBlending } : {}) });
  scene.add(quad(0, 0, W, H, shader(ROOM, R), 0));
  const DIM = { value: new THREE.Color(0.86, 0.84, 0.9) }, skin = (n: string) => shader(PARTF, { map: { value: T[n] }, uDim: DIM, ...L });
  // a part of the smith: a group at its joint, holding the part's picture around it
  const part = (n: keyof typeof PART, pivot: readonly [number, number] | readonly number[], order: number) => { const g = new THREE.Group(), [x, y, w, h] = PART[n], k = AT.k; g.add(quad((x - pivot[0]) * k, (y - pivot[1]) * k, w * k, h * k, skin(n), order)); scene.add(g); return g; };
  const FOOT = [390, 1100] as const, torso = part('body', FOOT, 1), guard = part('guard', FOOT, 9), upper = part('upper', J.s, 6), fore = part('fore', J.e, 7), hand = part('hand', J.w, 8), home = [AT.x + FOOT[0] * AT.k, AT.y + FOOT[1] * AT.k] as const;
  const top = quad(1100, 612, 400, 404, shader(PARTF, { map: { value: T.anvil }, uDim: { value: new THREE.Color(1, 1, 1) }, ...L }), 3); scene.add(top);
  const PU = { map: { value: null as THREE.Texture | null }, uHeat: { value: 1 }, uFlash: { value: 0 }, uBar: { value: 1 } }, piece = new THREE.Group(), slab = quad(-0.5, -0.5, 1, 1, shader(PIECE, PU), 4); piece.add(slab); scene.add(piece);
  let heat = 1, heatTo = 1, blows = 0, focus = 0;

  // ---------- sparks: short bright strokes along their own flight ----------
  const MAX = 150, sp = Array.from({ length: MAX }, () => ({ t: 9, life: 1, x: 0, y: 0, vx: 0, vy: 0, s: 1, c: new THREE.Color() })), pg = new THREE.BufferGeometry(), pos = new Float32Array(MAX * 12), col = new Float32Array(MAX * 12), idx: number[] = []; for (let i = 0; i < MAX; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); pg.setIndex(idx); const pm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, side: both }), sparks = new THREE.Mesh(pg, pm); sparks.renderOrder = 12; sparks.frustumCulled = false; scene.add(sparks); geos.push(pg); mats.push(pm);
  let next = 0; const EMBER = new THREE.Color(0xffa84a), WHITE = new THREE.Color(0xfff0c8);
  const spray = (x: number, y: number, n: number, v: number, c: THREE.Color, up = 1, wide = 1) => { if (still) return; for (let i = 0; i < n; i++) { const q = sp[next++ % MAX], a = -Math.PI * (0.5 + (Math.random() - 0.5) * 0.95 * wide), s = v * (0.25 + Math.random() * 0.75); Object.assign(q, { t: 0, life: 0.3 + Math.random() * 0.55, x: x + (Math.random() - 0.5) * 26, y, vx: Math.cos(a) * s * 1.25, vy: Math.sin(a) * s * up, s: 0.7 + Math.random() }); q.c.copy(c).lerp(WHITE, Math.random() * 0.6); } };

  // ---------- the arm ----------
  // h 0: the hammer lies on the steel; 1: held high. The forearm swings up towards the viewer, so its picture shortens on the way.
  const LU = Math.hypot(J.e[0] - J.s[0], J.e[1] - J.s[1]) * AT.k, LF = Math.hypot(J.w[0] - J.e[0], J.w[1] - J.e[1]) * AT.k, UA = Math.atan2(J.e[1] - J.s[1], J.e[0] - J.s[0]), FA = Math.atan2(J.w[1] - J.e[1], J.w[0] - J.e[0]);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t, ease = (t: number) => t * t * (3 - 2 * t);
  const pose = (h: number, lean: number) => {
    const dy = -lean * 9, tilt = lean * 0.012; for (const g of [torso, guard]) { g.position.set(home[0], home[1] + dy * 0.4, 0); g.rotation.z = -tilt; g.scale.set(1, 1 + lean * 0.012, 1); }
    const sx = SHOULDER[0] - lean * 4, sy = SHOULDER[1] + dy, a = mix(0.80, 1.62, ease(h)), ex = sx - Math.sin(a) * LU, ey = sy + Math.cos(a) * LU, th = ease(h) * 2.75, fx = mix(48, 14, h) + Math.sin(th) * 10, fy = Math.cos(th) * 103, wx = ex + fx, wy = ey + fy, len = Math.hypot(fx, fy) / LF;
    upper.position.set(sx, sy, 0); upper.rotation.z = Math.atan2(ey - sy, ex - sx) - UA; fore.position.set(ex, ey, 0); fore.rotation.z = Math.atan2(fy, fx) - FA;
    // the shortening runs along the forearm, which stands almost upright in its picture
    fore.scale.set(mix(1.08, 1, Math.abs(Math.cos(th))), Math.max(0.42, len), 1); hand.position.set(wx, wy, 0); hand.rotation.z = -mix(0, 1.72, Math.pow(h, 0.8)); const near = 1 + 0.13 * Math.sin(th); hand.scale.set(near, near, 1);
  };

  // ---------- state ----------
  let host = first, level = 0, want = 0, known = false, shiver = 0, knownT = 0, duelOn = false, lift = 0.15, hammer = 0.15, blow = 9, shake = 0, stop = 0, beat = -1, from = 0, due = 0, met: (() => void) | undefined, dead = false, raf = 0, last = 0, time = 0, off = 0, flash = 0, turn = 0;
  const hueTo = VIOLET.clone(), tmp = new THREE.Color(), view = { x: 0, y: 0, w: W, h: H }, box = { ...view };
  const frameAt = (f: number) => { const w = mix(view.w, view.w * 0.66, f), h = mix(view.h, view.h * 0.66, f); box.w = w; box.h = h; box.x = mix(view.x, HIT[0] - 20 - w / 2, f); box.y = mix(view.y, Math.max(214, 700 - h), f); };
  const fit = () => { const r = host.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return; const w = Math.round(r.width), h = Math.round(r.height); gl.setPixelRatio(crisp(3)); gl.setSize(w, h, false);
    const v = forgeView(w, h); view.x = v.x; view.y = v.y; view.w = v.w; view.h = v.h; frameAt(focus); };
  const ro = new ResizeObserver(fit), pace = paceGuard(fit);
  const land = (score: number) => { const good = score >= 80; if (!still) { shake = good ? 1 : 0.45; stop = good ? 0.06 : 0; } flash = good ? 1 : 0.6; spray(HIT[0], HIT[1] - 4, good ? 54 : score >= 50 ? 26 : 10, good ? 760 : 480, EMBER, 1); };
  function frame(now: number) {
    if (dead) return; pace(); raf = requestAnimationFrame(frame);
    if (!el.isConnected) { off += 1; if (off > 90) api.dispose(); return; } off = 0; if (document.hidden) return;
    let dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (stop > 0) { stop -= dt; dt = 0; } if (!still) time += dt; uT.value = time;
    const k = 1 - Math.exp(-dt * 7); level += (want - level) * k; R.uHue.value.lerp(hueTo, k); shiver = Math.max(0, shiver - dt * 1.5); knownT += ((known ? 1 : 0) - knownT) * k; blow += dt; shake = Math.max(0, shake - dt * 5); flash *= Math.exp(-dt * 7);
    R.uLevel.value = level; R.uKnown.value = knownT; R.uShiver.value = shiver; uFire.value = still ? 0 : Math.sin(time * 9) * 0.6 + Math.sin(time * 23) * 0.4; uFlash.value = flash;
    if (blow > FALL + 0.16) hammer += ((duelOn ? lift : 0) - hammer) * (1 - Math.exp(-dt * 12));
    if (due && blow >= FALL) { const score = due; due = 0; met?.(); met = undefined; hammer = 0; heatTo = [0.62, 0.3, 0][Math.min(2, blows++)]; PU.uFlash.value = score >= 80 ? 0.9 : 0.35; land(score); }
    // in the duel the hammer falls from where the player let it go, springs off the steel, and goes back up at the player's pace
    let h = 0; if (duelOn) { const s = blow - FALL; h = 0.74 * (s < 0 ? from * (1 - Math.pow(blow / FALL, 2.2)) : Math.max(hammer, 0.17 * Math.exp(-s * 6) * Math.abs(Math.sin(s * 15)))); }
    else { const b = smithAt(time); h = b.up * 0.74; turn = b.turn; if (b.n !== beat) { if (beat >= 0 && !still) { flash = 0.55; spray(HIT[0], HIT[1] - 4, 18, 520, EMBER, 1); } beat = b.n; } }
    pose(h, h * 0.9 + (still ? 0 : 0.12 * Math.sin(time * 1.7)) - 0.35 * flash);
    heat += (heatTo - heat) * (1 - Math.exp(-dt * 5)); PU.uHeat.value = heat; PU.uFlash.value *= Math.exp(-dt * 10); const jump = duelOn && blow > FALL ? 9 * Math.exp(-(blow - FALL) * 9) * Math.abs(Math.sin((blow - FALL) * 26)) : 0;
    piece.position.set(HIT[0], HIT[1] + 3 - jump, 0); if (PU.uBar.value > 0.5) { slab.position.set(-75, -20, 0); slab.scale.set(150, 40, 1); piece.scale.set(1, 1 - 0.55 * Math.sin(Math.PI * Math.min(1, turn)), 1); }
    focus += ((duelOn ? 1 : 0) - focus) * (still ? 1 : 1 - Math.exp(-dt * 3.2)); frameAt(focus * focus * (3 - 2 * focus)); const sx = shake > 0 ? Math.sin(now * 0.09) * 5 * shake : 0, sy = shake > 0 ? Math.cos(now * 0.11) * 5 * shake : 0;
    cam.left = box.x + sx; cam.right = box.x + box.w + sx; cam.top = box.y + sy; cam.bottom = box.y + box.h + sy; cam.updateProjectionMatrix();
    for (let i = 0; i < MAX; i++) { const q = sp[i], o = i * 12; q.t += dt; const a = q.t < q.life ? 1 - q.t / q.life : 0; if (a > 0) { q.vy += 1500 * dt; q.x += q.vx * dt; q.y += q.vy * dt; } const v = Math.hypot(q.vx, q.vy) || 1, nx = -q.vy / v * 1.5 * q.s * (0.4 + a), ny = q.vx / v * 1.5 * q.s * (0.4 + a), bx = q.x - q.vx * 0.03, by = q.y - q.vy * 0.03;
      pos.set([q.x + nx, q.y + ny, 0, q.x - nx, q.y - ny, 0, bx + nx * 0.2, by + ny * 0.2, 0, bx - nx * 0.2, by - ny * 0.2, 0], o); for (let j = 0; j < 3; j++) { const c = [q.c.r, q.c.g, q.c.b][j] * a; col[o + j] = col[o + 3 + j] = c * 1.7; col[o + 6 + j] = col[o + 9 + j] = 0; } }
    pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
    if (level > 0.3 && !still && Math.random() < dt * (3 + 9 * knownT)) spray(BOWL[0] + (Math.random() - 0.5) * 200, BOWL[1], 1, 260, tmp.copy(R.uHue.value), 1, 0.4);
    gl.render(scene, cam);
  }
  const api: ForgeStage = {
    attach(h) { if (host !== h) { ro.unobserve(host); host = h; } h.prepend(el); ro.observe(h); fit(); },
    fill(cols, kn) { want = cols.length / 4; known = kn; if (cols.length) { hueTo.setRGB(0, 0, 0); for (const c of cols) hueTo.add(tmp.set(c)); hueTo.multiplyScalar(1 / cols.length); const h = { h: 0, s: 0, l: 0 }; hueTo.getHSL(h); hueTo.setHSL(h.h, Math.max(0.8, h.s), 0.5); } else hueTo.copy(VIOLET); },
    splash(c) { shiver = 1; spray(BOWL[0], BOWL[1], 18, 430, tmp.set(c), 1.2, 0.6); },
    duel(on, pc) { PU.uBar.value = on && pc ? PU.uBar.value : 1; if (on) { blows = 0; heat = heatTo = 1; if (pc) tl.load(pc.src, t => { if (dead || !duelOn) { t.dispose(); return; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; PU.map.value?.dispose(); PU.map.value = t; PU.uBar.value = 0; piece.scale.set(1, 0.42, 1); slab.position.set(-66, -72, 0); slab.scale.set(132, 132, 1); }); } else { heat = heatTo = 1; }
      duelOn = on; blow = 9; lift = on ? 0.55 : 0.15; },
    lift(q) { lift = q; },
    strike(score, down) { met = down; from = Math.max(0.45, hammer); blow = 0; due = Math.max(1, score); },
    at(part) { const [x, y] = part === 'bowl' ? BOWL : HIT; return { x: (x - box.x) / box.w * 100, y: (y - box.y) / box.h * 100 }; },
    dispose() { if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect(); geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); tex.forEach(t => t.dispose()); PU.map.value?.dispose(); gl.dispose(); gl.forceContextLoss(); el.remove(); gone(); },
  };
  let gone = () => {}; (api as ForgeStage & { onGone?: (f: () => void) => void }).onGone = f => { gone = f; };
  // The pictures go to the graphics card one a frame: all nine in the first drawing froze a slow phone for more than half a second.
  try { for (const t of tex) { await new Promise<void>(r => { const late = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(late); r(); }); }); gl.initTexture(t); } } catch { api.dispose(); return null; }
  api.attach(first); raf = requestAnimationFrame(frame); return api;
}
