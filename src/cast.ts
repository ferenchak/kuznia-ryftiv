// v53: the look a number gives its hero. Ten thousand numbers, forty people: every number is its own casting of that
// person, with its own metal, finish and light (castpaint.ts): the light they carry, or a rim of it on those who carry none. Within one rarity no two castings of a person are the same.
// A casting is painted once, in a worker, and kept as a picture; nothing is painted while a run is on.
import { G } from './ctx';
import type { Hero } from './state';
import { hidOf, numbersOf, SUPPLY } from '../shared/places.mjs';
import { FINISHES, LIGHTS, METALS, paint, type Look } from './castpaint';
import { COMMON_HERO } from './data';

type H = Pick<Hero, 'born' | 'hid'>;
const STEEL = METALS.length - 1, ranks = new Map<string, Map<number, number>>();
const rank = (hid: string, t: number, n: number) => { const k = hid + t; let m = ranks.get(k); if (!m) ranks.set(k, m = new Map(numbersOf(hid, t).map((x, i) => [x, i]))); return m.get(n) ?? n; };
/** The first hundredth of each rarity wears black steel. */
export const isFirst = (t: number, n: number) => n <= Math.max(1, Math.floor(SUPPLY[t] / 100));
/** Which metal, finish (still called cloth) and light a number has. Same number, same look, for ever; neighbours differ in at least two. */
export function lookOf(t: number, n: number, hid = hidOf(t, n) ?? 'bor'): Look {
  let a = 7; for (const c of hid) a = (a * 31 + c.charCodeAt(0)) % 9973;
  const k = ((rank(hid, t, n) * 7 + a + t * 97) % 320 + 320) % 320, metal = k % STEEL, q = Math.floor(k / STEEL), cloth = (q + metal * 3) % FINISHES.length, light = (Math.floor(q / 8) + metal * 5 + cloth * 3) % LIGHTS.length;
  return isFirst(t, n) ? { metal: STEEL, cloth, light } : { metal, cloth, light };
}
/** "Silver, deep colours, ember light" */
export const lookText = (t: number, n: number) => { const l = lookOf(t, n); return `${METALS[l.metal].name}, ${FINISHES[l.cloth].name} colours, ${LIGHTS[l.light].name} light`; };
export const lookCss = (h: Pick<Hero, 'born'>) => { const l = h.born ? lookOf(h.born.t, h.born.n) : { metal: 0, light: 0 }; return { metal: h.born ? METALS[l.metal].rim : '#8b8792', light: LIGHTS[l.light].css }; };

// ---------- the painter ----------
const RE = /\/h\/(f-)?([a-z]+?)(-sm)?\.webp/, done = new Map<string, { url: string; big: boolean }>(), busy = new Map<string, Promise<string>>();
let worker: Worker | null | undefined, seq = 0; const wait = new Map<number, (p: ArrayBuffer) => void>();
function work(): Worker | null {
  if (worker !== undefined) return worker;
  try { worker = new Worker(new URL('./cast.worker.ts', import.meta.url), { type: 'module' }); worker.onmessage = e => { wait.get(e.data.id)?.(e.data.px); wait.delete(e.data.id); }; worker.onerror = () => { worker = null; wait.clear(); }; } catch { worker = null; }
  return worker;
}
async function painted(src: string, look: Look): Promise<HTMLCanvasElement> {
  const m = RE.exec(src)!, hid = m[2], kind = m[1] ? 'face' as const : m[3] ? 'small' as const : 'big' as const;
  const i = new Image(); i.decoding = 'async'; i.src = src; await i.decode(); const W = i.naturalWidth, H = i.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, W, H), w = work();
  if (w) { const copy = d.data.slice().buffer, id = ++seq;
    const px = await Promise.race([new Promise<ArrayBuffer>(ok => { wait.set(id, ok); w.postMessage({ id, px: copy, W, H, hid, look, kind }, [copy]); }), new Promise<null>(ok => setTimeout(() => ok(null), 4000))]);
    if (px) { x.putImageData(new ImageData(new Uint8ClampedArray(px), W, H), 0, 0); return c; } worker = null; }
  paint(d.data, W, H, hid, look, kind); x.putImageData(d, 0, 0); return c;
}
const keyOf = (src: string, l: Look) => `${RE.exec(src)![0]}|${l.metal}${l.cloth}${l.light}`;
const idle = () => new Promise<void>(ok => { const go = () => document.querySelector('.holdrun') ? setTimeout(go, 1500) : 'requestIdleCallback' in window ? requestIdleCallback(() => ok(), { timeout: 250 }) : setTimeout(ok, 16); go(); });
let line: Promise<unknown> = Promise.resolve();
function castUrl(src: string, look: Look): Promise<string> {
  const k = keyOf(src, look), hit = done.get(k); if (hit) { done.delete(k); done.set(k, hit); return Promise.resolve(hit.url); } const b = busy.get(k); if (b) return b;
  // One picture at a time. The big ones have somebody waiting for them, so they do not stand in the line.
  const big = !/-sm|f-/.test(k), job = async () => { if (!big) await idle(); const c = await painted(src, look), blob = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/webp', 0.92)); if (!blob) throw new Error('cast'); const url = URL.createObjectURL(blob); done.set(k, { url, big }); trim(big); return url; };
  const p = big ? job() : line.then(job, job); if (!big) line = p.catch(() => {}); busy.set(k, p); void p.finally(() => busy.delete(k)).catch(() => {}); return p;
}
/** Old pictures go once nobody shows them. */
function trim(big: boolean) { const own = [...done].filter(([, v]) => v.big === big); for (const [k, v] of own.slice(0, Math.max(0, own.length - (big ? 8 : 90)))) { if ([...document.images].some(i => i.src === v.url)) continue; URL.revokeObjectURL(v.url); done.delete(k); } }

/** Paints the hero's own casting into an <img> whose src shows the plain figure until it is ready. */
export function castInto(img: HTMLImageElement, h: Pick<Hero, 'born' | 'hid'>): void {
  img.classList.remove('casting'); // castHTML hides it until now: the early ways out below must leave it in sight
  const src = img.dataset.plain ?? img.getAttribute('src') ?? ''; if (!h.born || !RE.test(src)) return; const look = lookOf(h.born.t, h.born.n);
  img.dataset.plain = src; const hit = done.get(keyOf(src, look)); if (hit) { img.src = hit.url; return; }
  img.classList.add('casting'); const show = () => img.classList.remove('casting'), t = setTimeout(show, 900); // never an empty place: after a moment the plain figure stands in
  castUrl(src, look).then(url => { if (img.dataset.plain !== src) return; img.src = url; return img.decode().catch(() => {}); }).catch(() => {}).finally(() => { clearTimeout(t); show(); });
}
const plain = (h: H & { cls?: Hero['cls'] }, kind: 'big' | 'small' | 'face') => { const id = h.hid ?? (h.cls ? COMMON_HERO[h.cls] : 'bor'); return kind === 'face' ? `/img/v60/h/f-${id}.webp?v=3` : `/img/v60/h/${id}${kind === 'small' ? '-sm' : ''}.webp?v=3`; };
/** An <img> of the hero in its own casting. Call paintCasts() on the place it was put into. */
export function castHTML(h: Hero, kind: 'big' | 'small' | 'face', cls = '', alt = ''): string {
  const src = plain(h, kind), hit = h.born ? done.get(keyOf(src, lookOf(h.born.t, h.born.n))) : undefined, size = kind === 'face' ? ' width="240" height="240"' : '';
  return `<img class="${kind === 'face' ? 'face47 ' : ''}${cls}${h.born && !hit ? ' casting' : ''}" ${kind === 'face' ? '' : 'data-art '}${h.born ? `data-cast="${h.born.t}.${h.born.n}" data-plain="${src}" data-hid="${h.hid ?? ''}"` : ''} src="${hit?.url ?? src}" alt="${alt}"${size} decoding="async" draggable="false">`;
}
const seen = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen!.unobserve(e.target); one(e.target as HTMLImageElement); } }), { rootMargin: '200px' });
const one = (i: HTMLImageElement) => { const [t, n] = i.dataset.cast!.split('.').map(Number); castInto(i, { born: { t: t as Hero['rarity'], n }, hid: i.dataset.hid }); };
/** Starts the painting of every casting inside `root`, once each comes into view. */
export function paintCasts(root: ParentNode) { root.querySelectorAll<HTMLImageElement>('img[data-cast].casting').forEach(i => seen ? seen.observe(i) : one(i)); }
/** Fetches and paints ahead of the moment it is shown. */
export const warmCast = (h: H, kind: 'big' | 'small' = 'big') => { const s = plain(h, kind); return (h.born ? castUrl(s, lookOf(h.born.t, h.born.n)) : Promise.resolve(s)).then(u => { const i = new Image(); i.src = u; return i.decode(); }).catch(() => {}); };
/** The same as a picture to draw on a canvas (plates, share pictures). */
export async function castImage(h: Hero): Promise<HTMLImageElement | HTMLCanvasElement> {
  const src = h.hid || h.cls ? plain(h, 'big') : G.ART(G.heroCut(h, false).replace(/^h-/, 'c-')); if (h.born) try { return await painted(src, lookOf(h.born.t, h.born.n)); } catch { /* the plain figure */ }
  const i = new Image(); i.src = src; await i.decode(); return i;
}
