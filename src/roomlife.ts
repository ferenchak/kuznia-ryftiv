// The life of a run room (v35): what moves or glows in the hall while nobody fights.
//  - a rune circuit inlaid in the deck, drawn anew for each room. It breathes faintly in a fight; when the room is won,
//    one wave of light runs along it to the gate, and the gate answers (the room's one main moment);
//  - braziers with real flames on the buttresses, two banners by the gate, motes in the shaft of light;
//  - the open gate is a turning rift instead of a flat glow.
// It all costs five draw calls. With reduced motion everything stands still, lit.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface LifeOpts {
  scene: THREE.Scene; floor: THREE.MeshStandardMaterial; accent: THREE.Color; still: boolean;
  deck: { x0: number; x1: number; z0: number; z1: number }; gate: { x0: number; x1: number; z: number; spring: number; top: number };
  braziers: { x: number; y: number; z: number }[]; banners: { x: number; y: number; z: number }[];
}
export interface RoomLife {
  /** A new deck for the room: `seed` picks the pattern and the wear, `hall` gives a guardian's hall its great seal. */
  room(seed: number, hall: boolean): void;
  /** t: seconds; run: 0..1 the wave's way to the gate (0 while the room is shut); lit: 0..1 how far the gate is open. */
  tick(t: number, run: number, lit: number): void;
  /** A wave of light runs out along the runes from the world point (x, z). */
  boom(x: number, z: number): void;
  dispose(): void;
}

const NOISE = /* glsl */`
  float rh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + vec2(1, 1)), f.x), f.y); }
`;

/** Real flames: one draw call for any number of upright quads. `col`: the outer, body and core colours (ember by default). */
export function flameQuads(list: { x: number; y: number; z: number; w: number; h: number }[], uT: { value: number }, col: [number, number, number] = [0xff8a40, 0xffce74, 0xfff7d6]) {
  const geo = mergeGeometries(list.map((b, i) => { const q = new THREE.PlaneGeometry(b.w, b.h).translate(b.x, b.y + b.h / 2, b.z); q.setAttribute('ph', new THREE.Float32BufferAttribute(new Array(4).fill(i * 3.7 + 0.4), 1)); return q; }))!;
  const [c0, c1, c2] = col.map(c => ({ value: new THREE.Color(c) })), uPow = { value: 1 };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uT, uPow, c0, c1, c2 },
    vertexShader: 'attribute float ph; varying vec2 vU; varying float vP; void main(){ vU = uv; vP = ph; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; varying float vP; uniform float uT, uPow; uniform vec3 c0, c1, c2; ${NOISE}
      void main(){ vec2 p = vec2(vU.x * 2.0 - 1.0, vU.y); float t = uT * 1.7 + vP; p.x += (rn(vec2(p.y * 3.0 - t * 1.6, vP)) - .5) * .75 * p.y;
        float w = mix(.50, .02, smoothstep(.04, .98, p.y)) * (1.0 - smoothstep(.12, 0.0, p.y) * .45), n = rn(vec2(p.x * 3.2 + vP, p.y * 3.4 - t * 2.4)) * .6 + rn(vec2(p.x * 7.0, p.y * 7.0 - t * 4.2)) * .4;
        float f = 1.0 - abs(p.x) / max(w, .01) + (n - .5) * 1.5 * p.y; f *= smoothstep(0.0, .06, p.y) * smoothstep(1.0, .55, p.y + (n - .5) * .5);
        float a = smoothstep(.02, .45, f); vec3 col = mix(c0, c1, smoothstep(.15, .7, f)); col = mix(col, c2, smoothstep(.55, 1.0, f) * (1.0 - p.y * .8));
        float halo = exp(-dot(vec2(p.x * 1.25, (p.y - .30) * 1.8), vec2(p.x * 1.25, (p.y - .30) * 1.8)) * 3.2) * .22 * (1.0 - smoothstep(.7, 1.0, max(abs(p.x), abs(p.y * 2.0 - 1.0))));
        gl_FragColor = vec4((col * a + mix(c0, c1, .4) * halo) * uPow, 1.0); }` });
  return { geo, mat, uPow };
}

export function roomLife(o: LifeOpts): RoomLife {
  const { deck, gate } = o, DW = deck.x1 - deck.x0, DH = deck.z1 - deck.z0, CW = 512, CH = Math.round(CW * DH / DW);
  const uT = { value: 0 }, uAcc = { value: o.accent }, uRun = { value: 0 }, uLit = { value: 0 }, uBoom = { value: new THREE.Vector3(0, 0, 9) }; let boomT = -9;

  // ---------- the deck's inlay: red = brass band, green = wear and cracks, blue = the rune line ----------
  const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d', { alpha: false })!;
  const inl = new THREE.CanvasTexture(c); inl.colorSpace = THREE.NoColorSpace; inl.anisotropy = 4;
  const uDeck = { value: new THREE.Vector4(deck.x0, deck.z0, DW, DH) }, uInl = { value: inl }, uGate = { value: new THREE.Vector2(((gate.x0 + gate.x1) / 2 - deck.x0) / DW, 0) };
  o.floor.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uT, uAcc, uRun, uDeck, uInl, uGate, uBoom });
    sh.vertexShader = 'varying vec2 vDeck; uniform vec4 uDeck;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDeck = (position.xz - uDeck.xy) / uDeck.zw;');
    sh.fragmentShader = 'varying vec2 vDeck; uniform vec4 uDeck; uniform sampler2D uInl; uniform vec3 uAcc; uniform float uT, uRun; uniform vec2 uGate; uniform vec3 uBoom; vec3 inl; float brassK;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        inl = (vDeck.y < 0.0 || vDeck.y > 1.0) ? vec3(0.0) : texture2D(uInl, vec2(vDeck.x, 1.0 - vDeck.y)).rgb; brassK = inl.r;
        diffuseColor.rgb *= 1.0 - .62 * inl.g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.40, .235, .075), brassK * (uRun > 0.0 ? .75 : .45)); diffuseColor.rgb = mix(diffuseColor.rgb, uAcc * .05, inl.b * .8);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .42, brassK);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float d = length((vDeck - uGate) * vec2(uDeck.z / uDeck.w, 1.0)), front = 1.12 - uRun * 1.2, past = uRun > 0.0 ? smoothstep(front - .03, front + .05, d) : 0.0, wave = uRun > 0.0 && uRun < 1.0 ? exp(-pow((d - front) * 11.0, 2.0)) : 0.0;
          float breath = (.30 + .08 * sin(uT * 1.1 + d * 9.0)) * (uRun > 0.0 ? 1.0 : .45); totalEmissiveRadiance += uAcc * (inl.b * (breath + past * (1.0 + .22 * sin(uT * 2.6 + d * 16.0)) + wave * 2.6) + wave * .10);
          if (uBoom.z < 1.6) { float bd = length((vDeck * uDeck.zw + uDeck.xy) - uBoom.xy), bf = uBoom.z * 7.5, bw = exp(-pow((bd - bf) * 1.5, 2.0)) * (1.0 - uBoom.z / 1.6); totalEmissiveRadiance += (uAcc * inl.b * 4.0 + mix(uAcc, vec3(1.0), .4) * .30) * bw; } }`);
  };
  o.floor.customProgramCacheKey = () => 'deck-inlay';

  function room(seed: number, hall: boolean) {
    let sd = (Math.abs(Math.round(seed)) % 2147483646) + 1; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) r();
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, CW, CH); g.globalCompositeOperation = 'lighter';
    const TAU = Math.PI * 2, gx = uGate.value.x * CW, cx = gx, cy = CH * (hall ? 0.5 : 0.46 + r() * 0.08);
    const stroke = (w: number, col: string, f: () => void) => { g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.beginPath(); f(); g.stroke(); };
    /** An inlaid line: a brass band with the rune line sunk in its middle. */
    const line = (w: number, f: () => void) => { stroke(w, '#f00', f); g.globalCompositeOperation = 'source-over'; stroke(w * 0.52, '#0000ff', f); g.globalCompositeOperation = 'lighter'; };
    const brass = (w: number, f: () => void) => stroke(w, '#d00', f);
    const ring = (x: number, y: number, q: number) => () => { g.moveTo(x + q, y); g.arc(x, y, q, 0, TAU); };
    const poly = (x: number, y: number, q: number, n: number, a0: number) => () => { for (let i = 0; i <= n; i++) { const a = a0 + i / n * TAU; i ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } };
    const RUNES = ['M0-9V9M-5-4L0-9L5-4', 'M-5-9V9M-5 0L5-7M-5 0L5 7', 'M0-9V9M-6-5L6 5', 'M-5-9L5 9M5-9L-5 9', 'M0-9L6 0L0 9L-6 0Z', 'M-5 9V-9L5-2L-5 3'];
    const rune = (x: number, y: number, k: number, a: number) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.lineWidth = 2.4; g.strokeStyle = '#00f'; g.stroke(new Path2D(RUNES[Math.floor(r() * RUNES.length)])); g.restore(); };
    const seal = (x: number, y: number, q: number, n: number) => { line(8, ring(x, y, q)); brass(3, ring(x, y, q * 0.80)); for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.PI / 2; rune(x + Math.cos(a) * q * 0.9, y + Math.sin(a) * q * 0.9, q * 0.0085, a + Math.PI / 2); } };
    const kind = hall ? 3 : Math.floor(r() * 3), R = CW * (hall ? 0.40 : 0.30);
    if (kind === 0) { // one great seal on the spine
      seal(cx, cy, R, 8); line(5, poly(cx, cy, R * 0.78, 4, Math.PI / 4)); brass(3, poly(cx, cy, R * 0.78, 4, 0)); line(5, ring(cx, cy, R * 0.26));
      line(6, () => { g.moveTo(gx, 0); g.lineTo(cx, cy - R); g.moveTo(cx, cy + R); g.lineTo(cx, CH); });
    } else if (kind === 1) { // two lanes that leave the spine, step round the middle like tracks on a board, and meet again
      const w = CW * 0.27, a = cy - R * 0.95, b = cy + R * 0.95;
      line(6, () => { g.moveTo(gx, 0); g.lineTo(gx, a - 40); g.moveTo(gx, b + 40); g.lineTo(gx, CH); for (const s of [-1, 1]) { g.moveTo(gx, a - 40); g.lineTo(gx + s * 40, a); g.lineTo(gx + s * (w - 40), a); g.lineTo(gx + s * w, a + 40); g.lineTo(gx + s * w, b - 40); g.lineTo(gx + s * (w - 40), b); g.lineTo(gx + s * 40, b); g.lineTo(gx, b + 40); } });
      for (const s of [-1, 1]) { line(4, () => { g.moveTo(gx + s * w, cy); g.lineTo(gx + s * (w + 46), cy); }); brass(4, ring(gx + s * (w + 58), cy, 12)); for (let i = -1; i < 2; i++) rune(gx + s * (w - 24), cy + i * 44, 1.1, 0); }
      line(6, poly(cx, cy, R * 0.46, 6, 0)); brass(3, ring(cx, cy, R * 0.60));
    } else if (kind === 2) { // three small seals strung along the spine
      const q = R * 0.52, ys = [CH * 0.24, CH * 0.50, CH * 0.76]; ys.forEach((y, i) => { seal(cx, y, i === 1 ? q * 1.25 : q, i === 1 ? 6 : 4); line(4, poly(cx, y, q * 0.6, 3, i % 2 ? Math.PI / 2 : -Math.PI / 2)); });
      line(6, () => { g.moveTo(gx, 0); g.lineTo(cx, ys[0] - q); g.moveTo(cx, ys[0] + q); g.lineTo(cx, ys[1] - q * 1.25); g.moveTo(cx, ys[1] + q * 1.25); g.lineTo(cx, ys[2] - q); g.moveTo(cx, ys[2] + q); g.lineTo(cx, CH); });
      for (const s of [-1, 1]) line(4, () => { g.moveTo(cx + s * q * 1.25, ys[1]); g.lineTo(cx + s * CW * 0.30, ys[1]); g.lineTo(cx + s * CW * 0.36, ys[1] - 34); g.lineTo(cx + s * CW * 0.36, ys[0]); });
    } else { // a guardian's hall: the double seal it is bound to
      seal(cx, cy, R, 12); line(6, ring(cx, cy, R * 0.60)); brass(3, ring(cx, cy, R * 0.52)); line(4, poly(cx, cy, R * 0.60, 3, Math.PI / 2)); line(4, poly(cx, cy, R * 0.60, 3, -Math.PI / 2));
      line(6, () => { g.moveTo(gx, 0); g.lineTo(cx, cy - R); g.moveTo(cx, cy + R); g.lineTo(cx, CH); for (const s of [-1, 1]) { g.moveTo(cx + s * R, cy); g.lineTo(cx + s * CW * 0.5, cy); } });
    }
    // Wear: broken stretches of the inlay, soot, cracks. No two rooms the same.
    g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 7; i++) { const x = r() * CW, y = r() * CH, q = 14 + r() * 34, w = g.createRadialGradient(x, y, 0, x, y, q); w.addColorStop(0, '#000000ee'); w.addColorStop(0.6, '#00000099'); w.addColorStop(1, '#00000000'); g.fillStyle = w; g.fillRect(x - q, y - q, q * 2, q * 2); }
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { const x = r() * CW, y = r() * CH, q = 30 + r() * 90, w = g.createRadialGradient(x, y, 0, x, y, q); w.addColorStop(0, '#006000'); w.addColorStop(1, '#000000'); g.fillStyle = w; g.fillRect(x - q, y - q, q * 2, q * 2); }
    const crack = (x: number, y: number, a: number, n: number, w: number) => { for (let i = 0; i < n; i++) { const nx = x + Math.cos(a) * 16, ny = y + Math.sin(a) * 16, k = w * (1 - i / n) + 0.6; stroke(k, '#00e000', () => { g.moveTo(x, y); g.lineTo(nx, ny); }); x = nx; y = ny; a += (r() - 0.5) * 1.3; if (w > 2 && r() < 0.3) crack(x, y, a + (r() < 0.5 ? -1 : 1) * 0.9, Math.ceil(n * 0.5), w * 0.6); } };
    for (let i = 0; i < 4; i++) crack(CW * (0.08 + 0.84 * r()), CH * (0.08 + 0.84 * r()), r() * TAU, 5 + Math.floor(r() * 6), 3.4);
    inl.needsUpdate = true;
  }

  // ---------- braziers and their flames ----------
  const iron = new THREE.MeshStandardMaterial({ color: 0x3b4356, roughness: 0.5, metalness: 0.6 });
  const bowl = new THREE.LatheGeometry([[0.05, 0], [0.09, 0.02], [0.04, 0.06], [0.05, 0.10], [0.17, 0.17], [0.20, 0.25], [0.16, 0.25], [0.12, 0.20], [0, 0.18]].map(([x, y]) => new THREE.Vector2(x, y)), 8);
  const bowls = new THREE.Mesh(mergeGeometries(o.braziers.map(b => bowl.clone().translate(b.x, b.y, b.z)))!, iron); bowls.castShadow = true; bowl.dispose();
  const { geo: flameG, mat: flameM } = flameQuads(o.braziers.map(b => ({ x: b.x, y: b.y + 0.135, z: b.z, w: 0.62, h: 1.05 })), uT);
  const flames = new THREE.Mesh(flameG, flameM); flames.renderOrder = 4;

  // ---------- banners: the forge's crest on indigo cloth, moved by the draught from the gate ----------
  const bc = document.createElement('canvas'); bc.width = 128; bc.height = 384; { const b = bc.getContext('2d')!; const cut = () => { b.beginPath(); b.moveTo(0, 0); b.lineTo(128, 0); b.lineTo(128, 330); b.lineTo(96, 382); b.lineTo(64, 336); b.lineTo(32, 382); b.lineTo(0, 330); b.closePath(); };
    cut(); const f = b.createLinearGradient(0, 0, 0, 384); f.addColorStop(0, '#4a3a8c'); f.addColorStop(1, '#241c4e'); b.fillStyle = f; b.fill(); b.save(); b.clip(); cut(); b.lineWidth = 18; b.strokeStyle = '#d9a852'; b.stroke(); b.lineWidth = 8; b.strokeStyle = '#6a4a22'; b.stroke(); b.restore();
    b.strokeStyle = '#e4b766'; b.lineWidth = 7; b.beginPath(); b.arc(64, 140, 34, 0, 7); b.stroke(); b.fillStyle = '#7ff0ff'; b.beginPath(); b.moveTo(64, 98); b.lineTo(80, 140); b.lineTo(64, 182); b.lineTo(48, 140); b.closePath(); b.fill();
    b.fillStyle = '#e4b766'; b.fillRect(59, 196, 10, 72); b.fillRect(38, 196, 52, 20); for (const y of [44, 292]) { b.fillRect(28, y, 72, 6); } }
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 4;
  const clothM = new THREE.MeshLambertMaterial({ map: bt, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: 0.10 });
  clothM.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT; attribute float ph;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float dn = 1.0 - uv.y, sw = sin(uT * 1.5 - dn * 3.4 + ph) * .6 + sin(uT * 2.7 - dn * 5.0 + ph * 2.0) * .4; transformed.z += dn * (.05 + .10 * sw) + .035 * dn * sin(uv.x * 7.0 + uT * 2.0 + ph); transformed.x += dn * dn * .04 * sin(uT * 1.1 + ph);`); };
  const cloth = new THREE.Mesh(mergeGeometries(o.banners.map((b, i) => { const q = new THREE.PlaneGeometry(0.46, 1.46, 4, 12).translate(b.x, b.y - 0.73, b.z); q.setAttribute('ph', new THREE.Float32BufferAttribute(new Array(q.attributes.position.count).fill(i * 2.1), 1)); return q; }))!, clothM); cloth.castShadow = false; cloth.frustumCulled = false;

  // ---------- motes that rise through the light ----------
  const N = 44, mp = new Float32Array(N * 3), ms = new Float32Array(N); let s0 = 9; const rr = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) { mp[i * 3] = deck.x0 + DW * rr(); mp[i * 3 + 1] = rr() * 2.6; mp[i * 3 + 2] = deck.z0 + DH * rr(); ms[i] = rr(); }
  const moteG = new THREE.BufferGeometry(); moteG.setAttribute('position', new THREE.BufferAttribute(mp, 3)); moteG.setAttribute('sd', new THREE.BufferAttribute(ms, 1));
  const uPx = { value: 1 };
  const moteM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uT, uAcc, uPx },
    vertexShader: `uniform float uT, uPx; attribute float sd; varying float vA; varying float vS; void main(){ vec3 p = position; float h = mod(p.y + uT * (.10 + .14 * sd), 2.6); p.y = .15 + h; p.x += .25 * sin(uT * (.4 + sd) + sd * 40.0); p.z += .2 * cos(uT * (.3 + sd * .7) + sd * 23.0);
      vA = smoothstep(0.0, .4, h) * smoothstep(2.6, 1.5, h) * (.55 + .45 * sin(uT * (1.5 + sd * 2.0) + sd * 50.0)); vS = sd; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (26.0 + 26.0 * sd) / -mv.z; }`,
    fragmentShader: 'uniform vec3 uAcc; varying float vA; varying float vS; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, d); gl_FragColor = vec4(mix(vec3(1.0, .66, .34), uAcc, step(.55, vS)) * a * a * vA * .85, 1.0); }' });
  const motes = new THREE.Points(moteG, moteM); motes.frustumCulled = false; motes.renderOrder = 5; motes.onBeforeRender = q => { uPx.value = q.getPixelRatio(); };

  // ---------- the open gate ----------
  const gw = gate.x1 - gate.x0, sh = new THREE.Shape(); sh.moveTo(gate.x0, 0); sh.lineTo(gate.x1, 0); sh.lineTo(gate.x1, gate.spring); sh.quadraticCurveTo(gate.x1, gate.top - 0.1, (gate.x0 + gate.x1) / 2, gate.top); sh.quadraticCurveTo(gate.x0, gate.top - 0.1, gate.x0, gate.spring); sh.closePath();
  const riftM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uT, uAcc, uLit, uC: { value: new THREE.Vector3((gate.x0 + gate.x1) / 2, gate.top * 0.46, gw / 2) } },
    vertexShader: 'varying vec2 vP; uniform vec3 uC; void main(){ vP = (position.xy - uC.xy) / uC.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform vec3 uAcc; uniform float uT, uLit; ${NOISE}
      void main(){ vec2 p = vP * vec2(1.0, .52); float r = length(p), a = atan(p.y, p.x) + 2.4 / (r + .35) - uT * .9; vec2 q = vec2(cos(a), sin(a)) * (r * 2.2 + .6);
        float n = rn(q * 2.3 + uT * .25) * .65 + rn(q * 5.1 - uT * .4) * .35, arm = smoothstep(.42, .82, n + .16 * (1.0 - r)), open = smoothstep(uLit * 1.7, uLit * 1.7 - .35, r), lip = exp(-pow((r - uLit * 1.7 + .12) * 9.0, 2.0)) * (1.0 - uLit * .8);
        vec3 deep = uAcc * uAcc * .10 + vec3(.012, .016, .05), col = mix(deep, uAcc * 1.05, arm); col = mix(col, vec3(1.0), smoothstep(.72, 1.0, n + .34 * (1.0 - r * 1.3)) * .85); col += uAcc * exp(-r * 3.2) * .9 + vec3(1.0) * lip;
        gl_FragColor = vec4(col, clamp(open + lip, 0.0, 1.0) * step(.001, uLit)); }` });
  const rift = new THREE.Mesh(new THREE.ShapeGeometry(sh, 10).translate(0, 0, gate.z), riftM); rift.visible = false; rift.renderOrder = 1;

  o.scene.add(bowls, flames, cloth, motes, rift);
  return {
    room,
    boom(x, z) { uBoom.value.x = x; uBoom.value.y = z; boomT = performance.now() / 1000; },
    tick(t, run, lit) { uBoom.value.z = o.still ? 9 : t - boomT; uT.value = o.still ? 3.2 : t; uRun.value = run; uLit.value = lit; rift.visible = lit > 0.001; },
    dispose() { for (const m of [bowls, flames, cloth, motes, rift]) { m.geometry.dispose(); m.removeFromParent(); } for (const m of [iron, flameM, clothM, moteM, riftM]) m.dispose(); inl.dispose(); bt.dispose(); },
  };
}
