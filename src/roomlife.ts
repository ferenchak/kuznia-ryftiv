// The life of a run room (v35): what moves or glows in the hall while nobody fights.
//  - the light in the deck's carved channels. It breathes faintly in a fight; when the room is won, one wave runs along
//    it to the gate, and the gate answers (the room's one main moment);
//  - flames on the braziers and motes in the shaft of light;
//  - the open gate is a turning rift instead of a flat glow.
// It all costs three draw calls. With reduced motion everything stands still, lit.
import * as THREE from 'three';
import { RUNE_GLSL } from './hall48';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface LifeOpts {
  scene: THREE.Scene; floor: THREE.MeshLambertMaterial; accent: { value: THREE.Color }; still: boolean;
  deck: { x0: number; x1: number; z0: number; z1: number }; gate: { x0: number; x1: number; z: number; spring: number; top: number };
  braziers: { x: number; y: number; z: number }[];
}
export interface RoomLife {
  /** A new room: a guardian's hall burns brighter. */
  room(hall: boolean): void;
  /** t: seconds; run: 0..1 the wave's way to the gate (0 while the room is shut); lit: 0..1 how far the gate is open. */
  tick(t: number, run: number, lit: number): void;
  /** A blow is announced on the floor: the channels dim, so the warning is the brightest line there. */
  warn(on: boolean): void;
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
  const { deck, gate } = o, DW = deck.x1 - deck.x0, DH = deck.z1 - deck.z0;
  const uT = { value: 0 }, uAcc = o.accent, uRun = { value: 0 }, uLit = { value: 0 }, uBoom = { value: new THREE.Vector3(0, 0, 9) }; let boomT = -9, dimTo = 1;

  // ---------- the deck's channels: the photograph's own rune light, breathing in a fight and running to the gate ----------
  const uDeck = { value: new THREE.Vector4(deck.x0, deck.z0, DW, DH) }, uHall = { value: 0 }, uDim = { value: 1 }, uGate = { value: new THREE.Vector2(((gate.x0 + gate.x1) / 2 - deck.x0) / DW, 0) };
  o.floor.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uT, uAcc, uRun, uDeck, uHall, uGate, uBoom, uDim });
    sh.vertexShader = 'varying vec2 vDeck; uniform vec4 uDeck;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDeck = (position.xz - uDeck.xy) / uDeck.zw;');
    sh.fragmentShader = 'varying vec2 vDeck; uniform vec4 uDeck; uniform vec3 uAcc; uniform float uT, uRun, uHall, uDim; uniform vec2 uGate; uniform vec3 uBoom; float rk;\n' + RUNE_GLSL + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n rk = runeOf(diffuseColor.rgb); /* v122: dim cyan (cracks, shafts) takes the room\'s colour too */ float dimCy = smoothstep(.012, .04, min(diffuseColor.g, diffuseColor.b) - diffuseColor.r * 1.25); /* v99: what is darker than the stone round it (joints, cracks, pits) goes deeper, the middle tone stays */ vec3 wide = texture2D(map, vMapUv, 5.0).rgb; float dip = 1.0 - dot(texture2D(map, vMapUv, 1.6).rgb, vec3(.3, .55, .15)) / max(.004, dot(wide, vec3(.3, .55, .15))); /* v98: a calmer stone, a quarter of the way to its own middle tone, so a cast shadow is the darkest thing on it */ diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(map, vMapUv, 3.0).rgb, .28 * (1.0 - rk)); diffuseColor.rgb *= 1.0 - .5 * smoothstep(.32, .75, dip) * (1.0 - rk); diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.08)) * 1.22 * (1.0 - .94 * rk); diffuseColor.rgb = mix(diffuseColor.rgb, uAcc * dot(diffuseColor.rgb, vec3(.33)), dimCy);\n { float l = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb *= 1.0 / (1.0 + 3.2 * max(0.0, l - .07)); /* the seal\'s pale metal steps back behind the fight */ diffuseColor.rgb *= 1.0 - .55 * smoothstep(.05, 0.0, vDeck.y) ; float out1 = max(-vDeck.x, vDeck.x - 1.0); diffuseColor.rgb *= 1.0 - .96 * smoothstep(-.005, .05, out1); }')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float d = length((vDeck - uGate) * vec2(uDeck.z / uDeck.w, 1.0)), front = 1.12 - uRun * 1.2, past = uRun > 0.0 ? smoothstep(front - .03, front + .05, d) : 0.0, wave = uRun > 0.0 && uRun < 1.0 ? exp(-pow((d - front) * 11.0, 2.0)) : 0.0;
          float breath = 1.0 + .22 * sin(uT * 1.1 + d * 9.0) + .25 * uHall; totalEmissiveRadiance += pow(uAcc, vec3(1.5)) * (rk * uDim * (breath + past * (1.3 + .2 * sin(uT * 2.6 + d * 16.0)) + wave * 2.4) + wave * .06);
          if (uBoom.z < 1.6) { float bd = length((vDeck * uDeck.zw + uDeck.xy) - uBoom.xy), bf = uBoom.z * 7.5, bw = exp(-pow((bd - bf) * 1.5, 2.0)) * (1.0 - uBoom.z / 1.6); totalEmissiveRadiance += (uAcc * rk * 4.0 + mix(uAcc, vec3(1.0), .4) * .22) * bw; } }`);
  };
  o.floor.customProgramCacheKey = () => 'deck122';

  // ---------- the braziers' flames ----------
  const { geo: flameG, mat: flameM } = flameQuads(o.braziers.map(b => ({ x: b.x, y: b.y + 0.135, z: b.z, w: 0.62, h: 1.05 })), uT);
  const flames = new THREE.Mesh(flameG, flameM); flames.renderOrder = 4;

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

  o.scene.add(flames, motes, rift);
  return {
    room(hall) { uHall.value = hall ? 1 : 0; },
    warn(on) { dimTo = on ? 0.5 : 1; },
    boom(x, z) { uBoom.value.x = x; uBoom.value.y = z; boomT = performance.now() / 1000; },
    tick(t, run, lit) { uDim.value += (dimTo - uDim.value) * 0.18; uBoom.value.z = o.still ? 9 : t - boomT; uT.value = o.still ? 3.2 : t; uRun.value = run; uLit.value = lit; rift.visible = lit > 0.001; },
    dispose() { for (const m of [flames, motes, rift]) { m.geometry.dispose(); m.removeFromParent(); } for (const m of [flameM, moteM, riftM]) m.dispose(); },
  };
}
