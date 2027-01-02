// The corner of the town with its light already baked in: no lamps, no shadows, only painted triangles.
import * as T from 'three';
const $ = id => document.getElementById(id), stage = $('stage'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fail = t => { $('msg').textContent = t; $('pr').hidden = true; };

async function bytes(url, from, to) {      // the real progress of the largest file
  const r = await fetch(url); if (!r.ok) throw Error(url);
  const total = +r.headers.get('content-length') || SIZE, rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; $('pr').value = from + (to - from) * Math.min(1, n / total); }
  return new Blob(parts);
}
const SIZE = 9.3e6;
function unpack(buf, [at], n, width, bits) {      // see pack() in art-src/base3d/bake.py
  const b = bits / 8, src = new Uint8Array(buf, at, n * width * b), out = bits === 32 ? new Uint32Array(n * width) : new Uint16Array(n * width);
  for (let c = 0; c < width; c++) { let v = 0; const o = c * n * b;
    for (let i = 0; i < n; i++) { let d = 0; for (let k = 0; k < b; k++) d |= src[o + k * n + i] << (8 * k);
      if (bits === 32) { d >>>= 0; v += (d >>> 1) ^ -(d & 1); } else v = (v + d) & 65535; out[i * width + c] = v; } }
  return out;
}

async function start() {
  T.ColorManagement.enabled = false;      // the colours are ready for the screen as they are
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); gl.outputColorSpace = T.LinearSRGBColorSpace; gl.setClearColor(0, 0);
  const info = await (await fetch('scene.json')).json(); $('pr').value = .05;
  const b64 = atob(JSON.parse(await (await bytes('scene-data.json', .05, .9)).text())), raw = new Uint8Array(b64.length); for (let i = 0; i < raw.length; i++) raw[i] = b64.charCodeAt(i);
  const blob = new Blob([raw]), buf = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const tex = {}; await Promise.all([...info.houses, 'paint', 'land', 'built', 'clouds'].map(async n => { const t = await new T.TextureLoader().loadAsync(n + '.webp'); t.flipY = !info.houses.includes(n); t.anisotropy = 4; t.colorSpace = T.NoColorSpace; tex[n] = t; }));
  $('pr').value = 1;

  const scene = new T.Scene(), world = new T.Group(), part = {}; world.rotation.x = -Math.PI / 2; scene.add(world);      // Blender's z is up
  const haze = new T.MeshBasicMaterial({ color: 0x3fb8d8, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false });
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
  gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); if (+(sessionStorage.lost ?? 0) < Date.now() - 6e4) { sessionStorage.lost = Date.now(); location.reload(); } else { $('load').hidden = false; fail('Браузер забрав памʼять у 3D. Оновіть сторінку.'); } });
  stage.append(gl.domElement); gl.domElement.tabIndex = 0; gl.domElement.setAttribute('role', 'img'); gl.domElement.setAttribute('aria-label', 'База у 3D: Keep, Кузня, Зал, Ринок, портал, баржі й три дикі ділянки. Стрілки крутять, плюс і мінус наближають.');

  const FAR = 110, cam = new T.PerspectiveCamera(20, 1, 60, 200), home = { ...info.home }, now = { ...home }, to = { ...home }; let fit = 20, W = 1, H = 1, jolt = 0;      // fit: half the height that the whole view shows
  const cl = (v, a, b) => Math.min(b, Math.max(a, v));
  let ratio = Math.min(devicePixelRatio, 2), slow = 0;      // a slow phone gets fewer points, not a slower picture
  function size() { W = stage.clientWidth; H = stage.clientHeight; gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H; fit = cl(info.frame[0] / cam.aspect, 25, info.frame[1]); const z = 1; if (to.zoom === home.zoom) to.zoom = now.zoom = z; home.zoom = z; }
  new ResizeObserver(size).observe(stage); size();
  // the view goes no lower than the next land: what lies further is not yet of any use
  const lowest = h_ => { const d = lands.find(q => q.state !== 'open'); return d ? d.at[1] - 7 + h_ * .8 / .788 : -99; };
  function place() {
    for (const k in to) { to.az = cl(to.az, -4.5, 4.5); to.el = cl(to.el, 49, 55); to.zoom = cl(to.zoom, 1, 4 * home.zoom); const h_ = fit / to.zoom, rx = Math.max(0, info.frame[0] - h_ * cam.aspect), ry = Math.max(0, info.frame[1] + 1 - h_) / .788, low_ = lowest(h_); to.x = cl(to.x, A[0] - rx, A[0] + rx); to.y = cl(to.y, Math.min(A[1] + ry, Math.max(A[1] - ry, low_)), A[1] + ry); now[k] += (to[k] - now[k]) * (calm ? 1 : .18); }
    // near and far are a matter of the lens, not of walking: the camera stays on the painter's place and only turns around the town
    const a = now.az * Math.PI / 180, e = now.el * Math.PI / 180, half = fit / now.zoom; cam.position.set(A[0] + Math.sin(a) * Math.cos(e) * FAR, A[2] + Math.sin(e) * FAR, -A[1] + Math.cos(a) * Math.cos(e) * FAR); cam.lookAt(A[0], A[2], -A[1]); cam.updateMatrixWorld();
    cam.fov = 2 * Math.atan(half / FAR) * 180 / Math.PI; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = (now.x - A[0]) / (half * cam.aspect); cam.projectionMatrix.elements[9] = (now.y - A[1]) * Math.sin(e) / half - .02 + jolt * .006 * Math.sin(jolt * 19); jolt = jolt > .03 ? jolt * .86 : 0;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    uTurn.value = cl((cam.position.distanceTo(eye.position) - .25) / 2, 0, 1);
  }

  const fingers = new Map(); let span = 0, turn = null, tap = null; const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); span = 0; turn = null; tap = fingers.size === 1 ? [e.clientX, e.clientY, performance.now()] : null; });
  stage.addEventListener('pointermove', e => { const p = fingers.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; const per = 2 * fit / now.zoom / H;
    if (fingers.size === 2) { const [a, b] = [...fingers.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (span) to.zoom *= s / span; span = s; to.x -= dx * per / 2; to.y += dy * per / 2 / Math.sin(now.el * Math.PI / 180); if (span && turn !== null) { let d = ang(a, b) - turn; d = Math.atan2(Math.sin(d), Math.cos(d)); to.az -= d * 57; } turn = ang(a, b); }
    else if (!e.shiftKey) { to.x -= dx * per; to.y += dy * per / Math.sin(now.el * Math.PI / 180); }
    else { to.az -= dx * .12; to.el += dy * .06; } });
  stage.addEventListener('pointerup', e => { if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 9 && performance.now() - tap[2] < 500) touch(e.clientX, e.clientY); tap = null; });
  for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, e => { fingers.delete(e.pointerId); span = 0; turn = null; });
  stage.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) to.zoom *= Math.exp(-e.deltaY * .006); else to.y -= e.deltaY * 2 * fit / now.zoom / H / .788; }, { passive: false });
  addEventListener('keydown', e => { if (e.key === 'Escape') drop(); });
  gl.domElement.addEventListener('keydown', e => { const k = { ArrowLeft: ['az', -4], ArrowRight: ['az', 4], ArrowUp: ['y', 4], ArrowDown: ['y', -4], '+': ['zoom', .3], '=': ['zoom', .3], '-': ['zoom', -.3] }[e.key], w = e.shiftKey && { ArrowLeft: ['x', -2], ArrowRight: ['x', 2], ArrowUp: ['y', 2], ArrowDown: ['y', -2] }[e.key]; if (w) { e.preventDefault(); to[w[0]] += w[1]; } else if (k) { e.preventDefault(); to[k[0]] += k[1]; } });
  $('home').onclick = () => { drop(); Object.assign(to, home, { zoom: 1 }); };

  // ---- the living part: wild plots are cleared by hand, buildings move from yard to yard ----
  const lots = info.lots.map((l, i) => ({ ...l, i, on: info.houses[i] ?? null, land: l.w ?? -1 })), lands = info.lands.map((l, i) => ({ ...l, i, left: l.heaps, need: [3, 5, 7][i], state: 'shut' })), KEEP = { level: 3 };
  const spotOf = i => spots[i], v3 = new T.Vector3(), tween = []; let held = null;
  const on = (o, x, y, z) => { v3.set(x, z, -y).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
  const move = (ms, step, end) => { if (calm) ms = 1; tween.push({ t0: performance.now(), ms, step, end }); };
  const out = k => 1 - (1 - k) ** 3, io = k => k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
  const bits = n => Object.keys(part).filter(k => k === n || k === 'yard-' + n);
  const puffs = Array.from({ length: 36 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: dustPic(), transparent: true, opacity: 0, depthWrite: false })); m.visible = false; scene.add(m); return m; }); let pi = 0;
  function dust(x, y, z, r, n) { if (!calm) for (let i = 0; i < n; i++) { const m = puffs[pi++ % puffs.length], a = i / n * 6.28 + Math.random(), s0 = r * (.5 + Math.random() * .5); m.visible = true; m.material.rotation = a; m.material.color.setHex(i % 3 ? 0xb8a58c : 0x8d8378);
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
  let size0; const man = { at: null, yaw: 0, go: [], act: null, hit: 0, rest: 0 }, foot = new T.Mesh(new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: dustPic(), color: 0, transparent: true, opacity: .6, depthWrite: false })); foot.visible = false; scene.add(foot);
  scene.add(new T.HemisphereLight(0xcfd6ff, 0x8a6a50, 2.3)); { const sun = new T.DirectionalLight(0xffcf9a, 4.2); sun.position.set(-8, 10, 5); scene.add(sun); }
  import('./hero.js').then(m => m.hero('hnat', 3)).then(h => { if (!h) return; man.h = h; h.root.visible = false; scene.add(h.root); h.ready.then(() => h.root.traverse(o => { const q = o.material; if (!q?.map) return; q.map.colorSpace = T.NoColorSpace; q.map.needsUpdate = true; q.metalness = .1; q.roughness = .75; q.envMap = null; if (q.emissive && !q.emissiveMap) { q.emissive.set(0xffffff); q.emissiveMap = q.map; q.emissiveIntensity = .3; } q.needsUpdate = true; })); })      // the page's colours are ready for the screen, so are his
    .catch(() => { /* the heaps then fall to the finger alone */ });
  const rings = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.RingGeometry(1.25, 1.5, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: .95, depthTest: false, depthWrite: false })); m.visible = false; m.renderOrder = 5; scene.add(m); return m; });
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
    move(420, k => { const e = k * k; p.scale.setScalar(1 - e * .7); p.position.z = a[2] - e * 2.4; p.rotation.z = e * .4; s.w = out(k); }, () => { gone(p); s.w = 1; if (!d.left) opened(d); }); mark(); if (d.left) lead(d);
  }
  function opened(d) { d.state = 'open'; const s = spotOf(37 + d.i); for (const l of lots) if (l.land === d.i) dust(l.c[0], l.c[1], l.z, 2.6, 8); s.set(d.at[0], -d.at[1], Math.max(...d.r) * 1.15, 0); move(1400, k => { s.w = io(k); }, () => { for (let j = 0; j < 9; j++) coverSpot(d, j).w = 0; }); const nx = lands.find(q => q.state === 'shut'); if (nx) KEEP.level = nx.need; setTimeout(() => { tell('Землю розчищено. Натисніть Build, і будівля виросте на новому подвірʼї.'); mark(); }, calm ? 0 : 700); }
  const BLOWS = 4, gateAt = d => cover(d, 'g').userData.at;
  function siege(d) {      // the first tap: he runs down the street and leaps on the gate; every tap after that is a blow
    choose(null, ''); const a = gateAt(d); if (d.state === 'shut') { d.state = 'siege'; d.hp = BLOWS; near(d); to.zoom = 1.8 * (H > W ? 1 : .85); to.x = 0; to.y = a[1] - 2.2; tell('Ворог тримає браму. Тисніть, поки Durgan не зібʼє замок.');
      if (man.h && !calm) { man.at = [a[0], a[1] + 9]; man.z = a[2]; man.land = d.i; man.act = null; man.go = [{ d: { z: a[2] }, at: [a[0], a[1] + 3.2] }, { leap: [a[0], a[1] - .5, a[2] + 4.55] }]; man.h.root.visible = foot.visible = true; } }
    if (d.state !== 'siege' || (d.due = (d.due ?? 0) + 1) > BLOWS) return; if (man.h && man.at && !calm) man.go.push({ smite: () => blowOn(d) }); else blowOn(d); mark();
  }
  function blowOn(d) {
    const p = cover(d, 'g'), a = gateAt(d); d.hp--; dust(a[0], a[1] - 1.4, a[2] + 3.4, 2.2, 7); strikeAt(a[0], a[1] - 1.6, a[2] + 4.2); if (!d.hp) return gateOf(d);
    move(260, k => { p.position.x = a[0] + Math.sin(k * 25) * .16 * (1 - k); p.position.z = a[2] - (BLOWS - d.hp) * .1; p.rotation.y = (BLOWS - d.hp) * (d.hp % 2 ? .012 : -.012); }); tell('Замок тріщить. Ще ' + d.hp + '.'); mark();
  }
  function gateOf(d) { const p = cover(d, 'g'), a = gateAt(d); if (d.state === 'free' || d.state === 'open') return; d.state = 'free'; p.userData.off = true; const s = coverSpot(d, 8), z0 = p.position.z; dust(a[0], a[1] - 1.6, a[2], 3.8, 22); shine(flash, a[0], a[1] - 1.6, a[2] + 3, 15, 800); if (!calm) { beamAt = [...a]; beamWon = 1; } [-2.45, 2.45].forEach((x, j) => setTimeout(() => shine(won[j], a[0] + x, a[1] - 1.4, a[2] + 2.4, 7, 1300), calm ? 0 : 700)); s.set(a[0], -a[1] + .6, -4.4, 0); move(900, k => { p.position.z = z0 - 7 * k * k; p.rotation.y = .1 * Math.sin(k * 6); s.w = k; }, () => gone(p));
    if (man.h && !calm && man.at) man.go = [{ leap: [d.at[0], a[1] - 4.2, d.z] }]; else enter(d); tell('Брама ваша. Тепер розчистіть землю: тисніть на молот або прямо на завали.'); if (calm) { near(d); mark(); } else { mark(); setTimeout(() => { if (d.state === 'free' && !held) { near(d); to.zoom = 1.35; } }, 1300); } }
  const lead = () => {};      // the whole land is in sight
  const near = d => { to.az = 0; to.zoom = 1; to.y = d.at[1] + 2; to.x = d.at[0]; };
  const WHAT = { keep: 'Keep: серце бази. Його рівень відкриває нові землі.', hall: 'Hall: тут збираються герої.', forge: 'Forge: тут кують зброю з уламків корабля.', market: 'Market: торгівля. Звідси відпливають баржі.' }, SIGHTS = [[info.paint.portal, 'Портал: звідси герої йдуть у Rift.', 3], [[12.6, -3.4, 2.4], 'Причал: баржі везуть товар Ринку.', 2.4], [[-7.1, -1.5, 5], 'Temple of Keys: тут відмикають скрині.', 3.4], [[6.6, -11.4, 5], 'Wardtower: стереже базу, поки героїв немає.', 3], [[-6.6, -9.4, 3.6], 'Relic Hall: знайдені реліквії під скляним куполом.', 3.2], [[10, 15.2, 7.4], 'Ore Sluice: струмок крутить колесо й підіймає руду.', 2.6]], FIXED = [['Raid Gate', -10.2, 13.0, 5.4], ['Keep', 0, 13.2, 6.6], ['Ore Sluice', 10, 13.6, 5.2], ['Temple of Keys', -7.1, -3.4, 2.9], ['Relic Hall', -6.6, -11.2, 1.7], ['Wardtower', 6.6, -13.0, 1.7]]; let pick = null;
  const homeOf = name => name.startsWith('new') ? +name.slice(3) : info.houses.indexOf(name), PLAN = { armory: ['Armoury', 'тут лежить зброя героїв, готова до походу.'], shrine: ['Spirit Shrine', 'чаша світла під уламком місяця, тут герої відпочивають.'], workshop: ['Rune Workshop', 'тут на зброю наносять руни.'], beacon: ['Sky Beacon', 'за його зіркою баржі знаходять дорогу додому.'], tap: ['Rift Tap', 'тягне світло з тріщини, бак наповнюється сам.'] };
  const NAME = { hall: 'Зал', forge: 'Кузню', market: 'Ринок' }, TITLE = { hall: 'Hall', forge: 'Forge', market: 'Market' };
  for (const [i, k] of Object.entries(info.news)) { const n = 'new' + i; NAME[n] = TITLE[n] = PLAN[k][0]; WHAT[n] = PLAN[k][0] + ': ' + PLAN[k][1]; }
  const target = l => !closed(l) && l.on !== 'keep' && l.on !== held && (l.on || !planOf(l));      // an empty yard, or a building to change places with
  const planOf = l => info.news[l.i] && !part['new' + l.i].visible ? 'new' + l.i : null;
  function build(l) {      // it grows out of its yard, course by course
    const n = planOf(l); if (!n || l.on) return; const p = part[n], sh = shades[l.i]; l.on = n; p.visible = true; p.scale.set(1, 1, .02); if (man.at && Math.hypot(man.at[0] - l.c[0], man.at[1] - l.c[1]) < 4.6) man.go = [{ d: lands[l.land], at: [l.c[0] + (l.c[0] > lands[l.land].at[0] ? -3.9 : 3.9), l.c[1] - 3.1] }]; dust(l.c[0], l.c[1], l.z, 3.2, 12); choose(null, ''); mark();
    move(1500, k => { const e = out(k); p.scale.z = .02 + .98 * e; sh.set(l.c[0] + .4, -l.c[1] - .1, l.r * .62, .4 * e); }, () => { dust(l.c[0], l.c[1], l.z, 2.8, 8); glow(n, 0); tell(WHAT[n]); mark(); });
  }
  const fits = (name, l) => Math.min(1, l.r / lots[homeOf(name)].r * 1.08), glow = (name, v) => { for (const n of bits(name)) part[n].userData.glow.value = v; };      // a small yard takes a smaller building
  function lift(name) { drop(); pick = null; $('move').hidden = true; held = name; glow(name, 1); $('off').hidden = false; $('home').hidden = true; for (const n of bits(name)) { const p = part[n]; move(220, k => { p.position.z = p.userData.z0 + 1.7 * out(k); }); } to.az = 0; to.zoom = 1; to.x = A[0]; to.y = A[1]; tell('Переносимо ' + NAME[name] + '. Натисніть, куди поставити. Зайняте місце поміняється.'); mark(); }
  function drop() { if (!held) return; glow(held, 0); $('off').hidden = true; $('home').hidden = false; for (const n of bits(held)) { const p = part[n]; move(180, k => { p.position.z = p.userData.z0 + 1.7 * (1 - k); }); } held = null; mark(); }
  function settle(name, l) {      // it leaves its yard in one arc and stands on the new one; the old yard shows its paving
    const from = lots.find(q => q.on === name), other = l.on; held = null; glow(name, 0); $('off').hidden = true; $('home').hidden = false; from.on = other; l.on = name; fly(name, from, l); if (other) fly(other, l, from); }
  function fly(name, from, l) {
    const home_ = lots[homeOf(name)], sc = fits(name, l), s1 = part[name].scale.x, fresh_ = name.startsWith('new'), dx = l.c[0] - home_.c[0] * sc, dy = l.c[1] - home_.c[1] * sc, dz = l.z - home_.z * sc, P = bits(name).map(n => part[n]), s0 = P.map(p => p.position.clone()), sh = shades[homeOf(name)], back = l === home_ && !fresh_, w0 = sh.w;
    const a = spotOf(from.i), b = spotOf(l.i); if (from === home_ && !fresh_) a.set(from.c[0], -from.c[1], from.r * 1.3, 0);
    move(1100, k => { const e = io(k); P.forEach((p, i) => { const at = p.userData.at; p.position.set(s0[i].x + (at[0] * sc + dx - s0[i].x) * e, s0[i].y + (at[1] * sc + dy - s0[i].y) * e, s0[i].z + (at[2] * sc + dz - s0[i].z) * e + 3.4 * Math.sin(Math.PI * k)); p.scale.setScalar(s1 + (sc - s1) * e); }); if (from === home_ && !fresh_) a.w = Math.min(1, k * 3); if (back) b.w = Math.max(0, 1 - k * 1.2); sh.set(l.c[0] + .5, -l.c[1] - .1, l.r * .66, back ? w0 * (1 - k) : .42 * k * k); },
      () => { P.forEach(p => { p.userData.z0 = p.position.z; }); dust(l.c[0], l.c[1], l.z, 3.2, 10); tell('Готово, будівля на новому місці.'); mark(); }); mark();
  }
  for (const p of Object.values(part)) p.userData.z0 = p.position.z;
  const tell = t => { $('say').textContent = t; };
  const HINT = () => { const w = lands.find(q => q.state === 'siege'); if (w) return 'Тисніть на браму. Ще ' + w.hp + '.'; const g = lands.find(q => q.state === 'free') ?? lands.find(q => q.state === 'shut' && q.need <= KEEP.level); return g ? g.state === 'free' ? 'Тисніть на молот або прямо на завали: Durgan підбіжить і розібʼє.' : 'Нижню землю тримає ворог. Відвоюйте браму: Win the gate.' : 'Усі землі розчищено. Натисніть будівлю, щоб дізнатися про неї або перенести.'; };
  function choose(name, text) { if (pick) glow(pick, 0); pick = name; tell(text); const can = !!name && name !== 'keep'; if (name) { glow(name, .6); } $('move').hidden = !can; }
  $('move').onclick = () => { const n = pick; choose(null, ''); if (n) lift(n); };
  function touch(cx, cy) {
    const d = (x, y, z) => { const [X, Y] = on(0, x, y, z); return Math.hypot(X - cx, Y - cy); }, px = H / (2 * fit / now.zoom);
    if (held) { const l = lots.filter(q => target(q) && d(q.c[0], q.c[1], q.z) < 3.8 * px).sort((a, b) => d(a.c[0], a.c[1], a.z) - d(b.c[0], b.c[1], b.z))[0]; if (l) return settle(held, l); return drop(); }
    let best = [2.4 * px, null, -1]; for (const g of lands) if (g.state !== 'open') for (let j = 0; j < g.heaps; j++) { const p = cover(g, j); if (p && !p.userData.off) { const a = p.userData.at, q = d(a[0], a[1], a[2] + .9); if (q < best[0]) best = [q, g, j]; } }
    { const g = lands.find(q => q.state !== 'open'); if (g && g.state !== 'free') { const a = gateAt(g); if (d(a[0], a[1], a[2] + 2.4) < 3.6 * px) return ask(g); } }
    if (best[1]) { const g = best[1]; return g.state === 'free' ? call(g, best[2]) : ask(g); }
    let b = null; for (const l of lots) if (l.on) { const q = d(l.c[0], l.c[1], l.z + (l.on === 'keep' ? 3.4 : 1.6)); if (q < (l.on === 'keep' ? 4.4 : 3) * px && (!b || q < b[0])) b = [q, l]; }
    if (!b) { for (const [a, t, r] of SIGHTS) if (a && d(...a) < r * px) return choose(null, t); const e = lots.find(l => !l.on && !closed(l) && d(l.c[0], l.c[1], l.z) < 3.4 * px); if (e && planOf(e)) return build(e); return choose(null, e ? 'Вільне подвірʼя. Натисніть будівлю, потім «Перенести».' : HINT()); }
    choose(b[1].on, WHAT[b[1].on]);
  }
  const ask = g => { if (g.need <= KEEP.level) siege(g); else { near(g); tell('Ця земля відкриється на рівні Keep ' + g.need + '.'); } };
  let barTop = innerHeight; new ResizeObserver(() => { barTop = $('bar').offsetTop; }).observe($('bar')); addEventListener('resize', () => { barTop = $('bar').offsetTop; });
  const signs = $('signs'), sign = new Map(), ICON = { hit: 'M13.5 3 21 9l-2.6 3.2-2.6-2.1L7 21l-3.2-2.6 8.8-10.9L10.900 6.200z', far: 'M5 11h10.200l-4-4L12.600 5.600 19 12l-6.400 6.400-1.400-1.400 4-4H5z', clear: 'M13.5 3 21 9l-2.6 3.2-2.6-2.1L7 21l-3.2-2.6 8.8-10.900L10.900 6.200z', here: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z', swap: 'M8 5 3 10h4v0h12V8H8zM16 19l5-5h-4H5v2h11z', new: 'M3 21V10l5-3v3l5-3v3l3-1.8V3h3v18zM7 13v3h2v-3zm5 0v3h2v-3z', shut: 'M7 10V8a5 5 0 0 1 10 0v2h1v10H6V10zm2.2 0h5.6V8a2.8 2.8 0 0 0-5.6 0z' };
  $('off').onclick = () => drop();
  function mark() {
    const want = new Map(); if (!held && !lands.some(g => g.state === 'free' || g.state === 'siege')) for (const g of [lands.find(g => g.state === 'shut')]) if (g) want.set('g' + g.i, { kind: g.need <= KEEP.level ? 'clear' : 'shut', text: g.need <= KEEP.level ? 'Win the gate' : 'Keep level ' + g.need, at: [gateAt(g)[0], gateAt(g)[1] - 4.6, gateAt(g)[2]], run: () => ask(g) });
    if (!held) for (const l of lots) if (!l.on && !closed(l) && planOf(l)) want.set('n' + l.i, { kind: 'new', text: 'Build ' + NAME[planOf(l)], say: 'Build ' + NAME[planOf(l)], at: [l.c[0], l.c[1], l.z + 1], run: () => build(l) });
    for (const g of lands) if (g.state === 'siege' && !held) want.set('g' + g.i, { kind: 'hit', text: 'Strike ' + (BLOWS - g.hp) + '/' + BLOWS, say: 'Strike the gate, ' + g.hp + ' left', at: [gateAt(g)[0], gateAt(g)[1] - 3.2, gateAt(g)[2]], run: () => siege(g) });
    for (const g of lands) if (g.state === 'free' && !held) { const j = next(g); if (j >= 0) { const a = cover(g, j).userData.at; want.set('h' + g.i, { kind: 'hit', text: 'Clear ' + (g.heaps - g.left) + '/' + g.heaps, say: 'Clear this heap, ' + g.left + ' left', at: [a[0], a[1], a[2] + 1.6], run: () => call(g, next(g)) }); } }
    if (!held) for (const l of lots) if (NAME[l.on]) want.set('b' + l.on, { kind: 'bld', text: 'Move ' + TITLE[l.on], at: [l.c[0], l.c[1], l.z + 2], run: () => { lift(l.on); signs.querySelector('.here')?.focus(); } });
    { for (const [t, x, y, z] of FIXED) want.set('t' + t, { kind: 'name', text: t, at: [x, y, z], run: () => {} }); for (const l of lots) if (l.on && l.on !== 'keep' && TITLE[l.on]) want.set('t' + l.on, { kind: 'name', text: TITLE[l.on], at: [l.c[0], l.c[1] - 2.1, l.z + .2], run: () => {} }); }
    if (held) for (const l of lots) if (target(l)) want.set('l' + l.i, { kind: 'here', icon: l.on ? 'swap' : 'here', text: '', say: l.on ? 'Swap with ' + TITLE[l.on] : 'Place here', at: [l.c[0], l.c[1], l.z + .4], run: () => settle(held, l) });
    for (const [k, b] of sign) if (!want.has(k)) { b.remove(); sign.delete(k); }
    for (const [k, w] of want) { let b = sign.get(k); if (!b) { b = document.createElement('button'); b.type = 'button'; signs.append(b); sign.set(k, b); } b.wide = 0; b.at = w.at; b.onclick = w.run; if (b.dataset.t !== w.kind + w.text) { b.dataset.t = w.kind + w.text; b.dataset.k = w.kind; b.dataset.n = w.text; b.className = w.kind; if (w.say) b.setAttribute('aria-label', w.say); b.innerHTML = (ICON[w.kind] ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[w.icon ?? w.kind] + '"/></svg>' : '') + w.text; } }
  }
  function follow() { const low = barTop - 30, put = []; for (const b of [...sign.values()].sort((a, b) => (a.dataset.k === 'name') - (b.dataset.k === 'name'))) { const [x, y] = on(0, ...b.at), w = (b.wide ||= b.offsetWidth) / 2 + 8; const away = x < -20 || x > W + 20 || y < -20 || y > low + (b.dataset.k === 'name' ? 14 : 60), kind = b.dataset.k; b.hidden = away && kind !== 'clear' && kind !== 'hit'; if (kind === 'clear') { if (away !== b.classList.contains('away')) { b.wide = 0; b.classList.toggle('away', away); b.setAttribute('aria-label', away ? 'Show the gate' : 'Win the gate'); if (!b.arrow) { b.arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); b.arrow.setAttribute('viewBox', '0 0 24 24'); b.arrow.innerHTML = '<path d="' + ICON.far + '"/>'; b.arrow.classList.add('arrow'); } if (away) b.append(b.arrow); else b.arrow.remove(); } if (away) b.arrow.style.transform = 'rotate(' + Math.atan2(y - H / 2, x - W / 2) + 'rad)'; } if (b.hidden) continue; if (kind === 'name') { const nx = cl(x, w - 4, W - w + 4); b.style.opacity = put.some(([px, py, pw]) => Math.abs(px - nx) < pw + w - 14 && Math.abs(py - y) < 32) ? 0 : 1; b.style.transform = `translate(${cl(x, w - 4, W - w + 4)}px,${y}px) translate(-50%,-50%)`; continue; } const X = cl(x, w, W - w); let Y = cl(y, 76, low); for (const [px, py, pw] of put) if (Math.abs(px - X) < pw + w - 8 && Math.abs(py - Y) < 50) Y = py + (Y < py && py > 130 ? -52 : 52); put.push([X, Y, w]); b.style.transform = `translate(${X}px,${Y}px) translate(-50%,-50%)`; } }
  mark();
  const step = () => { const t = performance.now(); for (let i = tween.length - 1; i >= 0; i--) { const q = tween[i], k = Math.min(1, (t - q.t0) / q.ms); q.step(k); if (k === 1) { tween.splice(i, 1); q.end?.(); } } };

  // speed: the usual frame and the slowest one in a hundred, over the last seconds
  const AXLE = new T.Vector3(Math.sin(12 * Math.PI / 180), Math.cos(12 * Math.PI / 180), 0);      // the mill wheel stands across the brook
  let last = 0, t0 = 0, times = [], run = null, shown = 0;
  const sum = a => { if (!a.length) return [0, 0]; const s = [...a].sort((x, y) => x - y), avg = a.reduce((x, y) => x + y, 0) / a.length; return [Math.round(1000 / avg), Math.round(1000 / s[Math.min(s.length - 1, Math.floor(s.length * .99))])]; };
  const word = f => f >= 50 ? 'Плавно.' : f >= 28 ? 'Прийнятно. Якщо ввімкнено економію заряду, вона сама тримає 30.' : 'Важко для цього пристрою, сцену треба полегшити.';
  document.addEventListener('visibilitychange', () => { last = 0; times = []; if (run) { run = null; $('test').disabled = false; $('num').textContent = 'Перевірку перервано'; $('say').textContent = 'Натисніть кнопку ще раз і не закривайте сторінку 10 секунд.'; shown = performance.now() + 6000; Object.assign(to, home); } });
  $('test').onclick = () => { run = { at: performance.now(), a: [] }; $('test').disabled = true; $('num').textContent = 'Перевіряю 10 секунд'; $('say').textContent = calm ? 'Камера стоїть: на пристрої вимкнено рух.' : 'Камера сама пройде базою.'; };
  function frame(ms) {
    const dt = last ? Math.min(250, ms - last) : 0; last = ms; if (!t0) t0 = ms; const t = (ms - t0) / 1000;
    if (document.hidden) return; if (dt > 0) { times.push(dt); if (times.length > 120) times.shift(); }
    if (run) { const u = (performance.now() - run.at) / 1e4; if (dt) run.a.push(dt); if (!calm) { to.az = Math.sin(u * 6.28) * 4.5; to.zoom = 1 + .8 * Math.sin(u * 3.14); to.y = home.y - 16 * Math.sin(u * 3.14); }
      if (u >= 1) { const [f, l] = sum(run.a.slice(5)); $('num').textContent = f + ' кадрів/с'; $('say').textContent = f + ' кадрів на секунду, найгірше ' + l + '. ' + word(f) + ' Екран ' + W + '×' + H + '.'; run = null; shown = ms + 6000; $('test').disabled = false; $('test').textContent = 'Ще раз'; Object.assign(to, home); setTimeout(() => { if (!run && !held && !pick) tell(HINT()); }, 9000); } }
    else if (ms > shown && times.length > 40) { shown = ms + 1000; const f_ = sum(times)[0]; $('num').textContent = f_ + ' кадрів/с'; if (f_ < 27 && ratio > 1.25) { if (++slow > 3) { slow = 0; ratio = Math.max(1.25, ratio - .35); size(); times = []; } } else slow = 0; }
    if (!calm) { curtain.uT.value = t % 600;
      part.film.rotation.y = -t * .16; part.spin0?.quaternion.setFromAxisAngle(AXLE, t * .55);
      for (const [i, s, amp] of [[0, .21, 1.4], [1, .17, 1.1]]) for (const n of ['barge', 'haze']) { const p = part[n + i]; if (p) { const a = p.userData.at; p.position.set(a[0] + Math.sin(t * s) * .35, a[1] + Math.sin(t * s) * amp, a[2] + Math.sin(t * .9 + i) * .12); } }
      banks.forEach((m, i) => { m.position.x = m.userData.at + Math.sin(t * .05 + i * 2) * (i ? 1.6 : 2.6); });
      haze.opacity = .18 + .05 * Math.sin(t * 7);
    }
    { const d = lands.find(q => q.state !== 'open'), want = d ? (d.state === 'free' ? 6 : -1.6) - d.at[1] : 60; uMist.value += (want - uMist.value) * (calm || uMist.value === 99 ? 1 : .05); }
    burn(t); light(t, Math.min(.05, dt / 1000)); step(); drawMask(); if (dt) stride(Math.min(.05, dt / 1000)); place(); follow(); gl.render(scene, cam);
  }
  Object.assign(window.corner, { set: v => { Object.assign(to, v); Object.assign(now, to); }, lots, lands, part, breakHeap, gateOf, build, man, call, lab: { T, gl, scene, eye, uOn, banks, puffs }, settle, lift, screen: (...a) => on(0, ...a), zoom: () => home.zoom });
  place(); gl.compile(scene, cam); gl.setAnimationLoop(frame); $('load').hidden = true; $('bar').hidden = false; document.body.dataset.ready = tris;
}
const pad = (q, w) => { const n = q.length / w, o = new Uint16Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < w; c++) o[i * 4 + c] = q[i * w + c]; return o; };
const flipV = u => { for (let i = 1; i < u.length; i += 2) u[i] = 65535 - u[i]; return u; };
let dustTex; const dustPic = () => { if (dustTex) return dustTex; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 14 * Math.sqrt(i / 14), g = x.createRadialGradient(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 0, 32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 16); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } return dustTex = new T.CanvasTexture(c); };
window.corner = { set: null };
start().catch(e => { console.error(e); fail('Не вдалося відкрити 3D на цьому пристрої. Спробуйте оновити сторінку або інший браузер.'); });
