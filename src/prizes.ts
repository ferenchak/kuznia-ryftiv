// v57: the day's prize of each rift. The first win of a day in a rift brings it on top of the haul, for whoever went there. Farther
// rifts take bigger parties and keep better prizes, so a guild with more heroes has more to win. (Before v57 a hero's rarity opened it.)
import { sameDay } from './state';
import { cx, type EHero, type EItem } from './econ';
import { RIFTS, type El, type Rarity } from './data';
import { grantRelics, rollRelic } from './relics';

interface Prize { what: string; pic: string; give(heroes: EHero[]): string[] }
interface Deps { weapon(r: Rarity, cls: string): EItem; addItem(i: EItem): void; gearChest(): void }
let d: Deps; export const prizeInit = (x: Deps) => { d = x; };
const ore = (id: string, r: Rarity, n: number) => { const els = RIFTS.find(x => x.id === id)!.els; for (let i = 0; i < n; i++) cx().addMat(els[i % els.length] as El, r); };
const relic = (luck: number) => grantRelics([rollRelic(luck)]).map(r => `the relic ${r.name}`);
const key = () => { const S = cx().S(); S.bkeys = (S.bkeys ?? 0) + 1; return 'a Guild key'; };
const dust = (n: number) => { const S = cx().S(); S.dust = (S.dust ?? 0) + n; return `${n} dust`; };
const glass = (n: number) => { const S = cx().S(); S.glass = (S.glass ?? 0) + n; return `${n} Minisol`; };
export const PRIZES: Record<string, Prize> = {
  rust: { what: 'A relic and 40 dust', pic: 'v44/r-dust', give: () => [...relic(2), dust(40)] },
  prism: { what: '3 Rare ore and 60 dust', pic: 'v44/r-ore', give: () => { ore('prism', 1, 3); return ['3 Rare ore', dust(60)]; } },
  bell: { what: 'A Guild key and a relic', pic: 'v44/r-key', give: () => [key(), ...relic(4)] },
  hollow: { what: 'A Gear chest and 3 Mythic ore', pic: 'v44/chest-gear-s', give: () => { d.gearChest(); ore('hollow', 2, 3); return ['a Gear chest', '3 Mythic ore']; } },
  spire: { what: 'A Guild key, 3 Mythic ore and 3 Minisol', pic: 'v44/r-minisol', give: () => { ore('spire', 2, 3); return [key(), '3 Mythic ore', glass(3)]; } },
  crack: { what: 'A Mythic weapon, a Guild key and 8 Minisol', pic: 'v37/pw-blade', give: hs => { const w = d.weapon(2, hs[0]?.cls ?? 'warden'); d.addItem(w); return [w.name, key(), glass(8)]; } },
};
const flag = (id: string) => `sealed-${id}`; // the name it had as a sealed way: one taken today stays taken
export const prizeTaken = (id: string) => sameDay(cx().S().flags, flag(id));
export const spendPrize = (id: string) => { cx().S().flags[flag(id)] = cx().dayKey(); };
/** The first win of the day: gives the prize, once. */
export function givePrize(id: string, heroes: EHero[]) { if (prizeTaken(id)) return ''; spendPrize(id); return PRIZES[id].give(heroes).join(', '); }
export const freePrize = (id: string) => { delete cx().S().flags[flag(id)]; };
