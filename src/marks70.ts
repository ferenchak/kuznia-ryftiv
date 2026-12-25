// v70 (owner 2026-12-25): every fifth level of a hero makes their superpower 5% stronger, in the Rift and in the ring alike.
// This file is only the rule. clash5.ts and powers5.ts use it in the ring, rift.ts in a run, levelup69.ts shows how near the next one is.
export const MARK_EVERY = 5, MARK_STEP = 0.05, MARK_MAX = 6;
/** How many times five levels this hero has behind them. */
export const markOf = (lvl?: number) => Math.max(0, Math.min(MARK_MAX, Math.floor((Number(lvl) || 1) / MARK_EVERY)));
/** How many times stronger the superpower is. */
export const markMul = (mark = 0) => 1 + MARK_STEP * mark;
/** What a side usually has: for the squads the game leads. */
export const midMark = (l: { mark?: number }[]) => l.length ? Math.floor(l.reduce((a, e) => a + (e.mark ?? 0), 0) / l.length) : 0;
