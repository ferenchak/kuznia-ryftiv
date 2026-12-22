// The Forge's living scene (v35): the guild's furnace with its crucible, and the forge spirit at his anvil.
// The page drives it: the melt takes the colours of the ore in the crucible, a known mix lights the ring under it,
// and in the strike the player's own hammer blows land on the anvil. One renderer, kept while the Forge is open.
import { crisp, paceGuard } from './crisp';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadFoes, smithAt, type FoeFig, type FigPose } from './foes3d';
import { flameQuads } from './roomlife';

export interface ForgeStage {
  /** Puts the picture into `host` (the page redraws its HTML; the scene goes on). */
  attach(host: HTMLElement): void;
  /** The ore now in the crucible, as colours; `known`: they make something. */
  fill(cols: string[], known: boolean): void;
  /** Ore dropped into the bowl: a splash. */
  splash(col: string): void;
  /** Strike mode: the spirit waits for the player's blows. */
  duel(on: boolean, piece?: { src: string; blade: boolean }): void;
  /** How high the hammer is held, 0..1. */
  lift(k: number): void;
  /** The hammer falls; score 0..100 sets the sparks. */
  strike(score: number): void;
  /** Where a part stands, in percent of the host's box. */
  at(part: 'bowl' | 'anvil'): { x: number; y: number };
  dispose(): void;
}

const N0 = { act: '' as const, hit: 0, hx: 0, hz: 0, stun: 0, slump: 0, born: 1, gone: 0, flash: 0, burn: 0, still: false, charging: false };
/** Where the blade lies, in the scene; how long the player's hammer falls, in seconds. */
const SPOT = [0.905, 0.46, 0.83] as const, FALL = 0.075;
const VIOLET = new THREE.Color(0x8f35ff);

export async function forgeStage(first: HTMLElement): Promise<ForgeStage | null> {
  // the model first: a renderer made for nothing would hold one of the browser's few WebGL contexts
  const ink = { value: new THREE.Vector2(2 / 390, 2 / 260) }, kit = await loadFoes(ink, 'forge'); if (!kit) return null;
  let gl: THREE.WebGLRenderer;
  try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { return null; }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, el = gl.domElement; el.className = 'fg-canvas'; el.setAttribute('aria-hidden', 'true');
  gl.setClearColor(0, 0); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1.4, 0.1, 40);
  const pm = new THREE.PMREMGenerator(gl), env = pm.fromScene(new RoomEnvironment(), 0.04); scene.environment = env.texture; scene.environmentIntensity = 0.35; pm.dispose();

  const hearth = kit.make(30), smith = kit.make(20); hearth.group.position.set(-0.18, 0, -0.25); smith.group.position.set(0.98, 0, 0.62);
  hearth.group.traverse(c => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).receiveShadow = true; });
  scene.add(hearth.group, smith.group);
  const hemi = new THREE.HemisphereLight(0x8fa0d8, 0x2a2230, 0.8), key = new THREE.DirectionalLight(0xffcf90, 2.5), rim = new THREE.DirectionalLight(0x2bd4c8, 1.3);
  key.position.set(-3.2, 6.5, 4.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -1.6, near: 1, far: 16 }); rim.position.set(3, 3, -4);
  const fire = new THREE.PointLight(0x9a5cff, 7, 4.2, 1.4), melt = new THREE.PointLight(0x8f35ff, 0, 2.6, 1.6), forge = new THREE.PointLight(0xff9a4a, 2.4, 2.2, 1.6);
  fire.position.set(-0.18, 0.55, 0.45); melt.position.set(-0.80, 0.85, 0.42); forge.position.set(0.95, 0.75, 1.05); scene.add(hemi, key, rim, fire, melt, forge);
  // The floor: a dark stone disc that fades into the page, so the scene has no box round it.
  const fc = document.createElement('canvas'); fc.width = fc.height = 256; { const g = fc.getContext('2d')!, r = g.createRadialGradient(128, 128, 20, 128, 128, 128); r.addColorStop(0, '#3c4258'); r.addColorStop(0.55, '#232840dd'); r.addColorStop(1, '#1a1e2c00'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#141826aa'; g.lineWidth = 2; for (const q of [44, 78, 108]) { g.beginPath(); g.arc(128, 128, q, 0, 7); g.stroke(); } for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, q = i % 2 ? 44 : 78; g.beginPath(); g.moveTo(128 + Math.cos(a) * q, 128 + Math.sin(a) * q); g.lineTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124); g.stroke(); } }
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; const floorM = new THREE.MeshStandardMaterial({ map: ft, transparent: true, roughness: 0.75 }), floor = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 3.6).rotateX(-Math.PI / 2), floorM); floor.position.set(0.1, 0, 0.1); floor.receiveShadow = true; scene.add(floor);
  const uT = { value: 0 }, flames = flameQuads([{ x: -0.18, y: 0.16, z: -0.18, w: 0.62, h: 0.86 }, { x: -0.91, y: 0.22, z: -0.18, w: 0.36, h: 0.58 }, { x: 0.55, y: 0.22, z: -0.18, w: 0.36, h: 0.58 }], uT, [0x5a2cff, 0x9a6cff, 0xe9f4ff]), fire3 = new THREE.Mesh(flames.geo, flames.mat); fire3.renderOrder = 4; scene.add(fire3);

  // ---------- the piece under the hammer: its own picture laid flat on the anvil, white hot at first and cooling blow by blow ----------
  const PU = { map: { value: null as THREE.Texture | null }, uHeat: { value: 1 }, uFlash: { value: 0 } }, pieceM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: PU, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vU; uniform sampler2D map; uniform float uHeat, uFlash; void main(){ vec4 t = texture2D(map, vU); if (t.a < .04) discard; float l = dot(t.rgb, vec3(.3, .59, .11)); vec3 hot = mix(vec3(.75, .10, .01), vec3(1., .42, .06), smoothstep(.0, .22, l)); hot = mix(hot, vec3(1., .80, .38), smoothstep(.12, .6, l)); gl_FragColor = vec4(mix(t.rgb, hot * 1.15, uHeat) + uFlash * vec3(1., .8, .5), t.a);\n#include <colorspace_fragment>\n}` });
  const piece = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.60), pieceM); piece.visible = false; piece.renderOrder = 3; scene.add(piece); let heat = 1, heatTo = 1, blows = 0, focus = 0;

  // ---------- sparks ----------
  const MAX = 140, sp = Array.from({ length: MAX }, () => ({ t: 9, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, c: new THREE.Color() })), pg = new THREE.BufferGeometry(), pos = new Float32Array(MAX * 6), col = new Float32Array(MAX * 6);
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); const pmMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), lines = new THREE.LineSegments(pg, pmMat); lines.frustumCulled = false; lines.renderOrder = 6; scene.add(lines);
  let next = 0; const EMBER = new THREE.Color(0xffa84a), WHITE = new THREE.Color(0xfff0c8);
  const spray = (x: number, y: number, z: number, n: number, v: number, c: THREE.Color, up = 1) => { if (still) return; for (let i = 0; i < n; i++) { const q = sp[next++ % MAX], a = Math.random() * 6.283, s = v * (0.35 + Math.random() * 0.65); Object.assign(q, { t: 0, life: 0.35 + Math.random() * 0.45, x, y, z, vx: Math.cos(a) * s * 0.8, vy: s * up * (0.5 + Math.random() * 0.8), vz: Math.sin(a) * s * 0.6 }); q.c.copy(c).lerp(WHITE, Math.random() * 0.6); } };

  // ---------- state ----------
  let host = first, level = 0, want = 0, known = false, shiver = 0, knownT = 0, duelOn = false, lift = 0.15, hammer = 0.15, blow = 9, shake = 0, gear = 0, stop = 0, beat = -1, glow = 0, from = 0, due = 0, dead = false, raf = 0, last = 0, time = 0, off = 0;
  const tmpV = new THREE.Vector3(), aimV = new THREE.Vector3(), hueNow = VIOLET.clone(), hueTo = VIOLET.clone(), tmp = new THREE.Color(), v = new THREE.Vector3();
  const base = new THREE.Vector3(0.06, 2.35, 5.6), look = new THREE.Vector3(0.06, 0.70, 0);
  const fit = () => { const r = host.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return; const w = Math.round(r.width), h = Math.round(r.height); gl.setPixelRatio(crisp(3)); gl.setSize(w, h, false); cam.aspect = w / h; ink.value.set(2 / w, 2 / h);
    // The whole scene is 3.2 wide and 2.05 tall: step back until both fit.
    const t = Math.tan(cam.fov * Math.PI / 360), d = Math.max(2.05 / 2 / t, 3.15 / 2 / t / cam.aspect) + 0.75; base.set(0.06, 0.70 + d * 0.30, d * 0.955); cam.updateProjectionMatrix(); cam.position.copy(base); cam.lookAt(look); };
  const ro = new ResizeObserver(fit);
  const pose = (f: FoeFig, p: Partial<FigPose>, sc: number, yaw: number) => f.pose({ ...N0, phase: 0, stride: 0, time, dt: 0.016, wind: 0, since: 9, ...p } as FigPose, sc, yaw);
  const pace = paceGuard(fit);
  function frame(now: number) {
    if (dead) return; pace(); raf = requestAnimationFrame(frame);
    if (!el.isConnected) { off += 1; if (off > 90) api.dispose(); return; } off = 0; if (document.hidden) return;
    let dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (stop > 0) { stop -= dt; dt = 0; } if (!still) time += dt;
    const k = 1 - Math.exp(-dt * 7); level += (want - level) * k; hueNow.lerp(hueTo, k); shiver = Math.max(0, shiver - dt * 2.2); knownT += ((known ? 1 : 0) - knownT) * k; blow += dt; shake = Math.max(0, shake - dt * 5); gear += dt * (0.5 + 1.6 * level + 3 * knownT);
    if (blow > FALL + 0.16) hammer += ((duelOn ? lift : 0) - hammer) * (1 - Math.exp(-dt * 12));
    if (due && blow >= FALL) { const score = due; due = 0; hammer = 0; heatTo = [0.62, 0.3, 0][Math.min(2, blows++)]; PU.uFlash.value = score >= 80 ? 0.9 : 0.35; if (!still) { shake = score >= 80 ? 1 : 0.45; stop = score >= 80 ? 0.06 : 0; } spray(...SPOT, score >= 80 ? 46 : score >= 50 ? 24 : 9, score >= 80 ? 3.1 : 2.0, EMBER, 1.3); }
    hearth.hue(tmp.copy(hueNow).multiplyScalar(0.62)); pose(hearth, { phase: gear, wind: 0.14 + 0.86 * level, hit: shiver }, 1, 0);
    // in the duel the hammer falls from where the player let it go, springs off the steel, and goes back up at the player's pace
    if (duelOn) { const s = blow - FALL; pose(smith, { act: 'slam', wind: s < 0 ? from * (1 - Math.pow(blow / FALL, 2.2)) : Math.max(hammer, 0.17 * Math.exp(-s * 6) * Math.abs(Math.sin(s * 15))), since: s < 0 ? 9 : s }, 0.92, -0.34); } else { pose(smith, {}, 0.92, -0.34); const b = smithAt(time).n; if (b !== beat) { if (beat >= 0 && !still) { spray(...SPOT, 12, 1.7, EMBER); glow = 1; } beat = b; } }
    heat += (heatTo - heat) * (1 - Math.exp(-dt * 5)); PU.uHeat.value = heat; PU.uFlash.value *= Math.exp(-dt * 10); piece.position.set(SPOT[0], SPOT[1] + 0.035 + (duelOn && blow > FALL ? 0.03 * Math.exp(-(blow - FALL) * 9) * Math.abs(Math.sin((blow - FALL) * 26)) : 0), SPOT[2] + 0.03);
    focus += ((duelOn ? 1 : 0) - focus) * (still ? 1 : 1 - Math.exp(-dt * 3.2));
    const fl = still ? 0 : 0.12 * Math.sin(time * 11) + 0.07 * Math.sin(time * 27); fire.intensity = 5 * (1 + fl); fire.color.setHex(0x9a5cff); melt.color.copy(hueNow); melt.intensity = (0.2 + 0.8 * level) * (5 + 5 * knownT) * (1 + fl); glow *= Math.exp(-dt * 6); forge.intensity = 2.4 + 4 * glow + (blow > FALL ? 9 * Math.exp(-(blow - FALL) * 5) : 0); flames.uPow.value = 0.85 + 0.35 * level; uT.value = still ? 2.4 : time;
    for (let i = 0; i < MAX; i++) { const q = sp[i], o = i * 6; q.t += dt; const a = q.t < q.life ? 1 - q.t / q.life : 0; if (a > 0) { q.vy -= 5.5 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0.02) { q.y = 0.02; q.vy *= -0.35; } } const L = 0.035;
      pos[o] = q.x; pos[o + 1] = q.y; pos[o + 2] = q.z; pos[o + 3] = q.x - q.vx * L; pos[o + 4] = q.y - q.vy * L; pos[o + 5] = q.z - q.vz * L; for (let j = 0; j < 3; j++) { const c = [q.c.r, q.c.g, q.c.b][j] * a; col[o + j] = c * 1.6; col[o + 3 + j] = 0; } }
    pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
    if (level > 0.5 && !still && Math.random() < dt * (3 + 9 * knownT)) spray(-0.80 + (Math.random() - 0.5) * 0.3, 0.55, 0.37, 1, 1.0, tmp.copy(hueNow), 1.2);
    cam.position.copy(base).lerp(tmpV.set(SPOT[0] - 0.05, 1.55, SPOT[2] + 2.75), focus * 0.62); aimV.copy(look).lerp(tmpV.set(SPOT[0] - 0.05, 0.62, SPOT[2] - 0.15), focus * 0.9); if (shake > 0) { cam.position.x += Math.sin(now * 0.09) * 0.03 * shake; cam.position.y += Math.cos(now * 0.11) * 0.03 * shake; } cam.lookAt(aimV); gl.render(scene, cam);
  }
  const api: ForgeStage = {
    attach(h) { if (host !== h) { ro.unobserve(host); host = h; } h.prepend(el); ro.observe(h); fit(); },
    fill(cols, kn) { want = cols.length / 4; known = kn; if (cols.length) { hueTo.setRGB(0, 0, 0); for (const c of cols) hueTo.add(tmp.set(c)); hueTo.multiplyScalar(1 / cols.length); const h = { h: 0, s: 0, l: 0 }; hueTo.getHSL(h); hueTo.setHSL(h.h, Math.max(0.8, h.s), 0.5); } else hueTo.copy(VIOLET); },
    splash(c) { shiver = 1; spray(-0.80, 0.56, 0.37, 16, 1.7, tmp.set(c), 1.5); },
    duel(on, pc) { if (on) { blows = 0; heat = heatTo = 1; smith.show('blade', !pc); if (pc) new THREE.TextureLoader().load(pc.src, t => { if (dead || !duelOn) { t.dispose(); return; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; PU.map.value?.dispose(); PU.map.value = t; piece.rotation.set(-0.98, 0, pc.blade ? Math.PI * 0.75 : 0, 'XYZ'); piece.visible = true; }); } else { piece.visible = false; smith.show('blade', true); }
      duelOn = on; blow = 9; lift = on ? 0.55 : 0.15; },
    lift(q) { lift = q; },
    strike(score) { from = Math.max(0.45, hammer); blow = 0; due = Math.max(1, score); },
    at(part) { v.set(...(part === 'bowl' ? [-0.80, 0.62, 0.37] : [...SPOT]) as [number, number, number]); cam.updateMatrixWorld(); v.project(cam); return { x: (v.x * 0.5 + 0.5) * 100, y: (0.5 - v.y * 0.5) * 100 }; },
    dispose() { if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect(); hearth.dispose(); smith.dispose(); kit.dispose(); flames.geo.dispose(); flames.mat.dispose(); pg.dispose(); pmMat.dispose(); piece.geometry.dispose(); pieceM.dispose(); PU.map.value?.dispose(); floor.geometry.dispose(); floorM.dispose(); ft.dispose(); env.dispose(); gl.dispose(); gl.forceContextLoss(); el.remove(); gone(); },
  };
  let gone = () => {}; (api as ForgeStage & { onGone?: (f: () => void) => void }).onGone = f => { gone = f; };
  api.attach(first); raf = requestAnimationFrame(frame); return api;
}
