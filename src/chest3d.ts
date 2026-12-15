// v27c: the chest opening in real 3D. The Meshy chest (public/models/chest/rift-chest.glb) is one mesh, so the lid is cut
// off it here: every triangle above the seam goes into a lid mesh hung on a hinge at the lid's back edge. Mounted with
// mountModel() (centred, scaled and framed like every model), then only the lid, the chest's hop and an inner light move.
// Lazy-loaded with three.js from main.ts chestCeremony; the painted chest stays as the fallback when WebGL is missing.
import * as THREE from 'three';
import { mountModel } from './model3d';

/** lvl: the rolled rarity, 0 Common .. 4 Legendary. Each step up opens bigger: more light, more sparks, a shock ring
 *  from Rare, a hover over a rune circle from Mythic, a long slow swing from Legendary (the overlay adds the dark and
 *  the god-rays around it, chest27.css .lv3 / .lv4). */
export interface Chest3D { knock(i: number): void; build(ms: number): void; open(lvl?: number): Promise<void>; dispose(): void }

const URL_ = '/models/chest/rift-chest.glb';
const SEAM = +(new URLSearchParams(location.search).get('seam') ?? 0.62); // share of the height where the lid starts
const FRONT = +(new URLSearchParams(location.search).get('front') ?? 1);   // +1: front faces +z in the model

const KIND_TINT: Record<string, number> = { hero: 0xffe2b0, gear: 0xd6e2f4, res: 0xd2ecbe };
const KIND_GLOW: Record<string, number> = { hero: 0x3a2200, gear: 0x0a1a30, res: 0x0c2208 };

export async function chest3d(host: HTMLElement, tint: string, kind: string, reduced: () => boolean): Promise<Chest3D | null> {
  const st = await mountModel(host, URL_, { size: 2, spin: 0, drag: false, tilt: 0.38, zoom: 0.84, bright: true, fill: 0 });
  if (!st) return null;
  const pivot = st.pivot;
  let mesh: THREE.Mesh | null = null;
  pivot.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !mesh) mesh = m; });
  if (!mesh) { st.dispose(); return null; }
  const me = mesh as THREE.Mesh;
  // Work in the mesh's own space: split the triangles by their centroid height.
  const src = me.geometry.index ? me.geometry.toNonIndexed() : me.geometry.clone();
  src.computeBoundingBox(); const bb = src.boundingBox!;
  const seamY = bb.min.y + (bb.max.y - bb.min.y) * SEAM;
  const pos = src.attributes.position as THREE.BufferAttribute;
  const lidIdx: number[] = [], bodyIdx: number[] = [];
  for (let t = 0; t < pos.count; t += 3) {
    const cy = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3;
    (cy > seamY ? lidIdx : bodyIdx).push(t);
  }
  const pick = (tris: number[]) => {
    const g = new THREE.BufferGeometry();
    for (const name of Object.keys(src.attributes)) {
      const a = src.attributes[name] as THREE.BufferAttribute, n = a.itemSize, out = new Float32Array(tris.length * 3 * n);
      let k = 0; for (const t of tris) for (let v = 0; v < 3; v++) for (let c = 0; c < n; c++) out[k++] = a.getComponent(t + v, c);
      g.setAttribute(name, new THREE.BufferAttribute(out, n));
    }
    return g;
  };
  const lidG = pick(lidIdx), bodyG = pick(bodyIdx);
  // The hinge: the lid's back edge at the seam.
  lidG.computeBoundingBox(); const lb = lidG.boundingBox!;
  const hinge = new THREE.Vector3(0, seamY, FRONT > 0 ? lb.min.z : lb.max.z);
  lidG.translate(-hinge.x, -hinge.y, -hinge.z);
  const old = me.geometry; me.geometry = bodyG; old.dispose(); src.dispose();
  // Each kind wears its own metal: a gentle multiply over the painted texture (hero gold, gear steel, resources moss).
  const mat = (me.material as THREE.MeshStandardMaterial).clone(); mat.color = new THREE.Color(KIND_TINT[kind] ?? 0xffffff); mat.emissive = new THREE.Color(KIND_GLOW[kind] ?? 0); me.material = mat;
  // v27d: the Temple look: dark steel plates in brass frames (the Meshy paint recoloured, public/img/v27/chest-steel.webp).
  const old0 = mat.map;
  new THREE.TextureLoader().load('/img/v27/chest-steel.webp', t => { if (!alive) { t.dispose(); return; } t.flipY = false; t.colorSpace = THREE.SRGBColorSpace;
    if (old0) { t.wrapS = old0.wrapS; t.wrapT = old0.wrapT; t.channel = old0.channel; } mat.map = t; mat.needsUpdate = true; steelTex = t; });
  const lidMesh = new THREE.Mesh(lidG, mat); lidMesh.castShadow = me.castShadow;
  const hingeG = new THREE.Group(); hingeG.position.copy(hinge); hingeG.add(lidMesh); me.add(hingeG);
  // The light inside: a warm point light in the rarity colour and a glowing disc just under the seam.
  const col = new THREE.Color(tint);
  const inner = new THREE.PointLight(col, 0, 3, 1.6); inner.position.set(0, seamY - (bb.max.y - bb.min.y) * 0.05, (bb.min.z + bb.max.z) / 2); me.add(inner);
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d')!;
  const gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,248,226,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64); const glowT = new THREE.CanvasTexture(gc);
  const glowM = new THREE.MeshBasicMaterial({ map: glowT, color: col.clone().lerp(new THREE.Color(0xfff4d6), 0.35), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry((bb.max.x - bb.min.x) * 0.86, (bb.max.z - bb.min.z) * 0.8).rotateX(-Math.PI / 2), glowM);
  glow.position.set((bb.min.x + bb.max.x) / 2, seamY - (bb.max.y - bb.min.y) * 0.02, (bb.min.z + bb.max.z) / 2); me.add(glow);
  // Sparks: one pool of additive points, launched from inside the chest on open.
  const H = bb.max.y - bb.min.y, W = bb.max.x - bb.min.x, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
  const NP = 140, pPos = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP);
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setDrawRange(0, 0);
  const pMat = new THREE.PointsMaterial({ map: glowT, color: col.clone().lerp(new THREE.Color(0xffffff), 0.3), size: H * 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const sparks = new THREE.Points(pGeo, pMat); sparks.frustumCulled = false; me.add(sparks);
  let pN = 0;
  const launch = (n: number, speed: number) => { pN = Math.min(NP, n);
    for (let i = 0; i < pN; i++) { const a = Math.random() * Math.PI * 2, r = Math.random() * W * 0.3;
      pPos.set([cx + Math.cos(a) * r, seamY, cz + Math.sin(a) * r * 0.6], i * 3);
      pVel.set([Math.cos(a) * (0.3 + Math.random()) * speed * 0.35, (0.9 + Math.random() * 1.1) * speed, Math.sin(a) * (0.3 + Math.random()) * speed * 0.25], i * 3);
      pLife[i] = 0.7 + Math.random() * 0.9; }
    pGeo.setDrawRange(0, pN); pGeo.attributes.position.needsUpdate = true; pMat.opacity = 1; };
  // A shock ring along the floor (Rare and up) and a rune circle under the chest (Mythic and up).
  const ringM = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 64).rotateX(-Math.PI / 2), ringM); ring.position.set(cx, bb.min.y + H * 0.01, cz); me.add(ring);
  const rc = document.createElement('canvas'); rc.width = rc.height = 256; const rx = rc.getContext('2d')!;
  rx.strokeStyle = '#fff'; rx.lineWidth = 4; rx.beginPath(); rx.arc(128, 128, 118, 0, 7); rx.stroke(); rx.lineWidth = 2; rx.beginPath(); rx.arc(128, 128, 96, 0, 7); rx.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; rx.save(); rx.translate(128 + Math.cos(a) * 107, 128 + Math.sin(a) * 107); rx.rotate(a + Math.PI / 2);
    rx.beginPath(); rx.moveTo(-5, -6); rx.lineTo(0, 6); rx.lineTo(5, -6); if (i % 2) { rx.moveTo(-5, 0); rx.lineTo(5, 0); } rx.stroke(); rx.restore(); }
  rx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; rx.lineTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); } rx.closePath(); rx.stroke();
  const runeT = new THREE.CanvasTexture(rc);
  const runeM = new THREE.MeshBasicMaterial({ map: runeT, color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const rune = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.7, W * 1.7).rotateX(-Math.PI / 2), runeM); rune.position.set(cx, bb.min.y + H * 0.005, cz); me.add(rune);
  let ringT = -1, runeA = 0, runeAT = 0, lift = 0, liftT = 0, power = 1;
  // A three-quarter view, the way the painted chest stood.
  pivot.rotation.y = -0.55;
  const baseY = pivot.position.y, baseS = pivot.scale.x;

  // Motion: the lid angle is a damped spring towards its target; a knock kicks it; the body squashes on each kick.
  let steelTex: THREE.Texture | null = null;
  let ang = 0, vel = 0, target = 0, hop = 0, hopV = 0, leak = 0, leakT = 0, alive = true, last = performance.now();
  let buildAt = 0, buildMs = 0; // the reel: the lid trembles harder and harder until it gives
  const sign = FRONT > 0 ? -1 : 1; // opening tips the front edge up and back
  const tick = (now: number) => {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const k = target > 1 ? 70 : 260, d = target > 1 ? 9 : 16;      // the open swing is looser, the rattle stiff
    vel += (k * (target - ang) - d * vel) * dt; ang += vel * dt;
    hopV += (-420 * hop - 22 * hopV) * dt; hop += hopV * dt;
    leak += (leakT - leak) * Math.min(1, dt * 10);
    let tremble = 0;
    if (buildMs && target < 1) { const u = Math.min(1, (now - buildAt) / buildMs); tremble = (0.012 + 0.05 * u * u) * Math.max(0, Math.sin(now * 0.05)); leakT = 0.3 + 0.5 * u; pivot.rotation.z = Math.sin(now * 0.061) * 0.006 * u; }
    else pivot.rotation.z = 0;
    hingeG.rotation.x = sign * Math.max(-0.08, ang + tremble);
    pivot.position.y = baseY + Math.max(0, hop) * 0.25;
    pivot.scale.set(baseS * (1 - hop * 0.12), baseS * (1 + hop * 0.2), baseS * (1 - hop * 0.12));
    inner.intensity = leak * 7 * power; glowM.opacity = Math.min(0.9, leak * 0.7 * Math.sqrt(power));
    // the hover (Mythic+): the chest rises and hangs, trembling
    lift += (liftT - lift) * Math.min(1, dt * 4); pivot.position.y += lift * H * 0.6 * baseS;
    if (liftT > 0 && target < 1) pivot.rotation.z = Math.sin(now * 0.08) * 0.02 * liftT;
    if (pN) { let alive2 = 0; for (let i = 0; i < pN; i++) { if (pLife[i] <= 0) continue; alive2++; pLife[i] -= dt;
        pVel[i * 3 + 1] -= H * 1.6 * dt; pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
        if (pLife[i] <= 0) pPos[i * 3 + 1] = -1e3; }
      pGeo.attributes.position.needsUpdate = true; if (!alive2) { pN = 0; pGeo.setDrawRange(0, 0); } }
    if (ringT >= 0) { ringT += dt; const u = ringT / 0.7; ring.scale.setScalar(W * (0.3 + u * 1.6)); ringM.opacity = Math.max(0, 0.9 * (1 - u)); if (u >= 1) ringT = -1; }
    runeA += (runeAT - runeA) * Math.min(1, dt * 3); runeM.opacity = runeA; rune.rotation.y += dt * (0.4 + runeA);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
  return {
    knock(i: number) {
      if (reduced()) return;
      vel += [1.2, 1.7, 2.6][i] ?? 2.6; hopV += 3 + i * 0.8; leakT = 0.25 + i * 0.2;
    },
    build(ms: number) { if (reduced()) return; buildAt = performance.now(); buildMs = ms; },
    async open(lvl = 1) {
      lvl = Math.max(0, Math.min(4, lvl | 0)); power = [0.7, 0.9, 1.15, 1.5, 2][lvl];
      leakT = 1.4;
      if (reduced()) { ang = 1.9; target = 1.9; return; }
      if (lvl >= 3) { runeAT = 0.85; liftT = 1; leakT = 1.8; await wait(lvl === 4 ? 900 : 520); }
      // Anticipation: a small dip, then the lid swings back past open and settles (Legendary swings slower and wider).
      hopV -= 2.6; await wait(110);
      target = lvl === 4 ? 2.05 : 1.92; vel += [8, 10, 11, 13, 9][lvl]; hopV += 3.8;
      launch([14, 26, 44, 80, 140][lvl], H * [1.6, 1.9, 2.3, 2.8, 3.3][lvl]); if (lvl >= 2) ringT = 0;
      await wait(lvl === 4 ? 520 : 300);
      liftT = 0; hopV -= 1.4; if (lvl >= 3) { launch(lvl === 4 ? 120 : 60, H * 2.4); ringT = 0; } await wait(120); // the lid hits its stop: a jolt
    },
    dispose() { alive = false; glow.geometry.dispose(); glowM.dispose(); glowT.dispose(); steelTex?.dispose(); pGeo.dispose(); pMat.dispose(); ring.geometry.dispose(); ringM.dispose(); rune.geometry.dispose(); runeM.dispose(); runeT.dispose(); mat.dispose(); lidG.dispose(); st.dispose(); },
  };
}
