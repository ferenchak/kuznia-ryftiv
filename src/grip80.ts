// v80: how a hand holds a handle. The palm is turned so the handle lies across the roots of the fingers, the fingers
// wrap round a circle as thick as that handle and the thumb closes from the other side. weapons3d.ts brings the arm there.
// The seven class bodies have no finger bones: their open fingers are bent round
// a handle once, in the mesh itself (mitten).
import * as THREE from 'three';

type V3 = THREE.Vector3;
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
interface Joint { bone: THREE.Object3D; /** its own turn in the hand's space at rest, and its parent's */ rot: THREE.Quaternion; up: THREE.Quaternion; pos: V3; /** the way to the next joint and how far */ dir: V3; len: number }
export interface Hand {
  /** at rest, in the hand's space: along the fingers, toward the thumb, out of the palm */
  f: V3; a: V3; n: V3;
  /** where the middle of a handle of this radius (hand's units) lies */
  centre(r: number, out: V3): V3;
  /** Turn the hand (and half of that twist the forearm) so the handle's direction `axis` runs through it.
   *  `out` (the way the chest faces) brings the back of the hand to the front, so the fist shows and not the handle alone. */
  turn(axis: V3, w: number, out?: V3): void;
  /** Close the fingers on a handle of radius r along `axis` (world): grip 0 is a hand at ease. */
  close(axis: V3, r: number, grip: number, /** v121: how much of `tuck` */ lay?: number): void;
  /** the hand's units in the world */ scale(): number;
  fingers: boolean; /** a finger's length */ reach: number;
}
/** The most a handle may lie across the palm at a slant before the wrist has to bend for it, in radians. */
const SLANT = 0.55;

/** v117: `fist` is for a body whose hands were modelled closed (the Tripo heroes): the way a handle runs through that fist at rest, toward the
 *  thumb, in the model's space, and how far from the wrist joint to the knuckles (0 to 1, usually half). Such a hand is only turned: its fingers stay as they are, and the handle goes through the middle of the fist. */
export type Fist = [x: number, y: number, z: number, at?: number, /** v118: and how far it lies out of the palm (minus: into it), in hands */ out?: number, /** v118: how far a thumb that Tripo left standing is laid over the handle, in radians */ thumb?: number, /** v119: and how much further the fingers of a half-open fist are curled, in radians */ curl?: number];
export function handOf(model: THREE.Object3D, bone: THREE.Object3D, fore: THREE.Object3D, right: boolean, fist?: Fist, /** v121: lay the thumb this much further round the handle, in radians */ tuck = 0): Hand | null {
  let skin: THREE.SkinnedMesh | undefined; model.traverse(o => { const m = o as THREE.SkinnedMesh; if (!skin && m.isSkinnedMesh && m.skeleton.bones.includes(bone as THREE.Bone)) skin = m; });
  if (!skin) return null;
  const sk = skin.skeleton, inv = (b: THREE.Object3D) => { const i = sk.bones.indexOf(b as THREE.Bone); return i < 0 ? null : sk.boneInverses[i]; };
  const toHand = inv(bone)!, here = new THREE.Matrix4(), s = V();
  /** A bone at rest in the hand's space. */
  const rest = (b: THREE.Object3D) => { const m = inv(b); if (!m) return null; const pos = V(), rot = Q(); here.copy(m).invert().premultiply(toHand).decompose(pos, rot, s); return { pos, rot }; };
  const kids = new Map<string, THREE.Object3D>(); bone.traverse(o => { const m = /(Index|Middle|Ring|Pinky|Thumb)([123])$/i.exec(o.name); if (m) kids.set(m[1].toLowerCase() + m[2], o); });
  const palm: Joint[] = [];
  const chain = (name: string): Joint[] => {
    const out: Joint[] = []; let up = Q();
    for (const i of [1, 2, 3]) { const b = kids.get(name + i), r = b && rest(b); if (!b || !r) return []; out.push({ bone: b, rot: r.rot, up, pos: r.pos, dir: V(), len: 0 }); up = r.rot; }
    for (let i = 0; i < 2; i++) { out[i].dir.subVectors(out[i + 1].pos, out[i].pos); out[i].len = out[i].dir.length(); out[i].dir.normalize(); }
    out[2].dir.copy(out[1].dir); out[2].len = out[1].len * 0.9;
    // some rigs start a finger at the wrist: that first bone is the palm's and stays still
    if (name !== 'thumb' && out[0].pos.length() < out[1].pos.length() * 0.55) palm.push(out.shift()!);
    return out;
  };
  const four = ['index', 'middle', 'ring', 'pinky'].map(chain), thumb = chain('thumb'), fingers = !fist && four.every(c => c.length > 1) && thumb.length === 3;
  const f = V(), a = V(), n = V(), root = V(); let half = 0;
  if (fist) {
    const r = rest(fore); if (!r) return null; f.copy(r.pos).multiplyScalar(-1).normalize();
    a.set(fist[0], fist[1], fist[2]).transformDirection(toHand); root.copy(middle(skin, bone, toHand, f, fist[3] ?? 0.5));
  } else if (fingers) {
    for (const c of four) root.addScaledVector(c[0].pos, 0.25);
    a.subVectors(four[0][0].pos, four[3][0].pos);
    f.copy(root).normalize();
  } else {
    const r = rest(fore); if (!r) return null; f.copy(r.pos).multiplyScalar(-1).normalize();
    const m = mitten(skin, sk.bones.indexOf(bone as THREE.Bone), toHand, f, right); if (!m) return null; a.copy(m.a); root.copy(m.root); half = m.half;
  }
  a.addScaledVector(f, -a.dot(f)).normalize(); if (right) n.crossVectors(a, f); else n.crossVectors(f, a);
  if (fist?.[4]) root.addScaledVector(n, fist[4] * root.dot(f));
  const base = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, a, V().crossVectors(f, a))).invert();
  const thick = fingers ? four[0][0].pos.distanceTo(four[3][0].pos) / 6 : half; // half a finger
  const u = V(), t = V(), w1 = V(), w2 = V(), w3 = V(), q1 = Q(), q2 = Q(), q3 = Q(), m4 = new THREE.Matrix4(), ws = V(), loc = V();
  /** Turn a bone to a world orientation. */
  const set = (b: THREE.Object3D, q: THREE.Quaternion, w: number) => { b.parent!.getWorldQuaternion(q3); q3.invert().multiply(q); if (w < 1) b.quaternion.slerp(q3, w); else b.quaternion.copy(q3); b.updateMatrixWorld(true); };

  const ease = Q(), want = Q(), acc = Q(), was = Q(), bend = V().crossVectors(f, n), d = V(), dir = V();
  return {
    f, a, n, fingers, reach: fingers ? four[1].reduce((t, j) => t + j.len, 0) : 0, scale: () => bone.getWorldScale(ws).x,
    centre: (r, out) => fist ? out.copy(root) : out.copy(root).multiplyScalar(0.92).addScaledVector(n, r + thick),
    turn(axis, w, out) {
      if (w <= 0.001) return;
      u.subVectors(bone.getWorldPosition(w1), fore.getWorldPosition(w2)).normalize();
      // across the handle in the plane of the forearm, then slanted back toward the forearm
      t.copy(u).addScaledVector(axis, -u.dot(axis)); if (t.lengthSq() < 1e-4) t.set(0, -1, 0).addScaledVector(axis, axis.y); t.normalize();
      if (out) t.addScaledVector(w3.crossVectors(axis, out), right ? 0.9 : -0.9).addScaledVector(axis, -t.dot(axis)).normalize();
      const off = Math.asin(Math.max(-1, Math.min(1, u.dot(axis)))), slant = Math.sign(off) * Math.min(SLANT, Math.abs(off) * 0.6);
      w1.copy(t).multiplyScalar(Math.cos(slant)).addScaledVector(axis, Math.sin(slant)); // along the fingers
      w2.copy(axis).multiplyScalar(Math.cos(slant)).addScaledVector(t, -Math.sin(slant)); // toward the thumb
      m4.makeBasis(w1, w2, w3.crossVectors(w1, w2)); q1.setFromRotationMatrix(m4).multiply(base);
      // the forearm takes over half of the twist about its own length, so the wrist does not wring
      bone.getWorldQuaternion(q2); q2.invert().premultiply(q1); if (q2.w < 0) q2.set(-q2.x, -q2.y, -q2.z, -q2.w);
      const tw = 2 * Math.atan2(q2.x * u.x + q2.y * u.y + q2.z * u.z, q2.w);
      q2.setFromAxisAngle(u, Math.atan2(Math.sin(tw), Math.cos(tw)) * 0.55 * w); fore.getWorldQuaternion(was); set(fore, q2.multiply(was), 1);
      set(bone, q1, w);
    },
    close(axis, r, grip, lay = 0) {
      if (fist?.[5]) for (const j of thumb) { j.bone.quaternion.copy(j.up).invert().multiply(q1.setFromAxisAngle(a, j === thumb[0] ? fist[5] : 0)).multiply(j.rot); j.bone.updateMatrixWorld(true); }
      if (fist?.[6]) for (const c of four) for (const j of c) { j.bone.quaternion.copy(j.up).invert().multiply(q1.setFromAxisAngle(a, j === c[0] ? fist[6] : 0)).multiply(j.rot); j.bone.updateMatrixWorld(true); }
      if (!fingers) return;
      // the handle's middle line in the hand's space; the fingers wrap round it in the plane of f and n
      bone.getWorldQuaternion(q1).invert(); loc.copy(axis).applyQuaternion(q1); const la = loc.dot(a) || 1e-3, sf = Math.max(-1, Math.min(1, loc.dot(f) / la));
      const cf = root.dot(f) * 0.92, cn = root.dot(n) * 0.92 + r + thick, ca = root.dot(a), R = r + thick;
      const wrap = (c: Joint[], way: 1 | -1) => {
        let pf = c[0].pos.dot(f), pn = c[0].pos.dot(n); const pa = c[0].pos.dot(a), mf = cf + sf * (pa - ca); acc.identity();
        let turned = Q(), up = c[0].up;
        for (let i = 0; i < c.length; i++) {
          const j = c[i], side = way < 0 ? 0.42 : 0, l = j.len * Math.cos(side);
          // the next joint: on the circle, one bone further round it
          const x = pf - mf, y = pn - cn, dd = Math.hypot(x, y), at = Math.atan2(y, x), k = Math.max(-1, Math.min(1, (dd * dd + R * R - l * l) / (2 * dd * R || 1e-6))), to = at + way * Math.acos(k);
          let nf = mf + R * Math.cos(to) - pf, nn = cn + R * Math.sin(to) - pn; const nl = Math.hypot(nf, nn) || 1; nf /= nl; nn /= nl;
          dir.copy(f).multiplyScalar(nf * Math.cos(side)).addScaledVector(n, nn * Math.cos(side)).addScaledVector(a, Math.sin(side)).normalize();
          pf += nf * l; pn += nn * l;
          d.copy(j.dir).applyQuaternion(acc); want.setFromUnitVectors(d, dir); acc.premultiply(want);
          q1.copy(turned).multiply(up).invert().multiply(q2.copy(acc).multiply(j.rot)); // held
          turned = acc.clone(); up = j.rot;
          if (grip < 1) { ease.setFromAxisAngle(bend, way < 0 ? 0.08 : 0.2 + i * 0.12); q2.copy(j.up).invert().multiply(ease).multiply(j.rot); j.bone.quaternion.copy(q2).slerp(q1, grip); } else j.bone.quaternion.copy(q1);
        }
      };
      for (const j of palm) j.bone.quaternion.copy(j.rot);
      for (const c of four) wrap(c, 1); wrap(thumb, -1);
      if (tuck && lay) for (const j of thumb.slice(0, 2)) { const b = j.bone, k = tuck * lay * (j === thumb[0] ? 1 : 0.6) * grip; bone.getWorldQuaternion(q1); q3.setFromAxisAngle(w1.copy(a).applyQuaternion(q1), k); b.getWorldQuaternion(q2); set(b, q3.clone().multiply(q2), 1); }
      bone.updateMatrixWorld(true);
    },
  };
}

/** The middle of a closed fist in the hand's space: halfway between its outermost points, and `at` of the way to the knuckles. */
function middle(skin: THREE.SkinnedMesh, bone: THREE.Object3D, toHand: THREE.Matrix4, f: V3, at: number): V3 {
  const own = new Set<number>(); bone.traverse(o => { const i = skin.skeleton.bones.indexOf(o as THREE.Bone); if (i >= 0) own.add(i); });
  const { position: pos, skinIndex: ix, skinWeight: wt } = skin.geometry.attributes, into = toHand.clone().multiply(skin.bindMatrix), list: V3[] = [];
  for (let i = 0; i < pos.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (own.has(ix.getComponent(i, k))) w += wt.getComponent(i, k); if (w > 0.6) list.push(V().fromBufferAttribute(pos, i).applyMatrix4(into)); }
  const far = Math.max(0, ...list.map(p => p.dot(f))), c = new THREE.Box3().setFromPoints(list).getCenter(V());
  return c.addScaledVector(f, far * at - c.dot(f));
}

/** How thick a handle the bent fingers of a body without finger bones leave room for, as a part of the hand's length. */
const ROOM = 0.17;
interface Mitten { a: V3; root: V3; half: number }
/** The hand of a body with one bone for all of it: finds the thumb's side and the roots of the fingers from the vertices, and
 *  bends the fingers and the thumb round a handle. The mesh is shared by every hero of that body, so it is done once. */
function mitten(skin: THREE.SkinnedMesh, at: number, toHand: THREE.Matrix4, f: V3, right: boolean): Mitten | null {
  const g = skin.geometry, done = (g.userData.mitten ??= {}) as Record<number, Mitten | null>; if (at in done) return done[at];
  const pos = g.attributes.position, ix = g.attributes.skinIndex, wt = g.attributes.skinWeight, nor = g.attributes.normal;
  const into = toHand.clone().multiply(skin.bindMatrix), back = into.clone().invert(), list: { i: number; p: V3; x: number; w: number }[] = [];
  for (let i = 0; i < pos.count; i++) {
    let w = 0; for (let k = 0; k < 4; k++) if (ix.getComponent(i, k) === at) w += wt.getComponent(i, k); if (w < 0.5) continue;
    const p = V().fromBufferAttribute(pos, i).applyMatrix4(into); list.push({ i, p, x: p.dot(f), w });
  }
  const long = Math.max(0, ...list.map(v => v.x)); if (list.length < 40 || !long) return done[at] = null;
  // two axes across the hand; the fingers lie side by side along the wider one
  const u = V().set(0, 0, 1).transformDirection(toHand); u.addScaledVector(f, -u.dot(f)).normalize(); const v = V().crossVectors(f, u);
  const span = (d: V3, lo: number, hi: number) => { const l = list.filter(q => q.x > lo * long && q.x < hi * long).map(q => q.p.dot(d)).sort((x, y) => x - y), c = (k: number) => l[Math.floor((l.length - 1) * k)] ?? 0; return [c(0.03), c(0.97)]; };
  const [u0, u1] = span(u, 0.68, 1), [v0, v1] = span(v, 0.68, 1), a = u1 - u0 > v1 - v0 ? u : v;
  // a palm turned to the body has its thumb in front; one turned back shows it by what stands out beside the palm
  let [lo, hi] = span(a, 0.68, 1); const [t0, t1] = span(a, 0.3, 0.6); if (a === v && lo - t0 > t1 - hi) { a.multiplyScalar(-1); [lo, hi] = [-hi, -lo]; }
  const n = right ? V().crossVectors(a, f) : V().crossVectors(f, a), [n0, n1] = span(n, 0.5, 0.62), xk = 0.5 * long, mid = (n0 + n1) / 2, half = Math.min(0.14 * long, (n1 - n0) / 2), R = ROOM * long + half;
  const P = new Float32Array(pos.count * 3), N = nor ? new Float32Array(nor.count * 3) : null, q = V(), d = V();
  for (let i = 0; i < pos.count; i++) { P[i * 3] = pos.getX(i); P[i * 3 + 1] = pos.getY(i); P[i * 3 + 2] = pos.getZ(i); if (N) { N[i * 3] = nor.getX(i); N[i * 3 + 1] = nor.getY(i); N[i * 3 + 2] = nor.getZ(i); } }
  const bend = (i: number, p: V3, along: V3, from: number, most: number) => {
    const s = p.dot(along) - from, z = p.dot(n) - mid, th = Math.min(most, s / R), rest = s - th * R, r = R - z;
    const x = from + r * Math.sin(th) + rest * Math.cos(th), y = mid + R - r * Math.cos(th) + rest * Math.sin(th);
    q.copy(p).addScaledVector(along, x - p.dot(along)).addScaledVector(n, y - p.dot(n)).applyMatrix4(back).toArray(P, i * 3);
    if (N) { d.fromArray(N, i * 3).transformDirection(into); const da = d.dot(along), dn = d.dot(n); d.addScaledVector(along, da * Math.cos(th) - dn * Math.sin(th) - da).addScaledVector(n, da * Math.sin(th) + dn * Math.cos(th) - dn).transformDirection(back).toArray(N, i * 3); }
  };
  for (const { i, p, x } of list) {
    const across = p.dot(a); if (across > hi && x < 0.66 * long) bend(i, p, a, hi, 1.5); else if (x > xk) bend(i, p, f, xk, 3.4);
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return done[at] = { a, root: V().copy(f).multiplyScalar(xk + R * 0.1).addScaledVector(a, (lo + hi) / 2).addScaledVector(n, mid), half };
}
