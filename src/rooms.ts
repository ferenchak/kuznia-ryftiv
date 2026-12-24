// Floor length and room kinds, kept apart from rift.ts so main.ts can read them without loading the run code.
/** v26 (owner): a floor (a tunnel) is 20 rooms, for a quicker, livelier run. The tutorial floor stays at 10, and the
 *  Deep run (one very hard run, opened after floor 1) is 50 rooms. */
export const ROOMS = 20;
export const DEEP_ROOMS = 50;
export const floorRooms = (tutorial = false, deep = false) => tutorial ? 10 : deep ? DEEP_ROOMS : ROOMS;
/** v43 Endless: waves instead of rooms. Four waves come one after another in one hall, then the gate opens on a guardian
 *  (every fifth wave), and the hall behind it plays like the next floor down. Everyone starts on the same ladder, so a
 *  best wave means the same for every guild. */
export const HALL = 5;
export const hallOf = (w: number) => Math.floor((w - 1) / HALL) + 1;
export const waveKind = (w: number): 'boss' | 'mini' | '' => w % (HALL * 2) === 0 ? 'boss' : w % HALL === 0 ? 'mini' : '';
/** A guild that has been deep skips the first halls: it starts two halls above its best. */
export const firstWave = (best: number) => Math.max(0, Math.floor(best / HALL) - 2) * HALL + 1;
/** The power a floor asks of the hero who enters it. Below it foes are tougher and hit harder (main.ts teamShort). */
export const NEED = [10, 20, 35, 52, 75, 100, 130, 165, 205, 250,
  // v50, worlds 11 to 30, set with art-src/balance/sim.mjs: a guild that plays every day reaches the third star in the second week and the last one in the seventh
  275, 300, 326, 353, 382, 410, 438, 466, 494, 524, 552, 580, 608, 636, 668, 700, 732, 764, 796, 840];
export const needPower = (d: number) => NEED[d - 1] ?? NEED[NEED.length - 1] + (d - NEED.length) * 45;
/** What a room holds. Per decade of ten: a mini-guardian in rooms 10, 20, 30 and 40 (the floor guardian in the last
 *  room), the forge spirit in 9, 19, ..., the treasure cache in 6, 16, ..., elites in 5 and 8 of each decade. The warp
 *  broker waits after room 15 (and 35 on the Deep run). The tutorial floor is ten rooms: elites in 5 and 8, the guardian in 10. */
export function roomKind(r: number, tutorial = false, deep = false): 'boss' | 'mini' | 'rest' | 'treasure' | 'elite' | '' {
  if (r >= floorRooms(tutorial, deep)) return 'boss';
  const d = r % 10;
  if (d === 0) return 'mini';
  if (d === 5 || d === 8) return 'elite';
  if (tutorial) return '';
  return d === 9 ? 'rest' : d === 6 ? 'treasure' : '';
}
