// v43: four ores of one rarity melt into one of the next, same element. The Keep asks for a Mythic ore of ONE element from
// level 7; by luck alone that could hold a guild for a week (art-src/balance/sim.mjs), so spare ore now always helps.
import { ELEMENTS, oreName, RARITY, RARITY_COLOR, type El, type Rarity } from './data';
import { cx } from './econ';

export const MELT = 4;
const have = (el: El, r: number) => cx().S().mats[`${el}:${r}`] ?? 0;
/** How many ores of exactly this rarity the guild could hold after melting everything below it. */
const reach = (el: El, r: number): number => have(el, r) + (r ? Math.floor(reach(el, r - 1) / MELT) : 0);
export interface Melt { el: El; r: Rarity; n: number; uses: [Rarity, number][] }
/** The melt that brings `need` ores of rarity `r` or better, or null when nothing is short or the lower ore is not enough. */
export function meltFor(el: El, r: Rarity, need: number): Melt | null {
  const n = need - cx().oreHave(el, r); if (n <= 0 || !r || Math.floor(reach(el, r - 1) / MELT) < n) return null;
  const uses: [Rarity, number][] = [];
  for (let x = r - 1, want = n * MELT; x >= 0 && want > 0; x--) { const t = Math.min(want, have(el, x)); if (t) uses.push([x as Rarity, t]); want = (want - t) * MELT; }
  return { el, r, n, uses };
}
/** Melts it. False, and nothing taken, when the ore is not there any more. */
export function melt(m: Melt): boolean {
  const S = cx().S(); if (m.uses.some(([x, n]) => have(m.el, x) < n)) return false;
  for (const [x, n] of m.uses) { const k = `${m.el}:${x}`; S.mats[k] -= n; if (!S.mats[k]) delete S.mats[k]; }
  cx().addMat(m.el, m.r, m.n); cx().save(); return true;
}
export const meltText = (m: Melt) => `${m.uses.map(([x, n]) => `${n} ${RARITY[x]}`).join(' and ')} ${ELEMENTS[m.el].name.toLowerCase()}`;
/** One row: what goes into the crucible and what comes out. The button is the sheet's main one (meltBtn). */
export const meltHTML = (m: Melt) => `<div class="mlt"><span class="mlt-a">${m.uses.map(([x, n]) => `<span class="mlt-o" style="--q:${RARITY_COLOR[x]}">${cx().matImg(m.el)}<b>${n}</b></span>`).join('')}</span><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="mlt-a"><span class="mlt-o" style="--q:${RARITY_COLOR[m.r]}">${cx().matImg(m.el)}<b>${m.n}</b></span></span></div>`;
export const meltBtn = (m: Melt) => `<button class="btn primary big" data-melt aria-label="Melt ${meltText(m)} ore into ${m.n} ${RARITY[m.r]}">Melt into ${oreName(m.r, m.el)}</button>`;
