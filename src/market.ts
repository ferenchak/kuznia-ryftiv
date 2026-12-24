// v16 Market: a marketplace grid. Featured keys on top (the real devnet key purchase, cap 10 per wallet), then a
// filter bar (category, rarity, class, sort) over one dense grid of listings. Tap a listing for its sheet.
// Rules kept from v12: other guilds sell Common to Rare only; Mythic and Legendary come from bought keys only;
// chests and Guild keys are bound and never listed; the Exchange pays at most 1.1x fair value, below the cheapest
// offer (1.05x), so buying to resell never pays; gold never turns into SOL.
import { underOath } from './flames';
import { G, type CHero, type CItem, type CListing } from './ctx';
import { CLASSES, ELEMENTS, HEROES, HERO_POOL, KEY_LIMIT_PER_WALLET, RARITY, RARITY_COLOR, RARITY_TIER, RECIPES, SlotName, TIER, TIER_COLOR, type El, type HeroClass, type Rarity } from './data';
import { DEVNET_KEY_PRICE, signText } from './chain';
import { cx, glassIcon } from './econ';
import { sfx } from './sound';
import { track } from './analytics';
import { bindFilters, chipsHTML, classMark, closeBtn, coin, esc, glyph, gridHTML, limg, segHTML, selectHTML, sheet, toggle, type Tile } from './grid';

// Minisol (premium.ts, the economy engineer's file) is optional at build time: if it exists, its pack sheet gets a tile.
const premiumMod = import.meta.glob('./premium.ts') as Record<string, () => Promise<Record<string, unknown>>>;
let premium: Record<string, unknown> | null = null;
for (const k in premiumMod) premiumMod[k]().then(m => { premium = m; if (location.hash === '#market') G.render(); }).catch(() => {});

type Cat = 'all' | 'hero' | 'gear' | 'keys';
const F = { cat: 'all' as Cat, mode: 'browse' as 'browse' | 'sell', tiers: new Set<string>(), cls: 'all', sort: 'new', min: 0, max: 0 };
const nFilters = () => F.tiers.size + (F.cls !== 'all' ? 1 : 0) + (F.sort !== 'new' ? 1 : 0) + (F.min || F.max ? 1 : 0);

// ---------- listings ----------
// tier: the step on the one 5-step rarity scale (items map Common, Rare, Mythic, Legendary onto it).
interface L { id: string; kind: 'hero' | 'item'; name: string; tier: number; tc: string; rname: string; price: number; power: number; cls?: HeroClass; seller: string; art: string; at: number; hero?: CHero; item?: CItem }
const heroL = (h: CHero, price: number, seller: string, id: string, at: number): L =>
  ({ id, kind: 'hero', name: h.name, tier: h.rarity, tc: TIER_COLOR[h.rarity], rname: TIER[h.rarity], price, power: G.heroPower(h), cls: h.cls, seller, art: heroArtHTML(h), at, hero: h });
const itemL = (i: CItem, price: number, seller: string, id: string, at: number): L =>
  ({ id, kind: 'item', name: i.name, tier: RARITY_TIER[i.rarity] ?? 0, tc: RARITY_COLOR[i.rarity], rname: RARITY[i.rarity], price, power: i.power, seller, art: itemArtHTML(i), at, item: i });

export const heroArtHTML = (h: { cls: HeroClass; hid?: string; name: string }) => `<span class="g16-bd" aria-hidden="true"></span>${limg(G.heroCut(h), 'g16-hero', '')}`;
export const itemArtHTML = (i: { icon: number; slot: string }) => `${glyph(i.slot)}${limg(`item-${i.icon}-sm`, 'g16-item', '')}`;

// Other guilds' gear: four pieces a day, Common or Rare (now and then Mythic, once a guild is past floor 10), priced like their heroes (1.05x to 1.5x fair value).
export const GEAR_GUILDS = ['Ashen Lanterns', 'Copper Choir', 'The Ninth Gate', 'Saltmarsh Wardens', 'Hollow Bell Company', 'Grey Ferrymen'];
function gearOffers(): { id: string; item: CItem; price: number; guild: string }[] {
  const day = G.dayKey(), r = G.seeded('gear-' + day);
  const deck = RECIPES.map(x => ({ x, k: r() })).sort((a, b) => a.k - b.k).map(o => o.x);
  return Array.from({ length: 4 }, (_, i) => {
    const rec = deck[i], roll = r(), rarity = (cx().holdState().depth >= 11 && roll > 0.9 ? 2 : roll < 0.7 ? 0 : 1) as Rarity, quality = 35 + Math.floor(r() * 30);
    const power = Math.round(rec.base * (1 + rarity * 0.6) * (0.5 + quality / 100));
    const els = rec.key.split('+') as El[];
    const item: CItem = { id: `g${i}-${day}`, name: rec.name, slot: rec.slot, rarity, quality, power, icon: rec.icon,
      props: [...new Set(els)].map(e => `${ELEMENTS[e].prop} +${Math.round(power / els.length / 2) + rarity}`) };
    return { id: item.id, item, guild: GEAR_GUILDS[Math.floor(r() * GEAR_GUILDS.length)], price: Math.round(G.itemValue(item) * (1.05 + r() * 0.45)) };
  }).filter(o => !(G.S.bought ?? []).includes(o.id));
}
function browseListings(): L[] {
  const of = G.offers().map((o, i) => heroL(o.hero, o.price, o.guild, o.id, 100 - i));
  const gf = gearOffers().map((o, i) => itemL(o.item, o.price, o.guild, o.id, 50 - i));
  return [...of, ...gf];
}
const sellable = () => ({
  heroes: G.S.heroes.filter(h => !G.listed(h.id) && !G.top3().some(t => t.id === h.id) && !G.onExped(h.id) && h.rarity <= 2),
  items: G.S.items.filter(i => !G.listed(i.id) && !G.worn(i.id)),
});
function myListings(): (L & { l: CListing })[] {
  return (G.S.listings ?? []).flatMap(l => {
    const h = G.S.heroes.find(x => x.id === l.ref), it = G.S.items.find(x => x.id === l.ref);
    const base = h ? heroL(h, l.price, 'You', l.id, l.at) : it ? itemL(it, l.price, 'You', l.id, l.at) : null;
    return base ? [{ ...base, l }] : [];
  });
}

function filt<T extends L>(ls: T[]): T[] {
  let out = ls.filter(l => (F.cat === 'all' || (F.cat === 'hero' ? l.kind === 'hero' : F.cat === 'gear' ? l.kind === 'item' : false))
    && (!F.tiers.size || F.tiers.has(l.rname)) && (F.cls === 'all' || l.cls === F.cls) && (!F.min || l.price >= F.min) && (!F.max || l.price <= F.max));
  out = out.slice().sort(F.sort === 'low' ? (a, b) => a.price - b.price : F.sort === 'high' ? (a, b) => b.price - a.price : F.sort === 'power' ? (a, b) => b.power - a.power : (a, b) => b.at - a.at);
  return out;
}
// One chip per rarity name present (hero tiers and gear rarities share Common and Rare), in rising order.
function tierChips(ls: L[]): [string, string, string][] {
  const m = new Map<string, [string, string, string]>();
  for (const l of ls.slice().sort((a, b) => a.tier - b.tier)) if (!m.has(l.rname)) m.set(l.rname, [l.rname, l.rname, l.tc]);
  return [...m.values()];
}

// ---------- view ----------
export function marketView() {
  const S = G.S, all = F.mode === 'browse' ? browseListings() : [...myListings(), ...sellTiles()];
  const shown = filt(all);
  const capLeft = KEY_LIMIT_PER_WALLET - S.keysBought;
  // The two things sold for real money sit in one compact row, so the first listings show above the fold on a phone.
  const keyAct = capLeft <= 0 ? 'All 10 bought' : S.wallet ? `${DEVNET_KEY_PRICE} devnet SOL` : 'Connect wallet';
  const chev = G.svg('<path d="M9 5l7 7-7 7"/>', 16);
  const keyTile = `<button class="mk16-pr key" id="buykey-chain" ${capLeft <= 0 ? 'disabled' : ''} aria-label="Bridge key, ${DEVNET_KEY_PRICE} devnet SOL. ${capLeft <= 0 ? 'You bought all 10' : S.wallet ? 'Buy one' : 'Connect a wallet to buy one'}">
    <span class="mk16-pi"><img class="g16-item" src="/img/v44/r-bridge.webp?v=1" alt=""></span>
    <span class="mk16-pt"><b>Bridge key</b><small class="act">${capLeft > 0 ? '<i class="sol-ic" aria-hidden="true"></i>' : ''}${keyAct}</small></span>${chev}</button>`;
  const pk = premium && typeof premium.premiumSheet === 'function';
  const bal = pk && typeof premium!.glassBalance === 'function' ? (premium!.glassBalance as () => number)() : 0;
  const glassTile = pk ? `<button class="mk16-pr glass" id="mk-glass" aria-label="Minisol, you have ${bal}. Buy more">
    <span class="mk16-pi">${glassIcon(28)}</span><span class="mk16-pt"><b>Minisol</b><small>You have ${bal.toLocaleString('en')}</small></span>${chev}</button>` : '';
  const catOpts: [string, string][] = [['all', 'All'], ['hero', 'Heroes'], ['gear', 'Gear'], ['keys', 'Keys']];
  const mine = (S.listings ?? []).length;
  const keysOnly = F.cat === 'keys';
  const nf = nFilters();
  const floor = shown.length ? Math.min(...shown.map(l => l.price)) : 0;
  const deal = F.mode === 'browse' && !keysOnly ? bestDeal(shown) : null; // stands on its own above the grid, so the grid leaves it out
  const info = F.mode === 'browse' ? `<button class="g17-info" id="mk-info" aria-haspopup="dialog" aria-label="About Bridge keys and devnet SOL">${G.svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', 20)}</button>` : '';
  return `<div class="vhead mk16-head"><h1>Market</h1>
    <div class="mk16-mode g17-mode">${info}${segHTML('mkm', [['browse', 'Buy'], ['sell', `Sell${mine ? ` <i class="mk16-n">${mine}</i>` : ''}`]], F.mode, 'Buy or sell')}</div></div>
  <section class="mk16">
    ${F.mode === 'browse' ? `<div class="mk16-promos g17-promos">${keyTile}${glassTile}</div>` : `<p class="mk16-note">The Guild Exchange pays up to 1.1x fair value: ${G.exchLeft().toLocaleString('en')} gold left today, 5% fee.</p>`}
    <div class="mk16-bar">${segHTML('mkc', F.mode === 'sell' ? catOpts.slice(0, 3) : catOpts, F.cat, 'Category')}
      ${keysOnly ? '' : `<button class="mk16-fbtn ${nf ? 'on' : ''}" id="mk-filt" aria-haspopup="dialog" aria-label="Filters${nf ? `, ${nf} on` : ''}">${G.svg('<path d="M4 6h16M7 12h10M10 18h4"/>', 18)}Filters${nf ? `<i class="mk16-n">${nf}</i>` : ''}</button>`}</div>
    ${keysOnly ? '' : `<p class="mk16-stats" aria-live="polite"><span>${shown.length} ${F.mode === 'browse' ? 'listed' : shown.length === 1 ? 'item' : 'items'}</span>${shown.length ? `<span>From ${coin(floor)}</span>` : ''}${nf ? '<button class="mk16-clear" id="mk-clear">Clear filters</button>' : ''}</p>`}
    ${F.mode === 'browse' && !keysOnly ? dealHTML(deal) : ''}
    ${keysOnly ? `<p class="g16-empty">Bridge keys are sold above. Guild keys are bound to you and are never listed.</p>`
      : gridHTML(shown.filter(l => l.id !== deal?.id).map(F.mode === 'browse' ? browseTile : sellTile), F.mode === 'browse' ? 'Listings' : 'Your listings and things to sell',
        F.mode === 'browse' ? (all.length ? 'Nothing matches these filters.' : 'You bought every offer today. New ones come tomorrow.') : 'Nothing to sell yet. Heroes outside your raid squad and gear you have not equipped can be sold.')}
    ${F.mode === 'sell' && (S.trades ?? []).length ? `<details class="mk16-trades"><summary>Your trades</summary>${S.trades!.slice(0, 8).map(t => `<p>${esc(t.text)}</p>`).join('')}</details>` : ''}
  </section>`;
}
// Rarity, class, sort and price live in a sheet, so the bar above the grid never runs off a 360 px screen.
function filterSheet() {
  sheet('mkf', () => {
    const all = F.mode === 'browse' ? browseListings() : [...myListings(), ...sellTiles()], n = filt(all).length;
    const cls: [string, string][] = [['all', 'All classes'], ...(Object.keys(CLASSES) as HeroClass[]).map(c => [c, CLASSES[c].name] as [string, string])];
    const sorts: [string, string][] = [['new', 'Newest'], ['low', 'Cheapest'], ['high', 'Priciest'], ['power', 'Strongest']];
    return `${closeBtn()}<div class="sh16-body mkf"><h2>Filters</h2>
      <fieldset><legend>Rarity</legend>${chipsHTML('mkt', tierChips(all), F.tiers, 'Rarity')}</fieldset>
      <div class="mkf-two">${F.cat === 'gear' ? '' : `<fieldset><legend>Class</legend>${selectHTML('mk-cls', cls, F.cls, 'Class')}</fieldset>`}
        <fieldset><legend>Sort</legend>${selectHTML('mk-sort', sorts, F.sort, 'Sort')}</fieldset></div>
      <fieldset><legend>Price in gold</legend><div class="mkf-price">
        <label><span class="sr">Lowest price</span><input id="mk-min" type="number" inputmode="numeric" min="0" placeholder="Min" value="${F.min || ''}"></label><span aria-hidden="true">to</span>
        <label><span class="sr">Highest price</span><input id="mk-max" type="number" inputmode="numeric" min="0" placeholder="Max" value="${F.max || ''}"></label></div></fieldset>
      <div class="sh16-act row"><button class="btn" data-act="reset" ${nFilters() ? '' : 'disabled'}>Clear</button><button class="btn primary" data-close>Show ${n}</button></div></div>`;
  }, m => {
    bindFilters(m, (_k, id, v) => {
      if (id === 'mkt') toggle(F.tiers, v); else if (id === 'mk-cls') F.cls = v; else if (id === 'mk-sort') F.sort = v; else return;
      sfx('tap'); G.render();
    });
    const price = (id: string, k: 'min' | 'max') => { const e = m.querySelector<HTMLInputElement>(`#${id}`); if (e) e.onchange = () => { F[k] = Math.max(0, Math.round(+e.value || 0)); G.render(); }; };
    price('mk-min', 'min'); price('mk-max', 'max');
    m.querySelector<HTMLButtonElement>('[data-act="reset"]')?.addEventListener('click', () => { clearFilters(); sfx('tap'); G.render(); });
  });
}
const clearFilters = () => { F.tiers.clear(); F.cls = 'all'; F.sort = 'new'; F.min = 0; F.max = 0; };

// A listing's usual price: what the same piece last went for between the guilds, near its fair value (seeded per listing,
// so it holds still all day). Shown small under the price, so a cheap or dear offer reads at a glance.
function lastSale(l: L) {
  const fair = l.hero ? G.heroValue(l.hero) : l.item ? G.itemValue(l.item) : l.price;
  return Math.max(1, Math.round(fair * (1 + G.seeded('last-' + l.id)() * 0.42)));
}
const serialOf = (l: L) => { const h = l.hero as (CHero & { serial?: number; src?: string }) | undefined; return h?.serial && h.src === 'pool' ? `#${h.serial}/${HERO_POOL[h.rarity] ?? ''}` : ''; };
const sellerShort = (s: string) => s === 'You' ? 'You' : s ? s : 'Guild';
// Rarity is the bottom bar and the pips on the art; heroes add their class mark top left. The serial (bought-key
// heroes) sits top right. The seller's guild lives in the listing's sheet.
function cues(l: L) {
  const sn = serialOf(l);
  return `${l.cls ? classMark(l.cls, CLASSES[l.cls].name) : ''}${sn ? `<span class="mk-ser g17-ser">${sn}</span>` : ''}`;
}
/** The price against the usual price: a small arrow and the difference, green under it and ember over it. */
function vsLast(l: L) {
  const last = lastSale(l), d = l.price - last;
  if (!d) return '';
  return `<span class="g17-vs ${d < 0 ? 'lo' : 'hi'}" title="Against the usual price"><i aria-hidden="true">${d < 0 ? '▼' : '▲'}</i>${Math.abs(d).toLocaleString('en')} ${d < 0 ? 'below' : 'above'}<span class="us47"> usual</span></span>`;
}
/** r16: the listing furthest under its usual price, as one featured row above the grid (none if nothing is under). */
function bestDeal(shown: L[]): (L & { gap: number }) | null {
  let best: L | null = null, gap = 0;
  for (const l of shown) { const g = lastSale(l) - l.price; if (g > gap) { gap = g; best = l; } }
  return best ? { ...best as L, gap } : null;
}
function dealHTML(best: (L & { gap: number }) | null) {
  if (!best) return ''; const gap = best.gap;
  const can = G.S.gold >= best.price, nm = esc(best.name.split(',')[0]);
  return `<div class="mk16-deal" style="--tc:${best.tc}"><button class="mk16-deal-open" data-lst="${best.id}" aria-label="Best deal today: ${nm}, ${gap} under the usual price"><span class="mk16-deal-art">${best.art}</span><span class="mk16-deal-txt"><small>Best deal today</small><b>${nm}</b><small class="mk16-deal-f">${best.rname}, power ${best.kind === 'hero' ? '' : '+'}${best.power}</small><em>${gap.toLocaleString("en")} under usual price</em></span></button><button class="b16 g17-buy ${can ? 'can deal' : ''}" data-buyl="${best.id}" ${can ? '' : 'disabled'} aria-label="Buy ${nm} for ${best.price} gold">Buy ${coin(best.price)}</button></div>`;
}
function browseTile(l: L): Tile {
  const can = G.S.gold >= l.price, last = lastSale(l);
  return { open: `data-lst="${l.id}"`, label: `${l.rname} ${l.name}, ${l.price} gold, ${l.price < last ? `${last - l.price} under` : l.price > last ? `${l.price - last} over` : 'the same as'} the usual price, from ${sellerShort(l.seller)}`,
    art: l.art, name: esc(l.name.split(',')[0]), tc: l.tc, tier: l.tier, cls: `${l.kind} mk`, mark: `${cues(l)}<span class="g17-pw" aria-hidden="true">${l.kind === 'hero' ? '' : '+'}${l.power}</span>`,
    fact: vsLast(l) || undefined,
    // r16: one action per tile, the price inside it; solid ember only where the gold is there.
    foot: `<div class="gt-foot g17-foot"><button class="b16 g17-buy ${can ? (l.price < last ? 'can deal' : 'can') : ''}" data-buyl="${l.id}" ${can ? '' : 'disabled'} aria-label="Buy ${esc(l.name)} for ${l.price} gold${can ? '' : `, you need ${l.price - G.S.gold} more`}">Buy ${coin(l.price)}</button></div>` };
}
// Sell mode: your listings first (with their state), then what can be listed.
type SellT = L & { l?: CListing };
function sellTiles(): SellT[] {
  const s = sellable();
  return [...s.heroes.map(h => heroL(h, G.heroValue(h), 'You', 'sh-' + h.id, 0)), ...s.items.map(i => itemL(i, G.itemValue(i), 'You', 'si-' + i.id, 0))];
}
function sellTile(l: SellT): Tile {
  const state = l.l ? (!l.l.sellAt ? 'Will not sell' : 'Listed') : '';
  return { open: `data-sel="${l.id}"`, label: `${l.rname} ${l.name}${l.l ? `, listed for ${l.price} gold` : `, fair price about ${l.price} gold`}`, art: l.art, name: esc(l.name.split(',')[0]), tc: l.tc, tier: l.tier, cls: `${l.kind} mk`,
    mark: `${cues(l)}${l.l ? `<span class="gt-tag st ${l.l.sellAt ? '' : 'warn'}">${state}</span>` : ''}`,
    foot: `<div class="gt-foot g17-foot">${coin(l.price)}<span class="gt-hint">${l.l ? 'Yours' : 'Fair price'}</span></div>` };
}

// ---------- actions ----------
function buy(id: string) {
  const S = G.S, o = G.offers().find(x => x.id === id), g = o ? null : gearOffers().find(x => x.id === id);
  const price = o?.price ?? g?.price; if (price === undefined || S.gold < price) return false;
  S.gold -= price; (S.bought ??= []).push(id);
  if (o) S.heroes.push({ ...o.hero, id: G.uidGen(), since: Date.now() });
  else S.items.push({ ...g!.item, id: G.uidGen(), by: g!.guild });
  const name = o ? o.hero.name : g!.item.name;
  (S.trades ??= []).unshift({ at: Date.now(), text: `Bought ${name} from ${o?.guild ?? g!.guild} for ${price} gold.` });
  track('market_buy', { kind: o ? 'hero' : 'item', gold: price });
  G.save(); sfx('coin'); G.render(); G.toast(o ? `${name.split(',')[0]} joined your guild.` : `${name} is in your inventory.`, 'epic');
  return true;
}
export async function listForSale(ref: string, price: number) {
  const S = G.S, h = S.heroes.find(x => x.id === ref), it = S.items.find(x => x.id === ref);
  if ((!h && !it) || G.listed(ref)) return false;
  if (h && (h.rarity > 2 || underOath(h) || G.onExped(h.id) || G.top3().some(t => t.id === h.id))) return false;
  if (it && G.worn(it.id)) return false;
  const value = h ? G.heroValue(h) : G.itemValue(it!);
  let sig: string | undefined;
  if (S.wallet) {
    try { sig = 'msg:' + await signText(`Riftforge listing\n${h ? `${TIER[h.rarity]} ${h.name}` : it!.name}\nPrice: ${price} gold\nWallet: ${S.wallet}\nDevnet prototype, no funds move.`); }
    catch { G.toast('Listing not signed. It was not listed.', 'warn'); return false; }
  }
  if (G.listed(ref)) return false;
  const d = G.saleDelay(price, value);
  (S.listings ??= []).push({ id: G.uidGen(), kind: h ? 'hero' : 'item', ref, price, at: Date.now(), sellAt: d ? Date.now() + d : 0, sig });
  G.save(); sfx('tap'); G.render(); G.toast(sig ? 'Listed and signed.' : 'Listed.');
  return true;
}

// ---------- sheets ----------
/** The devnet notes, one tap away from the key row instead of two lines above the listings. */
function devnetSheet() {
  sheet('info', () => `${closeBtn()}<div class="sh16-body"><h2>Devnet keys</h2>
    <p class="sh16-line">This is a test build on Solana devnet. A Bridge key costs ${DEVNET_KEY_PRICE} devnet SOL, which is free test money: no real SOL is ever charged.</p>
    <p class="sh16-line">You have bought ${G.S.keysBought} of ${KEY_LIMIT_PER_WALLET}. Each wallet can buy up to ${KEY_LIMIT_PER_WALLET}.</p>
    <div class="sh16-act"><a class="btn" href="https://faucet.solana.com" target="_blank" rel="noopener">Get devnet SOL</a></div></div>`, () => {});
}
function detailHTML(l: L) {
  const h = l.hero, i = l.item, def = h ? HEROES.find(d => d.id === h.hid) : undefined;
  return `<div class="sh16-art k-${l.kind}" style="--tc:${l.tc}">${l.art}</div>
    <div class="sh16-body"><h2>${esc(l.name.split(',')[0])}</h2>
    <p class="sh16-facts"><span class="r" style="--tc:${l.tc}">${l.rname}</span>${h ? `<span>${CLASSES[h.cls].name}</span>` : `<span>${SlotName(i!.slot)}</span>`}<span>Power ${l.power}</span>${i ? `<span>Quality ${i.quality}</span>` : ''}</p>
    ${def ? `<p class="sh16-line">${esc(def.line)}</p>` : i ? `<p class="sh16-line">${i.props.map(esc).join(', ')}</p>` : ''}
    <p class="sh16-from">${l.seller === 'You' ? 'Your listing' : `From ${esc(l.seller)}. Last sale ${lastSale(l).toLocaleString('en')} gold.`}</p></div>`;
}
function openListing(id: string) {
  const find = () => browseListings().find(x => x.id === id);
  const first = find(); if (!first) return;
  sheet('lst', () => {
    const l = find(); if (!l) return `${closeBtn()}<p class="g16-empty">Bought.</p>`;
    const can = G.S.gold >= l.price;
    return `${closeBtn()}${detailHTML(l)}<div class="sh16-act">${coin(l.price)}
      <button class="btn primary big" data-act="buy" ${can ? '' : 'disabled'}>${can ? 'Buy' : `Need ${(l.price - G.S.gold).toLocaleString('en')} more gold`}</button></div>`;
  }, m => { m.querySelector<HTMLButtonElement>('[data-act="buy"]')?.addEventListener('click', () => { if (buy(id)) m.querySelector<HTMLButtonElement>('[data-close]')?.click(); }); });
}
/** Sell sheet for a hero or item id (also opened from the inventory). */
export function openSell(ref: string) {
  const S = G.S;
  const view = () => {
    const lst = (S.listings ?? []).find(x => x.ref === ref);
    const h = S.heroes.find(x => x.id === ref), it = S.items.find(x => x.id === ref);
    if (!h && !it) return `${closeBtn()}<p class="g16-empty">Sold.</p>`;
    const l = h ? heroL(h, lst?.price ?? G.heroValue(h), 'You', ref, 0) : itemL(it!, lst?.price ?? G.itemValue(it!), 'You', ref, 0);
    const fair = h ? G.heroValue(h) : G.itemValue(it!);
    if (lst) return `${closeBtn()}${detailHTML(l)}<div class="sh16-act">${coin(lst.price)}
      <p class="sh16-state">${!lst.sellAt ? 'Above 1.1x fair value: the Guild Exchange will not buy it. A player still might.' : 'Waiting for a buyer.'}</p>
      <button class="btn big" data-act="unlist">Take back</button></div>`;
    const lockD = h && (h as { lockUntil?: number }).lockUntil! > Date.now() ? Math.ceil(((h as { lockUntil?: number }).lockUntil! - Date.now()) / 864e5) : 0;
    const why = lockD ? `Fresh from a Hero chest: it can be traded in ${lockD} ${lockD === 1 ? 'day' : 'days'}.` : h && h.rarity > 2 ? 'Mythic and Legendary heroes trade between players at launch.' : h && G.top3().some(t => t.id === h.id) ? 'In your raid squad. Squad heroes stay home.' : h && underOath(h) ? 'Under oath. Lift the oath on the hero card first.' : h && G.onExped(h.id) ? 'Away on an expedition.' : it && G.worn(it.id) ? 'Equipped. Unequip it first.' : '';
    return `${closeBtn()}${detailHTML(l)}${why ? `<p class="sh16-state">${why}</p>` : `<form class="sh16-sellf" data-act="sellf">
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
export function bindMarket(app: HTMLElement) {
  if (!app.querySelector('.mk16')) return;
  bindFilters(app, (kind, id, v) => {
    if (id === 'mkm') { F.mode = v as typeof F.mode; F.tiers.clear(); if (F.cat === 'keys') F.cat = 'all'; }
    else if (id === 'mkc') { F.cat = v as Cat; F.tiers.clear(); }
    else return;
    void kind; sfx('tap'); G.render();
  });
  document.getElementById('mk-filt')?.addEventListener('click', () => { sfx('tap'); filterSheet(); });
  document.getElementById('mk-clear')?.addEventListener('click', () => { clearFilters(); sfx('tap'); G.render(); });
  app.querySelectorAll<HTMLButtonElement>('[data-lst]').forEach(b => b.onclick = () => { sfx('tap'); openListing(b.dataset.lst!); });
  app.querySelectorAll<HTMLButtonElement>('[data-buyl]').forEach(b => b.onclick = () => buy(b.dataset.buyl!));
  app.querySelectorAll<HTMLButtonElement>('[data-sel]').forEach(b => b.onclick = () => {
    const id = b.dataset.sel!, ref = id.startsWith('sh-') || id.startsWith('si-') ? id.slice(3) : (G.S.listings ?? []).find(l => l.id === id)?.ref;
    if (ref) { sfx('tap'); openSell(ref); }
  });
  document.getElementById('mk-glass')?.addEventListener('click', () => { (premium?.premiumSheet as (() => void) | undefined)?.(); });
  document.getElementById('mk-info')?.addEventListener('click', () => { sfx('tap'); devnetSheet(); });
}
/** Opens the Market on the Sell side (used by the inventory's Sell action). */
export function marketSell(ref: string) { F.mode = 'sell'; F.cat = 'all'; F.tiers.clear(); G.go('market'); setTimeout(() => openSell(ref), 60); }
