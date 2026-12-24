// v53: the night the capital fell, beat by beat (owner of this file: story-lead). For now a stand-in with the final shape.
export interface Moment { /** 1 to 10,000 */ beat: number; /** 1 to 10 */ floor: number; /** "03:12" */ time: string; line: string }
export const momentOf = (t: number, n: number): Moment => ({ beat: [0, 6000, 8500, 9700, 9970][t] + n, floor: 1, time: '00:00', line: '' });
