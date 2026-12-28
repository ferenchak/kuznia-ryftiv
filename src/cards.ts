// Pictures by name (ART), and the pieces of HTML that show a hero, an item or a material.
import { elementIcon } from './art';
import { castHTML } from './cast';
import type { Hero } from './state';
import { CLASSES, COMMON_HERO, ELEMENTS, TIER, TIER_COLOR, type El, type HeroClass, type Tier } from './data';
/** Text a player typed, made safe to put into HTML. */
export const esc = (t: string) => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
// Art that was redrawn after launch carries a revision so browsers drop the cached copy.
// v18: the small chest everywhere is the closed render the Vault uses; gear icons and the Rift Heart are one rendered set (public/img/v18).
/** v45: a building's small picture is its photograph from the Town; the Keep has three looks */
const townPic = (n: string) => { const m = /^b-([a-z]+)-(\d)-sm$/.exec(n); return m ? `/img/v45/thumb-${m[1]}${m[1] === 'keep' ? m[2] : ''}.webp?v=2` : null; };
/** v47: every hero is a photographed figure standing on the picture's bottom edge (public/img/v47/h, art-src/heroes47): `c-<id>` 1180 px high with the feet in the middle, `-sm` 560 px in a 3:4 frame */
const heroPic = (n: string) => { const m = /^[hc]-([a-z]+)(-sm)?$/.exec(n); return m ? `/img/v47/h/${m[1]}${m[2] ?? ''}.webp?v=4` : null; };
/** Painted pictures of the raid events, one subject each (public/img/raids, made by art-src/raids/cut.py) */
const raidPic = (n: string) => { const id = n.startsWith('enc-') ? n.slice(4) : ''; return ['beast', 'bell', 'cavein', 'gears', 'smithy'].includes(id) ? `/img/raids/${id}.webp` : null; };
/** Raid events whose own picture is still being painted show the nearest one there is. */
const WAITING: Record<string, string> = { 'enc-wounded': 'enc-squad', 'enc-tracks': 'enc-beast', 'enc-storm': 'rift-crack' };
export const ART = (name: string): string => { const n = WAITING[name] ?? name; return townPic(n) ?? heroPic(n) ?? raidPic(n) ?? (/^chest-(sm|hero-sm|gear-sm|res-sm)$/.test(n) ? `/img/v44/${n === 'chest-sm' ? 'chest-res-s' : n.slice(0, -1)}.webp?v=2` : /^(ic-gold|ic-dust|heart)-sm$/.test(n) ? `/img/v44/r-${n.replace(/^ic-|-sm$/g, '')}.webp?v=2` : /^item-\d+-sm$/.test(n) ? `/img/${n.length > 10 ? 'v36' : 'v18'}/${n.slice(0, -3)}.webp` : `/art/v3/${n}.webp${/^(ic-|bg-|map|rg-|fl-)/.test(n) ? '?r=12' : /^(hub-|b-|enemy-|rp-|key-|story-|forge|chest|arena|npc-|ui-plot)/.test(n) ? '?r=11' : /^(h-|c-)/.test(n) ? '?r=10' : /^(key-|story-)/.test(n) ? '?r=6' : /^(forge|chest|map|rift-)/.test(n) ? '?r=1' : /^av-/.test(n) ? '?r=7' : ''}`); };
export const img = (n: string, cls = '', alt = '') => `<img class="${cls}" data-art src="${ART(n)}" alt="${alt}" decoding="async" draggable="false">`;
export const matImg = (el: El) => `<span class="mat-ic" style="--ec:${ELEMENTS[el].color}"><span class="mfb">${elementIcon(el, 0, 40)}</span>${img(`mat-${el}-sm`, 'mimg', ELEMENTS[el].name)}</span>`;
export const heroArt = (h: { cls: HeroClass; hid?: string }, sm = true) => `h-${h.hid ?? COMMON_HERO[h.cls]}${sm ? '-sm' : ''}`;
export const heroCut = (h: { cls: HeroClass; hid?: string }, sm = true) => `c-${h.hid ?? COMMON_HERO[h.cls]}${sm ? '-sm' : ''}`;
export const itemImg = (icon: number, cls = '') => img(`item-${icon}-sm`, cls);

// Collectible hero card. Same painted hero on every tier; the tier changes the backdrop, frame and small details.
export function cardHTML(h: { cls: HeroClass; hid?: string; name: string; rarity: Tier; src?: string; serial?: number; lockUntil?: number; born?: { t: Tier; n: number } }, power: number, extra = '') {
  const c = CLASSES[h.cls], lockD = h.lockUntil && h.lockUntil > Date.now() ? Math.ceil((h.lockUntil - Date.now()) / 864e5) : 0;
  return `<div class="hcard t${h.rarity} ${extra}" style="--cc:${c.color};--tc:${TIER_COLOR[h.rarity]}">
    <div class="hc-bg"></div>${castHTML(h as Hero, 'small', 'hc-art', h.name)}
    <div class="hc-frame"></div>
    <div class="hc-top"><span class="hc-pow" title="Power">${power}</span><span class="hc-gems" aria-hidden="true">${'<i></i>'.repeat(h.rarity + 1)}</span></div>
    ${h.born ? `<span class="tag53 on-card"><b>No. ${h.born.n.toLocaleString('en')}</b></span>` : ''}
    ${lockD ? `<span class="hc-lock" title="Drawn from a Hero chest: it can be traded in ${lockD} ${lockD === 1 ? 'day' : 'days'}">Tradable in ${lockD}&nbsp;d</span>` : ''}
    <div class="hc-plate"><b>${h.name}</b><small><i style="background:${c.color}"></i>${c.name}<em>${TIER[h.rarity]}</em></small></div>
  </div>`;
}
/** The small picture of a foe by its number. */
export const foeArt = (i: number) => i > 21 && i < 28 ? `/img/v128/foe-${i}.webp` : i < 30 ? ART(`enemy-${i}-sm`) : `/img/v38/foe-${i}.webp`;
