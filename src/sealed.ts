// v42 (owner): what a raid brings, said plainly, and the sealed ways. Every rift has an open road and one sealed way:
// a door that opens once a day for a hero of enough rarity, with a prize that is always there. Both kinds of raid use
// it, the one you send (raids.ts) and the one on the map (raidmap.ts), so a rift opened in one is spent in the other.
import { sameDay } from './state';
import { cx, chips, type EHero, type EItem, type Reward } from './econ';
import { RIFTS, TIER, TIER_COLOR, type El, type HeroClass, type Rarity, type Tier } from './data';
import { pipsHTML } from './grid';
import { armIcon } from './arsenal';
import { img } from './cards';
import { ICON, svg } from './icons';
import { grantRelics, rollRelic } from './relics';

interface Way { need: Tier; prize: string; pic: string; give(heroes: EHero[]): string[] }
interface Deps { weapon(r: Rarity, cls: string): EItem; addItem(i: EItem): void; gearChest(): void; scroll(): string }
let d: Deps; export const sealedInit = (x: Deps) => { d = x; };
const ore = (id: string, r: Rarity, n: number) => { const els = RIFTS.find(x => x.id === id)!.els; for (let i = 0; i < n; i++) cx().addMat(els[i % els.length] as El, r); };
const relic = (luck: number) => grantRelics([rollRelic(luck)]).map(r => `the relic ${r.name}`);
const keys = (n: number) => { const S = cx().S(); S.bkeys = (S.bkeys ?? 0) + n; return n === 1 ? 'a Guild key' : `${n} Guild keys`; };
const dust = (n: number) => { const S = cx().S(); S.dust = (S.dust ?? 0) + n; return `${n} dust`; };
export const WAYS: Record<string, Way> = {
  rust: { need: 1, prize: 'A relic and 40 dust', pic: 'v44/r-dust', give: () => [...relic(2), dust(40)] },
  prism: { need: 2, prize: '3 Rare ore and 60 dust', pic: 'v44/r-ore', give: () => { ore('prism', 1, 3); return ['3 Rare ore', dust(60)]; } },
  bell: { need: 2, prize: 'A Guild key and a relic', pic: 'v44/r-key', give: () => [keys(1), ...relic(4)] },
  hollow: { need: 3, prize: '3 Mythic ore and a recipe scroll (80 dust once you know them all)', pic: 'v44/r-ore', give: () => { ore('hollow', 2, 3); const s = d.scroll(); return ['3 Mythic ore', s ? `the scroll of ${s}` : dust(80)]; } },
  spire: { need: 3, prize: 'A Gear chest and a Guild key', pic: 'v44/r-key', give: () => { d.gearChest(); return ['a Gear chest', keys(1)]; } },
  crack: { need: 4, prize: 'A Mythic weapon for the hero who opens it, and 2 Guild keys', pic: 'v37/pw-blade', give: hs => { const h = hs.find(x => x.rarity >= 4) ?? hs[0], w = d.weapon(2, h?.cls ?? 'warden'); d.addItem(w); return [w.name, keys(2)]; } },
};
/** A sealed way takes half as long again. */
export const SEALED_TIME = 1.5;
const flag = (id: string) => `sealed-${id}`;
export const sealedUsed = (id: string) => sameDay(cx().S().flags, flag(id));
export const canOpen = (id: string, heroes: { rarity: number }[]) => heroes.some(h => h.rarity >= WAYS[id].need);
export const spendSealed = (id: string) => { cx().S().flags[flag(id)] = cx().dayKey(); };
export const givePrize = (id: string, heroes: EHero[]) => WAYS[id].give(heroes).join(' and ');

/** The two ways into a rift as two choices. `road` is what the open road brings; `t` are the two times. */
export function waysHTML(id: string, heroes: { rarity: number; cls?: string }[], sealed: boolean, road: { ore: [number, number]; r: Reward; best: string }, t: [string, string]) {
  const w = WAYS[id], used = sealedUsed(id), ok = canOpen(id, heroes) && !used, x = RIFTS.find(q => q.id === id)!, span = road.ore[0] === road.ore[1] ? `${road.ore[0]}` : `${road.ore[0]} to ${road.ore[1]}`;
  const brings = `<span class="wy-b">${x.els.map(e => cx().matImg(e as El)).join('')}<b>${span} ore</b>${chips(road.r)}</span>`;
  return `<div class="wy" role="radiogroup" aria-label="Which way">
    <button role="radio" aria-checked="${!sealed}" class="wy-c ${sealed ? '' : 'on'}" data-way="open"><span class="wy-t"><b>Open road</b><small>${t[0]}</small></span>${brings}<small class="wy-n">${road.best}</small></button>
    <button role="radio" aria-checked="${sealed}" class="wy-c seal ${sealed ? 'on' : ''} ${ok ? '' : 'no'}" data-way="sealed" ${ok ? '' : 'aria-disabled="true"'} style="--tc:${TIER_COLOR[w.need]}"><span class="wy-t"><b>Sealed way</b><small>${t[1]}</small></span>
      <span class="wy-p"><i class="wy-i">${id === 'crack' ? img(`item-${armIcon((heroes.find(h => h.rarity >= 4) ?? heroes[0])?.cls as HeroClass ?? 'warden', 2)}-sm`) : `<img src="/img/${w.pic}.webp?v=1" alt="">`}</i><b>${w.prize}</b></span><small class="wy-n">${used ? 'Opened today. It seals again until tomorrow.' : `<span class="wy-k ${ok ? 'ok' : ''}">${ok ? '' : svg(ICON.lock, 14)}${pipsHTML(w.need)}${ok ? 'Your squad can open it' : `Needs ${w.need === 1 ? 'an' : 'a'} ${TIER[w.need]} hero${w.need < 4 ? ' or better' : ''} in the squad`}</span>Once a day, on top of the road's haul.${ok ? '' : ' Raise a hero on their card in Heroes.'}`}</small></button></div>`;
}
export const wayWhy = (id: string) => sealedUsed(id) ? 'This way is sealed until tomorrow.' : `Only ${WAYS[id].need === 1 ? 'an' : 'a'} ${TIER[WAYS[id].need]} hero${WAYS[id].need < 4 ? ' or better' : ''} can open this way.`;
/** On a rift's name: the rarity its sealed way asks for, or that it is spent today. */
export const wayTag = (id: string, squad?: { rarity: number }[]) => { const n = WAYS[id].need, used = sealedUsed(id); return `<small class="wy-tag" style="--tc:${TIER_COLOR[n]}">${used ? 'Sealed today' : `<i class="wy-l ${squad && canOpen(id, squad) ? 'ok' : ''}">${svg(ICON.lock, 11)}</i>${pipsHTML(n)}<span>${TIER[n]} way</span>`}</small>`; };
