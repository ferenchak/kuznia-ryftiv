// The chest opening (v35; v44: the realistic chest of chestreal.ts, whose lid, dial lock, three bolts and gears are
// separate parts). v47: it stands on the altar of the photographed Temple. The picture of the hall with an empty altar
// and the 3D chest share one view: the camera looks at the altar from the height the picture was taken at, and both move
// together. Each knock draws one bolt, the reel spins the dial, and the lid is thrown open by the light behind it; how
// much light depends on the rarity already rolled. Afterwards the view sinks and the loot flies out of the chest (main.ts).
import { crisp, paceGuard } from './crisp';
import * as THREE from 'three';
import { chestStudio, realChest, warmChest } from './chestreal';
export { warmChest };

export interface ChestStage {
  knock(i: number): void; build(ms: number): void;
  /** Opens the lid; lvl 0 Common .. 4 Legendary. Resolves when the lid has hit its stop. */
  open(lvl: number): Promise<void>;
  /** The chest goes down to the foot of the screen and leaves the middle to the loot. */
  settle(): void;
  /** Where the loot comes from, in page pixels. */
  mouth(): { x: number; y: number };
  dispose(): void;
}
/** Where the chest stands in the altar picture: the middle of its foot and its width, and the altar's half width, as shares of the picture. */
const SPOT = { tall: { ar: .5628, x: .528, y: .486, w: .47, r: .31 }, wide: { ar: 1.7768, x: .513, y: .587, w: .28, r: .2 } };
const TILT = 0.09, DIST = 5.16, YAW = -0.2, CW = 1.83; // CW: the chest's width as the altar camera sees it
const HOME = { hero: 0xffb54a, gear: 0x3fd0ff, res: 0x7fe06a } as const;

export async function chestStage(host: HTMLElement, tint: string, kind: keyof typeof HOME, still: boolean, pic: HTMLElement | null = null, drop = true): Promise<ChestStage | null> {
  let gl: THREE.WebGLRenderer; try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return null; }
  const el = gl.domElement; el.className = 'co-canvas'; gl.setClearColor(0, 0); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.92; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 0.5, 0.1, 60);
  const env = chestStudio(gl); scene.environment = env.texture; scene.environmentIntensity = 0.72;
  const c0 = await realChest(kind, gl); if (!c0) { env.dispose(); gl.dispose(); gl.forceContextLoss(); return null; } const chest = c0;
  scene.add(chest.group);
  const key = new THREE.DirectionalLight(0xffdcae, 2.7); key.position.set(-1.1, 6, 2.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2.2, bottom: -1.4, near: 1, far: 14 });
  const rim = new THREE.DirectionalLight(0xa58cff, 0.7); rim.position.set(2.6, 2.6, -4); const inner = new THREE.PointLight(0xffffff, 0, 5, 1.5), front = new THREE.PointLight(0xffffff, 0, 3, 1.6); scene.add(new THREE.HemisphereLight(0xb8a0c8, 0x2a2018, 0.6), key, rim, inner, front);

  const TC = new THREE.Color(tint), HC = new THREE.Color(HOME[kind]), hue = HC.clone(), WHITE = new THREE.Color(0xfff4d8), tmp = new THREE.Color(), v = new THREE.Vector3();
  // ---------- the altar top: it takes the chest's shadow, the dark right under it and the light that falls out ----------
  const blot = (stops: [number, string][]) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!, g = x.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); };
  const flat = (w: number, d: number, m: THREE.Material, y: number) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); o.position.y = y; scene.add(o); return o; };
  const darkT = blot([[0, 'rgba(0,0,0,.95)'], [0.45, 'rgba(0,0,0,.8)'], [0.75, 'rgba(0,0,0,.28)'], [1, 'rgba(0,0,0,0)']]), glowT = blot([[0, '#fff'], [0.35, '#999'], [0.7, '#2a2a2a'], [1, '#000']]);
  const shadeM = new THREE.ShadowMaterial({ opacity: 0.7 }), darkM = new THREE.MeshBasicMaterial({ map: darkT, transparent: true, depthWrite: false }), poolM = new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false });
  const shade = flat(2 * CW, 1.3 * CW, shadeM, 0), dark = flat(CW * 1.12, CW * 0.72, darkM, 0.003), pool = flat(CW * 1.45, CW * 0.8, poolM, 0.006); shade.position.z = 0.6 * CW; pool.position.z = 0.36 * CW; /* the altar's far edge is just behind the chest */ shade.receiveShadow = true;

  // ---------- the light that comes out ----------
  const U = { uT: { value: 0 }, uC: { value: TC }, uP: { value: 0 }, uH: { value: 0 } };
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, uniforms: U,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vU; uniform float uT, uP, uH; uniform vec3 uC;
      float n(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(fract(sin(i*91.7)*4371.), fract(sin((i+1.)*91.7)*4371.), f); }
      void main(){ float y = vU.y, w = mix(.26, 1., y), x = (vU.x - .5) * 2. / w; if (abs(x) > 1.) discard;
        float side = 1. - smoothstep(.35, 1., abs(x)), top = smoothstep(uH, uH * .15, y), rays = .45 + .75 * n(x * 6. + uT * .5) * n(x * 13. - uT * .8 + 7.), dust = pow(n(x * 21. + 3.) * n(y * 26. - uT * 2.2 + floor(x * 21.) * 5.3), 5.) * 2.4;
        float a = side * top * (rays + dust) * uP, core = exp(-x * x * 9.) * smoothstep(.55, 0., y);
        vec3 c = mix(uC, vec3(1., .96, .86), clamp(core * .85, 0., 1.)) * a * (1. + core); gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0., 1.)); }` });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.2).translate(0, 2.1, 0), beamM); beam.position.set(0, 0.42, 0); beam.renderOrder = 5; scene.add(beam);
  const ringM = new THREE.MeshBasicMaterial({ color: TC, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72).rotateX(-Math.PI / 2), ringM); ring.position.y = 0.02; ring.renderOrder = 5; scene.add(ring);
  // sparks: short streaks along their own flight
  const MAX = 260, sp = Array.from({ length: MAX }, () => ({ t: 9, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 1, c: new THREE.Color() })), pos = new Float32Array(MAX * 6), col = new Float32Array(MAX * 6), pg = new THREE.BufferGeometry(); let next = 0;
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); const sm = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), lines = new THREE.LineSegments(pg, sm); lines.frustumCulled = false; lines.renderOrder = 6; scene.add(lines);
  const spray = (n: number, x: number, y: number, z: number, wide: number, up: number, c: THREE.Color, g = 1, area = 0) => { if (still) return; for (let i = 0; i < n; i++) { const q = sp[next++ % MAX], a = Math.random() * 6.283, s = Math.random(); Object.assign(q, { t: 0, life: 0.45 + Math.random() * 0.9, x: x + (Math.random() - 0.5) * area * 1.2, y, z: z + (Math.random() - 0.5) * area * 0.6, vx: Math.cos(a) * wide * s, vy: up * (0.35 + Math.random() * 0.75), vz: Math.sin(a) * wide * s, g }); q.c.copy(c).lerp(WHITE, Math.random() * 0.55); } };

  // ---------- state ----------
  let dead = false, last = performance.now(), T = 0, hopY = 0, hopV = 0, sq = 0, sqV = 0, lid = 0, lidV = 0, lidTo = 0, bolts = 0, boltsTo = 0, dial = 0, dialTo = 0, gear = 0, power = 0, powerTo = 0, reach = 0, ringT = 9, rise = 0, riseTo = 0, shake = 0, tremble = 0, tint01 = 0, tintTo = 0, down = 0, downTo = 0, yaw = YAW, open = false, lvlN = 0;
  let bAt = 0, bMs = 0, bFrom = 0; hopY = still || !drop ? 0 : 1.7;
  const mouthW = new THREE.Vector3(0, 0.62, 0);
  let W = 390, H = 844, P = { w: 0, h: 0, x: 0, y: 0 }, spot = SPOT.tall;
  const fit = () => { W = host.clientWidth || 390; H = host.clientHeight || 844; spot = W >= H ? SPOT.wide : SPOT.tall; const w = Math.max(W, H * spot.ar), h = w / spot.ar; P = { w, h, x: (W - w) / 2, y: (H - h) / 2 }; shade.scale.setScalar(spot.r / spot.w); gl.setPixelRatio(crisp(3)); gl.setSize(W, H, false); cam.aspect = W / H; };
  /** e 0: the altar where the picture has it; e 1: the view has sunk, the chest is at the foot of the screen. */
  const aim = () => {
    const e = down * down * (3 - 2 * down), near = (1 + (W >= H ? -0.24 : 0.05) * e) * (1 + 0.05 * Math.min(1, tremble * 8)), x0 = P.x + P.w * spot.x, y0 = P.y + P.h * spot.y, jx = shake > 0 && !still ? Math.sin(T * 71) * 7 * shake : 0, jy = shake > 0 && !still ? Math.cos(T * 63) * 7 * shake : 0;
    const x = x0 + (W / 2 - x0) * e + jx, y = y0 + (Math.max(y0, H * (W >= H ? 0.83 : 0.7)) - y0) * e + jy, unit = P.w * spot.w / CW * near;
    cam.fov = 360 / Math.PI * Math.atan(H / 2 / (unit * DIST)); cam.position.set(0, Math.sin(TILT) * DIST, Math.cos(TILT) * DIST); cam.lookAt(0, 0, 0); cam.setViewOffset(W, H, W / 2 - x, H / 2 - y, W, H); cam.updateProjectionMatrix();
    if (pic) { pic.style.transformOrigin = `${spot.x * 100}% ${spot.y * 100}%`; pic.style.transform = `translate(${x - x0}px, ${y - y0}px) scale(${near})`; }
  };
  const ro = new ResizeObserver(fit);
  const pace = paceGuard(fit);
  function frame(now: number) {
    if (dead) return; pace(); requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
    let dt = Math.min(0.06, (now - last) / 1000); last = now; T += dt; for (let left = dt; left > 1e-5; left -= 1 / 120) { const h = Math.min(left, 1 / 120); // the springs run on small steps, so a slow phone sees the same swing
      if (hopY > 0 || hopV > 0) { hopV -= 22 * h; hopY += hopV * h; if (hopY <= 0) { const hit = -hopV; hopY = 0; hopV = hit > 2.4 ? hit * 0.22 : 0; if (hit > 1.2) { sqV -= Math.min(5, hit * 0.8); shake = Math.max(shake, Math.min(1, hit / 7)); spray(Math.round(hit * 3), 0, 0.03, 0.2, 1.8, 0.8, tmp.set(0xc9b48a), 1, 1.3); } } }
      sqV += (-420 * sq - 19 * sqV) * h; sq += sqV * h; lidV += ((lidTo > 1 ? 62 : 300) * (lidTo - lid) - (lidTo > 1 ? 7.5 : 18) * lidV) * h; lid += lidV * h; if (lidTo > 1 && lid > 2.0) { lid = 2.0; lidV *= -0.35; } if (lid < 0) { lid = 0; lidV *= -0.3; } }
    const k = (r: number) => 1 - Math.exp(-dt * r); bolts += (boltsTo - bolts) * k(16); power += (powerTo - power) * k(powerTo > power ? 9 : 2.2); reach += ((open ? 1 : 0) - reach) * k(5); rise += (riseTo - rise) * k(3.2); shake = Math.max(0, shake - dt * 3.6); tint01 += (tintTo - tint01) * k(6); down += (downTo - down) * k(4.2); ringT += dt;
    let leak = 0; if (bMs && !open) { const u = Math.min(1, (now - bAt) / bMs); dialTo = bFrom + (1 - (1 - u) ** 3) * 6.283 * 5; tremble = 0.02 + 0.05 * u * u; leak = u; if (!still && Math.random() < dt * 34 * u) spray(1, (Math.random() - 0.5) * 1.2, 0.56, 0.44, 0.6, 1.2, HC); } else tremble = Math.max(0, tremble - dt * 0.3);
    dial += (dialTo - dial) * k(bMs ? 30 : 14); gear += dt * (0.4 + leak * 9 + (open ? 1.2 : 0)); 
    const shut = bMs && !open ? tremble * Math.max(0, Math.sin(now * 0.047)) : 0; hue.copy(HC).lerp(TC, tint01);
    chest.hue(tmp.copy(hue).multiplyScalar(0.85 + 0.5 * leak + 0.5 * Math.min(1, power))); chest.fire(power * 1.1); poolM.color.copy(hue).multiplyScalar((0.1 * leak + 0.34 * Math.min(1.6, power)) * (still ? 1 : 0.94 + 0.06 * Math.sin(T * 21)));
    chest.pose({ dial, gear, lid: lid + shut, bolts, yaw: yaw + (tremble && !still ? Math.sin(now * 0.061) * tremble * 0.25 : 0) });
    const lift = rise * (open ? 0 : 0.2) + 0, g = chest.group; g.position.set(0, hopY + lift, 0); darkM.opacity = 1 / (1 + 5 * (hopY + lift)); shadeM.opacity = 0.7 / (1 + 7 * (hopY + lift)); poolM.color.multiplyScalar(1 / (1 + 2 * (hopY + lift))); const S = 1 + sq * 0.05; g.scale.set(1 / Math.sqrt(S), S, 1 / Math.sqrt(S));
    const fl = still ? 1 : 0.92 + 0.08 * Math.sin(T * 21); inner.color.copy(hue).lerp(WHITE, 0.25); inner.position.set(0, 0.75 + lift, 0.05); inner.intensity = (leak * 1.4 + power * 5) * fl; front.color.copy(hue); front.position.set(0, 0.7, 1.1); front.intensity = (leak * 1.2 + power * 2.4) * fl;
    U.uT.value = still ? 1 : T; U.uP.value = power * 0.62 * fl * (1 - 0.2 * down); U.uH.value = 0.2 + 0.8 * reach; beam.visible = power > 0.01; beam.lookAt(cam.position.x, beam.position.y, cam.position.z);
    const ru = ringT / 0.75; ring.scale.setScalar(0.5 + 0.72 * Math.min(1, ru) ** 0.6); ringM.opacity = ru < 1 ? 0.8 * (1 - ru) : 0; ring.visible = ru < 1;
    if (open && !still && Math.random() < dt * (3 + 5 * lvlN)) spray(1, 0, 0.6, 0, 0.35, 1.5, TC, 0.12, 0.9);
    for (let i = 0; i < MAX; i++) { const q = sp[i], o = i * 6; q.t += dt; const a = q.t < q.life ? 1 - q.t / q.life : 0; if (a > 0) { q.vy -= 4.6 * q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0.02) { q.y = 0.02; q.vy *= -0.3; } }
      pos[o] = q.x; pos[o + 1] = q.y; pos[o + 2] = q.z; pos[o + 3] = q.x - q.vx * 0.035; pos[o + 4] = q.y - q.vy * 0.035; pos[o + 5] = q.z - q.vz * 0.035; col[o] = q.c.r * a * 1.7; col[o + 1] = q.c.g * a * 1.7; col[o + 2] = q.c.b * a * 1.7; col[o + 3] = col[o + 4] = col[o + 5] = 0; }
    pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
    aim(); gl.render(scene, cam);
  }
  host.append(el); ro.observe(host); fit(); aim(); last = performance.now(); requestAnimationFrame(frame);
  const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
  return {
    knock(i) { boltsTo = i + 1; dialTo += 2.094; if (still) { bolts = boltsTo; return; } hopV = 1.5 + i * 0.35; lidV += 1.6 + i * 0.9; const an = Math.PI * 2 * i / 3 - Math.PI / 6; spray(16, Math.sin(yaw) * 0.5 + Math.cos(an) * 0.3, 0.56 + Math.sin(an) * 0.3, 0.5, 1.7, 1.1, tmp.set(0xffc46a)); },
    build(ms) { bAt = performance.now(); bMs = still ? 0 : ms; bFrom = dialTo; boltsTo = 3; },
    async open(lvl) {
      lvlN = Math.max(0, Math.min(4, lvl | 0)); tintTo = 1; boltsTo = 3;
      if (still) { bMs = 0; open = true; lid = lidTo = 1.9; tint01 = 1; power = powerTo = 0.6; return; }
      if (lvlN >= 3) { riseTo = 1; await wait(lvlN === 4 ? 900 : 520); if (dead) return; }
      sqV -= 3.4; await wait(110); if (dead) return;
      open = true; bMs = 0; lidTo = 1.92; lidV += [9, 11, 13, 15, 13][lvlN]; hopV = [1.2, 1.5, 1.9, 2.3, 2.6][lvlN]; powerTo = [0.75, 0.95, 1.2, 1.5, 1.9][lvlN] * 1.35; ringT = lvlN >= 1 ? 0 : 9; shake = [0.2, 0.35, 0.6, 0.9, 1][lvlN];
      spray([26, 44, 70, 110, 170][lvlN], 0, 0.6, 0, 1.5, [2.4, 2.8, 3.2, 3.7, 4.2][lvlN], TC, 1, 0.8); await wait(260); powerTo = [0.5, 0.62, 0.78, 0.95, 1.15][lvlN]; await wait(lvlN >= 3 ? 260 : 80);
      if (lvlN >= 3 && !dead) { ringT = 0; spray(60, 0, 0.6, 0, 1.2, 3, WHITE, 0.8, 0.8); }
    },
    settle() { downTo = 1; if (still) down = 1; },
    mouth() { const e = down; down = downTo; aim(); cam.updateMatrixWorld(); v.copy(mouthW).project(cam); down = e; const r = host.getBoundingClientRect(); return { x: r.x + (v.x * 0.5 + 0.5) * r.width, y: r.y + (0.5 - v.y * 0.5) * r.height }; },
    dispose() { if (dead) return; dead = true; ro.disconnect(); chest.dispose(); shade.geometry.dispose(); dark.geometry.dispose(); pool.geometry.dispose(); shadeM.dispose(); darkM.dispose(); poolM.dispose(); darkT.dispose(); glowT.dispose(); beam.geometry.dispose(); beamM.dispose(); ring.geometry.dispose(); ringM.dispose(); pg.dispose(); sm.dispose(); env.dispose(); gl.dispose(); gl.forceContextLoss(); el.remove(); },
  };
}
