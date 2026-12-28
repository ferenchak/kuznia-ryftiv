// v94 Market goods (owner 2026-12-26: "the Market must change clearly: filters, types, comfort"). What lies on the stalls, without
// any of the drawing (market.ts). Traders know who you are: every piece is laid out for one of your five, a little stronger than
// what that hero wears, so nothing on a stall is idle. Where the Market can go no higher, the best it has comes instead, for merging
// or for the furnace. Four pieces a day are cheap; the shelves beside them change every six hours and cost about twice as much.
// Limits that keep the Forge and the chests ahead: never Legendary, power up to 16 + 4 a floor, so Mythic from floor 13.
// Money: a piece never costs less than 1.06 of its worth, and the Exchange gives at most 1.045 of it back, so reselling never pays.
import { G, type CHero, type CItem } from './ctx';
import { cx } from './econ';
import { ELEMENTS, RECIPES, type El, type Rarity } from './data';
import { canWear } from './arsenal';
import { BAND, marketTop, rankOf, strikeFor } from './gearpower';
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
const tidy = (n: number) => n < 100 ? Math.round(n) : n < 1000 ? Math.round(n / 5) * 5 : Math.round(n / 50) * 50;
export const wornPower = (h: CHero | undefined, slot: string) => { const i = h && G.S.items.find(x => x.id === h.gear?.[slot]); return i ? itemPower(i as never) : 0; };
/** The strongest piece that lies free in the inventory and fits this hero. */
export const bagBest = (h: CHero | undefined, slot: string): CItem | undefined => G.S.items.filter(i => i.slot === slot && !G.worn(i.id) && !G.listed(i.id) && !!h && canWear(i, h)).sort((a, b) => itemPower(b as never) - itemPower(a as never))[0];
/** The strongest this hero could wear there now, worn or lying free: a trader does not bring what your own shelf beats. */
const ownBest = (h: CHero | undefined, slot: string) => { const b = bagBest(h, slot); return Math.max(wornPower(h, slot), b ? itemPower(b as never) : 0); };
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

/** v109: up to three pieces the traders are asked to look for. When goods come in, a wished one takes its place on the stall as long as it can be
 *  made as strong as that stall needs; it costs the same as any other. */
export const WISHES = 3;
export const wishes = (): string[] => { const w = G.S.wish; return Array.isArray(w) ? [...new Set(w.filter(k => RECIPES.some(r => r.key === k)))].slice(0, WISHES) : []; };
export const wished = (i: { name: string }) => wishes().some(k => RECIPES.find(r => r.key === k)?.name === i.name);
export function wish(key: string): boolean { const w = wishes(), has = w.includes(key); if (!has && w.length >= WISHES) return false; G.S.wish = has ? w.filter(k => k !== key) : [...w, key]; G.save(); return true; }
/** A wished piece lies on a stall and the player has not been there since it came. */
export const wishWaits = () => { if (!wishes().length) return false; const g = goods().find(x => wished(x.item)); return !!g && G.S.flags.wishSeen !== g.id; };
export const wishSeen = () => { const g = wishes().length && goods().find(x => wished(x.item)); if (g && G.S.flags.wishSeen !== g.id) { G.S.flags.wishSeen = g.id; G.save(); } };

const depth = () => cx().holdState().depth;
/** What already lies on the stalls while they are laid out: a wish fills one of them, not all. */
const laid = new Set<string>();
/** One piece for a place on a hero: as strong as asked where the Market can, else the best it has. Its rarity follows from its power (gearpower.ts). */
function piece(id: string, slot: string, want: number, r: () => number): CItem {
  const least = Math.max(BAND[0][0], Math.min(want, marketTop(depth()))), here = RECIPES.filter(x => x.slot === slot), roll = here.map(() => r()), ok = (q: number) => q >= Q0 && q <= Q1;
  // a wished piece may be up to eight points stronger than the stall asked, because heavy recipes do not exist at every power; its price follows
  let power = least, asked: typeof here[number] | undefined; const w = here.filter(x => wishes().includes(x.key) && !laid.has(x.name)).sort((a, b) => roll[here.indexOf(a)] - roll[here.indexOf(b)]);
  if (w.length) for (let p = least; p <= Math.min(least + 8, marketTop(depth())) && !asked; p++) { asked = w.find(x => ok(strikeFor(x.base, p))); if (asked) power = p; }
  const rarity = rankOf(power), all = here.map((x, i) => ({ x, q: strikeFor(x.base, power), k: roll[i] }));
  const fits = asked ? all.filter(o => o.x === asked) : all.filter(o => ok(o.q)), pick = (fits.length ? fits : all.map(o => ({ ...o, k: Math.abs(o.q - 65) }))).sort((a, b) => a.k - b.k)[0], { x } = pick, els = x.key.split('+') as El[];
  laid.add(x.name); return { id, name: x.name, slot: x.slot, rarity, quality: Math.min(Q1, Math.max(Q0, pick.q)), power, icon: x.icon, props: [...new Set(els)].map(e => `${ELEMENTS[e].prop} +${Math.round(power / els.length / 2) + rarity}`) };
}
/** Gold for a piece from the shelves: it grows with the square of its power, as levels do. */
const shelfPrice = (i: CItem) => Math.max(G.itemValue(i) * 2, i.power ** 2 * (i.power > 45 ? 3 : i.power > 24 ? 2 : 1) * 0.9);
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
  const h = shopHero(), team = five(); laid.clear(); for (const g of [...(sh.day === day ? sh.deals : []), ...(sh.w === w ? sh.gear : [])]) laid.add(g.item.name);
  if (sh.day !== day) {
    const r = G.seeded('deal94-' + day); sh.day = day;
    sh.deals = SLOTS94.map((s, i) => good(piece(`d${i}-${day}`, s, Math.max(8, Math.ceil(ownBest(h, s) * (1.04 + r() * 0.06)) + 1), r), 0.5, r));
  }
  if (sh.w !== w) {
    const r = G.seeded('shelf94-' + w); sh.w = w;
    // two of each main place: one for the hero you look at, one for whoever of the others wears least there
    sh.gear = (['weapon', 'armor', 'amulet'] as const).flatMap((s, i) => {
      const weak = team.filter(x => x !== h).sort((a, b) => wornPower(a, s) - wornPower(b, s))[0] ?? h;
      return [h, weak].map((x, j) => good(piece(`s${i}${j}-${w}`, s, Math.max(8, Math.ceil(ownBest(x, s) * (1.02 + r() * 0.06)) + 1 + j), r), 1, r));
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
