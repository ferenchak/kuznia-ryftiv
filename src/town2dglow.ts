// v29 painted Town, the light layer. One quad reads the painting's glow map (R = cyan lamps and circuits,
// G = violet runes and the Rift, B = a soft halo round both) and adds it back as moving light:
//  - lanterns and runes breathe slowly, each at its own phase;
//  - the Keep's circuits carry a pulse outward from the dais;
//  - the Rift crack beats violet, the one strong rhythm on the screen.
// Rift motes rise from the crack at two depths; they lag the pan a little (near ones more), which is the parallax.
// The canvas sits over the painting with mix-blend-mode: screen, so black adds nothing.
import * as THREE from 'three';

type P = [number, number];
interface LookLite { glow: string; iw: number; ih: number; keep: P; keepR: number; rift: P }

const CYAN = new THREE.Color(0x2bd4c8), VIOLET = new THREE.Color(0x9b5cff);

const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D map; uniform float t, aspect, boost, keepR, flashK;
uniform vec2 keep, rift, flashP; uniform vec3 cyan, violet, flashC;
float h(vec2 p) { return fract(sin(dot(floor(p), vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 q = vec2(vUv.x, 1.0 - vUv.y);                 // painting coords, y down
  vec3 m = texture2D(map, vUv).rgb;
  vec2 a = vec2(aspect, 1.0);
  float dk = distance(q * a, keep * a), dr = distance(q * a, rift * a);
  float breathe = 0.78 + 0.22 * sin(t * 1.7 + h(q * 40.0) * 6.28);
  float inKeep = smoothstep(keepR * 1.05, keepR * 0.8, dk);
  float flow = 0.55 + 0.45 * pow(0.5 + 0.5 * sin(dk * 70.0 - t * 2.6), 3.0);
  float cy = m.r * mix(breathe, flow * 1.25, inKeep);
  float nearR = smoothstep(0.16, 0.0, dr);
  float beat = pow(0.5 + 0.5 * sin(t * 1.9), 6.0);
  float vi = m.g * (breathe * (1.0 - nearR) + nearR * (0.7 + 0.9 * beat)) * (1.0 + 1.6 * boost);
  vec3 c = cyan * cy * 0.85 + violet * vi * 0.9;
  c += mix(cyan, violet, nearR) * m.b * (0.22 + 0.25 * nearR * beat + 0.5 * boost);
  c += violet * nearR * nearR * (0.10 + 0.22 * beat + 0.6 * boost);   // the crack lights the rock round it
  float fd = distance(q * a, flashP * a);
  c += flashC * flashK * smoothstep(0.12, 0.0, fd) * 0.8;
  gl_FragColor = vec4(c, 1.0);
}`;
const MV = `
uniform float t, size; uniform vec2 rift, off; attribute vec4 seed; varying float vA;
void main() {
  float life = fract(seed.x + t * (0.05 + seed.y * 0.05));
  vec2 p = rift + vec2((seed.z - 0.5) * 0.14 + sin(t * 0.7 + seed.w * 6.0) * 0.012 * life, -life * (0.18 + seed.w * 0.12));
  p += off * (0.4 + seed.w);                        // depth: near motes lag the pan more
  vA = smoothstep(0.0, 0.15, life) * (1.0 - life);
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
  gl_PointSize = size * (0.6 + seed.w);
}`;
const MF = `precision mediump float; varying float vA; uniform vec3 col;
void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(col * vA * smoothstep(0.5, 0.0, d), 1.0); }`;

export function makeGlow(world: HTMLElement, look0: LookLite) {
  const canvas = document.createElement('canvas'); canvas.className = 't2-glow';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 1); renderer.autoClear = true;
  world.querySelector('.t2-paint')?.after(canvas);
  const scene = new THREE.Scene(), cam = new THREE.Camera();
  const loader = new THREE.TextureLoader();
  const U = {
    map: { value: null as THREE.Texture | null }, t: { value: 0 }, aspect: { value: look0.iw / look0.ih }, boost: { value: 0 }, keepR: { value: look0.keepR },
    keep: { value: new THREE.Vector2(...look0.keep) }, rift: { value: new THREE.Vector2(...look0.rift) }, cyan: { value: CYAN }, violet: { value: VIOLET },
    flashP: { value: new THREE.Vector2() }, flashC: { value: new THREE.Color() }, flashK: { value: 0 },
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U, depthTest: false, depthWrite: false }));
  scene.add(quad);
  const N = 36, seeds = new Float32Array(N * 4);
  for (let i = 0; i < N * 4; i++) seeds[i] = Math.random();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const MU = { t: U.t, size: { value: 4 }, rift: U.rift, off: { value: new THREE.Vector2() }, col: { value: new THREE.Color(0xb48cff) } };
  const motes = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: MV, fragmentShader: MF, uniforms: MU, blending: THREE.AdditiveBlending, depthTest: false, transparent: true }));
  motes.frustumCulled = false; scene.add(motes);
  let look = look0, flashT = -1, iw = look0.iw, ih = look0.ih, pan0: P | null = null;
  function setLook(l: LookLite) {
    look = l; iw = l.iw; ih = l.ih; U.aspect.value = iw / ih; U.keepR.value = l.keepR; U.keep.value.set(...l.keep); U.rift.value.set(...l.rift);
    loader.load(l.glow, tex => { if (look !== l) { tex.dispose(); return; } U.map.value?.dispose(); tex.colorSpace = THREE.NoColorSpace; tex.minFilter = THREE.LinearFilter; U.map.value = tex; }, undefined, () => {});
    resize();
  }
  function resize() {
    // the light is soft: half the painting's resolution is plenty, whatever the zoom
    const w = Math.round(iw / 2), h = Math.round(ih / 2);
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); MU.size.value = Math.max(3, w / 220);
  }
  setLook(look0);
  return {
    boost: { get v() { return U.boost.value; }, set v(x: number) { U.boost.value = x; } },
    render(t: number) {
      if (!U.map.value) return;
      U.t.value = t;
      if (flashT >= 0) { const k = (performance.now() - flashT) / 900; U.flashK.value = k < 1 ? Math.sin(k * Math.PI) : 0; if (k >= 1) flashT = -1; }
      renderer.render(scene, cam);
    },
    resize,
    setLook,
    flash(p: P, c: number) { U.flashP.value.set(...p); U.flashC.value.setHex(c); flashT = performance.now(); },
    /** the pan, in px of the host: motes lag behind it (parallax) */
    motes(tx: number, ty: number) {
      if (!pan0) pan0 = [tx, ty];
      const w = world.offsetWidth || 1, h = world.offsetHeight || 1;
      MU.off.value.set(Math.max(-0.03, Math.min(0.03, -(tx - pan0[0]) / w * 0.12)), Math.max(-0.03, Math.min(0.03, -(ty - pan0[1]) / h * 0.12)));
    },
    dispose() { U.map.value?.dispose(); quad.geometry.dispose(); (quad.material as THREE.Material).dispose(); g.dispose(); (motes.material as THREE.Material).dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); },
  };
}
