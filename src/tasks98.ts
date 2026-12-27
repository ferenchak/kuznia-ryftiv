// v98: rooms that ask for something else than a clean floor. One in every ten rooms of a floor and of the Deep run (its fourth):
// hold out for a while, beat the clock, stand in the light; v108: light three lamps, catch a thief, take few blows.
// The numbers are here; rift.ts plays them.
export type Task98 = 'stand' | 'race' | 'circle' | 'lamps' | 'thief' | 'light';
const ORDER: Task98[] = ['circle', 'stand', 'race', 'lamps', 'thief', 'light'];
/** Which task the fourth room of this ten holds: they take turns, so two floors in a row, or two tens, never ask the same. */
export const taskAt = (depth: number, dec: number): Task98 => ORDER[(depth - 1 + dec) % ORDER.length];
export const isTask = (t: string): t is Task98 => (ORDER as string[]).includes(t);
/** Seconds to hold out, seconds to stand in the light, seconds at the three lamps together. */
export const TASK_S = { stand: 18, circle: 11, lamps: 9 };
/** Seconds to beat this many foes for the double gold. */
export const raceTime = (foes: number) => 9 + foes * 1.5;
/** The thief: seconds until he is gone, how much more he bears than his kind, how long he runs and how long he pants. */
export const THIEF = { s: 22, hp: 2.6, run: 1.5, rest: 0.9 };
/** Blows that end the double gold of a careful room. */
export const BLOWS = 3;
/** Where the places of light lie, as shares of the hall's floor, and how wide they are. */
export const SPOTS: Record<'circle' | 'lamps', { x: number; y: number; r: number }[]> = {
  circle: [{ x: 0.5, y: 0.47, r: 112 }], lamps: [{ x: 0.22, y: 0.36, r: 66 }, { x: 0.78, y: 0.36, r: 66 }, { x: 0.5, y: 0.66, r: 66 }],
};
