// An animated 3D hero for the 2D run: a small offscreen three.js view renders the rigged Meshy model,
// and rift.ts stamps that picture onto its canvas each frame. Run, idle and attack clips cross-fade.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { load, normalise } from './model3d';
import { PAL } from './scene3d';

export interface HeroRig { canvas: HTMLCanvasElement; step(dt: number, moving: boolean, yaw: number, attack: boolean): void; dispose(): void }

export async function heroRig(url: string, px = 256): Promise<HeroRig | null> {
  let source: THREE.Group;
  try { source = await load(url); } catch { return null; }
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = px;
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }); } catch { return null; }
  renderer.setPixelRatio(1); renderer.setSize(px, px, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xb8a8d8, PAL.slate, 1.5));
  const key = new THREE.DirectionalLight(0xffd2a8, 2.6); key.position.set(-3, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(PAL.tide, 1.4); rim.position.set(3, 3, -5); scene.add(rim);
  const model = cloneSkinned(source) as THREE.Group;
  const pivot = normalise(model, 2); scene.add(pivot);
  // The run is seen from above at a steep angle, like the painted field.
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50); cam.position.set(0, 4.6, 3.4); cam.lookAt(0, 0.85, 0);
  const clips = ((source as unknown as { userData: { clips?: THREE.AnimationClip[] } }).userData.clips) ?? [];
  const mixer = new THREE.AnimationMixer(model);
  const find = (re: RegExp, i: number) => clips.find(c => re.test(c.name)) ?? clips[i] ?? clips[0];
  const acts = {
    idle: find(/idle|stand|breath/i, 0), run: find(/run|walk|jog/i, 1), attack: find(/attack|slash|swing|punch|shoot/i, 2),
  };
  const action = (c?: THREE.AnimationClip) => c ? mixer.clipAction(c) : null;
  const A = { idle: action(acts.idle), run: action(acts.run), attack: action(acts.attack) };
  if (A.attack) { A.attack.setLoop(THREE.LoopOnce, 1); A.attack.clampWhenFinished = false; }
  let cur: THREE.AnimationAction | null = null;
  const play = (a: THREE.AnimationAction | null, fade = 0.15) => { if (!a || a === cur) return; a.reset().play(); if (cur) cur.crossFadeTo(a, fade, false); cur = a; };
  play(A.idle ?? A.run, 0);
  let yawNow = 0, atkT = 0;
  return {
    canvas,
    step(dt, moving, yaw, attack) {
      if (attack && A.attack) { atkT = Math.min(0.45, A.attack.getClip().duration); play(A.attack, 0.08); }
      atkT -= dt;
      if (atkT <= 0) play(moving ? A.run : A.idle);
      let d = yaw - yawNow; d = Math.atan2(Math.sin(d), Math.cos(d)); yawNow += d * Math.min(1, dt * 14);
      pivot.rotation.y = yawNow;
      mixer.update(dt);
      renderer.render(scene, cam);
    },
    dispose() { mixer.stopAllAction(); renderer.dispose(); },
  };
}
