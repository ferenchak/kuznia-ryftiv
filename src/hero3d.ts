// The rigged Meshy hero. heroActor() drives the model and its clips without a renderer, so room3d.ts can stand it
// in the 3D room; heroRig() wraps it in a small offscreen view for the 2D fallback. Run, idle and attack clips cross-fade.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { load, normalise } from './model3d';
import { PAL } from './scene3d';

export interface HeroRig { canvas: HTMLCanvasElement; step(dt: number, moving: boolean, yaw: number, attack: boolean, pace?: number): void; hit(): void; cheer(): void; dispose(): void }
/** The rigged hero without a renderer, for a scene of its own (room3d.ts) or the offscreen view below. */
export interface HeroActor { root: THREE.Group; model: THREE.Object3D; step(dt: number, moving: boolean, yaw: number, attack: boolean, pace?: number): void; hit(): void; cheer(): void; dispose(): void }

export async function heroRig(url: string, px = 320): Promise<HeroRig | null> {
  const actor = await heroActor(url, 2); if (!actor) return null;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = px;
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }); } catch { actor.dispose(); return null; }
  renderer.setPixelRatio(1); renderer.setSize(px, px, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xb8a8d8, PAL.slate, 1.5));
  const key = new THREE.DirectionalLight(0xffd2a8, 2.6); key.position.set(-3, 6, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(PAL.tide, 1.4); rim.position.set(3, 3, -5); scene.add(rim);
  scene.add(actor.root);
  // The run is seen from above at a steep angle, like the painted field.
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50); cam.position.set(0, 4.6, 3.4); cam.lookAt(0, 0.85, 0);
  return {
    canvas,
    step(dt, moving, yaw, attack, pace = 1) { actor.step(dt, moving, yaw, attack, pace); renderer.render(scene, cam); },
    hit: () => actor.hit(), cheer: () => actor.cheer(),
    dispose() { actor.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}

/** Load the GLB, wrap it with normalise() (centred, on the floor, largest side = size) and drive its clips. */
export async function heroActor(url: string, size = 2): Promise<HeroActor | null> {
  let source: THREE.Group;
  try { source = await load(url); } catch { return null; }
  const model = cloneSkinned(source) as THREE.Group;
  const pivot = normalise(model, size);
  const clips = ((source as unknown as { userData: { clips?: THREE.AnimationClip[] } }).userData.clips) ?? [];
  const mixer = new THREE.AnimationMixer(model);
  // Pick each clip by name; a fallback never reuses a clip already taken, so attack can't turn idle into a one-shot.
  const used = new Set<THREE.AnimationClip>();
  const find = (re: RegExp) => { const c = clips.find(x => !used.has(x) && re.test(x.name)) ?? clips.find(x => !used.has(x)); if (c) used.add(c); return c; };
  const run = find(/run|jog|walk/i), idle = find(/idle|stand|breath/i), attack = find(/attack|slash|swing|punch|shoot|hit/i);
  const named = (re: RegExp) => clips.find(x => !used.has(x) && re.test(x.name));
  const hitC = named(/hit|react/i), winC = named(/victory|cheer/i), walkC = named(/walk/i);
  const acts = { idle, run, attack };
  const action = (c?: THREE.AnimationClip) => c ? mixer.clipAction(c) : null;
  const A = { idle: action(acts.idle), run: action(acts.run), attack: action(acts.attack), hit: action(hitC), win: action(winC), walk: action(walkC) };
  for (const a of [A.hit, A.win]) if (a) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
  if (A.hit) A.hit.timeScale = Math.max(1, A.hit.getClip().duration / 0.45);
  // Library attacks run 2-3 s; the run swings every ~0.5 s, so the whole strike is sped up to fit ATK seconds.
  const ATK = 0.55;
  if (A.attack) { A.attack.setLoop(THREE.LoopOnce, 1); A.attack.clampWhenFinished = true; A.attack.timeScale = Math.max(1, A.attack.getClip().duration / ATK); }
  let cur: THREE.AnimationAction | null = null;
  const play = (a: THREE.AnimationAction | null, fade = 0.15) => { if (!a || a === cur) return; a.reset().play(); if (cur) cur.crossFadeTo(a, fade, false); cur = a; };
  play(A.idle ?? A.run, 0);
  let yawNow = 0, atkT = 0, winT = 0;
  return {
    root: pivot, model,
    step(dt, moving, yaw, attack, pace = 1) {
      // A light push on the stick walks, a full push runs; the stride speeds up with the push so feet don't skate.
      const gait = moving && A.walk && pace < 0.55 ? A.walk : A.run;
      if (gait) gait.timeScale = gait === A.walk ? 0.75 + pace : 0.8 + 0.35 * pace;
      if (attack && A.attack) { atkT = ATK; winT = 0; if (cur === A.attack) A.attack.reset().play(); else play(A.attack, 0.08); }
      atkT -= dt; winT -= dt;
      if (moving) winT = 0;
      // Any finished one-shot (clamped on its last frame) hands back to run or idle.
      if (atkT <= 0 && (winT <= 0 || (cur && !cur.isRunning()))) play(moving ? gait : (A.idle ?? A.run));
      let d = yaw - yawNow; d = Math.atan2(Math.sin(d), Math.cos(d)); yawNow += d * Math.min(1, dt * 14);
      pivot.rotation.y = yawNow;
      mixer.update(dt);
    },
    // A short flinch that never cuts off a swing; the victory cheer plays once the room is clear, until the hero moves.
    hit() { if (A.hit && atkT <= 0) { atkT = 0.4; winT = 0; A.hit.reset(); play(A.hit, 0.05); } },
    cheer() { if (A.win) { winT = Math.min(2.4, A.win.getClip().duration); A.win.reset(); play(A.win, 0.2); } },
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(model); pivot.removeFromParent(); },
  };
}
