// v30 live plazas: a Town building as a small animated 3D model on its own round plaza, seen from the key art's angle.
// Models are made in Blender (art-src/plaza) and painted in the key art's manner: the atlas already holds the flat tones,
// ink creases and the one sun, so nothing here lights the stone. This file adds only what moves: the fire's light, glowing
// metal, streams, sparks, smoke, and an ink outline (an inverted hull) that stays the same width at any zoom.
// One WebGL renderer draws every plaza in turn and copies each picture to that plaza's own 2D canvas, so more plazas do
// not mean more WebGL contexts. The loop is 12 s; every event in it is timed by the frame numbers in the model's json.
import { crisp } from './crisp';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/** What a plaza's canvas shows, in model units: its disc is 10 wide and its centre sits `up` below the picture's top edge.
 *  A model with another frame says so in its json. */
const VIEW = { w: 11.4, h: 11.4, up: 7.9, disc: 10 };
const EL = THREE.MathUtils.degToRad(38);
type V3 = [number, number, number];
/** A building that needs no code of its own: its json says what turns, sways, bobs, shines and smokes. Every motion makes a whole
 *  number of cycles in the 12 s loop, so the loop has no seam. `on` = [in0, in1, out0, out1] frames: it acts only in that span. */
interface Move { n: string; t: 'spin' | 'swing' | 'bob' | 'cloth' | 'rise' | 'grow' | 'slide'; ax?: 'x' | 'y' | 'z'; /** a direction instead of an axis */ d?: V3; a?: number; c?: number; p?: number; on?: number[] }
interface Lamp { p: V3; c: V3; w: number; /** flicker, 0-1 */ fl?: number; /** added in the moment */ hit?: number }
interface Emit { p: V3; k: 'smoke' | 'ember' | 'mote'; r: number; on?: number[] }
interface Track { kind?: 'keep' | 'bld'; move?: Move[]; lamps?: Lamp[]; emit?: Emit[]; /** the building's one moment: rises over frames 0-1, falls over 2-3 */ beat?: number[]; /** radius of the contact shadow */ shade?: number; view?: typeof VIEW; heart?: V3; core?: V3; orbit?: [number, number]; frames: number; fps: number; mouth: V3; spout: V3; pour: V3; flue: V3; hood: V3; anvil: V3; pump: number[]; billet: V3[]; hits: number[] }
export interface Plaza { canvas: HTMLCanvasElement; ready: boolean; /** false when the picture could not be drawn (the GL context is lost) */ draw(t: number): boolean; /** true when the canvas was resized, and so cleared */ size(cssW: number): boolean; /** the building's level: the Keep holds one moon shard in orbit for each. `grow`: how much larger than the arena's own scale it is drawn */ level(n: number, grow?: number): void; /** plays the building's moment now, unless it is already on */ answer(): void; /** its moment is on */ busy(): boolean; dispose(): void; tris(): number }

const b2t = (v: V3) => new THREE.Vector3(v[0], v[2], -v[1]); // Blender is Z up
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const NOISE = `
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 heat(float t){ // metal by temperature, in flat steps like the painting's lamps
  vec3 c = mix(vec3(.17,.12,.14), vec3(.52,.13,.07), smoothstep(.12,.34,t));
  c = mix(c, vec3(.95,.36,.07), smoothstep(.36,.56,t)); c = mix(c, vec3(1.,.66,.18), smoothstep(.58,.76,t)); return mix(c, vec3(1.,.93,.68), smoothstep(.80,.98,t)); }`;
const VERT = `
#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>
uniform float ink; varying vec2 vUv; varying vec3 vP, vN, vL; varying float vS;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  vUv = uv; vL = transformed; vS = 0.;
  #ifdef USE_SKINNING
  vS = 1.;
  #endif
  vec4 w = modelMatrix * vec4(transformed, 1.); vN = normalize(mat3(modelMatrix) * objectNormal);
  w.xyz += vN * ink; vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const HEAD = `precision highp float; varying vec2 vUv; varying vec3 vP, vN, vL; varying float vS; uniform float t;\n${NOISE}\n`;
const PAINT = `${HEAD}
uniform sampler2D map; uniform vec4 lp[4]; uniform vec3 lc[4];
void main(){
  vec3 a = texture2D(map, vUv).rgb, c = a, n = normalize(vN);
  float brk = (n3(vP * 5.) - .5) * .16;                       // the light's edge is a brush edge
  for (int i = 0; i < 4; i++) {
    vec3 d = lp[i].xyz - vP; float r = length(d), l = max(0., dot(n, d / r) * .75 + .25) / (1. + r * r * .55) * lp[i].w + brk * .5;
    float b = smoothstep(.10, .16, l) * .30 + smoothstep(.28, .34, l) * .34 + smoothstep(.62, .70, l) * .45;
    c += (a * 1.25 + .035) * lc[i] * b;
  }
  float up = dot(n, vec3(0., .616, .788)), rim = smoothstep(.52, .40, up) * smoothstep(-.35, .25, n.y) * vS;   // the smith keeps a cool lit edge against the fire
  gl_FragColor = vec4(c + (a * .9 + .10) * vec3(.42, .86, .95) * rim * .75, 1.);
}`;
const GLOW: Record<string, string> = {
  fire: `uniform float pump; uniform vec3 mouth;
void main(){ vec2 q = vec2(vP.x - mouth.x, vP.y - mouth.y + .62); float s = 1. + pump * .5;
  float f = n3(vec3(q.x * 3.2, q.y * 2.1 - t * 2.6 * s, t * .9)) * .65 + n3(vec3(q.x * 7., q.y * 4.6 - t * 4.6 * s, 3. + t)) * .35;
  float k = f + .60 + pump * .16 - q.y * .62 - q.x * q.x * .30;
  vec3 c = vec3(.30,.07,.05); c = mix(c, vec3(.74,.21,.05), smoothstep(.30,.36,k)); c = mix(c, vec3(.98,.47,.08), smoothstep(.50,.56,k));
  c = mix(c, vec3(1.,.74,.24), smoothstep(.72,.78,k)); c = mix(c, vec3(1.,.95,.72), smoothstep(.96,1.02,k)); gl_FragColor = vec4(c, 1.); }`,
  coal: `uniform float pump; void main(){ float k = n3(vP * 6. + vec3(0., -t * .5, t * .3)) + pump * .22; float top = max(0., vN.y);
  vec3 c = mix(vec3(.16,.07,.07), vec3(.80,.22,.05), smoothstep(.36,.44,k)); c = mix(c, vec3(1.,.62,.16), smoothstep(.60,.68,k)); gl_FragColor = vec4(c * (.75 + .35 * top), 1.); }`,
  slots: `uniform float pump; void main(){ float k = n3(vec3(vP.xz * 4., t * 2.)) * .5 + pump * .4 + .25; gl_FragColor = vec4(mix(vec3(.85,.30,.06), vec3(1.,.78,.30), smoothstep(.35,.75,k)), 1.); }`,
  metal: `uniform float hot; void main(){ gl_FragColor = vec4(heat(hot * (.80 + .28 * n3(vP * 7. + vec3(0., t * 1.2, 0.)))), 1.); }`,
  crystal: `void main(){ float f = floor((dot(normalize(vN), normalize(vec3(-.5,.8,.6))) * .5 + .5) * 4.) / 4.; float b = .5 + .5 * sin(t * 1.3 + vP.x * 3.);
  vec3 c = mix(vec3(.06,.33,.42), vec3(.17,.83,.78), f); c = mix(c, vec3(.80,1.,.95), smoothstep(.74,.8,f)); gl_FragColor = vec4(c * (.82 + .22 * b), 1.); }`,
  // the Rift's heart, lit like the painted rift: white-hot inside, cyan facets, a violet edge
  heart: `uniform float strike; void main(){ vec3 n = normalize(vN); float f = dot(n, vec3(0., .616, .788)), l = dot(n, normalize(vec3(-.5,.8,.6)));
  float k = f * .72 + l * .28 + (n3(vL * 9. + vec3(0., -t * .8, 0.)) - .5) * .22 + .05 * sin(t * 2.0943951) + strike * .35;
  vec3 c = mix(vec3(.54,.36,1.), vec3(.13,.62,.72), smoothstep(.20,.28,k)); c = mix(c, vec3(.21,.84,.82), smoothstep(.44,.52,k)); c = mix(c, vec3(.85,1.,.98), smoothstep(.70,.80,k)); gl_FragColor = vec4(c, 1.); }`,
  rune: `void main(){ float a = atan(vP.z, vP.x) / 6.2832 + .5; float w = pow(.5 + .5 * cos(6.2832 * (a - t / 12.)), 5.); gl_FragColor = vec4(mix(vec3(.43,.26,.72), vec3(.80,.62,1.), w), 1.); }`,
  // rift power runs out of the kiln to each machine
  circuit: `uniform vec3 kiln; void main(){ float d = distance(vP.xz, kiln.xz); float w = pow(.5 + .5 * sin(d * 2.6 - t * 3.6651914), 4.); gl_FragColor = vec4(mix(vec3(.10,.44,.47), vec3(.62,1.,.95), w), 1.); }`,
  // lamplight behind leaded glass; it flares white-gold in the building's moment
  window: `uniform float strike; void main(){ float k = n3(vec3(vP.xz * .9, t * .8)) * .5 + n3(vP * 3.) * .5; vec3 c = mix(vec3(.80,.34,.10), vec3(1.,.72,.30), smoothstep(.30,.62,k)); gl_FragColor = vec4(mix(c, vec3(1.,.94,.70), strike * .7), 1.); }`,
  // the Raid Gate's portal: a slow whirl of the Rift that floods the arch in its moment
  portal: `uniform float strike; void main(){ vec2 q = vL.xy; float r = length(q * vec2(1., .86)), a = atan(q.y, q.x), w = a + 1.9 * log(r + .12);
  float s = n3(vec3(cos(w - t * .5235988) * 2.2, sin(w - t * .5235988) * 2.2, r * 1.1)), arm = .5 + .5 * sin(w * 3. - t * 1.5707963 + s * 2.4), hair = .5 + .5 * sin(w * 9. - t * 3.1415927 + s * 5.);
  float deep = 1. - smoothstep(.05, 2.1, r), k = deep * .66 + (arm - .5) * .42 * smoothstep(.1, .7, r) + (hair - .5) * .10 + strike * .20;
  vec3 c = mix(vec3(.05,.035,.13), vec3(.19,.11,.42), smoothstep(.08,.16,k)); c = mix(c, vec3(.33,.22,.70), smoothstep(.26,.33,k)); c = mix(c, vec3(.13,.50,.74), smoothstep(.44,.51,k)); c = mix(c, vec3(.25,.84,.88), smoothstep(.62,.68,k)); c = mix(c, vec3(.86,1.,.98), smoothstep(.84,.92,k));
  c += vec3(.30,.55,.75) * smoothstep(.93,.99,hair) * deep * .35; float rim = smoothstep(1.35, 1.86, length(vec2(q.x, max(0., q.y - .35)))); gl_FragColor = vec4(c * (1. - .45 * rim), 1.); }`,
  // Rift water: slow rings where it lies flat, broken streaks where it falls. Whole turns in the 12 s loop
  water: `uniform float strike; void main(){ float up = smoothstep(.6, .9, abs(normalize(vN).y)); float n = n3(vP * vec3(.8, 0., 1.2)) + .25 * n3(vP * vec3(2.2, 0., 3.2));
  float pool = .5 + .5 * sin(length((vP.xz - vec2(.9, 1.9)) * vec2(1., 1.5)) * 3.4 + n * 4. - t * 2.0943951); float fall = .5 + .5 * sin(vP.y * 5. + n3(vec3(vP.x * 9., 0., vP.z * 9.)) * 9. + t * 6.2831853);
  float k = mix(fall * .8 + .1, pool * .75, up) + strike * .22; vec3 c = mix(vec3(.07,.40,.45), vec3(.14,.62,.64), smoothstep(.22,.28,k)); c = mix(c, vec3(.26,.82,.80), smoothstep(.56,.62,k)); c = mix(c, vec3(.82,1.,.97), smoothstep(.84,.90,k)); gl_FragColor = vec4(c, 1.); }`,
  // the Shrine's flame: cyan at the root, pale at the heart, licking upwards
  spirit: `uniform float strike; void main(){ float f = dot(normalize(vN), vec3(0., .616, .788)); float a = atan(vL.z, vL.x + .001); float k = f * .62 + .20 * sin(vL.y * 5. - t * 6.2831853 + a * 2.) + .10 * sin(vL.y * 9. - t * 9.424778) + .28 - vL.y * .06 + strike * .16;
  vec3 c = mix(vec3(.08,.38,.52), vec3(.14,.66,.72), smoothstep(.20,.27,k)); c = mix(c, vec3(.36,.92,.88), smoothstep(.46,.53,k)); c = mix(c, vec3(.88,1.,.98), smoothstep(.76,.84,k)); gl_FragColor = vec4(c, 1.); }`,
  // a curtain of violet light: the Relic Hall's door, and what lies under its lid
  veil: `uniform float strike; void main(){ float k = n3(vec3(vP.x * 1.7 + cos(t * .5235988) * 1.2, vP.y * .7 + sin(t * .5235988) * 1.2, vP.z * 1.7)) + .10 * sin(t * 2.0943951 + vP.y * 2.) + strike * .30; vec3 c = mix(vec3(.20,.09,.42), vec3(.40,.20,.78), smoothstep(.36,.42,k)); c = mix(c, vec3(.60,.38,.98), smoothstep(.56,.62,k)); c = mix(c, vec3(.90,.80,1.), smoothstep(.80,.86,k)); gl_FragColor = vec4(c, 1.); }`,
  tech: `uniform float strike; void main(){ float b = .5 + .5 * sin(t * 2.0943951); gl_FragColor = vec4(mix(vec3(.17,.80,.77), vec3(.85,1.,.97), .25 * b + .75 * strike), 1.); }`,
};
const PV = `attribute vec4 col; attribute float sz; uniform float px; varying vec4 vC; void main(){ vC = col; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = sz * px; }`;
const PF_SPARK = `precision mediump float; varying vec4 vC; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .22, d) * vC.a; gl_FragColor = vec4(vC.rgb * a, a * .6); }`;
// smoke as the painting would do it: a flat puff with a lit side and a firm edge
const PF_PUFF = `precision mediump float; varying vec4 vC; void main(){ vec2 q = gl_PointCoord - .5; float d = length(q) + .035 * sin(atan(q.y, q.x) * 5. + vC.r * 40.); float a = smoothstep(.47, .42, d) * vC.a;
  float lit = smoothstep(.02, .10, -q.x - q.y * 1.1 - .04); gl_FragColor = vec4(vC.rgb * (1. + .28 * lit) * a, a); }`;

let R: THREE.WebGLRenderer | null = null, users = 0;
function renderer() {
  if (!R) { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); R.setClearColor(0, 0); R.outputColorSpace = THREE.LinearSRGBColorSpace; }
  return R;
}

export async function makePlaza(name: string): Promise<Plaza> {
  const base = `/models/plaza/${name}`, V = '?v=5', J = '?v=6';
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const [gltf, track, map] = await Promise.all([loader.loadAsync(`${base}.glb${V}`), fetch(`${base}.json${J}`).then(r => r.json() as Promise<Track>), new THREE.TextureLoader().loadAsync(`${base}.webp${V}`)]);
  map.flipY = false; map.colorSpace = THREE.NoColorSpace; map.anisotropy = 4; map.generateMipmaps = true;
  const keep = track.kind === 'keep', bld = track.kind === 'bld', view = track.view ?? VIEW, O: V3 = [0, 0, 0];
  const r = renderer();
  const scene = new THREE.Scene(), root = gltf.scene; scene.add(root);
  const cam = new THREE.OrthographicCamera(-view.w / 2, view.w / 2, view.up, view.up - view.h, 1, 60);
  cam.position.set(0, Math.sin(EL) * 30, Math.cos(EL) * 30); cam.lookAt(0, 0, 0);
  const mouth = b2t(track.mouth ?? O), spout = b2t(track.spout ?? O), pour = b2t(track.pour ?? O), flue = b2t(track.flue ?? O), hood = b2t(track.hood ?? O), anvil = b2t(track.anvil ?? O);
  const U = {
    t: { value: 0 }, map: { value: map }, ink: { value: 0 }, pump: { value: 0 }, strike: { value: 0 }, mouth: { value: mouth }, kiln: { value: mouth.clone().setY(0) },
    lp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, lc: { value: bld ? [0, 1, 2, 3].map(i => new THREE.Color(...(track.lamps?.[i]?.c ?? [0, 0, 0] as V3))) : keep ? [new THREE.Color(.42, .82, .86), new THREE.Color(.28, .80, .95), new THREE.Color(.50, .30, .95), new THREE.Color(.60, 1, .95)] : [new THREE.Color(1, .50, .16), new THREE.Color(1, .62, .24), new THREE.Color(1, .60, .20), new THREE.Color(1, .85, .55)] },
  };
  const mk = (frag: string, extra: Record<string, THREE.IUniform> = {}, side: THREE.Side = THREE.DoubleSide) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: { ...U, ...extra }, side });
  // the moon shards: the painted moon's grey-blue, so they do not read as holes against the dark roofs
  const moon = mk(PAINT.replace('c = a, n', 'c = a = mix(a, vec3(.50,.545,.65) * (.45 + 1.5 * dot(a, vec3(.35,.5,.15))), .8), n'), {}, THREE.FrontSide);
  const paint = mk(PAINT, {}, THREE.FrontSide), inkU = { value: .02 }, ink = mk(`${HEAD}void main(){ gl_FragColor = vec4(.075,.045,.085,1.); }`, { ink: inkU }, THREE.BackSide);
  const glows: Record<string, THREE.ShaderMaterial> = {}; for (const k of Object.keys(GLOW)) if (k !== 'metal') glows[k] = mk(HEAD + GLOW[k]);
  const hotU: Record<string, { value: number }> = {}; const metal = (id: string) => mk(HEAD + GLOW.metal, { hot: (hotU[id] = { value: 1 }) });
  const ingots: THREE.Mesh[] = []; let billet: THREE.Mesh | null = null, ladleM: THREE.Object3D | null = null, tap: THREE.Object3D | null = null, tris = 0;
  const hulls: THREE.Mesh[] = [];
  root.traverse(o => {
    const m = o as THREE.SkinnedMesh; if (!m.isMesh) return;
    m.frustumCulled = false; tris += (m.geometry.index?.count ?? 0) / 3;
    const mn = (m.material as THREE.Material).name;
    if (mn === 'atlas') { m.material = paint; hulls.push(m); }
    else if (mn.startsWith('ingot')) { m.material = metal(mn); ingots[+mn.slice(5)] = m; hulls.push(m); }
    else if (mn === 'billet') { m.material = metal('billet'); billet = m; hulls.push(m); }
    else if (mn === 'metal') { m.material = metal(m.name); if (m.name.includes('ladle')) ladleM = m; else tap = m; }
    else { m.material = glows[mn] ?? glows.tech; if (mn === 'crystal') hulls.push(m); }
  });
  for (const m of hulls) {
    const s = m as unknown as THREE.SkinnedMesh, h = s.isSkinnedMesh ? (new THREE.SkinnedMesh(m.geometry, ink) as unknown as THREE.Mesh) : new THREE.Mesh(m.geometry, ink);
    if (s.isSkinnedMesh) (h as unknown as THREE.SkinnedMesh).bind(s.skeleton, s.bindMatrix);
    h.position.copy(m.position); h.quaternion.copy(m.quaternion); h.scale.copy(m.scale); h.frustumCulled = false; h.morphTargetInfluences = m.morphTargetInfluences;
    // a child would double the parent's transform, so the hull hangs on the mesh with an identity one
    h.position.set(0, 0, 0); h.quaternion.identity(); h.scale.set(1, 1, 1); m.add(h);
  }
  const mixer = new THREE.AnimationMixer(root); for (const c of gltf.animations) mixer.clipAction(c).play();
  // contact shadows: the plaza on the ground, the smith on the floor
  const blob = (rad: number, a: number, inner: number) => { const m = new THREE.Mesh(new THREE.CircleGeometry(rad, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true,
    vertexShader: 'varying vec2 q; void main(){ q = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: `precision mediump float; varying vec2 q; void main(){ float a = ${a.toFixed(2)} * smoothstep(.5, ${inner.toFixed(2)}, length(q)); gl_FragColor = vec4(vec3(.05,.03,.06) * a, a); }` })); scene.add(m); return m; };
  const ground = bld ? blob(track.shade ?? 5.6, .75, .40) : keep ? blob(3.0, .82, .33) : blob(5.7, .75, .40); ground.position.set(.12, -.02, .16); ground.renderOrder = -1;
  const foot = blob(.62, .5, .12); foot.position.y = .212; foot.visible = !keep && !bld;
  const pelvis = root.getObjectByName('pelvis'), ladle = root.getObjectByName('ladle');
  // the two streams of metal
  const sm1 = metal('s1'), sm2 = metal('s2'), cyl = new THREE.CylinderGeometry(.045, .06, 1, 7).translate(0, -.5, 0);
  const s1 = new THREE.Mesh(cyl, sm1), s2 = new THREE.Mesh(cyl, sm2); scene.add(s1, s2); s1.visible = s2.visible = false; s1.frustumCulled = s2.frustumCulled = false;

  // ---------- particles ----------
  interface Pt { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; age: number; s: number; k: number }
  const cloud = (n: number, frag: string) => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), sz = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(col, 4)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
    const px = { value: 40 }, m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: frag, uniforms: { px }, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
    m.frustumCulled = false; scene.add(m); return { g, pos, col, sz, n, px };
  };
  const SP = cloud(330, PF_SPARK), PU = cloud(56, PF_PUFF); const sparks: Pt[] = [], puffs: Pt[] = [];
  // ---------- the Keep's moving parts ----------
  const LIGHT = 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const light = (g: THREE.BufferGeometry, frag: string) => { const k = { value: 0 }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: LIGHT, fragmentShader: `precision mediump float; varying vec2 q; uniform float k; ${frag}`, uniforms: { k }, transparent: true, depthWrite: false, premultipliedAlpha: true })); m.frustumCulled = false; scene.add(m); return { m, k }; };
  const K = keep ? (() => {
    const get = (n: string) => root.getObjectByName(n)!, few = (n: string, c: number) => Array.from({ length: c }, (_, i) => root.getObjectByName(`${n}${i}`)).filter((o): o is THREE.Object3D => !!o);
    const heart = get('heart'), core = get('core'), hs = heart.scale.x /* the packer keeps a scale on the node */, hy = heart.position.y, tall = (view.up - .15) / Math.cos(EL) - hy; // the beam fades out before the picture ends
    const beam = light(new THREE.PlaneGeometry(1.5, tall).translate(0, tall / 2, 0), 'void main(){ float x = abs(q.x - .5) * 2.; float a = (smoothstep(1., .1, x) * .45 + smoothstep(.26, .12, x) * .9) * (1. - smoothstep(.35, 1., q.y)) * k; gl_FragColor = vec4(mix(vec3(.17,.83,.78), vec3(.86,1.,.97), smoothstep(.4, .1, x)) * a, a * .35); }');
    beam.m.position.copy(heart.position);
    // the answer runs out over the arena's circuits, cyan on the left and violet on the right as they are painted
    const wave = light(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), 'void main(){ vec2 p = (q - .5) * 2.; float d = length(p), w = mix(.40, 1., k); float a = smoothstep(w - .16, w, d) * smoothstep(w + .025, w, d) * (1. - k) * step(.001, k) * .8; gl_FragColor = vec4(mix(vec3(.17,.83,.78), vec3(.61,.36,1.), smoothstep(-.15, .35, p.x)) * a, a * .15); }');
    wave.m.position.y = .03;
    const guards = ['L', 'R'].map(s => ({ o: get(`sentinel${s}`), spear: get(`spear${s}`), y: get(`spear${s}`).position.y }));
    let banner: THREE.Mesh | null = null; root.traverse(o => { if ((o as THREE.Mesh).morphTargetInfluences?.length === 2 && !banner) banner = o as THREE.Mesh; });
    const shards = few('shard', 10); shards.forEach((o, i) => { o.scale.multiplyScalar(1.45 + .45 * Math.sin(i * 2.7 + .6)); o.traverse(c => { if ((c as THREE.Mesh).material === paint) (c as THREE.Mesh).material = moon; }); });
    const rings = few('ring', 3); if (heart.position.y > 9) for (const o of rings) o.scale.multiplyScalar(.88); // the citadel's rings stay clear of the plots behind it
    for (const h of [heart, core]) h.traverse(c => { if ((c as THREE.Mesh).material === glows.crystal) (c as THREE.Mesh).material = glows.heart; });
    const halo = [heart, core].map((h, i) => { const l = light(new THREE.PlaneGeometry(i ? 2 : 3, i ? 2 : 3), 'void main(){ float d = length(q - .5) * 2.; float a = (pow(max(0., 1. - d), 2.2) * .8 + smoothstep(.42, .10, d) * .18) * k; gl_FragColor = vec4(mix(vec3(.45,.30,.95), vec3(.40,1.,.94), smoothstep(.75, .25, d)) * a, a * .25); }'); l.m.quaternion.copy(cam.quaternion); (l.m.material as THREE.Material).depthTest = i === 1; l.m.renderOrder = 3; l.m.position.copy(h.position); if (i) l.m.position.z += .55; return l; });
    return { heart, core, hs, hy, cy: core.position.y, beam, wave, halo, guards, rings, shards, banner: banner as THREE.Mesh | null, n: 1 };
  })() : null;
  const YAX = new THREE.Vector3(0, 1, 0), XAX = new THREE.Vector3(1, 0, 0), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), TILT = [.75, -.95, 1.05], PULSE = 252;
  // The moment has a clock of its own: a touch starts it early while the slow drift runs on, then the two meet again at rest.
  const ON = keep ? [204, 338] : (() => { const s = [track.beat, ...(track.move ?? []).map(m => m.on), ...(track.emit ?? []).map(e => e.on)].filter((o): o is number[] => !!o && !own(o)); return s.length ? [Math.min(...s.map(o => o[0])), Math.max(...s.map(o => o[3]))] : null; })();
  function own(on?: number[]) { return !!on && on[3] > track.frames; } // turns that run on to the loop's end are not part of the moment: they keep the loop's own time
  let cue = -1, called = false, now = 0;
  function clock(t: number) {
    const f = (t % dur) * track.fps; if (!ON) return (called = false, now = f);
    if (called) { called = false; if (cue < 0 ? f < ON[0] - 15 || f > ON[1] : (t - cue) * track.fps > ON[1] - ON[0]) cue = t; }
    if (cue >= 0 && t >= cue) { const g = ON[0] + (t - cue) * track.fps; if (g < ON[1]) return now = g; if (f >= ON[0] && f <= ON[1]) return now = ON[1]; }
    cue = -1; return now = f;
  }
  /** One moment in the loop: the rings swing level, the heart lifts, and at frame 252 the Rift answers. The rest is slow drift. */
  function poseKeep(t: number) {
    const k = K!, f = clock(t), turn = 2 * Math.PI * t / dur;
    const level = sm(204, 246, f) * (1 - sm(282, 338, f)), since = f - PULSE, flash = since >= 0 ? Math.exp(-since / 9) : sm(-5, 0, since); // it gathers for a sixth of a second, then fades
    U.t.value = t; U.strike.value = Math.max(flash, level * .25); U.pump.value = 0;
    k.rings.forEach((r, i) => { r.quaternion.setFromAxisAngle(YAX, turn * (i === 1 ? -1 : 1) + i * 2.1).multiply(q1.setFromAxisAngle(XAX, TILT[i] * (1 - level))).multiply(q2.setFromAxisAngle(YAX, turn * (i === 1 ? 2 : -1))); });
    k.heart.position.y = k.hy + .07 * Math.sin(turn * 3) + .16 * level; k.heart.rotation.y = turn * 2; k.heart.scale.setScalar(k.hs * (1 + .16 * flash + .04 * Math.sin(turn * 6)));
    k.core.position.y = k.cy + .03 * Math.sin(turn * 3 + 1); k.core.rotation.y = -turn;
    const [or, oy] = track.orbit!; // the shards share the orbit evenly, so any level looks balanced
    k.shards.forEach((s, i) => { s.visible = i < k.n; const a = turn * .5 + 2 * Math.PI * i / k.n, rad = or + .28 * flash + .10 * Math.sin(i * 1.9); s.position.set(Math.cos(a) * rad, oy + .26 * Math.sin(i * 2.4 + 1) + .08 * Math.sin(turn * 2 + i), Math.sin(a) * rad); s.rotation.set(i, turn + i * 2, .3 * Math.sin(turn + i)); });
    // the sentinels breathe, raise their halberds as the rings close and ground them on the pulse
    const lift = sm(222, 244, f) * (1 - sm(248, PULSE, f)), jolt = since >= 0 && since < 14 ? Math.exp(-since / 4) : 0;
    k.guards.forEach((g, i) => { g.spear.position.y = g.y + .17 * lift; g.o.scale.y = 1 + .012 * Math.sin(turn * 4 + i) - .03 * jolt; g.o.rotation.y = (i ? -1 : 1) * (.10 + .10 * Math.sin(turn + i * 2)) * (1 - level); });
    const m = k.banner?.morphTargetInfluences; if (m) { const w = turn * 5, amp = 1 + .8 * flash; m[0] = Math.cos(w) * amp; m[1] = -Math.sin(w) * amp; }
    k.beam.k.value = Math.max(flash, level * .10); k.beam.m.position.y = k.heart.position.y; k.beam.m.visible = k.beam.k.value > .01;
    k.halo[0].k.value = .52 + .06 * Math.sin(turn * 6) + .12 * level + .55 * flash; k.halo[1].k.value = .40 + .05 * Math.sin(turn * 6 + 1) + .3 * flash; k.halo[0].m.position.y = k.heart.position.y;
    k.wave.k.value = since > 0 && since < 34 ? sm(0, 34, since) * .999 : 0; k.wave.m.visible = k.wave.k.value > 0;
    const L = U.lp.value, br = .92 + .08 * Math.sin(t * 2.1);
    L[0].set(0, k.heart.position.y - .2, .35, .72 * br + .45 * level); L[1].set(0, k.cy + .1, .5, 1.15 * br); L[2].set(3.4, .5, 2.2, 1.1); L[3].set(0, k.heart.position.y + .2, 1.2, flash * 2.2);
    root.updateMatrixWorld(true); return f;
  }
  // ---------- a building told by its json ----------
  const B = bld ? (() => {
    const ax = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 0, -1), z: new THREE.Vector3(0, 1, 0) }; // Blender's axes
    const parts = (track.move ?? []).flatMap(m => { const o = root.getObjectByName(m.n); if (!o) return []; let morph: THREE.Mesh | null = null; o.traverse(c => { if ((c as THREE.Mesh).morphTargetInfluences?.length) morph ??= c as THREE.Mesh; }); return [{ m, o, q: o.quaternion.clone(), p: o.position.clone(), s: o.scale.clone(), ax: m.d ? b2t(m.d) : ax[m.ax ?? 'z'], morph: morph as THREE.Mesh | null }]; });
    for (const g of [glows.crystal]) root.traverse(c => { if ((c as THREE.Mesh).material === g) (c as THREE.Mesh).material = glows.heart; });
    return { parts, emit: (track.emit ?? []).map(e => ({ ...e, at: b2t(e.p), acc: 0 })), lamps: (track.lamps ?? []).map(l => ({ ...l, at: b2t(l.p) })) };
  })() : null;
  const span = (on: number[] | undefined, f: number) => on ? sm(on[0], on[1], f) * (1 - sm(on[2], on[3], f)) : 1;
  function poseBld(t: number) {
    const b = B!, f = clock(t), f1 = (t % dur) * track.fps, turn = 2 * Math.PI * t / dur, beat = track.beat ? span(track.beat, f) : 0;
    U.t.value = t; U.strike.value = beat; U.pump.value = beat;
    for (const { o, p, q, s } of b.parts) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); }
    for (const { m, o, ax, morph } of b.parts) { const k = span(m.on, own(m.on) ? f1 : f), w = turn * (m.c ?? 1) + (m.p ?? 0), a = m.a ?? 1;
      if (m.t === 'spin') o.quaternion.premultiply(q1.setFromAxisAngle(ax, m.on ? a * k : w));
      else if (m.t === 'swing') o.quaternion.premultiply(q1.setFromAxisAngle(ax, a * k * Math.sin(w)));
      else if (m.t === 'bob') o.position.addScaledVector(ax, a * k * Math.sin(w));
      else if (m.t === 'grow') { o.visible = k > .01; o.scale.multiplyScalar(Math.max(.01, k)); }
      else if (m.t === 'slide') { const u = (t / dur * (m.c ?? 1) + (m.p ?? 0)) % 1; o.position.addScaledVector(ax, a * u); o.scale.multiplyScalar(Math.max(.01, Math.min(1, u * 9, (1 - u) * 9))); } // rides along and starts again
      else if (m.t === 'rise') o.position.addScaledVector(ax, a * k);
      else if (morph?.morphTargetInfluences) { const j = morph.morphTargetInfluences; j[0] = Math.cos(w) * a * (1 + .6 * beat); j[1] = -Math.sin(w) * a * (1 + .6 * beat); } }
    b.lamps.forEach((l, i) => { if (i < 4) U.lp.value[i].set(l.at.x, l.at.y, l.at.z, l.w * (1 - (l.fl ?? 0) * (.5 + .5 * Math.sin(t * 11.3 + i * 2) * Math.sin(t * 7.1 + i))) + (l.hit ?? 0) * beat); });
    root.updateMatrixWorld(true); return f;
  }
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spark = (p: THREE.Vector3, sp: number, up: number, life: number, s: number, k: number) => { if (sparks.length > 108) return; const a = rnd() * 6.283, q = Math.sqrt(rnd()) * sp; sparks.push({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * q, vy: up * (.45 + rnd() * .75), vz: Math.sin(a) * q, life: life * (.6 + rnd() * .6), age: 0, s: s * (.7 + rnd() * .6), k }); };
  const puff = (p: THREE.Vector3, vx: number, vy: number, life: number, s: number, k: number) => { if (puffs.length >= PU.n) return; puffs.push({ x: p.x + (rnd() - .5) * .12, y: p.y, z: p.z + (rnd() - .5) * .12, vx: vx * (.8 + rnd() * .4), vy: vy * (.8 + rnd() * .4), vz: 0, life, age: 0, s, k }); };
  let acc = { smoke: 0, ember: 0, drip: 0, steam: 0 };
  function step(dt: number, f: number, pumpK: number) {
    const every = (k: keyof typeof acc, rate: number, fn: () => void) => { acc[k] += dt * rate; while (acc[k] >= 1) { acc[k]--; fn(); } };
    if (B) { for (const e of B.emit) { const k = span(e.on, f); if (k < .05) continue; e.acc += dt * e.r * k; while (e.acc >= 1) { e.acc--; if (e.k === 'smoke') puff(e.at, .5, .55, 3, .34, 0); else spark(e.at, e.k === 'mote' ? .55 : .35, e.k === 'mote' ? .8 : 1.2, 1.4, .055, e.k === 'mote' ? 2 : 1); } } } else
    if (keep) {     // motes of the Rift climb out of both hearts
      every('ember', 5, () => spark(rnd() < .55 ? K!.heart.position : K!.core.position, .55, .8, 1.5, .055, 2));
    } else {
    every('smoke', 2.6 + pumpK * 2.2, () => puff(flue, .55, .55, 3.2, .42, 0));
    every('ember', 2 + pumpK * 9, () => spark(new THREE.Vector3(mouth.x + (rnd() - .5) * .9, mouth.y - .2 + rnd() * .5, mouth.z + .1), .35, 1.25, 1.1, .06, 1));
    if (f > 66 && f < 142) every('drip', 14, () => spark(ladlePos, .7, 1.0, .4, .05, 0));
    if (f > 222 && f < 264) every('drip', 26, () => spark(pour, 1.0, 1.5, .5, .055, 0));
    if (f > 340 || f < 34) every('steam', 8, () => puff(hood, .06, 1.0, 1.5, .26, 1));
    }
    for (const L of [sparks, puffs]) for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.age += dt; if (p.age > p.life) { L.splice(i, 1); continue; }
      if (L === sparks) { p.vy -= (p.k ? -.35 : 8.5) * dt; if (!p.k && p.y < .24 && p.vy < 0) { p.vy *= -.42; p.vx *= .6; p.vz *= .6; p.y = .24; } } else { p.vx += (p.k ? .1 : .16) * dt; p.vy *= 1 - .25 * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
  }
  function upload() {
    let n = 0; for (const p of sparks) for (let j = 0; j < 3; j++) { if (n >= SP.n) break; const b = j * .016, q = p.age / p.life; SP.pos.set([p.x - p.vx * b, p.y - p.vy * b, p.z - p.vz * b], n * 3); const a = (1 - q) * (1 - j * .28);
      SP.col.set(p.k === 2 ? (q < .5 ? [.72, 1, .96, a] : [.30, .84, .86, a]) : q < .3 ? [1, .92, .62, a] : q < .65 ? [1, .66, .2, a] : [.9, .33, .08, a], n * 4); SP.sz[n] = p.s * (1 - .5 * q) * 1.7; n++; }
    SP.g.setDrawRange(0, n); let k = 0;
    for (const p of puffs) { const q = p.age / p.life, a = Math.min(1, q * 7) * (1 - sm(.45, 1, q)) * (p.k ? .62 : .60); PU.pos.set([p.x, p.y, p.z], k * 3); const v = (p.s * 97 % 1) * .02; PU.col.set(p.k ? [.62 + v, .66, .74, a] : [.29 + v + .10 * (1 - Math.min(1, q * 2)), .255, .30, a], k * 4); PU.sz[k] = p.s * (1 + q * (p.k ? 1.8 : 2.3)); k++; }
    PU.g.setDrawRange(0, k); for (const c of [SP, PU]) for (const a of ['position', 'col', 'sz']) c.g.getAttribute(a).needsUpdate = true;
  }

  // ---------- one frame ----------
  const canvas = document.createElement('canvas'); canvas.className = 't2p'; const ctx = canvas.getContext('2d')!;
  const F = track.frames, dur = F / track.fps, ladlePos = new THREE.Vector3(), lip = new THREE.Vector3(), bil = new THREE.Vector3(), v = new THREE.Vector3(); let last = -1;
  const lerpTrack = (a: V3[], f: number, out: THREE.Vector3) => { const x = f / 6, i = Math.floor(x) % (a.length - 1), k = x - Math.floor(x); return out.copy(b2t(a[i])).lerp(b2t(a[i + 1]), k); };
  const pumpAt = (f: number) => { const p = track.pump, x = f / 6, i = Math.floor(x) % (p.length - 1), k = x - Math.floor(x); return p[i] + (p[i + 1] - p[i]) * k; };
  const billetHeat = (f: number) => f < 160 ? .97 - .47 * (f / 160) : f < 205 ? .50 : f < 285 ? .50 + .50 * sm(205, 285, f) : 1 - .03 * ((f - 285) / 75);
  function pose(t: number) {
    if (K) return poseKeep(t); if (B) return poseBld(t);
    const f = (t % dur) * track.fps; mixer.setTime(t % dur); root.updateMatrixWorld(true);
    // the fire answers the bellows: bright while the boards close
    const pu = Math.max(0, Math.min(1, (pumpAt(Math.max(0, f - 3)) - pumpAt((f + 3) % F)) * 7 + .15));
    const since = Math.min(...track.hits.map(h => (f - h + F) % F)), work = f < 158, flash = work && since < 12 ? Math.exp(-since / 2.6) : 0;
    if (called) { called = false; cue = t; for (let i = 0; i < 30; i++) spark(new THREE.Vector3(mouth.x + (rnd() - .5) * .9, mouth.y - .1, mouth.z + .2), 1.5, 2.2, .9, .07, 0); }
    const gust = cue >= 0 && t >= cue ? Math.exp(-(t - cue) * 1.6) : 0; // a touch: the fire roars
    U.t.value = t; U.pump.value += (pu + gust * 1.1 - U.pump.value) * .35; U.strike.value = flash;
    const fl = .9 + .1 * Math.sin(t * 11.3) * Math.sin(t * 7.1), L = U.lp.value;
    L[0].set(mouth.x, mouth.y + .1, mouth.z + .75, (2.5 + U.pump.value * 1.5) * fl);
    lerpTrack(track.billet, f, bil); const bh = billetHeat(f); hotU.billet.value = bh; L[1].set(bil.x, bil.y + .22, bil.z + .1, bh * bh * .55);
    ladle!.getWorldPosition(ladlePos); ladlePos.y += .12;
    const fill = sm(62, 140, f) - sm(214, 262, f), pourK = sm(214, 220, f) * (1 - sm(258, 264, f)); ladleM!.visible = fill > .02;
    for (const k in hotU) if (k.includes('ladle')) hotU[k].value = 1;
    if (tap) { tap.visible = f > 46 && f < 160; for (const k in hotU) if (k.includes('tap')) hotU[k].value = .35 + .65 * (sm(44, 60, f) - sm(140, 170, f)); }
    // streams: the head falls first, and the tail leaves the lip before it lands
    const stream = (m: THREE.Mesh, top: THREE.Vector3, bot: number, a: number, b: number) => { const len = top.y - bot, h = sm(0, 1, Math.min(1, (f - a) / 7)), tl = Math.max(0, Math.min(1, (f - b) / 7)); m.visible = f > a && f < b + 7; m.position.set(top.x, top.y - len * tl * tl, top.z); m.scale.set(1 + .12 * Math.sin(t * 23), Math.max(.01, len * (h - tl * tl)), 1); };
    stream(s1, spout, ladlePos.y - .1, 58, 136);
    lip.set(.42, .2, 0); ladle!.localToWorld(lip); stream(s2, lip, pour.y - .1, 214, 258);
    const gp = pourK > .01 ? pour : ladlePos; L[2].set(gp.x, gp.y + .15, gp.z + .1, .45 * Math.max(fill, pourK));
    L[3].set(anvil.x, anvil.y + .35, anvil.z + .25, flash * 1.15);
    // moulds: 0 is being poured, then three spots cool in sight, the hood quenches the fifth, the last waits empty
    const T0 = [1, 1, .80, .58, .36, 0], T1 = [1, .80, .58, .36, .1, 0], q = f / F;
    ingots.forEach((m, i) => { const full = i === 0 ? sm(220, 264, f) : i < 4 ? 1 : i === 4 ? 1 - sm(20, 60, f) : 0; m.visible = full > .02; m.scale.y = m.userData.sy * Math.max(.02, full); hotU[`ingot${i}`].value = T0[i] + (T1[i] - T0[i]) * q; });
    if (pelvis) { pelvis.getWorldPosition(v); foot.position.x = v.x; foot.position.z = v.z; }
    return f;
  }
  ingots.forEach(m => { m.userData.sy = m.scale.y; });
  void billet;
  const hitDone = new Set<number>();
  users++; // only once nothing above can fail, so a broken model never pins the renderer
  const api: Plaza = {
    canvas, ready: true, tris: () => Math.round(tris), level(n, grow = 1) { if (K) { K.n = Math.max(1, Math.min(K.shards.length, n)); K.wave.m.scale.setScalar(1 / grow); } /* the wave stops at the arena's arches at any size */ },
    size(cssW) { /* in steps, so a pinch does not reallocate every event */ const d = Math.max(1.5, crisp(3)), w = Math.min(2160, Math.ceil(cssW * d / 120) * 120), h = Math.round(w * view.h / view.w); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; return true; } return false; },
    answer() { called = true; }, busy: () => called || !!ON && now >= ON[0] && now < ON[1],
    draw(t) {
      if (r.getContext().isContextLost()) return false;
      const jump = last < 0 || t < last || t - last > .5, dt = jump ? 0 : t - last;
      if (jump) { sparks.length = puffs.length = 0; hitDone.clear(); for (let q = 3; q > 0; q -= .1) step(.1, 200, .3); sparks.length = 0; }
      const f0 = last < 0 ? 0 : K ? now : (last % dur) * track.fps; last = t; const f = pose(t);
      if (K && !jump && f0 < PULSE && f >= PULSE) for (let i = 0; i < 34; i++) spark(K.heart.position, 2.2, 1.7, 1.1, .075, 2);
      for (const h of track.hits ?? []) { const crossed = f0 <= f ? h > f0 && h <= f : h > f0 || h <= f; if (!jump && crossed) for (let i = 0; i < 24; i++) spark(new THREE.Vector3(bil.x, anvil.y + .12, bil.z), 2.6, 3.1, .62, .075, 0); }
      step(dt, f, U.pump.value); upload();
      const W = canvas.width, H = canvas.height, px = W / view.w; inkU.value = Math.max(.016, 1.05 / px); SP.px.value = PU.px.value = px;
      r.setPixelRatio(1); const cs = r.getSize(new THREE.Vector2()); if (cs.x < W || cs.y < H) r.setSize(Math.max(cs.x, W), Math.max(cs.y, H), false);
      r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.setScissorTest(true); r.clear(); r.render(scene, cam);
      ctx.clearRect(0, 0, W, H); ctx.drawImage(r.domElement, 0, r.domElement.height - H, W, H, 0, 0, W, H); return true;
    },
    dispose() { users--; mixer.stopAllAction(); map.dispose(); scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh || (o as THREE.Points).isPoints) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); if (!users && R) { R.forceContextLoss(); R.dispose(); R = null; } },
  };
  return api;
}
