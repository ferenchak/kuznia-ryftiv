// v53: three answer the chest, one stays (the picture of it: art; the rule: gamedev in calling.ts). For now a stand-in with the final shape.
import type { Hero } from './state';
/** Shows the heroes who answered and resolves with the index of the one taken in, or -1 for "Decide later". */
export function showThree(heroes: Hero[]): Promise<number> { return Promise.resolve(heroes.length ? 0 : -1); }
/** After the choice: the number is struck into the hero. Resolves when the player goes on. */
export function strikeSeal(_h: Hero): Promise<void> { return Promise.resolve(); }
