// v108: the foes, apart from the fight that rift.ts plays with them: who they are, which floor brings them, who comes into a room,
// and which family each belongs to. No page and no picture is touched here, so a test can count every room of every floor.
import type { Twist } from './twists';

export interface EDef { hp: number; dmg: number; spd: number; r: number; art: number; w?: number; elite?: boolean; boss?: boolean; mini?: boolean; at: number; fly?: boolean }
export const ENEMIES: Record<string, EDef> = {
  shard: { w: 10, hp: 10, dmg: 5, spd: 95, r: 22, art: 0, at: 0 },
  hound: { w: 5, hp: 8, dmg: 6, spd: 175, r: 24, art: 1, at: 20 },
  husk: { w: 2, hp: 60, dmg: 12, spd: 55, r: 34, art: 2, elite: true, at: 45 },
  sling: { w: 3, hp: 18, dmg: 8, spd: 80, r: 24, art: 3, at: 75 },
  geode: { w: 2, hp: 30, dmg: 7, spd: 70, r: 26, art: 4, elite: true, at: 105 },
  wisp: { w: 3, hp: 12, dmg: 15, spd: 125, r: 22, art: 5, at: 135 },
  shield: { w: 2, hp: 45, dmg: 10, spd: 60, r: 30, art: 6, elite: true, at: 165 },
  imp: { w: 4, hp: 9, dmg: 7, spd: 185, r: 22, art: 9, at: 30, fly: true },
  spider: { w: 4, hp: 14, dmg: 8, spd: 140, r: 28, art: 10, at: 50 },
  beetle: { w: 2, hp: 70, dmg: 12, spd: 50, r: 38, art: 8, elite: true, at: 60 },
  jelly: { w: 2, hp: 20, dmg: 14, spd: 60, r: 26, art: 13, at: 90, fly: true },
  serpent: { w: 2, hp: 28, dmg: 10, spd: 70, r: 32, art: 12, at: 120 },
  brute: { w: 1, hp: 170, dmg: 20, spd: 45, r: 48, art: 11, elite: true, at: 150 },
  // v38: eight more kinds. The boar runs you down, the archer looses three bolts in a row, the sapper brings its keg to
  // you, the scorpion lobs its phial over cover, the crab brings its great claw down, the chanter mends its pack, the
  // gargoyle drops out of the air, the stag throws light off its antlers.
  boar: { w: 2, hp: 62, dmg: 14, spd: 78, r: 34, art: 30, elite: true, at: 85 },
  archer: { w: 3, hp: 15, dmg: 7, spd: 82, r: 24, art: 31, at: 70 },
  sapper: { w: 3, hp: 16, dmg: 16, spd: 118, r: 23, art: 32, at: 60 },
  scorpion: { w: 3, hp: 26, dmg: 10, spd: 92, r: 27, art: 33, at: 95 },
  crab: { w: 1, hp: 96, dmg: 16, spd: 66, r: 36, art: 34, elite: true, at: 130 },
  chanter: { w: 1, hp: 44, dmg: 9, spd: 58, r: 28, art: 35, elite: true, at: 140 },
  gargoyle: { w: 2, hp: 48, dmg: 15, spd: 120, r: 30, art: 36, elite: true, at: 110, fly: true },
  stag: { w: 2, hp: 38, dmg: 9, spd: 150, r: 30, art: 37, elite: true, at: 160 },
  boss: { hp: 400, dmg: 25, spd: 60, r: 52, art: 7, elite: true, boss: true, at: 9999 },
};
// v13: foes arrive a few at a time. Depth 1 knows three kinds; each floor adds one new foe and one elite.
// Room 2 of a floor shows the new foe alone. Past the table the floors cycle and the depth scaling carries on.
// v38: a floor has two kinds of its own (the second joins from room 6) and two elites (the second leads room 8), and
// every room draws a small cast from all the kinds met so far, so rooms differ but no room is a jumble.
export const FLOOR_FOES: { foe: string; late: string; elite: string; elite2: string }[] = [
  { foe: 'hound', late: 'sapper', elite: 'husk', elite2: 'boar' }, { foe: 'sling', late: 'scorpion', elite: 'geode', elite2: 'crab' },
  { foe: 'spider', late: 'archer', elite: 'beetle', elite2: 'gargoyle' }, { foe: 'imp', late: 'sapper', elite: 'shield', elite2: 'chanter' },
  { foe: 'serpent', late: 'archer', elite: 'brute', elite2: 'stag' }, { foe: 'wisp', late: 'scorpion', elite: 'crab', elite2: 'gargoyle' },
  { foe: 'jelly', late: 'hound', elite: 'chanter', elite2: 'brute' }, { foe: 'archer', late: 'imp', elite: 'stag', elite2: 'boar' },
  { foe: 'scorpion', late: 'spider', elite: 'gargoyle', elite2: 'chanter' }, { foe: 'sapper', late: 'serpent', elite: 'boar', elite2: 'stag' },
];
/** v50: every ten worlds the same kinds stand in new company, so a far world never repeats a near one. */
export const foesOf = (d: number) => { const n = FLOOR_FOES.length, i = (d - 1) % n, k = Math.floor((d - 1) / n), at = (j: number) => FLOOR_FOES[(i + j) % n]; return k ? { foe: at(0).foe, late: at(3 * k).late, elite: at(k).elite, elite2: at(5 * k + 1).elite2 } : FLOOR_FOES[i]; };

/** v108: how big the second wave is beside the first. It grows room by room: it used to come at once in room 4 and doubled the fight there. */
const second = (room: number) => room < 10 ? 0.12 + 0.08 * (room - 3) : Math.min(0.8, 0.6 + 0.03 * Math.max(0, room - 13));
/** Who comes into a room, wave by wave. */
export function wavesOf(o: { depth: number; room: number; kind: string; type: string; tutorial?: boolean; twist: Pick<Twist, 'own' | 'crowd' | 'elites'>; rnd: () => number }): string[][] {
  const { room, kind, type: rt, twist: TW, rnd: rnd0 } = o, dec = Math.floor((room - 1) / 10);
  const F = foesOf(o.depth + dec);
  const late = room % 10 === 0 || room % 10 >= 6, known = FLOOR_FOES.slice(0, Math.min(o.depth + dec, FLOOR_FOES.length)), pool = [...new Set(known.flatMap(f => f === F && !late ? [f.foe] : [f.foe, f.late]))];
  const own = o.tutorial ? [F.foe] : late ? [F.late, F.foe] : [F.foe], rest = pool.filter(k => !own.includes(k)), kinds = ['shard', ...own];
  while (rest.length && kinds.length < 4) kinds.push(rest.splice(Math.floor(rnd0() * rest.length), 1)[0]);
  if (kind === 'boss') return [['boss', ...Array.from({ length: 3 + dec }, () => 'shard')]];
  const crowded = (n: number) => TW.crowd ? Math.min(34, Math.round(n * TW.crowd)) : n; // no more bodies at once than a phone can draw
  const pickK = () => { const ws = kinds.reduce((a, k) => a + (ENEMIES[k].w ?? 1), 0); let x = rnd0() * ws; for (const k of kinds) { x -= ENEMIES[k].w ?? 1; if (x < 0) return k; } return kinds[0]; };
  if (kind === 'mini') return [['mini', ...Array.from({ length: 3 + dec }, pickK)]];
  // Room 2 of the first decade shows the floor's new foe on its own; later decades mix the new foe with a known one
  // (v18: two silhouettes a room is the genre's main variety cue).
  if (room % 10 === 2 && !TW.own) { const other = kinds.filter(k => k !== F.foe && k !== 'shard'); return [dec === 0 || !other.length ? Array.from({ length: 3 + dec }, () => F.foe) : [...Array.from({ length: 2 + dec }, () => F.foe), ...Array.from({ length: 2 }, () => other[Math.floor(rnd0() * other.length)])]]; }
  const count = o.tutorial && room === 1 ? 3 : crowded(4 + Math.floor(Math.min(room, 10) * 1.2 + Math.min(9, o.depth - 1) + Math.max(0, o.depth - 10) * 0.15) + Math.floor(Math.max(0, room - 10) / 8));
  // Elite rooms: the decade's elite with an escort (two elites in room 8 from the third decade on).
  if (kind === 'elite') {
    const w = [[room % 10 === 8 ? F.elite2 : F.elite, ...(room % 10 === 8 && dec >= 1 ? [foesOf(o.depth + dec + 1).elite] : []), ...Array.from({ length: Math.max(2, Math.round(count * 0.45)) }, pickK)]];
    if (room % 10 === 8) w.push(Array.from({ length: Math.ceil(count * 0.4) }, pickK));
    return w;
  }
  // An ambush comes in three smaller waves from the side walls, each one before the last is quite done.
  const chief = TW.elites ? [room % 2 ? F.elite : F.elite2] : [];
  if (rt === 'ambush') return [0, 1, 2].map(i => [...(i === 1 ? chief : []), ...Array.from({ length: Math.ceil(count * 0.5) }, pickK)]);
  // A bridge holds fewer foes (less room to dodge), and so does a dark room (less to see).
  const n = rt === 'bridge' ? Math.ceil(count * 0.75) : rt === 'dark' ? Math.ceil(count * 0.8) : count;
  const w: string[][] = [[...chief, ...Array.from({ length: n }, pickK)]];
  if (room >= 4) w.push(Array.from({ length: Math.ceil(n * second(room)) }, pickK));
  return w;
}

// ---------- families ----------
// Four families, one weakness each, always the same: shells break under lightning, beasts fear fire, spirits freeze, raiders sicken from
// venom. Guardians belong to none. A power that suits the foe strikes two fifths harder and its number takes the power's colour.
export type Made = 'storm' | 'fire' | 'ice' | 'venom';
export const FAMILY: Record<string, Made> = {
  geode: 'storm', shield: 'storm', beetle: 'storm', crab: 'storm', husk: 'storm',
  hound: 'fire', boar: 'fire', spider: 'fire', stag: 'fire', scorpion: 'fire', serpent: 'fire',
  shard: 'ice', wisp: 'ice', jelly: 'ice', gargoyle: 'ice',
  imp: 'venom', sling: 'venom', archer: 'venom', sapper: 'venom', brute: 'venom', chanter: 'venom',
};
export const FAMILY_NAME: Record<Made, string> = { storm: 'shells', fire: 'beasts', ice: 'spirits', venom: 'raiders' };
export const WEAK = 1.4;
export const ELEMENT_COL: Record<Made, string> = { storm: '#a9d2ff', fire: '#ff9a4a', ice: '#8fe6ff', venom: '#b4ec5a' };
/** What each power is made of; the others are plain force. */
export const POWER_ELEMENT: Record<string, Made> = { ring: 'fire', steps: 'fire', wyrm: 'fire', phoenix: 'fire', ice: 'ice', frost: 'ice', winter: 'ice', chain: 'storm', thunder: 'storm', crown: 'storm', venom: 'venom' };
/** The kinds of this floor that a power is strong against, those met first standing first. */
export function preyOf(power: string, depth: number): string[] {
  const el = POWER_ELEMENT[power]; if (!el) return [];
  const F = foesOf(depth), all = ['shard', F.foe, F.late, F.elite, F.elite2, ...FLOOR_FOES.slice(0, depth).flatMap(f => [f.foe, f.late])];
  return [...new Set(all)].filter(k => FAMILY[k] === el).slice(0, 2);
}
