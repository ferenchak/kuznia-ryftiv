// v53: the sheet that tells how a seal is read. The sign itself is drawn in sealsvg.ts.
import { G } from './ctx';
import { sheet, closeBtn } from './grid';
import { sealSVG, signPath } from './sealsvg';
export { blankSeal, sealSVG, signPath, strokes } from './sealsvg';

/** How the sign is read, shown for one number. */
export function sealSheet(t: number, n: number) {
  const parts = [[Math.floor(n / 1000) * 1000, 'thousands, bottom left'], [Math.floor(n / 100) % 10 * 100, 'hundreds, bottom right'], [Math.floor(n / 10) % 10 * 10, 'tens, top left'], [n % 10, 'units, top right']].filter(([v]) => v) as [number, string][];
  const sign = (v: number, s: number) => `<svg width="${s}" height="${s}" viewBox="8 6 32 36" aria-hidden="true"><path d="${signPath(n)}" fill="none" stroke="#ffffff2e" stroke-width="2.4" stroke-linecap="square"/><path d="${signPath(v)}" fill="none" stroke="#ffc247" stroke-width="2.6" stroke-linecap="square"/></svg>`;
  sheet('seal', () => `${closeBtn()}<div class="sh16-body seal-sh"><h2>How to read a seal</h2><div class="seal-big">${sealSVG(t, n, 132)}<b>${n.toLocaleString('en')}</b></div>
    <p class="sh16-line">Every number is one sign: a staff with a mark at each corner. The notches on the rim are the rarity.</p>
    <ul>${parts.map(([v, w]) => `<li>${sign(v, 54)}<span><b>${v.toLocaleString('en')}</b>${w}</span></li>`).join('')}</ul></div>`, m => { G.bindArt(m); });
}
