// v42 (owner): what a weapon does besides its power. Every trade weapon has a perk of its own, and it grows from rarity
// to rarity; the five weapons the Forge makes have theirs, stronger with rarity. A perk is worn by whoever holds the weapon.
// In a run `cards` start as powers the hero already carries (rift.ts CARDS, same numbers) and `art` is a skill of skills.ts.
import { ARMS_CLS, armIcon } from './arsenal';
import { RECIPES, type HeroClass, type Rarity } from './data';
import type { ArtId } from './skills';

export interface Perk { text: string; cards?: Record<string, number>; art?: ArtId }
const P = (text: string, cards?: Record<string, number>, art?: ArtId): Perk => ({ text, cards, art });
export const ARM_PERK: Record<HeroClass, [Perk, Perk, Perk, Perk]> = {
  smith: [P('Blows reach 12% further', { reach: 0.12 }), P('Hits set foes burning for 35% a second', { cinder: 0.35 }), P('Every 6\u00a0s a wave of sound hits everything near for 130%', { nova: 1.3 }), P('Hits set foes burning for 45% a second, and the hammer throws out a ring of fire every 7\u00a0s', { cinder: 0.45 }, 'fire')],
  warden: [P('8% less damage taken', { iron: 0.08 }), P('A tide shield stops one hit every 4\u00a0s', { orb: 1 }), P('12% less damage taken, and half of a touch goes back', { iron: 0.12, thorns: 0.5 }), P('15% less damage taken, and three swords circle the warden', { iron: 0.15 }, 'swords')],
  scout: [P('10% faster attacks', { quick: 0.1 }), P('15% faster attacks and 8% faster steps', { quick: 0.15, fleet: 0.08 }), P('12% crit chance, and weak foes under 8% health fall at once', { keen: 0.12, exec: 0.08 }), P('20% faster attacks, and every fifth sends a blade of light down the line', { quick: 0.2 }, 'echo')],
  hunter: [P('6% crit chance', { keen: 0.06 }), P('Hits poison for 15% a second', { venom: 0.15 }), P('A hit freezes one foe in six for a second', { frost: 0.17 }), P('One more bolt with each shot, and a star falls on the toughest foe every 8\u00a0s', { split: 1 }, 'star')],
  hacker: [P('One hit in eight jumps to 3 more foes', { spark: 0.12 }), P('Shots glance on to 1 more foe', { glance: 1 }), P('One hit in four jumps to 3 more foes', { spark: 0.25 }), P('One hit in four jumps on, and lightning strikes the nearest foes every 3\u00a0s', { spark: 0.25 }, 'storm')],
  medic: [P('Heals 0.6% of health a second', { regen: 0.006 }), P('Heals 0.9% of health a second', { regen: 0.009 }), P('Comes back once at 30% health', { wind: 1, regen: 0.006 }), P('Comes back once at 30% health, and a pillar of light heals 6% every 10\u00a0s', { wind: 1 }, 'light')],
  oracle: [P('10% more damage', { whet: 0.1 }), P('Two shards circle the oracle for 40%', { shards: 2 }), P('Hits chill foes, and chilled foes take 18% more', { rime: 0.18 }), P('20% more damage, and a rune seal opens under foes every 9\u00a0s', { whet: 0.2 }, 'seal')],
};
const K = [1, 1.4, 1.8, 2.4], pct = (v: number) => `${Math.round(v * 100)}%`;
/** The Forge's own weapons, by recipe picture. */
const FORGED: Record<number, (k: number) => Perk> = {
  0: k => P(`Hits set foes burning for ${pct(0.18 * k)} a second`, { cinder: 0.18 * k }),
  4: k => P(`Hits poison for ${pct(0.09 * k)} a second`, { venom: 0.09 * k }),
  6: k => P(`Blows and shots reach ${pct(0.1 * k)} further`, { reach: 0.1 * k }),
  11: k => P(`Weak foes under ${pct(0.05 * k)} health fall at once, and ${pct(0.05 * k)} crit chance`, { exec: 0.05 * k, keen: 0.05 * k }),
  12: k => P(`${pct(0.07 * k)} crit chance`, { keen: 0.07 * k }),
};
interface Held { slot: string; rarity: Rarity; icon: number; cls?: HeroClass }
export function perkOf(i: Held | undefined): Perk | null {
  if (!i || i.slot !== 'weapon') return null; const r = Math.max(0, Math.min(3, i.rarity)) as Rarity;
  if (i.cls) return ARM_PERK[i.cls]?.[r] ?? null;
  return (FORGED[i.icon] ?? FORGED[0])(K[r]);
}
export const armPerk = (c: HeroClass, r: Rarity) => ARM_PERK[c][r];
if (import.meta.env.DEV) { for (const c of ARMS_CLS) if (ARM_PERK[c].length !== 4 || armIcon(c, 0) < 100) console.error('perks.ts', c); for (const r of RECIPES) if (r.slot === 'weapon' && !FORGED[r.icon]) console.error('perks.ts: no perk for', r.name); }
