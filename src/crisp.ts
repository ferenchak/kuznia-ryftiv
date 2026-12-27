// How sharp the live pictures are drawn. Every 3D layer starts at the screen's own pixels (a plain desktop monitor gets
// 1.5 times its pixels, then scaled down) and steps back only when the device cannot keep up. The step holds until the tab closes, and a new tab on the same day starts from it (v105).
// `?res=2` pins a value, for tests.
const KEY = 'riftforge-res', DAY = () => new Date().toDateString(), STEPS = [1, 0.82, 0.66, 0.5];
const pinned = +(new URLSearchParams(location.search).get('res') ?? 0);
let step = 0, capped = false, before = 0; try { const [day, was, full] = (localStorage.getItem(KEY) ?? '').split('|'); if (day === DAY()) before = +full || 0; step = Math.min(STEPS.length - 1, Math.max(0, +(sessionStorage.getItem(KEY) ?? (day === DAY() ? was : 0)) | 0)); } catch { /* private mode */ }

/** Pixels per CSS pixel for a layer; `cap` keeps the big ones affordable. */
export function crisp(cap = 3): number {
  if (pinned) return pinned;
  const d = devicePixelRatio || 1, want = matchMedia('(pointer: coarse)').matches ? d : Math.max(d, 1.5);
  return Math.max(1, Math.min(cap, want) * STEPS[step]);
}

/** How much of the full sharpness is left on this device, in percent. */
export const sharpness = () => STEPS[step] * 100;

/** Watches real frame times of one running layer and calls `again` once a lower step was chosen. Call it every frame. */
export function paceGuard(again: () => void): () => void {
  let last = 0, n = 0, slow = 0, sum = 0; const t0 = performance.now();
  return () => {
    const now = performance.now(), d = now - last; last = now;
    if (pinned || now - t0 < 2500 || d > 250 || document.hidden) return; // loading, a tab switch
    n++; sum += d; if (d > 24) slow++;
    if (n < 90 && sum < 2500) return; // v105: a slow device is judged by time, not after ninety long frames
    const keep = (to: number) => { step = to; try { sessionStorage.setItem(KEY, String(to)); localStorage.setItem(KEY, `${DAY()}|${to}|${before.toFixed(1)}`); } catch { /* private mode */ } again(); }, avg = sum / n;
    if (!step) before = avg; // kept with the step, so a later tab can still tell a slow device from capped frames
    // still slow at the coarsest step and no quicker than at the finest: the frames are capped (a phone saving power), so sharp costs nothing
    if (slow > n * 0.55 && !capped) { if (step < STEPS.length - 1) keep(Math.min(STEPS.length - 1, step + (avg > 45 ? 2 : 1))); else if (before && avg > before * 0.85) { capped = true; keep(0); } }
    n = slow = sum = 0;
  };
}

/** Gives a 2D canvas drawn in fixed game units (w x h) a backing store as fine as the screen; the drawing code keeps its units. */
export function crispLayer(cv: HTMLCanvasElement, ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const css = cv.getBoundingClientRect().width || w, q = Math.max(1, Math.min(matchMedia('(pointer: coarse)').matches ? 2 : 2.5, css * crisp(3) / w)); // repainted whole every frame, so phones stop at 2
  if (q < 1.05) return;
  cv.width = Math.round(w * q); cv.height = Math.round(h * q);
  const set = ctx.setTransform.bind(ctx) as (a: number, b: number, c: number, d: number, e: number, f: number) => void, get = ctx.getTransform.bind(ctx);
  ctx.setTransform = ((a?: number | DOMMatrix2DInit, b: number = 0, c: number = 0, d: number = 1, e: number = 0, f: number = 0) => {
    if (typeof a === 'number') set(a * q, b * q, c * q, d * q, e * q, f * q);
    else { const m = a ?? {}; set((m.a ?? 1) * q, (m.b ?? 0) * q, (m.c ?? 0) * q, (m.d ?? 1) * q, (m.e ?? 0) * q, (m.f ?? 0) * q); }
  }) as typeof ctx.setTransform;
  ctx.getTransform = () => { const m = get(); return new DOMMatrix([m.a / q, m.b / q, m.c / q, m.d / q, m.e / q, m.f / q]); };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
