// @ts-nocheck: written by art-src/base3d/to-game.py from the trial page's engine. Change the page or the template, not this file.
// The whole base as one 3D scene: a baked mesh, three paintings thrown back onto it from the painter's place, wild land that is
// cleared by hand, buildings that change yards. No labels and no saves here: town3d.ts has them.
import * as T from 'three';
const AT = '/base3d/', V = 3, raw = h => new T.Color().setHex(h, T.LinearSRGBColorSpace);      // colours are ready for the screen as they are

async function bytes(url, from, to, told) {      // the real progress of the largest file
  const r = await fetch(url); if (!r.ok) throw Error(url);
  const total = +r.headers.get('content-length') || SIZE, rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; told(from + (to - from) * Math.min(1, n / total)); }
  return new Blob(parts);
}
const SIZE = 7e6;
function unpack(buf, [at], n, width, bits) {      // see pack() in art-src/base3d/bake.py
  const b = bits / 8, src = new Uint8Array(buf, at, n * width * b), out = bits === 32 ? new Uint32Array(n * width) : new Uint16Array(n * width);
  for (let c = 0; c < width; c++) { let v = 0; const o = c * n * b;
    for (let i = 0; i < n; i++) { let d = 0; for (let k = 0; k < b; k++) d |= src[o + k * n + i] << (8 * k);
      if (bits === 32) { d >>>= 0; v += (d >>> 1) ^ -(d & 1); } else v = (v + d) & 65535; out[i * width + c] = v; } }
  return out;
}

let kept = null;      // the mesh is unpacked once a visit; the renderer comes and goes with every run
const data = told => kept ??= bytes(AT + 'scene.dat?v=' + V, .05, .9, told).then(b => new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()).catch(e => { kept = null; throw e; });

/** opts: calm, hero (url), told(0..1), lost(), broke(land, heap), won(land), moved() after a new size, alive() */
export async function makeBase(stage, opts) {
  const calm = opts.calm, told = opts.told;
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); gl.outputColorSpace = T.LinearSRGBColorSpace; gl.setClearColor(0, 0); opts.made(() => { gl.dispose(); gl.forceContextLoss(); });
  const info = await (await fetch(AT + 'scene.json?v=' + V)).json(); told(.05);
  const buf = await data(told);
  const tex = {}; await Promise.all([...info.houses, 'paint', 'land', 'built', 'clouds'].map(async n => { const t = await new T.TextureLoader().loadAsync(AT + n + '.webp?v=' + V); t.flipY = !info.houses.includes(n); t.anisotropy = 4; t.colorSpace = T.NoColorSpace; tex[n] = t; }));
  told(1);

  const scene = new T.Scene(), world = new T.Group(), part = {}; world.rotation.x = -Math.PI / 2; scene.add(world);      // Blender's z is up
  const haze = new T.MeshBasicMaterial({ color: raw(0x3fb8d8), transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false });
  // The town was painted once in full detail from one place. That painting is thrown back onto the shapes from the same place;
  // whatever that place cannot see keeps the light that was baked into it. A second painting shows the same land with every yard
  // empty and every wild plot cleared: it is seen wherever a building has left, a heap is gone, or either used to hide the ground.
  const eye = new T.PerspectiveCamera(info.paint.fov, .5, 70, 160), A = info.paint.aim; eye.position.set(A[0], A[2] + Math.sin(info.paint.el) * 110, -A[1] + Math.cos(info.paint.el) * 110); eye.lookAt(A[0], A[2], -A[1]); eye.updateMatrixWorld(); eye.updateProjectionMatrix();
  const M0 = [-36, -26], MS = 74, MN = 296, mask = new T.DataTexture(new Uint8Array(MN * MN * 4), MN, MN); mask.magFilter = mask.minFilter = T.LinearFilter; mask.needsUpdate = true; let maskOf = '';
  const raggedAt = (x, z) => .9 * (Math.sin(x * 2.9 + 1.7 * Math.sin(z * 2.1)) * Math.sin(z * 3.3 + x) * .6 + Math.sin(x * 8.1 + z * 5.7) * .4), soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  function drawMask() {      // red: living land, green: bare ash; drawn again only when something changes
    const now_ = spots.map(k => k.w ? k.x.toFixed(2) + k.y.toFixed(2) + k.z.toFixed(1) + k.w.toFixed(2) : '').join(); if (now_ === maskOf) return; maskOf = now_; const d = mask.image.data; d.fill(0);
    for (const k of spots) if (k.w > 0) { const R = Math.abs(k.z), c = k.z < 0 ? 1 : 0, q = MS / MN, m = R + 1; const i0 = Math.max(0, Math.floor((k.x - m - M0[0]) / q)), i1 = Math.min(MN - 1, Math.ceil((k.x + m - M0[0]) / q)), j0 = Math.max(0, Math.floor((k.y - m - M0[1]) / q)), j1 = Math.min(MN - 1, Math.ceil((k.y + m - M0[1]) / q));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = M0[0] + (i + .5) * q, z = M0[1] + (j + .5) * q, v = 255 * k.w * (1 - soft(R * .62, R, Math.hypot(x - k.x, z - k.y) + (c ? raggedAt(x, z) : 0))), p = (j * MN + i) * 4 + c; if (v > d[p]) d[p] = v; } }
    mask.needsUpdate = true; }
  const deep = () => new T.WebGLRenderTarget(1536, 3072, { depthTexture: new T.DepthTexture(1536, 3072, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter }), seen = deep(), bare = deep(), full = deep();      // what the painter's eye sees now, with every yard empty, with every yard built on
  const SPOTS = 40, spots = Array.from({ length: SPOTS }, () => new T.Vector4(0, 0, 1, 0)), shades = Array.from({ length: 10 }, () => new T.Vector4(0, 0, 1, 0));      // where the second painting shows; where a moved building presses its shadow
  const uPaint = { value: new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse) }, uArt = { value: tex.paint }, uSeen = { value: seen.depthTexture }, uEye = { value: eye.position.clone() }, uOn = { value: 1 }, uTurn = { value: 0 }, uMist = { value: 99 }, uLand = { value: tex.land }, uBare = { value: bare.depthTexture }, uMask = { value: mask }, uShades = { value: shades };
  const painted = (n, e, mat) => { mat.onBeforeCompile = c => {
    Object.assign(c.uniforms, { uPaint, uMist, uArt: n.startsWith('new') ? { value: tex.built } : uArt, uSeen: n.startsWith('new') ? { value: full.depthTexture } : uSeen, uEye, uOn, uTurn, uLand, uBare, uMask, uShades, uRest: { value: part[n].children[0].userData.rest }, uGlow: part[n].userData.glow });
    c.vertexShader = c.vertexShader.replace('void main() {', 'uniform mat4 uRest; varying vec3 vRest;\nvoid main() { vRest = (uRest * vec4(position, 1.)).xyz;');
    c.fragmentShader = c.fragmentShader.replace('void main() {', `uniform mat4 uPaint; uniform sampler2D uArt, uLand; uniform highp sampler2D uSeen, uBare; uniform sampler2D uMask; uniform vec4 uShades[10]; uniform vec3 uEye; uniform float uOn, uTurn, uGlow, uMist; varying vec3 vRest;
      float dist(float d) { return 11200. / (160. - d * 90.); }
      void main() {`).replace('#include <opaque_fragment>', `
      vec4 q = uPaint * vec4(vRest, 1.); vec3 p = q.xyz / q.w * .5 + .5; float here = dist(p.z), near = 1e3; vec2 t = vec2(1.4 / 1536., 1.4 / 3072.);
      // next to something nearer the painting may carry its rim: read the colour a little further away from it
      vec2 off = vec2(0.); float d0 = dist(texture2D(uSeen, p.xy).r); near = d0;
      float a1 = dist(texture2D(uSeen, p.xy + vec2(t.x * 2., 0.)).r), a2 = dist(texture2D(uSeen, p.xy - vec2(t.x * 2., 0.)).r), a3 = dist(texture2D(uSeen, p.xy + vec2(0., t.y * 2.)).r), a4 = dist(texture2D(uSeen, p.xy - vec2(0., t.y * 2.)).r);
      off.x = step(a2, here - .4) - step(a1, here - .4); off.y = step(a4, here - .4) - step(a3, here - .4);
      // and at its own rim, a little further in, so that no sky sticks to it
      vec2 rim = vec2(step(here + 2., a2) - step(here + 2., a1), step(here + 2., a4) - step(here + 2., a3));
      vec3 flat_ = normalize(cross(dFdx(vRest), dFdy(vRest))); float face = abs(dot(flat_, normalize(uEye - vRest)));
      // standing where the painting was made from, every visible point is a painted one
      float frame_ = step(.004, p.y) * step(.002, p.x) * step(p.x, .998), hid = smoothstep(.22, .6, here - near), ok = uOn * mix(1., (1. - hid) * smoothstep(${n === 'town' ? '.06, .2' : '.015, .07'}, face), uTurn) * frame_;
      vec3 own = pow(outgoingLight, vec3(1.12)) * vec3(${info.paint.tint}); ${n === 'town' ? `if (vRest.y < 9.) { vec3 f = abs(flat_); vec2 u = vec2(f.x > f.z ? vRest.z : vRest.x, vRest.y) / vec2(5.2, 6.4); u = abs(fract(u * .5) * 2. - 1.); own = mix(own, texture2D(uArt, vec2(${info.paint.rock[0]} + ${info.paint.rock[1]} * u.x, ${info.paint.rock[2]} + ${info.paint.rock[3]} * u.y)).rgb * (.6 + .5 * dot(own, vec3(.7))), smoothstep(.75, .5, f.y)); }` : ''}
      own = mix(own, texture2D(uArt, p.xy, 5.).rgb, .5 * frame_);      // the unseen takes the colour of its surroundings
      vec2 at = p.xy + (off * uTurn + rim) * t * 2.5; vec3 art = texture2D(uArt, at).rgb;
      ${n === 'town' ? `vec4 m_ = texture2D(uMask, (vRest.xz - vec2(${M0[0]}., ${M0[1]}.)) / ${MS}.); float open_ = m_.r, alive = m_.r, ash_ = m_.g;
      open_ = max(open_, ash_); float free_ = frame_ * uOn * (1. - smoothstep(.22, .6, here - dist(texture2D(uBare, p.xy).r))); open_ = max(open_ * free_, smoothstep(.45, .9, here - d0) * free_);
      vec3 land_ = texture2D(uLand, p.xy).rgb; float g_ = dot(land_, vec3(.3, .59, .11)); land_ = mix(mix(land_, vec3(g_) * vec3(1., .95, .9), .5) * .84, land_, max(alive, 1. - step(.001, ash_))); art = mix(art, land_, open_); ok = max(ok, open_ * mix(1., smoothstep(.06, .2, face), uTurn));` : ''}
      outgoingLight = mix(own, art, ok) + uGlow * (vec3(.05, .13, .16) + vec3(.2, .5, .56) * pow(1. - face, 3.));
      ${n === 'town' ? `for (int i = 0; i < 10; i++) { vec4 k = uShades[i]; if (k.w > 0.) outgoingLight *= 1. - k.w * (1. - smoothstep(k.z * .55, k.z * 1.15, length((vRest.xz - k.xy) * vec2(.85, 1.1)))); }` : ''}
      { float far_ = smoothstep(uMist - 1.6, uMist + 1.6, vRest.z + .14 * vRest.x + .5 * sin(vRest.x * 1.1)); float g_ = dot(outgoingLight, vec3(.3, .59, .11)); float red_ = max(smoothstep(.05, .3, outgoingLight.r - 1.5 * max(outgoingLight.g, outgoingLight.b)), max(smoothstep(.06, .3, outgoingLight.g - 1.45 * max(outgoingLight.r, outgoingLight.b)), smoothstep(.06, .3, outgoingLight.b - 1.5 * max(outgoingLight.g, outgoingLight.r)))); outgoingLight = mix(outgoingLight, vec3(.05, .05, .095) + g_ * vec3(.40, .37, .47), far_ * (.86 - .5 * red_)); }
      #include <opaque_fragment>` + (n === 'town' ? `
      float shore = smoothstep(${info.paint.shore[0]}, ${info.paint.shore[1]}, vRest.y); gl_FragColor.rgb = mix(vec3(.05, .07, .14), gl_FragColor.rgb, .25 + .75 * shore); gl_FragColor.a = shore;
      // where the painting ends the land goes on into the mist: nobody has been there yet
      float ragged = .5 + .5 * sin(vRest.z * 1.7 + sin(vRest.x * 2.3) * 1.4) * sin(vRest.y * 2.1 + vRest.z * .6), side_ = min(min(p.x, 1. - p.x), p.y * 1.4); float rough_ = clamp(.5 + .28 * sin(p.y * 21. + step(.5, p.x) * 2.1 + p.x * 17.) + .16 * sin(p.y * 47. + p.x * 39. + 2. * sin(p.y * 19.)) + .06 * sin(p.y * 131. + p.x * 113. + 1.5 * sin(p.y * 71.)) + .1 * (ragged - .5), 0., 1.);
      { vec2 q_ = vRest.xz - vec2(13.6, -10.6); float d_ = dot(q_, vec2(.968, .25)), k_ = dot(q_, vec2(.25, -.968)); if (d_ > .12 && abs(k_) < 1.8 && vRest.y < 4.25) discard; }
      ` : n.startsWith('cover') ? ` { float ragged = .5 + .5 * sin(vRest.z * 1.7 + sin(vRest.x * 2.3) * 1.4) * sin(vRest.y * 2.1 + vRest.z * .6), side_ = min(min(p.x, 1. - p.x), p.y * 1.4); float rough_ = clamp(.5 + .28 * sin(p.y * 21. + step(.5, p.x) * 2.1 + p.x * 17.) + .16 * sin(p.y * 47. + p.x * 39. + 2. * sin(p.y * 19.)) + .06 * sin(p.y * 131. + p.x * 113. + 1.5 * sin(p.y * 71.)) + .1 * (ragged - .5), 0., 1.);  }` : '')); }; mat.customProgramCacheKey = () => n; return mat; };
  // the fall: one soft sheet from the brook's lip into the mist
  const curtain = { uT: { value: 0 } }; { const v = [], uv = [], ix = [], N = 12, M = 24; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const t = j / M, k = i / N * 2 - 1, w = .62 * (1 + .7 * t), d = .02 + .8 * Math.sqrt(t) + .16 * (1 - k * k); v.push(13.6 + .968 * d + .25 * k * w, 4.2 - 7 * t, -10.6 + .25 * d - .968 * k * w); uv.push(i / N, t); if (i < N && j < M) { const a = j * (N + 1) + i; ix.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: curtain, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 u; uniform float uT;
      float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main() { float s = .6 * n(vec2(u.x * 13., u.y * 5. - uT * 1.1)) + .4 * n(vec2(u.x * 34., u.y * 11. - uT * 2.)), e = .5 * n(vec2(3., u.y * 9. - uT)) * u.y; float side = smoothstep(e * .35, e * .35 + .16, u.x) * (1. - smoothstep(.84 - e * .35, 1. - e * .35, u.x));
        gl_FragColor = vec4(mix(vec3(.16, .42, .62), vec3(.86, .95, 1.), smoothstep(.25, .8, s + .25 * (1. - smoothstep(0., .08, u.y)))), side * (.93 - .5 * u.y * (1. - s)) * (1. - smoothstep(.55, 1., u.y)) * smoothstep(0., .035, u.y)); }` })); m.renderOrder = 1; scene.add(m); }
  let tris = 0;
  for (const [n, e] of Object.entries(info.parts)) {
    const g = new T.BufferGeometry(), q = unpack(buf, e.pos, e.n, 3, 16); g.setAttribute('position', new T.BufferAttribute(pad(q, 3), 4, true));
    if (e.uv) g.setAttribute('uv', new T.BufferAttribute(flipV(unpack(buf, e.uv, e.n, 2, 16)), 2, true));
    else { const s = new Uint8Array(buf, e.col[0], e.n * 3), c = new Uint8Array(e.n * 4); for (let i = 0; i < e.n; i++) { c[i * 4] = s[i]; c[i * 4 + 1] = s[e.n + i]; c[i * 4 + 2] = s[2 * e.n + i]; c[i * 4 + 3] = 255; } g.setAttribute('color', new T.BufferAttribute(c, 4, true)); }
    g.setIndex(new T.BufferAttribute(unpack(buf, e.idx, e.tris * 3, 1, 32), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(.5, .5, .5), .87);
    const m = new T.Mesh(g, n.startsWith('haze') ? haze : painted(n, e, e.uv ? new T.MeshBasicMaterial({ map: tex[n] }) : new T.MeshBasicMaterial(n === 'town' ? { vertexColors: true, side: T.DoubleSide, transparent: true, forceSinglePass: true } : { vertexColors: true, side: T.DoubleSide }))); m.scale.set(...e.size.map(v => v || 1e-3)); m.position.set(...e.lo);
    const p = new T.Group(); p.add(m); p.position.set(...e.at); p.userData.at = e.at; p.userData.glow = { value: 0 }; if (n === 'town') m.renderOrder = -1; world.add(p); part[n] = p; tris += e.tris;
  }
  const banks = [[-33, -22, 128, -1, -3, .8], [-37, 24, 104, 1, 3, .9]].map(([edge, near, wide, side, order, op]) => {      // clouds below: one bank behind the rock, one before it
    const tall = wide * .39, m = new T.Mesh(new T.PlaneGeometry(wide, tall), new T.MeshBasicMaterial({ map: tex.clouds, transparent: true, depthWrite: false, opacity: op, side: T.DoubleSide })); m.quaternion.copy(eye.quaternion);
    m.position.set(0, edge + tall * .17 - tall / 2, near).applyQuaternion(eye.quaternion).add(new T.Vector3(A[0], A[2], -A[1])); m.scale.x = side; m.renderOrder = order; m.userData.at = m.position.x; m.visible = false; scene.add(m); return m; });
  world.updateMatrixWorld(true); for (const p of Object.values(part)) p.children[0].userData.rest = p.children[0].matrixWorld.clone();
  const thin = Object.keys(part).filter(n => n.startsWith('haze')), fresh = Object.keys(part).filter(n => n.startsWith('new')); for (const n of [...thin, ...fresh]) part[n].visible = false;
  const loose = Object.keys(part).filter(n => n !== 'town' && n !== 'film' && !n.startsWith('barge') && !n.startsWith('haze') && !n.startsWith('new') && !n.startsWith('spin'));
  scene.overrideMaterial = new T.MeshBasicMaterial({ side: T.DoubleSide }); gl.setRenderTarget(seen); gl.clear(); gl.render(scene, eye); for (const n of loose) part[n].visible = false; gl.setRenderTarget(bare); gl.clear(); gl.render(scene, eye); for (const n of [...loose, ...fresh]) part[n].visible = !n.startsWith('cover'); gl.setRenderTarget(full); gl.clear(); gl.render(scene, eye); for (const n of loose) part[n].visible = true; for (const n of fresh) part[n].visible = false; gl.setRenderTarget(null); scene.overrideMaterial = null; for (const n of thin) part[n].visible = true; for (const m of banks) m.visible = true;
  gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); opts.lost(); });
  stage.append(gl.domElement); gl.domElement.setAttribute('aria-hidden', 'true');

  const FAR = 110, cam = new T.PerspectiveCamera(20, 1, 60, 200), home = { ...info.home }, now = { ...home }, to = { ...home }; let fit = 20, W = 1, H = 1, jolt = 0;      // fit: half the height that the whole view shows
  const cl = (v, a, b) => Math.min(b, Math.max(a, v));
  let ratio = Math.min(devicePixelRatio, 2), slow = 0;      // a slow phone gets fewer points, not a slower picture
  function size() { W = stage.clientWidth; H = stage.clientHeight; gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H; fit = cl(info.frame[0] / cam.aspect, 27.5, info.frame[1]); const z = 1; if (to.zoom === home.zoom) to.zoom = now.zoom = z; home.zoom = z; }
  const ro = new ResizeObserver(() => { size(); opts.moved(); }); ro.observe(stage); size();
  // the view goes no lower than the next land: what lies further is not yet of any use
  const lowest = h_ => { const d = lands.find(q => q.state !== 'open'); return d ? d.at[1] - 7 + h_ * .8 / .788 : -99; };
  function place() {
    for (const k in to) { to.az = cl(to.az, -4.5, 4.5); to.el = cl(to.el, 49, 55); to.zoom = cl(to.zoom, 1, 4 * home.zoom); const h_ = fit / to.zoom, rx = Math.max(0, info.frame[0] - h_ * cam.aspect), ry = Math.max(0, info.frame[1] + 1 - h_) / .788, low_ = lowest(h_); to.x = cl(to.x, A[0] - rx, A[0] + rx); to.y = cl(to.y, Math.min(A[1] + ry, Math.max(A[1] - ry, low_) - h_ * (lands.some(q => q.state === 'siege') ? .9 : .3)), A[1] + ry); now[k] += (to[k] - now[k]) * (calm ? 1 : .18); }
    // near and far are a matter of the lens, not of walking: the camera stays on the painter's place and only turns around the town
    const a = now.az * Math.PI / 180, e = now.el * Math.PI / 180, half = fit / now.zoom; cam.position.set(A[0] + Math.sin(a) * Math.cos(e) * FAR, A[2] + Math.sin(e) * FAR, -A[1] + Math.cos(a) * Math.cos(e) * FAR); cam.lookAt(A[0], A[2], -A[1]); cam.updateMatrixWorld();
    cam.fov = 2 * Math.atan(half / FAR) * 180 / Math.PI; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = (now.x - A[0]) / (half * cam.aspect); cam.projectionMatrix.elements[9] = (now.y - A[1]) * Math.sin(e) / half - (cam.aspect > 1 ? .08 : .01) + jolt * .006 * Math.sin(jolt * 19); jolt = jolt > .03 ? jolt * .86 : 0;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    uTurn.value = cl((cam.position.distanceTo(eye.position) - .25) / 2, 0, 1);
  }

  const mark = () => opts.moved();
  // ---- the living part: wild plots are cleared by hand, buildings move from yard to yard ----
  const lots = info.lots.map((l, i) => ({ ...l, i, on: info.houses[i] ?? null, land: l.w ?? -1 })), lands = info.lands.map((l, i) => ({ ...l, i, left: l.heaps, state: 'shut' }));
  const spotOf = i => spots[i], v3 = new T.Vector3(), tween = []; let held = null;
  const on = (o, x, y, z) => { v3.set(x, z, -y).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
  const move = (ms, step, end) => { if (calm) ms = 1; tween.push({ t0: performance.now(), ms, step, end }); };
  const out = k => 1 - (1 - k) ** 3, io = k => k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
  const bits = n => Object.keys(part).filter(k => k === n || k === 'yard-' + n);
  const puffs = Array.from({ length: 36 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: dustPic(), transparent: true, opacity: 0, depthWrite: false })); m.visible = false; scene.add(m); return m; }); let pi = 0;
  function dust(x, y, z, r, n) { if (!calm) for (let i = 0; i < n; i++) { const m = puffs[pi++ % puffs.length], a = i / n * 6.28 + Math.random(), s0 = r * (.5 + Math.random() * .5); m.visible = true; m.material.rotation = a; m.material.color.setHex(i % 3 ? 0xb8a58c : 0x8d8378, T.LinearSRGBColorSpace);
    move(650 + Math.random() * 350, k => { const e = out(k); m.position.set(x + Math.cos(a) * r * e, z + .3 + r * .55 * e * (i % 2 ? 1 : .5), -y + Math.sin(a) * r * .7 * e); m.scale.setScalar(s0 * (.6 + 1.5 * e)); m.material.opacity = .62 * (1 - k) ** 1.4; }, () => m.visible = false); } }
  const gone = p => { p.visible = false; };
const closed = l => l.land >= 0 && lands[l.land].state !== 'open';
  const cover = (d, j) => part['cover' + d.i + j], coverSpot = (d, j) => spotOf(10 + d.i * 9 + j);
  // ---- Durgan, the game's own hero: he runs to the heap that was tapped and breaks it with his hammer ----
  const glare = (hex, n) => Array.from({ length: n }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: dustPic(), color: hex, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T.AdditiveBlending })); m.visible = false; m.renderOrder = 5; scene.add(m); return m; });
  const fires = glare(0xff5a1c, lands.length * 3), sparks = glare(0xffb050, 14), flash = glare(0xffd9a0, 1)[0], won = glare(0x4f8dff, 2);
  const EMBER = [[0xff5a1c, [.95, .16, .06]], [0x2fae52, [.10, .62, .22]], [0x7a3cff, [.42, .16, .95]]];      // red iron, pale fire in bones, violet in black rock
  fires.forEach((m, k) => m.material.color.setHex(EMBER[Math.floor(k / 3) % 3][0]));
  function burn(t) { lands.forEach((d, i) => { const a = gateAt(d), live = d.state === 'shut' || d.state === 'siege', first = lands.findIndex(q => q.state !== 'open') === i; [[-2.45, .2, 5.3, 3.4], [2.45, .2, 5.3, 3.4], [0, -1.6, 3.1, 4.6]].forEach(([x, y, z, r], j) => { const m = fires[i * 3 + j]; m.visible = live; if (!live) return; const f = calm ? 1 : 1 + .16 * Math.sin(t * 7 + j * 2.1 + i) + .08 * Math.sin(t * 13 + j); m.position.set(a[0] + x, a[2] + z, -a[1] - y); m.scale.setScalar(r * (.94 + .06 * f)); m.material.opacity = (first ? j === 2 ? .13 * (d.hp ?? 4) / 4 : .42 : .2) * f; }); }); }
  function strikeAt(x, y, z) { if (calm) return; for (const m of sparks) { const a = Math.random() * 6.28, v = 1.2 + Math.random() * 2.6; m.visible = true; move(380 + Math.random() * 220, k => { m.position.set(x + Math.cos(a) * v * out(k), z + 1.6 * Math.sin(3.14 * k) * Math.random() ** .1 + Math.abs(Math.sin(a)) * v * .5 * k, -y + .4); m.scale.setScalar(.75 * (1 - k) + .1); m.material.opacity = 1 - k * k; }, () => { m.visible = false; }); } jolt = 1; }
  function shine(m, x, y, z, r, ms) { m.visible = true; m.position.set(x, z, -y); move(ms, k => { m.scale.setScalar(r * (.35 + .65 * out(k))); m.material.opacity = calm ? 0 : (1 - k) ** 1.6; }, () => { m.visible = false; }); }
  const beams = [-2.45, 2.45].map(x => { const g = new T.PlaneGeometry(1, 1).translate(0, .5, 0), u = { uT: { value: 0 }, uC: { value: new T.Color() }, uO: { value: 0 } }, m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 u; uniform float uT, uO; uniform vec3 uC; float h(float n) { return fract(sin(n * 41.7) * 43758.5); } float n1(float x) { float i = floor(x), f = fract(x); f *= f * (3. - 2. * f); return mix(h(i), h(i + 1.), f); }
      void main() { float wide = mix(.34, 1., sqrt(u.y)), x = abs(u.x * 2. - 1.) / wide, body = exp(-x * x * 5.) * smoothstep(1., .5, x), core = exp(-x * x * 40.); float smoke = .55 + .45 * n1(u.y * 6. - uT * 1.3 + n1(u.x * 5. + uT * .4) * 2.);
        gl_FragColor = vec4((uC * body * smoke + mix(uC, vec3(1., .85, .7), .5) * core * .5) * pow(1. - u.y, 1.5) * smoothstep(0., .05, u.y) * uO, 1.); }` })); m.visible = false; m.renderOrder = 4; m.quaternion.copy(eye.quaternion); m.userData.x = x; scene.add(m); return m; });
  let beamOn = 0, beamWon = 0, beamAt = null, beamOf = 0;
  function light(t, dt) { const d = lands.find(q => q.state === 'shut' || q.state === 'siege'), fresh_ = lands.find(q => q.state === 'free'); if (d && !fresh_ && !beamWon) { beamAt = gateAt(d); beamOf = lands.indexOf(d); } const goal = d && !fresh_ && !beamWon ? d.state === 'siege' ? .3 + .14 * (d.hp ?? 4) : 1 : 0; beamOn += (goal - beamOn) * (calm ? 1 : Math.min(1, dt * 3)); if (beamWon) beamWon = Math.max(0, beamWon - dt / 2.2);
    for (const m of beams) { const u = m.material.uniforms, o = beamWon ? Math.min(1, beamWon * 2.2) * 1.3 : beamOn; m.visible = o > .02 && !!beamAt; if (!m.visible) continue; m.position.set(beamAt[0] + m.userData.x, beamAt[2] + 5, -beamAt[1]); m.scale.set(3.4, beamWon ? 15 : 9 + 2 * beamOn, 1); u.uT.value = calm ? 2 : t; u.uO.value = o * (calm ? .8 : .8 + .1 * Math.sin(t * 5 + m.userData.x)); u.uC.value.setRGB(...(beamWon ? [.12, .5, .8] : EMBER[beamOf % 3][1])); } }
  let size0; const man = { at: null, yaw: 0, go: [], act: null, hit: 0, rest: 0 }, foot = new T.Mesh(new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: dustPic(), color: raw(0), transparent: true, opacity: .6, depthWrite: false })); foot.visible = false; scene.add(foot);
  scene.add(new T.HemisphereLight(raw(0xcfd6ff), raw(0x8a6a50), 2.3)); { const sun = new T.DirectionalLight(raw(0xffcf9a), 4.2); sun.position.set(-8, 10, 5); scene.add(sun); }
  import('../hero3d').then(m => m.heroActor(opts.hero, 3)).then(h => { if (!h) return; man.h = h; h.root.visible = false; scene.add(h.root); h.ready.then(() => h.root.traverse(o => { const q = o.material; if (!q?.map) return; q.map.colorSpace = T.NoColorSpace; q.map.needsUpdate = true; q.metalness = .1; q.roughness = .75; q.envMap = null; if (q.emissive && !q.emissiveMap) { q.emissive.setRGB(1, 1, 1); q.emissiveMap = q.map; q.emissiveIntensity = .3; } q.needsUpdate = true; })); })      // the page's colours are ready for the screen, so are his
    .catch(() => { /* the heaps then fall to the finger alone */ });
  const rings = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.RingGeometry(1.25, 1.5, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: raw(0xffb35c), transparent: true, opacity: .95, depthTest: false, depthWrite: false })); m.visible = false; m.renderOrder = 5; scene.add(m); return m; });
  const next = d => { for (let j = 0; j < d.heaps; j++) { const q = cover(d, j).userData; if (!q.off && !q.due) return j; } return -1; };
  function call(d, j) {      // one order after another; without him, or with less motion, the heap falls at once
    const p = cover(d, j); if (!p?.visible || p.userData.off || p.userData.due) return; if (!man.h || !man.at || calm) return breakHeap(d, j); p.userData.due = true; const a = p.userData.at, m = rings[j]; m.position.set(a[0], a[2] + .5, -a[1]); m.visible = true; man.go.push({ d, j, at: a }); mark();
  }
  function enter(d) { if (!man.h) return; const g = cover(d, 'g').userData.at; if (!man.at || man.land !== d.i) man.at = [g[0], g[1]]; man.land = d.i; man.act = null; man.z = d.z; man.go = [{ d, at: [g[0] + (d.at[0] - g[0]) * .3, g[1] + (d.at[1] - g[1]) * .3] }]; if (calm) { man.at = [...man.go[0].at]; man.go = []; } man.h.root.visible = foot.visible = true; }
  function stride(dt) {
    const h = man.h; if (!h || !man.at) return; const g = man.act ?? man.go[0]; let run = false, blow = false, sp;
    if (man.act) { man.hit -= dt; if (man.hit <= 0 && !man.done) { man.done = true; g.smite ? g.smite() : breakHeap(g.d, g.j); } if (man.hit < -.32) man.act = null; }
    else if (g?.leap) { g.from ??= [...man.at, man.z]; const k = g.k = Math.min(1, (g.k ?? 0) + dt / .62), l = (i) => g.from[i] + (g.leap[i] - g.from[i]) * k; man.at = [l(0), l(1)]; man.z = l(2) + 2.4 * Math.sin(Math.PI * k); man.yaw = 0; if (k === 1) { man.go.shift(); dust(...g.leap, 1.4, 6); } }
    else if (g?.smite) { man.go.shift(); man.act = g; man.done = false; man.hit = h.strikeAt + .06; man.yaw = 0; blow = true; }
    else if (g) { const dx = g.at[0] - man.at[0], dy = g.at[1] - man.at[1], L = Math.hypot(dx, dy), stop = g.j === undefined ? .1 : 1.7; man.yaw = Math.atan2(dx, -dy); man.z += (g.d.z - man.z) * Math.min(1, dt * 5);
      if (L > stop) { const st = Math.min(L - stop + .01, dt * 7.5); man.at[0] += dx / L * st; man.at[1] += dy / L * st; run = true; sp = 7.5; } else { man.go.shift(); if (g.j !== undefined) { man.act = g; man.done = false; man.hit = h.strikeAt + .06; blow = true; } } }
    man.big = (man.big ?? 1) + ((lands.some(q => q.state === 'siege') ? 1.4 : 1) - (man.big ?? 1)) * Math.min(1, dt * 5); size0 ??= h.root.scale.x; h.root.scale.setScalar(size0 * man.big); h.root.position.x = man.at[0]; h.root.position.z = -man.at[1]; h.root.position.y = man.z + .22; h.step(dt, run, man.yaw, blow, 1, sp, man.act ? man.yaw : undefined); foot.position.set(man.at[0], man.z + .3, -man.at[1]); foot.scale.set(.95, 1, .7);
  }
  function breakHeap(d, j) {
    const p = cover(d, j); if (!p?.visible || p.userData.off) return; p.userData.off = true; rings[j].visible = false; d.left--; const a = p.userData.at, s = coverSpot(d, j); s.set(a[0], -a[1], -3.9, 0); dust(a[0], a[1], a[2] + .4, 2.4, 11);
    move(420, k => { const e = k * k; p.scale.setScalar(1 - e * .7); p.position.z = a[2] - e * 2.4; p.rotation.z = e * .4; s.w = out(k); }, () => { gone(p); s.w = 1; if (!d.left) opened(d); }); opts.broke(d.i, j); mark();
  }

  function opened(d) {
    d.state = 'open'; Object.assign(to, { az: 0, zoom: 1, x: 0, y: d.at[1] + 2 }); const s = spotOf(37 + d.i);      /* both new yards come into sight */
    for (const l of lots) if (l.land === d.i) dust(l.c[0], l.c[1], l.z, 2.6, 8); s.set(d.at[0], -d.at[1], Math.max(...d.r) * 1.15, 0);
    move(1400, k => { s.w = io(k); }, () => { for (let j = 0; j < 9; j++) coverSpot(d, j).w = 0; mark(); });
  }
  const BLOWS = 4, gateAt = d => cover(d, 'g').userData.at;
  function siege(d) {      // the first tap: he runs down the street and leaps on the gate; every tap after that is a blow
    const a = gateAt(d); if (d.state === 'shut') { d.state = 'siege'; d.hp = BLOWS; near(d); to.zoom = 2.3 * (H > W ? 1 : .85); to.x = 0; to.y = a[1] - 2.2;
      if (man.h && !calm) { man.at = [a[0], a[1] + 9]; man.z = a[2]; man.land = d.i; man.act = null; man.go = [{ d: { z: a[2] }, at: [a[0], a[1] + 3.2] }, { leap: [a[0], a[1] - .5, a[2] + 4.55] }]; man.h.root.visible = foot.visible = true; } }
    if (d.state !== 'siege' || (d.due = (d.due ?? 0) + 1) > BLOWS) return; if (man.h && man.at && !calm) man.go.push({ smite: () => blowOn(d) }); else blowOn(d); mark();
  }
  function blowOn(d) {
    const p = cover(d, 'g'), a = gateAt(d); d.hp--; dust(a[0], a[1] - 1.4, a[2] + 3.4, 2.2, 7); strikeAt(a[0], a[1] - 1.6, a[2] + 4.2); if (!d.hp) return gateOf(d);
    move(260, k => { p.position.x = a[0] + Math.sin(k * 25) * .16 * (1 - k); p.position.z = a[2] - (BLOWS - d.hp) * .1; p.rotation.y = (BLOWS - d.hp) * (d.hp % 2 ? .012 : -.012); }); mark();
  }
  function gateOf(d) { const p = cover(d, 'g'), a = gateAt(d); if (d.state === 'free' || d.state === 'open') return; d.state = 'free'; p.userData.off = true; opts.won(d.i); const s = coverSpot(d, 8), z0 = p.position.z; dust(a[0], a[1] - 1.6, a[2], 3.8, 22); shine(flash, a[0], a[1] - 1.6, a[2] + 3, 15, 800); if (!calm) { beamAt = [...a]; beamWon = 1; } [-2.45, 2.45].forEach((x, j) => setTimeout(() => shine(won[j], a[0] + x, a[1] - 1.4, a[2] + 2.4, 7, 1300), calm ? 0 : 700)); s.set(a[0], -a[1] + .6, -4.4, 0); move(900, k => { p.position.z = z0 - 7 * k * k; p.rotation.y = .1 * Math.sin(k * 6); s.w = k; }, () => gone(p));
    if (man.h && !calm && man.at) man.go = [{ leap: [d.at[0], a[1] - 4.2, d.z] }]; else enter(d); if (calm) { near(d); mark(); } else { mark(); setTimeout(() => { if (d.state === 'free' && !held) { near(d); to.zoom = 1.35; } }, 1300); } }
  const lead = () => {};      // the whole land is in sight
  const near = d => { to.az = 0; to.zoom = 1; to.y = d.at[1] + 2; to.x = d.at[0]; };
  /** shut -> siege (four strikes) -> free (the gate is down, heaps can be broken) -> open; `done` is a bit for every heap broken before */
  function land(i, state, done = 0) {
    const d = lands[i]; if (d.state === 'open' || (d.state === state && state !== 'free')) return;
    if (state === 'open') { for (let j = 0; j < d.heaps; j++) { cover(d, j).userData.off = true; gone(cover(d, j)); } const g = cover(d, 'g'); if (g) { g.userData.off = true; gone(g); } d.left = 0; d.state = 'open'; spotOf(37 + i).set(d.at[0], -d.at[1], Math.max(...d.r) * 1.15, 1); return; }
    if (state !== 'free' || d.state !== 'shut') return; d.state = 'free'; const g = cover(d, 'g'), a = g.userData.at; g.userData.off = true; gone(g); coverSpot(d, 8).set(a[0], -a[1] + .6, -4.4, 1);
    for (let j = 0; j < d.heaps; j++) if (done >> j & 1) { const p = cover(d, j), q = p.userData.at; p.userData.off = true; gone(p); d.left--; coverSpot(d, j).set(q[0], -q[1], -3.9, 1); }
    if (!d.left) opened(d);
  }
  const homeOf = name => name.startsWith('new') ? +name.slice(3) : info.houses.indexOf(name);
  const fits = (name, l) => Math.min(1, l.r / lots[homeOf(name)].r * 1.08), glow = (name, v) => { for (const n of bits(name)) part[n].userData.glow.value = v; };      // a small yard takes a smaller building
  function fly(name, from, l) {
    const home_ = lots[homeOf(name)], sc = fits(name, l), s1 = part[name].scale.x, fresh_ = name.startsWith('new'), dx = l.c[0] - home_.c[0] * sc, dy = l.c[1] - home_.c[1] * sc, dz = l.z - home_.z * sc, P = bits(name).map(n => part[n]), s0 = P.map(p => p.position.clone()), sh = shades[homeOf(name)], back = l === home_ && !fresh_, w0 = sh.w;
    const a = spotOf(from.i), b = spotOf(l.i); if (from === home_ && !fresh_) a.set(from.c[0], -from.c[1], from.r * 1.3, 0);
    move(1100, k => { const e = io(k); P.forEach((p, i) => { const at = p.userData.at; p.position.set(s0[i].x + (at[0] * sc + dx - s0[i].x) * e, s0[i].y + (at[1] * sc + dy - s0[i].y) * e, s0[i].z + (at[2] * sc + dz - s0[i].z) * e + 3.4 * Math.sin(Math.PI * k)); p.scale.setScalar(s1 + (sc - s1) * e); }); if (from === home_ && !fresh_) a.w = Math.min(1, k * 3); if (back) b.w = Math.max(0, 1 - k * 1.2); sh.set(l.c[0] + .5, -l.c[1] - .1, l.r * .66, back ? w0 * (1 - k) : .42 * k * k); },
      () => { P.forEach(p => { p.userData.z0 = p.position.z; }); dust(l.c[0], l.c[1], l.z, 3.2, 10); mark(); }); mark();
  }
  for (const p of Object.values(part)) p.userData.z0 = p.position.z;
  for (const l of lots) if (l.on && l.on !== 'keep') { l.on = null; for (const n of bits(info.houses[l.i])) part[n].visible = false; spotOf(l.i).set(l.c[0], -l.c[1], l.r * 1.3, 1); }      // the town says who lives where
  /** puts a building on a yard at once; null takes it away */
  function stand(name, i, tall = 1) {
    const was = lots.find(l => l.on === name), l = i === null ? null : lots[i], h = lots[homeOf(name)], own = !name.startsWith('new'); if (was) was.on = null;
    if (!l) { for (const n of bits(name)) part[n].visible = false; if (own) spotOf(h.i).set(h.c[0], -h.c[1], h.r * 1.3, 1); shades[h.i].w = 0; return; }
    l.on = name; const sc = fits(name, l), back = l === h; for (const n of bits(name)) { const p = part[n], a = p.userData.at; p.visible = true; p.position.set(a[0] * sc + l.c[0] - h.c[0] * sc, a[1] * sc + l.c[1] - h.c[1] * sc, a[2] * sc + l.z - h.z * sc); p.scale.setScalar(sc); if (tall < 1) squash(p, l.z, tall); p.userData.z0 = p.position.z; }
    if (own) spotOf(h.i).set(h.c[0], -h.c[1], h.r * 1.3, back ? 0 : 1); shades[h.i].set(l.c[0] + .5, -l.c[1] - .1, l.r * .66, back && own ? 0 : .52);
  }
  const squash = (p, z, k) => { p.position.z = z + (p.position.z - z) * k; p.scale.z *= k; };
  /** it grows out of its yard, course by course */
  function rise(name, from = .02) { const l = lots.find(q => q.on === name); if (!l || calm) return; const P = bits(name).filter(n => !n.startsWith('yard')).map(n => part[n]), z = P.map(p => [p.position.z, p.scale.z]); dust(l.c[0], l.c[1], l.z, 3.2, 12);
    move(1400, k => { const e = from + (1 - from) * out(k); P.forEach((p, i) => { p.scale.z = z[i][1] * e; p.position.z = l.z + (z[i][0] - l.z) * e; }); }, () => { dust(l.c[0], l.c[1], l.z, 2.8, 8); mark(); }); }
  const step = () => { const t = performance.now(); for (let i = tween.length - 1; i >= 0; i--) { const q = tween[i], k = Math.min(1, (t - q.t0) / q.ms); q.step(k); if (k === 1) { tween.splice(i, 1); q.end?.(); } } };
  const AXLE = new T.Vector3(Math.sin(12 * Math.PI / 180), Math.cos(12 * Math.PI / 180), 0); let last = 0, t0 = 0, seen_ = 0;
  function frame(ms) {
    if (document.hidden || !stage.isConnected || document.querySelector('.modal')) { last = 0; return; }
    const dt = last ? Math.min(250, ms - last) : 0; last = ms; t0 ||= ms; const t = (ms - t0) / 1000;
    if (dt && ++seen_ > 60) { slow = dt > 40 ? slow + 1 : Math.max(0, slow - 1); if (slow > 90 && ratio > 1.25) { slow = 0; ratio = Math.max(1.25, ratio - .35); size(); } }      // a slow phone gets fewer points
    if (!calm) { curtain.uT.value = t % 600; part.film.rotation.y = -t * .16; part.spin0?.quaternion.setFromAxisAngle(AXLE, t * .55);
      for (const [i, s, amp] of [[0, .21, 1.4], [1, .17, 1.1]]) for (const n of ['barge', 'haze']) { const p = part[n + i]; if (p) { const a = p.userData.at; p.position.set(a[0] + Math.sin(t * s) * .35, a[1] + Math.sin(t * s) * amp, a[2] + Math.sin(t * .9 + i) * .12); } }
      banks.forEach((m, i) => { m.position.x = m.userData.at + Math.sin(t * .05 + i * 2) * (i ? 1.6 : 2.6); }); haze.opacity = .18 + .05 * Math.sin(t * 7); }
    { const d = lands.find(q => q.state !== 'open'), want = d ? (d.state === 'free' ? 6 : -1.6) - d.at[1] : 60; uMist.value += (want - uMist.value) * (calm || uMist.value === 99 ? 1 : .05); }      // the mist draws back with every land that is won
    burn(t); light(t, Math.min(.05, dt / 1000)); step(); drawMask(); if (dt) stride(Math.min(.05, dt / 1000)); place(); opts.frame(); gl.render(scene, cam);
  }
  place(); gl.compile(scene, cam); gl.setAnimationLoop(frame); told(1);
  return { lots, lands, info, to, now, home, fit: () => fit, size: () => [W, H], heap: (i, j) => { const p = cover(lands[i], j); return p && !p.userData.off ? p.userData.at : null; }, screen: (x, y, z) => on(0, x, y, z), call: (i, j) => call(lands[i], j), enter: i => enter(lands[i]), next: i => next(lands[i]),
    gate: i => gateAt(lands[i]), siege: i => siege(lands[i]), BLOWS, land, stand, rise, fly, glow, homeOf, puff: (l, n = 10) => dust(l.c[0], l.c[1], l.z, 3, n), busy: () => tween.length > 0,
    dispose() { gl.setAnimationLoop(null); ro.disconnect(); scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); for (const t of [...Object.values(tex), mask, seen, bare, full]) t.dispose(); dustTex = null; gl.dispose(); gl.forceContextLoss(); gl.domElement.remove(); } };
}
const pad = (q, w) => { const n = q.length / w, o = new Uint16Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < w; c++) o[i * 4 + c] = q[i * w + c]; return o; };
const flipV = u => { for (let i = 1; i < u.length; i += 2) u[i] = 65535 - u[i]; return u; };
let dustTex; const dustPic = () => { if (dustTex) return dustTex; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 14 * Math.sqrt(i / 14), g = x.createRadialGradient(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 0, 32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 16); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } return dustTex = new T.CanvasTexture(c); };
