// v57 Market (owner 2026-12-25): a shop with two sides, Buy and Sell. Buy is three short shelves: gear today, blades for a raid,
// and keys. Sell is what you can part with. No filters or statistics: a day's shop is seven things.
// v53: no hero is sold or bought here. Heroes come out of Hero chests, the Market hires out blades for a day (hire.ts).
// chests and Guild keys are bound and never listed; the Exchange pays at most 1.1x fair value, below the cheapest
// offer (1.05x), so buying to resell never pays; gold never turns into SOL.
import './market57.css';
import { hire, hireWhy } from './hire';
import { seatFor } from './muster';
import { G, type CHero, type CItem, type CListing } from './ctx';
import { CLASSES, ELEMENTS, HEROES, KEY_LIMIT_PER_WALLET, RARITY, RARITY_COLOR, RARITY_TIER, RECIPES, SlotName, TIER, TIER_COLOR, type El, type HeroClass, type Rarity } from './data';
import { DEVNET_KEY_PRICE, signText } from './chain';
import { cx, glassIcon } from './econ';
import { sfx } from './sound';
import { track } from './analytics';
import { bindFilters, classMark, closeBtn, coin, esc, glyph, gridHTML, limg, segHTML, sheet, type Tile } from './grid';

// Minisol (premium.ts, the economy engineer's file) is optional at build time: if it exists, its pack sheet gets a tile.
const premiumMod = import.meta.glob('./premium.ts') as Record<string, () => Promise<Record<string, unknown>>>;
let premium: Record<string, unknown> | null = null;
for (const k in premiumMod) premiumMod[k]().then(m => { premium = m; if (location.hash === '#market') G.render(); }).catch(() => {});

let mode: 'buy' | 'sell' = 'buy';

// ---------- listings ----------
// tier: the step on the one 5-step rarity scale (items map Common, Rare, Mythic, Legendary onto it).
interface L { id: string; kind: 'hero' | 'item'; name: string; tier: number; tc: string; rname: string; price: number; power: number; cls?: HeroClass; seller: string; art: string; at: number; hero?: CHero; item?: CItem }
const heroL = (h: CHero, price: number, seller: string, id: string, at: number): L =>
  ({ id, kind: 'hero', name: h.name, tier: h.rarity, tc: TIER_COLOR[h.rarity], rname: TIER[h.rarity], price, power: G.heroPower(h), cls: h.cls, seller, art: heroArtHTML(h), at, hero: h });
const itemL = (i: CItem, price: number, seller: string, id: string, at: number): L =>
  ({ id, kind: 'item', name: i.name, tier: RARITY_TIER[i.rarity] ?? 0, tc: RARITY_COLOR[i.rarity], rname: RARITY[i.rarity], price, power: i.power, seller, art: itemArtHTML(i), at, item: i });

export const heroArtHTML = (h: { cls: HeroClass; hid?: string; name: string; rarity: number }) => `<span class="g16-bd bg59 t${h.rarity}" aria-hidden="true"></span>${limg(G.heroCut(h), 'g16-hero', '')}`;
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
const blades = () => G.offers().map((o, i) => heroL(o.hero, o.price, o.guild, o.id, 100 - i));
const gearToday = () => gearOffers().map((o, i) => itemL(o.item, o.price, o.guild, o.id, 50 - i));
const sellable = () => ({
  items: G.S.items.filter(i => !G.listed(i.id) && !G.worn(i.id)),
});
function myListings(): (L & { l: CListing })[] {
  return (G.S.listings ?? []).flatMap(l => { const it = G.S.items.find(x => x.id === l.ref); return it ? [{ ...itemL(it, l.price, 'You', l.id, l.at), l }] : []; });
}

// ---------- view ----------
export function marketView() {
  const S = G.S, n = (S.listings ?? []).length;
  return `<div class="vhead mk57-head"><h1>Market</h1>${segHTML('mkm', [['buy', 'Buy'], ['sell', `Sell${n ? ` <i class="mk16-n">${n}</i>` : ''}`]], mode, 'Buy or sell')}</div>
  <section class="mk16 mk57">${mode === 'buy' ? buyHTML() : sellHTML()}</section>`;
}
const shelf = (id: string, name: string, line: string, body: string, more = '') => `<section class="mk57-shelf s-${id}" aria-labelledby="mk57-${id}"><div class="mk57-sh"><h2 id="mk57-${id}">${name}</h2>${more}<p>${line}</p></div>${body}</section>`;
function buyHTML() {
  const S = G.S, deal = bestDeal(gearToday()), gear = gearToday().sort((a, b) => +(b.id === deal?.id) - +(a.id === deal?.id) || b.power - a.power), left = KEY_LIMIT_PER_WALLET - S.keysBought;
  const packs = premium && typeof premium.premiumSheet === 'function', bal = packs && typeof premium!.glassBalance === 'function' ? (premium!.glassBalance as () => number)() : 0;
  const row = (id: string, art: string, name: string, line: string, act: string, off = false) => `<button class="mk57-row" id="${id}" ${off ? 'disabled' : ''}><span class="mk57-art">${art}</span><span><b>${name}</b><small>${line}</small></span><em>${act}</em></button>`;
  return shelf('gear', 'Gear today', 'Four new pieces every day.', gearToday().length ? gridHTML(gear.map(l => buyTile(l, l.id === deal?.id)), 'Gear today', '') : '<p class="mk57-none">You took everything. New pieces come tomorrow.</p>')
    + shelf('hire', 'Blades for a raid', 'One day with you, no place needed.', blades().length ? gridHTML(blades().map(l => buyTile(l)), 'Blades for hire', '') : '<p class="mk57-none">Everyone is hired. Others come tomorrow.</p>')
    + shelf('keys', 'Chests and Minisol', 'Test money of Solana devnet, never real SOL.', `<div class="mk57-rows">${row('buykey-chain', '<img src="/img/v44/chest-hero-s.webp?v=1" alt="">', 'Hero chest', left > 0 ? `${left} of ${KEY_LIMIT_PER_WALLET} left for you` : `You bought all ${KEY_LIMIT_PER_WALLET}`, left <= 0 ? '' : S.wallet ? `<i class="sol-ic" aria-hidden="true"></i>${DEVNET_KEY_PRICE} SOL` : 'Connect wallet', left <= 0)}${packs ? row('mk-glass', glassIcon(34), 'Minisol', `You have ${bal.toLocaleString('en')}`, 'See packs') : ''}</div>`,
      `<button class="g17-info" id="mk-info" aria-haspopup="dialog" aria-label="About devnet">${G.svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', 20)}</button>`);
}
function sellHTML() {
  const S = G.S, mine = myListings(), rest = sellTiles().sort((a, b) => b.price - a.price);
  if (!mine.length && !rest.length) return '<div class="mk57-empty"><p>Nothing to sell yet. Gear that nobody wears can be sold here.</p><button class="btn primary" data-tab="rift">Find gear in the Rift</button></div>';
  return (mine.length ? shelf('mine', 'For sale now', 'Tap one to take it back.', gridHTML(mine.map(sellTile), 'For sale now', '')) : '')
    + (rest.length ? shelf('rest', 'You can sell', `The Exchange takes 5% and has ${G.exchLeft().toLocaleString('en')} gold left today.`, gridHTML(rest.map(sellTile), 'You can sell', '')) : '')
    + ((S.trades ?? []).length ? `<details class="mk16-trades"><summary>Your trades</summary>${S.trades!.slice(0, 8).map(t => `<p>${esc(t.text)}</p>`).join('')}</details>` : '');
}

// A listing's usual price: what the same piece last went for between the guilds, near its fair value (seeded per listing,
// so it holds still all day). Shown small under the price, so a cheap or dear offer reads at a glance.
function lastSale(l: L) {
  const fair = l.item ? G.itemValue(l.item) : l.price;
  return Math.max(1, Math.round(fair * (1 + G.seeded('last-' + l.id)() * 0.42)));
}
// Rarity is the bottom bar and the pips on the art; a blade for hire adds its class mark top left.
function cues(l: L) {
  return `${l.cls ? classMark(l.cls, CLASSES[l.cls].name) : ''}`;
}
/** r16: the listing furthest under its usual price, marked on its tile (none if nothing is under). */
function bestDeal(shown: L[]): (L & { gap: number }) | null {
  let best: L | null = null, gap = 0;
  for (const l of shown) if (l.item) { const g = lastSale(l) - l.price; if (g > gap) { gap = g; best = l; } }
  return best ? { ...best as L, gap } : null;
}
function buyTile(l: L, deal = false): Tile {
  const can = G.S.gold >= l.price, verb = l.hero ? 'Hire' : 'Buy';
  return { open: `data-lst="${l.id}"`, label: `${l.rname} ${l.name}, ${l.price} gold${l.hero ? ', for a day' : ''}${deal ? ', best deal today' : ''}`,
    art: l.art, name: esc(l.name.split(',')[0]), tc: l.tc, tier: l.tier, cls: `${l.kind} mk`, mark: `${cues(l)}<span class="g17-pw" aria-hidden="true">${l.kind === 'hero' ? '' : '+'}${l.power}</span>${deal ? '<span class="mk57-deal">Best deal</span>' : ''}`,
    foot: `<div class="gt-foot g17-foot"><button class="b16 g17-buy ${can ? 'can' : ''}" data-buyl="${l.id}" ${can ? '' : `disabled data-why="You need ${(l.price - G.S.gold).toLocaleString('en')} more gold."`} aria-label="${verb} ${esc(l.name)} for ${l.price} gold${can ? '' : `, you need ${l.price - G.S.gold} more`}">${verb} ${coin(l.price)}</button></div>` };
}
// Sell mode: your listings first (with their state), then what can be listed.
type SellT = L & { l?: CListing };
function sellTiles(): SellT[] {
  return [...sellable().items.map(i => itemL(i, G.itemValue(i), 'You', 'si-' + i.id, 0))];
}
function sellTile(l: SellT): Tile {
  const state = l.l ? (!l.l.sellAt ? 'Will not sell' : 'Listed') : '';
  return { open: `data-sel="${l.id}"`, label: `${l.rname} ${l.name}${l.l ? `, listed for ${l.price} gold` : `, fair price about ${l.price} gold`}`, art: l.art, name: esc(l.name.split(',')[0]), tc: l.tc, tier: l.tier, cls: `${l.kind} mk`,
    mark: `${cues(l)}${l.l ? `<span class="gt-tag st ${l.l.sellAt ? '' : 'warn'}">${state}</span>` : ''}`,
    foot: `<div class="gt-foot g17-foot">${coin(l.price)}</div>` };
}

// ---------- actions ----------
function buy(id: string) {
  const S = G.S, o = G.offers().find(x => x.id === id);
  if (o) { if (!hire(id)) return false; sfx('coin'); G.render(); G.toast(`${o.hero.name.split(',')[0]} is yours until this time tomorrow.`, 'epic'); return true; }
  const g = gearOffers().find(x => x.id === id); if (!g || S.gold < g.price) return false;
  S.gold -= g.price; (S.bought ??= []).push(id); S.items.push({ ...g.item, id: G.uidGen(), by: g.guild });
  (S.trades ??= []).unshift({ at: Date.now(), text: `Bought ${g.item.name} from ${g.guild} for ${g.price} gold.` });
  track('market_buy', { kind: 'item', gold: g.price });
  G.save(); sfx('coin'); G.render(); G.toast(`${g.item.name} is in your inventory.`, 'epic');
  return true;
}
export async function listForSale(ref: string, price: number) {
  const S = G.S, it = S.items.find(x => x.id === ref); if (!it || G.listed(ref) || G.worn(it.id)) return false;
  let sig: string | undefined;
  if (S.wallet) {
    try { sig = 'msg:' + await signText(`Riftforge listing\n${it.name}\nPrice: ${price} gold\nWallet: ${S.wallet}\nDevnet prototype, no funds move.`); }
    catch { G.toast('Listing not signed. It was not listed.', 'warn'); return false; }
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
function detailHTML(l: L) {
  const h = l.hero, i = l.item, def = h ? HEROES.find(d => d.id === h.hid) : undefined;
  return `<div class="sh16-art k-${l.kind}" style="--tc:${l.tc}">${l.art}</div>
    <div class="sh16-body"><h2>${esc(l.name.split(',')[0])}</h2>
    <p class="sh16-facts"><span class="r" style="--tc:${l.tc}">${l.rname}</span>${h ? `<span>${CLASSES[h.cls].name}</span>` : `<span>${SlotName(i!.slot)}</span>`}<span>Power ${l.power}</span>${i ? `<span>Quality ${i.quality}</span>` : ''}</p>
    ${def ? `<p class="sh16-line">${esc(def.line)}</p>` : i ? `<p class="sh16-line">${i.props.map(esc).join(', ')}</p>` : ''}
    ${h ? '<ul class="hire53"><li>With you for one day, then home</li><li>No number: not one of the ten thousand</li><li>Cannot be trained or raised</li></ul>' : ''}<p class="sh16-from">${l.seller === 'You' ? 'Your listing' : `From ${esc(l.seller)}. ${h ? `${esc(hireWhy(l.seller))}${seatFor(h) ? ` It could take a seat at the Muster: ${seatFor(h)}.` : ''}` : `Usual price about ${lastSale(l).toLocaleString('en')} gold.`}`}</p></div>`;
}
function openListing(id: string) {
  const find = () => [...gearToday(), ...blades()].find(x => x.id === id);
  const first = find(); if (!first) return;
  sheet('lst', () => {
    const l = find(); if (!l) return `${closeBtn()}<p class="g16-empty">Taken.</p>`;
    const can = G.S.gold >= l.price;
    if (l.hero) return `${closeBtn()}${detailHTML(l)}<div class="sh16-act"><button class="btn" data-act="no">Not now</button>
      <button class="btn primary big" data-act="buy" ${can ? '' : 'disabled'}>${can ? `Hire ${coin(l.price)}` : `Need ${(l.price - G.S.gold).toLocaleString('en')} more gold`}</button></div>`;
    return `${closeBtn()}${detailHTML(l)}<div class="sh16-act">${coin(l.price)}
      <button class="btn primary big" data-act="buy" ${can ? '' : 'disabled'}>${can ? 'Buy' : `Need ${(l.price - G.S.gold).toLocaleString('en')} more gold`}</button></div>`;
  }, m => { m.querySelector('[data-act="no"]')?.addEventListener('click', () => m.querySelector<HTMLButtonElement>('[data-close]')?.click());
    m.querySelector<HTMLButtonElement>('[data-act="buy"]')?.addEventListener('click', () => { if (buy(id)) m.querySelector<HTMLButtonElement>('[data-close]')?.click(); }); });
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
export function bindMarket(app: HTMLElement) {
  if (!app.querySelector('.mk16')) return;
  bindFilters(app, (_k, id, v) => { if (id !== 'mkm') return; mode = v as typeof mode; sfx('tap'); G.render(); });
  app.querySelectorAll<HTMLButtonElement>('[data-lst]').forEach(b => b.onclick = () => { sfx('tap'); openListing(b.dataset.lst!); });
  app.querySelectorAll<HTMLButtonElement>('[data-buyl]').forEach(b => b.onclick = () => { const id = b.dataset.buyl!; if (G.offers().some(o => o.id === id)) { sfx('tap'); openListing(id); } else buy(id); }); // a hire is asked once more
  app.querySelectorAll<HTMLButtonElement>('[data-sel]').forEach(b => b.onclick = () => {
    const id = b.dataset.sel!, ref = id.startsWith('sh-') || id.startsWith('si-') ? id.slice(3) : (G.S.listings ?? []).find(l => l.id === id)?.ref;
    if (ref) { sfx('tap'); openSell(ref); }
  });
  document.getElementById('mk-glass')?.addEventListener('click', () => { (premium?.premiumSheet as (() => void) | undefined)?.(); });
  document.getElementById('mk-info')?.addEventListener('click', () => { sfx('tap'); devnetSheet(); });
}
/** Opens the Market on the Sell side (used by the inventory's Sell action). */
export function marketSell(ref: string) { mode = 'sell'; G.go('market'); setTimeout(() => openSell(ref), 60); }
