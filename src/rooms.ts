// Floor length and room kinds, kept apart from rift.ts so main.ts can read them without loading the run code.
/** v26 (owner): a floor (a tunnel) is 20 rooms, for a quicker, livelier run. The tutorial floor stays at 10, and the
 *  Deep run (one very hard run, opened after floor 1) is 50 rooms. */
export const ROOMS = 20;
export const DEEP_ROOMS = 50;
export const floorRooms = (tutorial = false, deep = false) => tutorial ? 10 : deep ? DEEP_ROOMS : ROOMS;
/** The power a floor asks of the hero who enters it. Below it foes are tougher and hit harder (main.ts teamShort). */
export const NEED = [10, 20, 38, 89, 148, 212, 281, 352, 425, 497,
  // set with art-src/balance/sim.mjs. v95 (owner: longer and harder): the simulation had counted a leader's gear as 47 power, while four forged pieces give
  // about 240 more, so floors from 4 on ask for that too. By the simulation floor 30 falls about day 47 of the 91 with twelve runs a day, day 32 with twenty-four
  555, 614, 646, 678, 710, 742, 774, 806, 838, 869, 902, 936, 970, 1003, 1042, 1080, 1118, 1157, 1195, 1248];
/** v95: the part of a floor's ask that four forged pieces answer. Survival (rift.ts) has no power check, so its foes grow without it. */
export const gearRise = (d: number) => Math.round(Math.max(0, Math.min(1, (d - 3) / 9)) * 240);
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
