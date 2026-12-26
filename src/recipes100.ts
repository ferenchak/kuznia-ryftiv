// v100 (round 36): the Forge opens step by step. Two ore at first, a third socket at Forge level 2, a fourth at level 4, Legendary pieces for
// Minisol at level 6. Whoever already knows a longer recipe (found or on a scroll) keeps it. A Rift Heart works at every level: it was won.
import { RECIPES } from './data';

export const SOCKET_AT: Readonly<Record<number, number>> = { 3: 2, 4: 4 }, LEGEND_AT = 6;
const len = (key: string) => key.split('+').length;
/** How many sockets are open. */
export const socketsOpen = (level: number, knows: (key: string) => boolean) => Math.max(level >= SOCKET_AT[4] ? 4 : level >= SOCKET_AT[3] ? 3 : 2, ...RECIPES.filter(r => knows(r.key)).map(r => len(r.key)));
/** What a new level of the Forge opens, for the sheet of the building. */
export const forgeStep = (level: number) => level === SOCKET_AT[3] ? 'wider strike zone and a third socket' : level === SOCKET_AT[4] ? 'wider strike zone and a fourth socket' : level === LEGEND_AT ? 'wider strike zone and Legendary pieces' : 'wider strike zone';
