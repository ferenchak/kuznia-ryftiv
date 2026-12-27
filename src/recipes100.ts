// v113: how the Forge draws a piece. Always four ore of one rarity, whatever kinds. Which piece comes out is chance: every ore leans a little to
// one kind, and among the pieces of a kind nothing leans at all. The piece is never under the rarity of its ore; with some luck it is one better,
// and the hammer adds most of that luck. Four Mythic ore with a Rift Heart or Minisol are the sure way to a Legendary piece.
// The simulation (art-src/balance/sim.mjs) holds the same numbers; tests/gear100.test.mjs compares them.
import { RECIPES, type El, type Recipe } from './data';

export type Kind = Recipe['slot'];
export const KINDS: readonly Kind[] = ['weapon', 'armor', 'amulet', 'tool'];
/** The kind an ore leans to. */
export const LEAN: Readonly<Record<El, Kind>> = { iron: 'weapon', ash: 'weapon', bone: 'armor', thread: 'armor', crystal: 'amulet', ether: 'amulet', copper: 'tool', pearl: 'tool' };
export const SET = 4;
/** The level of the Forge that opens each rarity. A Rift Heart opens the Legendary one at any level: it was won. */
export const SET_AT = [0, 2, 4, 6] as const, LEGEND_AT = SET_AT[3];
const BASE = 10, PULL = 4;
/** The chance of each kind, in the order of KINDS: a quarter each, and up to 46% for four ore that lean the same way. */
export function shares(els: readonly El[]): number[] { const w = KINDS.map(k => BASE + PULL * els.filter(e => LEAN[e] === k).length), all = w.reduce((a, b) => a + b); return w.map(x => x / all); }
/** Luck of a rarity better, by the rarity of the ore: what is always there, what the best strike adds, what dust in the fire adds. */
export const LUCK = [[0.05, 0.2, 0.05], [0.05, 0.2, 0.05], [0.02, 0.05, 0.01]] as const;
/** Rift Dust thrown into the fire, by the rarity of the ore. */
export const PINCH = [20, 60, 150] as const;
/** What the strike (0 to 100) adds, in whole hundredths, the way the player reads it. */
export const hammer = (r: number, quality: number) => Math.round(LUCK[r][1] * quality) / 100;
export const chance = (r: number, quality: number, dust: boolean) => Math.round(100 * (LUCK[r][0] + hammer(r, quality) + (dust ? LUCK[r][2] : 0))) / 100;
const at = (w: number[], x: number) => { let i = 0; for (; i < w.length - 1 && x >= w[i]; i++) x -= w[i]; return i; };
/** Which piece comes out: `a` and `b` are two rolls of the dice, 0 to 1. A scroll makes its piece the next one of its kind. */
export function drawPiece(els: readonly El[], a: number, b: number, scrolls: readonly string[] = []): Recipe {
  const kind = KINDS[at(shares(els), a)], all = RECIPES.filter(r => r.slot === kind), next = all.find(r => scrolls.includes(r.key));
  return next ?? all[Math.min(all.length - 1, Math.floor(b * all.length))];
}
/** A strike that was paid for and not finished yet, with its dice: luck, kind, piece. It lives in the save until the piece is there. */
export interface Strike { els: El[]; sure: boolean; ore: 0 | 1 | 2; pinch: boolean; dice: [number, number, number] }
/** What a new level of the Forge opens, for the sheet of the building. */
export const forgeStep = (level: number) => level === SET_AT[1] ? 'wider strike zone and Rare gear' : level === SET_AT[2] ? 'wider strike zone and Mythic gear' : level === LEGEND_AT ? 'wider strike zone and Legendary pieces' : 'wider strike zone';
