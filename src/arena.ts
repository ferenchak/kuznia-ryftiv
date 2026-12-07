// The clash arena: three hero figurines facing a guardian, built from simple shapes in the shared
// toon style (scene3d.ts). Lazy-loaded with Three.js; the 2D picture stays if WebGL is missing.
import * as THREE from 'three';
import { CLASSES, type HeroClass } from './data';
import { createStage, part, PAL, reducedMotion } from './scene3d';

type Kind = 'beast' | 'golem' | 'wraith';
const hex = (c: string) => parseInt(c.slice(1), 16);

// What each class carries, so the figurines read at a glance.
function hero(cls: HeroClass): THREE.Group {
  const g = new THREE.Group();
  const col = hex(CLASSES[cls].color);
  const body = part(new THREE.CylinderGeometry(0.24, 0.36, 0.86, 7), PAL.seam); body.position.y = 0.43; g.add(body);
  const sash = part(new THREE.CylinderGeometry(0.3, 0.33, 0.16, 7), col); sash.position.y = 0.52; g.add(sash);
  const head = part(new THREE.IcosahedronGeometry(0.2, 0), PAL.bone); head.position.y = 1.02; g.add(head);
  const hood = part(new THREE.ConeGeometry(0.24, 0.3, 7), col); hood.position.y = 1.2; g.add(hood);
  let tool: THREE.Mesh;
  switch (cls) {
    case 'smith': tool = part(new THREE.BoxGeometry(0.26, 0.18, 0.18), PAL.heat, 0.5); tool.position.set(0.32, 0.95, 0); break;
    case 'warden': tool = part(new THREE.BoxGeometry(0.08, 0.7, 0.5), PAL.bone); tool.position.set(0.34, 0.55, 0); break;
    case 'oracle': tool = part(new THREE.OctahedronGeometry(0.11), PAL.tide, 0.8); tool.position.set(0.34, 1.25, 0); break;
    case 'medic': tool = part(new THREE.BoxGeometry(0.22, 0.2, 0.12), PAL.bone); tool.position.set(-0.3, 0.6, 0); break;
    case 'hacker': tool = part(new THREE.BoxGeometry(0.2, 0.26, 0.04), PAL.tide, 0.6); tool.position.set(0.32, 0.72, 0.1); break;
    case 'hunter': tool = part(new THREE.BoxGeometry(0.5, 0.06, 0.06), 0x7a5a3a); tool.position.set(0.2, 0.95, -0.22); tool.rotation.z = 0.5; break;
    default: tool = part(new THREE.SphereGeometry(0.08, 8, 6), PAL.heat2, 0.9); tool.position.set(0, 1.28, 0.18);
  }
  tool.scale.multiplyScalar(1.5); g.add(tool);
  return g;
}

function guardian(kind: Kind): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'beast') {
    const body = part(new THREE.IcosahedronGeometry(0.75, 0), 0x3a3f4a); body.scale.set(1.4, 0.8, 0.9); body.position.y = 0.75; g.add(body);
    const head = part(new THREE.IcosahedronGeometry(0.42, 0), 0x464c58); head.position.set(-0.95, 0.95, 0); g.add(head);
    for (let i = 0; i < 5; i++) {
      const spike = part(new THREE.ConeGeometry(0.12, 0.6, 5), PAL.tide, 0.7, 0.03);
      spike.position.set(-0.5 + i * 0.28, 1.35 - Math.abs(i - 2) * 0.06, 0); spike.rotation.z = 0.3 - i * 0.15; g.add(spike);
    }
    for (const x of [-0.6, 0.6]) for (const z of [-0.35, 0.35]) { const leg = part(new THREE.CylinderGeometry(0.09, 0.12, 0.5, 5), 0x2c3038); leg.position.set(x, 0.25, z); g.add(leg); }
  } else if (kind === 'golem') {
    const base = part(new THREE.DodecahedronGeometry(0.62, 0), 0x6b4a36); base.position.y = 0.62; g.add(base);
    const chest = part(new THREE.DodecahedronGeometry(0.56, 0), 0x7d5a40); chest.position.y = 1.4; g.add(chest);
    const core = part(new THREE.OctahedronGeometry(0.2), PAL.tide, 1); core.position.set(-0.45, 1.42, 0); g.add(core);
    const head = part(new THREE.BoxGeometry(0.42, 0.34, 0.4), 0x5a3e2e); head.position.y = 2.05; g.add(head);
    for (const z of [-0.7, 0.7]) { const arm = part(new THREE.BoxGeometry(0.3, 0.9, 0.3), 0x6b4a36); arm.position.set(-0.1, 1.2, z); g.add(arm); }
  } else {
    const robe = part(new THREE.ConeGeometry(0.62, 1.9, 7), 0x2a2f3a); robe.position.y = 1.15; g.add(robe);
    const head = part(new THREE.IcosahedronGeometry(0.3, 0), PAL.bone); head.position.y = 2.2; g.add(head);
    const ring = part(new THREE.TorusGeometry(0.62, 0.05, 6, 24), PAL.tide, 0.9, 0.02); ring.position.y = 2.2; ring.rotation.y = Math.PI / 2; g.add(ring);
  }
  return g;
}

export function mountArena(host: HTMLElement, classes: HeroClass[], kind: Kind) {
  host.classList.add('live');
  const stage = createStage(host, { cam: [0.3, 4.4, 8.4], look: [0, 0.7, 0], fov: 30 });
  const heroes = classes.map((c, i) => {
    const h = hero(c); h.position.set(-2.2 - (i === 1 ? 0.9 : 0), 0, (i - 1) * 1.6); h.rotation.y = Math.PI / 2 - 0.35; h.scale.setScalar(1.25); stage.scene.add(h); return h;
  });
  const foe = guardian(kind); foe.position.set(2.2, 0, 0); foe.rotation.y = -0.5; stage.scene.add(foe);
  const still = reducedMotion();
  const anim: { obj: THREE.Object3D; t0: number; dur: number; base: THREE.Vector3; dir: number; kind: 'lunge' | 'shake' }[] = [];
  const flashes: { mats: THREE.MeshToonMaterial[]; t0: number; color: number }[] = [];
  const mats = (o: THREE.Object3D) => { const r: THREE.MeshToonMaterial[] = []; o.traverse(x => { const m = (x as THREE.Mesh).material; if (m instanceof THREE.MeshToonMaterial) r.push(m); }); return r; };

  stage.onFrame(t => {
    const now = performance.now();
    if (!still) {
      heroes.forEach((h, i) => { h.position.y = Math.max(0, Math.sin(t * 2 + i) * 0.02); });
      foe.scale.setScalar(1 + Math.sin(t * 1.6) * 0.015);
    }
    for (let i = anim.length - 1; i >= 0; i--) {
      const a = anim[i], k = Math.min(1, (now - a.t0) / a.dur);
      if (a.kind === 'lunge') a.obj.position.x = a.base.x + Math.sin(k * Math.PI) * 0.9 * a.dir;
      else a.obj.position.z = a.base.z + Math.sin(k * Math.PI * 6) * 0.08 * (1 - k);
      if (k >= 1) { a.obj.position.copy(a.base); anim.splice(i, 1); }
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i], k = Math.min(1, (now - f.t0) / 300);
      f.mats.forEach(m => { m.emissive.setHex(f.color); m.emissiveIntensity = (1 - k) * 0.9; });
      if (k >= 1) { f.mats.forEach(m => { m.emissive.setHex(0); m.emissiveIntensity = 0; }); flashes.splice(i, 1); }
    }
  });

  const objOf = (who: 'foe' | number) => (who === 'foe' ? foe : heroes[who] ?? heroes[0]);
  return {
    act(who: 'foe' | number) {
      if (still) return;
      const o = objOf(who); if (anim.some(a => a.obj === o)) return;
      anim.push({ obj: o, t0: performance.now(), dur: 420, base: o.position.clone(), dir: who === 'foe' ? -1 : 1, kind: 'lunge' });
    },
    hit(who: 'foe' | number, kind: 'hit' | 'heal' | 'block') {
      const targets = who === 'foe' ? [foe] : heroes;
      targets.forEach(o => {
        const m = mats(o).filter(x => x.emissiveIntensity === 0);
        flashes.push({ mats: m, t0: performance.now(), color: kind === 'heal' ? PAL.tide : kind === 'block' ? PAL.bone : PAL.heat });
        if (!still && kind === 'hit' && !anim.some(a => a.obj === o)) anim.push({ obj: o, t0: performance.now(), dur: 300, base: o.position.clone(), dir: 1, kind: 'shake' });
      });
    },
    dispose() { stage.dispose(); },
  };
}
