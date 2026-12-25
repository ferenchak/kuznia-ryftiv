// v60: Survival (it was Endless, in waves, until v59). One hall, a clock, and foes that never stop coming (owner 2026-12-25):
// every minute they are stronger and quicker and there are more of them, and past ten minutes they run away from everybody.
// Everyone starts at 0:00, so a time means the same for every player. rift.ts plays it; endless.ts keeps the record and the prizes.
/** After this many minutes the growth turns steep: that is what ends the longest runs. */
export const RAGE = 10;
/** The floor whose foes come in this minute (1 is the first): a floor a minute at first, then faster and faster. */
export const depthAt = (m: number) => m <= 4 ? m : Math.round(4 + (m - 4) * 1.4 + (m - 4) ** 2 * 0.2);
/** What the minute adds on top of its floor: health, damage and speed. */
export const rageAt = (m: number) => { const x = Math.max(0, m - RAGE); return { hp: 1.35 ** x, dmg: 1.22 ** x, spd: 1 + 0.02 * Math.min(m - 1, 10) + 0.04 * Math.min(x, 10) }; };
/** How many stand in the hall at once, how often a pack comes, and how big it is. */
export const crowdAt = (m: number) => ({ cap: Math.min(44, 7 + Math.floor((m - 1) * 3.2)), every: Math.max(1.4, 4.6 - 0.32 * m), pack: Math.min(12, 3 + Math.floor(m * 0.8)) });
/** A mini-guardian steps in at 3:00 and 8:00, a guardian at 5:00 and 10:00, and from 11:00 one comes every minute. */
export const guardAt = (m: number): 'boss' | 'mini' | '' => { const k = m - 1; return k > 0 && k % 5 === 0 ? 'boss' : k % 5 === 3 || k > RAGE ? 'mini' : ''; };
/** Minutes until the next one, counted from this minute. */
export const nextGuard = (m: number) => { let k = m + 1; while (!guardAt(k)) k++; return k; };
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}`;
