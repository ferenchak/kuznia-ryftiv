// The photographed battle halls (v48). A hall is two photographs: the whole deck from straight above and the gate wall
// from the front. The deck's carved channels and the gate's crystal are cyan in the picture; the shader finds that cyan
// and lights it in the room's own colour. The gate's two leaves are cut from the same wall picture and slide into it.
// Which floor has which hall, and where the pictures are: halls.ts.
import * as THREE from 'three';
import { floorOf, layFloor } from './floors122';
import { DOOR, HALLS, files, pic, type HallArt, type HallName } from './halls';

export { warmHall, type HallName } from './halls';
export interface HallPics { name: HallName; art: HallArt; deck: HTMLImageElement; wall: HTMLImageElement; /** null: it did not come, the room does without */ pillar: HTMLImageElement | null; block: HTMLImageElement | null; crystal: HTMLImageElement | null; brazier: HTMLImageElement | null }
export async function hallPics(h: HallName): Promise<HallPics | null> {
  const get = (n: string) => pic(n).catch(() => new Promise(r => setTimeout(r, 600)).then(() => pic(n))), soft = (n: string) => get(n).catch(() => null), f = files(h); // one more try
  try { const [[deck, wall], [pillar, block, crystal, brazier]] = await Promise.all([Promise.all(f.slice(0, 2).map(get)), Promise.all(f.slice(2).map(soft))]); return { name: h, art: HALLS[h], deck, wall, pillar, block, crystal, brazier }; } catch { return null; }
}

/** How much of a texel is rune light: the pictures use cyan for nothing else. (Linear colour in, 0..1 out.) */
export const RUNE_GLSL = 'float runeOf(vec3 c){ return smoothstep(.03, .20, min(c.g, c.b) - c.r * 1.25); }\n';

/** Relief from a photograph's light and dark, at a modest size: the lamps then pick out joints and chips. */
export function reliefOf(im: HTMLImageElement, w: number, strength: number) {
  const h = Math.round(w * im.naturalHeight / im.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h), p = d.data, L = new Float32Array(w * h);
  for (let i = 0; i < L.length; i++) L[i] = (p[i * 4] * 0.6 + p[i * 4 + 1] * 0.3 + p[i * 4 + 2] * 0.1) / 255; // mostly red, so the cyan light is no bump
  for (let j = 0; j < h; j++) { const u = Math.max(0, j - 1) * w, b = Math.min(h - 1, j + 1) * w, r = j * w;
    for (let i = 0; i < w; i++) { const dx = (L[r + Math.min(w - 1, i + 1)] - L[r + Math.max(0, i - 1)]) * strength, dy = (L[b + i] - L[u + i]) * strength, k = 127 / Math.hypot(dx, dy, 1), o = (r + i) * 4; p[o] = 128 - dx * k; p[o + 1] = 128 + dy * k; p[o + 2] = 128 + k; p[o + 3] = 255; } }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

/** Quads with their own place in a picture and their own shade per corner. */
class Sheet {
  p: number[] = []; uv: number[] = []; c: number[] = []; n = 0;
  /** Corners counter-clockwise from the front; each: x y z u v shade. */
  quad(...q: [number, number, number, number, number, number][]) { for (const i of [0, 1, 2, 0, 2, 3]) { const [x, y, z, u, v, s] = q[i]; this.p.push(x, y, z); this.uv.push(u, v); this.c.push(s, s, s); } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; }
}

export interface HallGeo { xL: number; xR: number; zF: number; zN: number; /** Outer edge of the side walls' foot, the far end of the ledge. */ xl: number; xr: number; zEnd: number; gx0: number; gx1: number; pillars: number[]; aniso: number }
export interface PhotoHall {
  floor: THREE.MeshLambertMaterial; wall: THREE.MeshLambertMaterial; stone: THREE.MeshLambertMaterial;
  /** The rune light's colour, shared by deck, wall and gate. */
  accent: { value: THREE.Color };
  /** The arch the rift stands in. */
  arch: { spring: number; top: number };
  /** The floor of the next room (floors122.ts): the n-th since the run began; a guardian has the great seal. */
  turn(n: number, boss: boolean): void;
  /** 0 shut .. 1 open. */
  gate(o: number): void;
  dispose(): void;
}
const RELIEF = 0.22, WALL_H = 1.15, ss = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function photoHall(scene: THREE.Scene, pics: HallPics, g: HallGeo): PhotoHall {
  const { xL, xR, zF, zN, gx0, gx1 } = g, D = DOOR, texs: THREE.Texture[] = [], mats: THREE.Material[] = [], meshes: THREE.Mesh[] = [];
  const tex = (im: HTMLImageElement) => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = g.aniso; t.needsUpdate = true; texs.push(t); return t; };
  const tDeck = tex(pics.deck), tWall = tex(pics.wall), nDeck = reliefOf(pics.deck, 720, 2.0); nDeck.wrapS = nDeck.wrapT = THREE.MirroredRepeatWrapping; nDeck.anisotropy = g.aniso; texs.push(nDeck);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, cast = false) => { const q = new THREE.Mesh(geo, m); q.receiveShadow = true; q.castShadow = cast; scene.add(q); meshes.push(q); return q; };
  const accent = { value: new THREE.Color(pics.art.accent) }, uLock = { value: new THREE.Color(0xff5a2a) }, uGateK = { value: 0.8 };

  // v122: the floor has a canvas of its own, laid anew for each room; the walls keep the photograph.
  const runSeed = Math.floor(Math.random() * 1000); let laid = '';
  const sheet = (w: number, h: number, space: THREE.ColorSpace) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = space; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = g.aniso; texs.push(t); return t; };
  const rel = nDeck.image as HTMLCanvasElement, fDeck = sheet(pics.deck.naturalWidth, pics.deck.naturalHeight, THREE.SRGBColorSpace), fNorm = sheet(rel.width, rel.height, THREE.NoColorSpace);

  // ---------- the deck: one photograph ----------
  // Lit without a gloss: a shine over the whole deck washes the photograph's colours out.
  const look = { map: tDeck, normalMap: nDeck, normalScale: new THREE.Vector2(RELIEF, RELIEF), vertexColors: true }, floor = new THREE.MeshLambertMaterial({ ...look, map: fDeck, normalMap: fNorm }); mats.push(floor);
  const deck = new Sheet(), cx = (xL + xR) / 2, cz = zF + (zN - zF) * 0.55, NX = 10, NZ = 18;
  const shade = (x: number, z: number) => (0.90 + 0.34 * Math.exp(-(((x - cx) / 3.0) ** 2 + ((z - cz) / 6.5) ** 2))) * (0.62 + 0.38 * ss(0, 0.75, Math.min(x - xL, xR - x))) * (0.62 + 0.38 * ss(0, 1.1, z - zF));
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const at = (a: number, b: number): [number, number, number, number, number, number] => { const u = a / NX, v = b / NZ, x = xL + (xR - xL) * u, z = zF + (zN - zF) * v; return [x, 0.05, z, u, 1 - v, shade(x, z)]; };
    deck.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j));
  }
  deck.quad([gx0 - 0.1, 0.05, zF, 0.40, 0.985, 0.42], [gx1 + 0.1, 0.05, zF, 0.60, 0.985, 0.42], [gx1 + 0.1, 0.05, zF - 0.3, 0.60, 1, 0.2], [gx0 - 0.1, 0.05, zF - 0.3, 0.40, 1, 0.2]); // the sill under the gate
  add(deck.geo(), floor);

  // ---------- the side walls, their tops and the near ledge: the deck's own slabs, away from the seal ----------
  // The strip beside the seal is plain stone; its long side runs along the wall, so the masonry never repeats.
  const stone = new THREE.MeshLambertMaterial(look); mats.push(stone);
  const st = new Sheet(), zA = zF - 0.3, zB = g.zEnd, LEG = 3, NS = 12, seg = (zB - zA) / NS;
  // k-th cut along the wall: up the quarter and back down it, so the strip has no seam and never meets the seal
  const vk = (k: number, q: number) => { const m = k % (LEG * 2), t = (m > LEG ? LEG * 2 - m : m) / LEG, h = seg * LEG / (zN - zF), a = q ? 0.985 - Math.min(0.22, h) : 0.015; return a + t * Math.min(0.22, h); };
  for (const side of [-1, 1]) {
    const xi = side < 0 ? xL : xR, xt = side < 0 ? g.xl : g.xr, w = 0.62, u0 = side < 0 ? 0.004 : 0.996, us = side < 0 ? 1 : -1; // u runs from the picture's edge inwards
    for (let k = 0; k < NS; k++) {
      const a = zA + seg * k, b = a + seg, v0 = vk(k, 0), v1 = vk(k + 1, 0), w0 = vk(k + 1, 1), w1 = vk(k + 2, 1);
      const face: [number, number, number, number, number, number][] = [[xi, 0, b, u0, v1, 0.42], [xi, 0, a, u0, v0, 0.42], [xt, WALL_H, a, u0 + us * 0.16, v0, 1], [xt, WALL_H, b, u0 + us * 0.16, v1, 1]];
      // a coping course, then the broad top sinking into the dark
      const o1 = xt + side * w, o2 = xt + side * 1.9;
      const cope: typeof face = [[xt, WALL_H, b, u0 + us * 0.2, w1, 0.95], [xt, WALL_H, a, u0 + us * 0.2, w0, 0.95], [o1, WALL_H, a, u0 + us * 0.29, w0, 0.5], [o1, WALL_H, b, u0 + us * 0.29, w1, 0.5]];
      const top: typeof face = [[o1, WALL_H, b, u0 + us * 0.02, w1, 0.4], [o1, WALL_H, a, u0 + us * 0.02, w0, 0.4], [o2, WALL_H, a, u0 + us * 0.18, w0, 0.0], [o2, WALL_H, b, u0 + us * 0.18, w1, 0.0]];
      for (const q of [face, cope, top]) st.quad(...(side < 0 ? q : [q[1], q[0], q[3], q[2]] as typeof face));
    }
    // buttresses: squared piers the braziers stand on
    for (const z of g.pillars) {
      const x0 = Math.min(xt - side * 0.44, xt + side * 0.12), x1 = Math.max(xt - side * 0.44, xt + side * 0.12), z0 = z - 0.2, z1 = z + 0.2, H = WALL_H + 0.24, v0 = 0.02 + 0.06 * Math.abs(Math.sin(z * 3.1 + side)), uu = (q: number) => u0 + us * q;
      st.quad([x0, 0, z1, uu(0.01), v0, 0.35], [x1, 0, z1, uu(0.085), v0, 0.35], [x1, H, z1, uu(0.085), v0 + 0.115, 0.95], [x0, H, z1, uu(0.01), v0 + 0.115, 0.95]);
      st.quad([x0, H, z1, uu(0.09), v0, 1.15], [x1, H, z1, uu(0.165), v0, 1.15], [x1, H, z0, uu(0.165), v0 + 0.035, 1.05], [x0, H, z0, uu(0.09), v0 + 0.035, 1.05]);
      const xs = side < 0 ? x1 : x0, e: [number, number, number, number, number, number][] = [[xs, 0, z1, uu(0.02), v0 + 0.02, 0.4], [xs, 0, z0, uu(0.075), v0 + 0.02, 0.35], [xs, H, z0, uu(0.075), v0 + 0.14, 0.8], [xs, H, z1, uu(0.02), v0 + 0.14, 0.95]];
      st.quad(...(side < 0 ? e : [e[1], e[0], e[3], e[2]] as typeof e));
    }
  }
  { const y = 0.38, L = xL - 3, R = xR + 3; for (let i = 0; i < 6; i++) { const a = L + (R - L) * i / 6, b = L + (R - L) * (i + 1) / 6, ua = (i % 2) * 0.16, ub = 0.16 - ua; // the ledge the camera looks over
      st.quad([a, 0, zN, ua, 0.2, 0.4], [b, 0, zN, ub, 0.2, 0.4], [b, y, zN, ub, 0.24, 0.8], [a, y, zN, ua, 0.24, 0.8]); st.quad([a, y, zN + 2.6, ua, 0.5, 0.1], [b, y, zN + 2.6, ub, 0.5, 0.1], [b, y, zN, ub, 0.72, 0.85], [a, y, zN, ua, 0.72, 0.85]); } }
  add(st.geo(), stone, true);

  // ---------- the gate wall: one photograph with its doorway cut out ----------
  const gw = gx1 - gx0, W = gw / (D.x1 - D.x0), top = 2.75, Hw = top / D.top, wx = gx0 - W * D.x0, spring = Hw * D.spring;
  const wall = new THREE.MeshLambertMaterial({ map: tWall, vertexColors: true }); mats.push(wall);
  const archPts: [number, number][] = []; { const c = new THREE.Path(), m = (gx0 + gx1) / 2, rise = top - spring; c.moveTo(gx0, 0); c.lineTo(gx0, spring); c.quadraticCurveTo(gx0 + gw * 0.04, spring + rise * 0.68, m, top); c.quadraticCurveTo(gx1 - gw * 0.04, spring + rise * 0.68, gx1, spring); c.lineTo(gx1, 0); for (const q of c.getPoints(14)) archPts.push([q.x, q.y]); }
  const shp = new THREE.Shape(); shp.moveTo(wx - W, 0); for (const [x, y] of archPts) shp.lineTo(x, y); shp.lineTo(wx + 2 * W, 0); shp.lineTo(wx + 2 * W, Hw); shp.lineTo(wx - W, Hw); shp.closePath();
  const picAt = (geo: THREE.BufferGeometry, sh: (x: number, y: number) => number) => { const P = geo.attributes.position, uv = geo.attributes.uv as THREE.BufferAttribute, col = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), s = sh(x, y); uv.setXY(i, (x - wx) / W, y / Hw); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = s; } geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo; };
  // A shape has corners only at its edge, so the fall into the dark beside the room is done in the shader, not per corner.
  add(picAt(new THREE.ShapeGeometry(shp).translate(0, 0, zF), () => 1), wall);
  const light = (m: THREE.Material, col: { value: THREE.Color }, k: { value: number }, fade: boolean) => {
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uRune: col, uRuneK: k, uSide: { value: new THREE.Vector2(xL, xR) } });
      sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = 'uniform vec3 uRune; uniform float uRuneK; uniform vec2 uSide; varying vec3 vW; float rk;\n' + RUNE_GLSL + sh.fragmentShader
        .replace('#include <color_fragment>', `rk = runeOf(diffuseColor.rgb); vec3 pc = diffuseColor.rgb;\n #include <color_fragment>\n diffuseColor.rgb *= 1.0 - .85 * rk;
          ${fade ? 'float out1 = max(uSide.x - vW.x, vW.x - uSide.y); diffuseColor.rgb *= (1.0 - .94 * smoothstep(.1, 1.9, out1)) * (1.0 - .55 * smoothstep(2.6, 5.0, vW.y)) * (.72 + .28 * smoothstep(0.0, .5, vW.y));' : ''}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uRune * (rk * uRuneK * (.35 + 1.3 * max(pc.g, pc.b)));'); };
    m.customProgramCacheKey = () => 'hall48-' + fade;
  };
  light(wall, accent, { value: 0.8 }, true);
  // the thickness of the wall inside the arch
  const rev = new Sheet(); let run = 0; for (let i = 0; i + 1 < archPts.length; i++) { const [ax, ay] = archPts[i], [bx, by] = archPts[i + 1], l = Math.hypot(bx - ax, by - ay) / 12; rev.quad([ax, ay, zF, 0.02, run, 0.5], [ax, ay, zF - 0.34, 0.06, run, 0.12], [bx, by, zF - 0.34, 0.06, run + l, 0.12], [bx, by, zF, 0.02, run + l, 0.5]); run += l; }
  stone.side = THREE.DoubleSide; add(rev.geo(), stone);
  // the two leaves, cut from the same picture
  const leafM = new THREE.MeshStandardMaterial({ map: tWall, roughness: 0.6, metalness: 0.2, vertexColors: true }); mats.push(leafM); light(leafM, uLock, uGateK, false);
  const mid = (gx0 + gx1) / 2, leaf = (a: number, b: number) => add(picAt(new THREE.PlaneGeometry(b - a, top).translate((a + b) / 2, top / 2, 0), () => 0.94), leafM);
  const LL = leaf(gx0 - 0.02, mid), RR = leaf(mid, gx1 + 0.02); LL.position.z = RR.position.z = zF - 0.17;
  const dark = new THREE.MeshBasicMaterial({ color: 0x05060a }); mats.push(dark); { const q = add(new THREE.PlaneGeometry(gw + 1.2, top + 0.4).translate(mid, top / 2, zF - 1.1), dark); q.receiveShadow = false; }
  { const q = add(new THREE.PlaneGeometry(gw + 0.6, 1.1).rotateX(-Math.PI / 2).translate(mid, 0.045, zF - 0.85), dark); q.receiveShadow = false; }

  const shut = new THREE.Color(0xff5a2a);
  return {
    floor, wall, stone, accent, arch: { spring, top },
    turn(n, boss) {
      const kind = floorOf(n, boss, runSeed), k = `${kind}${n & 1}`, fx = n & 2 ? -1 : 1;
      if (k !== laid) { // the canvases and their textures are made once and painted over at each door
        laid = k; const rel = nDeck.image as HTMLCanvasElement;
        for (const [t, im, r] of [[fDeck, pics.deck, false], [fNorm, rel, true]] as const) { layFloor((t.image as HTMLCanvasElement).getContext('2d')!, im, kind, n + runSeed, r); t.needsUpdate = true; }
      }
      for (const t of [fDeck, fNorm]) { t.repeat.set(fx, 1); t.offset.set(fx < 0 ? 1 : 0, 0); }
    },
    gate(o) {
      const free = ss(0, 0.35, o), part = Math.max(0, Math.min(1, (o - 0.38) / 0.62)), e = part * part * (3 - 2 * part), jolt = part > 0 && part < 1 ? Math.sin(o * 90) * 0.005 : 0;
      uLock.value.copy(shut).lerp(accent.value, free); uGateK.value = 0.8 + 1.8 * free * (1 - part);
      LL.position.x = -e * gw * 0.56; RR.position.x = e * gw * 0.56; LL.position.y = RR.position.y = jolt; LL.visible = RR.visible = o < 0.995;
    },
    dispose() { for (const q of meshes) { q.geometry.dispose(); q.removeFromParent(); } for (const m of mats) m.dispose(); for (const t of texs) t.dispose(); },
  };
}
