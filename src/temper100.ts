// v100 (round 33): what late gold and Minisol are for. A Legendary piece can be tempered ten times; each time asks more Minisol and gold and one
// Mythic ore of its element, and adds the same power for good. Nothing is left to chance. The numbers are copied into art-src/balance/sim.mjs and shared/worth.mjs.
import './temper100.css';
import { cx, chips, type EItem } from './econ';
import { glassBalance, spendGlass, premiumSheet } from './premium';
import { ELEMENTS } from './data';
import { itemEl, itemPower } from './upgrades';
import { climb, minisolYes, rise } from './answer69';
import { sfx } from './sound';
import { track } from './analytics';

export const HEAT_MAX = 10, HEAT_POW = 4;
export const heatCost = (next: number) => ({ glass: 40 + 10 * next, gold: 400 * next });
const heatOf = (it: EItem) => it.heat ?? 0;
/** Can this piece be tempered at all, and what stands in the way now. */
export function heatCheck(it: EItem) {
  const S = cx().S(), next = heatOf(it) + 1, c = heatCost(next), el = itemEl(it);
  const why = it.rarity < 3 ? 'Not Legendary' : next > HEAT_MAX ? 'Max' : S.gold < c.gold ? `Needs ${c.gold - S.gold} more gold.` : cx().oreHave(el, 2) < 1 ? `Needs 1 Mythic ${ELEMENTS[el].name}.` : glassBalance() < c.glass ? 'Need Minisol' : '';
  return { next, ...c, el, why, ok: !why };
}
export function temper(it: EItem): boolean {
  const S = cx().S(), c = heatCheck(it); if (!c.ok || !spendGlass(c.glass, 'gear_temper')) return false;
  S.gold -= c.gold; cx().takeOre(c.el, 2, 1); it.heat = c.next; cx().save(); track('gear_tempered', { heat: c.next, glass: c.glass }); return true;
}
/** Ten marks along the edge of the piece: the ones already tempered glow. */
const marks = (n: number) => `<span class="tm100" aria-hidden="true">${Array.from({ length: HEAT_MAX }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
export function temperRow(it: EItem) {
  if (it.rarity < 3) return ''; const c = heatCheck(it), n = heatOf(it), S = cx().S();
  if (c.why === 'Max') return `<div class="cr-row tm-row"><div class="cr-t"><b>Tempered to the end</b>${marks(n)}</div></div>`;
  return `<div class="cr-row tm-row"><div class="cr-t"><b>Temper</b><small>Power ${itemPower(it)} → ${itemPower({ ...it, heat: c.next })}</small>${marks(n)}</div>
    <button class="btn ${c.ok ? 'teal' : ''} cr-btn" data-act="temper" aria-label="Temper ${it.name}, ${c.next} of ${HEAT_MAX}, for ${c.glass} Minisol, ${c.gold} gold and 1 Mythic ore${c.why ? `. ${c.why}` : ''}">${`<span class="cr-lbl">Temper</span>`}${chips({ glass: c.glass, gold: c.gold }, { glass: glassBalance(), gold: S.gold })}<span class="ec-chip ore ${cx().oreHave(c.el, 2) < 1 ? 'short' : ''}" aria-label="1 Mythic ${ELEMENTS[c.el].name}">${cx().matImg(c.el)}<b>1</b></span></button></div>`;
}
/** Wires the row. `done` redraws the sheet; it returns the new button, where the gain rises from. */
export function bindTemper(root: ParentNode, it: EItem, done: () => ParentNode | null) {
  const b = root.querySelector<HTMLButtonElement>('[data-act="temper"]'); if (!b) return;
  b.onclick = () => {
    const c = heatCheck(it); if (!c.ok) { if (c.why === 'Need Minisol') premiumSheet(); else { sfx('bad'); cx().toast(c.why, 'warn'); } return; }
    if (!minisolYes(b, `${it.id}:heat${c.next}`, c.glass) || !temper(it)) return;
    climb('good'); const at = done(), on = at?.querySelectorAll('.tm100 i')[it.heat! - 1]; on?.classList.add('new'); const to = at?.querySelector('[data-act="temper"]') ?? at?.querySelector('.tm-row'); if (to) rise(to, `+${HEAT_POW} power`);
  };
}
