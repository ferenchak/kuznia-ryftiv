// Floor length and room kinds, kept apart from rift.ts so main.ts can read them without loading the run code.
/** v26 (owner): a floor (a tunnel) is 20 rooms, for a quicker, livelier run. The tutorial floor stays at 10, and the
 *  Deep run (one very hard run, opened after floor 1) is 50 rooms. */
export const ROOMS = 20;
export const DEEP_ROOMS = 50;
export const floorRooms = (tutorial = false, deep = false) => tutorial ? 10 : deep ? DEEP_ROOMS : ROOMS;
/** The power a floor asks of the hero who enters it. Below it foes are tougher and hit harder (main.ts teamShort). */
export const NEED = [10, 20, 38, 62, 95, 132, 174, 219, 265, 310,
  // worlds 11 to 30, set with art-src/balance/sim.mjs. v82 (owner: longer and harder): more from floor 3 on, about a fifth. Whoever plays twelve runs a day wins
  // floor 30 about day 57 of the 91 of a season, twenty-four runs a day about day 38; the far side (far81.ts) comes after it
  342, 374, 406, 438, 470, 502, 534, 566, 598, 629, 662, 696, 730, 763, 802, 840, 878, 917, 955, 1008];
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
