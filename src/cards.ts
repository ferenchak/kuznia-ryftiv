// Pictures by name (ART), and the pieces of HTML that show a hero, an item or a material.
import { elementIcon } from './art';
import { CLASSES, COMMON_HERO, ELEMENTS, HERO_POOL, TIER, TIER_COLOR, type El, type HeroClass, type Tier } from './data';
/** Text a player typed, made safe to put into HTML. */
export const esc = (t: string) => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
// Art that was redrawn after launch carries a revision so browsers drop the cached copy.
// v18: the small chest everywhere is the closed render the Vault uses; gear icons and the Rift Heart are one rendered set (public/img/v18).
// v22: the town's buildings from the owner's concept sheets (06 and 07): Keep, Furnace and Temple have three looks, the rest one
/** buildings that are one live model at every level (town2d.ts): their sheet shows the same model, and promises no new look */
export const LIVE_THUMB = new Set(['furnace', 'hall', 'gate', 'tower', 'sluice', 'armory', 'shrine', 'workshop', 'beacon']);
export const V22_LV = new Set(['keep', 'furnace', 'vault']);
export const v22b = (n: string) => { const m = /^b-([a-z]+)-(\d)-sm$/.exec(n); return m ? `/img/v22/b-${m[1]}${V22_LV.has(m[1]) ? `-${m[2]}` : ''}.webp?v=1` : null; };
export const ART = (n: string) => v22b(n) ?? (/^chest-(sm|hero-sm|gear-sm|res-sm)$/.test(n) ? `/img/v44/${n === 'chest-sm' ? 'chest-res-s' : n.slice(0, -1)}.webp?v=1` : /^(ic-gold|ic-dust|heart)-sm$/.test(n) ? `/img/v44/r-${n.replace(/^ic-|-sm$/g, '')}.webp?v=1` : /^item-\d+-sm$/.test(n) ? `/img/${n.length > 10 ? 'v36' : 'v18'}/${n.slice(0, -3)}.webp` : `/art/v3/${n}.webp${/^(ic-|bg-|map|rg-|fl-)/.test(n) ? '?r=12' : /^(hub-|b-|enemy-|rp-|key-|story-|forge|chest|arena|npc-|ui-plot)/.test(n) ? '?r=11' : /^(h-|c-)/.test(n) ? '?r=10' : /^(key-|story-)/.test(n) ? '?r=6' : /^(forge|chest|map|rift-)/.test(n) ? '?r=1' : /^av-/.test(n) ? '?r=7' : ''}`);
export const img = (n: string, cls = '', alt = '') => `<img class="${cls}" data-art src="${ART(n)}" alt="${alt}" decoding="async" draggable="false">`;
export const matImg = (el: El) => `<span class="mat-ic" style="--ec:${ELEMENTS[el].color}"><span class="mfb">${elementIcon(el, 0, 40)}</span>${img(`mat-${el}-sm`, 'mimg', ELEMENTS[el].name)}</span>`;
export const heroArt = (h: { cls: HeroClass; hid?: string }, sm = true) => `h-${h.hid ?? COMMON_HERO[h.cls]}${sm ? '-sm' : ''}`;
export const heroCut = (h: { cls: HeroClass; hid?: string }, sm = true) => `c-${h.hid ?? COMMON_HERO[h.cls]}${sm ? '-sm' : ''}`;
export const itemImg = (icon: number, cls = '') => img(`item-${icon}-sm`, cls);

// Collectible hero card. Same painted hero on every tier; the tier changes the backdrop, frame and small details.
export function cardHTML(h: { cls: HeroClass; hid?: string; name: string; rarity: Tier; src?: string; serial?: number; lockUntil?: number }, power: number, extra = '') {
  const c = CLASSES[h.cls], lockD = h.lockUntil && h.lockUntil > Date.now() ? Math.ceil((h.lockUntil - Date.now()) / 864e5) : 0;
  return `<div class="hcard t${h.rarity} ${extra}" style="--cc:${c.color};--tc:${TIER_COLOR[h.rarity]}">
    <div class="hc-bg"></div>${img(heroCut(h), 'hc-art', h.name)}
    <div class="hc-frame"></div>
    <div class="hc-top"><span class="hc-pow" title="Power">${power}</span><span class="hc-gems" aria-hidden="true">${'<i></i>'.repeat(h.rarity + 1)}</span></div>
    ${h.src === 'pool' && h.serial ? `<span class="hc-src pool" title="From the fixed pool">#${h.serial} of ${HERO_POOL[h.rarity].toLocaleString('en')}</span>` : h.src === 'guild' ? '<span class="hc-src" title="From a Guild chest: bound, not from the fixed pool">Guild</span>' : ''}
    ${lockD ? `<span class="hc-lock" title="Drawn from a Hero chest: it can be traded in ${lockD} ${lockD === 1 ? 'day' : 'days'}">Tradable in ${lockD}&nbsp;d</span>` : ''}
    <div class="hc-plate"><b>${h.name}</b><small><i style="background:${c.color}"></i>${c.name}<em>${TIER[h.rarity]}</em></small></div>
  </div>`;
}

