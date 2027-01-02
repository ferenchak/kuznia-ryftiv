// Floor length and room kinds, kept apart from rift.ts so main.ts can read them without loading the run code.
/** v158 (owner, 2026-12-28: "from now on fifty, twenty is far too few"): a floor is fifty rooms in five stretches of ten, each with a guardian at its end
 *  and a page of the floor's tale in its cache (tales158.ts). The tutorial floor stays at 10. The Deep run is fifty rooms too, and every tenth holds a
 *  whole guardian: all five of the star in one run. */
export const ROOMS = 50;
export const DEEP_ROOMS = 50;
/** Reaching this room so many times opens the next floor without beating the guardian. */
export const REACH_OPEN = 40, REACH_TIMES = 2;
/** A run that ends before this room counts as half a run: half the energy comes back and the hero tires half as much. */
export const HALF_WAY = 20;
export const floorRooms = (tutorial = false, deep = false) => tutorial ? 10 : deep ? DEEP_ROOMS : ROOMS;
/** The power a floor asks of the hero who enters it. Below it foes are tougher and hit harder (main.ts teamShort). */
export const NEED = [10, 20, 38, 89, 148, 212, 281, 352, 425, 497,
  // set with art-src/balance/sim.mjs. v95 (owner: longer and harder): the simulation had counted a leader's gear as 47 power, while four forged pieces give
  // about 240 more, so floors from 4 on ask for that too. v96 (owner: the floors should last two months, seasons carry the game on): from floor 11 up to 170 more.
  // By the simulation floor 30 falls about day 62 of the 91 with twelve runs a day, day 40 with twenty-four; five runs a day end the season on floor 26
  // v100: Legendary gear and its tempering bring about 250 more power by day 60, so floors 12 to 30 ask 15 more each time (floor 30 again about day 60).
  563, 646, 702, 757, 812, 868, 924, 979, 1034, 1089, 1146, 1203, 1260, 1317, 1380, 1441, 1502, 1565, 1627, 1703];
/** What v95 (gear, up to 240) and v96 (a longer way, up to 170) added to a floor's ask. Survival (rift.ts) has no power check, so its foes grow without it. */
export const askRise = (d: number) => Math.round(Math.max(0, Math.min(1, (d - 3) / 9)) * 240) + Math.round(Math.max(0, Math.min(1, (d - 10) / 20)) * 170) + 15 * Math.max(0, Math.min(19, d - 11));
export const needPower = (d: number) => NEED[d - 1] ?? NEED[NEED.length - 1] + (d - NEED.length) * 45;
/** What a room holds. Per decade of ten: a mini-guardian in rooms 10, 20, 30 and 40 (the floor guardian in the last
 *  room), the forge spirit in 9, 19, ..., the treasure cache in 6, 16, ..., elites in 5 and 8 of each decade. The warp
 *  broker waits after rooms 15 and 35. The tutorial floor is ten rooms: elites in 5 and 8, the guardian in 10. */
export function roomKind(r: number, tutorial = false, deep = false): 'boss' | 'mini' | 'rest' | 'treasure' | 'elite' | '' {
  if (r >= floorRooms(tutorial, deep)) return 'boss';
  const d = r % 10;
  if (d === 0) return deep ? 'boss' : 'mini';
  if (d === 5 || d === 8) return 'elite';
  if (tutorial) return '';
  return d === 9 ? 'rest' : d === 6 ? 'treasure' : '';
}
