import { HERO_BODY, HERO_HUE, HERO_WEAPON, type HeroClass } from './data';

/** The 3D model of a hero: which class body, tier (t), rune colour (hue), class weapon (w) and whose look (h, herolook.ts). */
export function heroUrl(h: { cls: HeroClass; hid?: string; rarity?: number }): string {
  const body = (h.hid && HERO_BODY[h.hid]) || h.cls, hue = h.hid && HERO_HUE[h.hid], w = (h.hid && HERO_WEAPON[h.hid]) || (body !== h.cls ? h.cls : '');
  return `/models/heroes/${body}.glb?v=3${h.rarity ? `&t=${h.rarity}` : ''}${hue ? `&hue=${hue}` : ''}${w ? `&w=${w}` : ''}${h.hid ? `&h=${h.hid}` : ''}`;
}
