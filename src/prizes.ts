// v57: the day's prize of each rift. The first win of a day in a rift brings it on top of the haul, for whoever went there. Farther
// rifts take bigger parties and keep better prizes, so a guild with more heroes has more to win. (Before v57 a hero's rarity opened it.)
import { sameDay } from './state';
import { cx, type EHero, type EItem } from './econ';
import { RIFTS, type El, type Rarity } from './data';
import { grantRelics, rollRelic } from './relics';

/** v146: what a prize gave, for the tiles of the haul. */
export interface Won { ore?: [El, Rarity][]; relics?: ReturnType<typeof grantRelics>; dust?: number; glass?: number; gear?: boolean; item?: EItem }
interface Prize { what: string; pic: string; give(heroes: EHero[]): Won }
interface Deps { weapon(r: Rarity, cls: string): EItem; addItem(i: EItem): void; gearChest(): void }
let d: Deps; export const prizeInit = (x: Deps) => { d = x; };
const ore = (id: string, r: Rarity, n: number) => { const els = RIFTS.find(x => x.id === id)!.els, got = Array.from({ length: n }, (_, i) => [els[i % els.length] as El, r] as [El, Rarity]); for (const [e, q] of got) cx().addMat(e, q); return got; };
const relic = (luck: number) => grantRelics([rollRelic(luck)]);
const dust = (n: number) => { const S = cx().S(); S.dust = (S.dust ?? 0) + n; return n; };
const glass = (n: number) => { const S = cx().S(); S.glass = (S.glass ?? 0) + n; return n; };
export const PRIZES: Record<string, Prize> = {
  rust: { what: 'A relic and 40 dust', pic: 'v44/r-dust', give: () => ({ relics: relic(2), dust: dust(40) }) },
  prism: { what: '3 Rare ore and 60 dust', pic: 'v44/r-ore', give: () => ({ ore: ore('prism', 1, 3), dust: dust(60) }) },
  bell: { what: 'A relic and 90 dust', pic: 'v44/r-dust', give: () => ({ relics: relic(4), dust: dust(90) }) },
  hollow: { what: 'A Gear chest and 3 Mythic ore', pic: 'v44/chest-gear-s', give: () => { d.gearChest(); return { gear: true, ore: ore('hollow', 2, 3) }; } },
  spire: { what: '4 Mythic ore and 4 Minisol', pic: 'v44/r-minisol', give: () => ({ ore: ore('spire', 2, 4), glass: glass(4) }) },
  crack: { what: 'A Mythic weapon, 120 dust and 8 Minisol', pic: 'v37/pw-blade', give: hs => { const w = d.weapon(2, hs[0]?.cls ?? 'warden'); d.addItem(w); return { item: w, dust: dust(120), glass: glass(8) }; } },
};
const flag = (id: string) => `sealed-${id}`; // the name it had as a sealed way: one taken today stays taken
export const prizeTaken = (id: string) => sameDay(cx().S().flags, flag(id));
export const spendPrize = (id: string) => { cx().S().flags[flag(id)] = cx().dayKey(); };
/** The first win of the day: gives the prize, once. */
export function givePrize(id: string, heroes: EHero[]): Won | null { if (prizeTaken(id)) return null; spendPrize(id); return PRIZES[id].give(heroes); }
export const freePrize = (id: string) => { delete cx().S().flags[flag(id)]; };
