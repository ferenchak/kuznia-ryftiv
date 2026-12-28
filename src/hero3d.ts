// The rigged Meshy hero. heroActor() drives the model and its clips without a renderer, so room3d.ts can stand it
// in the 3D room; heroRig() wraps it in a small offscreen view for the 2D fallback. Run, idle and attack clips cross-fade.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { hidFromUrl } from './herolook';
import { GEAR, OWN } from './ownmodels';
import { bodyBox, dress, hueFromUrl, load, normalise, recolour, soon } from './model3d';
import { PAL } from './scene3d';
import { armHero, classFromUrl, tierFromUrl, stonesFromUrl, tierRing, weaponFromUrl, armFromUrl, lookFromUrl, glowFromUrl } from './weapons3d';

export interface HeroRig { canvas: HTMLCanvasElement; step(dt: number, moving: boolean, yaw: number, attack: boolean, pace?: number, aimYaw?: number): void; hit(): void; cheer(): void; dispose(): void; strikeAt: number }
/** The rigged hero without a renderer, for a scene of its own (room3d.ts) or the offscreen view below. */
export interface HeroActor {
  /** settles when the hero's own weapon is in the hands */ ready: Promise<unknown>;
  root: THREE.Group; model: THREE.Object3D;
  /** speed: ground speed in root units per second (after normalise). With it the run/walk clip plays at the rate its
   *  feet move, so they don't slide; without it the stick push (pace) sets the rate. Returns true on a footfall.
   *  aimYaw (v17): where the weapon points; the torso turns to it over the running legs (the whole body past ~100 degrees). */
  step(dt: number, moving: boolean, yaw: number, attack: boolean, pace?: number, speed?: number, aimYaw?: number): boolean;
  hit(): void; cheer(): void; dispose(): void;
  /** v58: a blow rocks the body the way it came (x, z on the floor); fall: it goes down backwards and stays down. */
  jolt(x: number, z: number): void; fall(): void;
  /** Seconds from the start of a swing to its strike frame (the weapon hand's fastest moment), measured from the clip. */
  strikeAt: number;
  /** World position where shot i leaves: the class weapon's muzzle (v17), else the weapon hand of the attack clip. */
  hand(out: THREE.Vector3, i?: number): THREE.Vector3;
}

export async function heroRig(url: string, px = 320): Promise<HeroRig | null> {
  const actor = await heroActor(url, 2, undefined, { run: true }); if (!actor) return null;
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
    step(dt, moving, yaw, attack, pace = 1, aimYaw) { actor.step(dt, moving, yaw, attack, pace, undefined, aimYaw); renderer.render(scene, cam); },
    strikeAt: actor.strikeAt,
    hit: () => actor.hit(), cheer: () => actor.cheer(),
    dispose() { actor.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}

/** Load the GLB, wrap it with normalise() (centred, on the floor, largest side = size) and drive its clips. */
/** opts.run (v17 round 3): dressed for the run: oversized weapon, a tier ring. */
export async function heroActor(url: string, size = 2, cls?: string, opts: { run?: boolean } = {}): Promise<HeroActor | null> {
  let source: THREE.Group;
  try { source = await load(url); } catch { return null; }
  const model = cloneSkinned(source) as THREE.Group;
  recolour(model, hueFromUrl(url));
  const pivot = normalise(model, size), hid = hidFromUrl(url);
  await dress(model, pivot, hid, classFromUrl(url));
  const clips = ((source as unknown as { userData: { clips?: THREE.AnimationClip[] } }).userData.clips) ?? [];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // v17: the class weapon in the hands, and the upper-body poses that use it (weapons3d.ts). With it the attack clip
  // (a generic library swing, often an empty-handed wave) is not played: the arms draw, aim and fire procedurally.
  // The hero's tier (the url's t=) shows in the weapon's metal and runes, and as a ring on the floor (not on the body).
  const tier = tierFromUrl(url);
  const armed = armHero(model, pivot, cls ?? classFromUrl(url), { wcls: weaponFromUrl(url), reduced: () => reduced.matches, debug: location.search.includes('debug3d'), tier, arm: armFromUrl(url), look: lookFromUrl(url), glow: glowFromUrl(url), own: OWN[hid ?? ''], gear: GEAR[hid ?? ''], run: opts.run });
  await soon(armed?.ready); // v77
  // The ring lies on the floor in root units (the pivot is scaled by normalise), a little wider than the body's footprint.
  const ring = tierRing(tier, () => reduced.matches, stonesFromUrl(url));
  if (ring) {
    const b = bodyBox(model, pivot, o => o.userData.prop), k = pivot.scale.x, rad = Math.max(0.38, Math.min(0.78, 0.62 * Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * k + 0.12)); // v18: 1.25x the footprint, so the body never hides the back of the ring
    const hold = new THREE.Group(); hold.scale.setScalar(rad / k); hold.position.y = 0.012 / k; hold.add(ring.obj); pivot.add(hold);
  }
  const mixer = new THREE.AnimationMixer(model);
  // Pick each clip by name; a fallback never reuses a clip already taken, so attack can't turn idle into a one-shot.
  const used = new Set<THREE.AnimationClip>();
  const find = (re: RegExp) => { const c = clips.find(x => !used.has(x) && re.test(x.name)) ?? clips.find(x => !used.has(x)); if (c) used.add(c); return c; };
  const run = find(/run|jog|walk/i), idle = find(/idle|stand|breath/i), attack = armed ? undefined : find(/attack|slash|swing|punch|shoot|hit/i);
  const named = (re: RegExp) => clips.find(x => !used.has(x) && re.test(x.name));
  const hitC = named(/hit|react/i), winC = named(/victory|cheer/i), walkC = named(/walk/i);
  const acts = { idle, run, attack };
  const action = (c?: THREE.AnimationClip) => c ? mixer.clipAction(c) : null;
  const A = { idle: action(acts.idle), run: action(acts.run), attack: action(acts.attack), hit: action(hitC), win: action(winC), walk: action(walkC) };
  for (const a of [A.hit, A.win]) if (a) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
  if (A.hit) A.hit.timeScale = Math.max(1, A.hit.getClip().duration / 0.45);
  // Library attacks run 2-3 s; the run swings every ~0.5 s, so the whole strike is sped up to fit ATK seconds.
  const ATK = 0.55;
  if (armed) A.attack = null;
  if (A.attack) { A.attack.setLoop(THREE.LoopOnce, 1); A.attack.clampWhenFinished = true; A.attack.timeScale = Math.max(1, A.attack.getClip().duration / ATK); }
  // v16: measured once from the clips, so any rigged hero works. A scratch mixer samples the pose (then is dropped):
  //  - the gait clips' natural ground speed (the planted foot's backward speed) and their footfall moments;
  //  - the attack clip's strike moment and weapon hand (the hand whose speed peaks highest).
  const bone = (re: RegExp) => { let b: THREE.Object3D | undefined; model.traverse(o => { if (!b && re.test(o.name)) b = o; }); return b; };
  const lFoot = bone(/^left_?foot$/i) ?? bone(/leftfoot/i), rFoot = bone(/^right_?foot$/i) ?? bone(/rightfoot/i);
  const lHand = bone(/^left_?hand$/i) ?? bone(/lefthand/i), rHand = bone(/^right_?hand$/i) ?? bone(/righthand/i);
  const gaitInfo = new Map<THREE.AnimationAction, { speed: number; falls: number[] }>();
  let strikeFrac = 0.3, weaponHand = rHand;
  {
    const tmp = new THREE.AnimationMixer(model), va = new THREE.Vector3(), vb = new THREE.Vector3();
    const sample = (c: THREE.AnimationClip, n: number, f: (i: number) => void) => { const a = tmp.clipAction(c); a.play(); for (let i = 0; i <= n; i++) { tmp.setTime(c.duration * i / n); pivot.updateMatrixWorld(true); f(i); } a.stop(); };
    const toRoot = (o: THREE.Object3D, v: THREE.Vector3) => pivot.worldToLocal(o.getWorldPosition(v)).multiplyScalar(pivot.scale.x);
    for (const act of [A.run, A.walk]) {
      if (!act || !lFoot || !rFoot) continue;
      const c = act.getClip(), N = 64, rows: number[][] = [];
      sample(c, N, () => { toRoot(lFoot, va); toRoot(rFoot, vb); rows.push([va.y, va.z, vb.y, vb.z]); });
      let sum = 0; const falls: number[] = [];
      for (let i = 1; i <= N; i++) {
        const low = rows[i][0] < rows[i][2], was = rows[i - 1][0] < rows[i - 1][2];
        sum += Math.abs((low ? rows[i][1] - rows[i - 1][1] : rows[i][3] - rows[i - 1][3]) / (c.duration / N));
        if (low !== was) falls.push(i / N);
      }
      gaitInfo.set(act, { speed: Math.max(0.2, sum / N), falls });
    }
    if (A.attack && lHand && rHand) {
      const c = A.attack.getClip(), N = 48; let best = 0, prevL: THREE.Vector3 | null = null, prevR: THREE.Vector3 | null = null;
      // Only the first 70% of the clip: the follow-through after the hit can be faster than the hit itself.
      sample(c, N, i => { const l = toRoot(lHand, new THREE.Vector3()), r = toRoot(rHand, new THREE.Vector3());
        if (prevL && prevR && i / N <= 0.7) { const dl = l.distanceTo(prevL), dr = r.distanceTo(prevR); if (Math.max(dl, dr) > best) { best = Math.max(dl, dr); strikeFrac = i / N; weaponHand = dr >= dl ? rHand : lHand; } }
        prevL = l; prevR = r; });
    }
    tmp.stopAllAction(); tmp.uncacheRoot(model);
  }
  const strikeAt = armed ? armed.strikeAt : A.attack ? Math.min(0.32, Math.max(0.08, strikeFrac * A.attack.getClip().duration / A.attack.timeScale)) : 0.14;
  let cur: THREE.AnimationAction | null = null;
  // v27 (animation review): walk and run hand over at the same point of the stride, so a switch never restarts the legs
  const play = (a: THREE.AnimationAction | null, fade = 0.15) => { if (!a || a === cur) return; a.reset().play();
    const g = (x: THREE.AnimationAction | null) => x === A.walk || x === A.run;
    if (cur && g(cur) && g(a) && cur.isRunning()) { const cd = cur.getClip().duration, ad = a.getClip().duration; if (cd > 0) a.time = (cur.time / cd) * ad; fade = Math.max(fade, 0.2); }
    if (cur) cur.crossFadeTo(a, fade, false); cur = a; };
  play(A.idle ?? A.run, 0);
  const J = { x: 0, z: 0, vx: 0, vz: 0, t: 0 }, tiltQ = new THREE.Quaternion(), tiltA = new THREE.Vector3(); let fallAt = 0; const y0 = pivot.position.y;
  let yawNow = 0, atkT = 0, winT = 0, lean = 0, gaitNow: THREE.AnimationAction | null = null, lastFrac = 0;
  return {
    root: pivot, model, strikeAt, ready: Promise.resolve(armed?.ready),
    hand(out, i = 0) { if (armed) return armed.muzzle(out, i); const h = weaponHand ?? pivot; h.updateWorldMatrix(true, false); return h.getWorldPosition(out); },
    step(dt, moving, yaw, attack, pace = 1, speed, aimYaw) {
      // Gait: with a measured ground speed, walk below ~1.15x the walk clip's own speed and run above (with a margin so it
      // doesn't flicker between them), each clip's rate set so the planted foot keeps pace with the ground.
      let gait: THREE.AnimationAction | null;
      const wI = A.walk ? gaitInfo.get(A.walk) : undefined, rI = A.run ? gaitInfo.get(A.run) : undefined;
      if (speed !== undefined && rI) {
        const edge = wI ? wI.speed * (gaitNow === A.walk ? 1.25 : 1.05) : 0;
        gait = wI && A.walk && speed < edge ? A.walk : A.run;
        const info = gait === A.walk ? wI! : rI;
        if (gait) gait.timeScale = Math.max(0.55, Math.min(1.7, speed / info.speed));
      } else {
        gait = moving && A.walk && pace < 0.55 ? A.walk : A.run;
        if (gait) gait.timeScale = gait === A.walk ? 0.75 + pace : 0.8 + 0.35 * pace;
      }
      if (attack && A.attack) { atkT = ATK; winT = 0; if (cur === A.attack) A.attack.reset().play(); else play(A.attack, 0.08); }
      if (attack && armed) { armed.attack(); winT = 0; }
      atkT -= dt; winT -= dt;
      if (moving) winT = 0;
      armed?.cheer(winT > 0);
      // While the weapon is up the body faces the target when standing, and while running unless the target is behind
      // (then the hero backpedals); otherwise the torso alone turns to it (weapons3d.ts).
      // v17 round 3: standing, the whole body turns to the target fast (most of the way within the wind-up), so the
      // weapon is levelled at the foe when it fires; running, past ~100 degrees the hero turns and backpedals.
      let snapTurn = false;
      if (armed && aimYaw !== undefined && armed.aiming()) { let d = aimYaw - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (!moving || Math.abs(d) > 1.75) { yaw = aimYaw; snapTurn = true; } }
      // Any finished one-shot (clamped on its last frame) hands back to run or idle; idle, walk and run cross-fade.
      if (atkT <= 0 && (winT <= 0 || (cur && !cur.isRunning()))) { const next = moving ? gait : (A.idle ?? A.run); play(next, cur === A.walk || cur === A.run ? 0.18 : 0.15); }
      gaitNow = moving ? gait : null;
      let d = yaw - yawNow; d = Math.atan2(Math.sin(d), Math.cos(d));
      // v27: turns are eased and speed-capped (a snap to the target was up to 77 degrees in one frame)
      const cap = (snapTurn ? 16 : moving ? 11 : 8) * dt, turn = Math.sign(d) * Math.min(Math.abs(d) * Math.min(1, dt * (snapTurn ? 26 : 12)), cap); yawNow += turn;
      // A slight lean into turns (and a little forward while running), eased; none with reduced motion.
      const want = reduced.matches || !moving || dt <= 0 ? 0 : Math.max(-0.2, Math.min(0.2, -turn / dt * 0.045));
      lean += (want - lean) * Math.min(1, dt * 8);
      pivot.rotation.set(reduced.matches || !moving ? 0 : 0.1 * Math.min(1, pace), yawNow, lean, 'YXZ');
      if (J.t > 0 && !reduced.matches) { J.t -= dt; for (let left = Math.min(0.1, dt); left > 0; left -= 0.012) { const h = Math.min(0.012, left); J.vx += (-210 * J.x - 14 * J.vx) * h; J.vz += (-210 * J.z - 14 * J.vz) * h; J.x += J.vx * h; J.z += J.vz * h; }
        const a = Math.hypot(J.x, J.z); if (a > 0.001) pivot.quaternion.premultiply(tiltQ.setFromAxisAngle(tiltA.set(J.z / a, 0, -J.x / a), a)); }
      if (fallAt) { // counted by the clock: the fight's own time has stopped by now
        const k = Math.min(1, (performance.now() - fallAt) / 620), f = Math.pow(Math.min(1, k / 0.8), 2.3), bounce = k > 0.8 ? 0.09 * Math.sin((k - 0.8) / 0.2 * Math.PI) : 0;
        pivot.quaternion.premultiply(tiltQ.setFromAxisAngle(tiltA.set(-Math.cos(yawNow), 0, Math.sin(yawNow)), 1.42 * f - bounce)); pivot.position.y = y0 + 0.12 * f; }
      mixer.update(dt);
      armed?.update(dt, aimYaw, moving); ring?.update(dt);
      // A footfall: the gait clip's time crossed one of its measured contact moments.
      let fell = false;
      if (moving && cur && (cur === A.run || cur === A.walk) && atkT <= 0) {
        const c = cur.getClip(), f = (cur.time % c.duration) / c.duration, falls = gaitInfo.get(cur)?.falls ?? [];
        for (const x of falls) if ((lastFrac < x && f >= x) || (f < lastFrac && (x > lastFrac || x <= f))) fell = true;
        lastFrac = f;
      }
      return fell;
    },
    // A short flinch that never cuts off a swing; the victory cheer plays once the room is clear, until the hero moves.
    hit() { if (A.hit && atkT <= 0) { atkT = 0.4; winT = 0; A.hit.reset(); play(A.hit, 0.05); } },
    jolt(x, z) { if (fallAt) return; J.vx += x * 5; J.vz += z * 5; J.t = 0.7; },
    fall() { if (!fallAt && !reduced.matches) fallAt = performance.now(); },
    cheer() { if (A.win && !fallAt) { winT = Math.min(2.4, A.win.getClip().duration); A.win.reset(); play(A.win, 0.2); } },
    dispose() { armed?.dispose(); ring?.obj.parent?.removeFromParent(); ring?.dispose(); mixer.stopAllAction(); mixer.uncacheRoot(model); pivot.removeFromParent(); },
  };
}
