// v94 Market (owner 2026-12-26: "the Market must change clearly: filters, types, comfort"). One row of pictures picks the type, one
// switch leaves only what makes your hero stronger, every tile says what the piece is good for, and a tap opens the comparison with
// what is worn. The goods and their prices are in shop94.ts. Sell takes several pieces at once.
// v114 (owner 2026-12-27): heroes are bought and sold here for a great deal of gold (heromarket114.ts). Blades are still hired for a day (hire.ts).
// Chests and Guild keys are bound and never listed; gold never turns into SOL.
import './market94.css';
import { bindHeroes, buyHeroes, sellHeroes, shelfCount, shelfFace } from './heromarket114';
import { hire, hireWhy } from './hire';
import { seatFor } from './muster';
import { G, type CHero, type CItem } from './ctx';
import { CLASSES, ELEMENTS, HEROES, KEY_LIMIT_PER_WALLET, kindName, oreName, RARITY, RECIPES, RARITY_COLOR, RARITY_TIER, shortName, SlotName, slotName, TIER, TIER_COLOR, type HeroClass } from './data';
import { DEVNET_KEY_PRICE, signText } from './chain';
import { TEST } from './server106';
import { cx, fmtLeft, glassIcon } from './econ';
import { sfx } from './sound';
import { track } from './analytics';
import { faceImg } from './avatars';
import { five } from './five59';
import { itemEl, itemPower } from './upgrades';
import { perkOf } from './perks';
import { mergeMates } from './inventory';
import { climb } from './answer69';
import { showPower } from './levelup69';
import { bagBest, bestUse, dayLeft, gainFor, GEAR_GUILDS, goods, shelfLeft, shop, shopHero, spare, takeGood, takeOre, wish, wished, wishes, wishSeen, WISHES, type Good, type OreLot } from './shop94';
import { bindFilters, classMark, closeBtn, coin, esc, glyph, limg, refreshSheet, segHTML, selectHTML, sheet } from './grid';

export { GEAR_GUILDS };

// Minisol (premium.ts, the economy engineer's file) is optional at build time: if it exists, its pack sheet gets a tile.
const premiumMod = import.meta.glob('./premium.ts') as Record<string, () => Promise<Record<string, unknown>>>;
let premium: Record<string, unknown> | null = null;
for (const k in premiumMod) premiumMod[k]().then(m => { premium = m; if (location.hash === '#market') G.render(); }).catch(() => {});

type Kind = 'all' | 'hero' | 'weapon' | 'armor' | 'charm' | 'ore' | 'blade';
let mode: 'buy' | 'sell' = 'buy', kind: Kind = 'all', mine = false, sort: 'gain' | 'price' | 'rarity' = 'gain', sells: 'gear' | 'hero' = 'gear';
const picked = new Set<string>();

// ---------- pictures ----------
interface L { id: string; kind: 'hero' | 'item'; name: string; tier: number; tc: string; rname: string; price: number; power: number; cls?: HeroClass; seller: string; art: string; at: number; hero?: CHero; item?: CItem }
const heroL = (h: CHero, price: number, seller: string, id: string, at: number): L =>
  ({ id, kind: 'hero', name: h.name, tier: h.rarity, tc: TIER_COLOR[h.rarity], rname: TIER[h.rarity], price, power: G.heroPower(h), cls: h.cls, seller, art: heroArtHTML(h), at, hero: h });
const itemL = (i: CItem, price: number, seller: string, id: string, at: number): L =>
  ({ id, kind: 'item', name: i.name, tier: RARITY_TIER[i.rarity] ?? 0, tc: RARITY_COLOR[i.rarity], rname: RARITY[i.rarity], price, power: itemPower(i as never), seller, art: itemArtHTML(i), at, item: i });
export const heroArtHTML = (h: { cls: HeroClass; hid?: string; name: string; rarity: number }) => `<span class="g16-bd bg59 t${h.rarity}" aria-hidden="true"></span>${limg(G.heroCut(h), 'g16-hero', '')}`;
export const itemArtHTML = (i: { icon: number; slot: string }) => `${glyph(i.slot)}${limg(`item-${i.icon}-sm`, 'g16-item', '')}`;
const UP = '<path d="M12 4l8 9h-5v7H9v-7H4z" fill="currentColor" stroke="none"/>', MERGE = '<path d="M5 4v5c0 4 7 3 7 8v3M19 4v5c0 4-7 3-7 8M9 17l3 3 3-3"/>', FIRE = '<path d="M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-7 1 2 2 2 3-4z"/>', STAR = '<path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.200 6.300L12 17.200 6.400 20.300l1.200-6.300L3 9.600l6.300-.8z" fill="currentColor" stroke="none"/>', CLOCK = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', TICK = '<path d="M5 12l5 5 9-10"/>';
const clock = (of: 'day' | 'shelf', words: string) => `<span class="m94-clock">${G.svg(CLOCK, 16)}<span class="sr">${words}</span><b data-clock="${of}">${fmtLeft(of === 'day' ? dayLeft() : shelfLeft())}</b></span>`;
const alike = (i: CItem) => G.S.items.filter(x => x.slot === i.slot && x.rarity === i.rarity && !G.listed(x.id) && !G.worn(x.id)).length;

/** What a piece on the stall is good for, in order: power for the hero you look at, power for another of the five, a merge, ore. */
function useOf(i: CItem) {
  const u = bestUse(i), h = shopHero(); if (u) return { up: true, h: u.h, gain: u.gain, mark: `<span class="m94-use up">${u.h.id === h?.id ? '' : `<i>${faceImg(u.h)}</i>`}${G.svg(UP, 13)}<b>+${u.gain}</b></span>`, say: `${u.gain} more power for ${shortName(u.h.name)}` };
  const m = alike(i) >= 2 && i.rarity < 3;
  return { up: false, h, gain: 0, mark: `<span class="m94-use">${G.svg(m ? MERGE : FIRE, 15)}</span>`, say: m ? 'for merging' : 'for ore' };
}
const tile = (o: { data: string; label: string; tier: number; art: string; mark: string; name: string; price: string; cls?: string; pressed?: boolean }) =>
  `<li class="m94-t ${o.cls ?? ''}" style="--tc:${TIER_COLOR[o.tier]}"><button ${o.data} aria-label="${esc(o.label)}" ${o.pressed === undefined ? '' : `aria-pressed="${o.pressed}"`}><span class="m94-art bg59 t${o.tier}">${o.art}${o.mark}</span><b class="m94-n">${esc(o.name)}</b>${o.price}</button></li>`;
const poor = (price: number) => G.S.gold < price ? 'poor' : '';
const goodTile = (g: Good) => { const i = g.item, u = useOf(i); return tile({ data: `id="t-${g.id}" data-good="${g.id}"`, label: `${RARITY[i.rarity]} ${i.name}, ${g.price} gold, ${u.say}${wished(i) ? ', on your wish list' : ''}`, tier: RARITY_TIER[i.rarity], art: itemArtHTML(i), mark: u.mark + (wished(i) ? `<span class="m109-star">${G.svg(STAR, 15)}</span>` : ''), name: i.name, price: coin(g.price), cls: poor(g.price) }); };
const oreTile = (o: OreLot) => tile({ data: `id="t-${o.id}" data-ore="${o.id}"`, label: `${o.n} ${oreName(o.r, o.el)}, ${o.price} gold`, tier: RARITY_TIER[o.r], art: cx().matImg(o.el), mark: `<span class="m94-use">×<b>${o.n}</b></span>`, name: ELEMENTS[o.el].name, price: coin(o.price), cls: `ore ${poor(o.price)}` });
const bladeTile = (l: L) => tile({ data: `id="t-${l.id}" data-lst="${l.id}"`, label: `${l.rname} ${l.name}, ${CLASSES[l.cls!].name}, power ${l.power}, ${l.price} gold, for a day`, tier: l.tier, art: `${limg(G.heroCut(l.hero!), 'm94-man', '')}${classMark(l.cls!, CLASSES[l.cls!].name)}`, mark: `<span class="m94-use">${G.svg(CLOCK, 14)}<b>${l.power}</b></span>`, name: shortName(l.name), price: coin(l.price), cls: poor(l.price) });
const blades = () => G.offers().map((o, i) => heroL(o.hero, o.price, o.guild, o.id, 100 - i));

// ---------- view ----------
export function marketView() {
  const n = (G.S.listings ?? []).length;
  return `<div class="vhead m94-head"><h1>Market</h1>${segHTML('mkm', [['buy', 'Buy'], ['sell', `Sell${n ? ` <i class="mk16-n">${n}</i>` : ''}`]], mode, 'Buy or sell')}</div>
  <section class="mk16 m94">${mode === 'buy' ? buyHTML() : sellHTML()}</section>`;
}
const grid = (tiles: string[], label: string, cls = '') => `<ul class="m94-g ${cls}" aria-label="${label}">${tiles.join('')}</ul>`;
const KINDS: [Kind, string, () => string][] = [
  ['all', 'All', () => '<img src="/img/v44/dock-shop.webp" alt="">'], ['hero', 'Heroes', shelfFace], ['weapon', 'Weapons', () => limg('item-11-sm')], ['armor', 'Armour', () => limg('item-9-sm')],
  ['charm', 'Charms', () => limg('item-7-sm')], ['ore', 'Ore', () => limg('mat-crystal-sm')], ['blade', 'Hired', () => faceImg({ cls: 'warden', hid: G.offers()[0]?.hero.hid })]];
const kindOf = (i: CItem): Kind => i.slot === 'weapon' ? 'weapon' : i.slot === 'armor' ? 'armor' : 'charm';
const helps = (g: Good) => gainFor(g.item, shopHero()) > 0;
function ordered(l: Good[]) {
  const star = (x: Good) => +wished(x.item), g = new Map(l.map(x => [x.id, { own: gainFor(x.item, shopHero()), any: bestUse(x.item)?.gain ?? 0 }]));
  return [...l].sort((a, b) => sort === 'price' ? a.price - b.price : sort === 'rarity' ? b.item.rarity - a.item.rarity || b.item.power - a.item.power
    : star(b) - star(a) || Math.max(0, g.get(b.id)!.own) - Math.max(0, g.get(a.id)!.own) || g.get(b.id)!.any - g.get(a.id)!.any || a.price - b.price);
}
const count = (k: Kind) => k === 'hero' ? shelfCount() : k === 'ore' ? shop().ore.length : k === 'blade' ? blades().length : goods().filter(g => (k === 'all' || kindOf(g.item) === k) && (!mine || helps(g))).length;
function buyHTML() {
  const h = shopHero(), s = shop(), n = goods().filter(helps).length; if (!n) mine = false;
  if (mine && (kind === 'weapon' || kind === 'armor' || kind === 'charm') && !count(kind)) kind = 'all'; // the last piece of this kind is bought: on to the others that help
  const who = h ? shortName(h.name) : '', gear = kind === 'all' || kind === 'weapon' || kind === 'armor' || kind === 'charm';
  const chips = `<div class="m94-kinds" role="group" aria-label="Type">${KINDS.map(([k, name, pic]) => `<button id="mkk-${k}" data-kind="${k}" aria-pressed="${k === kind}" ${count(k) ? '' : 'class="none"'}><i>${pic()}</i><b>${name}</b></button>`).join('')}</div>`;
  const bar = !gear || !h ? '' : `<div class="m94-bar"><button class="m94-who" id="mk-who" aria-haspopup="dialog" aria-label="Choose the hero: ${esc(who)}">${faceImg(h)}${G.svg('<path d="M7 10l5 5 5-5"/>', 14)}</button>
    <button class="m94-sw" id="mk-mine" role="switch" aria-checked="${mine}" ${n ? '' : `disabled data-why="${esc(who)} wears better than all of this."`}><span><b>For ${esc(who)}</b><small>${G.svg(UP, 12)}${n}</small></span><i></i></button>
    ${selectHTML('mk-sort', [['gain', 'Power'], ['price', 'Price'], ['rarity', 'Rarity']], sort, 'Sort')}</div>`;
  const pass = (l: Good[]) => ordered(l.filter(g => (kind === 'all' || kindOf(g.item) === kind) && (!mine || helps(g))));
  const top = (name: string, c: string) => `<div class="m94-h"><h2>${name}</h2>${c}</div>`;
  let body = '';
  if (gear) {
    const d = pass(s.deals), g = pass(s.gear);
    const rest = [...g.map(goodTile), ...(kind === 'all' && !mine ? [...s.ore.map(oreTile), ...blades().map(bladeTile)] : [])];
    body = (d.length ? top('Today, half price', clock('day', 'New pieces in')) + grid(d.map(goodTile), 'Today, half price', 'deals') : '')
      + (rest.length ? top('On the shelves', `<span class="m109-r"><button id="mk-wish" aria-haspopup="dialog" aria-label="Wish list, ${wishes().length} of ${WISHES}">${G.svg(STAR, 20)}<b>${wishes().length}/${WISHES}</b></button>${clock('shelf', 'New goods in')}</span>`) + grid(rest, 'On the shelves') : '')
      + (!d.length && !rest.length ? `<div class="m94-none"><p>All sold. New goods are on the way.</p>${clock('shelf', 'New goods in')}</div>` : '');
  } else if (kind === 'hero') body = buyHeroes();
  else if (kind === 'ore') body = s.ore.length ? top('Ore', clock('shelf', 'New goods in')) + grid(s.ore.map(oreTile), 'Ore') : `<div class="m94-none"><p>All sold. New goods are on the way.</p>${clock('shelf', 'New goods in')}</div>`;
  else body = blades().length ? top('Hired for a day', clock('day', 'New blades in')) + grid(blades().map(bladeTile), 'Hired for a day') : `<div class="m94-none"><p>Everyone is hired.</p>${clock('day', 'New blades in')}</div>`;
  return chips + bar + body + (kind === 'all' && !mine && !TEST ? chestRows() : '');
}
/** Hero chests and Minisol stay at the foot of the Market: they are paid with devnet SOL, not with gold. On the test server they are not
 *  sold at all: ten chests for free test coins would hide whether keys are earned at the right pace. */
function chestRows() {
  const S = G.S, left = KEY_LIMIT_PER_WALLET - S.keysBought, packs = premium && typeof premium.premiumSheet === 'function', bal = packs && typeof premium!.glassBalance === 'function' ? (premium!.glassBalance as () => number)() : 0;
  const row = (id: string, art: string, name: string, line: string, act: string, off = false) => `<button class="mk57-row" id="${id}" ${off ? 'disabled' : ''}><span class="mk57-art">${art}</span><span><b>${name}</b><small>${line}</small></span><em>${act}</em></button>`;
  return `<div class="m94-h"><h2>Chests and Minisol</h2><button class="g17-info" id="mk-info" aria-haspopup="dialog" aria-label="About devnet">${G.svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', 20)}</button></div>
    <div class="mk57-rows">${row('buykey-chain', '<img src="/img/v44/chest-hero-s.webp?v=1" alt="">', 'Hero chest', left > 0 ? `${left} of ${KEY_LIMIT_PER_WALLET} left for you` : `You bought all ${KEY_LIMIT_PER_WALLET}`, left <= 0 ? '' : S.wallet ? `<i class="sol-ic" aria-hidden="true"></i>${DEVNET_KEY_PRICE} SOL` : 'Connect wallet', left <= 0)}${packs ? row('mk-glass', glassIcon(34), 'Minisol', `You have ${bal.toLocaleString('en')}`, 'See packs') : ''}</div>`;
}

// ---------- sell ----------
const sellable = () => G.S.items.filter(i => !G.listed(i.id) && !G.worn(i.id));
/** Mythic and Legendary pieces, and those that would make one of the five stronger, go only when the button is held: one slip of a finger must not cost them. */
const dear = () => sellable().some(i => picked.has(i.id) && (i.rarity >= 2 || !!bestUse(i)));
function sellHTML() {
  const S = G.S, free = sellable().sort((a, b) => G.itemValue(b) - G.itemValue(a)), listed = (S.listings ?? []).flatMap(l => { const it = S.items.find(x => x.id === l.ref); return it ? [{ l, it }] : []; });
  for (const id of [...picked]) if (!free.some(i => i.id === id)) picked.delete(id);
  const row = `<div class="m114-two" role="group" aria-label="What to sell">${([['gear', 'Gear'], ['hero', 'Heroes']] as const).map(([k, name]) => `<button data-sells="${k}" aria-pressed="${k === sells}">${name}</button>`).join('')}</div>`;
  if (sells === 'hero') return row + sellHeroes();
  if (!free.length && !listed.length) return row + '<div class="m94-none"><p>Nothing to sell yet. Gear that nobody wears can be sold here.</p><button class="btn primary" data-tab="rift">Find gear in the Rift</button></div>';
  const weak = spare(mergeMates), all = weak.length > 0 && weak.every(i => picked.has(i.id)) && picked.size === weak.length;
  const st = (i: CItem) => { const u = bestUse(i); return u ? `<span class="m94-use up">${u.h.id === shopHero()?.id ? '' : `<i>${faceImg(u.h)}</i>`}${G.svg(UP, 13)}<b>+${u.gain}</b></span>` : mergeMates(i.id).length >= 2 ? `<span class="m94-use">${G.svg(MERGE, 15)}</span>` : ''; };
  const say = (i: CItem) => { const u = bestUse(i); return u ? `, ${u.gain} more power for ${shortName(u.h.name)}` : mergeMates(i.id).length >= 2 ? ', for merging' : ''; };
  const q = G.exchQuote([...picked]), hold = dear();
  const act = !picked.size ? '<p class="m94-tap">Tap the pieces you want to sell.</p>'
    : !q.ok ? `<button class="btn big" disabled data-why="The Exchange has ${G.exchLeft().toLocaleString('en')} gold left today. Take some pieces off.">${q.n > 1 ? `Sell ${q.n} pieces` : 'Sell 1 piece'} ${coin(q.net)}</button>`
    : `<button class="btn primary big ${hold ? 'hold' : ''}" id="mk-sell">${hold ? '<i class="m94-fill" aria-hidden="true"></i>' : ''}<span>${hold ? 'Hold to sell' : q.n > 1 ? `Sell ${q.n} pieces` : 'Sell 1 piece'}</span> ${coin(q.net)}</button>`;
  return row + (free.length ? `<div class="m94-h"><h2>Your spare gear</h2>${weak.length ? `<button class="m94-weak" id="mk-weak" aria-pressed="${all}"><i>${G.svg(TICK, 14)}</i><b>All weaker</b><em>${weak.length}</em></button>` : ''}</div>
      ${grid(free.map(i => tile({ data: `id="t-${i.id}" data-pick94="${i.id}"`, label: `${RARITY[i.rarity]} ${i.name}, power ${itemPower(i as never)}, ${G.exchQuote([i.id]).net} gold${say(i)}`, tier: RARITY_TIER[i.rarity], art: itemArtHTML(i), mark: `${st(i)}<span class="m94-tick">${G.svg(TICK, 16)}</span>`, name: i.name, price: coin(G.exchQuote([i.id]).net), pressed: picked.has(i.id) })), 'Your spare gear')}` : '')
    + (listed.length ? `<div class="m94-h"><h2>For sale now</h2></div>${grid(listed.map(({ l, it }) => tile({ data: `id="t-${it.id}" data-sel="${it.id}"`, label: `${RARITY[it.rarity]} ${it.name}, listed for ${l.price} gold`, tier: RARITY_TIER[it.rarity], art: itemArtHTML(it), mark: `<span class="m94-use ${l.sellAt ? '' : 'warn'}">${l.sellAt ? G.svg(CLOCK, 14) : 'Will not sell'}</span>`, name: it.name, price: coin(l.price) })), 'For sale now')}` : '')
    + ((S.trades ?? []).length ? `<details class="mk16-trades"><summary>Your trades</summary>${S.trades!.slice(0, 8).map(t => `<p>${esc(t.text)}</p>`).join('')}</details>` : '')
    + (free.length ? `<div class="m94-act">${act}${picked.size && !q.ok ? `<small>The Exchange has ${G.exchLeft().toLocaleString('en')} gold left today. Take some pieces off.</small>` : ''}</div>` : '');
}

// ---------- actions ----------
function hireOne(id: string) {
  const o = G.offers().find(x => x.id === id); if (!o || !hire(id)) return false;
  sfx('coin'); G.render(); G.toast(`${shortName(o.hero.name)} is yours until this time tomorrow.`, 'epic'); return true;
}
/** Buys a piece and, when it makes someone stronger, puts it on that hero in the same tap. */
function buyGood(id: string, h: CHero | undefined, from: Element | null) {
  const was = h && G.heroPower(h), it = takeGood(id); if (!it) return false;
  track('market_buy', { kind: 'item', worn: !!h });
  const on = !!h && G.equip(h, it); G.save(); sfx('coin'); G.render();
  if (on) { climb(); showPower(h!, was!, from); G.toast(`${shortName(h!.name)} wears ${it.name}. Power ${was} to ${G.heroPower(h!)}.`); } else G.toast(`${it.name} is in your inventory.`, 'epic');
  return true;
}
export async function listForSale(ref: string, price: number) {
  const S = G.S, it = S.items.find(x => x.id === ref); if (!it || G.listed(ref) || G.worn(it.id)) return false;
  let sig: string | undefined;
  if (S.wallet) {
    try { sig = 'msg:' + await signText(`Riftforge listing\n${it.name}\nPrice: ${price} gold\nWallet: ${S.wallet}\nDevnet prototype, no funds move.`); }
    catch { G.toast('You did not sign, so it is not for sale.', 'warn'); return false; }
  }
  if (G.listed(ref)) return false;
  const d = G.saleDelay(price, G.itemValue(it));
  (S.listings ??= []).push({ id: G.uidGen(), kind: 'item', ref, price, at: Date.now(), sellAt: d ? Date.now() + d : 0, sig });
  G.save(); sfx('tap'); G.render(); G.toast(sig ? 'Listed and signed.' : 'Listed.');
  return true;
}

// ---------- sheets ----------
/** The devnet notes, one tap away from the key row instead of two lines above the listings. */
function devnetSheet() {
  sheet('info', () => `${closeBtn()}<div class="sh16-body"><h2>Devnet keys</h2>
    <p class="sh16-line">This is a test build on Solana devnet. A Hero chest costs ${DEVNET_KEY_PRICE} devnet SOL, which is free test money: no real SOL is ever charged.</p>
    <p class="sh16-line">You have bought ${G.S.keysBought} of ${KEY_LIMIT_PER_WALLET}. Each wallet can buy up to ${KEY_LIMIT_PER_WALLET}.</p>
    <div class="sh16-act"><a class="btn" href="https://faucet.solana.com" target="_blank" rel="noopener">Get devnet SOL</a></div></div>`, () => {});
}
/** v109: what the traders are asked to bring. Pictures only, the starred ones first in the player's eye. */
function wishSheet() {
  sheet('wish', () => { const w = wishes();
    return `${closeBtn()}<div class="sh16-body m109"><h2>Wish list</h2><p class="sh16-line">Choose up to three. The traders bring them when they can.</p>
      ${(['weapon', 'armor', 'amulet', 'tool'] as const).map(s => `<h3 class="sh28-h">${SlotName(s)}</h3><ul>${RECIPES.filter(r => r.slot === s).map(r => { const on = w.includes(r.key); return `<li><button data-wish="${r.key}" aria-pressed="${on}" ${!on && w.length >= WISHES ? 'aria-disabled="true"' : ''}>${limg(`item-${r.icon}-sm`, '', '')}<b>${r.name}</b>${on ? `<span class="m109-star">${G.svg(STAR, 15)}</span>` : ''}</button></li>`; }).join('')}</ul>`).join('')}
      <p class="m109-c">${clock('shelf', 'New goods in')}</p></div>`; },
  m => { m.querySelectorAll<HTMLButtonElement>('[data-wish]').forEach(b => b.onclick = () => { const k = b.dataset.wish!; if (!wish(k)) { sfx('bad'); G.toast('Three are chosen. Take one off first.', 'warn'); return; } sfx('tap'); refreshSheet(); document.querySelector<HTMLElement>(`[data-wish="${k}"]`)?.focus({ preventScroll: true }); });
    m.querySelector('[data-close]')?.addEventListener('click', () => setTimeout(() => G.render(), 240)); });
}
function detailHTML(l: L) {
  const h = l.hero, i = l.item, def = h ? HEROES.find(d => d.id === h.hid) : undefined;
  if (i) return `<div class="sh16-art k-item" style="--tc:${l.tc}">${l.art}</div><div class="sh16-body"><h2>${esc(l.name)}</h2><p class="sh16-facts"><span class="r" style="--tc:${l.tc}">${kindName(i.rarity, i.slot)}</span><span>Power <b>${l.power}</b></span></p></div>`;
  return `<div class="sh16-art k-${l.kind}" style="--tc:${l.tc}">${l.art}</div>
    <div class="sh16-body"><h2>${esc(l.name.split(',')[0])}</h2>
    <p class="sh16-facts"><span class="r" style="--tc:${l.tc}">${l.rname}</span>${h ? `<span>${CLASSES[h.cls].name}</span>` : ''}<span>Power ${l.power}</span></p>
    ${def ? `<p class="sh16-line">${esc(def.line)}</p>` : ''}
    ${h ? '<ul class="hire53"><li>With you for one day, then home</li><li>No number: not one of the ten thousand</li><li>Cannot be trained or raised</li></ul>' : ''}<p class="sh16-from">From ${esc(l.seller)}. ${h ? `${esc(hireWhy(l.seller))}${seatFor(h) ? ` It could take a seat at the Muster: ${seatFor(h)}.` : ''}` : ''}</p></div>`;
}
/** The stalls changed while the page was open: it is drawn again and says so. */
const gone = () => { G.render(); G.toast('The goods have changed.', 'warn'); };
const short = (price: number) => `<button class="btn primary big" data-act="earn">Start a run for it<small>Need ${(price - G.S.gold).toLocaleString('en')} more gold</small></button>`;
const shut = (m: HTMLElement) => m.querySelector<HTMLButtonElement>('[data-close]')?.click();
const earn = (m: HTMLElement) => m.querySelector('[data-act="earn"]')?.addEventListener('click', () => { shut(m); G.go('rift'); });
function openListing(id: string) {
  const find = () => blades().find(x => x.id === id); if (!find()) return gone();
  sheet('lst', () => {
    const l = find(); if (!l) return `${closeBtn()}<p class="g16-empty">Taken.</p>`;
    return `${closeBtn()}${detailHTML(l)}<div class="sh16-act">${G.S.gold >= l.price ? `<button class="btn primary big" data-act="buy">Hire ${coin(l.price)}</button>` : short(l.price)}</div>`;
  }, m => { earn(m); m.querySelector<HTMLButtonElement>('[data-act="buy"]')?.addEventListener('click', () => { if (hireOne(id)) shut(m); else if (!find()) gone(); }); });
}
/** Worn on the left, new on the right, what changes between them, one button. */
/** A piece of your own, lying free, that beats the one on the stall: the sheet shows it in place of the stall's piece, and it goes on for nothing. */
const better = (g: Good) => { const u = useOf(g.item), b = u.up ? bagBest(u.h, g.item.slot) : undefined; return b && itemPower(b as never) >= itemPower(g.item as never) ? { h: u.h!, it: b } : null; };
function openGood(id: string) {
  const find = () => goods().find(x => x.id === id); if (!find()) return gone();
  const side = (i: CItem | undefined, slot: string, cap: string, up = false) => `<figure class="m94-side ${up ? 'new' : ''}" ${i ? `style="--tc:${RARITY_COLOR[i.rarity]}"` : ''}><figcaption>${cap}</figcaption><span class="m94-art bg59 ${i ? `t${RARITY_TIER[i.rarity]}` : 'nil'}">${i ? itemArtHTML(i) : glyph(slot)}</span>
    <b>${i ? esc(i.name) + (i.plus ? ` +${i.plus}` : '') : 'Empty'}</b>${i ? `<small class="r">${kindName(i.rarity, i.slot)}</small>` : ''}<strong>${i ? itemPower(i as never) : 0}</strong></figure>`;
  sheet('good', () => {
    const g = find(); if (!g) return `${closeBtn()}<p class="g16-empty">Taken.</p>`;
    const own = better(g), i = own?.it ?? g.item, u = useOf(g.item), h = u.h, cur = h && G.S.items.find(x => x.id === G.kit(h)[i.slot]), d = h ? gainFor(i, h) : 0, n = alike(i), perk = perkOf(i as never), was = perkOf(cur as never), el = ELEMENTS[itemEl(i as never)].name.toLowerCase();
    return `${closeBtn()}<div class="m94-cmp"><h2>${esc(i.name)}</h2><p class="m94-for">${h ? `<i>${faceImg(h)}</i>${esc(shortName(h.name))}, ${slotName(i.slot)}` : SlotName(i.slot)}</p>
      <div class="m94-two">${side(cur, i.slot, 'Worn')}<span class="m94-d ${d > 0 ? 'up' : d < 0 ? 'down' : ''}" >${d > 0 ? G.svg(UP, 22) : ''}<b>${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}</b><span class="sr">power</span></span>${side(i, i.slot, own ? 'Your own' : 'New', d > 0)}</div>
      ${u.up ? (perk ? `<p class="m94-perk"><b>In the Rift</b> ${perk.text}${was && was.text !== perk.text ? `<small>Now: ${was.text}</small>` : ''}</p>` : '') : `<p class="m94-perk">${n >= 2 && i.rarity < 3 ? `${G.svg(MERGE, 18)}<span>You have ${n} alike: three merge into one ${RARITY[i.rarity + 1]}.</span>` : `${G.svg(FIRE, 18)}<span>Weaker than worn. In the furnace it gives 1 ${RARITY[i.rarity]} ${el} and ${4 + itemPower(i as never)} dust.</span>`}</p>`}</div>
      <div class="sh16-act">${own ? `<button class="btn primary big" data-act="own">Wear yours</button>` : G.S.gold >= g.price ? `<button class="btn ${u.up ? 'primary' : ''} big" data-act="buy">${u.up ? 'Buy and wear' : 'Buy'} ${coin(g.price)}</button>` : short(g.price)}</div>`;
  }, m => { earn(m); m.querySelector('[data-act="own"]')?.addEventListener('click', () => { const g = find(), o = g && better(g); if (!o) return gone(); const was = G.heroPower(o.h); if (!G.equip(o.h, o.it)) return; G.save(); sfx('equip'); G.render(); climb(); showPower(o.h, was, null); G.toast(`${shortName(o.h.name)} wears ${o.it.name}. Power ${was} to ${G.heroPower(o.h)}.`); shut(m); });
    m.querySelector<HTMLButtonElement>('[data-act="buy"]')?.addEventListener('click', () => { const g = find(), u = g && useOf(g.item); if (!g) gone(); else if (buyGood(id, u!.up ? u!.h : undefined, null)) shut(m); }); });
}
function openOre(id: string) {
  const find = () => shop().ore.find(x => x.id === id); if (!find()) return gone();
  sheet('ore94', () => {
    const o = find(); if (!o) return `${closeBtn()}<p class="g16-empty">Taken.</p>`;
    const have = G.S.mats[`${o.el}:${o.r}`] ?? 0;
    return `${closeBtn()}<div class="m94-cmp"><h2>${oreName(o.r, o.el)}</h2><span class="m94-art one bg59 t${RARITY_TIER[o.r]}">${cx().matImg(o.el)}</span>
      <p class="m94-have"><span>${have}</span>${G.svg('<path d="M5 12h13M13 6l6 6-6 6"/>', 20)}<b>${have + o.n}</b></p><p class="m94-perk">Goes into the Forge, gear levels and buildings.</p></div>
      <div class="sh16-act">${G.S.gold >= o.price ? `<button class="btn primary big" data-act="buy">Buy ${coin(o.price)}</button>` : short(o.price)}</div>`;
  }, m => { earn(m); m.querySelector<HTMLButtonElement>('[data-act="buy"]')?.addEventListener('click', () => { const o = takeOre(id); if (!o) { if (!find()) gone(); return; } track('market_buy', { kind: 'ore', gold: o.price }); sfx('coin'); G.render(); G.toast(`+${o.n} ${ELEMENTS[o.el].name.toLowerCase()} ore`, 'epic'); shut(m); }); });
}
/** Whose gear the goods are held against. */
function openWho() {
  sheet('who94', () => `${closeBtn()}<div class="m94-cmp"><h2>Who is it for?</h2><ul class="m94-men">${five().map(h => { const n = goods().filter(g => gainFor(g.item, h) > 0).length; return `<li><button data-who="${h.id}" aria-pressed="${h.id === shopHero()?.id}"><i>${faceImg(h)}</i><b>${esc(shortName(h.name))}</b><small class="${n ? 'up' : ''}">${n ? `${G.svg(UP, 13)}${n}` : '0'}</small></button></li>`; }).join('')}</ul></div>`,
    m => m.querySelectorAll<HTMLButtonElement>('[data-who]').forEach(b => b.onclick = () => { G.S.flags.gearHero = b.dataset.who!; G.save(); sfx('tap'); shut(m); G.render(); }));
}
/** Sell sheet for a piece of gear (also opened from the inventory). */
export function openSell(ref: string) {
  const S = G.S;
  const view = () => {
    const lst = (S.listings ?? []).find(x => x.ref === ref), it = S.items.find(x => x.id === ref);
    if (!it) return `${closeBtn()}<p class="g16-empty">Sold.</p>`;
    const fair = G.itemValue(it), l = itemL(it, lst?.price ?? fair, 'You', ref, 0);
    if (lst) return `${closeBtn()}${detailHTML(l)}<div class="sh16-act">${coin(lst.price)}
      <p class="sh16-state">${!lst.sellAt ? 'Above 1.1x fair value: the Guild Exchange will not buy it. A player still might.' : 'Waiting for a buyer.'}</p>
      <button class="btn big" data-act="unlist">Take back</button></div>`;
    return `${closeBtn()}${detailHTML(l)}${G.worn(it.id) ? '<p class="sh16-state">Equipped. Unequip it first.</p>' : `<form class="sh16-sellf" data-act="sellf">
      <label for="sell-price">Price in gold <small>fair about ${fair}</small></label>
      <div class="sh16-sellrow"><input id="sell-price" type="number" inputmode="numeric" min="1" max="99999" value="${fair}"><button class="btn primary" data-act="list">List for sale</button></div></form>`}`;
  };
  sheet('sell', view, m => {
    m.querySelector<HTMLButtonElement>('[data-act="unlist"]')?.addEventListener('click', () => { G.S.listings = (G.S.listings ?? []).filter(l => l.ref !== ref); G.save(); sfx('tap'); G.render(); });
    m.querySelector<HTMLFormElement>('[data-act="sellf"]')?.addEventListener('submit', async e => {
      e.preventDefault(); const b = m.querySelector<HTMLButtonElement>('[data-act="list"]')!; b.disabled = true;
      const price = Math.max(1, Math.round(+(m.querySelector<HTMLInputElement>('#sell-price')!.value) || 0));
      if (!(await listForSale(ref, price))) b.disabled = false;
    });
  });
}

// ---------- bind (after every render, when the Market is open) ----------
const HOLD = 700;
export function bindMarket(app: HTMLElement) {
  if (!app.querySelector('.mk16')) return; walk();
  const all = <T extends string>(k: T, f: (v: string, b: HTMLButtonElement) => void) => app.querySelectorAll<HTMLButtonElement>(`.m94 [data-${k}]`).forEach(b => b.onclick = () => { sfx('tap'); f(b.getAttribute(`data-${k}`)!, b); });
  bindFilters(app, (_k, id, v) => { if (id === 'mkm') mode = v as typeof mode; else if (id === 'mk-sort') sort = v as typeof sort; else return; sfx('tap'); G.render(); });
  all('kind', v => { kind = v as Kind; if (kind === 'hero' || kind === 'ore' || kind === 'blade' || !count(kind)) mine = false; G.render(); });
  bindHeroes(app); all('sells', v => { sells = v as typeof sells; G.render(); });
  all('good', openGood); all('ore', openOre); all('lst', openListing); all('sel', openSell);
  all('pick94', v => { if (!picked.delete(v)) picked.add(v); G.render(); });
  const on = (id: string, f: () => void) => { const b = document.getElementById(id); if (b) b.onclick = () => { sfx('tap'); f(); }; };
  on('mk-mine', () => { mine = !mine; G.render(); }); on('mk-who', openWho); on('mk-info', devnetSheet); on('mk-wish', wishSheet); wishSeen(); on('mk-glass', () => (premium?.premiumSheet as (() => void) | undefined)?.());
  on('mk-weak', () => { const l = spare(mergeMates).map(i => i.id), full = l.every(x => picked.has(x)) && picked.size === l.length; picked.clear(); if (!full) l.forEach(x => picked.add(x)); G.render(); });
  const b = document.getElementById('mk-sell'); if (!b) return;
  const go = () => { const n = picked.size, got = G.exchSell([...picked]); if (!got) return; picked.clear(); sfx('coin'); G.render(); G.toast(n > 1 ? `${n} pieces sold: +${got.toLocaleString('en')} gold` : `Sold: +${got.toLocaleString('en')} gold`, 'epic'); };
  if (!b.classList.contains('hold')) { b.onclick = go; return; }
  // held for the rare ones; a keyboard, which cannot hold, presses twice
  let t = 0; const stop = () => { clearTimeout(t); t = 0; b.classList.remove('on'); };
  b.addEventListener('pointerdown', e => { if (e.button) return; b.classList.add('on'); t = window.setTimeout(() => { t = 0; if (b.isConnected) go(); }, HOLD); for (const x of ['pointerup', 'pointercancel']) addEventListener(x, stop, { once: true }); });
  b.addEventListener('pointerleave', stop);
  b.addEventListener('contextmenu', e => e.preventDefault());
  b.onclick = e => { if (e.detail) return; if (b.dataset.sure) go(); else { b.dataset.sure = '1'; b.querySelector('span')!.textContent = 'Press again to sell'; } };
}

/** The clocks walk by themselves; when a day or a shelf ends, the page is laid out anew (not under an open sheet or a held button). */
let laid = '', ticking = 0;
const walk = () => { ticking ||= window.setInterval(() => {
  const cl = document.querySelectorAll<HTMLElement>('.m94 [data-clock]'); if (!cl.length) { laid = ''; return; }
  const s = shop(), now = `${s.day} ${s.w}`, moved = !!laid && laid !== now;
  if (moved && document.querySelector('.modal, #mk-sell.on')) return; laid = now;
  if (moved) G.render(); else cl.forEach(b => { const t = fmtLeft(b.dataset.clock === 'day' ? dayLeft() : shelfLeft()); if (b.textContent !== t) b.textContent = t; });
}, 5000); };
