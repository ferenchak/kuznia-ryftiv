// v69: raising a hero by a level, in one place for the squad, the hero's card, the Upgrades sheet and "Get stronger".
// The button says what it brings and what it costs; held down, it goes on for as long as the purse lets it.
import { G, type CHero } from './ctx';
import { cx, fmtN } from './econ';
import { climb, holdBuy, rise, roll } from './answer69';
import { sfx } from './sound';
import { track } from './analytics';

const lvl = (h: CHero) => h.lvl ?? 1, dustOf = () => G.S.dust ?? 0;
export const levelLack = (h: CHero): 'hall' | 'away' | 'gold' | 'dust' | '' => { const c = G.lvlCost(h); return lvl(h) >= G.lvlCap() ? 'hall' : G.S.gold < c.gold ? 'gold' : dustOf() < c.dust ? 'dust' : ''; };
/** How far the purse reaches, up to what the Hall allows. */
function reach(h: CHero) { let l = lvl(h), gold = G.S.gold, dust = dustOf(); while (l < G.lvlCap()) { const c = G.lvlCost({ ...h, lvl: l }); if (gold < c.gold || dust < c.dust) break; gold -= c.gold; dust -= c.dust; l++; } return l; }

/** One level, paid for. The caller draws the page again. */
export function levelHero(h: CHero): boolean {
  if (levelLack(h)) return false; const c = G.lvlCost(h);
  G.S.gold -= c.gold; G.S.dust = dustOf() - c.dust; h.lvl = lvl(h) + 1; cx().didTask('lvl'); G.save(); track('hero_levelled', { level: h.lvl }); return true;
}
/** What the player sees and hears when power has gone up from `was`: from the button, the number and the figure. */
export function showPower(h: CHero, was: number, from?: Element | null, words?: string, color?: string) {
  const now = G.heroPower(h), up = now - was;
  document.querySelectorAll(`[data-pw="${CSS.escape(h.id)}"]`).forEach(e => roll(e, was, now));
  if (from && up > 0) rise(from, words ?? `+${up} power`, words ? 'luck' : 'gain', color);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll(`[data-fig="${CSS.escape(h.id)}"]`).forEach(e => e.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.75) saturate(1.2)', offset: 0.2 }, { filter: 'brightness(1)' }], { duration: 420, easing: 'ease-out' }));
}
export function levelBox(h: CHero): string {
  const why = levelLack(h), c = G.lvlCost(h), l = lvl(h), far = reach(h), g = G.S.gold, d = dustOf();
  if (why === 'hall') return `<div class="lv69"><button class="btn" data-lv-hall><span>${G.S.bld?.hall ? 'Upgrade the Hall of Oaths' : 'Build the Hall of Oaths'}<em>Level ${l} is the most it allows now</em></span></button></div>`;
  return `<div class="lv69"><button class="btn ${why ? '' : 'primary'}" data-lv69="${h.id}" ${why ? 'aria-disabled="true"' : ''}><span>Level up to ${l + 1}<em>+${G.growOf(h)} power</em></span><span class="lv69-c"><span class="${g < c.gold ? 'short' : ''}"><i class="coin"></i>${fmtN(c.gold)}</span><span class="${d < c.dust ? 'short' : ''}"><i class="dust"></i>${fmtN(c.dust)}</span></span></button>${
    why === 'gold' ? `<p class="lv69-say">${fmtN(c.gold - g)} more gold needed. Runs and gifts bring it.</p>` : why === 'dust' ? `<p class="lv69-say">${fmtN(c.dust - d)} more dust needed. Runs and Rift Taps bring it.</p>` : far > l + 1 ? `<p class="lv69-say">Hold the button to go on. You can pay up to level ${far}.</p>` : ''}</div>`;
}
export function bindLevel(root: ParentNode, h: CHero, redraw: () => void, hall: () => void) {
  root.querySelector<HTMLElement>('[data-lv-hall]')?.addEventListener('click', hall);
  const sel = `[data-lv69="${CSS.escape(h.id)}"]`, here = () => [...document.querySelectorAll<HTMLElement>(sel)].pop();
  const buy = (): boolean => {
    const was = G.heroPower(h); if (!levelHero(h)) { sfx('bad'); const b = here(), y = levelLack(h); if (b) rise(b, y === 'gold' ? 'Not enough gold' : y === 'dust' ? 'Not enough dust' : 'The Hall of Oaths allows no more', 'why'); return false; }
    const b0 = here(), r = b0?.getBoundingClientRect(), five = h.lvl! % 5 === 0, kept = !!b0 && b0 === document.activeElement;
    const at = r && new DOMRect(r.x - r.width * 0.06, r.y + 44, r.width, r.height); // over the button's own empty middle, clear of the hero's name and power
    redraw(); if (kept) here()?.focus({ preventScroll: true }); climb(); if (five) sfx('level');
    showPower(h, was); if (at) rise(at, five ? `Level ${h.lvl}` : `+${G.heroPower(h) - was} power`, five ? 'luck' : 'gain'); return true;
  };
  root.querySelectorAll<HTMLElement>(sel).forEach(b => b.onclick = () => { buy(); }); holdBuy(root, sel, () => !levelLack(h) && buy());
}
