// v98: rooms that ask for something else than a clean floor. One in every ten rooms of a floor and of the Deep run (its fourth):
// hold out for a while, beat the clock, or stand in the light. The numbers are here; rift.ts plays them.
export type Task98 = 'stand' | 'race' | 'circle';
const ORDER: Task98[] = ['circle', 'stand', 'race'];
/** Which task the fourth room of this ten holds: they take turns, so two floors in a row, or two tens, never ask the same. */
export const taskAt = (depth: number, dec: number): Task98 => ORDER[(depth - 1 + dec) % 3];
export const isTask = (t: string): t is Task98 => (ORDER as string[]).includes(t);
/** Seconds to hold out, and seconds to stand in the light. */
export const TASK_S = { stand: 18, circle: 11 };
/** Seconds to beat this many foes for the double gold. */
export const raceTime = (foes: number) => 9 + foes * 1.5;
