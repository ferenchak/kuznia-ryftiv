// v29 Town: the owner's painted key art ("Grow the town") is the base itself. The 3D island of v15-v28 is gone from
// the Town (town3d.ts stays for ?t3d). One painting per shape: town-wide (16:10, the owner's own art) and town-tall
// (9:16, the same place recomposed for phones). The Keep and the Rift are part of the painting; every other building
// is a painted cut-out standing on one of the eight rune plots. Land the Rift gives back opens smaller rune pads on
// the open ground, which the mist leaves as the shard grows.
// three.js is only the light: one quad that adds the painting's own lanterns and circuits back as light
// (cyan #2BD4C8 breathing, the Keep's circuits flowing outward, the Rift crack pulsing violet #9B5CFF) and a few
// Rift motes at two depths that drift with the view (the parallax). Without WebGL the Town still works, unlit.
// Same Town interface as town3d.ts, so main.ts keeps its labels, sheets and handlers.
import './v29town.css';
import type { Town, TownOpts, TownPlot, Spot2, Prologue, PlotKind } from './town3d';

type P = [number, number]; // a point on the painting, 0..1 of its width and height
interface Look {
  img: string; glow: string; iw: number; ih: number;
  /** half width of a rune plot, as a share of the painting's width; plots are drawn this flat */
  rx: number; flat: number;
  keep: P; keepR: number; /** the painted cable road round the Keep, from the Ore Sluice's side past the steps to the Relic Hall's */ road: P[]; /** the arena floor's radius, as a share of the picture's width */ floor: number; rift: P; npc: P;
  /** the island with its buildings, x0 y0 x1 y1: the view keeps all of it in sight at zoom 1 */
  box: [number, number, number, number];
  /** the same once the south shelf, then the far ledge, have docked */
  boxLand: [number, number, number, number][];
  /** the eight rune plots, then the four pads that open with land (Keep 3 and 5) */
  slots: P[];
  /** small pads for Rift Taps, in the order the mist leaves them; the last two lie on the rock that docks at Keep 7 */
  pads: P[];
}
const LOOKS: Record<'wide' | 'tall', Look> = {
  wide: { img: '/img/v29/town-wide.webp?v=1', glow: '/img/v29/town-wide-glow.webp?v=1', iw: 1600, ih: 1000, rx: 0.072, flat: 0.52,
    keep: [0.503, 0.47], keepR: 0.15, road: [[0.350, 0.335], [0.330, 0.39], [0.320, 0.46], [0.326, 0.53], [0.350, 0.595], [0.395, 0.648], [0.45, 0.672], [0.515, 0.676], [0.575, 0.678], [0.625, 0.655], [0.663, 0.60], [0.682, 0.53], [0.682, 0.455], [0.672, 0.385], [0.652, 0.335]], floor: 0.1145, rift: [0.855, 0.172], npc: [0.515, 0.738], box: [0.14, 0.06, 0.92, 0.97], boxLand: [[0.02, 0.06, 0.92, 0.98], [0.02, 0.06, 1.05, 0.98], [-0.05, 0.06, 1.05, 0.98]],
    slots: [[0.393, 0.206], [0.593, 0.204], [0.230, 0.352], [0.805, 0.424], [0.217, 0.600], [0.786, 0.642], [0.402, 0.800], [0.623, 0.800],
      [0.085, 0.900], [0.215, 0.900], [0.945, 0.600], [0.945, 0.740]],
    pads: [[0.280, 0.760], [0.750, 0.820], [0.274, 0.464], [0.710, 0.250], [0.727, 0.515], [0.150, 0.440], [0.510, 0.900], [0.900, 0.400], [0.052, 0.440], [0.052, 0.555]] },
  tall: { img: '/img/v29/town-tall.webp?v=1', glow: '/img/v29/town-tall-glow.webp?v=1', iw: 1080, ih: 1935, rx: 0.10, flat: 0.52,
    keep: [0.4945, 0.3735], keepR: 0.21, road: [[0.290, 0.280], [0.240, 0.318], [0.210, 0.365], [0.208, 0.410], [0.245, 0.452], [0.305, 0.484], [0.385, 0.500], [0.47, 0.502], [0.555, 0.500], [0.64, 0.486], [0.71, 0.455], [0.752, 0.41], [0.757, 0.36], [0.735, 0.315], [0.695, 0.285]], floor: 0.1645, rift: [0.723, 0.118], npc: [0.355, 0.518], box: [0.02, 0.08, 0.985, 0.82], boxLand: [[0.02, 0.08, 0.985, 0.875], [0, 0.08, 0.985, 0.865], [0, 0.08, 1, 0.865]],
    slots: [[0.374, 0.198], [0.725, 0.246], [0.163, 0.311], [0.875, 0.451], [0.130, 0.485], [0.700, 0.556], [0.313, 0.624], [0.632, 0.688],
      [0.430, 0.798], [0.700, 0.798], [0.108, 0.632], [0.108, 0.722]],
    pads: [[0.500, 0.547], [0.485, 0.600], [0.150, 0.385], [0.845, 0.355], [0.850, 0.530], [0.845, 0.595], [0.470, 0.710], [0.820, 0.665], [0.905, 0.745], [0.905, 0.795]] },
};
const CORE = 8;
/** Where each building stands until the player moves it: the most used ones on the front plots. */
const HOME: Record<string, number> = { vault: 6, furnace: 7, hall: 5, market: 4, gate: 3, tower: 2, sluice: 0, relics: 1, armory: 8, shrine: 9, beacon: 10, workshop: 11 };
/** v30: a building is as big as it matters (sprite width / plot width): the three places used every session stand large in
 *  front, helpers small at the edges. Levels only nudge the size, so a tier never overtakes the next one. */
const TIER: Record<string, number> = { furnace: 1.32, vault: 1.16, hall: 1.10, gate: 1.08, market: 0.90, tower: 0.86, sluice: 0.84, relics: 0.86, armory: 0.72, beacon: 0.66, workshop: 0.64, shrine: 0.66 };
const SMALL = new Set(['armory', 'shrine', 'workshop', 'beacon', 'plot']);
const TAP = 0.42, growth = (sc: number) => 0.94 + (Math.min(1.24, sc) - 0.92) * 0.375;
/** Buildings that are animated 3D plazas (plaza3d.ts). Their still is a frame of the same model, cropped the same way, so
 *  it stands in while the model loads, under reduced data, and without WebGL. */
interface Live { /** model name in /models/plaza */ name: string; still: string; /** picture width / the disc's width */ k: number; /** the picture's height / its width */ ar?: number; /** where the disc's centre sits in the picture's height */ foot: number; /** width of the plot it stands on, in plot widths */ on(l: Look): number; /** what a tap hits above the disc: half its width and its height, as shares of the picture */ body?: [number, number]; /** seconds its loop runs ahead: the moments come one after another, not all at once */ off?: number }
const FURNACE: Live = { name: 'furnace', still: '/img/v30/plaza-furnace.webp?v=3', k: 11.4 / 10, foot: 7.9 / 11.4, on: () => 1 };
/** v31: the Keep is a citadel on the painted arena's dais, in three looks. Its disc is the arena's floor. */
const KEEPS: Live[] = [1, 2, 3].map(n => ({ name: `keep${n}`, still: `/img/v30/plaza-keep${n}.webp?v=1`, k: 14.2 / 10, foot: 10.9 / 14.2, on: l => l.floor / l.rx }));
/** v31: the other places used every session. What they do is in their json (art-src/plaza/bld.py).
 *  The Keep pulses at 8.4 s of the loop; the Gate answers it, then the Temple opens, then the Hall rings its bell. */
const yard = (name: string, body: [number, number], off: number, w = 11.4, h = 11.4, up = 7.9): Live => ({ name, still: `/img/v31/plaza-${name}.webp?v=3`, k: w / 10, ar: h / w, foot: up / h, on: () => 1, body, off });
const YARDS: Record<string, Live> = {
  vault: yard('vault', [0.33, 0.60], 5.6), hall: yard('hall', [0.31, 0.62], 2.5), gate: yard('gate', [0.36, 0.52], 9.3),
  armory: yard('armory', [0.34, 0.48], 2.4), shrine: yard('shrine', [0.22, 0.56], 4.2), workshop: yard('workshop', [0.32, 0.52], 0.9), beacon: yard('beacon', [0.18, 0.62], 8.8, 11.4, 12.8, 9.3),
  market: yard('market', [0.30, 0.50], 3.4), tower: yard('tower', [0.20, 0.58], 11.9, 11.4, 12.8, 9.3), sluice: yard('sluice', [0.32, 0.56], 6.7), relics: yard('relics', [0.26, 0.54], 5.9),
};
/** The Rift wells: one model, drawn once and copied to every well. */
const WELL: Live = yard('tap', [0.26, 0.52], 0);
/** The quieter places. A slow device drops them first: they go back to being pictures, then the three main yards do.
 *  ?live=0..4 sets the most that may move: nothing, the Keep and the Furnace, the main yards too, the outer yards, everything. */
const MINOR = new Set(['market', 'tower', 'sluice', 'relics']);
const CALM = new Set(['vault', 'hall']); // hardly anything moves here between their moments: every second frame is enough on a phone
const asked = new URLSearchParams(location.search).get('live');
let liveMax = asked !== null ? +asked : ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4) <= 2 ? 2 : 4; // kept while the page is open
const liveRank = (key: string) => key === 'keep' || key === 'furnace' ? 1 : MINOR.has(key) ? 3 : key in YARDS && !SMALL.has(key) ? 2 : 4;
const keepLook = (lv: number) => KEEPS[lv >= 7 ? 2 : lv >= 4 ? 1 : 0];
const liveOf = (key: string, lv = 1): Live | null => key === 'furnace' ? FURNACE : key === 'keep' ? keepLook(lv) : YARDS[key] ?? null;
/** v30: new land is a rock of its own that docks to the island (art-src/plaza/land.py). It carries two pads: slots 8, 9 on
 *  the south shelf (Keep 3), 10, 11 on the far ledge (Keep 5). mid: the point between its pads in the picture; dist: how far apart
 *  they are, as a share of the picture's width. */
const ISLE_PADS = 8; // pads on the island itself
const ROCKS: { src: string; slots: number[]; pads?: number[]; keep: number; mid: number[]; ar: number; dist: number }[] = [
  { src: '/img/v30/land-south.webp?v=1', slots: [8, 9], keep: 3, mid: [0.4831, 0.3396], ar: 0.6306, dist: 0.4355 },
  { src: '/img/v30/land-far.webp?v=1', slots: [10, 11], keep: 5, mid: [0.5017, 0.4206], ar: 1.1281, dist: 0.387 },
  { src: '/img/v30/land-far.webp?v=1', slots: [], pads: [8, 9], keep: 7, mid: [0.5017, 0.4206], ar: 1.1281, dist: 0.387 },
];
const SLOT = 1000, PAD = 2000; // saved spots: [1000 + plot, 0] or [2000 + pad, 0] (older saves hold 3D ground spots, ignored)
const kindOf = (p: TownPlot): PlotKind => p.kind;

/** buildings repainted in the key art's hand (art-src/v29/bld, cut by cut.py); the rest keep their older art */
const REPAINTED = new Set(['furnace', 'hall', 'gate', 'tower', 'sluice', 'market', 'relics', 'vault']);
/** v32: rune barges carry goods between the places that trade. A strip of 16 headings, turning left from facing right (art-src/plaza/props.sh). */
const TRADE: [string, string][] = [['sluice', 'furnace'], ['market', 'gate'], ['relics', 'vault']];
/** the Keep's own level nudges: it always covers the dais, and grows a little towards its next look */
const keepGrowth = (lv: number) => lv >= 7 ? 1.04 + 0.015 * (lv - 7) : lv >= 4 ? 1.14 + 0.025 * (lv - 4) : 1.34 + 0.03 * (lv - 1);
/** how much of the picture's height each look rises above its disc's centre, and where it narrows to its spire */
const KEEP_TOP = [0.34, 0.49, 0.64], KEEP_NECK = [0.21, 0.29, 0.31];
export function createTown(opts: TownOpts): Town | null {
  const rd = () => opts.reduced();
  // ---------- DOM ----------
  const stage = document.createElement('div'); stage.className = 't2d';
  const world = document.createElement('div'); world.className = 't2w';
  const paint = document.createElement('img'); paint.className = 't2-paint'; paint.alt = ''; paint.decoding = 'async'; paint.draggable = false;
  const mist = document.createElement('div'); mist.className = 't2-mist';
  const sprites = document.createElement('div'); sprites.className = 't2-spr';
  const marks = document.createElement('div'); marks.className = 't2-marks';
  world.append(paint, mist, sprites, marks); const shade = document.createElement('i'); shade.className = 't2shade'; stage.append(world, shade); // darkens the map under the shortcuts and the Rift button while it runs on behind them

  let hostEl: HTMLElement | null = null, look: Look = LOOKS.tall, lookName: 'wide' | 'tall' | '' = '';
  let W0 = 1, H0 = 1, s = 1, zoom = 1, tx = 0, ty = 0, aimed = false, panned = false;
  let custom: Record<string, Spot2> | null = null, shard = 0, lastPlots: TownPlot[] = [], soloKey: string | null = null;
  let labels = new Map<string, HTMLElement>();
  const spr = new Map<string, { el: HTMLImageElement; key: string; src: string; /** the builders' scaffold, while its next level is raised */ scaf?: HTMLImageElement; foot: P; w: number; state: string; lv: number; def: Live | null; live?: import('./plaza3d').Plaza | 'loading'; /** changes with every look, so a slow load knows it is late */ turn: number; watch?: MutationObserver }>();
  const at = new Map<string, P>(); // where each key stands now

  // ---------- light (three.js, lazy) ----------
  let glow: { render(t: number): void; resize(): void; flash(p: P, c: number): void; setLook(l: Look): void; boost: { v: number }; dispose(): void; motes(dx: number, dy: number): void } | null = null;
  import('./town2dglow').then(m => { if (!alive) return; glow = m.makeGlow(world, look); kick(); }).catch(() => { /* unlit Town */ });

  // ---------- live plazas (three.js models, lazy) ----------
  let queue: Promise<unknown> = Promise.resolve();
  type Spr = typeof spr extends Map<string, infer T> ? T : never;
  /** takes the model off its still */
  function unlive(o: Spr) { o.watch?.disconnect(); o.watch = undefined; if (o.live && o.live !== 'loading') { o.live.canvas.remove(); o.live.dispose(); } o.live = undefined; o.turn++; }
  /** the wells share one model: whichever is drawn first renders it, the others copy the picture */
  let well: { n: number; t: number; load: Promise<Plaza3> } | null = null;
  type Plaza3 = import('./plaza3d').Plaza;
  function makeWell(): Promise<Plaza3> {
    const w = well ??= { n: 0, t: -1, load: import('./plaza3d').then(m => m.makePlaza(WELL.name)) }; w.n++;
    const leave = () => { if (--w.n > 0) return; if (well === w) well = null; w.load.then(p => p.dispose(), () => 0); };
    return w.load.then(p => {
      const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!; canvas.className = 't2p';
      const fit = () => { if (canvas.width === p.canvas.width && canvas.height === p.canvas.height) return false; canvas.width = p.canvas.width; canvas.height = p.canvas.height; return true; };
      return { ...p, canvas, size: css => { if (p.size(css)) w.t = -1; return fit(); }, dispose: leave,
        draw: t => { if (w.t < 0 || t < w.t || t - w.t > 0.05) { if (!p.draw(t)) return false; w.t = t; } fit(); c.clearRect(0, 0, canvas.width, canvas.height); c.drawImage(p.canvas, 0, 0); return true; } };
    }, e => { leave(); throw e; });
  }
  function goLive(o: Spr) {
    const def = o.def!, turn = o.turn; if (liveRank(o.key) > liveMax) return;
    if (o.live || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return; o.live = 'loading';
    // one at a time, the Keep and the Furnace first, so the Town stays quick to the touch while they arrive
    const load = () => alive && o.turn === turn ? def === WELL ? makeWell() : import('./plaza3d').then(m => m.makePlaza(def.name)) : Promise.reject(new Error('gone'));
    const mine = liveRank(o.key) > 1 ? queue.then(() => new Promise(res => setTimeout(res, 120))).then(load) : load(); queue = Promise.all([queue, Promise.race([mine.catch(() => 0), queue.then(() => new Promise(res => setTimeout(res, 10000)))])]); // a download that hangs does not hold the rest
    mine.then(p => {
      if (!alive || spr.get(o.key)?.el !== o.el || o.turn !== turn) { p.dispose(); return; }
      slow = 0; o.live = p; p.level(o.lv, o.key === 'keep' ? keepGrowth(o.lv) : 1); sprites.appendChild(p.canvas);
      // the canvas is the picture's double: it follows every class (tap, drop, lift, ring) and position the still gets
      const copy = () => { p.canvas.className = `${o.el.className} t2p${o.el.style.opacity === '0' ? '' : ' lost'}`; p.canvas.style.cssText = o.el.style.cssText; p.canvas.style.opacity = ''; };
      (o.watch = new MutationObserver(copy)).observe(o.el, { attributes: true, attributeFilter: ['class', 'style'] });
      copy(); p.size(o.el.offsetWidth); show(o, p, (performance.now() - t0) / 1000); kick();
    }).catch(() => { /* the still stays */ });
  }
  /** one frame; the still comes back if the picture could not be drawn */
  function show(o: { el: HTMLImageElement; def: Live | null }, p: import('./plaza3d').Plaza, t: number) {
    const ok = p.draw(rd() ? 0.8 : t + (o.def?.off ?? 0)); if ((o.el.style.opacity === '0') !== ok) o.el.style.opacity = ok ? '0' : '';
    p.canvas.classList.toggle('lost', !ok);
  }
  /** still too slow after a few seconds of taking turns: the quietest live places become pictures again, for this visit */
  let slow = 0;
  function shed() {
    slow = 0; if (liveMax <= 1) return;
    const had = [...spr.values()].filter(o => o.live && liveRank(o.key) === liveMax); liveMax--;
    for (const o of had) { unlive(o); o.el.style.opacity = ''; }
    if (!had.length) shed();
  }
  let rich = innerWidth > 480 && (navigator.hardwareConcurrency || 4) >= 6, behind = 0;
  let gap = 16, lite = 0, turnNo = 0; // the usual time between frames. 1: the plazas share the frames by halves; 2: they take turns
  function drawPlazas(t: number) {
    if (document.querySelector('.modal')) return; // a sheet covers the Town
    if (touched && performance.now() - touched.at > 220) { const p = spr.get(touched.key)?.live; if (p && p !== 'loading') p.answer(); touched = null; } // its sheet has closed, or it has none: the place answers
    sail(t); walk(t);
    const live = [...spr.values()].filter(o => { if (!o.live || o.live === 'loading' || o.el.classList.contains('none') || o.el.classList.contains('gone')) return false;
      const x = o.el.offsetLeft + tx, w = o.el.offsetWidth, h = w * (o.def?.ar ?? 1), y = o.el.offsetTop - h + ty; return !(x > W0 || x + w < 0 || y > H0 || y + h < 0); }); // only what is in sight takes a turn
    if (lite < 2) turnNo++;
    // half of them each frame when time is short; on a phone the quieter places always share, unless their moment is on
    let n = 0; const share = 2, half = live.filter((o, i) => !lite && rich ? liveRank(o.key) < 3 || (turnNo + i) % 2 === 0 : !lite ? liveRank(o.key) < 3 && !(W0 <= 480 && CALM.has(o.key)) || (o.live as import('./plaza3d').Plaza).busy() || (CALM.has(o.key) ? (turnNo + i) % 2 : (n++ + turnNo) % share) === 0 : (i + turnNo) % 2 === 0);
    for (const o of rd() || live.length < 2 ? live : lite === 2 ? (live.length > 2 ? [0, 1] : [0]).map(() => live[turnNo++ % live.length]) : half) show(o, o.live as import('./plaza3d').Plaza, t);
  }

  // ---------- rune barges on the ring road ----------
  interface Barge { el: HTMLElement; from: string; to: string; /** seconds into this leg */ s: number; rest: number; f: number; way?: { key: string; pts: P[]; at: number[]; len: number } }
  let barges: Barge[] = [], sailT = 0, touched: { key: string; at: number } | null = null;
  function launch() {
    const built = new Set(lastPlots.filter(p => p.state === 'built' || p.state === 'ready').map(p => p.key));
    const list = TRADE.filter(([a, b]) => built.has(a) && built.has(b)).slice(0, W0 <= 480 ? 2 : 3);
    for (const b of barges) if (!list.some(l => l.includes(b.from) && l.includes(b.to))) b.el.remove();
    barges = list.map(([from, to], i) => barges.find(b => [from, to].includes(b.from) && [from, to].includes(b.to)) ?? (() => { const el = document.createElement('i'); el.className = 't2barge'; sprites.appendChild(el); return { el, from, to, s: 0, rest: 1 + i * 2.5, f: -1 }; })());
  }
  /** out of one place, along the painted road and into the other, with its corners rounded; measured on the ground's own plane */
  function wayOf(b: Barge, A: P, B: P) {
    const key = [lookName, ...A, ...B].join(); if (b.way?.key === key) return b.way;
    const k = Math.sin(38 * Math.PI / 180), gr = (p: P): P => [p[0] * look.iw, p[1] * look.ih / k], road = look.road.map(gr), a = gr(A), c = gr(B), rad = look.rx * look.iw * 1.15;
    const near = (p: P) => road.reduce((m, q, i) => Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(road[m][0] - p[0], road[m][1] - p[1]) ? i : m, 0);
    const edge = (p: P, q: P): P => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = Math.min(0.9, rad / d); return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; };
    const i = near(a), j = near(c), mid = i <= j ? road.slice(i, j + 1) : road.slice(j, i + 1).reverse();
    let pts: P[] = [edge(a, road[i]), ...mid, edge(c, road[j])];
    for (let n = 0; n < 3; n++) pts = [pts[0], ...pts.slice(1).flatMap((q, x): P[] => { const p = pts[x]; return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]]; }), pts[pts.length - 1]];
    const at = [0]; for (let x = 1; x < pts.length; x++) at.push(at[x - 1] + Math.hypot(pts[x][0] - pts[x - 1][0], pts[x][1] - pts[x - 1][1]));
    return b.way = { key, pts, at, len: at[at.length - 1] };
  }
  /** along the road, on the ground's own plane (the picture is flattened by the camera's 38 degrees) */
  function sail(t: number) {
    const dt = Math.min(0.1, Math.max(0, t - sailT)); sailT = t; const k = Math.sin(38 * Math.PI / 180), iw = look.iw, ih = look.ih, hide = !!soloKey || !!pro || !!mv;
    for (const b of barges) {
      const A = at.get(b.from), B = at.get(b.to); b.el.classList.toggle('gone', hide || !A || !B); if (hide || !A || !B) continue;
      const g = wayOf(b, A, B), way = (u: number): P => { const d = u * g.len; let i = 1; while (i < g.pts.length - 1 && g.at[i] < d) i++; const q = Math.max(0, Math.min(1, (d - g.at[i - 1]) / Math.max(1e-6, g.at[i] - g.at[i - 1]))), m = g.pts[i - 1], n = g.pts[i]; return [m[0] + (n[0] - m[0]) * q, m[1] + (n[1] - m[1]) * q]; };
      const T = Math.max(6, g.len / (iw * 0.034)); // seconds for the way
      if (b.rest > 0) b.rest -= dt; else if (!rd()) b.s += dt;
      const e = Math.min(1, b.s / T), u = e * e * (3 - 2 * e) * 0.5 + e * 0.5, p = way(u), n = way(Math.min(1, u + 0.03)), m = way(Math.max(0, u - 0.03));
      const f = (Math.round(Math.atan2(-(n[1] - m[1]), n[0] - m[0]) / (2 * Math.PI) * 16) + 16) % 16; if (f !== b.f) { b.f = f; b.el.style.backgroundPositionX = `${f / 15 * 100}%`; }
      const x = p[0], y = p[1] * k;
      b.el.style.transform = `translate3d(${(x * s).toFixed(1)}px,${(y * s + (rd() ? 0 : Math.sin(t * 2.2 + p[0]) * 1.2)).toFixed(1)}px,0) translate(-50%,-74%)`; b.el.style.zIndex = String(Math.round(y * s));
      if (e >= 1) { [b.from, b.to] = [b.to, b.from]; b.s = 0; b.rest = 3; }
    }
  }

  // ---------- townsfolk on the roads (v37) ----------
  /** Three kinds of people (art-src/plaza/folk.py): a lamplighter, a porter with ore on their back, the watch. They walk from one place to another, go in, and come out later. */
  interface Folk { el: HTMLElement; kind: number; /** frames a second, and ground speed in plot widths, tied so no foot slides */ gait: number; v: number; /** seconds left of a stop on the way */ stop: number; next: number; side: number; from: string; to: string; s: number; rest: number; cell: string; b: Barge }
  let folk: Folk[] = [], folkT = 0;
  const places = () => lastPlots.filter(p => (p.state === 'built' || p.state === 'ready') && p.kind === 'bld' && at.has(p.key)).map(p => p.key);
  function people() {
    const n = Math.min(Math.max(0, places().length), W0 <= 480 ? 7 : 12);
    while (folk.length > n) folk.pop()!.el.remove();
    while (folk.length < n) { const i = folk.length, el = document.createElement('i'); el.className = 't2folk gone'; sprites.appendChild(el); const kind = [0, 3, 1, 4, 2][i % 5], pace = kind === 3 ? 1.5 : kind === 1 ? 1 : 1.12 + (i % 3) * 0.1; /* steps: full cycles a second */ folk.push({ el, kind, gait: pace * 8, v: pace * (kind === 3 ? 0.34 : 0.215), stop: 0, next: 3 + i % 4 * 2, side: i % 2 ? 1 : -1, from: '', to: '', s: 0, rest: i * 1.3, cell: '', b: { el, from: '', to: '', s: 0, rest: 0, f: 0 } }); }
  }
  function walk(t: number) {
    const dt = Math.min(0.1, Math.max(0, t - folkT)); folkT = t;
    const k = Math.sin(38 * Math.PI / 180), hide = !!soloKey || !!pro || !!mv, open = places();
    for (const f of folk) {
      if (!f.to || !at.has(f.to) || !at.has(f.from)) { if (open.length < 2) { f.el.classList.add('gone'); continue; } f.from = open[Math.floor(Math.random() * open.length)]; f.to = open.filter(q => q !== f.from)[Math.floor(Math.random() * (open.length - 1))]; f.s = Math.random() * 12; f.rest = 0; }
      f.el.classList.toggle('gone', hide); if (hide) continue;
      const g = wayOf(f.b, at.get(f.from)!, at.get(f.to)!), v = look.iw * look.rx * 2 * f.v, T = g.len / v;
      if (!rd()) { if (f.rest > 0) { f.rest -= dt; f.el.style.opacity = '0'; continue; }
        // now and then someone stops on the road, looks round, and hurries on
        if (f.stop > 0) f.stop -= dt; else { f.s += dt; if (f.kind !== 3 && f.s > f.next && T - f.s > 2) { f.stop = 0.7 + Math.random() * 1.1; f.next = f.s + 5 + Math.random() * 7; } } }
      const d = Math.min(g.len, f.s * v); let i = 1; while (i < g.pts.length - 1 && g.at[i] < d) i++;
      const m = g.pts[i - 1], n = g.pts[i], q = Math.min(1, (d - g.at[i - 1]) / Math.max(1e-6, g.at[i] - g.at[i - 1])), L = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1, off = look.iw * 0.008 * f.side;
      const x = m[0] + (n[0] - m[0]) * q - (n[1] - m[1]) / L * off, y = (m[1] + (n[1] - m[1]) * q + (n[0] - m[0]) / L * off) * k;
      const still = rd() || f.stop > 0, hd = (f.stop > 0.35 ? (f.stop % 1 > 0.5 ? 1 : 7) : 0) + (Math.round(Math.atan2(-(n[1] - m[1]), n[0] - m[0]) / (2 * Math.PI) * 8) + 8) % 8, fr = still ? 0 : Math.floor(f.s * f.gait + f.kind * 2) % 8, cell = `${fr / 7 * 100}% ${(f.kind * 8 + hd % 8) / 39 * 100}%`;
      if (cell !== f.cell) { f.cell = cell; f.el.style.backgroundPosition = cell; }
      f.el.style.opacity = String(Math.min(1, f.s / 0.8, Math.max(0, (T - f.s) / 0.8)).toFixed(2));
      f.el.style.transform = `translate3d(${(x * s).toFixed(1)}px,${(y * s).toFixed(1)}px,0) translate(-50%,-86%)`; f.el.style.zIndex = String(Math.round(y * s));
      if (f.s >= T) { f.from = f.to; const nx = open.filter(q => q !== f.from); f.to = nx[Math.floor(Math.random() * nx.length)] ?? ''; f.s = 0; f.next = 3 + Math.random() * 6; f.rest = 0.8 + Math.random() * 2.4; }
    }
  }

  // ---------- layout ----------
  function pickLook() {
    const name = W0 / H0 >= 1.05 ? 'wide' : 'tall';
    if (name === lookName) return false;
    lookName = name; look = LOOKS[name]; paint.src = look.img; glow?.setLook(look); return true;
  }
  /** pads free of mist: two from the start, one more with every full set of Driftstone or docked rock (main.ts's shardStage) */
  const openPads = () => [...look.pads.keys()].filter(i => i < ISLE_PADS ? i < 2 + shard : landNow() >= 3 && docking !== 2);
  const openSlots = () => { const n = new Set(lastPlots.map(p => p.key)); return CORE + ['armory', 'shrine', 'workshop', 'beacon'].filter(k => n.has(k)).length; };
  /** every plot's spot: the saved one when it is still valid and free, else its home plot, else the first free one */
  function assign() {
    at.clear();
    const taken = new Set<string>();
    const want = (p: TownPlot): string | null => {
      const c = custom?.[p.key]; if (!c) return null;
      if (p.kind === 'tap' && c[0] >= PAD && openPads().includes(c[0] - PAD)) return `p${c[0] - PAD}`;
      if (p.kind === 'bld' && c[0] >= SLOT && c[0] < SLOT + look.slots.length) return `s${c[0] - SLOT}`;
      return null;
    };
    const place = (key: string, id: string) => { taken.add(id); at.set(key, id[0] === 's' ? look.slots[+id.slice(1)] : look.pads[+id.slice(1)]); slotOf.set(key, id); };
    slotOf.clear();
    for (const p of lastPlots) {
      if (p.kind === 'big') { at.set(p.key, look.keep); continue; }
      if (p.kind === 'npc') { at.set(p.key, look.npc); continue; }
      const w = want(p); if (w && !taken.has(w)) place(p.key, w);
    }
    for (const p of lastPlots) {
      if (at.has(p.key)) continue;
      if (p.kind === 'tap') { const i = openPads().find(q => !taken.has(`p${q}`)); if (i !== undefined) place(p.key, `p${i}`); continue; }
      const h = HOME[p.key];
      if (h !== undefined && h < look.slots.length && !taken.has(`s${h}`)) { place(p.key, `s${h}`); continue; }
      for (let i = 0; i < look.slots.length; i++) if (!taken.has(`s${i}`)) { place(p.key, `s${i}`); break; }
    }
  }
  const slotOf = new Map<string, string>(); let docking = -1, cleared = -1, mistHtml = '';

  // ---------- view: cover the host, pan and zoom inside the painting ----------
  /** the part of the host that no overlay covers: the Enter the Rift bar on phones, the side rail when it is wide enough */
  function usable() {
    const hr = hostEl?.getBoundingClientRect(); let l = 0, b = 0, t = 0;
    if (hr) {
      const rift = (document.querySelector<HTMLElement>('.g38-strip') ?? document.querySelector<HTMLElement>('.hub-rift'))?.getBoundingClientRect();
      if (rift && rift.width > hr.width * 0.5) b = Math.max(0, hr.bottom - rift.top + 6);
      const dock = document.querySelector<HTMLElement>('.dock')?.getBoundingClientRect();
      if (dock && dock.height && dock.top < hr.bottom) b = Math.max(b, hr.bottom - dock.top);
      const hud = document.querySelector<HTMLElement>('.hud')?.getBoundingClientRect();
      if (hud && hud.height && hud.bottom > hr.top && hud.bottom < hr.top + hr.height * 0.3) t = hud.bottom - hr.top;
      const rail = document.querySelector<HTMLElement>('.hubq.left')?.getBoundingClientRect();
      if (rail && rail.width && rail.width > rail.height * 1.5) t = Math.max(t, rail.bottom - hr.top + 2); // a row along the top (phones)
      else if (rail && rail.width && rail.right - hr.left < hr.width * 0.25) l = Math.max(0, rail.right - hr.left);
    }
    return { l, t, w: Math.max(1, W0 - l), h: Math.max(1, H0 - b - t) };
  }
  const landNow = () => { const n = new Set(lastPlots.map(p => p.key)); return (lastPlots.find(p => p.key === 'keep')?.lv ?? 1) >= 7 ? 3 : n.has('workshop') ? 2 : n.has('armory') ? 1 : 0; };
  /** the view always leaves room for the next rock too, so there is ground to look forward to */
  const boxNow = () => look.boxLand[Math.min(look.boxLand.length - 1, landNow())];
  function fit() {
    // cover the host, unless that would cut the island off: then the whole island fits and the painting's
    // feathered edges meet the night behind it
    const u = usable(), [x0, y0, x1, y1] = boxNow();
    const base = Math.min(Math.max(W0 / look.iw, H0 / look.ih), u.h / ((y1 - y0) * look.ih), u.w * 1 / ((x1 - x0) * look.iw)); // the whole island, no side cut off
    // a short phone fills its width instead of leaving dark sides, and the rest is a drag away (never more than a third taller than the free part)
    const fill = lookName === 'tall' && !u.l ? Math.min(W0 / look.iw, base * 1.34) : base;
    s = Math.max(base, fill) * zoom;
    const Ww = look.iw * s, Hw = look.ih * s;
    world.style.width = `${Ww}px`; world.style.height = `${Hw}px`;
    clamp();
  }
  function clamp() {
    const Ww = look.iw * s, Hw = look.ih * s;
    // a side the painting does not fill stays centred on the island; a side it overfills pans within the painting
    const u = usable(), [x0, y0, x1, y1] = boxNow();
    tx = Ww >= W0 ? Math.min(0, Math.max(W0 - Ww, tx)) : u.l + (u.w - (x1 - x0) * Ww) / 2 - x0 * Ww;
    ty = (y1 - y0) * Hw > u.h + 1 ? Math.min(Math.max(0, u.t - y0 * Hw), Math.max(Math.min(H0 - Hw, u.t + u.h - y1 * Hw), ty)) : Hw >= H0 ? Math.min(0, Math.max(H0 - Hw, ty)) : Math.min(u.t, Math.max(u.t + u.h - Hw, u.t + (u.h - (y1 - y0) * Hw) / 2 - y0 * Hw));
    world.style.transform = `translate3d(${Math.round(tx)}px,${Math.round(ty)}px,0)`;
    shade.classList.toggle('on', W0 <= 480 && (y1 - y0) * Hw > u.h + 1); shade.style.setProperty('--ut', `${Math.round(u.t)}px`); shade.style.setProperty('--ub', `${Math.round(H0 - u.t - u.h)}px`);
    glow?.motes(tx, ty);
    labelsDirty = true; kick();
  }
  /** centre a painting point in the free part of the host (between the HUD and the dock) */
  function aim(p: P) {
    const u = usable();
    tx = u.l + u.w / 2 - p[0] * look.iw * s; ty = u.t + u.h / 2 - p[1] * look.ih * s; clamp();
  }
  const px = (p: P): P => [p[0] * look.iw * s, p[1] * look.ih * s];

  // ---------- sprites ----------
  const plotW = () => look.rx * 2 * look.iw * s;
  function draw() {
    assign();
    const seen = new Set<string>(), wake: Spr[] = [];
    for (const p of lastPlots) {
      const foot = at.get(p.key); if (!foot) continue;
      seen.add(p.key);
      const v29 = p.kind === 'tap' || (p.kind === 'npc' && p.state !== 'locked') ? 'tap' : REPAINTED.has(p.key) ? p.key : '';
      const lv = p.lv ?? 1, def = v29 === 'tap' ? WELL : liveOf(p.key, lv);
      const src = p.kind === 'big' ? def!.still : p.state === 'locked' || (p.state === 'empty' && p.kind !== 'npc') ? '' : def ? def.still : v29 ? `/img/v29/b-${v29}.webp?v=1` : p.art ?? ''; // an open plot is the painted rune circle and its Build plaque
      let o = spr.get(p.key);
      if (!o) {
        const el = document.createElement('img'); el.className = 't2b'; el.alt = ''; el.decoding = 'async'; el.draggable = false; el.dataset.key = p.key;
        el.addEventListener('load', () => { labelsDirty = true; kick(); });
        sprites.appendChild(el); o = { el, key: p.key, src: '', foot, w: 0, state: '', lv, def, turn: 0 }; spr.set(p.key, o);
      }
      if (o.def !== def) { unlive(o); o.def = def; o.el.style.opacity = ''; } // a new look: another model
      if (o.lv !== lv) { o.lv = lv; if (o.live && o.live !== 'loading') { o.live.level(lv, p.kind === 'big' ? keepGrowth(lv) : 1); show(o, o.live, (performance.now() - t0) / 1000); } } // drawn at once: a closing sheet, or reduced motion, may skip the loop's frame
      if (o.src !== src) { o.src = src; if (src) o.el.src = src; else o.el.removeAttribute('src'); }
      o.foot = foot; o.state = p.state;
      o.w = p.kind === 'tap' ? TAP : p.kind === 'npc' ? 0.44 : (TIER[p.key] ?? 0.8) * growth(p.scale ?? 1) * (SMALL.has(p.key) && lookName === 'tall' ? 1.2 : 1); // on a phone the outer places need the size to be read
      if (p.kind === 'big') o.w = keepGrowth(lv);
      if (def) { o.w *= def.k * def.on(look); if (src) wake.push(o); }
      scaffold(o, !!def && !!src && (p.state === 'building' || p.state === 'ready'));
      o.el.className = `t2b${def ? ' live' : v29 ? ' v29' : ''} k-${p.kind} st-${p.state}${p.ring ? ' t2on' : ''}${!src ? ' none' : ''}${soloKey && soloKey !== p.key ? ' gone' : ''}`;
    }
    wake.sort((a, b) => liveRank(a.key) - liveRank(b.key)).forEach(goLive); launch(); people();
    for (const [k, o] of spr) if (!seen.has(k)) { unlive(o); o.el.remove(); o.scaf?.remove(); spr.delete(k); }
    // pads: open ones show a rune pad under a tap or an empty spot; land pads show under land buildings; closed ones wear mist
    const used = new Set([...slotOf.values()]);
    let html = '';
    // land: docked rocks in place, and only the next one adrift off the rim, dark, with its sign (main.ts's label 'land')
    at.delete('land');
    ROCKS.forEach((k, i) => {
      const now = landNow(); if (i > now) return;
      const [a, b] = k.pads ? k.pads.map(q => look.pads[q]) : k.slots.map(q => look.slots[q]), d = Math.hypot((a[0] - b[0]) * look.iw, (a[1] - b[1]) * look.ih), w = d / k.dist / look.iw, m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (i === now) at.set('land', m);
      html += `<img class="t2rock${i === now ? ' adrift' : ''}${docking === i ? ' docking' : ''}" src="${k.src}" alt="" draggable="false" style="left:${(m[0] - k.mid[0] * w) * 100}%;top:${(m[1] - k.mid[1] * w * k.ar * look.iw / look.ih) * 100}%;width:${w * 100}%;--dx:${i ? (m[0] > 0.5 ? 34 : -34) : -10}px;--dy:${i ? 14 : 12}px">`;
    });
    const open = openPads(), next = [...look.pads.keys()].find(i => i < ISLE_PADS && !open.includes(i));
    at.delete('pad'); if (next !== undefined) at.set('pad', look.pads[next]); // main.ts's label 'pad': how much Driftstone is still missing
    look.pads.forEach(([x, y], i) => { if (open.includes(i)) html += `<i class="t2pad${used.has(`p${i}`) ? '' : ' free'}${i === cleared ? ' fresh' : ''}" style="--x:${x};--y:${y}"></i>`; else if (i < ISLE_PADS) html += `${i === next ? `<i class="t2pad ghost" style="--x:${x};--y:${y}"></i>` : ''}<i class="t2fog" style="--x:${x};--y:${y}"></i>`; });
    if (html !== mistHtml) mist.innerHTML = mistHtml = html; // a rebuild would restart the docking
    layout();
  }
  /** up while the next level is raised; it falls away when the work is done */
  function scaffold(o: Spr, on: boolean) {
    if (on && !o.scaf) { const i = o.scaf = document.createElement('img'); i.className = 't2scaf'; i.alt = ''; i.draggable = false; i.src = '/img/v32/scaffold.webp?v=1'; sprites.appendChild(i); }
    else if (!on && o.scaf) { const i = o.scaf; o.scaf = undefined; i.classList.add('fall'); setTimeout(() => i.remove(), rd() ? 0 : 700); }
    o.scaf?.classList.toggle('gone', !!soloKey && soloKey !== o.key);
  }
  /** how far below its plot's centre a sprite's bottom edge lies: its own round stone base is centred on the plot */
  const footOf = (key: string, w: number) => spr.get(key)?.def ? w * (spr.get(key)!.def!.ar ?? 1) * (1 - spr.get(key)!.def!.foot) : w * (key.startsWith('tap') || key === 'plot' || REPAINTED.has(key) ? 0.26 : 0.16);
  /** pixel sizes follow the zoom; the art stands on its plot's centre, a little in front of it */
  function layout() {
    const pw = plotW();
    world.style.setProperty('--pw', `${pw}px`); world.style.setProperty('--fl', String(look.flat));
    for (const o of spr.values()) {
      const [x, y] = px(o.foot), w = pw * o.w;
      o.el.style.width = `${Math.round(w)}px`; o.el.style.aspectRatio = o.def ? String(1 / (o.def.ar ?? 1)) : '';
      o.el.style.left = `${Math.round(x - w / 2)}px`;
      o.el.style.top = `${Math.round(y + footOf(o.key, w))}px`; // bottom edge here: translate -100% in CSS
      if (o.live && o.live !== 'loading' && o.live.size(w)) show(o, o.live, (performance.now() - t0) / 1000); // a resize clears the canvas
      o.el.style.zIndex = String(Math.round(y));
      if (o.scaf && o.def) { const sw = w / o.def.k * 1.14, c = o.scaf.style; c.width = `${Math.round(sw)}px`; c.left = `${Math.round(x - sw / 2)}px`; c.top = `${Math.round(y + sw * (1 - 7.9 / 11.4))}px`; c.zIndex = String(Math.round(y) + 1); }
    }
    sail(sailT); walk(folkT); labelsDirty = true;
  }

  // ---------- labels (main.ts's buttons, moved onto their plots) ----------
  let labelsDirty = true;
  function syncLabels() {
    labelsDirty = false;
    if (!hostEl) return;
    const pw = plotW();
    for (const [key, el] of labels) {
      const foot = at.get(key); if (!foot || (docking >= 0 && ROCKS[docking].slots.includes(+(slotOf.get(key) ?? '').slice(1)) && slotOf.get(key)![0] === 's')) { el.classList.add('off'); continue; }
      const o = spr.get(key), [fx, fy] = px(foot);
      const w0 = o?.el.offsetWidth || pw * 0.8, x = fx + tx + (W0 <= 480 && key === 'vault' && landNow() > 0 ? w0 * 0.14 : 0), y = fy + ty + (key === 'keep' ? look.keepR * look.iw * s * 0.36 : key === 'land' || key === 'pad' ? 0 : o?.def ? w0 * (W0 <= 480 && key === 'furnace' ? 0.17 : o.def === WELL ? (key === 'plot' ? 0.36 : 0.08) : SMALL.has(key) ? 0.20 : 0.25) : footOf(key, w0) - 6);
      const h = key === 'keep' ? look.keepR * look.iw * s * 0.9 : o?.def ? w0 * 0.72 : o?.el.naturalWidth ? (o.el.offsetWidth * o.el.naturalHeight / o.el.naturalWidth) * 0.9 : pw * 0.5;
      el.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
      el.style.setProperty('--h', `${Math.round(h)}px`); el.style.setProperty('--sb', '0px'); el.style.setProperty('--w', `${Math.round(o?.el.offsetWidth ?? pw)}px`);
      el.classList.toggle('off', x < -60 || x > W0 + 60 || y < -40 || y > H0 + 80);
      el.dataset.x = String(Math.round(x)); el.dataset.y = String(Math.round(y));
    }
    // plaques are a fixed size: place the important ones first; one that still collides after a small nudge hides
    // (it stays focusable, and a tap on its plot still opens it)
    const rank = (el: HTMLElement) => el.querySelector('.tapq') ? 0.5 : el.querySelector('.has-take, .btag') ? 3 : el.querySelector('.lockpin') ? 0 : el.querySelector('.plaque small') ? 1 : 2;
    const hit = (a: DOMRect, b: DOMRect, m = 2) => a.left < b.right - m && a.right > b.left + m && a.top < b.bottom - m && a.bottom > b.top + m;
    const cv = hostEl.getBoundingClientRect();
    const blockers = [...document.querySelectorAll<HTMLElement>('.hud, .hubq, .hub-rift, .g38-strip, .guide, .dock')].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(e => e.getBoundingClientRect()).filter(r => r.width && r.height);
    const boxes: DOMRect[] = [], ko = spr.get('keep');
    if (ko?.def && !ko.el.classList.contains('gone')) { const b = ko.el.getBoundingClientRect(), i = KEEPS.indexOf(ko.def), top = ko.def.foot - KEEP_TOP[i]; boxes.push(new DOMRect(b.left + b.width * 0.41, b.top + b.height * top, b.width * 0.18, b.height * (KEEP_TOP[i] - KEEP_NECK[i]))); } // no plaque over the Keep's rings
    const phone = W0 <= 480;
    // a small place's name keeps off its big neighbours' walls
    const bodies = [...spr.values()].filter(o => o.def && o.def !== WELL && o.key !== 'keep' && !o.el.classList.contains('gone')).map(o => { const b = o.el.getBoundingClientRect(); return { key: o.key, box: new DOMRect(b.left + b.width * 0.3, b.top + b.height * 0.3, b.width * 0.4, b.height * 0.5) }; });
    const rows = [...labels.values()].filter(el => !el.classList.contains('off') && !el.querySelector('.tapq:not(.has-take)')).sort((a, b) => rank(b) - rank(a) || +b.dataset.y! - +a.dataset.y!);
    for (const el of labels.values()) el.classList.remove('hid', 'mini', 'sm', 'two', 'bare');
    const place = (el: HTMLElement): boolean => {
      const parts = [...el.querySelectorAll<HTMLElement>(':scope > .tb > .plaque, :scope > .tb > .lockpin, :scope > .tb > .npcpin, :scope > .tb > .btag')].map(e => e.getBoundingClientRect());
      if (!parts.length) return true;
      const l0 = Math.min(...parts.map(r => r.left)), r0 = Math.max(...parts.map(r => r.right)), t = Math.min(...parts.map(r => r.top)), b = Math.max(...parts.map(r => r.bottom));
      const dx = Math.max(0, cv.left + 8 - l0) - Math.max(0, r0 - (cv.right - 8));
      const boxAt = (ox: number, oy: number) => new DOMRect(l0 + dx + ox, t + oy, r0 - l0, b - t);
      const free = (bx: DOMRect) => !boxes.some(o => hit(bx, o, -4)) && !((SMALL.has(el.dataset.pick!) || (phone && MINOR.has(el.dataset.pick!))) && bodies.some(o => o.key !== el.dataset.pick && hit(bx, o.box, 0))) && !blockers.some(o => hit(bx, o, 0));
      const cands: P[] = [[0, 0], [0, 7], [0, -9], [-14, 0], [14, 0], [-26, 0], [26, 0], [-14, 8], [14, 8], [-26, 8], [26, 8], [0, 14]]; // a label never leaves its own building
      const fitc = cands.find(([ox, oy]) => l0 + dx + ox >= cv.left + 2 && r0 + dx + ox <= cv.right - 2 && free(boxAt(ox, oy)));
      if (!fitc) return false;
      if (dx || fitc[0] || fitc[1]) el.style.transform = `translate3d(${+el.dataset.x! + Math.round(dx + fitc[0])}px,${+el.dataset.y! + fitc[1]}px,0)`;
      boxes.push(boxAt(...fitc)); return true;
    };
    // no room for the name: on phones a smaller name, then the same on two lines, then without its level; last the level chip alone, on the same spot (the sheet names it on tap).
    // on a full island the small places start from the smaller name, unless they ask for something or the player zooms in
    const tight = phone && landNow() > 0 && zoom < 1.25;
    for (const el of rows) {
      const small = tight && SMALL.has(el.dataset.pick!) && !el.querySelector('.plaque small, .has-take');
      const tries = [...(small ? [] : ['']), ...(phone ? ['sm', 'sm two', 'sm two bare'] : []), 'mini', 'hid'];
      for (const c of tries) { el.classList.remove('sm', 'two', 'bare', 'mini'); if (c) el.classList.add(...c.split(' ')); if (c === 'hid' || ((c !== 'mini' || el.querySelector('.plaque i, .plaque small')) && place(el))) break; }
    }
  }

  // ---------- loop: only while something moves ----------
  let raf = 0, alive = true, last = 0, lastP = 0, lastT = 0;
  const t0 = performance.now();
  function kick() { if (!raf && alive) raf = requestAnimationFrame(tick); }
  function tick(now: number) {
    raf = 0;
    if (!alive || !hostEl?.isConnected || document.hidden) { lastT = 0; return; }
    if (labelsDirty) syncLabels();
    // the light breathes at ~30 fps; under reduced motion it is drawn once and holds still
    if (glow && (now - last > 33 || last === 0)) { last = now; glow.render(rd() ? 0 : (now - t0) / 1000); }
    if (lastT) { gap += (Math.min(100, now - lastT) - gap) * 0.12; lite = gap > (lite === 2 ? 41 : 50) ? 2 : gap > (lite ? 22 : 26) ? 1 : 0; } // a 30 or 50 Hz screen settles below these again after a stall
    slow = lite === 2 && lastT && !rd() && !document.querySelector('.modal') ? slow + Math.min(100, now - lastT) : 0; if (slow > 4000 && asked === null) shed();
    lastT = now;
    // a device that keeps up draws the main places on every frame, the rest on every second; once it falls behind it stays at 30 for this visit
    if (rich) { behind = gap > 20.5 ? behind + 1 : Math.max(0, behind - 1); if (behind > 45) rich = false; }
    if (now - lastP > (lite === 2 ? 62 : rich ? 14 : 31) || lastP === 0) { lastP = now; drawPlazas((now - t0) / 1000); }
    if (!rd() || labelsDirty) raf = requestAnimationFrame(tick);
  }
  const onVis = () => { lastT = 0; if (!document.hidden) kick(); };
  document.addEventListener('visibilitychange', onVis);

  // ---------- input: drag pans, wheel and pinch zoom, tap picks, long press moves ----------
  const ptrs = new Map<number, { x: number; y: number }>();
  let moved = 0, down = { x: 0, y: 0 }, pinch0 = 0, zoom0 = 1, holdT = 0, held = false;
  const rect = () => stage.getBoundingClientRect();
  const toPaint = (cx: number, cy: number): P => { const r = rect(); return [(cx - r.left - tx) / (look.iw * s), (cy - r.top - ty) / (look.ih * s)]; };
  function zoomAt(z: number, cx: number, cy: number) {
    const r = rect(), nz = Math.max(1, Math.min(1.9, z)); if (nz === zoom) return;
    const [u, v] = toPaint(cx, cy); zoom = nz; panned = true; fit();
    tx = cx - r.left - u * look.iw * s; ty = cy - r.top - v * look.ih * s; layout(); clamp();
  }
  /** the plot under a point: a building's art first (front ones win), then the nearest plot or pad */
  function pickAt(cx: number, cy: number): string | null {
    // a live plaza answers on its disc and its kiln, not on the empty corners of its picture
    const solid = (e: HTMLImageElement) => {
      const d = spr.get(e.dataset.key!)?.def; if (!d) return true;
      const b = e.getBoundingClientRect(), u = (cx - b.left) / b.width - 0.5, v = (cy - b.top) / b.height - d.foot;
      if (e.dataset.key === 'keep') { const i = KEEPS.indexOf(d); return v < 0.16 && v > -KEEP_TOP[i] && Math.abs(u) < (v > -KEEP_NECK[i] ? 0.17 : 0.09); } // the citadel; the arena round it answers below
      return (u / 0.44) ** 2 + (v / 0.27) ** 2 < 1 || (Math.abs(u) < (d.body?.[0] ?? 0.24) && v < 0 && v > -(d.body?.[1] ?? 0.55));
    };
    const el = document.elementsFromPoint(cx, cy).find(e => e instanceof HTMLImageElement && e.classList.contains('t2b') && !e.classList.contains('gone') && solid(e)) as HTMLImageElement | undefined;
    if (el?.dataset.key) return el.dataset.key;
    const p = toPaint(cx, cy), rx = look.rx, ry = rx * look.iw / look.ih * look.flat;
    if (((p[0] - look.keep[0]) / look.keepR) ** 2 + ((p[1] - look.keep[1]) / (look.keepR * look.iw / look.ih * 0.6)) ** 2 < 1) return 'keep';
    let best: string | null = null, bd = 1.15;
    for (const [k, f] of at) { if (k === 'keep') continue; const d = Math.hypot((p[0] - f[0]) / rx, (p[1] - f[1]) / ry); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  stage.addEventListener('pointerdown', e => {
    if (pro?.grab(e)) return;
    stage.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) { moved = 0; down = { x: e.clientX, y: e.clientY }; held = false;
      clearTimeout(holdT); if (!mv && opts.onHold) holdT = window.setTimeout(() => { const k = pickAt(down.x, down.y); if (k && moved < 8 && k !== 'keep') { held = true; opts.onHold!(k); } }, 520); }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = zoom; clearTimeout(holdT); }
  });
  stage.addEventListener('pointermove', e => {
    if (pro?.drag(e)) return;
    const p = ptrs.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') { const k = mv ? null : pickAt(e.clientX, e.clientY); stage.style.cursor = k ? 'pointer' : ''; hover(k); } return; }
    if (ptrs.size === 1) {
      moved = Math.max(moved, Math.hypot(e.clientX - down.x, e.clientY - down.y));
      if (moved > 6) { clearTimeout(holdT); panned = true; tx += e.clientX - p.x; ty += e.clientY - p.y; clamp(); }
    } else if (ptrs.size === 2) {
      p.x = e.clientX; p.y = e.clientY; const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch0 > 0) zoomAt(zoom0 * d / pinch0, (a.x + b.x) / 2, (a.y + b.y) / 2); return;
    }
    p.x = e.clientX; p.y = e.clientY;
  });
  const up = (e: PointerEvent) => {
    pro?.drop();
    if (!ptrs.delete(e.pointerId)) return;
    clearTimeout(holdT);
    if (ptrs.size === 0 && moved <= 6 && e.type === 'pointerup' && !held) {
      if (mv) { mvPick(e.clientX, e.clientY); return; }
      const k = pickAt(e.clientX, e.clientY); if (k) tap(k);
    }
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('pointerleave', () => hover(null));
  stage.addEventListener('wheel', e => { e.preventDefault(); zoomAt(zoom * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
  let hovered: string | null = null;
  function hover(k: string | null) { if (k === hovered) return; spr.get(hovered ?? '')?.el.classList.remove('hov'); hovered = k; spr.get(k ?? '')?.el.classList.add('hov'); }
  function tap(key: string) {
    const o = spr.get(key);
    if (o && !rd()) { o.el.classList.remove('tapd'); void o.el.offsetWidth; o.el.classList.add('tapd'); }
    opts.onPick(key);
  }

  // ---------- move: tap a plot (a taken one swaps) ----------
  let mv: { key: string; from: string; to: string; cb: (ok: boolean) => void; kind: PlotKind } | null = null;
  function showTargets() {
    if (!mv) { marks.innerHTML = ''; return; }
    const { kind, to, from } = mv, occ = new Map([...slotOf].map(([k, v]) => [v, k]));
    const ids = kind === 'tap' ? openPads().map(i => `p${i}`) : Array.from({ length: openSlots() }, (_, i) => `s${i}`);
    marks.innerHTML = ids.map(id => { const [x, y] = id[0] === 's' ? look.slots[+id.slice(1)] : look.pads[+id.slice(1)], o = occ.get(id);
      const cls = id === to ? 'on' : id === from ? 'from' : o && kind === 'tap' ? 'full' : o ? 'swap' : 'free';
      return `<i class="t2mk ${cls}${id[0] === 'p' ? ' pad' : ''}" style="--x:${x};--y:${y}"></i>`; }).join('');
  }
  function mvPick(cx: number, cy: number) {
    if (!mv) return;
    const p = toPaint(cx, cy), list = mv.kind === 'tap' ? openPads().map(i => [`p${i}`, look.pads[i]] as const) : look.slots.slice(0, openSlots()).map((q, i) => [`s${i}`, q] as const);
    let best = '', bd = 1.4;
    for (const [id, q] of list) { const d = Math.hypot((p[0] - q[0]) / look.rx, (p[1] - q[1]) / (look.rx * look.iw / look.ih * look.flat)); if (d < bd) { bd = d; best = id; } }
    if (!best) return;
    const occ = [...slotOf].find(([, v]) => v === best)?.[0];
    const ok = best !== mv.from && !(mv.kind === 'tap' && occ);
    mv.to = best; mv.cb(ok); showTargets();
    // the ghost: the building slides to the plot it would take
    // a taken plot shows the swap: its building steps over to the plot the moved one leaves
    const posOf = (id: string): P => id[0] === 's' ? look.slots[+id.slice(1)] : look.pads[+id.slice(1)];
    for (const x of spr.values()) { const f = at.get(x.key); if (f) x.foot = f; }
    const o = spr.get(mv.key); if (o) o.foot = posOf(best);
    if (occ && occ !== mv.key && mv.kind !== 'tap') { const q = spr.get(occ); if (q) q.foot = posOf(mv.from); }
    layout();
  }
  const codeOf = (id: string): Spot2 => [id[0] === 's' ? SLOT + +id.slice(1) : PAD + +id.slice(1), 0];

  // ---------- prologue: the old road, the seam, the crossing, the far land drifting off ----------
  let pro: { grab(e: PointerEvent): boolean; drag(e: PointerEvent): boolean; drop(): void } | null = null;

  const wait = (ms: number) => new Promise<void>(r => setTimeout(r, rd() ? 0 : ms));
  const api: Town = {
    attach(host) {
      if (hostEl !== host) {
        hostEl = host; host.prepend(stage); host.classList.add('t2d-on');
        host.addEventListener('focusin', e => {
          const el = (e.target as HTMLElement).closest<HTMLElement>('[data-pick]'), f = el && at.get(el.dataset.pick!);
          if (!f) return; hover(el!.dataset.pick!); const [x, y] = px(f);
          if (x + tx < 40 || x + tx > W0 - 40 || y + ty < 80 || y + ty > H0 - 140) aim(f);
        });
        host.addEventListener('click', e => { const k = (e.target as HTMLElement).closest?.('button') && (e.target as HTMLElement).closest<HTMLElement>('.t3l[data-pick]')?.dataset.pick; if (k && !rd()) { touched = { key: k, at: performance.now() }; kick(); } }, true);
        // a drag that begins on a name plate moves the map too, and does not count as a press
        host.addEventListener('pointerdown', e => {
          if (mv || pro || !e.isPrimary || !(e.target as HTMLElement).closest?.('.t3l')) return;
          let x = e.clientX, y = e.clientY, far = false; const x0 = x, y0 = y;
          const move = (m: PointerEvent) => { if (m.pointerId !== e.pointerId) return; far ||= Math.hypot(m.clientX - x0, m.clientY - y0) > 8; if (!far) return; panned = true; tx += m.clientX - x; ty += m.clientY - y; x = m.clientX; y = m.clientY; clamp(); };
          const end = (u: PointerEvent) => { if (u.pointerId !== e.pointerId) return; for (const n of ['pointerup', 'pointercancel'] as const) window.removeEventListener(n, end); window.removeEventListener('pointermove', move);
            if (far) { const stop = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; window.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', stop, true), 60); } };
          window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
        });
        host.addEventListener('focusout', () => hover(null));
        ro.disconnect(); ro.observe(host);
      }
      labels = new Map([...host.querySelectorAll<HTMLElement>('[data-pick]')].map(el => [el.dataset.pick!, el]));
      resize(); host.classList.add('ready'); labelsDirty = true; kick();
    },
    update(list) {
      const had = new Set(lastPlots.map(p => p.key));
      const land0 = landNow(); lastPlots = list; draw(); if (landNow() !== land0) { fit(); layout(); }
      // new land: the camera eases to it while the mist lifts off its pads
      const grew = list.filter(p => p.fresh && !had.has(p.key) && had.size);
      if (grew.length) { docking = landNow() - 1; draw(); setTimeout(() => { docking = -1; labelsDirty = true; kick(); }, 1900); const f = at.get(grew[0].key); if (f) { if (!rd()) world.classList.add('ease'); aim(f); setTimeout(() => world.classList.remove('ease'), 900); for (const g of grew) spr.get(g.key)?.el.classList.add('rise'); } }
      else if (had.size && landNow() > land0 && landNow() === 3) { docking = 2; draw(); setTimeout(() => { docking = -1; draw(); kick(); }, 1900); const f = at.get('land') ?? look.pads[ISLE_PADS]; if (!rd()) world.classList.add('ease'); aim(f); setTimeout(() => world.classList.remove('ease'), 900); }
      kick();
    },
    levelUp(key, stageUp) {
      const o = spr.get(key), f = at.get(key); if (!f) return;
      if (o && !rd()) { o.el.classList.remove('t2land'); void o.el.offsetWidth; o.el.classList.add('t2land'); setTimeout(() => o.el.classList.remove('t2land'), 900); }
      const ring = document.createElement('i'); ring.className = `t2ring${stageUp ? ' big' : ''}`; ring.style.setProperty('--x', String(f[0])); ring.style.setProperty('--y', String(f[1]));
      marks.appendChild(ring); setTimeout(() => ring.remove(), rd() ? 500 : 1100);
      glow?.flash(f, stageUp ? 0xffd15c : 0x2bd4c8); if (!rd()) touched = { key, at: performance.now() + 500 }; kick(); // it settles, then shows what it does
    },
    setLayout(pos, st) { custom = pos ? { ...pos } : null; shard = st; if (lastPlots.length) draw(); },
    /** the mist lifts off the newest pad on the island, with the camera on it */
    showPad() {
      const i = Math.min(ISLE_PADS, 2 + shard) - 1, f = look.pads[i]; if (!f) return; cleared = i; draw();
      if (!rd()) world.classList.add('ease'); if (zoom > 1 || panned) aim(f); setTimeout(() => world.classList.remove('ease'), 900); setTimeout(() => { cleared = -1; }, 2600); glow?.flash(f, 0x3fe6ff);
    },
    freeSpot(key) {
      const isTap = key.startsWith('tap'), taken = new Set(slotOf.values());
      if (isTap) { const i = openPads().find(q => !taken.has(`p${q}`)); return i === undefined ? null : codeOf(`p${i}`); }
      for (let i = 0; i < openSlots(); i++) if (!taken.has(`s${i}`)) return codeOf(`s${i}`);
      return null;
    },
    beginMove(key, cb) {
      const p = lastPlots.find(x => x.key === key), from = slotOf.get(key);
      if (!p || !from || p.kind === 'big' || p.kind === 'npc') return false;
      mv = { key, from, to: from, cb, kind: kindOf(p) }; hostEl?.classList.add('t3-moving', 't2-moving');
      spr.get(key)?.el.classList.add('lift'); showTargets(); cb(false); aim(at.get(key)!);
      return true;
    },
    endMove(commit) {
      const m = mv; mv = null; hostEl?.classList.remove('t3-moving', 't2-moving'); marks.innerHTML = '';
      if (!m) return null;
      spr.get(m.key)?.el.classList.remove('lift');
      if (!commit || m.to === m.from || (m.kind === 'tap' && [...slotOf.values()].includes(m.to) && [...slotOf].find(([, v]) => v === m.to)![0] !== m.key)) { draw(); return null; }
      const other = [...slotOf].find(([k, v]) => v === m.to && k !== m.key)?.[0];
      custom = { ...(custom ?? {}) };
      // every building keeps its plot from now on, so a swap holds after a reload
      for (const [k, v] of slotOf) custom[k] = codeOf(v);
      custom[m.key] = codeOf(m.to); if (other) custom[other] = codeOf(m.from);
      draw();
      return codeOf(m.to);
    },
    layoutNow() { const o: Record<string, Spot2> = {}; for (const [k, v] of slotOf) o[k] = codeOf(v); return o; },
    fixed(key) { return key === 'keep' || key === 'plot'; },
    moveSay: 'Tap a plot. A taken one swaps.',
    prologue(heroArt) {
      const savedZoom = zoom;
      const hero = document.createElement('img'); hero.className = 't2-hero'; hero.alt = ''; hero.src = heroArt; hero.draggable = false;
      const far = document.createElement('div'); far.className = 't2-far';
      const seam = document.createElement('i'); seam.className = 't2-seam';
      world.append(far, seam, hero);
      const r = look.rift, seamY = r[1] + 0.07 * (look.iw / look.ih < 1 ? 0.6 : 1);
      seam.style.setProperty('--x', String(r[0])); seam.style.setProperty('--y', String(seamY));
      far.style.setProperty('--y', String(seamY));
      let hp: P = [r[0] - 0.03, r[1] - 0.02];
      const place = () => { const [x, y] = px(hp); hero.style.left = `${x}px`; hero.style.top = `${y}px`; hero.style.height = `${plotW() * 0.62}px`; };
      let crossRes: (() => void) | null = null, dragging = false;
      pro = {
        grab(e) { if (!crossRes) return false; const [x, y] = px(hp), q = toPaint(e.clientX, e.clientY), [qx, qy] = px(q); if (Math.hypot(qx - x, qy - (y - plotW() * 0.3)) > plotW() * 0.6) return false; dragging = true; stage.setPointerCapture(e.pointerId); return true; },
        drag(e) { if (!dragging) return false; const q = toPaint(e.clientX, e.clientY); hp = [Math.max(0.05, Math.min(0.95, q[0])), Math.max(0.03, Math.min(0.95, q[1] + 0.03))]; place();
          if (hp[1] > seamY + 0.05 && crossRes) { const res = crossRes; crossRes = null; dragging = false; res(); } return true; },
        drop() { dragging = false; },
      };
      return {
        async open() { hostEl?.classList.add('t2-pro'); zoom = 1.45; fit(); layout(); aim([r[0] - 0.05, r[1] + 0.12]); place(); await wait(300); hero.classList.add('in'); await wait(900); },
        async crack() { seam.classList.add('open'); if (glow) { const g = glow; const t1 = performance.now(); const step = () => { const k = Math.min(1, (performance.now() - t1) / 1400); g.boost.v = k; g.render((performance.now() - t0) / 1000); if (k < 1) requestAnimationFrame(step); }; step(); }
          if (!rd()) { world.classList.add('shake'); setTimeout(() => world.classList.remove('shake'), 700); } await wait(1400); },
        cross(hint) {
          return new Promise<void>(res => {
            crossRes = res;
            const show = () => { if (!crossRes || !hostEl) { hint(-1, -1); return; } const [x, y] = px(hp), [, sy] = px([0, seamY + 0.06]); hint(x + tx, (y + ty - plotW() * 0.2 + sy + ty) / 2); requestAnimationFrame(show); };
            show();
          });
        },
        async tear() {
          hero.classList.add('safe'); hp = [r[0] - 0.06, seamY + 0.10]; place();
          far.classList.add('away'); seam.classList.add('close'); await wait(2200);
        },
        close() {
          pro = null; hero.remove(); far.remove(); seam.remove(); if (glow) glow.boost.v = 0;
          hostEl?.classList.remove('t2-pro'); zoom = savedZoom; fit(); layout(); aim(look.keep); kick();
        },
      } as Prologue;
    },
    solo(key) {
      soloKey = key;
      if (key) { for (const o of spr.values()) { o.el.classList.toggle('gone', o.key !== key); o.scaf?.classList.toggle('gone', o.key !== key); } return; }
      [...spr.values()].sort((a, b) => a.foot[1] - b.foot[1]).forEach((o, i) => {
        o.scaf?.classList.remove('gone'); if (rd()) { o.el.classList.remove('gone'); return; }
        setTimeout(() => { o.el.classList.remove('gone'); o.el.classList.add('t2land'); setTimeout(() => o.el.classList.remove('t2land'), 900); }, 200 + i * 140);
      });
    },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis);
      glow?.dispose(); glow = null; for (const o of spr.values()) unlive(o); barges = []; folk = []; stage.remove(); hostEl?.classList.remove('t2d-on'); hostEl = null; spr.clear(); labels.clear();
    },
  };
  const ro = new ResizeObserver(() => resize());
  function resize() {
    if (!hostEl) return;
    const w = hostEl.clientWidth || 1, h = hostEl.clientHeight || 1, sizeChanged = w !== W0 || h !== H0;
    W0 = w; H0 = h;
    const changed = pickLook();
    if (changed && lastPlots.length) draw();
    fit(); layout(); glow?.resize();
    if (!aimed || changed || (sizeChanged && !panned)) { aimed = true; aim([(look.box[0] + look.box[2]) / 2, (look.box[1] + look.box[3]) / 2]); }
    kick();
  }
  (window as unknown as { __town2d?: unknown }).__town2d = { view: () => ({ zoom, tx, ty, s, look: lookName }), at: () => Object.fromEntries(at) };
  return api;
}
