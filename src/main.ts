import './style.css';
import {
  ALLY_SQUADS, GUILD_ODDS, CHAPTERS, CHEST_ODDS, CLASSES, ELEMENTS, ENCOUNTERS, FAQ, HEROES, COMMON_HERO, HERO_POOL, KEY_LIMIT_PER_WALLET, ORE_ODDS,
  RARITY, RARITY_COLOR, TIER, TIER_COLOR, RECIPES, RIFTS, TOTAL_KEYS, recipeKey, BUILDINGS, B_MAX, bGold, bDust, bOre, bTime, POWERS, type BId, type Effect, type El, type HeroClass, type Rarity, type Rift, type Tier,
} from './data';
import { elementIcon } from './art';
import { FACE } from './avatars';
import { connectWallet, devnetBalance, disconnectWallet, shortAddr } from './wallet';
import { buyKeyOnDevnet, DEVNET_KEY_PRICE, explorerTx, signText } from './chain';
import { sfx, setMuted, isMuted } from './sound';
import { track } from './analytics';
import { clash, GUARDIANS } from './combat';

// ---------- art ----------
// Art that was redrawn after launch carries a revision so browsers drop the cached copy.
const ART = (n: string) => `/art/v3/${n}.webp${/^(ic-|bg-|map|rg-|fl-)/.test(n) ? '?r=12' : /^(hub-|b-|enemy-|rp-|key-|story-|forge|chest|arena|npc-|ui-plot)/.test(n) ? '?r=11' : /^(h-|c-)/.test(n) ? '?r=10' : /^(key-|story-)/.test(n) ? '?r=6' : /^(forge|chest|map|rift-)/.test(n) ? '?r=1' : /^av-/.test(n) ? '?r=7' : ''}`;
const img = (n: string, cls = '', alt = '') => `<img class="${cls}" data-art src="${ART(n)}" alt="${alt}" decoding="async" draggable="false">`;
const matImg = (el: El) => `<span class="mat-ic" style="--ec:${ELEMENTS[el].color}"><span class="mfb">${elementIcon(el, 0, 40)}</span>${img(`mat-${el}-sm`, 'mimg', ELEMENTS[el].name)}</span>`;
const heroArt = (h: { cls: HeroClass; hid?: string }, sm = true) => `h-${h.hid ?? COMMON_HERO[h.cls]}${sm ? '-sm' : ''}`;
const heroCut = (h: { cls: HeroClass; hid?: string }, sm = true) => `c-${h.hid ?? COMMON_HERO[h.cls]}${sm ? '-sm' : ''}`;
const itemImg = (icon: number, cls = '') => img(`item-${icon}-sm`, cls);

// Collectible hero card. Same painted hero on every tier; the tier changes the backdrop, frame and small details.
function cardHTML(h: { cls: HeroClass; hid?: string; name: string; rarity: Tier; src?: string; serial?: number }, power: number, extra = '') {
  const c = CLASSES[h.cls];
  return `<div class="hcard t${h.rarity} ${extra}" style="--cc:${c.color};--tc:${TIER_COLOR[h.rarity]}">
    <div class="hc-bg"></div>${img(heroCut(h), 'hc-art', h.name)}
    <div class="hc-frame"></div>
    <div class="hc-top"><span class="hc-pow" title="Power">${power}</span><span class="hc-gems" aria-hidden="true">${'<i></i>'.repeat(h.rarity + 1)}</span></div>
    ${h.src === 'pool' && h.serial ? `<span class="hc-src pool" title="From the fixed pool">#${h.serial} of ${HERO_POOL[h.rarity].toLocaleString('en')}</span>` : h.src === 'guild' ? '<span class="hc-src" title="From a Guild chest: bound, not from the fixed pool">Guild</span>' : ''}
    <div class="hc-plate"><b>${h.name}</b><small><i style="background:${c.color}"></i>${c.name}<em>${TIER[h.rarity]}</em></small></div>
  </div>`;
}

// ---------- state ----------
interface Hero { id: string; lvl?: number; hid?: string; cls: HeroClass; name: string; rarity: Tier; base: number; itemId?: string; gear?: Record<string, string>; src?: 'guild' | 'pool' | 'market' | 'start'; serial?: number }
interface Item { id: string; name: string; slot: string; rarity: Rarity; quality: number; power: number; props: string[]; by?: string; serial?: number; icon: number }
interface Raid {
  rift: string; ends: number; power: number; total: number;
  ev?: { id: string; at: number; done: boolean; paused?: number };
  mods: { loot: number; gold: number; rare: number; scroll?: boolean };
  fight?: { at: number; done: boolean; paused?: number; win?: boolean; started?: boolean };
  ally?: number; wound?: boolean; log: string[];
}
interface Listing { id: string; kind: 'hero' | 'item'; ref: string; price: number; at: number; sellAt: number; sig?: string }
interface State {
  v: 3; wallet: string | null; gold: number; mats: Record<string, number>; hearts: number;
  heroes: Hero[]; items: Item[]; found: Record<string, { by: string; at: number }>; scrolls: string[];
  chests: number; betaChest: boolean; keys: number; keysBought: number; legendSerial: number;
  raid: Raid | null; flags: Record<string, boolean | number | string>; seenCh: string[]; pool: number[]; intro: boolean; xp?: number; guild?: string;
  listings?: Listing[]; bought?: string[]; day?: string; trades?: { at: number; text: string; sig?: string }[];
  bkeys?: number; exped?: { ends: number; heroes: string[]; power: number }; daily?: Daily; ledger?: { day: string; in: number; out: number }; exch?: { day: string; spent: number };
  dust?: number; bld?: Record<BId, number>; builds?: { id: BId; ends: number; starts?: number }[]; charges?: { n: number; at: number }; sluiceAt?: number;
  avatar?: string; crest?: [number, number];
  hold?: { depth: number; best: Record<number, number>; rooms?: Record<number, number>; ms?: string[]; ms13?: boolean; patrol?: number; fails?: number; r8?: Record<number, number>; refund?: string; day: string; gold: number; week: string; hearts: number; keys: number; runs: number; last?: string; c5?: number[]; mode?: 'delve' | 'hold' };
}
// One day of play: a login streak (gift once a day) and three small tasks that pay a Guild key.
interface Daily { day: string; streak: number; gift: boolean; done: Record<string, number>; paid: boolean }

// ?slot=<name> keeps a separate save (for test runs and screenshots) without touching the main one.
const SLOT = new URLSearchParams(location.search).get('slot')?.replace(/[^a-z0-9-]/gi, '').slice(0, 20);
const KEY = 'riftforge-state-v3' + (SLOT ? ':' + SLOT : '');
const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const uidGen = () => Math.random().toString(36).slice(2, 9);

function fresh(): State {
  return {
    v: 3, wallet: null, gold: 50, mats: { 'iron:0': 3, 'ash:0': 2, 'crystal:0': 2, 'copper:0': 1 }, hearts: 0,
    heroes: [
      { id: uidGen(), hid: 'bor', cls: 'smith', name: 'Bor Anvilson', rarity: 0, base: 10 },
      { id: uidGen(), hid: 'lira', cls: 'hacker', name: 'Lira Null', rarity: 0, base: 10 },
      { id: uidGen(), hid: 'wren', cls: 'hunter', name: 'Wren Greycoat', rarity: 0, base: 10 },
    ],
    items: [], found: {}, scrolls: [], chests: 0, betaChest: false, keys: 0, keysBought: 0, legendSerial: 0,
    raid: null, flags: { tiers: true, pool2: true, gate: true }, seenCh: ['night'], pool: [...HERO_POOL], intro: false,
  };
}
let S: State = (() => {
  try { const s = JSON.parse(localStorage.getItem(KEY) || ''); if (s?.v === 3) return s; } catch { /* new state */ }
  return fresh();
})();
// Saves from before the 20-hero roster: give each hero the closest roster entry of its own trade. Trade, rarity and power stay as saved.
for (const h of S.heroes) {
  if (h.hid) continue;
  const same = HEROES.filter(x => x.cls === h.cls).sort((x, y) => Math.abs(x.rarity - h.rarity) - Math.abs(y.rarity - h.rarity));
  const d = same.find(x => x.name.startsWith(h.name)) ?? same[0];
  if (!d) continue;
  h.hid = d.id; h.name = d.name;
}
for (const h of S.heroes) { const d = HEROES.find(x => x.id === h.hid); if (d) h.name = d.name; }
// Saves from before the five hero tiers: Common stays, Rare/Epic/Legendary move up one step; the pool restarts.
S.flags ??= {};
if (!S.flags.tiers) {
  for (const h of S.heroes) h.rarity = ([0, 2, 3, 4][h.rarity] ?? 0) as Tier;
  S.pool = [...HERO_POOL]; S.flags.tiers = true;
}
// Saves from before the Guild/pool split: the pool counts only heroes drawn with bought keys.
if (!S.flags.pool2) {
  S.pool = HERO_POOL.map((n, t) => n - S.heroes.filter(h => h.src === 'pool' && h.rarity === t).length);
  for (const h of S.heroes) if (h.src !== 'pool') delete h.serial;
  S.flags.pool2 = true;
}
// Saves from before the Riftside: the Keep, Furnace and Raid Gate stand at level 1, the rest are empty plots.
S.bld ??= { keep: 1, furnace: 1, gate: 1, hall: 0, tower: 0, sluice: 0 };
S.dust ??= 60; S.builds ??= []; S.charges ??= { n: 5, at: Date.now() };
// Saves from before gear slots: the one item a hero wore moves into its own slot.
for (const h of S.heroes) {
  if (!h.itemId) continue;
  const it = S.items.find(i => i.id === h.itemId);
  if (it) (h.gear ??= {})[it.slot] = it.id;
  delete h.itemId;
}
// ---------- progression ----------
const XP_FOR = { forge: 20, recipe: 60, raid: 40, chest: 30, win: 25 } as const;
const level = () => Math.floor(Math.sqrt((S.xp ?? 0) / 40)) + 1;
const levelProgress = () => { const l = level(), a = (l - 1) ** 2 * 40, b = l ** 2 * 40; return ((S.xp ?? 0) - a) / (b - a); };
const esc = (t: string) => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const guildName = () => esc(S.guild || (S.wallet ? `Guild ${S.wallet.slice(0, 4)}` : 'Your guild'));
function gainXp(kind: keyof typeof XP_FOR) {
  const before = level(); S.xp = (S.xp ?? 0) + XP_FOR[kind];
  const d = rollDay(), k = kind === 'recipe' ? 'forge' : kind; d.done[k] = (d.done[k] ?? 0) + 1;
  if (level() > before) { S.bkeys = (S.bkeys ?? 0) + 1; setTimeout(() => toast(`Guild level ${level()}. The Guild sends you a key for your Vault.`, 'epic'), 600); }
}
// Keys you hold: bought keys (tradeable at launch) plus Guild keys earned in play (bound to you).
const keyCount = () => S.keys + (S.bkeys ?? 0);
// v13: all three can be done inside runs (rooms and offers) plus one strike at the Furnace.
const DAILY_TASKS = [{ k: 'rooms', n: 15, t: 'Clear 15 rooms' }, { k: 'offers', n: 2, t: 'Take 2 offers' }, { k: 'forge', n: 1, t: 'Forge 1 item' }] as const;
const STREAK_GIFT = (day: number) => day === 7 ? 'a Guild key' : `${15 * day} gold`;
// Days turn at the player's local midnight.
const localDay = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function dayKey() { return localDay(Date.now()); }
function rollDay(): Daily {
  const today = dayKey(), d = S.daily;
  if (d?.day === today) return d;
  const y = localDay(Date.now() - 864e5);
  S.daily = { day: today, streak: d?.day === y ? d.streak % 7 + 1 : 1, gift: false, done: {}, paid: false };
  save(); return S.daily;
}
const dailyAllDone = () => DAILY_TASKS.every(t => (rollDay().done[t.k] ?? 0) >= t.n);
// Every gold change is counted in today's ledger, so the profile can show what came in and what went out.
let prevGold = S.gold;
const save = () => {
  const today = dayKey(); if (S.ledger?.day !== today) S.ledger = { day: today, in: 0, out: 0 };
  const d = S.gold - prevGold; if (d > 0) S.ledger.in += d; else S.ledger.out -= d; prevGold = S.gold;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage unavailable */ }
};

// Four gear slots per hero: weapon, armor, amulet and tool. Each worn item adds its power.
const SLOTS = ['weapon', 'armor', 'amulet', 'tool'] as const;
const gearIds = (h: Hero) => Object.values(h.gear ?? {});
const worn = (id: string) => S.heroes.some(h => gearIds(h).includes(id));
const heroPower = (h: Hero) => h.base + 2 * ((h.lvl ?? 1) - 1) + Math.round(gearIds(h).reduce((a, id) => a + (S.items.find(i => i.id === id)?.power ?? 0), 0) * (h.hid === 'bor' ? 1.1 : 1));
const onExped = (id: string) => !!S.exped?.heroes.includes(id);
const top3 = () => S.heroes.filter(h => !(S.listings ?? []).some(l => l.ref === h.id) && !onExped(h.id)).sort((a, b) => heroPower(b) - heroPower(a)).slice(0, 3);
const squadPower = () => top3().reduce((a, h) => a + heroPower(h), 0);
const squadHas = (c: HeroClass) => top3().some(h => h.cls === c);
const addMat = (el: El, r: Rarity, n = 1) => { const k = `${el}:${r}`; S.mats[k] = (S.mats[k] ?? 0) + n; };
const playerName = () => (S.wallet ? shortAddr(S.wallet) : 'You');
const oreRarity = (boost: number): Rarity => { const x = rnd(); return x < ORE_ODDS[0] - boost * 4 ? 0 : x < ORE_ODDS[1] - boost ? 1 : x < ORE_ODDS[2] - boost / 10 ? 2 : 3; };

// ---------- shell ----------
type Tab = 'rift' | 'home' | 'map' | 'forge' | 'squad' | 'chests' | 'market' | 'book' | 'story' | 'faq' | 'profile';
const TABS: Tab[] = ['rift', 'home', 'forge', 'map', 'squad', 'chests', 'market', 'book', 'story', 'faq', 'profile'];
// The phone bar holds the core loop; the rest is reached from Home.
const PHONE_TABS: Tab[] = ['home', 'forge', 'map', 'squad', 'chests'];
const TAB_NAME: Record<Tab, string> = { rift: 'Rift', home: 'Town', map: 'Raids', forge: 'Forge', squad: 'Heroes', chests: 'Vault', market: 'Market', book: 'Book', story: 'Story', faq: 'Help', profile: 'Profile' };
const TAB_ICON: Record<Tab, string> = {
  rift: '<path d="M12 3l2 6 6 1-5 4 2 7-5-4-5 4 2-7-5-4 6-1z"/>',
  home: '<path d="M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10"/>',
  market: '<path d="M4 9l2-5h12l2 5M4 9h16v11H4zM4 9c0 2 4 2 4 0 0 2 4 2 4 0 0 2 4 2 4 0 0 2 4 2 4 0M10 20v-5h4v5"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  forge: '<path d="M4 15h11l3-4H8L6 8H3zM9 15v5m6-5v5M7 20h10"/>',
  squad: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c1-4 4-6 6-6s5 2 6 6M10 20c1-4 4-6 6-6s5 2 6 6"/>',
  chests: '<path d="M3 10h18v10H3zM3 10l2-5h14l2 5M12 13v3"/>',
  book: '<path d="M4 4h7v16H4zM13 4h7v16h-7"/>',
  story: '<path d="M6 3h10l3 3v15H6zM9 9h7M9 13h7M9 17h4"/>',
  faq: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 0c0 2-2.5 2-2.5 4M12 17h.01"/>',
};
const svg = (d: string, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4zM17 8a5 5 0 010 8"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"/>',
  sword: '<path d="M14 4h6v6L9 21l-6-6zM5 13l6 6"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
  wallet: '<path d="M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H3zM3 7l13-4v4M16 13h.01"/>',
};
let tab: Tab = TABS.includes(location.hash.slice(1) as Tab) ? (location.hash.slice(1) as Tab) : 'home';
let crucible: string[] = [];
let useHeart = false;
let openRift: string | null = null;
let installEvt: (Event & { prompt: () => void }) | null = null;
let lastGold = S.gold;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e as typeof installEvt; render(); });
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* no vibration */ } };

const app = document.querySelector<HTMLDivElement>('#app')!;

function toast(msg: string, kind: 'ok' | 'warn' | 'epic' = 'ok') {
  const t = document.createElement('div');
  t.className = `toast ${kind}`; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), 3400); setTimeout(() => t.remove(), 4000);
}

const chapterOpen = (id: string) => ({
  night: true, firstcraft: S.items.length > 0, firstraid: !!S.flags.raid, lanterns: !!S.flags.squad,
  heart: !!S.flags.chest, prism: squadPower() >= 40, spire: squadPower() >= 140, well: (S.bld?.keep ?? 0) >= 6,
} as Record<string, boolean>)[id];
function checkChapters() {
  const nu = CHAPTERS.filter(c => chapterOpen(c.id) && !S.seenCh.includes(c.id));
  if (!nu.length) return;
  S.seenCh.push(...nu.map(c => c.id)); save();
  setTimeout(() => toast(`New chapter: "${nu[0].title}". Open Story to read it.`, 'epic'), 900);
}
const evAlert = () => !!(S.raid?.ev && !S.raid.ev.done && S.raid.ev.paused !== undefined);
const fightAlert = () => !!(S.raid?.fight && !S.raid.fight.done && S.raid.fight.paused !== undefined);
const raidAlert = () => evAlert() || fightAlert();
const raidDone = () => !!S.raid && !raidAlert() && Date.now() >= S.raid.ends;

// In the desktop stage the game runs in a same-origin frame (boot.ts); keep the address bar's #tab in step.
function syncTopHash() { try { if (self !== top) top!.history.replaceState(null, '', location.hash); } catch { /* not same origin */ } }
function go(t: Tab) {
  if (t === tab) return;
  if (!isOpen(t)) { toast(`${UNLOCK_WHY[t as Gated] ?? 'Clear floor 1'} to open this.`); return; }
  if (tab === 'home' && coachVisit) { coachVisit = false; try { sessionStorage.setItem('rf-coach', '1'); } catch { /* storage */ } }
  tab = t; openRift = null; history.replaceState(null, '', '#' + t); syncTopHash();
  if (t === 'story') { S.flags.readCh = S.seenCh.length; save(); } sfx('tap'); track('tab_viewed', { tab: t });
  const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
  if (doc.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) doc.startViewTransition(() => render());
  else render();
  window.scrollTo({ top: 0 });
}

function render() {
  milestones();
  const ae = document.activeElement as HTMLElement | null;
  const key = ae && app.contains(ae) ? (ae.id ? `#${ae.id}` : ['data-buy', 'data-train', 'data-unlist', 'data-tab', 'data-mat', 'data-rift', 'data-b'].map(a => ae.getAttribute(a) ? `[${a}="${ae.getAttribute(a)}"]` : '').find(Boolean)) : '';
  if (!isOpen(tab)) { tab = 'home'; history.replaceState(null, '', '#home'); }
  renderInner();
  if (newlyOpen.length && !holdingToasts) { const t = newlyOpen.splice(0); setTimeout(() => toast(`${t.map(x => TAB_NAME[x]).join(' and ')} ${t.length > 1 ? 'are' : 'is'} open now.`, 'epic'), 700); }
  if (tab === 'home') { startAmbient(); mountTown(); }
  if (key) { try { app.querySelector<HTMLElement>(key)?.focus({ preventScroll: true }); } catch { /* selector */ } }
}
function renderInner() {
  refreshCharges(); dropStages(app);
  const dot = (t: Tab) => ((t === 'home' && tab !== 'home') && (raidAlert() || raidDone() || (!!S.exped && Date.now() >= S.exped.ends))) || (t === 'chests' && ((S.chests > 0 && (S.bkeys ?? 0) > 0) || S.keys > 0)) ? '<b class="dot"></b>' : '';
  // Only the active tab shows its label; every tab carries an aria-label. Locked tabs (new saves) stay in place as dim locks.
  const dockBtn = (t: Tab, label = TAB_NAME[t]) => isOpen(t)
    ? `<button data-tab="${t}" class="dk ${t === tab ? 'on' : ''}" ${t === tab ? 'aria-current="page"' : ''} aria-label="${label}"><i class="dk-plate">${img(DOCK_IC[t] ?? 'ic-riftside', 'dk-ic', '')}${dot(t)}</i><span aria-hidden="true">${label}</span></button>`
    : `<button data-tab="${t}" class="dk locked" aria-disabled="true" aria-label="${label}, locked. ${UNLOCK_WHY[t as Gated]} to open it"><i class="dk-plate">${svg(ICON.lock, 24)}</i></button>`;
  const lead = top3()[0];
  const c = S.charges!, cmax = maxCharges(), cfull = c.n >= cmax;
  const backTo: Tab = 'home';
  app.innerHTML = `
  <header class="hud">
    <button class="profile-chip" data-tab="profile" aria-label="${guildName()}, guild level ${level()}. Open profile">
      <span class="pc-ava fr-${frameTier()}" style="--p:${levelProgress() * 100}">${avatarImg(lead)}<b>${level()}</b></span>
      <span class="pc-txt"><b>${guildName()}</b><small>Guild level ${level()}</small></span></button>
    <div class="res">
      <button class="chip" data-info="gold" aria-label="${S.gold} gold">${img('ic-gold-sm', 'chip-ic big', '')}<b id="gold">${lastGold}</b></button>
      <button class="chip" data-info="dust" aria-label="${S.dust ?? 0} Rift Dust">${img('ic-dust-sm', 'chip-ic big', '')}<b>${S.dust ?? 0}</b></button>
      <button class="chip chg" data-info="charges" aria-label="${c.n} of ${cmax} charges${cfull ? '' : `, next in ${fmtTime(nextCharge())}`}">${svg(ICON.bolt, 18)}<span class="chg-n"><b>${c.n}/${cmax}</b><small id="chg-t">${cfull ? 'Full' : fmtClock(nextCharge())}</small></span></button>
      ${S.bkeys ? `<button class="chip keys" data-info="keys" aria-label="${S.bkeys} Guild ${S.bkeys === 1 ? 'key' : 'keys'}">${svg(ICON.key, 18)}<b>${S.bkeys}</b></button>` : ''}
      ${S.keys ? `<button class="chip bought" data-info="bought" aria-label="${S.keys} bought keys">${svg(ICON.key, 18)}<b>${S.keys}</b><small>bought</small></button>` : ''}
    </div>
    <div class="hud-r">
      <button class="iconbtn" id="mute" aria-label="${isMuted() ? 'Sound off' : 'Sound on'}">${svg(isMuted() ? ICON.mute : ICON.sound, 18)}</button>
      ${installEvt ? `<button class="btn ghost sm" id="install">Install</button>` : ''}
      ${S.wallet ? `<button class="btn ghost sm" id="wallet" aria-label="Wallet ${shortAddr(S.wallet)}. Disconnect">${svg(ICON.wallet, 18)}<span>${shortAddr(S.wallet)} <em id="bal"></em></span></button>` : `<button class="btn sm teal" id="wallet" aria-label="Connect wallet">${svg(ICON.wallet, 18)}<span>Connect wallet</span></button>`}
    </div>
  </header>
  ${VIEW_BG[tab] ? `<div class="view-bg" aria-hidden="true">${img(VIEW_BG[tab]!, '', '')}</div>` : ''}
  <main class="view v-${tab}">${DOCK_TABS.includes(tab) ? '' : `<button class="back" data-tab="${backTo}">${svg('<path d="M15 5l-7 7 7 7"/>', 18)}${TAB_NAME[backTo]}</button>`}${{ rift: riftView, market: marketView, home: homeView, profile: profileView, map: mapView, forge: forgeView, squad: squadView, chests: chestsView, book: bookView, story: storyView, faq: faqView }[tab]()}</main>
  <nav class="dock ${tab === 'home' ? '' : 'alt'}" aria-label="Main">${dockBtn('squad')}${dockBtn('rift', 'Rift')}
    <button class="dk ${tab === 'home' ? 'on' : ''}" id="hold" ${tab === 'home' ? 'aria-current="page"' : ''} aria-label="Town, your base"><i class="dk-plate">${img('ic-riftside-sm', 'dk-ic', '')}${dot('home')}</i><span aria-hidden="true">Town</span></button>
    ${dockBtn('forge')}${dockBtn('chests', 'Vault')}</nav>`;
  bind();
  if (S.gold !== lastGold) countUp(document.getElementById('gold')!, lastGold, S.gold);
  lastGold = S.gold;
  if (S.wallet) devnetBalance(S.wallet).then(b => { const e = document.getElementById('bal'); if (e && b !== null) e.textContent = `${b.toFixed(2)} SOL`; });
  checkChapters();
}

function countUp(el: HTMLElement, from: number, to: number) {
  const t0 = performance.now();
  el.parentElement?.classList.add('bump');
  const step = (t: number) => { const k = Math.min(1, (t - t0) / 600); el.textContent = String(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

const head = (_kicker: string, title: string, sub = '') => `<div class="vhead"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`;

// ---------- v13: unlock over time ----------
// New saves (flags.gate) open the screens one by one as the player meets them; saves from before v13 see everything.
type Gated = 'squad' | 'forge' | 'chests' | 'home';
const UNLOCK_WHY: Partial<Record<Tab, string>> = { squad: 'Reach room 5 on floor 1, or play three runs', forge: 'Bring ore back from a run', chests: 'Win your first chest', home: 'Clear floor 1', map: 'Clear floor 1', market: 'Clear floor 1' };
const newlyOpen: Tab[] = [];
let holdingToasts = false; // true while a run's result is on screen
function unlockNow(t: Gated) {
  const hs = holdState(), r1 = Math.max((hs.rooms ?? {})[1] ?? 0, hs.depth > 1 ? 10 : 0);
  // Heroes also open after two falls or three runs, so a stuck player always has a way to more power.
  return t === 'squad' ? r1 >= 5 || (hs.fails ?? 0) >= 2 || hs.runs >= 3 : t === 'forge' ? !!S.flags.oreRun || S.items.length > 0 : t === 'chests' ? S.chests > 0 || !!S.flags.chest || keyCount() > 0 : r1 >= 10;
}
function isOpen(t: Tab): boolean {
  if (!S.flags.gate) return true;
  if (t === 'map' || t === 'market') return isOpen('home');
  if (!['squad', 'forge', 'chests'].includes(t) || S.flags[`u-${t}`]) return true;
  if (!unlockNow(t as Gated)) return false;
  S.flags[`u-${t}`] = true; newlyOpen.push(t); save(); return true;
}
const endlessOpen = () => !S.flags.gate || holdState().depth >= 3;
// The coach bubble in Town shows on the first visit of a session only.
let coachVisit = false;
const coachSeen = () => { try { return sessionStorage.getItem('rf-coach') === '1'; } catch { return false; } };

// ---------- home ----------
// Worth of a hero card in guild gold, by tier. Shown as collection value, used later by the market.
const TIER_VALUE = [20, 60, 180, 600, 2500];
let showIdx = 0;
interface Step { text: string; sub: string; tab: Tab | 'hold'; ring?: string }
function nextStep(): Step {
  const r = S.raid, rift = r ? RIFTS.find(x => x.id === r.rift) : undefined;
  const matCount = Object.values(S.mats).reduce((a, b) => a + b, 0);
  if (r && fightAlert()) return { text: 'Fight the guardian', sub: `It blocks the road in ${rift?.name}. Your squad is waiting.`, tab: 'map' };
  if (r && evAlert()) return { text: 'Decide on the road', sub: `Your squad stopped in ${rift?.name}. Something needs you.`, tab: 'map' };
  if (!S.hold?.runs) return { text: 'Something climbs out of the Rift', sub: 'Tap Enter the Rift, then Start.', tab: 'hold' };
  if (r && raidDone()) return { text: 'Collect the haul', sub: `The squad is back from ${rift?.name} with ore.`, tab: 'map' };
  if (S.exped && Date.now() >= S.exped.ends) return { text: 'Collect the expedition', sub: 'Your heroes are back from the far rifts with ore and gold.', tab: 'map' };
  const ready = S.builds?.find(b => Date.now() >= b.ends);
  if (ready) return { text: `${bDef(ready.id).name} is ready`, sub: 'Tap it to finish the upgrade.', tab: 'home', ring: ready.id };
  if (!S.items.length && matCount >= 2) return { text: 'Forge your first gear', sub: 'Ore is for the Furnace. Gear makes your hero stronger in every run.', tab: 'forge' };
  if ((S.chests && S.bkeys) || S.keys) return { text: 'Open your chest', sub: 'A new hero, a Rift Heart and rare ore are inside.', tab: 'chests' };
  if (rollDay().paid === false && dailyAllDone()) return { text: 'Claim today\'s reward', sub: 'All three tasks are done: a Guild key and 60 gold.', tab: 'home', ring: 'tasks' };
  refreshCharges();
  if (S.charges && S.charges.n >= maxCharges()) return { text: 'The Rift is restless', sub: `All ${maxCharges()} charges are full. Hold it before they go to waste.`, tab: 'hold' };
  const up = (['keep', 'hall', 'furnace', 'tower', 'gate', 'sluice'] as BId[]).find(id => upgradeGate(id).ok);
  if (up) return { text: `${bl(up) ? 'Upgrade' : 'Build'} the ${bDef(up).name.replace('Riftwatch ', '')}`, sub: bDef(up).effect(bl(up) + 1), tab: 'home', ring: up };
  if (r) return { text: 'Squad on the road', sub: `${Math.max(0, Math.ceil((r.ends - Date.now()) / 1000))} seconds left in ${rift?.name}.`, tab: 'map' };
  if (!S.flags.raid) return { text: 'Send a squad into a rift', sub: 'Raids bring back one rift\'s own ore and guardian chests.', tab: 'map' };
  if (matCount >= 2) return { text: 'Forge with your ore', sub: `${matCount} pieces wait in the storehouse.`, tab: 'forge' };
  if (S.charges && S.charges.n > 0) return { text: 'Start a run', sub: 'Dust for buildings, ore for the Furnace.', tab: 'hold' };
  return { text: 'Raid a farther rift', sub: 'Stronger gear opens rifts with rarer ore.', tab: 'map' };
}

// ---------- the Riftside ----------
// Buildings stand on eight plots around the Rift. Positions are percent of the painted scene: t = phone portrait, w = wide.
// v8 town: the Keep stands on the raised plaza in the centre; eight plots ring it. Percent of the painted scene: t = phone portrait, w = wide.
const PLOTS: Record<BId | 'market' | 'plot', { t: [number, number]; w: [number, number] }> = {
  keep: { t: [50, 49], w: [50, 47] }, furnace: { t: [50, 30], w: [40, 18] }, hall: { t: [78, 35], w: [58, 18] },
  tower: { t: [82, 49], w: [77, 41] }, gate: { t: [21, 35], w: [26, 34] }, sluice: { t: [79, 61], w: [76, 62] },
  market: { t: [50, 71], w: [61, 79] }, plot: { t: [20, 61], w: [42, 79] },
};
// The vault is a side bonus on its own small plot, not the centre of the town.
const VAULT_POS = { t: [13, 49], w: [25, 57] };
const bl = (id: BId) => S.bld![id] ?? 0;
const bDef = (id: BId) => BUILDINGS.find(b => b.id === id)!;
const builders = () => (bl('keep') >= 5 ? 2 : 1);
const building = (id: BId) => S.builds!.find(b => b.id === id);
const maxCharges = () => 5 + Math.floor(bl('tower') / 3);
// v13: charges come back faster while the player is still on the first two depths.
const chargeMs = () => (((S.hold?.depth ?? 1) <= 2 ? 60 : 90) - 3 * bl('tower')) * 60_000;
const fmtClock = (ms: number) => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = (n: number) => String(n).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`; };
function refreshCharges() {
  const c = S.charges!, max = maxCharges(), ms = chargeMs();
  if (c.n >= max) { c.at = Date.now(); return; }
  while (c.n < max && Date.now() - c.at >= ms) { c.n++; c.at += ms; }
  if (c.n >= max) c.at = Date.now();
}
const nextCharge = () => Math.max(0, S.charges!.at + chargeMs() - Date.now());
const fmtTime = (ms: number) => { const s = Math.ceil(ms / 1000); return s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.ceil((s % 3600) / 60)} min` : s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`; };
// Ore a level needs: n pieces of the building's element at that rarity or better.
function oreHave(el: El, r: Rarity) { let n = 0; for (let x = r; x <= 3; x++) n += S.mats[`${el}:${x}`] ?? 0; return n; }
function takeOre(el: El, r: Rarity, n: number) { for (let x = r; x <= 3 && n > 0; x++) { const k = `${el}:${x}`, t = Math.min(n, S.mats[k] ?? 0); S.mats[k] = (S.mats[k] ?? 0) - t; if (!S.mats[k]) delete S.mats[k]; n -= t; } }
interface Gate { ok: boolean; why: string }
// ---------- v6: identity, building stages ----------
const DOCK_IC: Partial<Record<Tab, string>> = { rift: 'ic-hold-sm', home: 'ic-riftside-sm', squad: 'ic-heroes-sm', forge: 'ic-forge-sm', chests: 'ic-vault-sm', map: 'ic-raids-sm' };
const DOCK_TABS: Tab[] = ['rift', 'home', 'squad', 'forge', 'chests'];
const VIEW_BG: Partial<Record<Tab, string>> = { squad: 'bg-heroes', forge: 'bg-forge', chests: 'bg-vault', market: 'bg-market', profile: 'bg-guild', book: 'bg-guild', story: 'bg-guild', faq: 'bg-guild', map: 'map' };
const CRESTS = [
  '<path d="M7 5h10l-2 5H9zM11 10h2v9h-2z"/>', '<path d="M12 3l5 7-5 11-5-11z"/>', '<path d="M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="3"/>',
  '<path d="M5 19l2-9-3-5 5 2 3-3 3 3 5-2-3 5 2 9-7-4z"/>', '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v4M21 12v3"/>', '<path d="M4 9h12l4 3H8l-4 5zM9 17h6v3H9z"/>',
];
const CREST_COL = ['#3fe6ff', '#ff7a2f', '#f3ead8', '#b48cff'];
const crest = () => S.crest ?? [0, 0];
const frameTier = () => { const l = level(); return l >= 20 ? 3 : l >= 10 ? 2 : l >= 5 ? 1 : 0; };
const FRAME_NAME = ['Iron', 'Copper', 'Rift crystal', 'Gold'];
const FRAME_AT = [1, 5, 10, 20];
// A hero's face for avatars: the cut-out art cropped to head and shoulders (FACE in avatars.ts).
function heroFace(h?: { cls: HeroClass; hid?: string }) {
  const id = h ? h.hid ?? COMMON_HERO[h.cls] : 'bor', f = FACE[id] ?? [180, -40, -8];
  return `<span class="ava-face">${img(`c-${id}-sm`, '', '').replace('<img ', `<img style="width:${f[0]}%;left:${f[1]}%;top:${f[2]}%" `)}</span>`;
}
// The guild master's portrait is a hero: the one picked in the profile, else the strongest hero.
function avatarImg(lead?: Hero) {
  const a = S.avatar;
  const h = a?.startsWith('h:') ? S.heroes.find(x => x.id === a.slice(2)) : undefined;
  return heroFace(h ?? lead ?? S.heroes[0]);
}
const stageOf = (l: number) => l >= 7 ? 3 : l >= 4 ? 2 : 1;
const STAGE_NAME: Record<BId, string[]> = {
  keep: ['a watch keep', 'a walled keep', 'a crystal citadel'], furnace: ['an open hearth', 'a smithy', 'a foundry'],
  hall: ['a longhouse', 'a banner hall', 'a hall of statues'], tower: ['a lookout', 'a bell tower', 'a beacon spire'],
  gate: ['a timber arch', 'an expedition gate', 'a gatehouse'], sluice: ['a single channel', 'a water-wheel sluice', 'a wash-house'],
};
const marketStage = () => { const l = level(); return l >= 15 ? 3 : l >= 6 ? 2 : 1; };
// Every level shows: the stage art swaps at 4 and 7, the building grows a little inside a stage, and pennants in your crest colour fill the plot curb.
function bldArt(id: BId, l: number) {
  const s = stageOf(l), k = l - [0, 1, 4, 7][s], scale = [0.9, 0.95, 1, 1.03][Math.min(3, k)];
  const flags = [[13, 80], [87, 80], [27, 93], [73, 93]].slice(0, Math.min(4, k + 1))
    .map(([x, y]) => `<svg class="pennant" viewBox="0 0 14 26" style="left:${x}%;top:${y}%"><path d="M1.5 26V1" stroke="#3a2a1a" stroke-width="2"/><path d="M2.5 2h10l-3 4 3 4h-10z" fill="${CREST_COL[crest()[1]]}" stroke="#11141c" stroke-width="1"/></svg>`).join('');
  return `<span class="b-wrap ${l >= B_MAX ? 'max' : ''}" style="--bs:${scale}">${img(`b-${id}-${s}-sm`, 'b-art', '')}</span>${flags}`;
}
const SCAFFOLD = `<svg class="scaffold" viewBox="0 0 100 100" aria-hidden="true"><g stroke="#7a5230" stroke-width="2.6" stroke-linecap="round"><path d="M22 86V30M78 86V30M38 92V24M62 92V24"/><path d="M18 46h64M18 64h64M30 30h44"/></g><g stroke="#d9b98a" stroke-width="1" opacity=".8"><path d="M22 46l16 18M62 46l16 18M38 30l24 16"/></g><path d="M62 24V10h14" stroke="#4a3220" stroke-width="2.4" fill="none"/><path d="M76 10v12" stroke="#d9b98a" stroke-width="1"/><rect x="73" y="22" width="6" height="5" fill="#8a6a40"/></svg><span class="spark s1"></span><span class="spark s2"></span>`;
// Under construction: a builder's hammer keeps striking, dust puffs rise, and a progress bar with the time left floats above.
const BUILDER = `<span class="builder" aria-hidden="true"><svg class="hammer" viewBox="0 0 40 40"><path d="M20 22l12 12" stroke="#6b4a2b" stroke-width="4" stroke-linecap="round"/><path d="M9 8l9-3 8 8-3 9z" fill="#9aa3b5" stroke="#11141c" stroke-width="2" stroke-linejoin="round"/></svg><i class="puff p1"></i><i class="puff p2"></i><i class="puff p3"></i></span>`;
function buildBar(b: { ends: number; starts?: number; id: BId }) {
  const total = Math.max(1, b.starts ? b.ends - b.starts : bTime(b.id, bl(b.id) + 1)), pct = Math.max(2, Math.min(100, 100 * (1 - (b.ends - Date.now()) / total)));
  return `<span class="btag timer cbar" aria-hidden="true" data-ends="${b.ends}" data-total="${total}"><i style="width:${pct}%"></i><b>${fmtTime(b.ends - Date.now())}</b></span>`;
}
const HORDIY_LINES = () => {
  const k = bl('keep');
  if (k >= 6) return ['The plot is yours now. Mind the hum.', 'Read "The Listening Well" in Story before you build on it.'];
  const best = (Object.keys(S.bld ?? {}) as BId[]).filter(i => bl(i) >= 7)[0] ?? (Object.keys(S.bld ?? {}) as BId[]).filter(i => bl(i) >= 4)[0];
  if (best) return [`Your ${bDef(best).name} is ${STAGE_NAME[best][stageOf(bl(best)) - 1]} now. It shows.`, `This plot waits for Keep level 6. I measure it every morning.`];
  return ['The Rift listens to your hammers. Build, and it answers.', 'Raise the Keep and the other plots open. This one waits for Keep level 6.'];
};
function hordiy() {
  const [a, b] = HORDIY_LINES();
  const m = modal(`<div class="panel npc-card"><button class="iconbtn x" id="hx" aria-label="Close">${svg(ICON.close, 18)}</button>${img('npc-hordiy-sm', 'npc-art', '')}<div><h2>Hordiy the Surveyor</h2><p>${a}</p><p class="muted">${b}</p>${bl('keep') >= 6 ? '<button class="btn teal" data-tab="story" id="h-story">Read the chapter</button>' : ''}</div></div>`);
  const close = () => closeModal(m);
  m.querySelector('#hx')!.addEventListener('click', close);
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') close(); });
  m.querySelector('#h-story')?.addEventListener('click', () => { close(); go('story'); });
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// The hub's one main moment: a building finishes, the scaffold falls, the new art settles, a ribbon names the level.
function levelUpMoment(id: BId, oldSrc: string, stageUp: boolean) {
  const l = bl(id);
  const t3l = app.querySelector<HTMLElement>(`.t3l[data-pick="${id}"]`);
  if (town3d && t3l) {
    const rb = document.createElement('div'); rb.className = 'lv-ribbon'; rb.innerHTML = `<b>${bDef(id).name}</b><span>Level ${l}</span>`;
    t3l.appendChild(rb); town3d.levelUp(id, stageUp);
    setTimeout(() => { rb.remove(); if (stageUp) toast(`The ${bDef(id).name} is ${STAGE_NAME[id][stageOf(l) - 1]} now.`, 'epic'); }, 2400);
    return;
  }
  const el = app.querySelector<HTMLElement>(`.bld[data-b="${id}"]`); if (!el) return;
  const ribbon = document.createElement('div'); ribbon.className = 'lv-ribbon'; ribbon.innerHTML = `<b>${bDef(id).name}</b><span>Level ${l}</span>`;
  if (reduced()) { el.appendChild(ribbon); setTimeout(() => ribbon.remove(), 2200); return; }
  const scene = el.closest('.scene') as HTMLElement | null;
  scene?.classList.add('dim'); el.classList.add('lvlup', ...(stageUp ? ['stage-up'] : []));
  const old = document.createElement('img'); old.src = oldSrc; old.className = 'b-old'; el.querySelector('.b-wrap')?.appendChild(old);
  const fx = document.createElement('div'); fx.className = 'lv-fx';
  fx.innerHTML = `<i class="wave"></i>${stageUp ? '<i class="wave w2"></i>' : ''}${Array.from({ length: 16 }, (_, i) => `<i class="dust-p" style="--a:${i * 22.5}deg;--d:${30 + (i % 4) * 9}px"></i>`).join('')}${Array.from({ length: 22 }, (_, i) => `<i class="ember-p ${i % 2 ? 't' : ''}" style="--x:${8 + (i * 41) % 84}%;--dl:${(i % 6) * 70}ms;--h:${60 + (i * 17) % 70}px"></i>`).join('')}`;
  el.appendChild(fx); el.appendChild(ribbon);
  setTimeout(() => { scene?.classList.remove('dim'); }, 1700);
  setTimeout(() => { el.classList.remove('lvlup', 'stage-up'); fx.remove(); old.remove(); ribbon.remove(); if (stageUp) toast(`The ${bDef(id).name} is ${STAGE_NAME[id][stageOf(l) - 1]} now.`, 'epic'); }, 2700);
}
function finishWithMoment(id: BId) {
  const before = bl(id), oldSrc = ART(`b-${id}-${stageOf(Math.max(1, before))}-sm`);
  finishBuild(id, tab === 'home' && !reduced()); render();
  if (bl(id) > before) levelUpMoment(id, before ? oldSrc : ART('ui-plot-open-sm'), stageOf(bl(id)) !== stageOf(Math.max(1, before)) || !before);
}

function upgradeGate(id: BId): Gate {
  const l = bl(id), d = bDef(id), next = l + 1, ore = bOre(next);
  if (l >= B_MAX) return { ok: false, why: 'Highest level reached.' };
  if (building(id)) return { ok: false, why: 'Building now.' };
  if (bl('keep') < d.opens) return { ok: false, why: `Opens when the Keep reaches level ${d.opens}.` };
  if (id !== 'keep' && next > bl('keep')) return { ok: false, why: `Upgrade the Keep to level ${next} first.` };
  if (S.builds!.length >= builders()) return { ok: false, why: builders() > 1 ? 'Both builders are busy.' : 'Your builder is busy. A second one comes with Keep level 5.' };
  if (S.gold < bGold(id, next)) return { ok: false, why: `You need ${bGold(id, next) - S.gold} more gold.` };
  if ((S.dust ?? 0) < bDust(id, next)) return { ok: false, why: `You need ${bDust(id, next) - (S.dust ?? 0)} more Rift Dust. Hold the Rift to gather it.` };
  if (ore && oreHave(d.el, ore[0]) < ore[1]) return { ok: false, why: `You need ${ore[1]} ${RARITY[ore[0]].toLowerCase()} ${ELEMENTS[d.el].name.toLowerCase()} or better.` };
  return { ok: true, why: '' };
}
function upgrade(id: BId) {
  if (!upgradeGate(id).ok) return;
  const next = bl(id) + 1, ore = bOre(next), d = bDef(id);
  S.gold -= bGold(id, next); S.dust = (S.dust ?? 0) - bDust(id, next);
  if (ore) takeOre(d.el, ore[0], ore[1]);
  if (id === 'sluice' && sluiceStore().ore) takeSluice();
  S.builds!.push({ id, starts: Date.now(), ends: Date.now() + bTime(id, next) });
  save(); sfx('equip'); track('building_started', { building: id, level: next });
}
function finishBuild(id: BId, quiet = false) {
  const b = building(id); if (!b || Date.now() < b.ends) return;
  S.builds = S.builds!.filter(x => x !== b); S.bld![id] = bl(id) + 1;
  if (id === 'sluice' && bl(id) === 1) S.sluiceAt = Date.now();
  save(); sfx('good'); track('building_upgraded', { building: id, level: bl(id) });
  if (!quiet) toast(`${bDef(id).name} reached level ${bl(id)}.`, 'epic');
}
// The Ore Sluice fills while you are away, up to 8 hours.
function sluiceStore() {
  const l = bl('sluice'); if (!l || !S.sluiceAt) return { ore: 0, gold: 0 };
  const h = Math.min(8, (Date.now() - S.sluiceAt) / 3600_000), per = l < 4 ? 1 : l < 7 ? 2 : l < 10 ? 3 : 4;
  return { ore: Math.floor(h * per), gold: Math.floor(h * 5 * l) };
}
// Collecting moves the clock forward only by the whole ore taken, so partial progress is kept.
function settleSluice(ore: number) {
  const l = bl('sluice'), per = l < 4 ? 1 : l < 7 ? 2 : l < 10 ? 3 : 4;
  const start = Math.max(S.sluiceAt!, Date.now() - 8 * 3600_000);
  S.sluiceAt = Math.min(Date.now(), start + ore / per * 3600_000);
}
function takeSluice() {
  const st = sluiceStore(); if (!st.ore) return;
  for (let i = 0; i < st.ore; i++) addMat(pick(Object.keys(ELEMENTS) as El[]), rnd() < 0.05 + 0.02 * bl('sluice') ? 1 : 0);
  S.gold += st.gold; settleSluice(st.ore); save(); sfx('coin');
  toast(`The Sluice gave ${st.ore} ore and ${st.gold} gold.`);
}
function buildingSheet(id: BId) {
  const d = bDef(id), l = bl(id), g = upgradeGate(id), next = l + 1, ore = bOre(next), b = building(id);
  const st = id === 'sluice' ? sluiceStore() : null;
  const m = modal(`<div class="panel bsheet"><button class="iconbtn x" id="bx" aria-label="Close">${svg(ICON.close, 18)}</button>
    <div class="bs-head"><div><h2>${d.name}</h2><p class="bs-lvl">${l ? `Level ${l}` : 'Not built yet'}</p></div></div>
    <div class="bs-evo">${l ? `<figure>${img(`b-${id}-${stageOf(l)}-sm`, 'bs-art', '')}<figcaption>Level ${l}</figcaption></figure>` : `<figure>${img('ui-plot-open-sm', 'bs-art', '')}<figcaption>Empty plot</figcaption></figure>`}
      ${l < B_MAX ? `<span class="bs-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg></span>
      <figure class="next ${!l || stageOf(next) > stageOf(l) ? 'new-look' : ''}">${img(`b-${id}-${stageOf(next)}-sm`, 'bs-art', '')}<figcaption>${!l ? 'Built' : stageOf(next) > stageOf(l) ? `New look at level ${next}` : `Level ${next}, grows larger`}</figcaption></figure>` : ''}</div>
    <p>${d.what}</p>
    <div class="bs-now">${l ? `<div><small>Now</small><p>${d.effect(l)}</p></div>` : ''}${l < B_MAX ? `<div><small>${l ? `At level ${next}` : 'Once built'}</small><p>${d.effect(next)}</p></div>` : ''}</div>
    ${st ? `<div class="bs-store"><span>Stored: <b>${st.ore}</b> ore and <b>${st.gold}</b> gold</span><button class="btn teal sm" id="sluice-take" ${st.ore ? '' : 'disabled'}>Collect</button></div>` : ''}
    ${b ? `<p class="bs-timer">Building: ${Date.now() >= b.ends ? 'ready' : fmtTime(b.ends - Date.now()) + ' left'}</p>` : l < B_MAX ? `<div class="bs-cost"><span class="cost ${S.gold >= bGold(id, next) ? '' : 'short'}"><i class="coin"></i><b>${bGold(id, next)}</b> gold</span>
      <span class="cost ${(S.dust ?? 0) >= bDust(id, next) ? '' : 'short'}"><i class="dust"></i><b>${bDust(id, next)}</b> dust</span>
      ${ore ? `<span class="cost ${oreHave(d.el, ore[0]) >= ore[1] ? '' : 'short'}">${matImg(d.el)}<b>${ore[1]}</b> ${RARITY[ore[0]].toLowerCase()} ${ELEMENTS[d.el].name.toLowerCase()}</span>` : ''}
      <span class="cost"><b>${fmtTime(bTime(id, next))}</b></span></div>` : ''}
    ${g.why && !b ? `<p class="bs-why">${g.why}</p>` : ''}
    <div class="bs-act">${b && Date.now() >= b.ends ? '<button class="btn primary big" id="b-collect">Finish the upgrade</button>' : !b && l < B_MAX ? `<button class="btn primary big" id="b-up" ${g.ok ? '' : 'disabled'}>${l ? `Upgrade to level ${next}` : 'Build'}</button>` : ''}
      ${d.go && l ? `<button class="btn ${g.ok ? 'ghost' : 'teal'}" id="b-go">${{ forge: 'Go to the Furnace', squad: 'Train heroes', map: 'Go to raids', hold: 'Hold the Rift' }[d.go]}</button>` : ''}</div></div>`);
  const close = () => closeModal(m);
  m.querySelector('#bx')!.addEventListener('click', close);
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') close(); });
  m.querySelector('#b-up')?.addEventListener('click', () => { upgrade(id); close(); render(); });
  m.querySelector('#b-collect')?.addEventListener('click', () => { close(); finishWithMoment(id); });
  m.querySelector('#sluice-take')?.addEventListener('click', () => { takeSluice(); close(); render(); });
  m.querySelector('#b-go')?.addEventListener('click', () => { close(); if (d.go === 'hold') holdStart(); else go(d.go as Tab); });
}
// Where the next-step ring sits in the scene.
const STEP_TARGET: Partial<Record<Tab | 'hold', string>> = { forge: 'furnace', map: 'gate', chests: 'vault', squad: 'hall', hold: 'hold' };
function homeView() {
  refreshCharges();
  const st = nextStep(), ring = st.ring ?? STEP_TARGET[st.tab];
  const pos = (p: { t: number[]; w: number[] }) => `--xt:${p.t[0]}%;--yt:${p.t[1]}%;--xw:${p.w[0]}%;--yw:${p.w[1]}%`;
  const bBtn = (id: BId) => {
    const d = bDef(id), l = bl(id), b = building(id), g = upgradeGate(id);
    const locked = !l && bl('keep') < d.opens;
    const tag = id === 'gate' && S.raid && (raidAlert() || raidDone()) ? (raidAlert() ? '<span class="btag alert">Event</span>' : '<span class="btag ready">Haul ready</span>')
      : b ? (Date.now() >= b.ends ? '<span class="btag ready done-check" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>Tap</span>' : buildBar(b))
      : id === 'gate' && S.raid ? (raidAlert() ? '<span class="btag alert">Event</span>' : raidDone() ? '<span class="btag ready">Haul ready</span>' : '<span class="btag timer-static">On a raid</span>')
      : id === 'sluice' && l && sluiceStore().ore ? '<span class="btag ready">Collect</span>' : g.ok ? '<span class="btag up" aria-hidden="true">↑</span>' : '';
    return `<button class="bld ${id === 'keep' ? 'centre' : ''} ${l ? '' : 'empty'} ${locked ? 'locked' : ''} ${b ? 'building' : ''} ${ring === id ? 'ring' : ''}" data-b="${id}" style="${pos(PLOTS[id])}" aria-label="${d.name}, ${l ? `level ${l}` : locked ? `opens at Keep ${d.opens}` : 'ready to build'}${b ? (Date.now() >= b.ends ? ', upgrade ready to finish' : `, upgrading, ${fmtTime(b.ends - Date.now())} left`) : ''}${id === 'gate' && l ? '. Opens the raid map' : ''}">
      ${b && Date.now() >= b.ends ? `<span class="b-ghost">${bldArt(id, l + 1)}</span>` : l ? bldArt(id, l) : img(locked ? 'ui-plot-locked-sm' : 'ui-plot-open-sm', 'b-art plot', '')}${b && Date.now() < b.ends ? SCAFFOLD + BUILDER : ''}
      ${locked ? '' : `<span class="plaque ${l >= B_MAX ? 'max' : ''}"><b>${d.name.replace('Riftwatch ', '')}</b>${l ? `<i>${l}</i>` : '<small>Build</small>'}</span>`}${tag}</button>`;
  };
  const lead = top3()[0] ?? S.heroes[0];
  const canOpen = (S.chests > 0 && (S.bkeys ?? 0) > 0) || (S.keys > 0 && S.pool.some(n => n > 0));
  const d = rollDay(), taskBadge = (!d.paid && dailyAllDone() ? 1 : 0), giftBadge = d.gift ? 0 : 1;
  // v13: three shortcuts; the red badge appears only when something can be claimed.
  const quick = (id: string, label: string, art: string, badge = 0, tabT?: Tab) =>
    `<button class="qb ${badge ? 'has' : ''}" ${tabT ? `data-tab="${tabT}"` : `id="${id}"`} aria-label="${label}${badge ? ', ready to claim' : ''}"><span class="qb-sock">${img(`${art}-sm`, 'qb-ic', '')}</span><span class="qb-l">${label}</span>${badge ? '<b class="badge claim" aria-hidden="true"></b>' : ''}</button>`;
  if (!coachVisit && !coachSeen()) coachVisit = true;
  const overlays = `<button class="hub-rift" data-tab="rift" aria-label="Enter the Rift, ${S.charges!.n} of ${maxCharges()} charges">${img('ic-hold-sm', 'hr-ic', '')}<span><b>Enter the Rift</b><small>${S.charges!.n}/${maxCharges()} charges</small></span></button>
    <div class="hubq left">${quick('q-tasks', 'Tasks', 'ic-tasks', taskBadge)}${quick('q-gift', 'Gift', 'ic-gift', giftBadge)}${quick('', 'Story', 'ic-story', 0, 'story')}</div>
    ${coachVisit ? `<button class="guide" id="guide">
      ${lead ? img(heroCut(lead), 'g-hero', '') : ''}<span class="bubble"><b>${st.text}</b><small>${st.sub}</small></span></button>` : ''}`;
  // v15: the Town in 3D (town3d.ts). Plaques are real buttons the 3D layer moves onto their plots; a tap on the
  // island clicks the same button, so every handler below stays the one the painted hub used.
  if (use3d()) {
    const tBtn = (id: BId) => {
      const d = bDef(id), l = bl(id), b = building(id), g = upgradeGate(id), locked = !l && bl('keep') < d.opens;
      // Something to take (a finished upgrade, ore, a haul) is a suffix on the plaque itself, not a chip above it.
      const take = id === 'gate' && S.raid && raidDone() && !raidAlert() ? 'Haul ready' : b && Date.now() >= b.ends ? 'Tap' : !b && id === 'sluice' && l && sluiceStore().ore ? 'Collect' : '';
      const tag = take ? '' : id === 'gate' && S.raid && raidAlert() ? '<span class="btag alert">Event</span>'
        : b ? buildBar(b)
        : id === 'gate' && S.raid ? '<span class="btag timer-static">On a raid</span>'
        : g.ok ? `<span class="btag up" aria-hidden="true">${svg('<path d="M12 19V6M6 11l6-6 6 6"/>', 16)}</span>` : '';
      const sfx = take ? `<em class="take" aria-hidden="true">${take}</em>` : '';
      return `<div class="t3l" data-pick="${id}"><button class="tb ${locked ? 'locked' : ''}" data-b="${id}" aria-label="${d.name}, ${l ? `level ${l}` : locked ? `opens at Keep level ${d.opens}` : 'ready to build'}${b ? (Date.now() >= b.ends ? ', upgrade ready to finish' : `, upgrading, ${fmtTime(b.ends - Date.now())} left`) : ''}${id === 'gate' && l ? '. Opens the raid map' : ''}">${tag}
        ${locked ? `<span class="plaque lock">${svg(ICON.lock, 14)}<small>Keep ${d.opens}</small></span>` : `<span class="plaque ${l >= B_MAX ? 'max' : ''} ${take ? 'has-take' : ''}"><b>${d.name.replace('Riftwatch ', '')}</b>${l ? `<i>${l}</i>` : '<small>Build</small>'}${sfx}</span>`}</button></div>`;
    };
    return `<section class="riftside t3on">
    <div class="t3" id="t3"><div class="t3-labels">
      ${(['keep', 'furnace', 'hall', 'gate', 'tower', 'sluice'] as BId[]).map(tBtn).join('')}
      <div class="t3l" data-pick="market"><button class="tb" data-tab="market" aria-label="Market"><span class="plaque"><b>Market</b></span></button></div>
      <div class="t3l" data-pick="plot"><button class="tb" id="hordiy" aria-label="Hordiy the Surveyor, on the last plot"><span class="plaque ${bl('keep') >= 6 ? '' : 'npc'}"><b>${bl('keep') >= 6 ? 'Listening Well' : 'Hordiy'}</b></span></button></div>
      <div class="t3l t3-vault" data-pick="vault"><div id="chestart" class="chest-stage hub-chest" aria-hidden="true"><div class="plinth"></div>${img('chest-sm', 'chest-img', '')}<div class="burst"></div></div>
        ${canOpen ? `<button class="tb" id="hub-open" aria-label="Open a chest. Vault: ${S.chests} ${S.chests === 1 ? 'chest' : 'chests'}, ${(S.bkeys ?? 0) + S.keys} ${(S.bkeys ?? 0) + S.keys === 1 ? 'key' : 'keys'}"><span class="plaque open"><b>Open chest</b>${S.chests ? `<i class="ct">${S.chests}</i>` : ''}</span></button>`
          : `<button class="tb vault-obj" data-tab="chests" aria-label="Vault: ${S.chests} ${S.chests === 1 ? 'chest' : 'chests'}, ${S.bkeys ?? 0} Guild ${(S.bkeys ?? 0) === 1 ? 'key' : 'keys'}${S.keys ? `, ${S.keys} bought` : ''}"><span class="plaque"><b>Vault</b>${S.chests ? `<i class="ct">${S.chests}</i>` : ''}</span></button>`}</div>
    </div></div>
    ${overlays}
  </section>`;
  }
  return `<section class="riftside">
    ${img('hub-tall', 'scene-fill tall', '')}${img('hub-wide', 'scene-fill wide', '')}
    <div class="scene">
      ${img('hub-tall', 'scene-bg tall', '')}${img('hub-wide', 'scene-bg wide', '')}<span class="rift-breath" aria-hidden="true"></span>
      ${(['keep', 'hall', 'tower', 'sluice'] as BId[]).map(bBtn).join('')}
      <button class="bld" data-tab="market" style="${pos(PLOTS.market)}" aria-label="Market">${img(`b-market-${marketStage()}-sm`, 'b-art', '')}<span class="plaque"><b>Market</b></span></button>
      ${(['gate', 'furnace'] as BId[]).map(bBtn).join('')}
      <button class="bld empty ${bl('keep') >= 6 ? '' : 'locked'} npc-plot" id="hordiy" style="${pos(PLOTS.plot)}" aria-label="Hordiy the Surveyor, on the last plot">${img(bl('keep') >= 6 ? 'ui-plot-open-sm' : 'ui-plot-locked-sm', 'b-art plot', '')}${img('npc-hordiy-sm', 'npc', '')}${bl('keep') >= 6 ? '<span class="plaque"><b>Listening Well</b></span>' : ''}</button>
      <div class="vault-spot ${ring === 'vault' ? 'ring' : ''}" style="${pos(VAULT_POS)}">
        <button class="vault-obj" data-tab="chests" aria-label="Vault: ${S.chests} ${S.chests === 1 ? 'chest' : 'chests'}, ${S.bkeys ?? 0} Guild ${(S.bkeys ?? 0) === 1 ? 'key' : 'keys'}${S.keys ? `, ${S.keys} bought` : ''}"><div id="chestart" class="chest-stage hub-chest"><div class="plinth"></div>${img('chest-sm', 'chest-img', '')}<div class="burst"></div></div>${S.chests ? `<b class="badge">${S.chests}</b>` : ''}</button>
        ${canOpen ? `<button class="btn primary sm" id="hub-open">Open chest</button>` : ''}
      </div>
    </div>
    ${overlays}
  </section>`;
}
// ---------- v15: the Town in 3D ----------
// town3d.ts loads on the first visit to Town and stays alive across re-renders (the canvas moves into each new host).
// If WebGL is missing or the context is lost, Town falls back to the painted hub above.
let town3d: import('./town3d').Town | null = null, town3dFailed = false, town3dLoading = false;
const webgl = (() => { let ok: boolean | null = null; return () => { if (ok === null) { try { const c = document.createElement('canvas'), g = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null; ok = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { ok = false; } } return ok; }; })();
/** A run needs the GPU to itself: the Town renderer goes, and loads again lazily on the next Town visit. */
function dropTown() { if (!town3d) return; town3d.dispose(); town3d = null; }
function use3d() { return !town3dFailed && !new URLSearchParams(location.search).has('flat') && webgl(); }
const stageScale = (l: number) => { const s = stageOf(l), k = l - [0, 1, 4, 7][s]; return [1, 1.12, 1.24][s - 1] * [0.92, 0.96, 1, 1.03][Math.min(3, k)]; };
function townPlots(): import('./town3d').TownPlot[] {
  const st = nextStep(), ring = st.ring ?? STEP_TARGET[st.tab];
  const out: import('./town3d').TownPlot[] = (['keep', 'furnace', 'hall', 'gate', 'tower', 'sluice'] as BId[]).map(id => {
    const l = bl(id), b = building(id), ready = !!b && Date.now() >= b.ends, lv = ready ? l + 1 : l, locked = !l && !b && bl('keep') < bDef(id).opens;
    return { key: id, kind: id === 'keep' ? 'big' : 'bld', art: lv ? ART(`b-${id}-${stageOf(lv)}-sm`) : undefined, scale: lv ? stageScale(lv) : 1,
      state: locked ? 'locked' : b ? (ready ? 'ready' : 'building') : l ? 'built' : 'empty', ring: ring === id };
  });
  out.push({ key: 'market', kind: 'bld', art: ART(`b-market-${marketStage()}-sm`), scale: [1, 1.12, 1.24][marketStage() - 1], state: 'built' });
  out.push({ key: 'plot', kind: 'npc', art: ART('npc-hordiy-sm'), state: bl('keep') >= 6 ? 'empty' : 'locked' });
  out.push({ key: 'vault', kind: 'chest', art: ART('chest-sm'), state: 'built', ring: ring === 'vault' });
  return out;
}
function mountTown() {
  const host = app.querySelector<HTMLElement>('#t3'); if (!host) return;
  if (town3d) { town3d.attach(host); town3d.update(townPlots()); return; }
  if (town3dLoading) return;
  town3dLoading = true;
  const fail = () => { town3dFailed = true; town3d?.dispose(); town3d = null; if (tab === 'home') render(); };
  import('./town3d').then(m => {
    town3d = m.createTown({
      reduced,
      onFail: fail,
      onPick: key => app.querySelector<HTMLElement>(`.t3l[data-pick="${key}"] button`)?.click(),
    });
    if (!town3d) { fail(); return; }
    if (holdRunning) { dropTown(); return; } // a run started while the Town was loading
    if (tab === 'home') mountTown();
  }).catch(fail).finally(() => { town3dLoading = false; });
}

// ---------- the Rift: the battle screen, next to Town in the dock ----------
// Each depth is a floor of ten rooms, like a chapter: its own name and painting, a best room, two chests on the way.
const FLOORS = ['The Breach Deck', 'Cinder Nave', 'Cable Catacombs', 'Choir of Wires', 'Warp Foundry', 'Drowned Reliquary', 'Lantern Spine', 'Glass Cloister', 'The Hollow Engine', 'Heart of the Rift'];
const floorArt = (d: number) => `fl-${d}`;
// v13 chest track: three chests on one bar. Room 3 pays gold, room 6 one Rare ore of the floor's element, room 10 a big gold and dust haul.
interface Ms { at: number; gold: number; dust: number; ore?: El }
const FLOOR_EL = (d: number) => (Object.keys(ELEMENTS) as El[])[(d - 1) % Object.keys(ELEMENTS).length];
const MS = (d: number): Ms[] => [{ at: 3, gold: 30 + 15 * d, dust: 0 }, { at: 6, gold: 0, dust: 0, ore: FLOOR_EL(d) }, { at: 10, gold: 120 + 60 * d, dust: 25 + 10 * d }];
const msWhat = (m: Ms) => m.ore ? `a Rare ${ELEMENTS[m.ore].name.toLowerCase()} ore` : m.dust ? `${m.gold} gold and ${m.dust} dust` : `${m.gold} gold`;
// Recommended hero power for a floor.
const recPower = (d: number) => 10 + 12 * (d - 1);
// Delve gold comes from the gold banked in cleared rooms; this rate keeps a floor 1 clear near its v12 pay.
const BANK_RATE = 1; // the rift's room piles are already in real gold, Gold tooth and depth included
const PATROL_MAX = 12 * 3600_000;
const QUICK_PATROL = 1 * 3600_000; // one hour of patrol per charge
// Patrol pays by how far the player has reached: ten points per floor below the open one plus the best room on it.
const reach = () => { const hs = holdState(); return (Math.min(10, hs.depth) - 1) * 10 + ((hs.rooms ?? {})[Math.min(10, hs.depth)] ?? 0); };
const patrolRate = () => { const p = Math.max(1, reach()); return { gold: Math.round(10 + 1.5 * p), dust: Math.round(2 + 0.2 * p) }; }; // per hour
function patrolHaul() {
  const hs = holdState(); if (hs.patrol === undefined) return { gold: 0, dust: 0, ms: 0 };
  if (hs.patrol > Date.now()) hs.patrol = Date.now();
  const ms = Math.max(0, Math.min(PATROL_MAX, Date.now() - hs.patrol)), r = patrolRate();
  return { gold: Math.floor(r.gold * ms / 3600_000), dust: Math.floor(r.dust * ms / 3600_000), ms };
}
function readyMs() {
  const hs = holdState(), got = hs.ms ?? [], out: string[] = [];
  for (let d = 1; d <= Math.min(10, hs.depth); d++) { const best = (hs.rooms ?? {})[d] ?? 0; for (const m of MS(d)) if (best >= m.at && !got.includes(`${d}:${m.at}`)) out.push(`${d}:${m.at}`); }
  return out;
}
function collectables() {
  const ph = patrolHaul(), ms = readyMs(), builds = S.builds!.filter(b => Date.now() >= b.ends);
  const raid = raidDone(), exped = !!S.exped && Date.now() >= S.exped.ends;
  return { ph, ms, builds, raid, exped, any: ph.gold > 0 || ms.length > 0 || builds.length > 0 || raid || exped };
}
let viewDepth = 0;
const RV_YAW = 0.9; // three-quarter view, facing the player
function riftView() {
  refreshCharges();
  const hs = holdState(), c = S.charges!, open = Math.min(10, hs.depth);
  if (!viewDepth || viewDepth > open) viewDepth = Math.min(open, Math.max(1, +(S.flags.lastDepth ?? open)));
  const d = viewDepth, best = (hs.rooms ?? {})[d] ?? 0, ms = MS(d), got = hs.ms ?? [];
  const pool = S.heroes.filter(h => !onExped(h.id) && !listed(h.id)).sort((a, b) => heroPower(b) - heroPower(a));
  const hero = pool.find(h => h.id === hs.last) ?? pool[0];
  const first = !hs.runs, col = collectables(), ph = col.ph, rec = recPower(d), pw = hero ? heroPower(hero) : 0;
  const chest = (m: Ms) => { const id = `${d}:${m.at}`, done = got.includes(id), ready = !done && best >= m.at;
    return `<button class="rt-chest r${m.at} ${done ? 'done' : ready ? 'ready' : ''}" data-ms="${id}" ${ready ? '' : 'aria-disabled="true"'} aria-label="Room ${m.at} chest, ${msWhat(m)}. ${done ? 'Claimed' : ready ? 'Tap to claim' : `Reach room ${m.at}`}">${img('chest-sm', '', '')}</button>`; };
  const next = ms.find(m => best < m.at);
  const extra = [col.ms.length && `${col.ms.length} ${col.ms.length === 1 ? 'chest' : 'chests'}`, col.builds.length && `${col.builds.length} ${col.builds.length === 1 ? 'build' : 'builds'}`, col.raid && 'raid haul', col.exped && 'expedition'].filter(Boolean) as string[];
  const gather = col.any && (extra.length > 0 || ph.gold > 0);
  const r8 = hs.r8?.[d] ?? 0;
  return `<section class="riftv">
    <div class="rv-backdrop" aria-hidden="true">${img(floorArt(d), '', '')}</div>
    <div class="rv-floor">
      <button class="iconbtn rv-arrow" data-fl="-1" ${d <= 1 ? 'disabled' : ''} aria-label="Previous floor">${svg('<path d="M15 5l-7 7 7 7"/>', 20)}</button>
      <div class="rv-name"><small>Floor ${d}</small><h1>${FLOORS[d - 1]}</h1></div>
      <button class="iconbtn rv-arrow" data-fl="1" ${d >= open ? 'disabled' : ''} aria-label="${d >= open ? (open < 10 ? `Clear this floor, or reach room 8 three times, to open the next. ${r8} of 3` : 'Last floor') : 'Next floor'}">${d >= open && open < 10 ? svg(ICON.lock, 18) : svg('<path d="M9 5l7 7-7 7"/>', 20)}</button>
    </div>
    <div class="rv-card">
      ${img(floorArt(d), 'rv-art', '')}
      <span class="rv-light" aria-hidden="true"></span>
      <button class="rv-hero m3d" id="rv-hero" aria-label="${hero ? `${hero.name}, power ${pw}. Change hero` : 'Heroes'}">${hero ? img(heroCut(hero), 'rv-cut', '') : ''}</button>
      ${hero ? `<span class="rv-pow ${pw < rec ? 'low' : ''}"><span class="rv-pn">${hero.name.split(',')[0]}</span><span class="rv-pv"><b title="Hero power">${pw}</b><small>Recommended ${rec}</small></span>${pw < rec && isOpen('squad') ? '<button class="rv-raise" data-tab="squad">Raise power</button>' : ''}</span>` : ''}
    </div>
    <div class="rv-track">
      <div class="rt-rail"><span class="rt-bar" aria-hidden="true"><i style="width:${best * 10}%"></i></span><span class="rt-boss" aria-hidden="true"></span>${ms.map(chest).join('')}</div>
      <p class="rt-best">${best >= 10 ? 'Floor cleared' : best ? `Best: room ${best}. Next chest at room ${next!.at}.` : 'Next chest at room 3.'}</p>
    </div>
    <div class="rv-go">
      ${first ? '' : gather ? `<button class="rv-patrol ready" id="rv-collect"><span><b>Collect all</b><small>${[ph.gold && `+${ph.gold} gold`, ...extra].filter(Boolean).join(', ')}</small></span></button>`
        : `<button class="rv-patrol" id="rv-patrol" aria-label="Patrol: ${ph.gold} gold and ${ph.dust} dust so far, fills for up to 12 hours">${img('ic-hold-sm', '', '')}<span><b>Patrol</b><small>${ph.gold || ph.dust ? `+${ph.gold} gold, +${ph.dust} dust` : 'Gathering'}</small></span></button>`}
      <button class="btn primary big rv-start" id="rv-start">${first || c.n ? 'Start' : 'Practise'}<small>${first ? 'First run is free' : c.n ? '1 charge' : `No rewards. Charge in ${fmtTime(nextCharge())}`}</small></button>
    </div>
    ${first ? '' : `<div class="rv-more"><button class="rv-mode" id="rv-quick" ${c.n ? '' : 'disabled'} aria-label="Quick patrol: 1 charge for 1 hour of patrol, ${patrolRate().gold} gold and ${patrolRate().dust} dust">${svg(ICON.bolt, 16)}Quick patrol</button>
      ${endlessOpen() ? `<button class="rv-mode" id="rv-mode">${svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', 16)}Endless</button>` : ''}</div>`}
  </section>`;
}
function riftStart() {
  const hs = holdState();
  const pool = S.heroes.filter(h => !onExped(h.id) && !listed(h.id)).sort((a, b) => heroPower(b) - heroPower(a));
  const hero = pool.find(h => h.id === hs.last) ?? pool[0];
  if (!hero) { toast('All your heroes are away. Wait for the expedition.', 'warn'); return; }
  refreshCharges();
  const first = !hs.runs, c = S.charges!;
  hs.mode = 'delve';
  const go2 = () => holdRun(hero, first ? 1 : viewDepth || 1, !c.n && !first, first, 'delve');
  const card = document.querySelector<HTMLElement>('.rv-card');
  // The one moment of this screen: the floor painting rushes up as the hero drops into it.
  // While it plays, the other buttons on the screen are off so a second tap cannot start anything else.
  if (card && !reduced()) {
    if (card.classList.contains('descend')) return;
    card.classList.add('descend'); sfx('tap');
    document.querySelectorAll<HTMLButtonElement>('.rv-more button, #rv-collect, #rv-quick, #rv-patrol, #rv-start').forEach(b => b.disabled = true);
    setTimeout(go2, 520);
  } else go2();
}
// Pays one floor chest. Returns what it gave, or null when it was claimed already or not reached.
function payMs(id: string): Ms | null {
  const hs = holdState(), [d, at] = id.split(':').map(Number);
  if ((hs.ms ??= []).includes(id) || ((hs.rooms ?? {})[d] ?? 0) < at) return null;
  const m = MS(d).find(x => x.at === at); if (!m) return null;
  hs.ms.push(id); S.gold += m.gold; S.dust = (S.dust ?? 0) + m.dust; if (m.ore) { addMat(m.ore, 1); S.flags.oreRun = true; }
  track('chest_opened', { kind: 'floor', depth: d, at });
  return m;
}
function claimMilestone(id: string) {
  const m = payMs(id); if (!m) return;
  save(); sfx('coin'); buzz(30);
  const b = document.querySelector<HTMLElement>(`[data-ms="${id}"]`);
  if (b && !reduced()) { b.classList.add('pop'); setTimeout(render, 650); } else render();
  toast(m.ore ? `+1 Rare ${ELEMENTS[m.ore].name}` : `+${m.gold} gold${m.dust ? `, +${m.dust} dust` : ''}`);
}
// Collect all: patrol, ready floor chests and finished builds in one tap; a finished raid or expedition opens its haul after.
function collectAll() {
  const c = collectables(), hs = holdState(); let gold = 0, dust = 0, ore = 0;
  if (c.ph.gold || c.ph.dust) { const pg = capGold(c.ph.gold); S.gold += pg; S.dust = (S.dust ?? 0) + c.ph.dust; hs.patrol = Date.now(); gold += pg; dust += c.ph.dust; }
  for (const id of c.ms) { const m = payMs(id); if (m) { gold += m.gold; dust += m.dust; if (m.ore) ore++; } }
  for (const b of c.builds) finishBuild(b.id, true);
  save(); sfx('coin'); buzz(30); track('collect_all', { chests: c.ms.length, builds: c.builds.length, raid: c.raid });
  const parts = [gold && `+${gold} gold`, dust && `+${dust} dust`, ore && `+${ore} Rare ore`, c.builds.length && `${c.builds.length} ${c.builds.length === 1 ? 'upgrade' : 'upgrades'} done`].filter(Boolean);
  render(); if (parts.length) toast(parts.join(', '));
  if (c.raid) loot(); else if (c.exped) takeExped();
}
function quickPatrol() {
  refreshCharges(); const c = S.charges!; if (c.n <= 0) return;
  if (c.n >= maxCharges()) c.at = Date.now();
  c.n--; const r = patrolRate(), g = capGold(Math.round(r.gold * QUICK_PATROL / 3600_000)), du = Math.round(r.dust * QUICK_PATROL / 3600_000);
  S.gold += g; S.dust = (S.dust ?? 0) + du; save(); sfx('coin'); track('quick_patrol', { gold: g });
  render(); toast(`Quick patrol: +${g} gold, +${du} dust`);
}
// ---------- Hold the Rift ----------
// One hero against endless waves. Charges limit rewarded runs; with none left you can still practise.
const KIT: Record<HeroClass, { hp: number; spd: number; atk: string }> = {
  smith: { hp: 1.15, spd: 0.95, atk: 'Hammer arc around you' }, hacker: { hp: 0.9, spd: 1, atk: 'Rune bolt that jumps to a second enemy' },
  hunter: { hp: 1, spd: 1.1, atk: 'Long-range arrows' }, oracle: { hp: 1, spd: 1, atk: 'Crystal motes circle you' },
  warden: { hp: 1.3, spd: 0.9, atk: 'Shield bash that pushes back' }, medic: { hp: 1.1, spd: 1, atk: 'Salve flask that splashes and heals you' },
  scout: { hp: 0.9, spd: 1.15, atk: 'Twin daggers, very fast' },
};
const HOLD_GOLD_CAP = 1500;
// Every source of rift gold (runs, patrol, quick patrol, Collect all) counts toward the daily cap; past it, a quarter is paid.
function capGold(g: number) {
  const hs = holdState(), full = Math.max(0, Math.min(g, HOLD_GOLD_CAP - hs.gold));
  hs.gold += g; return full + Math.round((g - full) * 0.25);
}
const INFO = {
  gold: 'Gold: from runs, raids, guardians and sales. Spent on buildings, hero levels and the market. Never paid out in SOL.',
  dust: 'Rift Dust: from Hold the Rift and raids. Spent on buildings and hero levels. It cannot be traded.',
  keys: 'Guild keys: earned in play. Each opens a Guild chest (Common to Rare).',
  charges: 'Charges: each rewarded run uses one. One comes back every hour on depths 1 and 2, every 90 minutes deeper.',
  bought: 'Bought keys: each brings its own chest and draws from the fixed pool, the only source of Mythic and Legendary heroes.',
};
const weekKey = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localDay(d.getTime()); };
function holdState() {
  const h = (S.hold ??= { depth: 1, best: {}, day: '', gold: 0, week: '', hearts: 0, keys: 0, runs: 0 });
  if (h.day !== dayKey()) { h.day = dayKey(); h.gold = 0; }
  if (h.week !== weekKey()) { h.week = weekKey(); h.hearts = 0; h.keys = 0; }
  // Saves from before floors had a best room: every floor below the open one counts as cleared.
  if (!h.rooms) { h.rooms = {}; for (let d = 1; d < h.depth; d++) h.rooms[d] = 10; }
  // v13 moved the floor chests from rooms 5 and 10 to rooms 3, 6 and 10. A claimed room 5 chest counts as rooms 3 and 6 claimed; room 10 keeps its id.
  if (!h.ms13) { h.ms13 = true; const ms = (h.ms ??= []); for (const id of [...ms]) { const [d, at] = id.split(':').map(Number); if (at === 5) for (const a of [3, 6]) if (!ms.includes(`${d}:${a}`)) ms.push(`${d}:${a}`); } }
  return h;
}
const heroHp = (h: Hero) => Math.round((100 + 4 * heroPower(h)) * KIT[h.cls].hp);
const heroAtk = (h: Hero) => Math.round(10 + 0.6 * heroPower(h));
const powerOf = (h: Hero) => POWERS[h.hid ?? COMMON_HERO[h.cls]] ?? POWERS[COMMON_HERO[h.cls]];
function holdStart() {
  if (holdRunning || document.querySelector('.holdpick')) return;
  refreshCharges();
  const hs = holdState(), c = S.charges!;
  const pool = S.heroes.filter(h => !onExped(h.id) && !listed(h.id)).sort((a, b) => heroPower(b) - heroPower(a));
  if (!pool.length) { toast('All your heroes are away. Wait for the expedition.', 'warn'); return; }
  let sel = pool.find(h => h.id === hs.last) ?? pool[0], depth = Math.min(hs.depth, Math.max(1, +(S.flags.lastDepth ?? hs.depth)));
  const first = !hs.runs;
  let mode: 'delve' | 'hold' = endlessOpen() ? hs.mode ?? 'delve' : 'delve';
  const draw = () => {
    const p = powerOf(sel);
    if (m) dropStages(m);
    m.innerHTML = `<div class="panel holdpick"><button class="iconbtn x" id="hx" aria-label="Close">${svg(ICON.close, 18)}</button>
      <div class="hp-mode" role="radiogroup" aria-label="Mode" ${endlessOpen() ? '' : 'hidden'}><button role="radio" class="${mode === 'delve' ? 'on' : ''}" aria-checked="${mode === 'delve'}" data-m="delve"><b>Rift delve</b><small>Room by room, a guardian on the 10th</small></button><button role="radio" class="${mode === 'hold' ? 'on' : ''}" aria-checked="${mode === 'hold'}" data-m="hold"><b>Hold the Rift</b><small>Open field, endless</small></button></div>
      <p class="hp-lead">${mode === 'delve' ? 'Move to dodge. Stop to attack. Clear the room, take the gate.' : 'Survive as long as you can. You keep what you pick up.'}</p>
      <div class="hp-sel t${sel.rarity}" style="--tc:${TIER_COLOR[sel.rarity]}"><span class="hp-art3d m3d">${img(heroCut(sel), 'hp-art', '')}</span>
        <div><h3>${sel.name.split(',')[0]}</h3><p class="meta"><span>${TIER[sel.rarity]}</span><span>${CLASSES[sel.cls].name}</span><span>Power ${heroPower(sel)}</span></p>
        <p class="hp-stats"><span>Health <b>${heroHp(sel)}</b></span><span>Attack <b>${heroAtk(sel)}</b></span></p>
        <p class="hp-sp"><b>${p.name}</b> ${p.text} <small>Every ${Math.max(3, p.cd - sel.rarity)} s.</small></p><p class="hp-atk">${KIT[sel.cls].atk}. ${p.passive}.</p></div></div>
      <div class="hp-row" role="listbox" aria-label="Hero">${pool.slice(0, 12).map(h => `<button class="hp-h t${h.rarity} ${h === sel ? 'on' : ''}" data-h="${h.id}" style="--tc:${TIER_COLOR[h.rarity]}" aria-label="${h.name}, power ${heroPower(h)}" aria-selected="${h === sel}">${img(heroArt(h), '', '')}<b>${heroPower(h)}</b></button>`).join('')}</div>
      ${first ? '' : `<div class="hp-depth"><span>Depth</span>${Array.from({ length: Math.min(10, hs.depth) }, (_, i) => `<button class="dbtn ${i + 1 === depth ? 'on' : ''}" data-d="${i + 1}" aria-pressed="${i + 1 === depth}">${i + 1}</button>`).join('')}
        <small>${hs.depth < 10 ? `Clear depth ${hs.depth}, or reach room 8 three times, to open depth ${hs.depth + 1}.` : 'All depths open.'}</small></div>`}
      <div class="hp-go"><span class="charges">${Array.from({ length: maxCharges() }, (_, i) => `<i class="${i < c.n ? 'on' : ''}"></i>`).join('')}<small>${c.n} of ${maxCharges()} charges${c.n < maxCharges() ? `, next in ${fmtTime(nextCharge())}` : ''}</small></span>
        <button class="btn primary big" id="hgo">${c.n || first ? (mode === 'delve' ? 'Enter the rift' : 'Hold the Rift') : 'Practise (no rewards)'}</button></div></div>`;
    bindArt(m);
    const mu = heroModel(sel); if (mu) stage3d(m.querySelector<HTMLElement>('.hp-art3d')!, mu, { clip: 'idle', spin: 0.4, drag: false, tilt: 0.1, zoom: 2.2 });
    m.querySelector('#hx')!.addEventListener('click', () => closeModal(m));
    m.querySelectorAll<HTMLButtonElement>('[data-h]').forEach(b => b.onclick = () => { sel = pool.find(h => h.id === b.dataset.h)!; draw(); m.querySelector<HTMLElement>(`[data-h="${sel.id}"]`)?.focus(); });
    m.querySelectorAll<HTMLButtonElement>('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m as 'delve' | 'hold'; hs.mode = mode; draw(); m.querySelector<HTMLElement>(`[data-m="${mode}"]`)?.focus(); });
    m.querySelectorAll<HTMLButtonElement>('[data-d]').forEach(b => b.onclick = () => { depth = +b.dataset.d!; draw(); m.querySelector<HTMLElement>(`[data-d="${depth}"]`)?.focus(); });
    m.querySelector('#hgo')!.addEventListener('click', () => { closeModal(m); holdRun(sel, first ? 1 : depth, !c.n && !first, first, mode); });
  };
  const m = modal(''); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') closeModal(m); });
  draw(); requestAnimationFrame(() => m.querySelector<HTMLElement>('#hgo')?.focus());
}
// Classes that have a rigged 3D model in public/models/heroes (Meshy, with idle, run and attack clips).
const HERO3D: HeroClass[] = ['smith', 'hacker', 'hunter', 'oracle', 'warden', 'medic', 'scout'];
// Only the class's own painted hero has a model so far; other heroes of that class keep their painting.
const heroModel = (h: { cls: HeroClass; hid?: string }) => HERO3D.includes(h.cls) && (h.hid ?? COMMON_HERO[h.cls]) === COMMON_HERO[h.cls] ? `/models/heroes/${h.cls}.glb?v=3` : undefined;
// Mounts a turning 3D model into host; closeModal disposes it. Resolves null if WebGL or the file fails (the painting stays).
async function stage3d(host: HTMLElement, url: string, opt: import('./model3d').StageOptions) {
  if (!host) return null;
  const { mountModel } = await import('./model3d');
  const st = await mountModel(host, url, opt);
  if (!st) return null;
  if (!host.isConnected || host.closest('.closing')) { st.dispose(); return null; }
  (host as HTMLElement & { _stage?: typeof st })._stage = st; host.classList.add('ready');
  return st;
}
const dropStages = (root: ParentNode) => root.querySelectorAll<HTMLElement & { _stage?: { dispose(): void } }>('.m3d').forEach(e => { e._stage?.dispose(); e._stage = undefined; });
// The hero showcase: the 3D hero turns on a forge plinth; the buttons play its moves.
function heroShowcase(h: Hero) {
  const url = heroModel(h); if (!url) return;
  const MOVES: [string, string][] = [['idle', 'Stand'], ['run', 'Run'], ['attack', KIT[h.cls].atk.split(/[ ,.]/)[0] || 'Strike'], ['victory', 'Cheer']];
  const m = modal(`<div class="panel hero-stage t${h.rarity}" style="--tc:${TIER_COLOR[h.rarity]};--cc:${CLASSES[h.cls].color}"><button class="iconbtn x" aria-label="Close">${svg(ICON.close, 18)}</button>
    <div class="hst-stage m3d">${img(heroCut(h), 'hst-art', '')}<span class="hst-plinth" aria-hidden="true"></span></div>
    <h3>${h.name.split(',')[0]}</h3><p class="hst-sub"><span class="hst-tier">${TIER[h.rarity]}</span> ${CLASSES[h.cls].name}, power ${heroPower(h)}. <b>${powerOf(h).name}</b></p>
    <div class="hst-moves" role="group" aria-label="Moves">${MOVES.map(([k, l], i) => `<button class="${i ? '' : 'on'}" data-mv="${k}" aria-pressed="${!i}" disabled>${l}</button>`).join('')}</div><p class="hst-hint">Drag the hero to turn.</p></div>`);
  m.querySelector('.x')!.addEventListener('click', () => closeModal(m));
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') closeModal(m); });
  const host = m.querySelector<HTMLElement>('.hst-stage')!;
  stage3d(host, url, { clip: 'idle', spin: 0.35, tilt: 0.06, zoom: 1.85 }).then(st => {
    if (!st) { m.querySelector('.hst-moves')?.remove(); m.querySelector('.hst-hint')?.remove(); return; }
    m.querySelectorAll<HTMLButtonElement>('[data-mv]').forEach(b => b.disabled = false);
    m.querySelectorAll<HTMLButtonElement>('[data-mv]').forEach(b => b.onclick = () => {
      st.play(b.dataset.mv!);
      m.querySelectorAll<HTMLButtonElement>('[data-mv]').forEach(o => { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', String(o === b)); });
    });
  });
}
let holdRunning = false;
async function holdRun(h: Hero, depth: number, practice: boolean, tutorial: boolean, mode: 'delve' | 'hold' = 'delve') {
  if (holdRunning) return;
  holdRunning = true;
  dropTown();
  try { await holdRunInner(h, depth, practice, tutorial, mode); } finally { holdRunning = false; }
}
async function holdRunInner(h: Hero, depth: number, practice: boolean, tutorial: boolean, mode: 'delve' | 'hold') {
  const hs = holdState();
  if (!practice && !tutorial) { refreshCharges(); if (S.charges!.n <= 0) { app.inert = false; document.querySelector('.rv-card.descend')?.classList.remove('descend'); render(); return; } if (S.charges!.n >= maxCharges()) S.charges!.at = Date.now(); S.charges!.n--; }
  app.inert = true;
  hs.last = h.id; S.flags.lastDepth = depth; save();
  track('hold_started', { depth, hero: h.hid ?? h.cls, practice, mode });
  sfx('tap');
  const { runRift } = await import('./rift');
  app.inert = true;
  const r = await runRift({
    hero: { name: h.name, cls: h.cls, art: ART(heroCut(h)), tier: h.rarity, power: heroPower(h), hpMul: KIT[h.cls].hp * (powerOf(h).passive.startsWith('Health +') ? 1 + parseInt(powerOf(h).passive.slice(8)) / 100 : 1), spdMul: KIT[h.cls].spd, sp: powerOf(h), startHp: 1 + bl('tower') / 100 },
    goldMul: 1 + 0.25 * (depth - 1), depth, practice, tutorial, heartsLeft: 2 - hs.hearts, keysLeft: 1 - hs.keys, enemyArt: i => ART(`enemy-${i}-sm`), arenaArt: ART('arena-sm'), groundArt: ART('rg-ground'), propArt: i => ART(`rp-${i}-sm`), iconArt: n => ART(`pw-icons${n}`), mode, heroModel: heroModel(h),
    floorArt: ART(`${floorArt((depth - 1) % FLOORS.length + 1)}-sm`), chestModel: '/models/chest/rift-chest.glb',
  });
  app.inert = false;
  if (mode === 'delve') track('delve_finished', { depth, rooms: r.rooms, cleared: r.floorCleared, seconds: r.seconds, kills: r.kills });
  holdResult(h, depth, practice, tutorial, r, mode);
}
// The cheapest way to more power, named after three failed runs in a row.
function cheapestUpgrade(h: Hero): { text: string; tab: Tab; btn: string } | null {
  const name = h.name.split(',')[0];
  const free = S.items.filter(i => !worn(i.id) && !listed(i.id) && !h.gear?.[i.slot]).sort((a, b) => b.power - a.power)[0];
  if (free && isOpen('squad')) return { text: `Equip ${free.name} on ${name}: +${free.power} power, free.`, tab: 'squad', btn: 'Equip it' };
  const mats = Object.values(S.mats).reduce((a, b) => a + b, 0);
  if (mats >= 2 && isOpen('forge')) return { text: `Forge gear from your ${mats} ore. It costs no gold.`, tab: 'forge', btn: 'Go to the Furnace' };
  if ((h.lvl ?? 1) < lvlCap() && isOpen('squad')) { const c = lvlCost(h); return { text: `Level up ${name} for ${c.gold} gold and ${c.dust} dust: +2 power.`, tab: 'squad', btn: 'Level up' }; }
  if (isOpen('home') && upgradeGate('hall').ok) return { text: 'Upgrade the Hall of Oaths to raise hero levels.', tab: 'home', btn: 'Go to Town' };
  if (isOpen('squad')) return { text: `Compare your heroes: a stronger one may suit this floor better than ${name}.`, tab: 'squad', btn: 'See heroes' };
  return null;
}
// Gold and dust icons fly from the result tiles to the top-bar pills as the player leaves.
function flyLoot(root: HTMLElement) {
  if (reduced()) return;
  for (const k of ['gold', 'dust'] as const) {
    const src = root.querySelector(`.htile.${k === 'dust' ? 'tdust' : k}`), dst = document.querySelector(`.hud .chip[data-info="${k}"]`);
    if (!src || !dst) continue;
    const a = src.getBoundingClientRect(), b = dst.getBoundingClientRect();
    const x0 = a.left + a.width / 2 - 14, y0 = a.top + 22, dx = b.left + 16 - (x0 + 14), dy = b.top + b.height / 2 - (y0 + 14);
    for (let i = 0; i < 5; i++) {
      const e = document.createElement('img'); e.src = ART(`ic-${k}-sm`); e.className = 'fly-loot'; e.alt = '';
      e.style.left = `${x0 + (i - 2) * 6}px`; e.style.top = `${y0}px`; document.body.appendChild(e);
      const an = e.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 40}px) scale(1.1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) scale(.55)`, opacity: 0.2 }],
        { duration: 620, delay: i * 55, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' });
      an.onfinish = () => e.remove(); setTimeout(() => e.remove(), 1400);
    }
  }
}
function holdResult(h: Hero, depth: number, practice: boolean, tutorial: boolean, r: import('./rift').RunResult, mode: 'delve' | 'hold' = 'hold') {
  const hs = holdState(), mult = 1 + 0.25 * (depth - 1), delve = mode === 'delve';
  const prevRooms = (hs.rooms ?? {})[depth] ?? 0, reached = r.floorCleared ? 10 : r.rooms, prevBest = hs.best[depth] ?? 0;
  const record = !practice && (delve ? reached > prevRooms : r.seconds > prevBest);
  if (!delve && record) hs.best[depth] = r.seconds;
  // Legacy scoring for a rift build without banked gold: a cleared floor counts like 5:00 held, each room like 24 s.
  const sec = delve ? (r.floorCleared ? 300 : r.rooms * 24) : r.seconds;
  const died = delve && !r.floorCleared && !r.left, lost = r.lostRoom ?? (died ? r.rooms + 1 : undefined);
  let gold = 0, dust = 0, chest = false, opened = 0, refund = false;
  const ore: [El, Rarity][] = [], msGot: Ms[] = [];
  if (!practice) {
    hs.runs++;
    if (delve) { (hs.rooms ??= {})[depth] = Math.max(prevRooms, reached); if (hs.patrol === undefined) hs.patrol = Date.now(); }
    const goldt = 1 + 0.1 * r.picks.filter(p => p === 'goldt').length;
    // A delve pays exactly the gold banked in the HUD (the rift already applied the depth multiplier and Gold tooth).
    const raw = Math.round(delve && r.bankGold !== undefined ? BANK_RATE * r.bankGold : (0.05 * r.kills + 0.25 * sec) * mult * goldt);
    gold = capGold(raw);
    dust = Math.round((r.kills / 25 + (delve ? 2.5 * reached : sec / 12)) * mult);
    if (tutorial) { gold = Math.max(gold, 250); dust = Math.max(dust, 40); }
    const n = tutorial ? Math.max(r.ore, 4) : r.ore;
    for (let i = 0; i < n; i++) {
      const el = tutorial && i < 3 ? 'iron' : rnd() < 0.5 ? (RIFTS[new Date().getDate() % RIFTS.length].els[i % 3]) : pick(Object.keys(ELEMENTS) as El[]);
      const x = rnd(), rr: Rarity = x < 0.74 - 0.01 * (depth - 1) ? 0 : x < 0.96 ? 1 : x < 0.997 ? 2 : 3;
      addMat(el, rr); ore.push([el, rr]);
    }
    if (ore.length) S.flags.oreRun = true;
    S.gold += gold; S.dust = (S.dust ?? 0) + dust; r.hearts = Math.max(0, Math.min(r.hearts, 2 - hs.hearts)); r.gkeys = Math.max(0, Math.min(r.gkeys, 1 - hs.keys));
    S.hearts += r.hearts; hs.hearts += r.hearts; S.bkeys = (S.bkeys ?? 0) + r.gkeys; hs.keys += r.gkeys;
    S.xp = (S.xp ?? 0) + 10 + (delve ? 5 * reached : Math.floor(sec / 6));
    // The next depth opens on a floor clear (or 4:00 held), or after three delves that reach room 8.
    if (depth === hs.depth && hs.depth < 10) {
      if (delve && reached >= 8 && !r.floorCleared) (hs.r8 ??= {})[depth] = (hs.r8[depth] ?? 0) + 1;
      if (delve ? r.floorCleared || (hs.r8?.[depth] ?? 0) >= 3 : sec >= 240) { hs.depth++; opened = hs.depth; }
    }
    if ((delve ? r.floorCleared : sec >= 300) && !(hs.c5 ??= []).includes(depth)) { hs.c5.push(depth); S.chests++; chest = true; }
    // Floor chests reached in this run open here; the track on the Rift screen keeps any left over.
    if (delve) for (const m of MS(depth)) if (reached >= m.at) { const p = payMs(`${depth}:${m.at}`); if (p) msGot.push(p); }
    if (delve) hs.fails = died ? (hs.fails ?? 0) + 1 : r.floorCleared ? 0 : hs.fails ?? 0;
    // Softer failure: once a day, a fall before room 2 is cleared gives the charge back.
    if (died && !tutorial && lost !== undefined && lost <= 1 && hs.refund !== dayKey()) { hs.refund = dayKey(); S.charges!.n = Math.min(maxCharges(), S.charges!.n + 1); refund = true; }
    const d = rollDay(); d.done.hold = (d.done.hold ?? 0) + 1;
    if (delve) d.done.rooms = (d.done.rooms ?? 0) + reached;
    d.done.offers = (d.done.offers ?? 0) + r.picks.length;
  }
  save();
  track('hold_finished', { depth, hero: h.hid ?? h.cls, seconds: r.seconds, kills: r.kills, ore: ore.length, practice, level: r.level });
  const forgeable = Object.values(S.mats).reduce((a, b) => a + b, 0) >= 2 && isOpen('forge');
  holdingToasts = true;
  const tip = !practice && delve && (hs.fails ?? 0) >= 3 ? cheapestUpgrade(h) : null;
  // One tile per element; each piece shows as a pip in its rarity colour, best first. The tile's top border takes the best rarity.
  const byEl = new Map<El, Rarity[]>(); for (const [el, rr] of ore) byEl.set(el, [...(byEl.get(el) ?? []), rr]);
  const tiles: string[] = [];
  const tile = (cls: string, inner: string, rc = '', label = '') => tiles.push(`<span class="htile ${cls}" style="--i:${tiles.length};${rc ? `--rc:${rc}` : ''}" ${label ? `aria-label="${label}"` : ''}>${inner}</span>`);
  if (!practice) {
    // Only what was actually won shows: no "+0" tiles, on a clear or a fall.
    if (gold > 0) tile('gold', `<i class="coin big"></i><small>+${gold} gold</small>`);
    if (dust > 0) tile('tdust', `<i class="dust big"></i><small>+${dust} dust</small>`);
    for (const [el, rs] of byEl) { rs.sort((a, b) => b - a); const best = rs[0];
      const said = RARITY.map((n, i) => { const c = rs.filter(x => x === i).length; return c ? `${c} ${n}` : ''; }).filter(Boolean).join(', ');
      tile(`r${best} ore`, `${matImg(el)}<small>${ELEMENTS[el].name}${rs.length > 1 ? ` ×${rs.length}` : ''}</small><span class="pips" aria-hidden="true">${rs.map(x => `<i style="--pc:${RARITY_COLOR[x]}"></i>`).join('')}</span>`, RARITY_COLOR[best], `${ELEMENTS[el].name} ore: ${said}`); }
    for (const m of msGot) if (m.gold > 0 || m.dust > 0 || m.ore) tile(`msc ${m.ore ? 'r1' : ''}`, `${m.ore ? matImg(m.ore) : img('chest-sm', 'mimg', '')}<small>${m.ore ? `Room ${m.at}: Rare ${ELEMENTS[m.ore].name.toLowerCase()}` : `Room ${m.at}: +${m.gold} gold${m.dust ? `, +${m.dust} dust` : ''}`}</small>`, m.ore ? RARITY_COLOR[1] : '#ffc247');
    if (r.hearts) tile('', `${img('heart-sm', 'mimg')}<small>Rift Heart</small>`);
    if (r.gkeys) tile('gkey', `<span class="mimg kicon">${svg(ICON.key, 40)}</span><small>Guild key</small>`);
    if (chest) tile('', `${img('chest-sm', 'mimg')}<small>Guild chest</small>`);
  }
  const title = delve ? (r.floorCleared ? 'Floor cleared' : record ? `New best: room ${reached}` : r.left ? `Left in room ${r.rooms + 1}` : `Lost in room ${lost ?? r.rooms + 1}`) : `${fmtSec(r.seconds)} held`;
  const notes = [
    practice ? `Practice run, no rewards. A charge comes back every ${Math.round(chargeMs() / 60_000)} minutes.` : '',
    refund ? 'Your charge is back. One early fall a day is free.' : '',
    opened ? `Depth ${opened} is open.` : '',
    !practice && hs.gold > HOLD_GOLD_CAP ? 'Past 1,500 gold today, runs pay a quarter of their gold.' : '',
  ].filter(Boolean).map(t => `<p class="hr-note ${t.startsWith('Depth') ? 'epic' : ''}">${t}</p>`).join('');
  const m = modal(`<div class="panel holdres"><h2 class="${record || r.floorCleared ? 'best' : ''}">${title}</h2>${!delve && record && prevBest ? '<p class="hr-rec">New best</p>' : ''}
    ${tiles.length ? `<div class="haul-grid">${tiles.join('')}</div>` : ''}
    ${notes}
    ${tip ? `<div class="hr-tip"><p>${tip.text}</p>${tip.tab === 'forge' && ore.length && forgeable ? '' : `<button class="btn teal sm" id="hr-tip">${tip.btn}</button>`}</div>` : ''}
    <div class="bs-act">${ore.length && forgeable ? '<button class="btn primary big" id="hr-forge">Forge with it</button>' : ''}<button class="btn ${ore.length && forgeable ? 'ghost' : 'primary big'}" id="hr-home">Back to the Rift</button></div></div>`);
  // The unlock toast waits until the result closes, and shows once.
  const leave = (t: Tab) => { flyLoot(m); closeModal(m); holdingToasts = false; if (t === 'rift') { tab = 'rift'; render(); } else go(t); if (newlyOpen.length) render(); };
  m.querySelector('#hr-forge')?.addEventListener('click', () => leave('forge'));
  m.querySelector('#hr-tip')?.addEventListener('click', () => leave(tip!.tab));
  m.querySelector('#hr-home')!.addEventListener('click', () => leave('rift'));
  render();
}
const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function tasksSheet() {
  const m = modal(`<div class="panel tsheet"><button class="iconbtn x" id="tx" aria-label="Close">${svg('<path d="M6 6l12 12M18 6L6 18"/>', 18)}</button>${todayHTML()}</div>`);
  m.querySelector('#tx')!.addEventListener('click', () => closeModal(m));
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') closeModal(m); });
  m.querySelector('#dgift')?.addEventListener('click', () => { claimGift(); closeModal(m); render(); });
  m.querySelector('#dpay')?.addEventListener('click', () => { claimTasks(); closeModal(m); render(); });
}
function claimGift() {
  const d = rollDay(); if (d.gift) return; d.gift = true;
  if (d.streak === 7) S.bkeys = (S.bkeys ?? 0) + 1; else S.gold += 15 * d.streak;
  track('daily_gift_claimed', { streak: d.streak }); save(); sfx('coin'); toast(`Day ${d.streak} gift: ${STREAK_GIFT(d.streak)}.`, d.streak === 7 ? 'epic' : 'ok');
}
function claimTasks() {
  const d = rollDay(); if (d.paid || !dailyAllDone()) return; d.paid = true;
  S.bkeys = (S.bkeys ?? 0) + 1; S.gold += 60; track('daily_tasks_paid'); save(); sfx('good'); toast('Tasks done: a Guild key and 60 gold.', 'epic');
}

function todayHTML() {
  const d = rollDay(), all = dailyAllDone();
  return `<div class="today box"><div class="td-streak"><h3>Day ${d.streak} of 7</h3>
      <ol class="dots">${[1, 2, 3, 4, 5, 6, 7].map(i => `<li class="${i < d.streak || (i === d.streak && d.gift) ? 'got' : i === d.streak ? 'now' : ''}" title="Day ${i}: ${STREAK_GIFT(i)}">${i === 7 ? img('key-sm', 'chip-ic', 'Key') : i}</li>`).join('')}</ol><small class="d7">Day 7: a Guild key</small>
      ${d.gift ? `<small class="muted">Come back tomorrow for ${STREAK_GIFT(d.streak % 7 + 1)}. Day 7 brings a Guild key.</small>` : `<button class="btn gift sm" id="dgift">Take today's gift: ${STREAK_GIFT(d.streak)}</button>`}</div>
    <div class="td-tasks"><h3>Today's tasks</h3><ul>${DAILY_TASKS.map(t => { const n = Math.min(t.n, d.done[t.k] ?? 0); return `<li class="${n >= t.n ? 'ok' : ''}"><span>${n >= t.n ? '✓ ' : ''}${t.t}</span><b>${n}/${t.n}</b></li>`; }).join('')}</ul>
      ${d.paid ? '<small class="muted">Done for today. New tasks tomorrow.</small>' : (all ? '<button class="btn primary sm" id="dpay">Claim a Guild key and 60 gold</button>' : '<small class="muted">All three pay a Guild key and 60 gold.</small>')}</div></div>`;
}

// Hero levels: +2 power each, paid in gold and Rift Dust. The Hall of Oaths sets how high they go.
const lvlCap = () => Math.max(3, 3 * (S.bld?.hall ?? 0));
const lvlCost = (h: Hero) => { const n = (h.lvl ?? 1) + 1; return { gold: 20 * n, dust: 5 * n }; };

// ---------- market ----------
// Guild gold economy: offers from other guilds refresh daily; your listings sell when the price is fair.
// A 5% market fee leaves the economy for good, so gold keeps its worth.
const MARKET_FEE = 0.05;
const heroValue = (h: { rarity: number; base: number }) => TIER_VALUE[h.rarity] + h.base * 2;
const itemValue = (i: Item) => Math.round(i.power * (1 + i.rarity) * 2);
const GUILDS = ['Ashen Lanterns', 'Copper Choir', 'The Ninth Gate', 'Saltmarsh Wardens', 'Hollow Bell Company', 'Grey Ferrymen'];
interface Offer { id: string; hero: Hero; price: number; guild: string }
function seeded(seed: string) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 2 ** 32; }; }
function offers(): Offer[] {
  if (S.bought?.some(b => !b.endsWith(dayKey()))) S.bought = S.bought.filter(b => b.endsWith(dayKey()));
  const r = seeded('offers-' + dayKey());
  // Other guilds sell up to Rare. Mythic and Legendary heroes only ever come out of chests, from the fixed pool.
  const tierOf = () => { const x = r(); return (x < .6 ? 0 : x < .9 ? 1 : 2) as Tier; };
  // Eight different heroes a day: shuffle the roster with the day's seed and take the first eight.
  const deck = HEROES.map(d => ({ d, k: r() })).sort((a, b) => a.k - b.k).map(x => x.d);
  return Array.from({ length: 8 }, (_, i) => {
    const d = deck[i], t = tierOf();
    const hero: Hero = { id: `o${i}-${dayKey()}`, src: 'market', hid: d.id, cls: d.cls, name: d.name, rarity: t, base: 10 + t * 6 + d.rarity * 2 + Math.floor(r() * 4) };
    return { id: hero.id, hero, guild: GUILDS[Math.floor(r() * GUILDS.length)], price: Math.round(heroValue(hero) * (1.05 + r() * 0.45)) };
  }).filter(o => !(S.bought ?? []).includes(o.id));
}
// When a fair listing finds a buyer: a fair price sells in about half a minute, a greedy one takes longer or never sells.
// 0 means nobody will buy at this price (kept as 0, not Infinity, so it survives JSON).
// The Exchange pays at most 1.1 times fair value, below the cheapest guild offer (1.05), so buying to resell never pays.
const EXCH_CAP = 1.1;
const exchBudget = () => 200 + 100 * level();
const exchLeft = () => exchBudget() - (S.exch?.day === dayKey() ? S.exch.spent : 0);
function saleDelay(price: number, value: number) { const k = price / value; return k > EXCH_CAP ? 0 : Math.max(1, 20_000 * k ** 3 * (0.7 + rnd() * 0.6)); }
function settleSales() {
  let sold = 0;
  for (const l of S.listings ?? []) {
    if (!l.sellAt || Date.now() < l.sellAt) continue;
    const h = S.heroes.find(x => x.id === l.ref), it = S.items.find(x => x.id === l.ref);
    const value = h ? heroValue(h) : it ? itemValue(it) : 0;
    if (!value || l.price > EXCH_CAP * value || (h && h.rarity > 2)) { l.sellAt = 0; continue; } // listed under older, looser rules
    // Over today's budget: wait for tomorrow. The first sale of a day always goes through, so a Legendary can still sell.
    if (l.price > exchLeft() && S.exch?.day === dayKey() && S.exch.spent > 0) continue;
    track('exchange_sale', { kind: l.kind, tier: h?.rarity ?? -1, gold: l.price });
    if (S.exch?.day !== dayKey()) S.exch = { day: dayKey(), spent: 0 };
    S.exch.spent += l.price; l.sellAt = -1;
    const net = Math.floor(l.price * (1 - MARKET_FEE));
    if (l.kind === 'hero') S.heroes = S.heroes.filter(h => h.id !== l.ref); else { S.items = S.items.filter(i => i.id !== l.ref); S.heroes.forEach(h => { for (const k in h.gear ?? {}) if (h.gear![k] === l.ref) delete h.gear![k]; }); }
    S.gold += net; sold++;
    (S.trades ??= []).unshift({ at: Date.now(), text: `Sold for ${l.price} gold (you got ${net} after the 5% fee).`, sig: l.sig });
    toast(`Sold on the market: +${net} gold`, 'epic');
  }
  if (sold) { S.listings = (S.listings ?? []).filter(l => l.sellAt !== -1); save(); }
  return sold;
}
const listed = (id: string) => (S.listings ?? []).some(l => l.ref === id);
function marketView() {
  const of = offers(), mine = S.listings ?? [];
  const heroesForSale = S.heroes.filter(h => !listed(h.id) && !top3().some(t => t.id === h.id) && !onExped(h.id) && h.rarity <= 2);
  const itemsForSale = S.items.filter(i => !listed(i.id) && !worn(i.id));
  return `${head('Trading floor', 'Market', 'Buy heroes. Sell what you do not need.')}
  <section class="market">
    <div class="box mk-keys"><div class="mk-keyart">${img('key-sm', '', 'Key')}</div>
      <div><h3>Chest keys</h3><p class="muted">At launch a key costs 1 SOL. On devnet you can try the real flow now: your wallet signs a ${DEVNET_KEY_PRICE} devnet SOL payment and the key is yours. Devnet SOL is free test money.</p>
      <div class="mk-row"><button class="btn primary" id="buykey-chain" ${S.keysBought >= KEY_LIMIT_PER_WALLET ? 'disabled' : ''}>${S.wallet ? `Buy a key for ${DEVNET_KEY_PRICE} devnet SOL` : 'Connect wallet to buy a key'}</button>
      <a class="btn ghost" href="https://faucet.solana.com" target="_blank" rel="noopener">Get free devnet SOL</a>
</div>
      <small class="muted">You bought ${S.keysBought} of ${KEY_LIMIT_PER_WALLET}. Today the cap is counted in this browser; at launch the mint enforces it per wallet.</small></div></div>
    <div class="box"><h3>Offers from other guilds <span>New every day</span></h3>
      <p class="muted mk-note">Common to Rare for gold. Mythic and Legendary only come from chests.</p>
      <div class="offers">${of.length ? of.map(o => `<div class="offer">${cardHTML(o.hero, o.hero.base, 'mini')}
        <div class="of-meta"><small>${o.guild}</small><b>${o.price} gold</b>
        <button class="btn sm ${S.gold >= o.price ? 'primary' : ''}" data-buy="${o.id}" ${S.gold >= o.price ? '' : 'disabled'}>${S.gold >= o.price ? 'Buy' : `Need ${o.price - S.gold} more gold`}</button></div></div>`).join('') : '<p class="muted">You bought every offer today. New ones arrive tomorrow.</p>'}</div></div>
    <div class="box"><h3>Sell <span>Your raid squad stays home</span></h3>
      <p class="muted mk-note">On devnet the Guild Exchange buys listings priced up to 1.1 times their fair value, with ${exchLeft().toLocaleString('en')} of ${exchBudget().toLocaleString('en')} gold left today. It keeps a 5% fee. Mythic and Legendary heroes are not sold to the Exchange: at launch they trade between players.</p>
      ${mine.length ? `<div class="mylist">${mine.map(l => { const h = S.heroes.find(x => x.id === l.ref), it = S.items.find(x => x.id === l.ref);
        return `<div class="myl"><b>${h ? `${TIER[h.rarity]} ${h.name}` : it?.name ?? 'Sold'}</b><span>${l.price} gold</span><small>${!l.sellAt ? 'Priced above 1.1 times fair value. The Exchange will not buy it.' : l.sellAt > Date.now() + 3e5 ? 'Priced high. It may not sell.' : 'Waiting for a buyer'}${l.sig ? ', signed' : ''}</small><button class="t-link" data-unlist="${l.id}">Take back</button></div>`; }).join('')}</div>` : ''}
      <div class="sellgrid">${heroesForSale.map(h => sellRow(h.id, `${TIER[h.rarity]} ${h.name}`, heroValue(h), heroArt(h), h.rarity)).join('')}
      ${itemsForSale.map(i => sellRow(i.id, i.name, itemValue(i), `item-${i.icon}-sm`, -1)).join('')}</div>
      ${heroesForSale.length + itemsForSale.length ? '' : '<p class="muted">Nothing to sell yet. Heroes outside your raid squad and gear nobody wears can be sold here.</p>'}</div>
    ${(S.trades ?? []).length ? `<div class="box"><h3>Your trades</h3><div class="trades">${S.trades!.slice(0, 8).map(t => `<p>${t.text}${t.sig && !t.sig.startsWith('msg:') ? ` <a href="${explorerTx(t.sig)}" target="_blank" rel="noopener">View on explorer</a>` : t.sig ? ' Signed by your wallet.' : ''}</p>`).join('')}</div></div>` : ''}
  </section>`;
}
function sellRow(id: string, name: string, value: number, art: string, tier: number) {
  return `<form class="sellrow ${tier >= 0 ? `t${tier}` : ''}" data-sell="${id}"><span class="sr-art">${img(art, '', '')}</span>
    <span class="sr-txt"><b>${name}</b><small>Fair price about ${value} gold</small></span>
    <input type="number" min="1" max="99999" value="${value}" aria-label="Price in gold for ${name}"><button class="btn sm">List</button></form>`;
}

// ---------- profile ----------
function profileView() {
  const value = S.heroes.reduce((a, h) => a + TIER_VALUE[h.rarity], 0) + S.items.reduce((a, i) => a + Math.round(i.power * (1 + i.rarity)), 0);
  const firsts = Object.values(S.found).filter(f => f.by === playerName()).length;
  const best = S.heroes.reduce<number>((a, h) => Math.max(a, h.rarity), 0) as Tier;
  const owned = new Set(S.heroes.map(h => h.hid)).size;
  const stat = (n: string | number, l: string) => `<div class="stat"><b>${n}</b><small>${l}</small></div>`;
  return `${head('Your guild', guildName())}
  <section class="profile">
    <div class="box ident">
      <div class="id-top"><span class="pc-ava big fr-${frameTier()}" style="--p:${levelProgress() * 100}">${avatarImg(top3()[0])}<b>${level()}</b></span>
        <div class="id-name"><label class="rename"><span class="sr">Guild name</span><input id="gname" maxlength="24" value="${esc(S.guild ?? '')}" placeholder="${guildName()}"></label>
          <p class="id-lv">Guild level ${level()}<span>${S.xp ?? 0} XP</span></p><div class="xpbar"><i style="width:${levelProgress() * 100}%"></i></div></div>
        <span class="crest-big" style="--cc:${CREST_COL[crest()[1]]}">${svg(CRESTS[crest()[0]], 30)}</span></div>
      <p class="muted">Play to level up. Higher levels open farther rifts.</p>
      <h3>Portrait</h3>
      <div class="ava-grid heroes">${[...new Map([...S.heroes].sort((a, b) => +(S.avatar === 'h:' + a.id) - +(S.avatar === 'h:' + b.id)).map(h => [h.hid ?? h.cls, h])).values()].map(h => `<button class="ava-pick t${h.rarity} ${S.avatar === 'h:' + h.id ? 'on' : ''}" data-ava="h:${h.id}" aria-label="${h.name}" aria-pressed="${S.avatar === 'h:' + h.id}">${heroFace(h)}</button>`).join('')}</div>
      <h3>Frame</h3>
      <div class="frames">${FRAME_NAME.map((n, i) => `<span class="frame-chip fr-${i} ${i === frameTier() ? 'on' : i > frameTier() ? 'next' : ''}"><i></i>${n}<small>${i > frameTier() ? `at level ${FRAME_AT[i]}` : i === frameTier() ? 'yours' : ''}</small></span>`).join('')}</div>
      <h3>Crest</h3>
      <p class="muted">Your crest colour flies on the pennants of every building in the Riftside.</p>
      <div class="crest-row">${CRESTS.map((c, i) => `<button class="crest-pick ${crest()[0] === i ? 'on' : ''}" data-crest="e:${i}" aria-label="Crest ${i + 1}" aria-pressed="${crest()[0] === i}" style="--cc:${CREST_COL[crest()[1]]}">${svg(c, 24)}</button>`).join('')}</div>
      <div class="crest-row">${CREST_COL.map((c, i) => `<button class="col-pick ${crest()[1] === i ? 'on' : ''}" data-crest="c:${i}" aria-label="${['Teal', 'Ember', 'Bone', 'Violet'][i]}" aria-pressed="${crest()[1] === i}" style="--cc:${c}"></button>`).join('')}</div>
    </div>
    <div class="stats">
      ${stat(value.toLocaleString('en'), 'Collection value, gold')}
      ${stat(`${owned}/${HEROES.length}`, 'Heroes found')}
      ${stat(TIER[best], 'Best tier')}
      ${stat(S.items.length, 'Items forged')}
      ${stat(firsts, 'Recipes in your name')}
      ${stat(+(S.flags.raids ?? 0), 'Raids finished')}
    </div>
    <div class="box why"><h3>What you play for</h3>
      <ul>
        <li><b>Your name in the Book.</b> The first player to forge a recipe is written into it for good.</li>
        <li><b>A collection that is scarce.</b> Only 30 Legendary heroes will ever exist. Every card shows its tier.</li>
        <li><b>Keys and trading.</b> Keys and heroes can be traded in the market. Chests stay bound to you.</li>
      </ul>
      <p class="muted">This is a devnet prototype. Your progress lives in this browser and no real SOL is ever charged.</p></div>
    <div class="box ledger"><h3>Gold today</h3>
      <div class="lg-row"><span>Came in<b class="in">+${(S.ledger?.day === dayKey() ? S.ledger.in : 0).toLocaleString('en')}</b></span><span>Went out<b class="out">−${(S.ledger?.day === dayKey() ? S.ledger.out : 0).toLocaleString('en')}</b></span><span>You hold<b>${S.gold.toLocaleString('en')}</b></span></div>
      <p class="muted">Gold buys buildings, levels and market heroes. It is never paid out in SOL.</p></div>
    <div class="box wallet-box"><h3>Wallet</h3>
      ${S.wallet ? `<p>Connected: <b>${shortAddr(S.wallet)}</b> on devnet.</p>` : '<p class="muted">Connect Phantom to trade on devnet.</p>'}
      <button class="btn ${S.wallet ? 'ghost' : 'primary'}" id="wallet2">${S.wallet ? 'Disconnect' : 'Connect wallet'}</button></div>
    <div class="box"><h3>Settings</h3>
      <button class="btn ghost" id="mute2">${svg(isMuted() ? ICON.mute : ICON.sound, 18)}${isMuted() ? 'Sound is off' : 'Sound is on'}</button>
      <button class="btn ghost" data-tab="book">Book of recipes</button><button class="btn ghost" data-tab="faq">Help</button></div>
  </section>`;
}

// ---------- map ----------
function mapView() {
  const p = squadPower(), r = S.raid;
  const pts = RIFTS.map(x => `${x.x},${x.y}`).join(' ');
  const nodes = RIFTS.map((x, i) => {
    const locked = p < x.minPower, active = r?.rift === x.id;
    return `<button class="node ${locked ? 'locked' : ''} ${active ? 'active' : ''} ${(openRift || r?.rift) === x.id ? 'sel' : ''}" data-rift="${x.id}" style="left:${x.x}%;top:${x.y}%;--i:${i}">
      <span class="node-art">${img(`rift-${x.id}-sm`, '', x.name)}</span>
      ${active ? `<span class="ring"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" pathLength="100"/></svg></span>` : ''}
      <span class="node-tag">${locked ? svg(ICON.lock, 12) : ''}<b>${x.name}</b><small>${locked ? `Power ${p} of ${x.minPower}` : active ? (raidAlert() ? 'Event!' : raidDone() ? 'Haul ready' : 'Raiding…') : `${x.seconds}s raid`}</small></span>
    </button>`;
  }).join('');
  const sel = openRift === '' ? null : openRift ?? r?.rift;
  const gl = bl('gate');
  return `${head('The Marches', 'Rift Map', 'Pick a rift. Your top three heroes go.')}
  <div class="gate-strip">${img(`b-gate-${stageOf(Math.max(1, gl))}-sm`, 'gs-art', '')}<div><b>Raid Gate, level ${gl}</b><small>${gl ? `Raids ${4 * gl}% faster.` : 'Build it on the Riftside.'}</small></div><button class="btn sm" id="gate-up">${building('gate') ? (Date.now() >= building('gate')!.ends ? 'Finish' : 'Building') : gl >= B_MAX ? 'Details' : 'Upgrade'}</button></div>
  ${expedHTML()}
  <section class="mapwrap ${sel ? 'with-sheet' : ''}">
    <div class="map">
      ${img('map', 'map-bg')}
      <svg class="path" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="8,84 ${pts}"/></svg>
      <div class="home" style="left:8%;top:84%">${img('forge-sm', '', 'Your forge')}<span class="node-tag"><b>Your forge</b></span></div>
      ${nodes}
    </div>
    ${sel ? riftSheet(RIFTS.find(x => x.id === sel)!) : ''}
  </section>`;
}

function riftSheet(x: Rift) {
  const r = S.raid, p = squadPower();
  const here = r?.rift === x.id;
  const ally = here && r?.ally !== undefined ? ALLY_SQUADS[r.ally] : null;
  const locked = p < x.minPower;
  const squad = top3().map(h => `<span class="ava" style="--cc:${CLASSES[h.cls].color}">${img(heroArt(h), '', h.name)}</span>`).join('')
    + (ally ? `<span class="plus">+</span>${ally.heroes.map(c => `<span class="ava ally" style="--cc:${CLASSES[c].color}">${img(heroArt({ cls: c }))}</span>`).join('')}` : '');
  return `<aside class="sheet">
    <button class="iconbtn close" id="closesheet" aria-label="Close">${svg(ICON.close, 18)}</button>
    <div class="sheet-art">${img(`rift-${x.id}`, '', x.name)}</div>
    <div class="sheet-body">
      <small class="kicker meta"><span>${x.minPower ? `Needs ${x.minPower} power` : 'Starter rift'}</span><span>${x.seconds}s raid</span></small>
      <h2>${x.name}</h2><p class="lore">${x.lore}</p>
      <div class="drops">${x.els.map(e => `<span class="drop">${matImg(e)}<small>${ELEMENTS[e].name}</small></span>`).join('')}</div>
      <p class="guardian-line">Guardian: <b>${GUARDIANS[x.id]?.name ?? 'unknown'}</b>. You fight it near the end of the raid. Chest if you win: ${S.flags[`won-${x.id}`] ? '1 in 4' : 'guaranteed the first time'}.</p>
      <div class="squadrow">${squad}<span class="sp">Squad power <b>${p}</b></span></div>
      ${ally ? `<p class="allyname">Travelling with ${ally.guild}, led by ${ally.lead}</p>` : ''}
      ${here && r ? `
        <div class="progress ${raidAlert() ? 'paused' : ''}"><div id="prog"></div></div>
        ${fightAlert() ? `<button class="btn primary big pulse" id="fight">The guardian blocks the way. Fight</button>` : evAlert() ? `<button class="btn primary big pulse" id="event">Something on the road. Decide</button>`
          : `<button class="btn primary big" id="loot" ${raidDone() ? '' : 'disabled'}>${raidDone() ? 'Collect the haul' : 'Squad on the road…'}</button>`}
        <div class="journal">${r.log.map(l => `<p>${l}</p>`).join('')}</div>`
      : `<button class="btn primary big" id="send" data-go="${x.id}" ${r || locked ? 'disabled' : ''}>${locked ? `Need squad power ${x.minPower}` : r ? 'Squad is busy' : 'Send the squad'}</button>`}
    </div></aside>`;
}

function startRaid(id: string) {
  const x = RIFTS.find(r => r.id === id)!;
  const total = Math.round(x.seconds * 1000 * (1 - 0.04 * (S.bld?.gate ?? 1)));
  // Never the same road event as one of the last three raids.
  const recent = String(S.flags.lastEv ?? '').split(',');
  const pool = ENCOUNTERS.filter(e => (e.id !== 'bell' || ['bell', 'hollow', 'crack'].includes(x.id)) && (e.id !== 'gears' || x.id !== 'rust') && !recent.includes(e.id));
  const ev = pick(pool);
  S.flags.lastEv = [ev.id, ...recent].slice(0, 3).join(',');
  S.raid = { rift: x.id, ends: Date.now() + total, total, power: squadPower(), mods: { loot: 0, gold: 0, rare: 0 },
    ev: { id: ev.id, at: 0.3 + rnd() * 0.15, done: false }, fight: { at: 0.72 + rnd() * 0.1, done: false }, log: [`The squad heads into ${x.name}: ${top3().map(h => h.name).join(', ')}.`] };
  openRift = x.id; save(); render(); buzz(30); sfx('go'); track('raid_started', { rift: x.id });
}

function tick() {
  const ct = document.getElementById('chg-t');
  if (ct) { const n = S.charges!.n; refreshCharges(); if (S.charges!.n !== n && !document.querySelector('.modal, .holdrun')) { save(); render(); } else ct.textContent = S.charges!.n >= maxCharges() ? 'Full' : fmtClock(nextCharge()); }
  document.querySelectorAll<HTMLElement>('.btag.timer').forEach(e => { const left = +e.dataset.ends! - Date.now(); if (left <= 0 && !document.querySelector('.modal')) render(); else if (e.classList.contains('cbar')) { e.querySelector('b')!.textContent = fmtTime(Math.max(0, left)); e.querySelector('i')!.style.width = `${Math.max(2, Math.min(100, 100 * (1 - left / +e.dataset.total!)))}%`; } else e.textContent = fmtTime(Math.max(0, left)); });
  if (S.exped && !S.flags.exReady && Date.now() >= S.exped.ends) { S.flags.exReady = true; render(); toast('The expedition is back. Tap the Raid Gate on the Riftside.', 'epic'); }
  const r = S.raid; if (!r || document.querySelector('.title, .tale, .holdrun')) return; // road events wait until the front door closes
  if (r.ev && !r.ev.done && r.ev.paused === undefined && 1 - (r.ends - Date.now()) / r.total >= r.ev.at) {
    r.ev.paused = Math.max(0, r.ends - Date.now()); save(); buzz([60, 40, 60]); sfx('alert');
    render();
    if (tab === 'map') showEncounter(); else toast('Your squad stopped: something on the road. Tap the Raid Gate on the Riftside.', 'warn');
    return;
  }
  if (raidAlert()) return;
  const f = r.fight;
  if (f && !f.done && f.paused === undefined && (!r.ev || r.ev.done) && 1 - (r.ends - Date.now()) / r.total >= f.at) {
    f.paused = Math.max(0, r.ends - Date.now()); save(); buzz([60, 40, 60]); sfx('alert');
    render();
    if (tab === 'map') startClash(); else toast('The rift guardian blocks the way. Tap the Raid Gate on the Riftside to fight.', 'warn');
    return;
  }
  const k = Math.max(0, Math.min(1, 1 - (r.ends - Date.now()) / r.total));
  const el = document.getElementById('prog'); if (el) el.style.width = `${k * 100}%`;
  document.querySelectorAll<SVGCircleElement>('.node.active .ring circle').forEach(c => { c.style.strokeDashoffset = String(100 - k * 100); });
  if (k >= 1 && tab === 'map' && document.querySelector('#loot[disabled]')) render();
}

function showEncounter() {
  const r = S.raid; if (!r?.ev || r.ev.done || document.querySelector('.modal')) return;
  const ev = ENCOUNTERS.find(e => e.id === r.ev!.id)!;
  const p = squadPower();
  const m = modal(`<div class="panel encounter">${img(ev.art, 'enc-art')}<div class="enc-body">
    <small class="kicker">On the road</small><h2>${ev.title}</h2><p>${ev.text}</p>
    <div class="choices">${ev.choices.map((c, i) => {
      const noHero = c.need && !squadHas(c.need), poor = c.cost && S.gold < c.cost;
      const tag = c.need ? `<em style="--cc:${CLASSES[c.need].color}" class="need">${CLASSES[c.need].name}${noHero ? ', not in squad' : ''}</em>`
        : c.power ? `<em class="risk">Risky, ${p >= c.power ? 100 : Math.round((p / c.power) * 60)}%</em>` : c.cost ? `<em>${c.cost} gold${poor ? ', not enough' : ''}</em>` : '<em>Safe</em>';
      return `<button class="choice" data-ch="${i}" style="--i:${i}" ${noHero || poor ? 'disabled' : ''}><span>${c.label}</span>${tag}</button>`;
    }).join('')}</div></div></div>`);
  m.querySelectorAll<HTMLButtonElement>('[data-ch]').forEach(b => b.onclick = () => {
    const c = ev.choices[+b.dataset.ch!];
    const win = !c.power || p >= c.power || rnd() < (p / c.power) * 0.6;
    const eff = win ? c.ok : (c.fail ?? {}); const txt = win ? c.okText : (c.failText ?? '');
    if (c.cost) S.gold -= c.cost;
    track('raid_event_choice', { event: ev.id, choice: +b.dataset.ch!, win });
    applyEffect(eff, ev.id);
    r.log.push(`<b>${ev.title}.</b> ${c.label}. ${txt}`);
    r.ends = Date.now() + Math.max(1500, (r.ev!.paused ?? 0) + (eff.time ?? 0) * r.total);
    r.ev!.done = true; delete r.ev!.paused;
    save(); buzz(25); sfx(win ? 'good' : 'bad');
    const gains = [eff.ally ? 'Allies joined' : '', eff.rare ? `+${eff.rare} rare ore` : '', eff.loot && eff.loot > 0 ? `+${eff.loot} ore` : '', eff.loot && eff.loot < 0 ? `${eff.loot} ore` : '', eff.gold ? `+${eff.gold} gold` : '', eff.scroll ? 'Recipe scroll' : '', eff.time && eff.time > 0 ? 'Slower raid' : '', eff.time && eff.time < 0 ? 'Shortcut' : '', eff.wound ? 'Wounded' : ''].filter(Boolean);
    m.querySelector('.enc-body')!.innerHTML = `<small class="kicker ${win ? '' : 'bad'}">${win ? 'And so it went' : 'It went wrong'}</small><h2>${ev.title}</h2><p>${txt}</p>
      ${gains.length ? `<div class="gains">${gains.map((g, i) => `<span style="--i:${i}">${g}</span>`).join('')}</div>` : ''}<button class="btn primary big" id="go">Continue</button>`;
    m.querySelector('#go')!.addEventListener('click', () => { closeModal(m); render(); });
  });
}

let clashing = false;
async function startClash() {
  const r = S.raid; if (!r?.fight || r.fight.done || clashing || document.querySelector('.modal')) return;
  const rift = RIFTS.find(x => x.id === r.rift)!;
  clashing = true;
  // A fight left by reloading the page counts as a retreat, so a reload never resets a losing fight.
  const res = r.fight.started ? { win: false, rounds: 0, retreat: true } : (r.fight.started = true, save(), await clash(rift, top3().map(h => ({ cls: h.cls, hid: h.hid, name: h.name, power: heroPower(h), rarity: h.rarity })),
    { modal, closeModal, img, sfx, buzz, track, rnd }));
  clashing = false;
  const g = GUARDIANS[rift.id]?.name ?? 'The guardian';
  if (!res.win && res.retreat && !res.rounds) toast('The fight was interrupted, so the squad fell back.', 'warn');
  if (res.win) { gainXp('win'); r.mods.rare += 1;
    // The first win over each guardian always leaves a chest; later wins do one time in four.
    if (!S.flags[`won-${rift.id}`] || rnd() < 0.25) { S.chests++; r.log.push('<b>A sealed chest</b> lay in its hoard. It waits in your Vault.'); setTimeout(() => toast('A chest from the guardian\'s hoard is in your Vault.', 'epic'), 400); }
    S.flags[`won-${rift.id}`] = true; r.mods.gold += 15 + rift.minPower / 5; r.mods.loot += 1; r.log.push(`<b>${g}.</b> Beaten in ${res.rounds} rounds. Its hoard is yours.`); }
  else { r.mods.loot -= 2; r.wound = true; r.log.push(`<b>${g}.</b> ${res.retreat ? 'The squad retreated' : 'The squad was beaten back'} and lost part of the haul.`); }
  r.ends = Date.now() + Math.max(1500, r.fight.paused ?? 0);
  r.fight.done = true; r.fight.win = res.win; delete r.fight.paused;
  save(); render();
}

function applyEffect(e: Effect, evId: string) {
  const r = S.raid!;
  r.mods.loot += e.loot ?? 0; r.mods.rare += e.rare ?? 0; r.mods.gold += e.gold ?? 0;
  if (e.scroll) r.mods.scroll = true;
  if (e.ally) r.ally = Math.floor(rnd() * ALLY_SQUADS.length);
  if (e.wound) r.wound = true;
  if (evId === 'squad') S.flags.squad = true;
}

function loot() {
  const r = S.raid; if (!r || Date.now() < r.ends) return;
  const rift = RIFTS.find(x => x.id === r.rift)!;
  const n = Math.max(1, 3 + Math.floor(r.power / 40) + r.mods.loot - (r.wound ? 1 : 0));
  const got: [El, Rarity][] = [];
  for (let i = 0; i < n; i++) { const rar = oreRarity(rift.boost); const el = pick(rift.els); addMat(el, rar); got.push([el, rar]); }
  for (let i = 0; i < r.mods.rare; i++) { const el = pick(rift.els); const rar: Rarity = rnd() < 0.25 ? 2 : 1; addMat(el, rar); got.push([el, rar]); }
  let scroll = '';
  if (r.mods.scroll) {
    const hidden = RECIPES.filter(x => !S.found[x.key] && !S.scrolls.includes(x.key));
    if (hidden.length) { const x = pick(hidden); S.scrolls.push(x.key); scroll = x.name; }
  }
  const gold = 10 + Math.floor(rnd() * 15) + r.mods.gold; S.gold += gold;
  const dust = 5 + Math.floor(rnd() * 6); S.dust = (S.dust ?? 0) + dust;
  const shared = r.ally !== undefined;
  gainXp('raid');
  track('raid_finished', { rift: rift.id, items: got.length, shared });
  S.flags.raid = true; S.flags.raids = +(S.flags.raids ?? 0) + 1; S.raid = null; openRift = null; save(); buzz([30, 30, 80]); sfx('loot');
  const m = modal(`<div class="panel haul"><small class="kicker">${rift.name}</small><h2>The haul${shared ? ', shared with allies' : ''}</h2>
    <div class="haul-grid">${got.map(([el, rar], i) => `<span class="htile r${rar}" style="--i:${i};--rc:${RARITY_COLOR[rar]}">${matImg(el)}<small>${ELEMENTS[el].name}</small><em>${RARITY[rar]}</em></span>`).join('')}
    <span class="htile gold" style="--i:${got.length}"><i class="coin big"></i><small>+${gold} gold</small></span><span class="htile"><i class="dust big"></i><small>+${dust} dust</small></span></div>
    ${scroll ? `<p class="epic">Recipe scroll: ${scroll}</p>` : ''}<button class="btn primary big" id="ok">Take it to the forge</button></div>`);
  m.querySelector('#ok')!.addEventListener('click', () => { closeModal(m); go('forge'); render(); });
}

// ---------- forge ----------
function forgeView() {
  const mats = Object.entries(S.mats).filter(([, n]) => n > 0).sort((a, b) => +b[0].split(':')[1] - +a[0].split(':')[1] || a[0].localeCompare(b[0]));
  const slots = [0, 1, 2, 3].map(i => {
    const c = crucible[i]; if (!c) return `<div class="slot" style="--i:${i}"><span>${i < 2 ? '+' : ''}</span></div>`;
    const [el, r] = c.split(':') as [El, string];
    return `<button class="slot full" data-rm="${i}" style="--ec:${ELEMENTS[el].color};--rc:${RARITY_COLOR[+r]}" title="Remove">${matImg(el)}</button>`;
  }).join('');
  const els = crucible.map(c => c.split(':')[0] as El);
  const match = els.length >= 2 ? RECIPES.find(r => r.key === recipeKey(els)) : undefined;
  const hint = els.length < 2 ? 'Add at least two materials from the storehouse.' : match && (S.found[match.key] || S.scrolls.includes(match.key)) ? `This makes: <b>${match.name}</b>` : 'Unknown mix. It may be a new recipe, or slag.';
  // One-tap mixes: recipes you already know (or hold a scroll for) that the storehouse can fill right now.
  const bestOf = (el: string, used: string[]) => Object.keys(S.mats).filter(m => m.startsWith(el + ':') && S.mats[m] - used.filter(u => u === m).length > 0).sort((a, b) => +b.split(':')[1] - +a.split(':')[1])[0];
  const quick = RECIPES.filter(r => S.found[r.key] || S.scrolls.includes(r.key) || (!S.items.length && r.icon === 0)).map(r => {
    const used: string[] = []; for (const el of r.key.split('+')) { const m = bestOf(el, used); if (!m) return null; used.push(m); } return { r, used };
  }).filter(Boolean) as { r: (typeof RECIPES)[number]; used: string[] }[];
  const step = crucible.length < 2 ? 1 : 2;
  return `${head('Your forge', 'The Furnace')}
  <p class="fcoach" role="status">${step === 1 ? (crucible.length ? 'Add one more ore.' : 'Tap 2 to 4 ore in the storehouse.') : 'Press Smelt, then strike when the marker is in the glow.'}</p>
  <section class="forge">
    <div class="stage">
      ${quick.length ? `<div class="quick"><small>${S.items.length ? 'Recipes you know' : 'Try this first'}</small>${quick.slice(0, 6).map(q => `<button class="qbtn" data-quick="${q.used.join(',')}">${itemImg(q.r.icon)}<span>${q.r.name}<small>${q.r.key.split('+').map(e => ELEMENTS[e as El].name).join(' + ')}</small></span></button>`).join('')}</div>` : ''}
      <div class="stage-art">${img('forge', '', 'Forge')}</div>
      <div class="slots">${slots}</div>
      <p class="mixhint">${hint}</p>
      <label class="heartopt ${S.hearts ? '' : 'dis'}"><input type="checkbox" id="heart" ${useHeart ? 'checked' : ''} ${S.hearts ? '' : 'disabled'}/>
        ${img('heart-sm', 'chip-ic')}<span>Add a Rift Heart <small>Legendary craft: quality 80+ and one Epic material</small></span></label>
      <button class="btn primary big" id="smelt" ${crucible.length >= 2 ? '' : 'disabled'}>Smelt</button>
    </div>
    <div class="side">
      <div class="box store"><h3>Storehouse</h3>
        <div class="mats">${mats.length ? mats.map(([k, n], i) => matTile(k, n - crucible.filter(c => c === k).length, i)).join('') : '<p class="muted">Empty. Send your squad into a rift.</p>'}</div></div>
      <div class="box forged"><h3>Forged <span>${S.items.length}</span></h3>
        <div class="items">${S.items.length ? S.items.slice().reverse().map(itemTile).join('') : '<p class="muted">Nothing yet. The first strike is yours.</p>'}</div></div>
    </div>
  </section>`;
}

function matTile(k: string, n: number, i: number) {
  const [el, r] = k.split(':') as [El, string];
  return `<button class="mtile r${r}" data-mat="${k}" ${n <= 0 ? 'disabled' : ''} style="--rc:${RARITY_COLOR[+r]};--i:${i}" title="${RARITY[+r]} ${ELEMENTS[el].name.toLowerCase()}">
    ${matImg(el)}<b>×${n}</b><small>${+r ? `${RARITY[+r]} ` : ''}${ELEMENTS[el].name}</small><i class="pip"></i></button>`;
}

function itemTile(i: Item) {
  return `<div class="itile r${i.rarity}" style="--rc:${RARITY_COLOR[i.rarity]}">${itemImg(i.icon)}
    <div><b>${i.name}${i.serial ? ` <em>#${i.serial}</em>` : ''}</b><small class="meta"><span>${RARITY[i.rarity]} ${i.slot}</span><span>Quality ${i.quality}</span><span>+${i.power} power</span></small></div></div>`;
}

function smeltGame(): Promise<number> {
  return new Promise(resolve => {
    const zone = (18 + rnd() * 12) * (1 + 0.03 * (S.bld?.furnace ?? 1)), zoneStart = 10 + rnd() * (80 - zone);
    const speed = 0.9 + rnd() * 0.6;
    const m = modal(`<div class="panel smelt"><small class="kicker">Smelting</small><h2>Strike in the heat zone</h2>
      <div class="bar"><div class="zone" style="left:${zoneStart}%;width:${zone}%"></div><div class="needle"></div></div>
      <div class="hits"><i></i><i></i><i></i></div><button class="btn primary big" id="hit">Strike <small>space / tap</small></button></div>`);
    const needle = m.querySelector<HTMLDivElement>('.needle')!;
    const hits: number[] = []; const t0 = performance.now(); let pos = 0, raf = 0;
    const loop = (t: number) => { pos = 50 + 50 * Math.sin((t - t0) / 1000 * Math.PI * speed); needle.style.left = pos + '%'; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const hit = () => {
      if (hits.length >= 3) return;
      const c = zoneStart + zone / 2, d = Math.abs(pos - c);
      const score = d <= zone / 2 ? 100 - (d / (zone / 2)) * 25 : Math.max(0, 75 - (d - zone / 2) * 3);
      hits.push(Math.round(score)); track('forge_strike', { result: score >= 80 ? 'good' : score >= 50 ? 'mid' : 'bad' }); buzz(score >= 80 ? [20, 30, 40] : 30); sfx(score >= 80 ? 'hitGood' : 'hit');
      const dot = m.querySelectorAll('.hits i')[hits.length - 1] as HTMLElement;
      dot.textContent = String(Math.round(score)); dot.className = score >= 80 ? 'good' : score >= 50 ? 'mid' : 'bad';
      spark(m.querySelector('.bar') as HTMLElement, pos, score);
      const pnl = m.querySelector('.panel') as HTMLElement; pnl.classList.remove('shake'); void pnl.offsetWidth; pnl.classList.add('shake');
      if (hits.length === 3) {
        cancelAnimationFrame(raf); window.removeEventListener('keydown', key);
        setTimeout(() => { closeModal(m); resolve(Math.round(hits.reduce((a, b) => a + b) / 3)); }, 550);
      }
    };
    const key = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); hit(); } };
    m.querySelector('#hit')!.addEventListener('pointerdown', e => { e.preventDefault(); hit(); });
    window.addEventListener('keydown', key);
  });
}

let busy = false;
async function smelt() {
  if (busy || crucible.length < 2) return;
  busy = true;
  try { await smeltInner(); } finally { busy = false; }
}
async function smeltInner() {
  const els = crucible.map(k => k.split(':')[0] as El);
  const rars: number[] = crucible.map(k => +k.split(':')[1]);
  track('forge_started', { materials: crucible.length, heart: useHeart });
  const quality = await smeltGame();
  crucible.forEach(k => { S.mats[k]--; });
  const rec = RECIPES.find(r => r.key === recipeKey(els));
  const used = [...crucible]; crucible = [];
  if (!rec) {
    const [el, r] = pick(used).split(':');
    addMat(el as El, +r as Rarity); S.gold += 5;
    const placed = [...new Set(els)];
    const near = RECIPES.filter(r => !S.found[r.key]).map(r => placed.filter(e => r.key.split('+').includes(e)).length).sort((a, b) => b - a)[0] ?? 0;
    sfx('bad'); useHeart = false; save(); render();
    toast(`Slag. The metal would not fuse; one piece was recovered. ${near >= 2 ? `The furnace hums: ${near} of these elements belong together in a recipe nobody has forged yet.` : 'None of these pairs belong together. Try other elements.'}`, 'warn');
    return;
  }
  let rarity = Math.min(2, Math.floor((rars.reduce((a, b) => a + b, 0) / rars.length) + (quality >= 90 ? 0.5 : 0))) as Rarity;
  let serial: number | undefined;
  if (useHeart && S.hearts > 0) {
    if (quality >= 80 && Math.max(...rars) >= 2) { S.hearts--; rarity = 3; serial = ++S.legendSerial; }
    else toast('The Heart rejected the metal: quality 80+ and one Epic material needed. The Heart is kept.', 'warn');
  }
  const power = Math.round(rec.base * (1 + rarity * 0.6) * (0.5 + quality / 100));
  const uniq = [...new Set(els)];
  const props = uniq.map(e => `${ELEMENTS[e].prop} +${Math.round(power / uniq.length / 2) + rarity}`);
  const first = !S.found[rec.key];
  gainXp(first ? 'recipe' : 'forge');
  if (first) { S.found[rec.key] = { by: playerName(), at: Date.now() }; track('recipe_discovered', { recipe: rec.key, rarity }); }
  S.items.push({ id: uidGen(), name: rec.name, slot: rec.slot, rarity, quality, power, props, by: playerName(), serial, icon: rec.icon });
  useHeart = false; save(); render(); sfx(serial || first ? 'epic' : 'good');
  const m = modal(`<div class="panel reveal r${rarity}" style="--rc:${RARITY_COLOR[rarity]}"><div class="rays"></div>
    <small class="kicker">${serial ? `Legendary #${serial}` : first ? 'New recipe discovered' : 'Forged'}</small>
    <div class="reveal-item">${itemImg(rec.icon)}</div><h2>${rec.name}</h2>
    <p class="rmeta meta"><span><b style="color:${RARITY_COLOR[rarity]}">${RARITY[rarity]}</b> ${rec.slot}</span><span>Quality ${quality}</span><span>+${power} power</span></p>
    <div class="gains">${props.map((p, i) => `<span style="--i:${i}">${p}</span>`).join('')}</div>
    ${first ? `<p class="muted">Your name is now in the Book of Recipes as its discoverer.</p>` : ''}
    <div class="row2"><button class="btn ghost" id="stay">Keep forging</button><button class="btn primary" id="ok">Equip in Heroes</button></div></div>`);
  if (serial || first) fx.then(f => f.burst(m.querySelector('.reveal') as HTMLElement, serial ? 0xffd166 : 0x4fd6c8)).catch(() => {});
  m.querySelector('#ok')!.addEventListener('click', () => { closeModal(m); go('squad'); });
  m.querySelector('#stay')!.addEventListener('click', () => closeModal(m));
}

// ---------- chests ----------
function chestsView() {
  const poolLeft = S.pool.reduce((a, b) => a + b, 0);
  return `${head('Guild vault', 'Chests', 'Tap a chest to open it.')}
  <section class="chests">
    <div class="vault">
      <div id="chestart" class="chest-stage"><div class="plinth"></div>${img('chest', 'chest-img', 'Chest')}<div class="burst"></div></div>
      <div class="counts"><span class="chip lg">Chests <b>${S.chests}</b></span><span class="chip lg" title="Guild keys are earned in play and bound to you">${img('key-sm', 'chip-ic')}Guild keys <b>${S.bkeys ?? 0}</b></span><span class="chip lg" title="Bought keys can be traded at launch">${img('key-sm', 'chip-ic')}Bought keys <b>${S.keys}</b></span></div>
      ${!(S.chests && S.bkeys) && !S.keys ? `<button class="btn primary big" disabled>${!S.chests ? 'No chest yet' : 'You need a key'}</button>` : `<div class="openrow">
        ${S.bkeys && S.chests ? '<button class="btn primary big" id="open">Open with a Guild key<small>Common to Rare</small></button>' : ''}
        ${S.keys && S.pool.some(n => n > 0) ? '<button class="btn primary big" id="open-paid">Open a bought chest<small>Fixed pool, up to Legendary</small></button>' : ''}</div>`}
      ${S.flags.freeKey ? '' : '<button class="btn ghost" id="freekey">Take one free tester key</button>'}
      <p class="muted vault-how">A Guild key opens a Guild chest: Common ${GUILD_ODDS[0]}%, Uncommon ${GUILD_ODDS[1]}%, Rare ${GUILD_ODDS[2]}%. Mythic and Legendary only come with bought keys.</p>
      ${S.betaChest ? '' : S.items.length ? `<button class="btn ghost" id="claim">Claim your beta tester chest</button>`
        : `<p class="muted">The Guild gives a chest only to those who have stood at a forge. Forge your first item to claim one.</p>`}
    </div>
    <div class="side">
      <div class="box"><h3>Keys</h3>
        <p class="muted">At launch: 1 SOL each, up to ${KEY_LIMIT_PER_WALLET} per wallet, ${TOTAL_KEYS.toLocaleString('en')} in total. A bought key comes with its own chest and draws from the fixed pool below, the one place Mythic and Legendary heroes come from. Bought keys can be traded. No resale value is promised.</p>
        <button class="btn ${keyCount() ? 'ghost' : 'primary'}" data-tab="market">Get a key in the Market</button>
        <div class="meter"><div style="width:${S.keysBought / KEY_LIMIT_PER_WALLET * 100}%"></div></div>
        <small class="muted">You bought ${S.keysBought} of ${KEY_LIMIT_PER_WALLET}. Today this cap is counted in this browser; at launch the mint enforces it per wallet. Keys left at launch: ${TOTAL_KEYS.toLocaleString('en')}.</small></div>
      <div class="box"><h3>Fixed hero pool <span>Bought keys only</span></h3>
        <div class="pool">${HERO_POOL.map((n, i) => `<div class="prow" style="--rc:${TIER_COLOR[i]}"><b>${TIER[i]}</b><span class="pbar"><i style="width:${S.pool[i] / n * 100}%"></i></span><small>${S.pool[i].toLocaleString('en')} / ${n.toLocaleString('en')}</small><em>${poolLeft ? (S.pool[i] / poolLeft * 100).toFixed(2) : 0}%</em></div>`).join('')}</div>
        <p class="muted">Only 30 Legendary heroes will ever exist, and only chests give Mythic and Legendary heroes. Recipe scroll: ${CHEST_ODDS.recipeScroll}% per chest. The live game draws with on-chain VRF.</p>
        <details class="odds"><summary>Odds for each hero</summary>${oddsTable()}</details></div>
      <div class="box own"><h3>What you own</h3>
        <p><b>Today, on devnet.</b> Buying a key is a real transaction your wallet signs: 0.01 devnet SOL goes to the Solana incinerator, so nobody receives it. Heroes, items, the pool counts and the Book live in this browser.</p>
        <p><b>At launch, planned.</b> Keys and heroes become on-chain assets in your wallet, chests are drawn with on-chain randomness, and first forgers are written on-chain. Mint addresses, the standard and the use of funds are published before any sale.</p></div>
    </div>
  </section>`;
}

// How many of each hero, at each tier, the 10,000 chests hold on average: tier pool times the hero's share of the roster weights.
function oddsTable() {
  const w = HEROES.map(d => [6, 3, 2, 1][d.rarity]), sum = w.reduce((a, b) => a + b, 0);
  const f = (n: number) => { const p = n / 100; return p >= 1 ? p.toFixed(1) + '%' : p >= 0.01 ? p.toFixed(2) + '%' : p.toFixed(3) + '%'; };
  return `<p class="muted">Chance per bought-key chest of each hero at each tier.</p><div class="otable" role="table"><div class="orow oh" role="row"><span role="columnheader">Hero</span>${TIER.map((t, i) => `<span role="columnheader" style="color:${TIER_COLOR[i]}">${t}</span>`).join('')}</div>
    ${HEROES.map((d, j) => `<div class="orow" role="row"><span role="cell">${d.name.split(',')[0]}</span>${HERO_POOL.map(n => `<span role="cell">${f(n * w[j] / sum)}</span>`).join('')}</div>`).join('')}</div>`;
}

async function openChest(paid = false) {
  if (busy) return;
  busy = true;
  try { await openChestInner(paid); } finally { busy = false; }
}
async function openChestInner(paid = false) {
  // A bought key comes with its own chest; a Guild key opens a chest won from a guardian.
  if (paid ? !S.keys : !S.chests || !S.bkeys) return;
  if (paid) S.keys--; else { S.chests--; S.bkeys!--; }
  let rar: Tier = 0, serial: number | undefined;
  if (paid) {
    // Bought key: the fixed public pool. Each hero taken from it gets its serial within its tier.
    const total = S.pool.reduce((a, b) => a + b, 0);
    let x = rnd() * total;
    for (let i = 4; i >= 0; i--) { if (x < S.pool[i]) { rar = i as Tier; break; } x -= S.pool[i]; }
    S.pool[rar] = Math.max(0, S.pool[rar] - 1); serial = HERO_POOL[rar] - S.pool[rar];
  } else {
    let x = rnd() * 100; rar = 0;
    for (let i = 0; i < GUILD_ODDS.length; i++) { if (x < GUILD_ODDS[i]) { rar = i as Tier; break; } x -= GUILD_ODDS[i]; }
  }
  gainXp('chest');
  track('chest_opened', { rarity: rar, key_type: paid ? 'bought' : 'guild' });
  const stage = document.getElementById('chestart')!;
  stage.classList.add('opening'); buzz([40, 60, 40, 60, 120]); sfx('chest');
  setTimeout(() => fx.then(m => m.burst(stage, [0xaab3c2, 0x4fc27a, 0x3f9cff, 0xa764ff, 0xf0b43c][rar])).catch(() => {}), 700);
  await new Promise(r => setTimeout(r, 1700));
  S.hearts++; S.flags.chest = true;
  // The common seven turn up most, the three oldest legends least: weights 6 / 3 / 2 / 1 by roster group.
  const def = (() => { const w = HEROES.map(d => [6, 3, 2, 1][d.rarity]); let y = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < HEROES.length; i++) { if (y < w[i]) return HEROES[i]; y -= w[i]; } return HEROES[0]; })();
  const cls = def.cls;
  const hero: Hero = { id: uidGen(), hid: def.id, cls, name: def.name, rarity: rar, base: 10 + rar * 6 + def.rarity * 2 + Math.floor(rnd() * 4), src: paid ? 'pool' : 'guild', serial };
  S.heroes.push(hero); milestones();
  const mats: [El, Rarity][] = [];
  for (let i = 0; i < 3; i++) { const el = pick(Object.keys(ELEMENTS) as El[]); const r: Rarity = rnd() < 0.1 ? 2 : 1; addMat(el, r); mats.push([el, r]); }
  let scroll = '';
  if (rnd() * 100 < CHEST_ODDS.recipeScroll) {
    const hidden = RECIPES.filter(r => !S.found[r.key] && !S.scrolls.includes(r.key));
    if (hidden.length) { const r = pick(hidden); S.scrolls.push(r.key); scroll = r.name; }
  }
  save(); sfx(rar >= 3 ? 'epic' : 'good');
  const m = modal(`<div class="panel reveal t${hero.rarity}" style="--rc:${TIER_COLOR[rar]}"><div class="rays"></div>
    <small class="kicker">${TIER[hero.rarity]} ${def.name.split(',')[0]}${serial ? `, ${serial.toLocaleString('en')} of ${HERO_POOL[rar].toLocaleString('en')}` : ', Guild chest'}</small>
    <div class="revealrow"><div class="flip">${cardHTML(hero, hero.base, 'big')}</div>
    <div class="loot"><p class="bio">${def.line}</p>
      <div class="haul-grid sm"><span class="htile" style="--i:0">${img('heart-sm', 'mimg')}<small>Rift Heart</small></span>
      ${mats.map(([el, r], i) => `<span class="htile r${r}" style="--i:${i + 1};--rc:${RARITY_COLOR[r]}">${matImg(el)}<small>${ELEMENTS[el].name}</small><em>${RARITY[r]}</em></span>`).join('')}</div>
      ${scroll ? `<p class="epic">Recipe scroll: ${scroll}</p>` : ''}</div></div>
    <button class="btn primary big" id="ok">Add to squad</button></div>`);
  m.querySelector('#ok')!.addEventListener('click', () => { closeModal(m); render(); });
}

// ---------- squad ----------
// Collection milestones: distinct heroes found pay out once each.
const MILESTONES: [number, string, () => void][] = [
  [5, 'a Guild key', () => { S.bkeys = (S.bkeys ?? 0) + 1; }],
  [10, 'a Guild key and 200 gold', () => { S.bkeys = (S.bkeys ?? 0) + 1; S.gold += 200; }],
  [15, 'two Guild keys', () => { S.bkeys = (S.bkeys ?? 0) + 2; }],
  [20, '500 gold and the title Keeper of the Twenty', () => { S.gold += 500; S.flags.keeper = true; }],
  [30, 'two Guild keys and 800 gold', () => { S.bkeys = (S.bkeys ?? 0) + 2; S.gold += 800; }],
  [40, '1,500 gold and the title Keeper of the Forty', () => { S.gold += 1500; S.flags.keeper40 = true; }],
];
const found = () => new Set(S.heroes.filter(h => h.src !== 'market').map(h => h.hid)).size; // heroes bought for gold do not count
function milestones() {
  for (const [n, what, pay] of MILESTONES) {
    if (found() < n || S.flags[`ms-${n}`]) continue;
    S.flags[`ms-${n}`] = true; pay(); track('collection_milestone', { heroes: n });
    setTimeout(() => toast(`${n} heroes found: ${what}.`, 'epic'), 2400); save();
  }
}

// Expedition: heroes outside the raid squad go out for four hours and come back with ore and gold.
const EXPED_MS = 4 * 3600_000;
const bench = () => { const t = new Set(top3().map(h => h.id)); return S.heroes.filter(h => !t.has(h.id) && !listed(h.id) && !onExped(h.id)); };
function expedHTML() {
  const e = S.exped;
  if (e) {
    const left = e.ends - Date.now();
    return `<div class="box exped"><div><h3>Expedition</h3><p class="muted">${e.heroes.length} ${e.heroes.length === 1 ? 'hero is' : 'heroes are'} out in the far rifts, power ${e.power}.</p></div>
      ${left > 0 ? `<span class="ex-time">Back in ${Math.floor(left / 3600_000)} h ${Math.floor(left % 3600_000 / 60_000)} min</span>` : '<button class="btn primary" id="exped-take">Collect the expedition</button>'}</div>`;
  }
  const b = bench(), p = b.reduce((a, h) => a + heroPower(h), 0);
  return `<div class="box exped"><div><h3>Expedition</h3><p class="muted">${b.length ? `Send the ${b.length} ${b.length === 1 ? 'hero' : 'heroes'} outside your raid squad away for 4 hours. They bring back about ${4 + Math.floor(p / 15)} pieces of ore and ${40 + p} gold while you are gone.` : 'Heroes outside your raid squad can go on a 4 hour expedition. Find a fourth hero in a chest.'}</p></div>
    <button class="btn ${b.length ? 'primary' : 'ghost'}" id="exped-go" ${b.length ? '' : 'disabled'}>Send for 4 hours</button></div>`;
}
function startExped() {
  const b = bench(); if (!b.length || S.exped) return;
  S.flags.exReady = false; S.exped = { ends: Date.now() + EXPED_MS, heroes: b.map(h => h.id), power: b.reduce((a, h) => a + heroPower(h), 0) };
  track('expedition_started', { heroes: b.length }); save(); sfx('good'); render(); toast('The expedition sets out. Come back in 4 hours.');
}
function takeExped() {
  const e = S.exped; if (!e || Date.now() < e.ends) return;
  const open = RIFTS.filter(x => squadPower() >= x.minPower), els = [...new Set(open.flatMap(x => x.els))];
  const got: [El, Rarity][] = [];
  for (let i = 0; i < 4 + Math.floor(e.power / 15); i++) { const el = pick(els); const r = oreRarity(0.02); addMat(el, r); got.push([el, r]); }
  const gold = 40 + e.power; S.gold += gold; S.exped = undefined; S.flags.exReady = false;
  track('expedition_finished', { items: got.length }); save(); sfx('loot');
  const m = modal(`<div class="panel haul"><small class="kicker">Expedition</small><h2>Back from the far rifts</h2>
    <div class="haul-grid">${got.map(([el, rar], i) => `<span class="htile r${rar}" style="--i:${i};--rc:${RARITY_COLOR[rar]}">${matImg(el)}<small>${ELEMENTS[el].name}</small><em>${RARITY[rar]}</em></span>`).join('')}
    <span class="htile gold" style="--i:${got.length}"><i class="coin big"></i><small>+${gold} gold</small></span></div><button class="btn primary big" id="ok">Take it to the forge</button></div>`);
  m.querySelector('#ok')!.addEventListener('click', () => { closeModal(m); go('forge'); render(); });
}

// Gear: the best free item for each slot goes to the strongest heroes first.
function autoEquip() {
  for (const h of top3()) for (const slot of SLOTS) {
    const cur = S.items.find(i => i.id === h.gear?.[slot]);
    const best = S.items.filter(i => i.slot === slot && !worn(i.id) && !listed(i.id)).sort((a, b) => b.power - a.power)[0];
    if (best && (!cur || best.power > cur.power)) (h.gear ??= {})[slot] = best.id;
  }
  save(); sfx('equip'); render(); toast('Your raid squad wears the best gear you have.');
}
function gearPicker(hid: string, slot: string) {
  const h = S.heroes.find(x => x.id === hid); if (!h || onExped(h.id)) return;
  const cur = h.gear?.[slot];
  const free = S.items.filter(x => x.slot === slot && (!worn(x.id) || x.id === cur) && !listed(x.id)).sort((a, b) => b.power - a.power);
  const m = modal(`<div class="panel picker"><small class="kicker">${h.name}</small><h2>${slot[0].toUpperCase() + slot.slice(1)}</h2>
    <div class="pick-list">${free.map(x => `<button class="pick ${x.id === cur ? 'on' : ''}" data-pick="${x.id}" style="--rc:${RARITY_COLOR[x.rarity]}">${itemImg(x.icon, 'eq-ic')}<span><b>${x.name}${x.serial ? ' #' + x.serial : ''}</b><small>+${x.power} power, ${RARITY[x.rarity]}</small></span></button>`).join('') || `<p class="muted">No free ${slot} yet. Forge one: the Book shows which mixes make a ${slot}.</p>`}
    ${cur ? '<button class="pick none" data-pick="">Take it off</button>' : ''}</div><button class="btn ghost" id="ok">Close</button></div>`);
  m.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.onclick = () => {
    h.gear ??= {}; if (b.dataset.pick) h.gear[slot] = b.dataset.pick; else delete h.gear[slot];
    closeModal(m); save(); sfx('equip'); render();
  });
  m.querySelector('#ok')!.addEventListener('click', () => closeModal(m));
}
function fuse(keepId: string) {
  const keep = S.heroes.find(h => h.id === keepId); if (!keep || onExped(keep.id)) return;
  const t = new Set(top3().map(h => h.id));
  const dup = S.heroes.filter(h => h.hid === keep.hid && h.id !== keep.id && !t.has(h.id) && !listed(h.id) && !onExped(h.id) && h.rarity <= keep.rarity && !(h.rarity >= 3 && h.serial)).sort((a, b) => a.rarity - b.rarity || a.base - b.base)[0];
  if (!dup) return;
  S.heroes = S.heroes.filter(h => h.id !== dup.id); keep.base += 3 + dup.rarity * 2;
  track('hero_fused', { tier: dup.rarity }); save(); sfx('good'); render(); toast(`${keep.name} took in a copy: +${3 + dup.rarity * 2} power.`, 'epic');
}

function superHTML(h: Hero) {
  const p = powerOf(h);
  return `<div class="super"><span class="sp-ic" aria-hidden="true">${svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', 20)}</span><div><b>${p.name}</b><p>${p.text}</p><small><span>Every ${Math.max(3, p.cd - h.rarity)} s</span><span>${p.passive}</span></small></div></div>`;
}
function levelHTML(h: Hero) {
  const l = h.lvl ?? 1, cap = lvlCap(), c = lvlCost(h), ok = S.gold >= c.gold && (S.dust ?? 0) >= c.dust;
  return `<div class="lvrow"><span class="lv">Level <b>${l}</b><small>of ${cap}</small></span>
    ${l >= cap ? `<button class="btn sm ghost" data-b="hall">${S.bld?.hall ? 'Upgrade the Hall for more' : 'Build the Hall of Oaths'}</button>` : `<button class="btn sm ${ok ? 'teal' : ''}" data-train="${h.id}" ${ok ? '' : 'disabled'}>Level up <small><i class="coin"></i>${c.gold} <i class="dust"></i>${c.dust}</small></button>`}
    <button class="btn sm ghost" data-run="${h.id}" ${onExped(h.id) ? 'disabled' : ''}>Rift</button></div>`;
}
function squadView() {
  const t3 = new Set(top3().map(h => h.id));
  const nextMs = MILESTONES.find(([n]) => found() < n);
  return `${head('Your people', 'Heroes', 'Level up and gear your hero.')}${S.items.length ? '<div class="sq-tools"><button class="btn ghost sm" id="autoeq">Equip the best gear on the raid squad</button></div>' : ''}
  <section class="squad">${S.heroes.slice().sort((a, b) => heroPower(b) - heroPower(a)).map((h, i) => {
    const gearSel = SLOTS.map(slot => {
      const it = S.items.find(x => x.id === h.gear?.[slot]);
      const free = S.items.filter(x => x.slot === slot && (!worn(x.id) || x.id === it?.id) && !listed(x.id));
      return `<button ${onExped(h.id) ? 'disabled' : ''} class="gslot ${it ? 'on' : ''} ${!it && free.length ? 'can' : ''}" data-gear="${h.id}:${slot}" aria-label="${slot} for ${h.name}: ${it ? it.name : 'empty'}">${it ? itemImg(it.icon, 'eq-ic') : `<span class="eq-empty">${free.length ? '+' : ''}</span>`}<span><small>${slot[0].toUpperCase() + slot.slice(1)}</small><b>${it ? `+${it.power}` : free.length ? `${free.length} free` : 'None'}</b></span></button>`;
    }).join('');
    return `<div class="herobox ${t3.has(h.id) ? 'active' : ''}" style="--i:${i}">${heroModel(h) ? cardHTML(h, heroPower(h)).replace(/<\/div>\s*$/, `<button class="h3d-btn" data-h3d="${h.id}" aria-label="View ${h.name} in 3D">3D</button></div>`) : cardHTML(h, heroPower(h))}
      ${t3.has(h.id) ? '<span class="sq-badge">Raid squad</span>' : ''}
      ${superHTML(h)}
      ${levelHTML(h)}
      <div class="gear">${gearSel}</div>
      ${!onExped(h.id) && S.heroes.some(o => o.hid === h.hid && o.id !== h.id && !t3.has(o.id) && !listed(o.id) && !onExped(o.id) && o.rarity <= h.rarity && !(o.rarity >= 3 && o.serial)) && (t3.has(h.id) || S.heroes.filter(o => o.hid === h.hid).sort((a, b) => b.rarity - a.rarity || b.base - a.base)[0].id === h.id) ? `<button class="btn sm ghost" data-fuse="${h.id}">Fuse a duplicate copy</button>` : ''}
      ${onExped(h.id) ? '<span class="badge exb">On expedition</span>' : ''}</div>`;
  }).join('')}</section>
  <section class="box dossier"><h3>Guild roster <span>${found()}/${HEROES.length} found</span></h3>
    <div class="meter"><div style="width:${found() / HEROES.length * 100}%"></div></div>
    <p class="dos-note">${nextMs ? `Find ${nextMs[0]} different heroes for ${nextMs[1]}. ` : 'All forty found. '}Forty heroes answer the forge. Any of them can come out of a chest at any tier, from Common to Legendary. Each card shows your best copy.</p>
    <ul class="roster">${HEROES.map(d => {
      const mine = S.heroes.filter(h => h.hid === d.id), have = mine.length > 0;
      const best = have ? Math.max(...mine.map(h => h.rarity)) as Tier : 0;
      return `<li class="ros t${best} ${have ? '' : 'locked'}" style="--cc:${CLASSES[d.cls].color};--tc:${TIER_COLOR[best]}"><span class="ros-bg">${img(`c-${d.id}-sm`, 'ros-art', have ? d.name : '')}</span>
        <b>${have ? d.name : 'Not found yet'}</b><small>${CLASSES[d.cls].name}${have ? `, best: <em>${TIER[best]}</em>` : ''}</small>${have ? `<p>${d.line}</p>` : ''}</li>`;
    }).join('')}</ul></section>`;
}

// ---------- book ----------
function bookView() {
  return `${head('Guild record', `Book of Recipes <span class="count">${Object.keys(S.found).length}/${RECIPES.length}</span>`)}
  <section class="recipes">${RECIPES.map((r, i) => {
    const f = S.found[r.key], sc = S.scrolls.includes(r.key);
    const els = r.key.split('+') as El[];
    return `<div class="recipe ${f ? 'found' : sc ? 'scroll' : 'locked'}" style="--i:${i}">
      <div class="rec-ic">${itemImg(r.icon)}</div>
      <b>${f || sc ? r.name : 'Unknown recipe'}</b>
      <div class="rel">${f || sc ? els.map(e => matImg(e)).join('') : els.map(() => '<span class="q">?</span>').join('')}</div>
      <small>${f ? `Discovered by ${f.by}` : sc ? 'Revealed by a scroll' : `${els.length} materials`}</small></div>`;
  }).join('')}</section>`;
}

// ---------- story ----------
function storyView() {
  S.flags.readCh = S.seenCh.length; save();
  return `${head('The Marches', 'Story')}
  <section class="story">${CHAPTERS.map((c, i) => {
    const open = chapterOpen(c.id);
    return `<article class="chapter ${open ? '' : 'locked'}" style="--i:${i}">
      <small class="kicker">Chapter ${i + 1}</small><h2>${c.title}</h2>
      ${open ? c.text.map(p => `<p>${p}</p>`).join('') : `<p class="muted">${svg(ICON.lock, 14)} Locked: ${c.unlock}.</p>`}</article>`;
  }).join('')}</section>`;
}

// ---------- FAQ ----------
function faqView() {
  return `${head('Help', 'Questions')}<section class="faq">${FAQ.map(([q, a], i) => `<details style="--i:${i}"><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`;
}

// ---------- modal / intro ----------
// Modals are real dialogs: the page behind is inert, focus moves inside and comes back on close.
// This also stops a second Enter on the button behind from starting the same action twice.
function modal(html: string) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = html;
  m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  const prev = document.activeElement as HTMLElement | null;
  (m as HTMLElement & { _prev?: HTMLElement | null })._prev = prev;
  app.inert = true; document.body.appendChild(m); bindArt(m);
  requestAnimationFrame(() => (m.querySelector<HTMLElement>('button:not(:disabled)') ?? m).focus());
  return m;
}
function closeModal(m: HTMLElement) {
  dropStages(m);
  m.classList.add('closing');
  setTimeout(() => {
    m.remove();
    if (!document.querySelector('.modal, .title, .tale, .holdrun')) { app.inert = false; const pv = (m as HTMLElement & { _prev?: HTMLElement | null })._prev; (pv?.isConnected ? pv : pv?.dataset.b ? app.querySelector<HTMLElement>(`[data-b="${pv.dataset.b}"]`) : null)?.focus?.(); }
  }, 220);
}

// The title screen opens every new session: full-bleed key art, the wordmark, one button, then the seven trades.
// First-time players then see the three-picture story before the map.
const TALE: { art: string; text: string }[] = [
  { art: 'story-1', text: 'Seven years ago the sky over the Marches split like river ice. No thunder. Just cold teal light, and the sound of iron falling.' },
  { art: 'story-2', text: 'What fell was rift ore. It never rusts, and it remembers who forged it. Other things came through after it, and they still guard the rifts.' },
  { art: 'story-3', text: 'So the towns send squads into the rifts and keep their forges burning all night. Yours is lit. Raid a rift, forge what you bring back, and equip your squad to go farther.' },
];
function shell(cls: string, html: string, label: string) {
  const el = document.createElement('div'); el.className = cls; el.innerHTML = html;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label);
  app.inert = true; document.body.appendChild(el); bindArt(el);
  return el;
}
function leave(el: HTMLElement) {
  el.classList.add('closing');
  setTimeout(() => {
    el.remove();
    if (document.querySelector('.modal, .title, .tale')) return;
    app.inert = false; app.querySelector<HTMLElement>('.rail .on, .bottombar .on')?.focus({ preventScroll: true });
  }, 400);
}
function intro() {
  try { if (sessionStorage.getItem('rf-title')) { if (!S.intro) tale(); return; } sessionStorage.setItem('rf-title', '1'); } catch { /* no session storage */ }
  const back = S.intro;
  const cls = Object.keys(CLASSES) as HeroClass[];
  const t = shell('title', `
    <section class="t-hero">
      <picture class="t-art"><source media="(max-aspect-ratio: 4/5)" srcset="${ART('key-tall')}">${img('key-wide', '', 'Seven heroes on a ridge, facing a giant rift in the night sky')}</picture>
      <div class="t-copy">
        <h1 class="t-word" aria-label="Riftforge">Rift<span>forge</span></h1>
        <p>The sky cracked open over the Marches. What falls through is worth forging, if your squad comes back.</p>
        <div class="t-cta"><button class="btn primary big" id="t-go">${back ? 'Return to the forge' : 'Play'}</button>
        ${back ? '<button class="t-link" id="t-tale">Watch the story</button>' : ''}</div>
      </div>
      <a class="t-more" href="#t-guild">Meet the guild</a>
    </section>
    <section class="t-guild" id="t-guild" aria-labelledby="t-gh">
      <h2 id="t-gh">Seven trades, one squad</h2>
      <p class="t-sub">Every hero comes from a chest. The three strongest go on each raid, and some roads only open for the right trade.</p>
      <ul class="t-line">${cls.map(c => `<li style="--cc:${CLASSES[c].color}"><span class="t-arch">${img(heroCut({ cls: c }, false), '', '')}</span><b>${CLASSES[c].name}</b><small>${CLASSES[c].skill}</small></li>`).join('')}</ul>
      <button class="btn primary big" id="t-go2">${back ? 'Return to the forge' : 'Play'}</button>
    </section>`, 'Riftforge');
  requestAnimationFrame(() => t.querySelector<HTMLElement>('#t-go')?.focus({ preventScroll: true }));
  let started = false;
  const go = () => { if (started) return; started = true; sfx('go'); leave(t); if (!back) tale(); };
  t.querySelector('#t-go')!.addEventListener('click', go);
  t.querySelector('#t-go2')!.addEventListener('click', go);
  t.querySelector('#t-tale')?.addEventListener('click', () => { if (started) return; started = true; leave(t); tale(); });
  t.querySelector<HTMLAnchorElement>('.t-more')!.onclick = e => { e.preventDefault(); t.querySelector('#t-guild')!.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
}
function tale() {
  let i = 0;
  const el = shell('tale', `${TALE.map((p, k) => `<figure class="tale-p ${k ? '' : 'on'}" aria-hidden="${k ? 'true' : 'false'}">${img(p.art, '', '')}</figure>`).join('')}
    <div class="tale-cap"><p id="tale-txt" aria-live="polite">${TALE[0].text}</p>
      <div class="tale-nav"><span class="tale-dots">${TALE.map((_, k) => `<i class="${k ? '' : 'on'}"></i>`).join('')}</span>
      <button class="t-link" id="tale-skip">Skip</button><button class="btn primary" id="tale-next">Next</button></div></div>`, 'The story');
  const next = el.querySelector<HTMLButtonElement>('#tale-next')!;
  requestAnimationFrame(() => next.focus());
  let over = false;
  const done = () => { if (over) return; over = true; S.intro = true; save(); leave(el); sfx('go'); };
  next.onclick = () => {
    if (i === TALE.length - 1) { done(); return; }
    i++; sfx('tap');
    el.querySelectorAll('.tale-p').forEach((f, k) => { f.classList.toggle('on', k === i); f.setAttribute('aria-hidden', String(k !== i)); });
    el.querySelectorAll('.tale-dots i').forEach((d, k) => d.classList.toggle('on', k <= i));
    el.querySelector('#tale-txt')!.textContent = TALE[i].text;
    if (i === TALE.length - 1) next.textContent = 'Light the forge';
  };
  el.querySelector<HTMLButtonElement>('#tale-skip')!.onclick = done;
}

// ---------- effects ----------
function bindArt(scope: ParentNode = document) {
  scope.querySelectorAll<HTMLImageElement>('img[data-art]').forEach(i => {
    const fail = () => { i.classList.add('fail'); };
    if (i.complete && i.naturalWidth === 0) fail(); else { i.onerror = fail; i.onload = () => i.classList.add('ok'); if (i.complete) i.classList.add('ok'); }
  });
  scope.querySelectorAll<HTMLElement>('.hcard:not(.mini)').forEach(c => {
    c.onpointermove = e => { const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--rx', `${-y * 10}deg`); c.style.setProperty('--ry', `${x * 12}deg`); c.style.setProperty('--gx', `${(x + .5) * 100}%`); c.style.setProperty('--gy', `${(y + .5) * 100}%`); };
    c.onpointerleave = () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); };
  });
}

function spark(bar: HTMLElement, pos: number, score: number) {
  for (let i = 0; i < 16; i++) {
    const s = document.createElement('i'); s.className = 'spark';
    s.style.left = pos + '%'; s.style.setProperty('--dx', `${(rnd() - .5) * 180}px`); s.style.setProperty('--dy', `${-40 - rnd() * 100}px`);
    s.style.background = score >= 80 ? '#4fd6c8' : score >= 50 ? '#ff9f43' : '#ff4d6d';
    bar.appendChild(s); setTimeout(() => s.remove(), 700);
  }
}

// ---------- events ----------
function bind() {
  bindArt(app);
  app.querySelectorAll<HTMLElement>('[data-tab]').forEach(b => b.onclick = e => { e.preventDefault(); go(b.dataset.tab as Tab); });
  document.getElementById('wallet')!.onclick = async () => {
    if (S.wallet) { await disconnectWallet(); S.wallet = null; save(); render(); return; }
    const a = await connectWallet();
    if (a) { S.wallet = a; save(); render(); track('wallet_connected'); toast(`Wallet connected: ${shortAddr(a)}`); }
    else toast('Phantom not found. Install the extension, or open the game inside the Phantom app.', 'warn');
  };
  document.getElementById('wallet2')?.addEventListener('click', () => document.getElementById('wallet')!.click());
  app.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach(b => b.onclick = () => {
    const o = offers().find(x => x.id === b.dataset.buy); if (!o || S.gold < o.price) return;
    S.gold -= o.price; S.heroes.push({ ...o.hero, id: uidGen() }); (S.bought ??= []).push(o.id);
    (S.trades ??= []).unshift({ at: Date.now(), text: `Bought ${TIER[o.hero.rarity]} ${o.hero.name} from ${o.guild} for ${o.price} gold.` });
    save(); sfx('coin'); render(); toast(`${o.hero.name} joined your guild.`, 'epic');
  });
  app.querySelectorAll<HTMLFormElement>('[data-sell]').forEach(f => f.onsubmit = async e => {
    e.preventDefault();
    const id = f.dataset.sell!, price = Math.max(1, Math.round(+(f.querySelector('input') as HTMLInputElement).value || 0));
    const h = S.heroes.find(x => x.id === id), it = S.items.find(x => x.id === id);
    if ((!h && !it) || listed(id)) return;
    if (h && (h.rarity > 2 || onExped(h.id) || top3().some(t => t.id === h.id))) return;
    if (it && worn(it.id)) return;
    f.querySelector('button')!.disabled = true;
    const value = h ? heroValue(h) : itemValue(it!);
    let sig: string | undefined;
    if (S.wallet) {
      try { sig = 'msg:' + await signText(`Riftforge listing\n${h ? `${TIER[h.rarity]} ${h.name}` : it!.name}\nPrice: ${price} gold\nWallet: ${S.wallet}\nDevnet prototype, no funds move.`); }
      catch { toast('Listing not signed. It was not listed.', 'warn'); render(); return; }
    }
    if (listed(id)) return;
    (S.listings ??= []).push({ id: uidGen(), kind: h ? 'hero' : 'item', ref: id, price, at: Date.now(), sellAt: (d => d ? Date.now() + d : 0)(saleDelay(price, value)), sig });
    save(); sfx('tap'); render(); toast(sig ? 'Listed and signed by your wallet.' : 'Listed. Connect a wallet to sign listings.');
  });
  app.querySelectorAll<HTMLButtonElement>('[data-unlist]').forEach(b => b.onclick = () => { S.listings = (S.listings ?? []).filter(l => l.id !== b.dataset.unlist); save(); render(); });
  document.getElementById('buykey-chain')?.addEventListener('click', async e => {
    const btn = e.currentTarget as HTMLButtonElement;
    if (!S.wallet) { document.getElementById('wallet')?.click(); return; }
    if (S.keysBought >= KEY_LIMIT_PER_WALLET) return;
    btn.disabled = true; btn.textContent = 'Waiting for your wallet…';
    try {
      const sig = await buyKeyOnDevnet(S.wallet);
      S.keysBought++; S.keys++; (S.trades ??= []).unshift({ at: Date.now(), text: `Bought a chest key for ${DEVNET_KEY_PRICE} devnet SOL.`, sig });
      save(); sfx('coin'); track('key_bought', { chain: 'devnet' }); render(); toast('Key bought on devnet. Open your chest in the Vault.', 'epic');
    } catch (err) { btn.disabled = false; render(); toast((err as Error).message?.slice(0, 140) || 'The payment was not signed.', 'warn'); }
  });
  app.querySelectorAll<HTMLButtonElement>('[data-train]').forEach(b => b.onclick = () => {
    const h = S.heroes.find(x => x.id === b.dataset.train); if (!h || (h.lvl ?? 1) >= lvlCap()) return;
    const c = lvlCost(h); if (S.gold < c.gold || (S.dust ?? 0) < c.dust) return;
    S.gold -= c.gold; S.dust = (S.dust ?? 0) - c.dust; h.lvl = (h.lvl ?? 1) + 1; save(); sfx('equip'); track('hero_levelled', { level: h.lvl }); render();
  });
  app.querySelectorAll<HTMLButtonElement>('[data-run]').forEach(b => b.onclick = () => { holdState().last = b.dataset.run; save(); holdStart(); });
  document.getElementById('dgift')?.addEventListener('click', () => { claimGift(); render(); });
  document.getElementById('dpay')?.addEventListener('click', () => { claimTasks(); render(); });
  document.getElementById('freekey')?.addEventListener('click', () => { if (S.flags.freeKey) return; S.flags.freeKey = true; S.bkeys = (S.bkeys ?? 0) + 1; save(); sfx('coin'); render(); toast('A tester key is in your Vault. It is bound to you.'); });
  app.querySelectorAll<HTMLButtonElement>('[data-quick]').forEach(b => b.onclick = () => { crucible = b.dataset.quick!.split(','); sfx('tap'); render(); });
  app.querySelectorAll<HTMLButtonElement>('.res .chip').forEach(c => c.onclick = () => toast(INFO[c.dataset.info as keyof typeof INFO]));
  document.getElementById('hold')?.addEventListener('click', () => go('home'));
  app.querySelectorAll<HTMLButtonElement>('[data-b]').forEach(b => b.onclick = () => {
    const id = b.dataset.b as BId, job = building(id); sfx('tap');
    const onPlot = b.matches('.bld, .tb');
    if (onPlot && job && Date.now() >= job.ends) { finishWithMoment(id); return; }
    if (onPlot && id === 'gate' && bl('gate') && (!job || raidAlert() || raidDone())) { go('map'); return; }
    buildingSheet(id);
  });
  document.getElementById('hordiy')?.addEventListener('click', () => { sfx('tap'); hordiy(); });
  document.getElementById('rv-start')?.addEventListener('click', riftStart);
  document.getElementById('rv-collect')?.addEventListener('click', collectAll);
  document.getElementById('rv-quick')?.addEventListener('click', quickPatrol);
  document.getElementById('rv-hero')?.addEventListener('click', () => { holdState().mode = 'delve'; holdStart(); });
  document.getElementById('rv-mode')?.addEventListener('click', () => { holdState().mode = 'hold'; holdStart(); });
  app.querySelectorAll<HTMLButtonElement>('[data-fl]').forEach(b => b.onclick = () => { viewDepth = Math.max(1, Math.min(holdState().depth, viewDepth + +b.dataset.fl!)); S.flags.lastDepth = viewDepth; sfx('tap'); render(); });
  app.querySelectorAll<HTMLButtonElement>('[data-ms]').forEach(b => b.onclick = () => claimMilestone(b.dataset.ms!));
  document.getElementById('rv-patrol')?.addEventListener('click', () => { const p = patrolHaul(); if (!p.gold && !p.dust) { toast('Patrol is out. Gold and dust gather for up to 12 hours.'); return; } const pg = capGold(p.gold); S.gold += pg; S.dust = (S.dust ?? 0) + p.dust; holdState().patrol = Date.now(); save(); sfx('coin'); render(); toast(`Patrol back: +${pg} gold, +${p.dust} dust`); });
  { const host = app.querySelector<HTMLElement>('#rv-hero'), hs = holdState(); const hero = S.heroes.filter(h => !onExped(h.id) && !listed(h.id)).sort((a, b) => heroPower(b) - heroPower(a)).find(h => h.id === hs.last) ?? S.heroes.filter(h => !onExped(h.id) && !listed(h.id)).sort((a, b) => heroPower(b) - heroPower(a))[0]; const mu = hero && heroModel(hero); if (host && mu) stage3d(host, mu, { clip: 'idle', spin: 0, drag: false, tilt: 0.12, zoom: 2.1 }).then(st => { if (st) st.pivot.rotation.y = RV_YAW; }); }
  document.getElementById('gate-up')?.addEventListener('click', () => buildingSheet('gate'));
  app.querySelectorAll<HTMLButtonElement>('[data-ava]').forEach(b => b.onclick = () => { S.avatar = b.dataset.ava; save(); sfx('equip'); render(); });
  app.querySelectorAll<HTMLButtonElement>('[data-crest]').forEach(b => b.onclick = () => { const [k, v] = b.dataset.crest!.split(':'); const c = crest(); S.crest = k === 'e' ? [+v, c[1]] : [c[0], +v]; save(); sfx('tap'); render(); });
  document.getElementById('hub-open')?.addEventListener('click', () => { if (S.chests && S.bkeys) openChest(false); else if (S.keys && S.pool.some(n => n > 0)) openChest(true); else go('chests'); });
  document.getElementById('q-tasks')?.addEventListener('click', tasksSheet);
  document.getElementById('q-gift')?.addEventListener('click', () => { if (rollDay().gift) tasksSheet(); else { claimGift(); render(); } });
  document.getElementById('guide')?.addEventListener('click', () => { const st = nextStep(); if (st.tab === 'hold') go('rift'); else if (st.ring === 'tasks') tasksSheet(); else if (st.ring) buildingSheet(st.ring as BId); else go(st.tab as Tab); });
  document.getElementById('mute2')?.addEventListener('click', () => { setMuted(!isMuted()); render(); });
  document.getElementById('sc-prev')?.addEventListener('click', () => { showIdx--; sfx('tap'); render(); });
  document.getElementById('sc-next')?.addEventListener('click', () => { showIdx++; sfx('tap'); render(); });
  const gname = document.getElementById('gname') as HTMLInputElement | null;
  if (gname) gname.onchange = () => { S.guild = gname.value.trim().slice(0, 24) || undefined; save(); render(); };
  document.getElementById('mute')!.onclick = () => { setMuted(!isMuted()); render(); };
  document.getElementById('install')?.addEventListener('click', () => { installEvt?.prompt(); installEvt = null; render(); });
  app.querySelectorAll<HTMLButtonElement>('[data-mat]').forEach(b => b.onclick = () => {
    const k = b.dataset.mat!;
    const left = (S.mats[k] ?? 0) - crucible.filter(c => c === k).length;
    if (left > 0 && crucible.length < 4) { crucible.push(k); buzz(10); sfx('tap'); render(); }
  });
  app.querySelectorAll<HTMLElement>('[data-rm]').forEach(b => b.onclick = () => { crucible.splice(+b.dataset.rm!, 1); sfx('tap'); render(); });
  const heart = document.getElementById('heart') as HTMLInputElement | null; if (heart) heart.onchange = () => { useHeart = heart.checked; };
  document.getElementById('smelt')?.addEventListener('click', smelt);
  app.querySelectorAll<HTMLButtonElement>('.node[data-rift]').forEach(b => b.onclick = () => { openRift = b.dataset.rift!; sfx('tap'); render(); });
  document.getElementById('closesheet')?.addEventListener('click', () => { openRift = ''; render(); });
  document.getElementById('send')?.addEventListener('click', e => startRaid((e.currentTarget as HTMLElement).dataset.go!));
  document.getElementById('event')?.addEventListener('click', showEncounter);
  document.getElementById('fight')?.addEventListener('click', startClash);
  document.getElementById('loot')?.addEventListener('click', loot);
  document.getElementById('open')?.addEventListener('click', () => openChest(false));
  document.getElementById('open-paid')?.addEventListener('click', () => openChest(true));
  document.getElementById('claim')?.addEventListener('click', () => { S.betaChest = true; S.chests++; save(); sfx('good'); render(); toast('Beta tester chest claimed. You need a key to open it.'); });
  app.querySelectorAll<HTMLButtonElement>('[data-gear]').forEach(b => b.onclick = () => { const [hid, slot] = b.dataset.gear!.split(':'); gearPicker(hid, slot); });
  app.querySelectorAll<HTMLButtonElement>('[data-h3d]').forEach(b => b.onclick = () => { const h = S.heroes.find(x => x.id === b.dataset.h3d); if (h) heroShowcase(h); });
  app.querySelectorAll<HTMLButtonElement>('[data-fuse]').forEach(b => b.onclick = () => { if (b.dataset.armed) return fuse(b.dataset.fuse!); b.dataset.armed = '1'; b.textContent = 'Tap again: the weaker copy is used up'; b.classList.add('primary'); });
  document.getElementById('autoeq')?.addEventListener('click', autoEquip);
  document.getElementById('exped-go')?.addEventListener('click', startExped);
  document.getElementById('exped-take')?.addEventListener('click', takeExped);
}

const fx = import('./fx');
render();
intro();
window.setInterval(tick, 250);
window.setInterval(() => { if ((S.listings ?? []).length && settleSales() && !document.querySelector('.modal, .title, .tale')) render(); }, 2000);
fx.then(m => m.initSky()).catch(() => { /* WebGL unavailable */ });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

// One event per visit, so D1/D7 retention counts players who only look at Home.
S.flags.firstDay ??= dayKey();
track('app_opened', { streak: rollDay().streak, days_since_first: Math.round((Date.parse(dayKey()) - Date.parse(String(S.flags.firstDay))) / 864e5), level: level() });
// Life tick: every few seconds one object in the Riftside does one small thing, so the town feels alive without everything moving at once.
(function lifeTick() {
  setTimeout(lifeTick, 4000 + Math.random() * 4000);
  if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('.modal, .scene.dim, .holdrun')) return;
  const all = [...document.querySelectorAll<HTMLElement>('.riftside .qb, .riftside .bld:has(.pennant)')];
  const el = all[Math.floor(Math.random() * all.length)]; if (!el) return;
  el.classList.add('tick'); setTimeout(() => el.classList.remove('tick'), 1600);
})();

// The town breathes: motes rise from the rift, lanterns flicker, the Furnace smokes, fireflies drift, and the scene tilts a little with the pointer.
// eslint-disable-next-line no-var
var AMB = {
  w: { rift: [82, 19], lanterns: [[45, 30], [54, 30], [38, 40], [62, 40], [45, 56], [55, 56]] },
  t: { rift: [50, 17], lanterns: [[45, 40], [55, 40], [33, 46], [67, 46], [33, 51], [67, 51], [45, 56], [55, 56]] },
};
// eslint-disable-next-line no-var
var ambStop: (() => void) | null = null;
// eslint-disable-next-line no-var
var AMB_MOTES: { x: number; y: number; vy: number; vx: number; life: number; t: number; k: 'mote' | 'smoke' | 'fly' }[] | undefined;
function startAmbient() {
  ambStop?.(); ambStop = null;
  if (!AMB) { setTimeout(startAmbient, 0); return; }
  const scene = document.querySelector<HTMLElement>('.riftside .scene'); if (!scene || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas'); cv.className = 'amb'; cv.setAttribute('aria-hidden', 'true'); scene.appendChild(cv);
  const ctx = cv.getContext('2d')!; let raf = 0, alive = true;
  const mq = matchMedia('(orientation: landscape) and (min-width: 760px)'), wide = () => mq.matches;
  // Motes live across re-renders so the town doesn't visibly restart its smoke when the hub refreshes.
  const motes = (AMB_MOTES ??= []);
  let last = performance.now(), acc = 0;
  const frame = (now: number) => {
    if (!alive || !cv.isConnected) return;
    raf = requestAnimationFrame(frame);
    if (document.hidden || document.querySelector('.modal, .holdrun')) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
    const W = cv.width, H = cv.height, L = wide() ? AMB.w : AMB.t, f = PLOTS.furnace[wide() ? 'w' : 't'];
    acc += dt;
    while (acc > 0.12) {
      acc -= 0.12;
      if (motes.length < 70) motes.push({ k: 'mote', x: (L.rift[0] + (Math.random() - 0.5) * 6) / 100 * W, y: L.rift[1] / 100 * H, vx: (Math.random() - 0.5) * 6, vy: -(14 + Math.random() * 18), life: 2.5 + Math.random() * 2, t: 0 });
      if (bl('furnace') && Math.random() < 0.45) motes.push({ k: 'smoke', x: (f[0] - 2) / 100 * W, y: (f[1] - 13) / 100 * H, vx: 4 + Math.random() * 4, vy: -(10 + Math.random() * 6), life: 3.2, t: 0 });
      if (Math.random() < 0.08) motes.push({ k: 'fly', x: Math.random() * W, y: (0.3 + Math.random() * 0.6) * H, vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 0.5) * 8, life: 4 + Math.random() * 3, t: 0 });
    }
    ctx.clearRect(0, 0, W, H);
    const k = W / 1000;
    ctx.globalCompositeOperation = 'lighter';
    for (const [lx, ly] of L.lanterns) {
      const fl = 0.55 + 0.25 * Math.sin(now / 120 + lx) + 0.1 * Math.sin(now / 47 + ly);
      const g = ctx.createRadialGradient(lx / 100 * W, ly / 100 * H, 0, lx / 100 * W, ly / 100 * H, 34 * k + 10); g.addColorStop(0, `rgba(255,190,90,${0.45 * fl})`); g.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = g; ctx.fillRect(lx / 100 * W - 60 * k - 10, ly / 100 * H - 60 * k - 10, 120 * k + 20, 120 * k + 20);
    }
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i]; m.t += dt; m.x += m.vx * dt * k * 2; m.y += m.vy * dt * k * 2;
      if (m.k === 'fly') { m.vx += (Math.random() - 0.5) * 20 * dt; m.vy += (Math.random() - 0.5) * 20 * dt; }
      const a = Math.min(1, m.t * 2) * Math.max(0, 1 - m.t / m.life);
      if (m.k === 'smoke') { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(70,60,80,${0.28 * a})`; ctx.beginPath(); ctx.arc(m.x, m.y, (5 + m.t * 7) * k + 2, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; }
      else { ctx.fillStyle = m.k === 'mote' ? `rgba(110,255,232,${0.85 * a})` : `rgba(255,230,140,${0.8 * a * (0.5 + 0.5 * Math.sin(m.t * 6))})`; ctx.beginPath(); ctx.arc(m.x, m.y, (m.k === 'mote' ? 2.2 : 1.8) * k + 0.8, 0, 7); ctx.fill(); }
      if (m.t >= m.life) motes.splice(i, 1);
    }
    ctx.globalCompositeOperation = 'source-over';
  };
  raf = requestAnimationFrame(frame);
  // a slight tilt with the pointer gives the painted town some depth
  const rs = document.querySelector<HTMLElement>('.riftside')!;
  const onMove = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const r = rs.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; scene.style.setProperty('--tx', String(x)); scene.style.setProperty('--ty', String(y)); };
  rs.addEventListener('pointermove', onMove);
  ambStop = () => { alive = false; cancelAnimationFrame(raf); rs.removeEventListener('pointermove', onMove); };
}
