// Live WebGL layer (Three.js): drifting rift embers behind the UI and a 3D particle burst for chest openings.
// Loaded lazily so the game shell paints first; skipped entirely for reduced-motion users.
import { crisp } from './crisp';
import * as THREE from 'three';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 820px)').matches;
const PALETTE = [0xff7a2f, 0xffb24a, 0xff9f43, 0x4fd6c8, 0xece4d4];

function sprite(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,255,255,.55)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function embers(count: number, spread: THREE.Vector3, tex: THREE.Texture, size: number) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), seed = new Float32Array(count);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread.x; pos[i * 3 + 1] = (Math.random() - 0.5) * spread.y; pos[i * 3 + 2] = (Math.random() - 0.5) * spread.z;
    c.setHex(PALETTE[Math.floor(Math.random() * PALETTE.length)]).multiplyScalar(0.6 + Math.random() * 0.6);
    col.set([c.r, c.g, c.b], i * 3); seed[i] = Math.random();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 });
  return { points: new THREE.Points(geo, mat), seed };
}

// Full-page ember field with pointer / gyroscope parallax.
export function initSky() {
  if (reduced) return;
  const canvas = document.createElement('canvas'); canvas.className = 'fx-sky';
  document.body.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.75));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100); cam.position.z = 12;
  const tex = sprite();
  const { points, seed } = embers(mobile ? 260 : 520, new THREE.Vector3(34, 22, 16), tex, mobile ? 0.22 : 0.18);
  scene.add(points);
  // Faint rift glow: a soft vertical streak far behind the embers.
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(4, 30), new THREE.MeshBasicMaterial({ map: tex, color: 0x14f195, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.set(6, 2, -10); glow.rotation.z = -0.35; scene.add(glow);
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize);
  const target = { x: 0, y: 0 };
  addEventListener('pointermove', e => { target.x = (e.clientX / innerWidth - 0.5) * 1.6; target.y = (e.clientY / innerHeight - 0.5) * 1.0; });
  addEventListener('deviceorientation', e => { if (e.gamma != null && e.beta != null) { target.x = e.gamma / 45; target.y = (e.beta - 45) / 60; } });
  const pos = points.geometry.attributes.position as THREE.BufferAttribute;
  let last = performance.now(), running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(loop); } });
  function loop(t: number) {
    if (!running) return;
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    for (let i = 0; i < seed.length; i++) {
      let y = pos.getY(i) + dt * (0.25 + seed[i] * 0.6);
      let x = pos.getX(i) + Math.sin(t / 1600 + seed[i] * 20) * dt * 0.25;
      if (y > 11) { y = -11; x = (Math.random() - 0.5) * 34; }
      pos.setXY(i, x, y);
    }
    pos.needsUpdate = true;
    glow.material.opacity = 0.1 + Math.sin(t / 900) * 0.04;
    cam.position.x += (target.x - cam.position.x) * 0.04; cam.position.y += (-target.y - cam.position.y) * 0.04; cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

// One-shot 3D burst over an element: a spiral of light that flies toward the viewer.
export function burst(host: HTMLElement, colorHex = 0x14f195, ms = 2200) {
  if (reduced) return;
  const canvas = document.createElement('canvas'); canvas.className = 'fx-burst';
  host.appendChild(canvas);
  const r = host.getBoundingClientRect();
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true });
  renderer.setPixelRatio(crisp(3)); renderer.setSize(r.width, r.height, false);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(55, r.width / r.height, 0.1, 50); cam.position.z = 6;
  const tex = sprite();
  const n = 420;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const vel: THREE.Vector3[] = [];
  const base = new THREE.Color(colorHex), alt = new THREE.Color(0x9945ff), gold = new THREE.Color(0xffd166);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 1.2 + Math.random() * 3.2;
    vel.push(new THREE.Vector3(Math.cos(a) * s, Math.sin(a) * s * 0.8 + 0.6, 1 + Math.random() * 3));
    const c = (i % 3 === 0 ? alt : i % 7 === 0 ? gold : base).clone().multiplyScalar(0.7 + Math.random() * 0.5);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 0.16, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(new THREE.Points(geo, mat));
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: colorHex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(core);
  const t0 = performance.now();
  const p = geo.attributes.position as THREE.BufferAttribute;
  function loop(t: number) {
    const k = (t - t0) / ms;
    if (k >= 1) { renderer.dispose(); geo.dispose(); mat.dispose(); canvas.remove(); return; }
    const e = 1 - Math.pow(1 - Math.min(1, k * 1.4), 3);
    for (let i = 0; i < n; i++) {
      const v = vel[i], sw = k * 3 + i;
      p.setXYZ(i, v.x * e + Math.sin(sw) * 0.15 * e, v.y * e - k * k * 1.5, v.z * e);
    }
    p.needsUpdate = true;
    mat.opacity = 1 - k * k;
    core.scale.setScalar(0.5 + Math.sin(Math.min(1, k * 2) * Math.PI) * 4);
    core.material.opacity = 1 - k;
    scene.rotation.z = k * 0.6;
    renderer.render(scene, cam);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
