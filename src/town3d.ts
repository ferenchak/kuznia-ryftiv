// The Town as one 3D scene, behind ?base=3d until the owner chooses it. It keeps the interface of town2d.ts (towntypes.ts), so main.ts
// has its labels, sheets, saves and handlers unchanged. The scene itself is base3d/scene.ts. How ids map: art-src/base3d/into-the-game.md.
import './v29town.css'; // the names and the shortcuts keep the places they have over the painted Town
import './town3d.css';
import { heroUrl } from './herourl';
import { HEROES } from './data';
import type { Town, TownOpts, TownPlot, Spot2 } from './towntypes';

type P3 = [number, number, number];
interface Lot { i: number; c: [number, number]; z: number; r: number; on: string | null; land: number }
interface Land { i: number; at: [number, number]; r: [number, number]; z: number; heaps: number; left: number; hp?: number; state: 'shut' | 'siege' | 'free' | 'open' }
interface View { x: number; y: number; az: number; el: number; zoom: number }
interface Base {
  lots: Lot[]; lands: Land[]; to: View; now: View; home: View; info: { frame: [number, number]; paint: { aim: P3 } };
  fit(): number; size(): [number, number]; heap(land: number, j: number): P3 | null; next(land: number): number; screen(x: number, y: number, z: number): [number, number];
  call(land: number, j: number): void; enter(land: number): void; land(i: number, state: 'free' | 'open', done?: number): void; gate(i: number): P3; siege(i: number): void; BLOWS: number;
  stand(name: string, lot: number | null, tall?: number): void; rise(name: string, from?: number): void; fly(name: string, from: Lot, to: Lot): void;
  glow(name: string, v: number): void; homeOf(name: string): number; puff(l: Lot, n?: number): void; dispose(): void;
}

/** which building of the scene a place of the game is; the two Rift Taps take new8 and new9 in the order they were built */
const BODY: Record<string, string> = { hall: 'hall', furnace: 'forge', market: 'market', armory: 'new4', shrine: 'new5', workshop: 'new6', beacon: 'new7' };
const TAPS = ['new8', 'new9'];
/** places that are part of the ground: where a finger finds them, how wide, and where the name hangs */
const FIXED: Record<string, { at: P3; r: number; name: P3 }> = {
  keep: { at: [0, 17, 10], r: 5, name: [0, 13.2, 6.6] }, gate: { at: [-10, 14.6, 7.6], r: 3, name: [-10.2, 13, 5.4] },
  vault: { at: [-7.1, -1.5, 5], r: 3.4, name: [-7.1, -3.4, 2.9] }, relics: { at: [-6.6, -9.4, 3.6], r: 3.2, name: [-6.6, -11.2, 1.7] },
  tower: { at: [6.6, -11.4, 5], r: 3, name: [6.6, -13, 1.7] }, sluice: { at: [10, 15.2, 7.4], r: 2.6, name: [10, 13.6, 5.2] }, plot: { at: [.6, -6, 2.6], r: 1.6, name: [.6, -6.6, 2] },
};
/** the Keep level that opens each land, the same as LAND in economy; its two yards are the lots with `land` */
const YARD = 3000, BARS = '.hud, .hubq, .hub-rift, .g38-strip, .guide, .dock, .pw-switch';
/** a land's save: a bit for each of eight heaps, and one more for the gate */
const GATE = 256, CLEARED = 255;

export function createTown(opts: TownOpts): Town | null {
  const calm = opts.reduced(), stage = document.createElement('div'); stage.className = 'b3d';
  const wait = document.createElement('p'); wait.className = 'b3-wait'; wait.setAttribute('role', 'status'); wait.textContent = 'Opening the base'; stage.append(wait);
  // far worlds of the Galaxy on both sides of the base; only a wide screen has room for them (town3d.css)
  const far = document.createElement('div'); far.className = 'b3-far'; far.setAttribute('aria-hidden', 'true'); far.innerHTML = '<i></i><i></i><i></i><i></i>'; stage.prepend(far);
  const signs = document.createElement('div'); signs.className = 'b3-signs';
  let undo: (() => void) | null = null, base: Base | null = null, alive = true, host: HTMLElement | null = null, plots: TownPlot[] = [], custom: Record<string, Spot2> = {}, labels = new Map<string, HTMLElement>(), dirty = true, shown = '', stood = false;
  const seat = new Map<string, number>(); // where each key stands: a lot
  let mv: { key: string; from: number; to: number; cb(ok: boolean): void } | null = null, hold: Hold | null = null;
  interface Hold { x: number; y: number; far: boolean; timer: number }

  import('./base3d/scene').then(m => m.makeBase(stage, {
    calm, hero: '.' + heroUrl({ hid: 'hnat', cls: HEROES.find(h => h.id === 'hnat')!.cls }), lost: () => { if (alive) opts.onFail(); }, made: (f: () => void) => { undo = f; }, moved: () => { dirty = true; }, frame: follow,
    told: (v: number) => { wait.style.setProperty('--v', String(v)); },
    broke: (i: number, j: number) => { const w = opts.wild; if (w) w.set(i, (w.get(i) ?? 0) | 1 << j); dirty = true; },
    won: (i: number) => { const w = opts.wild; if (w) w.set(i, (w.get(i) ?? 0) | GATE); dirty = true; },
  }) as unknown as Promise<Base>).then(b => { if (!alive) { b.dispose(); return; } base = b; undo = null; wait.remove(); shown = ''; draw(); }).catch(() => { undo?.(); if (alive) opts.onFail(); });

  const bodyOf = (key: string) => BODY[key] ?? (key.startsWith('tap') ? TAPS[plots.filter(p => p.kind === 'tap').findIndex(p => p.key === key)] : undefined);
  const plotOf = (key: string) => plots.find(p => p.key === key);
  const shut = (l: Lot) => l.land >= 0 && base!.lands[l.land].state !== 'open';
  /** who stands where: saved yards first, then every building's own, then any that is left */
  function sit() {
    seat.clear(); const taken = new Set<number>([3]), rest: string[] = [];
    const movable = plots.filter(p => bodyOf(p.key));
    for (const p of movable) { const n = (custom[p.key]?.[0] ?? 0) - YARD; if (n >= 0 && base!.lots[n] && n !== 3 && !taken.has(n) && !shut(base!.lots[n])) { seat.set(p.key, n); taken.add(n); } else rest.push(p.key); }
    // a building of the wild land waits for its own yard; anything else takes an open one, and what finds none hangs its name on the road (SPARE)
    for (const own of [true, false]) for (const k of rest) if (!seat.has(k)) { const l = own ? base!.lots[base!.homeOf(bodyOf(k)!)] : base!.lots.find(q => !taken.has(q.i) && !shut(q)); if (l && !taken.has(l.i) && (!shut(l) || !k.startsWith('tap'))) { seat.set(k, l.i); taken.add(l.i); } }
  }
  const look3 = () => plots.map(p => [p.key, p.state, seat.get(p.key)].join()).join('|') + base!.lands.map(d => d.state).join();
  function draw() {
    if (!base || !plots.length) return; const lv = plotOf('keep')?.lv ?? 1;
    base.lands.forEach((d, i) => { if (lv < NEED[i] || d.state === 'open') return;
      // the first time this land is reached: a save that already has buildings there cleared it long ago
      const w = opts.wild, lived = () => plots.some(p => (p.state === 'built' || p.state === 'building' || p.state === 'ready') && !p.key.startsWith('tap') && base!.lots[base!.homeOf(bodyOf(p.key) ?? 'keep')]?.land === i);
      let done = w?.get(i); if (done === undefined) w?.set(i, done = lived() ? GATE | CLEARED : 0);
      if (done) base!.land(i, (done & CLEARED) === CLEARED ? 'open' : 'free', done); });      // nothing done yet: the enemy still holds the gate
    sit(); const now = look3(); dirty = true; if (now === shown || mv) return; shown = now;
    const used = new Set<string>(), first = !stood; stood = true;
    for (const p of plots) { const b = bodyOf(p.key), n = seat.get(p.key); if (!b) continue; used.add(b); const up = p.state === 'built' || p.state === 'ready' || p.state === 'building'; const here = up && n !== undefined && !shut(base.lots[n]), was = base.lots.some(l => l.on === b); base.stand(b, here ? n! : null, p.state === 'building' && (p.lv ?? 1) <= 1 ? .45 : 1); if (here && !was && !first) base.rise(b); }
    for (const b of [...Object.values(BODY), ...TAPS]) if (!used.has(b)) base.stand(b, null);
  }

  // ---------- names ----------
  const footOf = (key: string): P3 | null => {
    if (FIXED[key]) return FIXED[key].name; if (key === 'land') { const d = front(); if (!d || d.state !== 'shut' || ours(d)) return null; const a = base!.gate(d.i); return [a[0], a[1] - 4.6, a[2]]; }
    const n = seat.get(key); if (n === undefined) return (bodyOf(key) || key.startsWith('tap')) && !waits(key) ? spare(key) : null; const l = base!.lots[n]; return shut(l) ? null : [l.c[0], l.c[1] - 2.1, l.z + .2];
  };
  /** the land the road leads to now, and whether the Keep already lets us take it */
  const front = () => base!.lands.find(d => d.state !== 'open'), ours = (d: Land) => (plotOf('keep')?.lv ?? 1) >= NEED[d.i];
  /** nothing is built and its own land is not won yet: it is not spoken of until then */
  const waits = (key: string) => { const s = plotOf(key)?.state; return !(s === 'built' || s === 'building' || s === 'ready'); };
  /** built, but no yard is free: its name hangs over the road */
  const spare = (key: string): P3 => { const k = plots.filter(p => (bodyOf(p.key) || p.kind === 'tap') && !seat.has(p.key)).findIndex(p => p.key === key); return [k % 2 ? 1.6 : -1.2, 8 - 2.6 * k, 3.4]; };
  /** where the game's own bars begin under this point; the way on must never hide behind them */
  let bars: DOMRect[] = [];
  const floor = (x: number, H: number) => { const r = stage.getBoundingClientRect(); return Math.min(H, ...bars.filter(b => b.top > r.top + H / 2 && b.left < r.left + x + 90 && b.right > r.left + x - 90).map(b => b.top - r.top)); };
  /** one button to the lower lands and back: on a phone they lie under the game's own buttons */
  const LOW = () => { const d = front() ?? base!.lands[base!.lands.length - 1]; return d.at[1] + (d.state === 'open' ? 3 : 12); }, deep = () => base!.to.y < LOW() + 4 || base!.to.y < -14;
  const more = document.createElement('button'); more.type = 'button'; more.className = 'b3-more'; more.hidden = true; more.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>';
  more.onclick = () => { const b = base!; Object.assign(b.to, { az: 0, x: 0, zoom: 1, y: deep() ? b.home.y : LOW() }); dirty = true; };
  const rank = (e: HTMLElement) => e.querySelector('.has-take, .btag') ? 3 : e.dataset.pick === 'land' ? 2.5 : e.querySelector('.lockpin') ? 0 : e.querySelector('.tapq') ? 1 : 2;
  let lastView = '', fixedAt = 0;
  function follow() {
    if (!base || !host) return; const v = base.now, view = [v.x, v.y, v.az, v.el, v.zoom].map(n => n.toFixed(3)).join(), [W, H] = base.size(), t = performance.now();
    if (view === lastView && !dirty) return; const still = view === lastView || t - fixedAt > 220; lastView = view;
    if (dirty) { if (!mv && plots.length && look3() !== shown) draw(); heaps(); } const put: [HTMLElement, number, number][] = [];
    for (const [key, el] of labels) { const f = mv ? null : footOf(key), q = f && base.screen(...f); el.classList.toggle('off', !q || q[0] < -60 || q[0] > W + 60 || q[1] < 40 || q[1] > H + 60); if (!q) continue; if (key === 'land') q[1] = Math.min(q[1], floor(q[0], H) - 30); el.style.transform = `translate3d(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px,0)`; if (!el.classList.contains('off')) put.push([el, q[0], q[1]]); }
    for (const b of signs.children as unknown as (HTMLElement & { at: P3 })[]) { let [x, y] = base.screen(...b.at); if (b.classList.contains('b3-hit') && x > 0 && x < W) x = Math.max(W < 600 ? 96 : 180, Math.min(W - 96, x)); const gone = !b.classList.contains('b3-hit') && (x < 0 || x > W || y < 0 || y > H); if (b.classList.contains('b3-hit')) y = Math.min(y, floor(x, H) - 34); b.style.visibility = gone ? 'hidden' : ''; b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }
    { const on = !mv && base.lands[0].state === 'open', up = deep(); more.hidden = !on; if (on) { more.classList.toggle('up', up); more.setAttribute('aria-label', up ? 'Back to the Keep' : 'See the lower lands'); const x = Math.min(W - 34, W / 2 + 256); more.style.transform = `translate(${x.toFixed(0)}px,${(floor(x, H) - 38).toFixed(0)}px) translate(-50%,-50%)`; } }
    if (still) { fixedAt = t; dirty = false; apart(put); } else dirty = true;
  }
  /** a name that would lie over another one or over the game's own buttons becomes its level alone, and then goes; the place still answers a tap */
  function apart(put: [HTMLElement, number, number][]) {
    const old = bars.length; bars = [...document.querySelectorAll<HTMLElement>(BARS)].map(e => e.getBoundingClientRect()).filter(r => r.width); if (old !== bars.length) requestAnimationFrame(() => { dirty = true; });
    const taken = [...bars, ...[more, ...signs.children].map(e => e.getBoundingClientRect()).filter(r => r.width)];
    const box0 = stage.getBoundingClientRect(), left = Math.max(0, box0.left), W = Math.min(innerWidth, box0.right) - left;
    for (const [el, x, y] of put.sort((a, b) => rank(b[0]) - rank(a[0]) || b[2] - a[2])) {
      el.classList.remove('hid', 'mini', 'sm'); let done = false;
      for (const c of ['', 'sm', 'mini', 'hid']) {
        if (c) el.classList.add(c); if (c === 'hid') break; const box = [...el.querySelectorAll<HTMLElement>('.plaque, .lockpin, .npcpin, .btag')].map(e => e.getBoundingClientRect()).filter(r => r.width); if (!box.length) { done = true; break; }
        const l = Math.min(...box.map(r => r.left)), r = Math.max(...box.map(q => q.right)), t = Math.min(...box.map(q => q.top)), b = Math.max(...box.map(q => q.bottom)), dx = Math.max(0, left + 6 - l) - Math.max(0, r - (left + W - 6));
        for (const [ox, oy] of [[0, 0], [0, 10], [0, -12], [-16, 0], [16, 0], [0, 22], [0, -26]]) { const q = new DOMRect(l + dx + ox, t + oy, r - l, b - t); if (q.left < left + 2 || q.right > left + W - 2 || taken.some(o => q.left < o.right && q.right > o.left && q.top < o.bottom && q.bottom > o.top)) continue; taken.push(q); if (dx || ox || oy) el.style.transform = `translate3d(${(x + dx + ox).toFixed(1)}px,${(y + oy).toFixed(1)}px,0)`; done = true; break; }
        if (done) break; if (c) el.classList.remove(c);
      }
    }
  }
  const TICK = 'M5 12.500l4.500 4.500L19 7.500', SWAP = 'M4 9h14l-4-4M20 15H6l4 4', HOME = 'M5 12l7-7 7 7M7.500 11v8h9v-8', DOWN = 'M12 4v14M6 12.500l6 6 6-6';
  const HAMMER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 3 21 9l-2.600 3.200-2.600-2.100L7 21l-3.200-2.600 8.800-10.900L10.900 6.200z"/></svg>';
  /** what the wild land and a move ask for: one button on the next heap, one on every yard that can be taken */
  function heaps() {
    const b = base!, want: { at: P3; cls: string; html: string; say: string; run(): void }[] = [];
    if (mv) for (const l of b.lots) { if (l.i === 3 || shut(l)) continue; const other = [...seat].find(([k, n]) => n === l.i && k !== mv!.key)?.[0] && l.on; want.push({ at: [l.c[0], l.c[1] - 1.1, l.z + .2], cls: `b3-yard${l.i === mv.to ? ' on' : l.i === mv.from ? ' from' : other ? ' swap' : ''}`, html: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${l.i === mv.to ? TICK : l.i === mv.from ? HOME : other ? SWAP : DOWN}"/></svg>`, say: l.i === mv.from ? 'Where it stands now' : other ? 'Swap places here' : 'Free yard', run: () => choose(l.i) }); }
    else { const d = front(); if (d && ours(d) && (d.state === 'shut' || d.state === 'siege')) { const a = b.gate(d.i), hit = d.state === 'siege', left = d.hp ?? b.BLOWS; want.push({ at: [a[0], a[1] - (hit ? 3.2 : 4.6), a[2]], cls: `b3-hit first${hit ? ' go' : ''}`, html: hit ? `${HAMMER}<b>Strike</b><span>${b.BLOWS - left}/${b.BLOWS}</span>` : `${HAMMER}<b>Win the gate</b>`, say: hit ? `Strike the gate, ${left} left` : 'Win the gate', run: () => { b.siege(d.i); dirty = true; } }); } }
    if (!mv) for (const d of b.lands) if (d.state === 'free') { const j = b.next(d.i), a = j < 0 ? null : b.heap(d.i, j); if (a) want.push({ at: [a[0], a[1], a[2] + 3.4], cls: 'b3-hit', html: `${HAMMER}<b>Clear land</b><span>${d.heaps - d.left}/${d.heaps}</span>`, say: `Clear the land, ${d.left} heaps left`, run: () => strike(d.i, b.next(d.i)) }); }
    const old = [...signs.children] as HTMLButtonElement[], had = old.findIndex(e => e === document.activeElement);
    want.forEach((w, i) => { const e = old[i] ?? signs.appendChild(document.createElement('button')); e.type = 'button'; if (e.className !== w.cls) e.className = w.cls; if (e.innerHTML !== w.html) e.innerHTML = w.html; e.setAttribute('aria-label', w.say); e.onclick = w.run; (e as unknown as { at: P3 }).at = w.at; });
    old.slice(want.length).forEach(e => e.remove()); if (had >= 0 && want.length) (signs.children[Math.min(had, want.length - 1)] as HTMLElement).focus();
  }
  let there = -1;
  function strike(i: number, j: number) { if (j < 0) return; if (there !== i) { there = i; base!.enter(i); } base!.call(i, j); dirty = true; }

  // ---------- fingers ----------
  const ptr = new Map<number, [number, number]>(); let span = 0;
  const near = (cx: number, cy: number, at: P3) => { const r = stage.getBoundingClientRect(), [x, y] = base!.screen(...at); return Math.hypot(x - cx + r.left, y - cy + r.top); };
  const per = () => { const b = base!; return 2 * b.fit() / b.now.zoom / b.size()[1]; };
  function pickAt(cx: number, cy: number): string | null {
    const b = base!, u = 1 / per(); let best: [number, string] | null = null;
    for (const p of plots) { const f = FIXED[p.key], n = seat.get(p.key), l = f || n === undefined ? null : b.lots[n], free = !f && !l && footOf(p.key); if (!f && !free && (!l || shut(l))) continue; const d = near(cx, cy, f ? f.at : free || [l!.c[0], l!.c[1], l!.z + 1.6]) / ((f ? f.r : free ? 1.2 : 3) * u); if (d < 1 && (!best || d < best[0])) best = [d, p.key]; }
    return best?.[1] ?? null;
  }
  function touch(cx: number, cy: number) {
    const b = base!, u = 1 / per(); if (mv) { const l = b.lots.filter(q => q.i !== 3 && !shut(q)).map(q => [near(cx, cy, [q.c[0], q.c[1], q.z]), q.i]).sort((x, y) => x[0] - y[0])[0]; if (l && l[0] < 3.8 * u) choose(l[1]); return; }
    let hit: [number, number, number] | null = null; for (const d of b.lands) if (d.state === 'free') for (let j = 0; j < d.heaps; j++) { const a = b.heap(d.i, j); if (a) { const q = near(cx, cy, [a[0], a[1], a[2] + .9]); if (q < 2.4 * u && (!hit || q < hit[0])) hit = [q, d.i, j]; } }
    if (hit) { strike(hit[1], hit[2]); return; } const k = pickAt(cx, cy); if (k) { opts.onPick(k); return; }
    const d = front(); if (!d || d.state === 'free') return; const a = b.gate(d.i); if (near(cx, cy, [a[0], a[1], a[2] + 2.4]) < 4 * u) { if (ours(d)) { b.siege(d.i); dirty = true; } else opts.onPick('land'); }
  }
  const pan = (dx: number, dy: number) => { const b = base!, p = per(); b.to.x -= dx * p; b.to.y += dy * p / Math.sin(b.now.el * Math.PI / 180); if (b.to.zoom < 1.1) b.to.az -= dx * .02; };
  stage.addEventListener('pointerdown', e => { if (!base) return; stage.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); span = 0; clearTimeout(hold?.timer);
    hold = ptr.size > 1 ? null : { x: e.clientX, y: e.clientY, far: false, timer: window.setTimeout(() => { const k = !mv && hold && !hold.far && pickAt(hold.x, hold.y); if (k && bodyOf(k)) { hold = null; opts.onHold?.(k); } }, 520) }; });
  stage.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p || !base) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 8) { hold.far = true; clearTimeout(hold.timer); } ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (span) base.to.zoom *= s / span; span = s; } else if (!hold || hold.far) pan(dx, dy); });
  const lift = (e: PointerEvent) => { if (!ptr.delete(e.pointerId)) return; clearTimeout(hold?.timer); if (e.type === 'pointerup' && hold && !hold.far && !ptr.size) touch(e.clientX, e.clientY); hold = null; span = 0; };
  stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift);
  stage.addEventListener('wheel', e => { if (!base) return; e.preventDefault(); if (e.ctrlKey) base.to.zoom *= Math.exp(-e.deltaY * .006); else base.to.y -= e.deltaY * per() / .788; }, { passive: false });
  const look = (at: P3) => { const b = base!, A = b.info.paint.aim; b.to.x = at[0]; b.to.y = at[1] + (at[2] - A[2]) * 1.15; };

  // ---------- moving ----------
  function choose(n: number) { if (!mv) return; mv.to = n; mv.cb(n !== mv.from); dirty = true; }
  const code = (n: number): Spot2 => [YARD + n, 0];

  return {
    attach(h) {
      if (host !== h) { host = h; h.prepend(stage); h.append(signs, more); h.classList.add('b3d-on'); lastView = '';
        h.addEventListener('focusin', e => { const el = (e.target as HTMLElement).closest<HTMLElement>('[data-pick]'), f = el && base && footOf(el.dataset.pick!); if (!f) return; const [x, y] = base!.screen(...f), [W, H] = base!.size(); if (x < 40 || x > W - 40 || y < 80 || y > H - 140) look(f); }); }
      labels = new Map([...h.querySelectorAll<HTMLElement>('[data-pick]')].map(el => [el.dataset.pick!, el])); h.classList.add('ready'); dirty = true;
      for (const ms of [300, 1500]) setTimeout(() => { dirty = true; }, ms); // the names get their final width once their letters and marks are there
    },
    update(list) { plots = list; draw(); },
    levelUp(key) { const b = bodyOf(key), n = seat.get(key); if (!base) return; if (b && n !== undefined) base.rise(b, .55); else if (FIXED[key]) { const a = FIXED[key].at; base.puff({ c: [a[0], a[1]], z: a[2] - 2 } as Lot, 12); } },
    setLayout(pos) { custom = pos ? { ...pos } : {}; draw(); },
    freeSpot(key) { if (!base) return null; const taken = new Set(seat.values()), tap = key.startsWith('tap'); const l = [...base.lots].sort((a, b) => (tap ? b.i - a.i : a.i - b.i)).find(q => q.i !== 3 && !shut(q) && !taken.has(q.i)); return l && !(tap && l.i < 8) ? code(l.i) : tap && plots.filter(p => p.kind === 'tap').length < 10 ? code(99) : null; },
    beginMove(key, cb) { const n = seat.get(key); if (!base || n === undefined || !bodyOf(key)) return false; mv = { key, from: n, to: n, cb }; host?.classList.add('t3-moving'); base.glow(bodyOf(key)!, 1); base.to.zoom = base.home.zoom; Object.assign(base.to, { x: base.home.x, y: base.home.y, az: 0 }); dirty = true; cb(false); return true; },
    endMove(commit) {
      const m = mv; mv = null; host?.classList.remove('t3-moving'); dirty = true; if (!m || !base) return null; base.glow(bodyOf(m.key)!, 0); if (!commit || m.to === m.from) return null;
      const other = [...seat].find(([k, n]) => n === m.to && k !== m.key)?.[0], a = base.lots[m.from], b = base.lots[m.to], body = bodyOf(m.key)!;
      seat.set(m.key, m.to); if (other) seat.set(other, m.from); for (const [k, n] of seat) custom[k] = code(n);
      a.on = other ? bodyOf(other)! : null; b.on = body; base.fly(body, a, b); if (other) base.fly(bodyOf(other)!, b, a);
      shown = look3(); return code(m.to);
    },
    layoutNow() { return Object.fromEntries([...seat].map(([k, n]) => [k, code(n)])); },
    fixed: key => !bodyOf(key),
    moveSay: 'Tap a plot. A taken one swaps.',
    dispose() { alive = false; clearTimeout(hold?.timer); base?.dispose(); base = null; stage.remove(); signs.remove(); more.remove(); host?.classList.remove('b3d-on'); host = null; labels.clear(); },
  };
}
/** Keep levels that open the wild lands */
const NEED = [3, 5, 7];
