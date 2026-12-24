// v53: the seal, a hero's number as one sign. Monks of the thirteenth century wrote any number up to 9,999 as a single
// sign: a staff with four corners, units top right, tens top left, hundreds bottom right, thousands bottom left. Every
// number inside a rarity has its own. The notches on the rim say the rarity, one for Common to five for Legendary.
import { TIER_COLOR } from './data';
import { hidOf } from '../shared/places.mjs';
import { lookOf } from './cast';
import { METALS } from './castpaint';
import { G } from './ctx';
import { sheet, closeBtn } from './grid';

type Seg = [number, number, number, number];
const A: Seg = [0, 0, 1, 0], B: Seg = [0, 1, 1, 1], C: Seg = [0, 0, 1, 1], D: Seg = [0, 1, 1, 0], E: Seg = [1, 0, 1, 1];
const DIGIT: Seg[][] = [[], [A], [B], [C], [D], [A, D], [E], [A, E], [B, E], [A, B, E]];
const TOP = 10.5, FOOT = 37.5, ARM = 9.5, STEP = 9;
/** The lines of the sign on a 48 by 48 field, the staff first. */
export function strokes(n: number): Seg[] {
  const out: Seg[] = [[24, TOP, 24, FOOT]], d = [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100) % 10, Math.floor(n / 1000) % 10];
  d.forEach((q, i) => { const sx = i % 2 ? -1 : 1, low = i > 1; for (const [x1, y1, x2, y2] of DIGIT[q]) { const X = (x: number) => 24 + sx * x * ARM, Y = (y: number) => low ? FOOT - y * STEP : TOP + y * STEP; out.push([X(x1), Y(y1), X(x2), Y(y2)]); } });
  return out;
}
export const signPath = (n: number) => strokes(n).map(([a, b, c, d]) => `M${a} ${b}L${c} ${d}`).join('');
const notches = (t: number) => Array.from({ length: t + 1 }, (_, i) => { const a = Math.PI / 2 + (t / 2 - i) * 0.29, c = Math.cos(a), s = Math.sin(a); return `M${(24 + c * 19.4).toFixed(2)} ${(24 + s * 19.4).toFixed(2)}L${(24 + c * 22.6).toFixed(2)} ${(24 + s * 22.6).toFixed(2)}`; }).join('');
/** An SVG string, square, drawn in currentColor. */
export const sealSVG = (t: number, n: number, size = 48) => {
  const rim = METALS[lookOf(t, n, hidOf(t, n)).metal].rim, p = signPath(n), w = size < 34 ? 3.1 : 2.5;
  return `<svg class="seal53" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true" data-seal="${t}-${n}"><circle cx="24" cy="24" r="22.4" fill="#0b0d14"/><circle cx="24" cy="24" r="21" fill="none" stroke="${rim}" stroke-width="2.6"/><path d="${notches(t)}" stroke="#0b0d14" stroke-width="5"/><path d="${notches(t)}" stroke="${TIER_COLOR[t]}" stroke-width="3"/><path d="${p}" transform="translate(0 1)" fill="none" stroke="#000" stroke-width="${w + 0.6}" stroke-linecap="square"/><path d="${p}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="square" stroke-linejoin="miter"/></svg>`;
};
/** The empty round of a hero who has no number. */
export const blankSeal = (size = 48) => `<svg class="seal53" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21.4" fill="#0b0d14" stroke="#8b8792" stroke-width="1.6"/></svg>`;

/** How the sign is read, shown for one number. */
export function sealSheet(t: number, n: number) {
  const parts = [[Math.floor(n / 1000) * 1000, 'thousands, bottom left'], [Math.floor(n / 100) % 10 * 100, 'hundreds, bottom right'], [Math.floor(n / 10) % 10 * 10, 'tens, top left'], [n % 10, 'units, top right']].filter(([v]) => v) as [number, string][];
  const sign = (v: number, s: number) => `<svg width="${s}" height="${s}" viewBox="8 6 32 36" aria-hidden="true"><path d="${signPath(n)}" fill="none" stroke="#ffffff2e" stroke-width="2.4" stroke-linecap="square"/><path d="${signPath(v)}" fill="none" stroke="#ffc247" stroke-width="2.6" stroke-linecap="square"/></svg>`;
  sheet('seal', () => `${closeBtn()}<div class="sh16-body seal-sh"><h2>How to read a seal</h2><div class="seal-big">${sealSVG(t, n, 132)}<b>${n.toLocaleString('en')}</b></div>
    <p class="sh16-line">Every number is one sign: a staff with a mark at each corner. The notches on the rim are the rarity.</p>
    <ul>${parts.map(([v, w]) => `<li>${sign(v, 54)}<span><b>${v.toLocaleString('en')}</b>${w}</span></li>`).join('')}</ul></div>`, m => { G.bindArt(m); });
}
