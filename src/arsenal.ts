// v36 (owner): every hero carries their own gear, and every trade has its own weapons to collect: four each, one per
// rarity. A trade weapon fits only that trade; what the Forge makes fits anyone. Each one you have found stays in the
// arsenal for good and adds a little power to every hero of the trade, even after the piece itself is sold or merged.
import type { HeroClass, Rarity } from './data';

export const ARMS_CLS: HeroClass[] = ['smith', 'warden', 'scout', 'hunter', 'hacker', 'medic', 'oracle'];
export const ARSENAL: Record<HeroClass, [string, string, string, string]> = {
  smith: ['Guild Maul', 'Cinderfall', 'Bellringer', 'Moonsplitter'],
  warden: ['Gatekeeper Blade', 'Tidewall', 'Oathkeeper', 'Last Rampart'],
  scout: ['Twin Sparrows', 'Quicksilvers', 'Nightjars', 'Comet Pair'],
  hunter: ['Field Crossbow', 'Thornshot', 'Long Winter', 'Star Harpoon'],
  hacker: ['Relay Rifle', 'Glyphcaster', 'Faultline', 'Sky Cipher'],
  medic: ['Field Injector', 'Green Lamp', 'Second Breath', 'Dawnbringer'],
  oracle: ['Ash Staff', 'Violet Wick', 'Eclipse Rod', 'Voice of the Rift'],
};
/** Power each found weapon adds to every hero of its trade. */
export const ARM_BONUS = 2;
export const ARM_BASE = 18;
export const armIcon = (c: HeroClass, r: Rarity) => 100 + ARMS_CLS.indexOf(c) * 4 + r;
export const armKey = (c: HeroClass, r: Rarity) => `${c}${r}`;
/** The weapon's tier for the 3D model (weapons3d.ts armFromUrl): Common 0, Rare 2, Mythic 3, Legendary 4. */
export const armTier = (r: Rarity) => [0, 2, 3, 4][r];
interface Held { cls?: string; slot: string; rarity: Rarity; name: string; icon: number }
export const canWear = (i: { cls?: string }, h: { cls: string }) => !i.cls || i.cls === h.cls;
export const foundArms = (arms: string[] | undefined, c: HeroClass) => (arms ?? []).filter(k => k.slice(0, -1) === c).length;
/** A merge raised a trade weapon's rarity: it becomes the next weapon of its trade. */
export function reforge(i: Held) { if (!i.cls) return; const c = i.cls as HeroClass; i.name = ARSENAL[c][i.rarity]; i.icon = armIcon(c, i.rarity); }
