// v114: what a hero costs in the Market, by the rarity its number was born with, in gold. Counted with art-src/balance/sim.mjs: a base
// with twelve runs a day earns about 13k gold a day on day 30 and 18k on day 90, so a Common one is over a week of everything it earns
// and a Legendary one the better part of a year. A tenth comes back on selling: about as good for a base as burning, never better.
export const BUY = [120_000, 250_000, 600_000, 1_500_000, 5_000_000];
export const SELL = BUY.map(x => x / 10);
/** The floor from which the Market takes heroes: earlier one sale would be days of gold. */
export const SELL_FLOOR = 10;
