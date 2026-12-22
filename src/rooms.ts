// Floor length and room kinds, kept apart from rift.ts so main.ts can read them without loading the run code.
/** v26 (owner): a floor (a tunnel) is 20 rooms, for a quicker, livelier run. The tutorial floor stays at 10, and the
 *  Deep run (one very hard run, opened after floor 1) is 50 rooms. */
export const ROOMS = 20;
export const DEEP_ROOMS = 50;
export const floorRooms = (tutorial = false, deep = false) => tutorial ? 10 : deep ? DEEP_ROOMS : ROOMS;
/** v36: the power a floor asks of the pair who enter it together. Below it foes are tougher and hit harder (main.ts teamShort). */
export const NEED = [10, 40, 70, 105, 150, 200, 260, 330, 410, 500];
export const needPower = (d: number) => NEED[d - 1] ?? NEED[9] + (d - 10) * 90;
/** The share of one hero in that pair; floor 1 is met by a single new hero. */
export const needOf = (d: number) => d <= 1 ? 10 : needPower(d) / 2;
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
