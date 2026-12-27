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
const SIZE = 6e6;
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
  const tex = {}; await Promise.all([...info.houses, 'paint', 'clouds'].map(async n => { const t = await new T.TextureLoader().loadAsync(n + '.webp'); t.flipY = n === 'paint' || n === 'clouds'; t.anisotropy = 4; t.colorSpace = T.NoColorSpace; tex[n] = t; }));
  $('pr').value = 1;

  const scene = new T.Scene(), world = new T.Group(), part = {}; world.rotation.x = -Math.PI / 2; scene.add(world);      // Blender's z is up
  const haze = new T.MeshBasicMaterial({ color: 0x3fb8d8, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false });
  // The town was painted once in full detail from one place. That painting is thrown back onto the shapes from the same place;
  // whatever that place cannot see keeps the light that was baked into it.
  const eye = new T.PerspectiveCamera(info.paint.fov, .75, 30, 110), A = info.paint.aim; eye.position.set(A[0], A[2] + Math.sin(info.paint.el) * 62, -A[1] + Math.cos(info.paint.el) * 62); eye.lookAt(A[0], A[2], -A[1]); eye.updateMatrixWorld(); eye.updateProjectionMatrix();
  const seen = new T.WebGLRenderTarget(1536, 2048, { depthTexture: new T.DepthTexture(1536, 2048, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const uPaint = { value: new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse) }, uArt = { value: tex.paint }, uSeen = { value: seen.depthTexture }, uEye = { value: eye.position.clone() }, uOn = { value: 1 }, uTurn = { value: 0 };
  const painted = (n, e, mat) => { mat.onBeforeCompile = c => {
    Object.assign(c.uniforms, { uPaint, uArt, uSeen, uEye, uOn, uTurn, uRest: { value: part[n].children[0].userData.rest } });
    c.vertexShader = c.vertexShader.replace('void main() {', 'uniform mat4 uRest; varying vec3 vRest;\nvoid main() { vRest = (uRest * vec4(position, 1.)).xyz;');
    c.fragmentShader = c.fragmentShader.replace('void main() {', `uniform mat4 uPaint; uniform sampler2D uArt; uniform highp sampler2D uSeen; uniform vec3 uEye; uniform float uOn, uTurn; varying vec3 vRest;
      float dist(float d) { return 3300. / (110. - d * 80.); }
      void main() {`).replace('#include <opaque_fragment>', `
      vec4 q = uPaint * vec4(vRest, 1.); vec3 p = q.xyz / q.w * .5 + .5; float here = dist(p.z), near = 1e3; vec2 t = 1.4 / vec2(1536., 2048.);
      // next to something nearer the painting may carry its rim: read the colour a little further away from it
      vec2 off = vec2(0.); float d0 = dist(texture2D(uSeen, p.xy).r); near = d0;
      float a1 = dist(texture2D(uSeen, p.xy + vec2(t.x * 2., 0.)).r), a2 = dist(texture2D(uSeen, p.xy - vec2(t.x * 2., 0.)).r), a3 = dist(texture2D(uSeen, p.xy + vec2(0., t.y * 2.)).r), a4 = dist(texture2D(uSeen, p.xy - vec2(0., t.y * 2.)).r);
      off.x = step(a2, here - .4) - step(a1, here - .4); off.y = step(a4, here - .4) - step(a3, here - .4);
      // and at its own rim, a little further in, so that no sky sticks to it
      vec2 rim = vec2(step(here + 2., a2) - step(here + 2., a1), step(here + 2., a4) - step(here + 2., a3));
      vec3 flat_ = normalize(cross(dFdx(vRest), dFdy(vRest))); float face = abs(dot(flat_, normalize(uEye - vRest)));
      // standing where the painting was made from, every visible point is a painted one
      float ok = uOn * mix(1., (1. - smoothstep(.22, .6, here - near)) * smoothstep(${n === 'town' ? '.06, .2' : '.015, .07'}, face), uTurn) * step(.004, p.y);
      vec3 own = pow(outgoingLight, vec3(1.12)) * vec3(${info.paint.tint}); ${n === 'town' ? `if (vRest.y < 9.) { vec3 f = abs(flat_); vec2 u = vec2(f.x > f.z ? vRest.z : vRest.x, vRest.y) / vec2(5.2, 6.4); u = abs(fract(u * .5) * 2. - 1.); own = mix(own, texture2D(uArt, vec2(.075 + .13 * u.x, .265 + .115 * u.y)).rgb * (.6 + .5 * dot(own, vec3(.7))), smoothstep(.75, .5, f.y)); }` : ''}
      own = mix(own, texture2D(uArt, p.xy, 5.).rgb, .5 * step(.004, p.y));      // the unseen takes the colour of its surroundings
      outgoingLight = mix(own, texture2D(uArt, p.xy + (off * uTurn + rim) * t * 2.5).rgb, ok);
      #include <opaque_fragment>` + (n === 'town' ? `
      float shore = smoothstep(${info.paint.shore[0]}, ${info.paint.shore[1]}, vRest.y); gl_FragColor.rgb = mix(vec3(.05, .07, .14), gl_FragColor.rgb, .25 + .75 * shore); gl_FragColor.a = shore;` : '')); }; mat.customProgramCacheKey = () => n; return mat; };
  let tris = 0;
  for (const [n, e] of Object.entries(info.parts)) {
    const g = new T.BufferGeometry(), q = unpack(buf, e.pos, e.n, 3, 16); g.setAttribute('position', new T.BufferAttribute(pad(q, 3), 4, true));
    if (e.uv) g.setAttribute('uv', new T.BufferAttribute(flipV(unpack(buf, e.uv, e.n, 2, 16)), 2, true));
    else { const s = new Uint8Array(buf, e.col[0], e.n * 3), c = new Uint8Array(e.n * 4); for (let i = 0; i < e.n; i++) { c[i * 4] = s[i]; c[i * 4 + 1] = s[e.n + i]; c[i * 4 + 2] = s[2 * e.n + i]; c[i * 4 + 3] = 255; } g.setAttribute('color', new T.BufferAttribute(c, 4, true)); }
    g.setIndex(new T.BufferAttribute(unpack(buf, e.idx, e.tris * 3, 1, 32), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(.5, .5, .5), .87);
    const m = new T.Mesh(g, n.startsWith('haze') ? haze : painted(n, e, e.uv ? new T.MeshBasicMaterial({ map: tex[n] }) : new T.MeshBasicMaterial(n === 'town' ? { vertexColors: true, side: T.DoubleSide, transparent: true, forceSinglePass: true } : { vertexColors: true, side: T.DoubleSide }))); m.scale.set(...e.size.map(v => v || 1e-3)); m.position.set(...e.lo);
    const p = new T.Group(); p.add(m); p.position.set(...e.at); p.userData.at = e.at; if (n === 'town') m.renderOrder = -1; world.add(p); part[n] = p; tris += e.tris;
  }
  const banks = [[-17, -14, 96, -1, -3, .8], [-12.6, 15, 76, 1, 3, 1]].map(([edge, near, wide, side, order, op]) => {      // clouds below: one bank behind the rock, one before it
    const tall = wide * .39, m = new T.Mesh(new T.PlaneGeometry(wide, tall), new T.MeshBasicMaterial({ map: tex.clouds, transparent: true, depthWrite: false, opacity: op, side: T.DoubleSide })); m.quaternion.copy(eye.quaternion);
    m.position.set(0, edge + tall * .17 - tall / 2, near).applyQuaternion(eye.quaternion).add(new T.Vector3(A[0], A[2], -A[1])); m.scale.x = side; m.renderOrder = order; m.userData.at = m.position.x; m.visible = false; scene.add(m); return m; });
  world.updateMatrixWorld(true); for (const p of Object.values(part)) p.children[0].userData.rest = p.children[0].matrixWorld.clone();
  const thin = Object.keys(part).filter(n => n.startsWith('haze')); for (const n of thin) part[n].visible = false;
  scene.overrideMaterial = new T.MeshBasicMaterial({ side: T.DoubleSide }); gl.setRenderTarget(seen); gl.clear(); gl.render(scene, eye); gl.setRenderTarget(null); scene.overrideMaterial = null; for (const n of thin) part[n].visible = true; for (const m of banks) m.visible = true;
  stage.append(gl.domElement); gl.domElement.tabIndex = 0; gl.domElement.setAttribute('role', 'img'); gl.domElement.setAttribute('aria-label', 'База у 3D: Keep, Кузня, Зал, Ринок, портал і баржі. Стрілки крутять, плюс і мінус наближають.');

  const FAR = 62, cam = new T.PerspectiveCamera(20, 1, 25, 120), home = info.home, now = { ...home }, to = { ...home }; let fit = 20, W = 1, H = 1;      // fit: half the height that the whole view shows
  const cl = (v, a, b) => Math.min(b, Math.max(a, v));
  function size() { W = stage.clientWidth; H = stage.clientHeight; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(W, H, false); cam.aspect = W / H; fit = Math.max(info.frame[0] / cam.aspect, info.frame[1]); }
  new ResizeObserver(size).observe(stage); size();
  function place() {
    for (const k in to) { to.az = cl(to.az, -7, 7); to.el = cl(to.el, 37, 45); to.zoom = cl(to.zoom, 1, 4); const r = 11 * (1 - 1 / to.zoom); to.x = cl(to.x, home.x - r, home.x + r); to.y = cl(to.y, home.y - r, home.y + r); now[k] += (to[k] - now[k]) * (calm ? 1 : .18); }
    // near and far are a matter of the lens, not of walking: the camera stays on the painter's place and only turns around the town
    const a = now.az * Math.PI / 180, e = now.el * Math.PI / 180, half = fit / now.zoom; cam.position.set(home.x + Math.sin(a) * Math.cos(e) * FAR, home.z + Math.sin(e) * FAR, -home.y + Math.cos(a) * Math.cos(e) * FAR); cam.lookAt(home.x, home.z, -home.y);
    cam.fov = 2 * Math.atan(half / FAR) * 180 / Math.PI; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = (now.x - home.x) / (half * cam.aspect); cam.projectionMatrix.elements[9] = (now.y - home.y) * Math.sin(e) / half - (H > W ? .11 / now.zoom : .06 / now.zoom);      // the bar below covers a little cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    uTurn.value = cl((cam.position.distanceTo(eye.position) - .25) / 2, 0, 1);
  }

  const fingers = new Map(); let span = 0, turn = null; const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); span = 0; turn = null; });
  stage.addEventListener('pointermove', e => { const p = fingers.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; const per = 2 * fit / now.zoom / H;
    if (fingers.size === 2) { const [a, b] = [...fingers.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (span) to.zoom *= s / span; span = s; to.x -= dx * per / 2; to.y += dy * per / 2 / Math.sin(now.el * Math.PI / 180); if (span && turn !== null) { let d = ang(a, b) - turn; d = Math.atan2(Math.sin(d), Math.cos(d)); to.az -= d * 57; } turn = ang(a, b); }
    else if (to.zoom > 1.15 && !e.shiftKey) { to.x -= dx * per; to.y += dy * per / Math.sin(now.el * Math.PI / 180); }
    else { to.az -= dx * .12; to.el += dy * .06; } });
  for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, e => { fingers.delete(e.pointerId); span = 0; turn = null; });
  stage.addEventListener('wheel', e => { e.preventDefault(); to.zoom *= Math.exp(-e.deltaY * .0012); }, { passive: false });
  gl.domElement.addEventListener('keydown', e => { const k = { ArrowLeft: ['az', -4], ArrowRight: ['az', 4], ArrowUp: ['el', 3], ArrowDown: ['el', -3], '+': ['zoom', .3], '=': ['zoom', .3], '-': ['zoom', -.3] }[e.key]; if (k) { e.preventDefault(); to[k[0]] += k[1]; } });
  $('home').onclick = () => Object.assign(to, home);

  // speed: the usual frame and the slowest one in a hundred, over the last seconds
  let last = 0, t0 = 0, times = [], run = null, shown = 0;
  const sum = a => { const s = [...a].sort((x, y) => x - y), avg = a.reduce((x, y) => x + y, 0) / a.length; return [Math.round(1000 / avg), Math.round(1000 / s[Math.min(s.length - 1, Math.floor(s.length * .99))])]; };
  const word = f => f >= 50 ? 'Плавно.' : f >= 28 ? 'Прийнятно. Якщо ввімкнено економію заряду, вона сама тримає 30.' : 'Важко для цього пристрою, сцену треба полегшити.';
  document.addEventListener('visibilitychange', () => { last = 0; times = []; if (run) { run = null; $('test').disabled = false; $('num').textContent = 'Перевірку перервано'; $('say').textContent = 'Натисніть кнопку ще раз і не закривайте сторінку 10 секунд.'; shown = Infinity; Object.assign(to, home); } });
  $('test').onclick = () => { run = { at: performance.now(), a: [] }; $('test').disabled = true; $('num').textContent = 'Перевіряю 10 секунд'; $('say').textContent = calm ? 'Камера стоїть: на пристрої вимкнено рух.' : 'Камера сама облетить місто.'; };
  function frame(ms) {
    const dt = last ? Math.min(250, ms - last) : 0; last = ms; if (!t0) t0 = ms; const t = (ms - t0) / 1000;
    if (document.hidden) return; if (dt > 0) { times.push(dt); if (times.length > 120) times.shift(); }
    if (run) { const u = (performance.now() - run.at) / 1e4; if (dt) run.a.push(dt); if (!calm) { to.az = Math.sin(u * 6.28) * 6.5; to.zoom = 1 + 1.6 * Math.sin(u * 3.14); to.x = home.x + Math.sin(u * 6.28) * 4; }
      if (u >= 1) { const [f, l] = sum(run.a.slice(5)); $('num').textContent = 'Кадрів на секунду: ' + f + ', найгірше ' + l; $('say').textContent = word(f) + ' Екран ' + W + '×' + H + '.'; run = null; shown = Infinity; $('test').disabled = false; $('test').textContent = 'Ще раз'; Object.assign(to, home); } }
    else if (ms > shown && times.length > 40) { shown = ms + 1000; $('num').textContent = 'Кадрів на секунду: ' + sum(times)[0]; }
    if (!calm) {
      part.film.rotation.y = -t * .16;
      for (const [i, s, amp] of [[0, .21, 1.4], [1, .17, 1.1]]) for (const n of ['barge', 'haze']) { const p = part[n + i]; if (p) { const a = p.userData.at; p.position.set(a[0] + Math.sin(t * s) * .35, a[1] + Math.sin(t * s) * amp, a[2] + Math.sin(t * .9 + i) * .12); } }
      banks.forEach((m, i) => { m.position.x = m.userData.at + Math.sin(t * .05 + i * 2) * (i ? 1.6 : 2.6); });
      haze.opacity = .18 + .05 * Math.sin(t * 7);
    }
    place(); gl.render(scene, cam);
  }
  window.corner.set = v => { Object.assign(to, v); Object.assign(now, to); };
  place(); gl.compile(scene, cam); gl.setAnimationLoop(frame); $('load').hidden = true; $('bar').hidden = false; document.body.dataset.ready = tris;
}
const pad = (q, w) => { const n = q.length / w, o = new Uint16Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < w; c++) o[i * 4 + c] = q[i * w + c]; return o; };
const flipV = u => { for (let i = 1; i < u.length; i += 2) u[i] = 65535 - u[i]; return u; };
window.corner = { set: null };
start().catch(e => { console.error(e); fail('Не вдалося відкрити 3D на цьому пристрої. Спробуйте оновити сторінку або інший браузер.'); });
