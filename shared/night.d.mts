export const BEATS: number; export const PER_FLOOR: number; export const PER_MOMENT: number;
export const NIGHT: { name: string; lines: string[] }[];
export const timeAt: (beat: number) => string;
export const beatOf: (t: number, n: number) => number;
export interface MomentAt { beat: number; floor: number; part: number; name: string; time: string; line: string }
export function momentAt(t: number, n: number): MomentAt;
