// v100 (round 37): the rarity of a piece always means its strength. Every rarity has its own band of power, and the bands do not touch:
// the weakest Rare is stronger than the best Common. Inside a band the recipe and the strike decide, half and half.
// A Mythic piece bought on a deep floor may pass the Forge's band (the Market goes up to 16 + 4 a floor), so a Legendary one learns from
// what lies beside it: it is never weaker than the strongest Mythic piece of the base (lift, called with every save).
// The numbers are copied into art-src/balance/sim.mjs.
import type { Rarity } from './data';

export const BAND: readonly (readonly [number, number])[] = [[10, 40], [41, 60], [61, 86], [87, 110]];
/** How far a Legendary piece stands above the best Mythic one at least. */
export const OVER = 5;
/** The strongest piece the Market lays out on a floor. */
export const marketTop = (depth: number) => 16 + 4 * depth;
const c01 = (x: number) => Math.min(1, Math.max(0, x)), LOW = 10, SPAN = 24; // the plainest recipe is worth 10, the best one 34
/** How much of its band a piece fills, 0 to 1. */
export const fill = (base: number, quality: number) => c01(0.5 * (base - LOW) / SPAN + quality / 200);
export const madePower = (base: number, r: number, quality: number) => { const [a, b] = BAND[r] ?? BAND[0]; return Math.round(a + (b - a) * fill(base, quality)); };
/** The strike that gives this recipe this power inside the band, for pieces the traders bring. */
export const strikeFor = (base: number, power: number) => { const [a, b] = BAND[rankOf(power)]; return Math.round(200 * ((Math.min(power, b) - a) / (b - a) - 0.5 * (base - LOW) / SPAN)); };
/** The rarity a power belongs to; only the Forge's Heart, Minisol, chests and merging make a Legendary one. */
export const rankOf = (power: number): Rarity => power > BAND[1][1] ? 2 : power > BAND[0][1] ? 1 : 0;
/** Puts a piece made before v100 into its band, never weaker than it was. True when its rarity changed. */
export function inBand(it: { rarity: Rarity; power: number }) {
  if (!Number.isFinite(it.power)) return false; const was = it.rarity;
  if (was < 3) it.rarity = Math.max(was, rankOf(it.power)) as Rarity;
  it.power = Math.max(it.power, BAND[it.rarity]?.[0] ?? 0); return it.rarity !== was;
}
/** What three pieces of one rarity become: half as strong again, inside the band of the next rarity, and always stronger than the best of the three. */
export const mergedPower = (power: number, r: number) => { const [a, b] = BAND[Math.min(3, r + 1)]; return Math.max(a, power + OVER, Math.min(b, Math.round(power * 1.5))); };
/** Every Legendary piece stands above the strongest Mythic one of the base. Nothing here ever gets weaker, even when that Mythic piece is sold. */
export function lift(items: { rarity: number; power: number }[]) {
  let top = 0; for (const i of items) if (i.rarity === 2 && i.power > top) top = i.power;
  if (top) for (const i of items) if (i.rarity === 3 && i.power <= top) i.power = top + OVER;
}
