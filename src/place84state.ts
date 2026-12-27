/** v84: which of the four places is on the screen, and whether its map or its full page shows. Town is a tab of its own (`home`). */
export type Page = 'clan' | 'guild' | 'centre';
export const at84 = { page: 'clan' as Page, more: false };
/** One of the nine on a map. `i` is the seat, -1 the player's own. */
export interface Spot { i: number; face: string; val: number; name: string; line: string; crown?: boolean; lost?: boolean; power?: number; five?: string[]; seal?: boolean; /** v102: what this one did today, the part of the damage in percent; `week` while the boss stands */ did?: { hits: number; gave: boolean; part: number; week: boolean }; /** when a commander of the game comes and rests */ hours?: string; /** a person of a shared clan */ human?: boolean; /** the word said last (words102.ts) */ word?: number; /** v111: who to visit, when their base is open to guests */ visit?: string }
/** What the map of a place says: one title, one line, one thing in the middle, one action. */
export interface Front { title: string; line: string; mid: string; spots: Spot[]; say?: string; act?: string }
export const lostOf = (m: { a: number; b: number; won: number | null }[] = []) => new Set(m.filter(x => x.won !== null).map(x => x.won === x.a ? x.b : x.a));
