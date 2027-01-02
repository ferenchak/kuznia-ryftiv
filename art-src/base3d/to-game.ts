// @ts-nocheck: written by art-src/base3d/to-game.py from the trial page's engine. Change the page or the template, not this file.
// The whole base as one 3D scene: a baked mesh, three paintings thrown back onto it from the painter's place, wild land that is
// cleared by hand, buildings that change yards. No labels and no saves here: town3d.ts has them.
import * as T from 'three';
const AT = '/base3d/', V = 3, raw = h => new T.Color().setHex(h, T.LinearSRGBColorSpace);      // colours are ready for the screen as they are

//HEAD//
let kept = null;      // the mesh is unpacked once a visit; the renderer comes and goes with every run
const data = told => kept ??= bytes(AT + 'scene.dat?v=' + V, .05, .9, told).then(b => new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()).catch(e => { kept = null; throw e; });

/** opts: calm, hero (url), told(0..1), lost(), broke(land, heap), won(land), moved() after a new size, alive() */
export async function makeBase(stage, opts) {
  const calm = opts.calm, told = opts.told;
//DRAW//
  const mark = () => opts.moved();
//LIVE//
  function opened(d) {
    d.state = 'open'; Object.assign(to, { az: 0, zoom: 1, x: 0, y: d.at[1] + 2 }); const s = spotOf(37 + d.i);      /* both new yards come into sight */
    for (const l of lots) if (l.land === d.i) dust(l.c[0], l.c[1], l.z, 2.6, 8); s.set(d.at[0], -d.at[1], Math.max(...d.r) * 1.15, 0);
    move(1400, k => { s.w = io(k); }, () => { for (let j = 0; j < 9; j++) coverSpot(d, j).w = 0; mark(); });
  }
//GATES//
  /** shut -> siege (four strikes) -> free (the gate is down, heaps can be broken) -> open; `done` is a bit for every heap broken before */
  function land(i, state, done = 0) {
    const d = lands[i]; if (d.state === 'open' || (d.state === state && state !== 'free')) return;
    if (state === 'open') { for (let j = 0; j < d.heaps; j++) { cover(d, j).userData.off = true; gone(cover(d, j)); } const g = cover(d, 'g'); if (g) { g.userData.off = true; gone(g); } d.left = 0; d.state = 'open'; spotOf(37 + i).set(d.at[0], -d.at[1], Math.max(...d.r) * 1.15, 1); return; }
    if (state !== 'free' || d.state !== 'shut') return; d.state = 'free'; const g = cover(d, 'g'), a = g.userData.at; g.userData.off = true; gone(g); coverSpot(d, 8).set(a[0], -a[1] + .6, -4.4, 1);
    for (let j = 0; j < d.heaps; j++) if (done >> j & 1) { const p = cover(d, j), q = p.userData.at; p.userData.off = true; gone(p); d.left--; coverSpot(d, j).set(q[0], -q[1], -3.9, 1); }
    if (!d.left) opened(d);
  }
  const homeOf = name => name.startsWith('new') ? +name.slice(3) : info.houses.indexOf(name);
  const fits = (name, l) => Math.min(1, l.r / lots[homeOf(name)].r * 1.08), glow = (name, v) => { for (const n of bits(name)) part[n].userData.glow.value = v; };      // a small yard takes a smaller building
//FLY//
  for (const l of lots) if (l.on && l.on !== 'keep') { l.on = null; for (const n of bits(info.houses[l.i])) part[n].visible = false; spotOf(l.i).set(l.c[0], -l.c[1], l.r * 1.3, 1); }      // the town says who lives where
  /** puts a building on a yard at once; null takes it away */
  function stand(name, i, tall = 1) {
    const was = lots.find(l => l.on === name), l = i === null ? null : lots[i], h = lots[homeOf(name)], own = !name.startsWith('new'); if (was) was.on = null;
    if (!l) { for (const n of bits(name)) part[n].visible = false; if (own) spotOf(h.i).set(h.c[0], -h.c[1], h.r * 1.3, 1); shades[h.i].w = 0; return; }
    l.on = name; const sc = fits(name, l), back = l === h; for (const n of bits(name)) { const p = part[n], a = p.userData.at; p.visible = true; p.position.set(a[0] * sc + l.c[0] - h.c[0] * sc, a[1] * sc + l.c[1] - h.c[1] * sc, a[2] * sc + l.z - h.z * sc); p.scale.setScalar(sc); if (tall < 1) squash(p, l.z, tall); p.userData.z0 = p.position.z; }
    if (own) spotOf(h.i).set(h.c[0], -h.c[1], h.r * 1.3, back ? 0 : 1); shades[h.i].set(l.c[0] + .5, -l.c[1] - .1, l.r * .66, back && own ? 0 : .52);
  }
  const squash = (p, z, k) => { p.position.z = z + (p.position.z - z) * k; p.scale.z *= k; };
  /** it grows out of its yard, course by course */
  function rise(name, from = .02) { const l = lots.find(q => q.on === name); if (!l || calm) return; const P = bits(name).filter(n => !n.startsWith('yard')).map(n => part[n]), z = P.map(p => [p.position.z, p.scale.z]); dust(l.c[0], l.c[1], l.z, 3.2, 12);
    move(1400, k => { const e = from + (1 - from) * out(k); P.forEach((p, i) => { p.scale.z = z[i][1] * e; p.position.z = l.z + (z[i][0] - l.z) * e; }); }, () => { dust(l.c[0], l.c[1], l.z, 2.8, 8); mark(); }); }
  const step = () => { const t = performance.now(); for (let i = tween.length - 1; i >= 0; i--) { const q = tween[i], k = Math.min(1, (t - q.t0) / q.ms); q.step(k); if (k === 1) { tween.splice(i, 1); q.end?.(); } } };
  const AXLE = new T.Vector3(Math.sin(12 * Math.PI / 180), Math.cos(12 * Math.PI / 180), 0); let last = 0, t0 = 0, seen_ = 0;
  function frame(ms) {
    if (document.hidden || !stage.isConnected || document.querySelector('.modal')) { last = 0; return; }
    const dt = last ? Math.min(250, ms - last) : 0; last = ms; t0 ||= ms; const t = (ms - t0) / 1000;
    if (dt && ++seen_ > 60) { slow = dt > 40 ? slow + 1 : Math.max(0, slow - 1); if (slow > 90 && ratio > 1.25) { slow = 0; ratio = Math.max(1.25, ratio - .35); size(); } }      // a slow phone gets fewer points
    if (!calm) { curtain.uT.value = t % 600; part.film.rotation.y = -t * .16; part.spin0?.quaternion.setFromAxisAngle(AXLE, t * .55);
      for (const [i, s, amp] of [[0, .21, 1.4], [1, .17, 1.1]]) for (const n of ['barge', 'haze']) { const p = part[n + i]; if (p) { const a = p.userData.at; p.position.set(a[0] + Math.sin(t * s) * .35, a[1] + Math.sin(t * s) * amp, a[2] + Math.sin(t * .9 + i) * .12); } }
      banks.forEach((m, i) => { m.position.x = m.userData.at + Math.sin(t * .05 + i * 2) * (i ? 1.6 : 2.6); }); haze.opacity = .18 + .05 * Math.sin(t * 7); }
    { const d = lands.find(q => q.state !== 'open'), want = d ? (d.state === 'free' ? 6 : -1.6) - d.at[1] : 60; uMist.value += (want - uMist.value) * (calm || uMist.value === 99 ? 1 : .05); }      // the mist draws back with every land that is won
    burn(t); light(t, Math.min(.05, dt / 1000)); step(); drawMask(); if (dt) stride(Math.min(.05, dt / 1000)); place(); opts.frame(); gl.render(scene, cam);
  }
  place(); gl.compile(scene, cam); gl.setAnimationLoop(frame); told(1);
  return { lots, lands, info, to, now, home, fit: () => fit, size: () => [W, H], heap: (i, j) => { const p = cover(lands[i], j); return p && !p.userData.off ? p.userData.at : null; }, screen: (x, y, z) => on(0, x, y, z), call: (i, j) => call(lands[i], j), enter: i => enter(lands[i]), next: i => next(lands[i]),
    gate: i => gateAt(lands[i]), siege: i => siege(lands[i]), BLOWS, land, stand, rise, fly, glow, homeOf, puff: (l, n = 10) => dust(l.c[0], l.c[1], l.z, 3, n), busy: () => tween.length > 0,
    dispose() { gl.setAnimationLoop(null); ro.disconnect(); scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); for (const t of [...Object.values(tex), mask, seen, bare, full]) t.dispose(); dustTex = null; gl.dispose(); gl.forceContextLoss(); gl.domElement.remove(); } };
}
//TAIL//
