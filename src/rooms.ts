// Floor length and room kinds, kept apart from rift.ts so main.ts can read them without loading the run code.
/** v16: rooms in a floor (a tunnel), like an Archero chapter. The tutorial floor stays at 10. */
export const ROOMS = 50;
export const floorRooms = (tutorial = false) => tutorial ? 10 : ROOMS;
/** What a room holds. Per decade of ten: a mini-guardian in rooms 10, 20, 30 and 40 (the floor guardian in the last
 *  room), the forge spirit in 9, 19, ..., the treasure cache in 6, 16, ..., elites in 5 and 8 of each decade. The warp
 *  broker waits after rooms 15 and 35. The tutorial floor is ten rooms: elites in 5 and 8, the guardian in 10. */
export function roomKind(r: number, tutorial = false): 'boss' | 'mini' | 'rest' | 'treasure' | 'elite' | '' {
  if (r >= floorRooms(tutorial)) return 'boss';
  const d = r % 10;
  if (d === 0) return 'mini';
  if (d === 5 || d === 8) return 'elite';
  if (tutorial) return '';
  return d === 9 ? 'rest' : d === 6 ? 'treasure' : '';
}
