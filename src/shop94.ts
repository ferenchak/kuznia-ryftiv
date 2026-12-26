// v94 Market goods (owner 2026-12-26: "the Market must change clearly: filters, types, comfort"). What lies on the stalls, without
// any of the drawing (market.ts). Traders know who you are: every piece is laid out for one of your five, a little stronger than
// what that hero wears, so nothing on a stall is idle. Where the Market can go no higher, the best it has comes instead, for merging
// or for the furnace. Four pieces a day are cheap; the shelves beside them change every six hours and cost about twice as much.
// Limits that keep the Forge and the chests ahead: never Legendary, Mythic from floor 11 only, power up to 16 + 4 a floor.
// Money: a piece never costs less than 1.06 of its worth, and the Exchange gives at most 1.045 of it back, so reselling never pays.
import { G, type CHero, type CItem } from './ctx';
import { cx } from './econ';
import { ELEMENTS, RECIPES, type El, type Rarity } from './data';
import { canWear } from './arsenal';
import { five } from './five59';
import { itemPower } from './upgrades';

export const SLOTS94 = ['weapon', 'armor', 'amulet', 'tool'] as const;
export const WINDOW = 6 * 36e5;
export interface Good { id: string; item: CItem; price: number; by: string }
export interface OreLot { id: string; el: El; r: Rarity; n: number; price: number }
export interface Shop94 { day: string; w: number; deals: Good[]; gear: Good[]; ore: OreLot[] }

/** Other guilds that trade here; the inventory names them as the seller of a piece. */
export const GEAR_GUILDS = ['Ashen Lanterns', 'Copper Choir', 'The Ninth Gate', 'Saltmarsh Wardens', 'Hollow Bell Company', 'Grey Ferrymen'];
const Q0 = 35, Q1 = 95;
const powerOf = (base: number, r: number, q: number) => Math.round(base * (1 + r * 0.6) * (0.5 + q / 100));
const tidy = (n: number) => n < 100 ? Math.round(n) : n < 1000 ? Math.round(n / 5) * 5 : Math.round(n / 50) * 50;
export const wornPower = (h: CHero | undefined, slot: string) => { const i = h && G.S.items.find(x => x.id === h.gear?.[slot]); return i ? itemPower(i as never) : 0; };
/** The strongest this hero could wear there now, worn or lying free: a trader does not bring what your own shelf beats. */
const ownBest = (h: CHero | undefined, slot: string) => Math.max(wornPower(h, slot), ...G.S.items.filter(i => i.slot === slot && !G.worn(i.id) && !G.listed(i.id) && !!h && canWear(i, h)).map(i => itemPower(i as never)));
/** The highest rarity this hero has for a place: a trader never offers a lower one as the better piece. */
const ownRank = (h: CHero | undefined, slot: string) => Math.max(0, ...G.S.items.filter(i => i.slot === slot && !G.listed(i.id) && (h?.gear?.[slot] === i.id || (!G.worn(i.id) && !!h && canWear(i, h)))).map(i => i.rarity));
/** What a piece would add to this hero, against what the hero wears in that place. */
export const gainFor = (i: CItem, h: CHero | undefined) => !h || !canWear(i, h) ? 0 : itemPower(i as never) - wornPower(h, i.slot);
/** The hero the Market is looked at for: the one whose gear is open, when that is one of the five, else the first of them. */
export const shopHero = () => { const l = five(), h = G.gearHero(); return l.find(x => x.id === h?.id) ?? l[0] ?? h; };
/** Who gains most from a piece. The chosen hero comes first whenever it helps that hero at all. */
export function bestUse(i: CItem, h = shopHero()): { h: CHero; gain: number } | null {
  const own = gainFor(i, h); if (h && own > 0) return { h, gain: own };
  const o = five().filter(x => x !== h).map(x => ({ h: x, gain: gainFor(i, x) })).sort((a, b) => b.gain - a.gain)[0];
  return o && o.gain > 0 ? o : null;
}

const depth = () => cx().holdState().depth;
/** One piece for a place on a hero: as strong as asked where the Market can, else the best it has. */
function piece(id: string, slot: string, want: number, low: number, r: () => number): CItem {
  const d = depth(), top = d >= 11 ? 2 : d >= 3 ? 1 : 0, cap = 16 + 4 * d, all = RECIPES.filter(x => x.slot === slot).map(x => ({ x, k: r() })).sort((a, b) => a.k - b.k).map(o => o.x);
  let pick: { x: (typeof RECIPES)[number]; r: number; q: number } | undefined;
  // every rarity that can be exactly that strong is a fair candidate, so the stalls show more than one colour; never below the rarity already owned
  const fit = want > cap ? [] : all.flatMap(x => [0, 1, 2].slice(0, top + 1).filter(k => k >= low && powerOf(x.base, k, Q0) <= want && powerOf(x.base, k, Q1) >= want).map(k => ({ x, r: k })));
  if (fit.length) { const f = fit[Math.floor(r() * fit.length)]; let q = Q0; while (powerOf(f.x.base, f.r, q) < want) q++; pick = { ...f, q }; }
  else if (want < 12 && !low && want <= cap) { const x = [...all].sort((a, b) => a.base - b.base)[0]; pick = { x, r: 0, q: Q0 }; }
  if (!pick) { const x = all.find(y => powerOf(y.base, top, Q0) <= cap) ?? [...all].sort((a, b) => a.base - b.base)[0]; let q = Q1; while (q > Q0 && powerOf(x.base, top, q) > cap) q--; pick = { x, r: top, q }; }
  const { x, r: rarity, q } = pick, power = powerOf(x.base, rarity, q), els = x.key.split('+') as El[];
  return { id, name: x.name, slot: x.slot, rarity: rarity as Rarity, quality: q, power, icon: x.icon, props: [...new Set(els)].map(e => `${ELEMENTS[e].prop} +${Math.round(power / els.length / 2) + rarity}`) };
}
/** Gold for a piece from the shelves: it grows with the square of its power, as levels do. */
const shelfPrice = (i: CItem) => Math.max(G.itemValue(i) * 2, i.power ** 2 * (1 + i.rarity) * 0.9);
const good = (item: CItem, k: number, r: () => number): Good => ({ id: item.id, item, by: GEAR_GUILDS[Math.floor(r() * GEAR_GUILDS.length)], price: Math.max(Math.ceil(G.itemValue(item) * 1.06), tidy(shelfPrice(item) * k * (0.92 + r() * 0.16))) });
const ORE_GOLD = [80, 500, 4000, 0], ORE_N = [5, 3, 1, 0];

/** A save can be pasted or damaged: one odd entry and the stalls are laid out anew. */
const whole = (n: unknown, top = 1e7) => Number.isFinite(n) && (n as number) > 0 && (n as number) <= top;
const soundItem = (i: CItem | undefined) => !!i && typeof i.name === 'string' && (SLOTS94 as readonly string[]).includes(i.slot) && [0, 1, 2].includes(i.rarity) && whole(i.power, 200) && Number.isFinite(i.icon) && Array.isArray(i.props) && !i.plus && !i.cls;
const sound = (s: Shop94 | undefined): s is Shop94 => !!s && Array.isArray(s.deals) && Array.isArray(s.gear) && Array.isArray(s.ore)
  && [...s.deals, ...s.gear].every(g => !!g && typeof g.id === 'string' && soundItem(g.item) && whole(g.price) && g.price >= G.itemValue(g.item) * 1.05)
  && s.ore.every(o => !!o && typeof o.id === 'string' && o.el in ELEMENTS && [0, 1, 2].includes(o.r) && whole(o.price) && o.n === ORE_N[o.r]);
/** Stalls are laid out once and kept in the save, so what you wear later does not change them under your hand. */
export function shop(): Shop94 {
  const S = G.S as typeof G.S & { shop94?: Shop94 }, day = G.dayKey(), w = Math.floor(Date.now() / WINDOW);
  const old = S.shop94, sh: Shop94 = sound(old) ? old : (S.shop94 = { day: '', w: 0, deals: [], gear: [], ore: [] });
  if (sh.day === day && sh.w === w) return sh;
  const h = shopHero(), team = five();
  if (sh.day !== day) {
    const r = G.seeded('deal94-' + day); sh.day = day;
    sh.deals = SLOTS94.map((s, i) => good(piece(`d${i}-${day}`, s, Math.max(8, Math.ceil(ownBest(h, s) * (1.04 + r() * 0.06)) + 1), ownRank(h, s), r), 0.5, r));
  }
  if (sh.w !== w) {
    const r = G.seeded('shelf94-' + w); sh.w = w;
    // two of each main place: one for the hero you look at, one for whoever of the others wears least there
    sh.gear = (['weapon', 'armor', 'amulet'] as const).flatMap((s, i) => {
      const weak = team.filter(x => x !== h).sort((a, b) => wornPower(a, s) - wornPower(b, s))[0] ?? h;
      return [h, weak].map((x, j) => good(piece(`s${i}${j}-${w}`, s, Math.max(8, Math.ceil(ownBest(x, s) * (1.02 + r() * 0.06)) + 1 + j), ownRank(x, s), r), 1, r));
    });
    // three lots of ore: what the stores hold least of
    const few = (Object.keys(ELEMENTS) as El[]).map(el => ({ el, n: cx().oreHave(el, 0) + r() })).sort((a, b) => a.n - b.n).map(o => o.el), top = depth() >= 11 ? 2 : 1;
    sh.ore = [0, 1, top].map((k, i) => ({ id: `o${i}-${w}`, el: few[i], r: k as Rarity, n: ORE_N[k], price: tidy(ORE_GOLD[k] * ORE_N[k] * (0.9 + r() * 0.2)) }));
  }
  G.save(); return sh;
}
export const goods = () => { const s = shop(); return [...s.deals, ...s.gear]; };
/** How long until the shelves change. */
export const shelfLeft = () => WINDOW - Date.now() % WINDOW;
export const dayLeft = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - d.getTime(); };

/** Buys a piece; the item now in the inventory, or null when the gold is short or it is gone. */
export function takeGood(id: string): CItem | null {
  const S = G.S, s = shop(), g = goods().find(x => x.id === id); if (!g || S.gold < g.price) return null;
  S.gold -= g.price; s.deals = s.deals.filter(x => x.id !== id); s.gear = s.gear.filter(x => x.id !== id);
  const it: CItem = { ...g.item, id: G.uidGen(), by: g.by }; S.items.push(it);
  (S.trades ??= []).unshift({ at: Date.now(), text: `Bought ${it.name} from ${g.by} for ${g.price} gold.` });
  G.save(); return it;
}
export function takeOre(id: string): OreLot | null {
  const S = G.S, s = shop(), o = s.ore.find(x => x.id === id); if (!o || S.gold < o.price) return null;
  S.gold -= o.price; s.ore = s.ore.filter(x => x.id !== id); cx().addMat(o.el, o.r, o.n);
  (S.trades ??= []).unshift({ at: Date.now(), text: `Bought ${o.n} ${ELEMENTS[o.el].name.toLowerCase()} ore for ${o.price} gold.` });
  G.save(); return o;
}

// ---------- selling ----------
/** Free pieces that none of the five would be stronger with, and that are not two or three alike waiting for a merge. */
export function spare(mates: (id: string) => CItem[]) {
  const free = G.S.items.filter(i => !G.listed(i.id) && !G.worn(i.id));
  return free.filter(i => !bestUse(i) && mates(i.id).length < 2);
}
