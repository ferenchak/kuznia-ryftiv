// v69: raising a hero by a level, in one place for the squad, the hero's card, the Upgrades sheet and "Get stronger".
// The button says what it brings and what it costs; held down, it goes on for as long as the purse lets it.
import { G, type CHero } from './ctx';
import { B_MAX, type BId } from './data';
import { cx, costN } from './econ';
import { climb, holdBuy, rise, roll } from './answer69';
import { MARK_EVERY, MARK_MAX, MARK_STEP, markOf } from './marks70';
import { sfx } from './sound';
import { track } from './analytics';
import { grow73 } from './halls73';

const lvl = (h: CHero) => h.lvl ?? 1, dustOf = () => G.S.dust ?? 0;
export const levelLack = (h: CHero): 'hall' | 'away' | 'gold' | 'dust' | '' => { const c = G.lvlCost(h); return lvl(h) >= G.lvlCap() ? 'hall' : G.S.gold < c.gold ? 'gold' : dustOf() < c.dust ? 'dust' : ''; };
/** How far the purse reaches, up to what the Hall allows. */
function reach(h: CHero) { let l = lvl(h), gold = G.S.gold, dust = dustOf(); while (l < G.lvlCap()) { const c = G.lvlCost({ ...h, lvl: l }); if (gold < c.gold || dust < c.dust) break; gold -= c.gold; dust -= c.dust; l++; } return l; }

/** v157: what raises the level limit next: the Hall of Oaths opens with the Keep's second level and never passes the Keep. */
export const hallStep = (): BId => (G.S.bld?.keep ?? 1) < Math.max(2, (G.S.bld?.hall ?? 0) + 1) ? 'keep' : 'hall';
/** One level, paid for. The caller draws the page again. */
export function levelHero(h: CHero): boolean {
  if (levelLack(h)) return false; const c = G.lvlCost(h);
  G.S.gold -= c.gold; G.S.dust = dustOf() - c.dust; h.lvl = lvl(h) + 1; cx().didTask('lvl'); grow73('levels'); G.save(); track('hero_levelled', { level: h.lvl }); return true;
}
/** What the player sees and hears when power has gone up from `was`: from the button, the number and the figure. */
export function showPower(h: CHero, was: number, from?: Element | null, words?: string, color?: string) {
  const now = G.heroPower(h), up = now - was;
  document.querySelectorAll(`[data-pw="${CSS.escape(h.id)}"]`).forEach(e => roll(e, was, now));
  if (from && up > 0) rise(from, words ?? `+${up} power`, words ? 'luck' : 'gain', color);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll(`[data-fig="${CSS.escape(h.id)}"]`).forEach(e => e.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.75) saturate(1.2)', offset: 0.2 }, { filter: 'brightness(1)' }], { duration: 420, easing: 'ease-out' }));
}
/** v70: the near goal under the button: every fifth level makes the superpower stronger. */
function markLine(h: CHero): string {
  const l = lvl(h), m = markOf(l); if (m >= MARK_MAX) return ''; const at = (m + 1) * MARK_EVERY, on = l - m * MARK_EVERY, left = at - l, p = Math.round(MARK_STEP * 100);
  return `<p class="mk70 ${left === 1 ? 'near' : ''}"><span class="mk70-p" aria-hidden="true">${Array.from({ length: MARK_EVERY }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</span><span>${left === 1 ? `Next level: superpower +${p}%` : `Level ${at}: superpower +${p}%`}</span></p>`;
}
/** v94: a short purse is not the end of the page: the orange button leads to what fills it. The hero card has its own way into the Rift. */
const RUN = '<button class="btn primary lv69-run" data-lv-run>Start a run for it</button>';
/** v85: one line under the button, never two: what is missing, or how to hold (until it was done once), or the near goal. */
export function levelBox(h: CHero, run = true, /** v101: false while a rarer thing waits above it */ lead = true): string {
  const why = levelLack(h), c = G.lvlCost(h), l = lvl(h), far = reach(h), g = G.S.gold, d = dustOf();
  if (why === 'hall') { // v157: a new player's Hall waits for the Keep, so the button names the one that can be built; while neither can, the orange one is the run
    if ((G.S.bld?.hall ?? 0) >= B_MAX) return run && lead ? '<div class="lv69"><button class="btn primary lv69-run" data-lv-run>Into the Rift</button></div>' : ''; // nothing raises the limit any more
    const id = hallStep(), can = G.canBuild(id) && lead;
    return `<div class="lv69${run && lead && !can ? ' two' : ''}"><button class="btn ${can && run ? 'primary' : ''}" data-lv-hall="${id}"><span>${id === 'keep' ? 'Raise the Keep' : G.S.bld?.hall ? 'Upgrade the Hall of Oaths' : 'Build the Hall of Oaths'}</span><span class="lv69-c" role="img" aria-label="Level ${l} is the most it allows now"><svg class="i" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 11V8a5 5 0 0110 0v3M5 11h14v9H5z"/></svg>${l}</span></button>${run && lead && !can ? '<button class="btn primary lv69-run" data-lv-run>Into the Rift</button>' : ''}</div>`;
  }
  return `<div class="lv69"><button class="btn ${why || !lead ? '' : 'primary'}" data-lv69="${h.id}" ${why ? 'aria-disabled="true"' : ''}><span>Level up to ${l + 1}<em>+${G.growOf(h)} power</em></span><span class="lv69-c"><span class="${g < c.gold ? 'short' : ''}"><i class="coin"></i>${costN(c.gold)}</span><span class="${d < c.dust ? 'short' : ''}"><i class="dust"></i>${costN(c.dust)}</span></span></button>${
    why === 'gold' ? `<p class="lv69-say">${costN(c.gold - g)} more gold needed. Runs and gifts bring it.</p>${run ? RUN : ''}` : why === 'dust' ? `<p class="lv69-say">${costN(c.dust - d)} more dust needed. Runs and Rift Taps bring it.</p>${run ? RUN : ''}` : far > l + 1 && !(G.S.flags as Record<string, unknown>).held70 ? `<p class="lv69-say">Hold to go on, up to level ${far}.</p>` : markLine(h)}</div>`;
}
export function bindLevel(root: ParentNode, h: CHero, redraw: () => void, hall: (id: BId) => void) {
  root.querySelector<HTMLElement>('[data-lv-hall]')?.addEventListener('click', e => hall((e.currentTarget as HTMLElement).dataset.lvHall as BId));
  root.querySelector<HTMLElement>('[data-lv-run]')?.addEventListener('click', e => { (e.currentTarget as HTMLElement).closest('.modal')?.querySelector<HTMLElement>('[data-close]')?.click(); G.go('rift'); });
  const sel = `[data-lv69="${CSS.escape(h.id)}"]`, here = () => [...document.querySelectorAll<HTMLElement>(sel)].pop();
  const buy = (): boolean | number => {
    const was = G.heroPower(h); if (!levelHero(h)) { sfx('bad'); const b = here(), y = levelLack(h); if (b) rise(b, y === 'gold' ? 'Not enough gold' : y === 'dust' ? 'Not enough dust' : 'The Hall of Oaths allows no more', 'why'); return false; }
    const b0 = here(), r = b0?.getBoundingClientRect(), five = h.lvl! % 5 === 0, kept = !!b0 && b0 === document.activeElement;
    const at = r && new DOMRect(r.x - r.width * 0.06, r.y + 44, r.width, r.height); // over the button's own empty middle, clear of the hero's name and power
    redraw(); if (kept) here()?.focus({ preventScroll: true }); climb(); if (five) sfx('level');
    showPower(h, was); const top = five && [...document.querySelectorAll(`[data-fig="${CSS.escape(h.id)}"]`)].map(e => e.getBoundingClientRect()).filter(b => b.width && b.y < innerHeight * 0.8 && b.bottom > 80).map(b => new DOMRect(b.x, Math.max(120, b.y + b.height * 0.3), b.width, 10)).pop(); if (at) rise(top || at, five ? (markOf(h.lvl) * MARK_EVERY === h.lvl ? `Superpower +${Math.round(MARK_STEP * 100)}%` : `Level ${h.lvl}`) : `+${G.heroPower(h) - was} power`, five ? 'luck' : 'gain'); return five ? 900 : true;
  };
  root.querySelectorAll<HTMLElement>(sel).forEach(b => b.onclick = () => { buy(); }); holdBuy(root, sel, () => { if (levelLack(h)) return false; (G.S.flags as Record<string, unknown>).held70 = true; return buy(); });
}
