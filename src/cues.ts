// Every sound the game knows: which recordings a cue picks from, how loud, how much it may vary. The engine that plays
// them is sound.ts. Prompts and the way files were made: art-src/sfx/prompts.md (menus), art-src/sfx58 (the fight).
export interface Voice {
  /** takes picked at random, never the same one twice running */ f: string[];
  vol: number; rate?: number; /** random pitch spread */ vary?: number;
  /** least seconds between two plays */ gap?: number;
  /** how many may sound at once (fight cues), and what gives way first when the hall is full */ max?: number; rank?: number;
  /** how far the music steps back, 0..1 */ duck?: number;
}
const n = (name: string, k: number) => Array.from({ length: k }, (_, i) => `${name}${i + 1}`);
export const MENU = {
  tap: { f: ['tap1', 'tap2'], vol: 0.42, vary: 0.03, gap: 0.04 },
  tick: { f: ['tap1', 'tap2'], vol: 0.3, rate: 1.7, vary: 0.05, gap: 0.03 },
  coin: { f: ['coin1', 'coin2'], vol: 0.52, vary: 0.08, gap: 0.06 },
  equip: { f: ['equip1', 'equip2'], vol: 0.5, vary: 0.05 },
  item: { f: ['item1', 'item2'], vol: 0.45, vary: 0.1, gap: 0.05 },
  loot: { f: ['loot'], vol: 0.55 },
  good: { f: ['good'], vol: 0.45, gap: 0.15 },
  bad: { f: ['bad'], vol: 0.5 },
  epic: { f: ['reveal'], vol: 0.5, vary: 0.02, duck: 0.5 },
  go: { f: ['go'], vol: 0.5 },
  alert: { f: ['alert'], vol: 0.5 },
  hit: { f: ['hit1', 'hit2'], vol: 0.6, vary: 0.05 },
  hitGood: { f: ['hitgood1', 'hitgood2'], vol: 0.6, vary: 0.03 },
  gate: { f: ['gate'], vol: 0.6 },
  drop: { f: ['drop'], vol: 0.85, duck: 0.3 },
  thump: { f: ['drop'], vol: 0.45, rate: 1.25 },
  bolt: { f: ['bolt1', 'bolt2', 'bolt3'], vol: 0.65 },
  dial: { f: ['dial'], vol: 0.45 },
  swell: { f: ['swell'], vol: 0.55 }, // the chime of `reveal` played backwards: air drawn in before the lid
  lid: { f: ['lid'], vol: 0.7, duck: 0.4 },
  reveal: { f: ['reveal'], vol: 0.65, duck: 0.6 },
  legend: { f: ['legend'], vol: 0.8, duck: 0.8 },
  build: { f: ['build'], vol: 0.6 },
  done: { f: ['done'], vol: 0.65 },
  land: { f: ['land'], vol: 0.8 },
} satisfies Record<string, Voice>;

/** v58: the fight. Loudness order: guardian and own wounds, then the hero's weapon, deaths, foes, steps. */
export const FIGHT = {
  // the hero's weapon as it leaves the hand
  hammer: { f: n('hammer', 4), vol: 0.5, vary: 0.07, gap: 0.08, max: 2, rank: 3 },
  blade: { f: n('blade', 3), vol: 0.42, vary: 0.08, gap: 0.08, max: 2, rank: 3 },
  dagger: { f: n('dagger', 4), vol: 0.36, vary: 0.09, gap: 0.05, max: 3, rank: 3 },
  pistol: { f: n('pistol', 4), vol: 0.34, vary: 0.06, gap: 0.05, max: 3, rank: 3 },
  bow: { f: n('bow', 3), vol: 0.44, vary: 0.06, gap: 0.05, max: 3, rank: 3 },
  flask: { f: n('flask', 2), vol: 0.38, vary: 0.07, gap: 0.06, max: 2, rank: 3 },
  orb: { f: n('orb', 3), vol: 0.36, vary: 0.07, gap: 0.05, max: 3, rank: 3 },
  rune: { f: n('rune', 2), vol: 0.34, vary: 0.05, gap: 0.05, max: 2, rank: 3 },
  // what it lands on
  hitFlesh: { f: n('hflesh', 4), vol: 0.32, vary: 0.12, gap: 0.045, max: 4, rank: 2 },
  hitStone: { f: n('hstone', 4), vol: 0.38, vary: 0.12, gap: 0.045, max: 4, rank: 2 },
  hitShell: { f: n('hshell', 4), vol: 0.35, vary: 0.12, gap: 0.045, max: 4, rank: 2 },
  crit: { f: n('crit', 4), vol: 0.5, vary: 0.06, gap: 0.09, max: 2, rank: 4 },
  glass: { f: n('glass', 4), vol: 0.42, vary: 0.08, gap: 0.08, max: 2, rank: 3 },
  // how each kind dies
  dieShard: { f: n('dshard', 4), vol: 0.5, vary: 0.1, gap: 0.06, max: 3, rank: 3 },
  dieBeast: { f: n('dbeast', 4), vol: 0.5, vary: 0.1, gap: 0.06, max: 3, rank: 3 },
  dieBug: { f: n('dbug', 4), vol: 0.5, vary: 0.1, gap: 0.06, max: 3, rank: 3 },
  dieSlime: { f: n('dslime', 4), vol: 0.52, vary: 0.1, gap: 0.06, max: 3, rank: 3 },
  dieStone: { f: n('dstone', 4), vol: 0.55, vary: 0.08, gap: 0.06, max: 3, rank: 4 },
  dieGhost: { f: n('dghost', 4), vol: 0.46, vary: 0.1, gap: 0.06, max: 3, rank: 3 },
  dieBig: { f: n('dbig', 3), vol: 0.95, vary: 0.04, gap: 0.5, max: 1, rank: 9, duck: 0.7 },
  fallBig: { f: n('fallbig', 3), vol: 0.9, vary: 0.05, gap: 0.3, max: 1, rank: 9 },
  // the foes
  foeShot: { f: n('fshot', 4), vol: 0.26, vary: 0.12, gap: 0.1, max: 3, rank: 1 },
  foeGrowl: { f: n('fgrowl', 4), vol: 0.3, vary: 0.14, gap: 0.45, max: 2, rank: 1 },
  // v124: a voice for each way a foe attacks (foefx.ts), made of the takes that are there, quieter than the hero's own
  foeFire: { f: n('pfire', 3), vol: 0.26, rate: 1.45, vary: 0.1, gap: 0.12, max: 2, rank: 1 },
  foeStorm: { f: n('pstorm', 3), vol: 0.24, rate: 1.5, vary: 0.1, gap: 0.12, max: 2, rank: 1 },
  foeGem: { f: n('dshard', 4), vol: 0.26, rate: 1.3, vary: 0.1, gap: 0.1, max: 2, rank: 1 },
  foeBow: { f: n('bow', 3), vol: 0.34, rate: 0.82, vary: 0.06, gap: 0.08, max: 2, rank: 1 },
  foeAcid: { f: n('dslime', 4), vol: 0.32, rate: 1.25, vary: 0.12, gap: 0.12, max: 2, rank: 1 },
  foeVoid: { f: n('pvoid', 3), vol: 0.24, rate: 1.3, vary: 0.08, gap: 0.12, max: 2, rank: 1 },
  foeWeb: { f: n('flask', 2), vol: 0.32, rate: 1.4, vary: 0.1, gap: 0.12, max: 2, rank: 1 },
  foeClaw: { f: n('dagger', 4), vol: 0.26, rate: 0.72, vary: 0.12, gap: 0.12, max: 2, rank: 1 },
  foeBell: { f: n('ward', 3), vol: 0.42, rate: 0.5, vary: 0.04, gap: 0.3, max: 1, rank: 2 },
  slam: { f: n('slam', 4), vol: 0.6, vary: 0.08, gap: 0.12, max: 2, rank: 6 },
  roar: { f: n('roar', 4), vol: 0.75, vary: 0.05, gap: 1.2, max: 1, rank: 8, duck: 0.5 },
  rise: { f: n('rise', 3), vol: 0.36, vary: 0.1, gap: 0.25, max: 2, rank: 1 },
  // the hero
  wound: { f: n('wound', 4), vol: 0.62, vary: 0.06, gap: 0.15, max: 2, rank: 8 },
  ward: { f: n('ward', 3), vol: 0.45, vary: 0.06, gap: 0.12, max: 2, rank: 5 },
  step: { f: n('step', 4), vol: 0.2, vary: 0.1, gap: 0.16, max: 2, rank: 0 },
  fallen: { f: ['fallen'], vol: 0.8, rank: 9, duck: 0.9 },
  // superpowers, by what they are made of
  powFire: { f: n('pfire', 3), vol: 0.75, vary: 0.05, gap: 0.2, max: 2, rank: 7, duck: 0.4 },
  powIce: { f: n('pice', 3), vol: 0.75, vary: 0.05, gap: 0.2, max: 2, rank: 7, duck: 0.4 },
  powStorm: { f: n('pstorm', 3), vol: 0.75, vary: 0.05, gap: 0.2, max: 2, rank: 7, duck: 0.4 },
  powLight: { f: n('plight', 3), vol: 0.65, vary: 0.05, gap: 0.2, max: 2, rank: 7, duck: 0.3 },
  powSteel: { f: n('psteel', 3), vol: 0.75, vary: 0.05, gap: 0.2, max: 2, rank: 7, duck: 0.4 },
  powVoid: { f: n('pvoid', 3), vol: 0.6, vary: 0.05, gap: 0.2, max: 2, rank: 7, duck: 0.4 },
  win: { f: ['win'], vol: 0.7, rank: 9, duck: 1 },
  level: { f: ['level'], vol: 0.55, rank: 7, duck: 0.5 },
  reel: { f: n('reel', 2), vol: 0.22, vary: 0.05, gap: 0.05, max: 2, rank: 4 },
} satisfies Record<string, Voice>;

/** v58: the Pyre, the raids, the Town. */
export const PLACE = {
  flame: { f: n('flame', 3), vol: 0.75, vary: 0.05, duck: 0.6 },
  horn: { f: ['horn'], vol: 0.6, duck: 0.5 },
  march: { f: ['march'], vol: 0.5 },
} satisfies Record<string, Voice>;
export type Cue = keyof typeof MENU | keyof typeof FIGHT | keyof typeof PLACE;
export const CUES: Record<Cue, Voice> = { ...MENU, ...FIGHT, ...PLACE };
