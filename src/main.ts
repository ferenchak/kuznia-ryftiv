import './fonts.css';
import './style.css';
import { crisp } from './crisp';
import { growSheet, landSheet, planSheet, plotSheet, opensHTML, stripHTML, type Goal, type Need, type Opens, type Plan, type Row as GrowRow, type Wells } from './grow';
import {
  ALLY_SQUADS, HERO_HUE, HERO_BODY, HERO_WEAPON, GUILD_ODDS, CHAPTERS, CHEST_ODDS, CLASSES, ELEMENTS, ENCOUNTERS, FAQ, HEROES, COMMON_HERO, HERO_POOL, KEY_LIMIT_PER_WALLET, ORE_ODDS,
  RARITY, RARITY_COLOR, TIER, TIER_COLOR, slotName, SlotName, RECIPES, RIFTS, TOTAL_KEYS, recipeKey, BUILDINGS, B_MAX, bGold, bDust, bOre, bTime, POWERS, type BId, type Effect, type El, type HeroClass, type Rarity, type Rift, type Tier,
  LAND,
  type PKind,
} from './data';
import { elementIcon } from './art';
import { FACE } from './avatars';
import { connectWallet, devnetBalance, disconnectWallet, shortAddr } from './wallet';
import { buyKeyOnDevnet, DEVNET_KEY_PRICE, explorerTx, signText } from './chain';
import { sfx, setMuted, isMuted } from './sound';
import { track } from './analytics';
import { clash, GUARDIANS } from './combat';
// v16 economy: energy, Minisol, upgrades, gifts and sent raids live in their own modules (see econ.ts).
import { setCtx, fmtN, fmtLeft, effectLine, BUILD_WHAT, chips, talent, boltIcon, type EconState } from './econ';
import { energyPill, tickEnergy, refreshEnergy, energy, energyCap, canRun, spendEnergy, addEnergy, msUntil, energySheet, regenMs, RUN_COST } from './energy';
import { glassPill, premiumSheet, glassBalance, spendGlass } from './premium';
import { heroStats, itemPower, upgradesSheet } from './upgrades';
import { spinReel } from './reel';
import './chest27.css';
import './v27.css';
import './v28.css';
import { giftSheet, giftsReady } from './gifts';
import { openRaidSend, onRaid, raidsReady, collectAllRaids } from './raids';
import { floorRooms, needPower } from './rooms';
import { ARM_BASE, ARM_BONUS, ARMS_CLS, ARSENAL, armIcon, armKey, armTier, canWear, foundArms } from './arsenal';
import './v26.css';
import './p10.css';
import './forge35.css';
import './chest35.css';
import { forgeHtml, bindForge, strikeGame, forgedHtml, playForged, mix, heart, type ForgeCtx } from './forge35';
import './dock31.css';
import './pair36.css';
import './story36.css';
import './up37.css';
import { storyLength, storyPlayer, storyPoster } from './storyplayer';
import { riftScreen, bindRift, type RsModel, type RsFloor, type RsChest, type RsSide, type RsDeps } from './riftscreen';
// v16 screens: Market, Heroes and Inventory grids, the Vault hall and Neighbours (see ctx.ts).
import { G, type Ctx as Ctx16 } from './ctx';
import { marketView as marketView16, bindMarket } from './market';
import { heroesView, bindHeroes, openGear, showInventory, openHero } from './heroes-grid';
import { vaultView, bindVault, chestCounts, HERO_KEYS } from './vaulthall';
import { relicsView, bindRelics, relicCount, relicNew, relicPower, relicGoldPct, relicDustPct, runRelics, grantRelics, rollRelic, relicImg, relicPowerOf, RELICS } from './relics';
import { lookOf } from './powerfx';
import { twistOf } from './twists';
import { openDuels, duelResult, duelBegins, type Rival, type DuelDeps } from './duels';
import { openNeighbours } from './neighbours';
import { refreshSheet } from './grid';

// ---------- art ----------
// Art that was redrawn after launch carries a revision so browsers drop the cached copy.
// v18: the small chest everywhere is the closed render the Vault uses; gear icons and the Rift Heart are one rendered set (public/img/v18).
// v22: the town's buildings from the owner's concept sheets (06 and 07): Keep, Furnace and Temple have three looks, the rest one
/** buildings that are one live model at every level (town2d.ts): their sheet shows the same model, and promises no new look */
const LIVE_THUMB = new Set(['furnace', 'hall', 'gate', 'tower', 'sluice', 'armory', 'shrine', 'workshop', 'beacon']);
const V22_LV = new Set(['keep', 'furnace', 'vault']);
const v22b = (n: string) => { const m = /^b-([a-z]+)-(\d)-sm$/.exec(n); return m ? `/img/v22/b-${m[1]}${V22_LV.has(m[1]) ? `-${m[2]}` : ''}.webp?v=1` : null; };
const ART = (n: string) => v22b(n) ?? (/^chest-(sm|hero-sm|gear-sm|res-sm)$/.test(n) ? `/img/v35/${n === 'chest-sm' ? 'chest-res-sm' : n}.webp?v=2` : /^(ic-gold|ic-dust|heart)-sm$/.test(n) ? `/img/v36/r-${n.replace(/^ic-|-sm$/g, '')}.webp` : /^item-\d+-sm$/.test(n) ? `/img/${n.length > 10 ? 'v36' : 'v18'}/${n.slice(0, -3)}.webp` : `/art/v3/${n}.webp${/^(ic-|bg-|map|rg-|fl-)/.test(n) ? '?r=12' : /^(hub-|b-|enemy-|rp-|key-|story-|forge|chest|arena|npc-|ui-plot)/.test(n) ? '?r=11' : /^(h-|c-)/.test(n) ? '?r=10' : /^(key-|story-)/.test(n) ? '?r=6' : /^(forge|chest|map|rift-)/.test(n) ? '?r=1' : /^av-/.test(n) ? '?r=7' : ''}`);
const img = (n: string, cls = '', alt = '') => `<img class="${cls}" data-art src="${ART(n)}" alt="${alt}" decoding="async" draggable="false">`;
const matImg = (el: El) => `<span class="mat-ic" style="--ec:${ELEMENTS[el].color}"><span class="mfb">${elementIcon(el, 0, 40)}</span>${img(`mat-${el}-sm`, 'mimg', ELEMENTS[el].name)}</span>`;
const heroArt = (h: { cls: HeroClass; hid?: string }, sm = true) => `h-${h.hid ?? COMMON_HERO[h.cls]}${sm ? '-sm' : ''}`;
const heroCut = (h: { cls: HeroClass; hid?: string }, sm = true) => `c-${h.hid ?? COMMON_HERO[h.cls]}${sm ? '-sm' : ''}`;
const itemImg = (icon: number, cls = '') => img(`item-${icon}-sm`, cls);

// Collectible hero card. Same painted hero on every tier; the tier changes the backdrop, frame and small details.
function cardHTML(h: { cls: HeroClass; hid?: string; name: string; rarity: Tier; src?: string; serial?: number; lockUntil?: number }, power: number, extra = '') {
  const c = CLASSES[h.cls], lockD = h.lockUntil && h.lockUntil > Date.now() ? Math.ceil((h.lockUntil - Date.now()) / 864e5) : 0;
  return `<div class="hcard t${h.rarity} ${extra}" style="--cc:${c.color};--tc:${TIER_COLOR[h.rarity]}">
    <div class="hc-bg"></div>${img(heroCut(h), 'hc-art', h.name)}
    <div class="hc-frame"></div>
    <div class="hc-top"><span class="hc-pow" title="Power">${power}</span><span class="hc-gems" aria-hidden="true">${'<i></i>'.repeat(h.rarity + 1)}</span></div>
    ${h.src === 'pool' && h.serial ? `<span class="hc-src pool" title="From the fixed pool">#${h.serial} of ${HERO_POOL[h.rarity].toLocaleString('en')}</span>` : h.src === 'guild' ? '<span class="hc-src" title="From a Guild chest: bound, not from the fixed pool">Guild</span>' : ''}
    ${lockD ? `<span class="hc-lock" title="Drawn from a Hero chest: it can be traded in ${lockD} ${lockD === 1 ? 'day' : 'days'}">Tradable in ${lockD}&nbsp;d</span>` : ''}
    <div class="hc-plate"><b>${h.name}</b><small><i style="background:${c.color}"></i>${c.name}<em>${TIER[h.rarity]}</em></small></div>
  </div>`;
}

// ---------- state ----------
interface Hero { id: string; lvl?: number; hid?: string; cls: HeroClass; name: string; rarity: Tier; base: number; itemId?: string; gear?: Record<string, string>; src?: 'guild' | 'pool' | 'market' | 'start'; serial?: number; lockUntil?: number; up?: Partial<Record<'atk' | 'hp' | 'crit' | 'aspd' | 'mspd', number>>; upv?: Partial<Record<'atk' | 'hp' | 'crit' | 'aspd' | 'mspd', number>>; uq?: Partial<Record<'atk' | 'hp' | 'crit' | 'aspd' | 'mspd', string>> }
interface Item { id: string; name: string; slot: string; rarity: Rarity; quality: number; power: number; props: string[]; by?: string; serial?: number; icon: number; plus?: number; /** v36: a trade weapon (arsenal.ts) fits only this trade */ cls?: HeroClass }
interface Raid {
  rift: string; ends: number; power: number; total: number;
  ev?: { id: string; at: number; done: boolean; paused?: number };
  mods: { loot: number; gold: number; rare: number; scroll?: boolean };
  fight?: { at: number; done: boolean; paused?: number; win?: boolean; started?: boolean };
  ally?: number; wound?: boolean; log: string[];
}
interface Listing { id: string; kind: 'hero' | 'item'; ref: string; price: number; at: number; sellAt: number; sig?: string }
interface State extends EconState {
  v: 3; wallet: string | null; gold: number; mats: Record<string, number>; hearts: number;
  heroes: Hero[]; items: Item[]; found: Record<string, { by: string; at: number }>; scrolls: string[];
  chests: number; gearCh?: number; hchest?: number; betaChest: boolean; keys: number; keysBought: number; legendSerial: number;
  raid: Raid | null; flags: Record<string, boolean | number | string>; seenCh: string[]; pool: number[]; intro: boolean; xp?: number; guild?: string;
  listings?: Listing[]; bought?: string[]; day?: string; trades?: { at: number; text: string; sig?: string }[];
  bkeys?: number; exped?: { ends: number; heroes: string[]; power: number }; daily?: Daily; ledger?: { day: string; in: number; out: number }; exch?: { day: string; spent: number };
  /** before v36: one set of gear for the whole guild (now Hero.gear) */ kit?: Record<string, string>; /** v36: trade weapons found so far, armKey() */ arms?: string[]; relics?: Record<number, [number, number]>;
  /** v21 build anywhere: where the player put each building on the shard (island units). */
  town?: { pos?: Record<string, [number, number]> };
  /** v23: Rift Taps the player built (as many as the shard can hold) and land brought back from the Rift */
  taps?: { id: string; lv: number; t: number }[]; land?: { pieces: number; bits: number; seen?: number; dry?: number };
  dust?: number; bld?: Record<BId, number>; builds?: { id: BId; ends: number; starts?: number }[]; charges?: { n: number; at: number }; sluiceAt?: number;
  avatar?: string; crest?: [number, number];
  hold?: { depth: number; best: Record<number, number>; rooms?: Record<number, number>; ms?: string[]; ms13?: boolean; r50?: boolean; patrol?: number; fails?: number; r8?: Record<number, number>; refund?: string; day: string; gold: number; week: string; hearts: number; keys: number; runs: number; last?: string; c5?: number[]; mode?: 'delve' | 'hold' | 'deep'; deep?: number; r20?: boolean };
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
S.bld ??= { keep: 1, furnace: 1, gate: 1, hall: 0, tower: 0, sluice: 0 } as Record<BId, number>;
for (const it of S.items ?? []) { if (it.name === 'Tinker Tongs' && it.icon === 6) it.icon = 16; if (it.name === 'Ember Bellows' && it.icon === 13) it.icon = 17; } // v18: tongs got their own icon
S.dust ??= 60; S.builds ??= []; // v16: charges turn into energy on the first refreshEnergy() (energy.ts)
// Saves from before gear slots: the one item a hero wore moves into its own slot.
for (const h of S.heroes) {
  if (!h.itemId) continue;
  const it = S.items.find(i => i.id === h.itemId);
  if (it) (h.gear ??= {})[it.slot] = it.id;
  delete h.itemId;
}
// v30: the Town's home plots changed (big places in front). A save that still has a pair on its old default plots takes the new ones.
if (!S.flags.plots30) {
  const pos = S.town?.pos, at = (k: string, v: number) => pos?.[k]?.[0] === 1000 + v;
  if (pos) for (const [a, x, b, y] of [['hall', 4, 'market', 5], ['gate', 2, 'tower', 3]] as [string, number, string, number][]) if (at(a, x) && at(b, y)) { pos[a] = [1000 + y, 0]; pos[b] = [1000 + x, 0]; }
  S.flags.plots30 = true;
}
// v27 test gift (owner, 2026-12-15): 20 Guild chests and 20 Guild keys, once, for saves that have played.
if (!S.flags.gift27 && (S.xp ?? 0) > 0) { S.chests += 20; S.bkeys = (S.bkeys ?? 0) + 20; S.flags.gift27 = true; }
// v27b: guild chests split into gear and resource chests (half each); testers get three hero chests to try the new chest
if (!S.flags.ch3) { S.gearCh = Math.floor(S.chests / 2); S.flags.ch3 = true; }
if (!S.flags.gift27h && (S.xp ?? 0) > 0) { S.hchest = (S.hchest ?? 0) + 3; S.flags.gift27h = true; }
// ---------- progression ----------
const XP_FOR = { forge: 20, recipe: 60, raid: 40, chest: 30, win: 25 } as const;
const level = () => Math.floor(Math.sqrt((S.xp ?? 0) / 40)) + 1;
const levelProgress = () => { const l = level(), a = (l - 1) ** 2 * 40, b = l ** 2 * 40; return ((S.xp ?? 0) - a) / (b - a); };
const esc = (t: string) => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const guildName = () => esc(S.guild || (S.wallet ? `Guild ${S.wallet.slice(0, 4)}` : 'Your guild'));
/** Every way to earn guild XP goes through here, so no guild level is ever reached without its key. */
function addXp(n: number) {
  const before = level(); S.xp = (S.xp ?? 0) + n; const up = level() - before;
  if (up > 0) { S.bkeys = (S.bkeys ?? 0) + up; setTimeout(() => toast(`Guild level ${level()}. The Guild sends you ${up > 1 ? `${up} Guild keys` : 'a Guild key'}.`, 'epic'), 600); }
}
function gainXp(kind: keyof typeof XP_FOR) {
  addXp(XP_FOR[kind]);
  const d = rollDay(), k = kind === 'recipe' ? 'forge' : kind; d.done[k] = (d.done[k] ?? 0) + 1;
}
// Keys you hold: bought keys (tradeable at launch) plus Guild keys earned in play (bound to you).
const keyCount = () => S.keys + (S.bkeys ?? 0);
// v13: all three can be done inside runs (rooms and offers) plus one strike at the Furnace.
const DAILY_TASKS = [{ k: 'rooms', n: 30, t: 'Clear 30 rooms' }, { k: 'duel', n: 1, t: 'Win a duel' }, { k: 'forge', n: 1, t: 'Forge 1 item' }] as const;
// v16: the daily gift ladder moved to gifts.ts (DAILY).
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
if (S.daily && !S.daily.paid && (S.daily.done.offers ?? 0) >= 2 && !S.daily.done.duel) S.daily.done.duel = 1; // the day the duel task took the place of "Pick 2 powers"
const dailyAllDone = () => DAILY_TASKS.every(t => (rollDay().done[t.k] ?? 0) >= t.n);
// Every gold change is counted in today's ledger, so the profile can show what came in and what went out.
let prevGold = S.gold;
const save = () => {
  const today = dayKey(); if (S.ledger?.day !== today) S.ledger = { day: today, in: 0, out: 0 };
  const d = S.gold - prevGold; if (d > 0) S.ledger.in += d; else S.ledger.out -= d; prevGold = S.gold;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage unavailable */ }
};

// v36 (owner): gear belongs to each hero. Four slots (weapon, armour, amulet, tool); a piece is worn by one hero at a time,
// and a trade weapon only by its trade. Saves from v20-v35 had one set for the whole guild: it goes to the hero who leads.
const SLOTS = ['weapon', 'armor', 'amulet', 'tool'] as const;
if (S.kit) {
  const h = S.heroes.find(x => x.id === S.hold?.last) ?? [...S.heroes].sort((a, b) => b.base + 2 * (b.lvl ?? 1) - a.base - 2 * (a.lvl ?? 1))[0];
  if (h) { for (const x of S.heroes) delete x.gear; h.gear = S.kit; }
  delete S.kit;
}
const wearerOf = (id: string) => S.heroes.find(h => h.gear && Object.values(h.gear).includes(id));
const worn = (id: string) => !!wearerOf(id);
const takeOff = (id: string) => { for (const h of S.heroes) for (const k in h.gear) if (h.gear[k] === id) delete h.gear[k]; };
function equip(h: Hero, i: Item) { if (!canWear(i, h) || listed(i.id)) return false; takeOff(i.id); (h.gear ??= {})[i.slot] = i.id; return true; }
/** Heroes free to go into the Rift, strongest first, and the one picked to go. */
const runPool = () => S.heroes.filter(h => !onExped(h.id) && !listed(h.id)).sort((a, b) => heroPower(b) - heroPower(a));
const leadHero = () => { const p = runPool(); return p.find(h => h.id === S.hold?.last) ?? p[0]; };
/** How short a hero is of a floor's power, 1 = enough (rooms.ts NEED). The run makes foes that much tougher. */
const teamShort = (d: number, team: number) => Math.max(1, needPower(d) / Math.max(1, team));
/** The hero whose gear is on the Gear screen: the last one picked there, else the one who leads. */
const gearHero = () => S.heroes.find(h => h.id === S.flags.gearHero) ?? leadHero() ?? S.heroes[0];
const kit = (h: Hero | undefined = gearHero()) => (h ? (h.gear ??= {}) : {});
/** Power a level adds, by tier: rare heroes grow several times faster, which is what the deep floors ask for. */
const GROW = [2, 3, 4, 6, 8];
const growOf = (h: { rarity: number }) => GROW[h.rarity] ?? 2;
const foundArm = (i: { cls?: HeroClass; rarity: Rarity }) => { if (!i.cls) return false; const k = armKey(i.cls, i.rarity); if ((S.arms ??= []).includes(k)) return false; S.arms.push(k); return true; };
// v16: stat steps add +1 power each, gear levels add to the item's power (upgrades.ts).
const heroPower = (h: Hero) => h.base + growOf(h) * ((h.lvl ?? 1) - 1) + heroStats(h).power + relicPower() + ARM_BONUS * foundArms(S.arms, h.cls) + Math.round(Object.values(h.gear ?? {}).reduce((a, id) => { const it = S.items.find(i => i.id === id); return a + (it ? itemPower(it) : 0); }, 0) * (h.hid === 'bor' ? 1.1 : h.hid === 'zoryana' ? 1.2 : 1));
// Away: on the expedition or on a sent raid (raids.ts). Away heroes skip runs, the raid squad and the market.
const onExped = (id: string) => !!S.exped?.heroes.includes(id) || onRaid(id);
const top3 = () => S.heroes.filter(h => !(S.listings ?? []).some(l => l.ref === h.id) && !onExped(h.id)).sort((a, b) => heroPower(b) - heroPower(a)).slice(0, 3);
const squadPower = () => top3().reduce((a, h) => a + heroPower(h), 0);
const squadHas = (c: HeroClass) => top3().some(h => h.cls === c);
const addMat = (el: El, r: Rarity, n = 1) => { const k = `${el}:${r}`; S.mats[k] = (S.mats[k] ?? 0) + n; };
const playerName = () => (S.wallet ? shortAddr(S.wallet) : 'You');
const oreRarity = (boost: number): Rarity => { const x = rnd(); return x < ORE_ODDS[0] - boost * 4 ? 0 : x < ORE_ODDS[1] - boost ? 1 : x < ORE_ODDS[2] - boost / 10 ? 2 : 3; };

// ---------- shell ----------
type Tab = 'rift' | 'home' | 'map' | 'forge' | 'squad' | 'chests' | 'market' | 'book' | 'story' | 'faq' | 'profile' | 'relics';
const TABS: Tab[] = ['rift', 'home', 'forge', 'map', 'squad', 'chests', 'market', 'book', 'story', 'faq', 'profile', 'relics'];
// The phone bar holds the core loop; the rest is reached from Home.
const PHONE_TABS: Tab[] = ['home', 'forge', 'map', 'squad', 'chests'];
const TAB_NAME: Record<Tab, string> = { rift: 'Rift', home: 'Town', map: 'Raids', forge: 'Forge', squad: 'Heroes', chests: 'Temple', market: 'Market', book: 'Book', story: 'Story', faq: 'Help', profile: 'Profile', relics: 'Relic Hall' };
const TAB_ICON: Record<Tab, string> = {
  rift: '<path d="M12 3l2 6 6 1-5 4 2 7-5-4-5 4 2-7-5-4 6-1z"/>',
  home: '<path d="M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10"/>',
  market: '<path d="M4 9l2-5h12l2 5M4 9h16v11H4zM4 9c0 2 4 2 4 0 0 2 4 2 4 0 0 2 4 2 4 0 0 2 4 2 4 0M10 20v-5h4v5"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  forge: '<path d="M4 15h11l3-4H8L6 8H3zM9 15v5m6-5v5M7 20h10"/>',
  squad: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c1-4 4-6 6-6s5 2 6 6M10 20c1-4 4-6 6-6s5 2 6 6"/>',
  chests: '<path d="M3 10h18v10H3zM3 10l2-5h14l2 5M12 13v3"/>',
  relics: '<path d="M12 3l7 4v6c0 4-3 7-7 8-4-1-7-4-7-8V7zM9 12l3-3 3 3-3 3z"/>',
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
let openRift: string | null = null;
let installEvt: (Event & { prompt: () => void }) | null = null;
let lastGold = S.gold;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e as typeof installEvt; render(); });
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* no vibration */ } };

const app = document.querySelector<HTMLDivElement>('#app')!;

// v18: toasts queue and show one at a time (several at once stacked over the screen title).
const toastQ: [string, 'ok' | 'warn' | 'epic'][] = []; let toastOn = false;
function toast(msg: string, kind: 'ok' | 'warn' | 'epic' = 'ok') {
  if (toastQ.some(q => q[0] === msg)) return;
  const at = kind === 'epic' ? -1 : toastQ.findIndex(q => q[1] === 'epic'); // news waits, an answer to a tap does not
  toastQ.splice(at < 0 ? toastQ.length : at, 0, [msg, kind]); if (!toastOn) nextToast();
}
function nextToast() {
  // v18: no toast over a run's HUD; they wait until the run screen is gone.
  if (toastQ.length && document.querySelector(toastQ[0][1] === 'epic' ? '.holdrun, .co-ov, .fg-duel, .modal' : '.holdrun, .co-ov, .fg-duel, .modal .du')) { toastOn = true; setTimeout(nextToast, 800); return; }
  const q = toastQ.shift(); if (!q) { toastOn = false; return; } toastOn = true;
  const t = document.createElement('div');
  t.className = `toast ${q[1]}`; t.textContent = q[0]; t.setAttribute('role', 'status');
  document.body.appendChild(t);
  const life = toastQ.length ? 2200 : 3400;
  setTimeout(() => t.classList.add('out'), life); setTimeout(() => { t.remove(); nextToast(); }, life + 450);
}

const chapterOpen = (id: string) => ({
  night: true, firstcraft: S.items.length > 0, firstraid: !!S.flags.raid, lanterns: !!S.flags.squad,
  heart: !!S.flags.chest, prism: squadPower() >= 30, spire: squadPower() >= 110, well: (S.bld?.keep ?? 0) >= 6,
  edge: (holdState().rooms?.[1] ?? 0) >= 10 || holdState().depth > 1, ground: (S.bld?.keep ?? 0) >= 3, bottom: holdState().depth >= 10,
  breach: (holdState().rooms?.[1] ?? 0) >= floorRooms(false) || holdState().depth > 1, foundry: holdState().depth >= 5,
  minisol: (S.glass ?? 0) > 0 || !!S.flags.glassSeen, skip: (holdState().rooms?.[10] ?? 0) >= floorRooms(false),
} as Record<string, boolean>)[id];
function checkChapters() {
  if ((S.glass ?? 0) > 0 && !S.flags.glassSeen) S.flags.glassSeen = true;
  const nu = CHAPTERS.filter(c => chapterOpen(c.id) && !S.seenCh.includes(c.id));
  if (!nu.length) return;
  S.seenCh.push(...nu.map(c => c.id)); save();
  if (holdingToasts && nu.length === 1 && nu[0].id === 'skip') return; // the floor 10 result offers it with its own Read button
  setTimeout(() => toast(nu.length > 1 ? `${nu.length} new chapters in Story, starting with "${nu[0].title}".` : `New chapter: "${nu[0].title}". Open Story to read it.`, 'epic'), 900);
}
const evAlert = () => !!(S.raid?.ev && !S.raid.ev.done && S.raid.ev.paused !== undefined);
const fightAlert = () => !!(S.raid?.fight && !S.raid.fight.done && S.raid.fight.paused !== undefined);
const raidAlert = () => evAlert() || fightAlert();
const raidDone = () => !!S.raid && !raidAlert() && Date.now() >= S.raid.ends;

// In the desktop stage the game runs in a same-origin frame (boot.ts); keep the address bar's #tab in step.
function syncTopHash() { try { if (self !== top) top!.history.replaceState(null, '', location.hash); } catch { /* not same origin */ } }
function go(t: Tab) {
  if (t === tab) return;
  if (!isOpen(t)) { toast(`${UNLOCK_WHY[t as Gated] ?? 'Reach room 10 on floor 1'} to open this.`); return; }
  if (tab === 'home' && coachVisit) { coachVisit = false; try { sessionStorage.setItem('rf-coach', '1'); } catch { /* storage */ } }
  tab = t; openRift = null; history.replaceState(null, '', '#' + t); syncTopHash();
  if (t === 'story') { S.flags.readCh = S.seenCh.length; save(); } sfx('tap'); track('tab_viewed', { tab: t });
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<unknown>; finished: Promise<unknown>; skipTransition(): void } };
  if (doc.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const vt = doc.startViewTransition(() => render());
    // while the pages cross over, the browser gives every touch to the page itself: a quick second tap still finds its button
    vt.ready.catch(() => 0);
    const late = (e: MouseEvent) => { if (e.target !== document.documentElement) return; vt.skipTransition(); vt.finished.catch(() => 0).then(() => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.dock button'); b?.focus({ preventScroll: true }); b?.click(); }); };
    document.addEventListener('click', late); vt.finished.catch(() => 0).then(() => document.removeEventListener('click', late));
  }
  else render();
  window.scrollTo({ top: 0 });
}

let renderDue = 0;
function render() {
  // a strike is under way: the page stays as it is until the piece is made
  if (document.querySelector('.fg-duel')) { clearTimeout(renderDue); renderDue = window.setTimeout(render, 600); return; }
  milestones();
  const ae = document.activeElement as HTMLElement | null;
  const key = ae && app.contains(ae) ? (ae.id ? `#${ae.id}` : ['data-buy', 'data-train', 'data-unlist', 'data-tab', 'data-ore', 'data-make', 'data-rift', 'data-b'].map(a => ae.getAttribute(a) ? `[${a}="${ae.getAttribute(a)}"]` : '').find(Boolean)) : '';
  if (!isOpen(tab)) { tab = 'home'; history.replaceState(null, '', '#home'); }
  renderInner();
  if (newlyOpen.length && !holdingToasts) { const t = newlyOpen.splice(0); setTimeout(() => toast(`New in the menu: ${t.map(x => TAB_NAME[x]).join(' and ')}.`, 'epic'), 700); }
  if (tab === 'home') { startAmbient(); mountTown(); }
  if (key) { try { app.querySelector<HTMLElement>(key)?.focus({ preventScroll: true }); } catch { /* selector */ } }
}
function renderInner() {
  refreshEnergy(); dropStages(app);
  // p10 r2: at most one red dot in the dock, on the most useful tab (a hero chest, then the Town, then Heroes).
  const dotRaw = (t: Tab) => ((t === 'home' && tab !== 'home' && isOpen('home')) && (raidAlert() || raidDone() || raidsReady() > 0 || giftsReady() > 0 || (!!S.exped && Date.now() >= S.exped.ends))) || (t === 'chests' && canOpenKind('hero')) || (t === 'squad' && tab !== 'squad' && (betterGear() || canOpenKind('gear') || canOpenKind('res'))) ;
  const dotOn = (['chests', 'home', 'squad'] as Tab[]).find(t => tab !== t && dotRaw(t));
  const dot = (t: Tab) => t === dotOn ? '<b class="dot"></b>' : '';
  // Only the active tab shows its label; every tab carries an aria-label. Locked tabs (new saves) stay in place as dim locks.
  const arrived = dockTab !== tab; dockTab = tab; // the arch rises only when the player changes place, not on every redraw
  const dockBtn = (t: Tab, label = TAB_NAME[t]) => { const on = t === tab, open = isOpen(t);
    return `<button ${t === 'home' ? 'id="hold"' : `data-tab="${t}"`} class="dt${on ? ' on' : ''}${on && arrived ? ' in' : ''}${open ? '' : ' shut'}" ${on ? 'aria-current="page"' : ''} ${open ? `aria-label="${t === 'home' ? 'Town, your base' : label}"` : `aria-disabled="true" aria-label="${label}, locked. ${UNLOCK_WHY[t as Gated]} to open it"`}>${on ? DOCK_ARCH : ''}<i class="dt-ic"><img src="/img/v31/dock-${DOCK_IC[t]}.webp?v=1" alt="" width="60" height="60" draggable="false">${open ? dot(t) : `<b class="dt-lock">${svg(ICON.lock, 13)}</b>`}</i><span aria-hidden="true">${label}</span></button>`; };
  const lead = top3()[0];
  const backTo: Tab = 'home';
  app.innerHTML = `
  <header class="hud">
    <button class="profile-chip" data-tab="profile" aria-label="${guildName()}, guild level ${level()}. Open profile">
      <span class="pc-ava fr-${frameTier()}" style="--p:${levelProgress() * 100}">${avatarImg(lead)}<b>${level()}</b></span>
      <span class="pc-txt"><b>${guildName()}</b><small>Guild level ${level()}</small></span></button>
    <div class="res">
      <button class="chip" data-info="gold" aria-label="${S.gold} gold">${img('ic-gold-sm', 'chip-ic big', '')}<b id="gold">${fmtN(lastGold)}</b></button>
      <button class="chip" data-info="dust" aria-label="${S.dust ?? 0} Rift Dust">${img('ic-dust-sm', 'chip-ic big', '')}<b>${fmtN(S.dust ?? 0)}</b></button>
      ${glassPill()}${energyPill()}
      ${S.bkeys ? `<button class="chip keys" data-info="keys" aria-label="${S.bkeys} Guild ${S.bkeys === 1 ? 'key' : 'keys'}"><img class="kpic" src="/img/v36/r-key.webp" alt=""><b>${S.bkeys}</b></button>` : ''}
      ${S.keys ? `<button class="chip bought" data-info="bought" aria-label="${S.keys} Bridge ${S.keys === 1 ? 'key' : 'keys'}"><img class="kpic" src="/img/v36/r-bridge.webp" alt=""><b>${S.keys}</b></button>` : ''}
    </div>
    <div class="hud-r">
      <button class="iconbtn" id="mute" aria-label="${isMuted() ? 'Sound off' : 'Sound on'}">${svg(isMuted() ? ICON.mute : ICON.sound, 18)}</button>
      ${installEvt ? `<button class="btn ghost sm" id="install">Install</button>` : ''}
      ${S.wallet ? `<button class="btn ghost sm" id="wallet" aria-label="Wallet ${shortAddr(S.wallet)}. Disconnect">${svg(ICON.wallet, 18)}<span>${shortAddr(S.wallet)} <em id="bal"></em></span></button>` : `<button class="btn sm teal" id="wallet" aria-label="Connect wallet">${svg(ICON.wallet, 18)}<span>Connect wallet</span></button>`}
    </div>
  </header>
  ${VIEW_BG[tab] ? `<div class="view-bg" aria-hidden="true">${img(VIEW_BG[tab]!, '', '')}</div>` : ''}
  <main class="view v-${tab}">${DOCK_TABS.includes(tab) ? '' : `<button class="back" data-tab="${backTo}">${svg('<path d="M15 5l-7 7 7 7"/>', 18)}${TAB_NAME[backTo]}</button>`}${{ rift: riftView, market: marketView, home: homeView, profile: profileView, map: mapView, forge: forgeView, squad: squadView, chests: chestsView, book: bookView, story: storyView, faq: faqView, relics: relicsView }[tab]()}</main>
  <nav class="dock d31" aria-label="Main"><div class="d31-in">${dockBtn('market', 'Shop')}${dockBtn('squad')}${dockBtn('rift', 'Rift')}${dockBtn('home', 'Town')}${dockBtn('forge')}${dockBtn('chests', 'Temple')}</div></nav>`;
  bind();
  if (S.gold !== lastGold) countUp(document.getElementById('gold')!, lastGold, S.gold);
  lastGold = S.gold;
  if (S.wallet) devnetBalance(S.wallet).then(b => { const e = document.getElementById('bal'); if (e && b !== null) e.textContent = `${b.toFixed(2)} SOL`; });
  checkChapters();
}

function countUp(el: HTMLElement, from: number, to: number) {
  const t0 = performance.now();
  el.parentElement?.classList.add('bump');
  const step = (t: number) => { const k = Math.min(1, (t - t0) / 600); el.textContent = fmtN(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

const head = (_kicker: string, title: string, sub = '') => `<div class="vhead"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`;

// ---------- v13: unlock over time ----------
// New saves (flags.gate) open the screens one by one as the player meets them; saves from before v13 see everything.
type Gated = 'squad' | 'forge' | 'chests' | 'home';
const UNLOCK_WHY: Partial<Record<Tab, string>> = { squad: 'Reach room 5 on floor 1, or play three runs', forge: 'Bring ore back from a run', chests: 'Win your first chest', home: 'Drive back the first guardian in room 10', map: 'Drive back the first guardian in room 10', market: 'Drive back the first guardian in room 10' };
const newlyOpen: Tab[] = [];
let holdingToasts = false; // true while a run's result is on screen
function unlockNow(t: Gated) {
  const hs = holdState(), r1 = Math.max((hs.rooms ?? {})[1] ?? 0, hs.depth > 1 ? floorRooms(false) : 0);
  // Heroes also open after two falls or three runs, so a stuck player always has a way to more power.
  return t === 'squad' ? r1 >= 5 || (hs.fails ?? 0) >= 2 || hs.runs >= 3 : t === 'forge' ? !!S.flags.oreRun || S.items.length > 0 : t === 'chests' ? S.chests > 0 || !!S.flags.chest || keyCount() > 0 : r1 >= 10;
}
function isOpen(t: Tab): boolean {
  if (!S.flags.gate) return true;
  if (t === 'market') return true; // v27: the shop sits in the dock from the start
  if (t === 'map') return isOpen('home');
  if (!['squad', 'forge', 'chests'].includes(t) || S.flags[`u-${t}`]) return true;
  if (!unlockNow(t as Gated)) return false;
  S.flags[`u-${t}`] = true; newlyOpen.push(t); save(); return true;
}
const endlessOpen = () => !S.flags.gate || holdState().depth >= 3;
// v26: the Deep run, one very hard 50-room run, opens once floor 1 is cleared. It is fought two floors below the
// deepest open floor (foes that much tougher) and pays like that floor; a full clear gives two guild chests.
const deepOpen = () => holdState().depth >= 2;
const deepDepth = () => Math.min(10, holdState().depth) + 2;
// The coach bubble in Town shows on the first visit of a session only.
let coachVisit = false;
const coachSeen = () => { try { return sessionStorage.getItem('rf-coach') === '1'; } catch { return false; } };

// ---------- home ----------
// Worth of a hero card in guild gold, by tier. Shown as collection value, used later by the market.
const TIER_VALUE = [20, 60, 180, 600, 2500];
let showIdx = 0;
interface Step { text: string; sub: string; tab: Tab | 'hold'; ring?: string; inv?: boolean }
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
  if (canOpenKind('hero')) return { text: 'Open your Hero chest', sub: 'A new hero waits in the Temple of Keys.', tab: 'chests' };
  if (canOpenKind('gear') || canOpenKind('res')) return { text: 'Open a supply chest', sub: 'Gear and ore wait in your Inventory.', tab: 'squad', inv: true };
  if (rollDay().paid === false && dailyAllDone()) return { text: 'Claim today\'s reward', sub: 'All three tasks are done: a Guild key and 60 gold.', tab: 'home', ring: 'tasks' };
  if (raidsReady()) return { text: 'Raiders are back', sub: 'Tap the Raid Gate to collect their haul.', tab: 'home', ring: 'gate' };
  if (energy() >= energyCap()) return { text: 'The Rift is restless', sub: `Energy is full at ${energyCap()}. Start a run before it goes to waste.`, tab: 'hold' };
  const up = (['keep', 'hall', 'furnace', 'tower', 'gate', 'sluice', ...landIds()] as BId[]).find(id => upgradeGate(id).ok);
  if (up) return { text: `${bl(up) ? 'Upgrade' : 'Build'} the ${bDef(up).name.replace('Riftwatch ', '')}`, sub: bDef(up).effect(bl(up) + 1), tab: 'home', ring: up };
  if (r) return { text: 'Squad on the road', sub: `${Math.max(0, Math.ceil((r.ends - Date.now()) / 1000))} seconds left in ${rift?.name}.`, tab: 'map' };
  if (!S.flags.raid) return { text: 'Send a squad into a rift', sub: 'Raids bring back one rift\'s own ore and guardian chests.', tab: 'map' };
  if (matCount >= 2) return { text: 'Forge with your ore', sub: `${matCount} pieces wait in the storehouse.`, tab: 'forge' };
  if (canRun()) return { text: 'Start a run', sub: 'Dust for buildings, ore for the Furnace.', tab: 'hold' };
  return { text: 'Raid a farther rift', sub: 'Stronger gear opens rifts with rarer ore.', tab: 'map' };
}

// ---------- the Riftside ----------
// Buildings stand on eight plots around the Rift. Positions are percent of the painted scene: t = phone portrait, w = wide.
// v8 town: the Keep stands on the raised plaza in the centre; eight plots ring it. Percent of the painted scene: t = phone portrait, w = wide.
const PLOTS: Record<BId | 'market' | 'plot', { t: [number, number]; w: [number, number] }> = {
  keep: { t: [50, 49], w: [50, 47] }, furnace: { t: [50, 30], w: [40, 18] }, hall: { t: [78, 35], w: [58, 18] },
  tower: { t: [82, 49], w: [77, 41] }, gate: { t: [21, 35], w: [26, 34] }, sluice: { t: [79, 61], w: [76, 62] },
  market: { t: [50, 71], w: [61, 79] }, plot: { t: [20, 61], w: [42, 79] },
  // v16 land: the painted (flat) hub has no room for it, so these sit along the lower edge
  armory: { t: [22, 84], w: [12, 80] }, shrine: { t: [78, 84], w: [88, 80] }, workshop: { t: [36, 92], w: [24, 90] }, beacon: { t: [64, 92], w: [76, 90] },
};
// The vault is a side bonus on its own small plot, not the centre of the town.
const VAULT_POS = { t: [13, 49], w: [25, 57] };
const bl = (id: BId) => S.bld![id] ?? 0;
const bDef = (id: BId) => BUILDINGS.find(b => b.id === id)!;
const builders = () => (bl('keep') >= 5 ? 2 : 1);
const building = (id: BId) => S.builds!.find(b => b.id === id);
// v16: Rift charges became energy (energy.ts): cap 20 plus the Wardtower, 5 a delve, 1 back every 12 minutes.
const fmtTime = (ms: number) => { const s = Math.ceil(ms / 1000); return s >= 3600 ? `${Math.floor(s / 3600)}\u00a0h ${Math.ceil((s % 3600) / 60)}\u00a0min` : s >= 60 ? `${Math.floor(s / 60)}\u00a0min ${s % 60}\u00a0s` : `${s}\u00a0s`; };
// Ore a level needs: n pieces of the building's element at that rarity or better.
function oreHave(el: El, r: Rarity) { let n = 0; for (let x = r; x <= 3; x++) n += S.mats[`${el}:${x}`] ?? 0; return n; }
function takeOre(el: El, r: Rarity, n: number) { for (let x = r; x <= 3 && n > 0; x++) { const k = `${el}:${x}`, t = Math.min(n, S.mats[k] ?? 0); S.mats[k] = (S.mats[k] ?? 0) - t; if (!S.mats[k]) delete S.mats[k]; n -= t; } }
interface Gate { ok: boolean; why: string }
// ---------- v6: identity, building stages ----------
/** side shortcuts drawn with the dock icons (art-src/plaza/icons_side.py) */
const SIDE_IC = new Set(['Gifts', 'Upgrades', 'Grow', 'Story', 'Neighbours']);
const DOCK_IC: Partial<Record<Tab, string>> = { rift: 'rift', home: 'town', squad: 'heroes', forge: 'forge', chests: 'temple', market: 'shop' };
/** the lit tab stands in a pointed arch, like the ones round the Keep, with the Rift behind it */
const DOCK_ARCH = '<svg class="dt-arch" viewBox="0 0 84 112" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="dt-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a9db0"/><stop offset=".55" stop-color="#1d5a6b"/><stop offset="1" stop-color="#112f3b"/></linearGradient></defs><path class="a0" d="M5 114V50C5 27 25 13 42 3c17 10 37 24 37 47v64z"/><path class="a1" d="M5 114V50C5 27 25 13 42 3c17 10 37 24 37 47v64"/><path class="a2" d="M12 114V52c0-20 16-32 30-41 14 9 30 21 30 41v62"/></svg>';
let dockTab: Tab | null = null;
const DOCK_TABS: Tab[] = ['market', 'rift', 'home', 'squad', 'forge', 'chests'];
const VIEW_BG: Partial<Record<Tab, string>> = { squad: 'bg-heroes', forge: 'bg-forge', chests: 'bg-vault', market: 'bg-market', profile: 'bg-guild', book: 'bg-guild', story: 'bg-guild', faq: 'bg-guild', map: 'map', relics: 'bg-guild' };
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
  armory: ['a weapon store', 'an arsenal', 'a fortified arsenal'], shrine: ['a spirit altar', 'a spirit chapel', 'a spirit cathedral'],
  workshop: ['a rune bench', 'a rune workshop', 'a rune manufactory'], beacon: ['a lamp post', 'a lighthouse', 'a beacon spire'],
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
  if (k >= 6) return ['The well is yours now. Mind the hum.', 'Listen on quiet nights, and read "The Listening Well" in Story.'];
  const best = (Object.keys(S.bld ?? {}) as BId[]).filter(i => bl(i) >= 7)[0] ?? (Object.keys(S.bld ?? {}) as BId[]).filter(i => bl(i) >= 4)[0];
  if (k < 4 && !(Object.keys(S.bld ?? {}) as BId[]).some(i => stageOf(bl(i)) >= 2)) return ['I am Hordiy, the Surveyor. I measure what the Rift gives back. Raise the Keep and it gives back more.', 'Raise the Keep and the Rift gives back land. The well under this stone wakes at Keep level 6: a story, not a building.'];
  if (best) return [`Your ${bDef(best).name} is ${STAGE_NAME[best][stageOf(bl(best)) - 1]} now. It shows.`, `The well under this stone wakes at Keep level 6. I measure it every morning.`];
  return ['The Rift listens to your hammers. Build, and it answers.', 'Raise the Keep and the Rift gives back land. The well under this stone wakes at Keep level 6: a story, not a building.'];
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
  if ((S.dust ?? 0) < bDust(id, next)) return { ok: false, why: `You need ${bDust(id, next) - (S.dust ?? 0)} more Rift Dust. Runs in the Rift bring it.` };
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
  save(); sfx('build'); track('building_started', { building: id, level: next });
}
function finishBuild(id: BId, quiet = false) {
  const b = building(id); if (!b || Date.now() < b.ends) return;
  S.builds = S.builds!.filter(x => x !== b); S.bld![id] = bl(id) + 1;
  if (id === 'sluice' && bl(id) === 1) S.sluiceAt = Date.now();
  save(); sfx('done'); track('building_upgraded', { building: id, level: bl(id) });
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
// v16: a running upgrade can finish now for Minisol, 1 for every 2 minutes left (at least 2).
const finishNowCost = (b: { ends: number }) => Math.max(2, Math.ceil((b.ends - Date.now()) / 120_000));
// The short reason a building can't be upgraded yet, for the button itself.
function upgradeShort(id: BId) {
  const l = bl(id), d = bDef(id), next = l + 1, ore = bOre(next);
  if (bl('keep') < d.opens) return `Needs Keep ${d.opens}`;
  if (id !== 'keep' && next > bl('keep')) return `Needs Keep ${next}`;
  if (S.builds!.length >= builders()) return builders() > 1 ? 'Both builders busy' : 'Builder busy';
  if (S.gold < bGold(id, next)) return `Need ${bGold(id, next) - S.gold} gold`;
  if ((S.dust ?? 0) < bDust(id, next)) return `Need ${bDust(id, next) - (S.dust ?? 0)} dust`;
  if (ore && oreHave(d.el, ore[0]) < ore[1]) return `Need ${ore[1] - oreHave(d.el, ore[0])} ${RARITY[ore[0]].toLowerCase()} ${ELEMENTS[d.el].name.toLowerCase()}`;
  return '';
}
// v16 compact sheet: one line of what it does, the effect as "now → next", costs as one row, one main button.
function buildingSheet(id: BId) {
  const d = bDef(id), l = bl(id), next = l + 1, ore = bOre(next), b = building(id), max = l >= B_MAX;
  const st = id === 'sluice' && l ? sluiceStore() : null;
  const ready = !!b && Date.now() >= b.ends, fin = b && !ready ? finishNowCost(b) : 0, short = !b && !max ? upgradeShort(id) : '';
  const GO: Record<string, string> = { forge: 'Open the Forge', squad: 'Train heroes', map: 'Send on a raid', hold: 'Start a run' };
  const goLabel = id === 'gate' ? 'Send on a raid' : d.go ? GO[d.go] : '';
  const shut = !l && bl('keep') < d.opens, toKeep = short.startsWith('Needs Keep'), lack = short.startsWith('Need ');
  const costRow = !b && !max && !shut ? `<div class="bs-costs">${chips({ gold: bGold(id, next), dust: bDust(id, next) }, { gold: S.gold, dust: S.dust ?? 0 })}
      ${ore ? `<span class="ec-chip ${oreHave(d.el, ore[0]) >= ore[1] ? '' : 'short'}" aria-label="${ore[1]} ${RARITY[ore[0]].toLowerCase()} ${ELEMENTS[d.el].name.toLowerCase()} ore">${matImg(d.el)}<b>${ore[1]}</b><small>${RARITY[ore[0]]}</small></span>` : ''}
      <span class="ec-chip time" aria-label="Takes ${fmtTime(bTime(id, next))}">${svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', 15)}<b>${fmtTime(bTime(id, next)).replace(/ 0 s$/, '')}</b></span></div>` : '';
  const main = ready ? '<button class="btn primary big" id="b-collect">Finish the upgrade</button>'
    : b ? `<div class="bs-run"><span class="bs-bar" aria-hidden="true"><i style="width:${Math.max(3, Math.min(100, 100 * (1 - (b.ends - Date.now()) / Math.max(1, b.starts ? b.ends - b.starts : bTime(id, next)))))}%"></i></span><span class="bs-left">${fmtTime(b.ends - Date.now())} left</span></div>
      <button class="btn ${glassBalance() >= fin ? 'teal' : ''} big" id="b-now" aria-label="Finish now for ${fin} Minisol${glassBalance() < fin ? '. Not enough Minisol, get more' : ''}">Finish now${chips({ glass: fin }, { glass: glassBalance() })}</button>`
    : max ? '<p class="bs-max">Highest level</p>'
    : toKeep ? `<p class="bs-max">${shut ? `Opens at Keep level ${d.opens}` : `Level ${next} needs Keep level ${next}`}. Yours is ${bl('keep')}.</p><button class="btn primary big" id="b-keep">Go to the Keep</button>`
    : `<button class="btn primary big" id="b-up" ${short ? 'disabled' : ''}>${short || (l ? `Upgrade to level ${next}` : 'Build')}</button>${lack ? `<button class="btn teal" id="b-run">Start a run for it</button>` : ''}`;
  const m = modal(`<div class="panel bsheet v16"><button class="iconbtn x" id="bx" aria-label="Close">${svg(ICON.close, 18)}</button>
    <div class="bs-top">${id === 'keep' ? `<img class="bs-thumb keep-now" src="/img/v30/keep-thumb${stageOf(l)}.webp?v=1" alt="">` : l && LIVE_THUMB.has(id) ? `<img class="bs-thumb keep-now" src="/img/v31/thumb-${id}.webp?v=3" alt="">` : LIVE_THUMB.has(id) ? `<img class="bs-thumb keep-now" style="opacity:.75" src="/img/v31/thumb-${id}.webp?v=3" alt="">` : img(l ? `b-${id}-${stageOf(l)}-sm` : 'ui-plot-open-sm', 'bs-thumb', '')}
      <div><h2>${d.name}</h2><p class="bs-lvl">${l ? `Level ${l}` : 'Not built yet'}${!max && l && !LIVE_THUMB.has(id) && stageOf(next) > stageOf(l) ? '<span class="bs-look">New look at the next level</span>' : ''}</p>
      <p class="bs-what">${BUILD_WHAT[id] ?? d.what.split('. ')[0].replace(/\.?$/, '.')}</p></div></div>
    <p class="bs-fx">${effectLine(id, l, max ? null : next)}</p>
    ${id === 'keep' && !max ? `<div class="g38 g38-in"><p class="g38-cap">Level ${next} also opens</p>${opensHTML(keepOpens(next))}</div>` : ''}
    ${st ? `<div class="bs-store"><span>Stored <b>${st.ore}</b> ore, <b>${st.gold}</b> gold</span><button class="btn teal sm" id="sluice-take" ${st.ore ? '' : 'disabled'}>Collect</button></div>` : ''}
    ${costRow}
    <div class="bs-act">${main}${goLabel && l ? `<button class="ec-link" id="b-go">${goLabel}</button>` : ''}</div>
    ${!shut && town3d && use3d() && !town3d.fixed?.(id) ? `<button class="ec-link bs-move" id="b-move">${svg('<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>', 16)}Move ${d.name}</button>` : ''}</div>`);
  const close = () => closeModal(m);
  m.querySelector('#b-move')?.addEventListener('click', () => { close(); setTimeout(() => startMove(id), 260); });
  m.querySelector('#b-keep')?.addEventListener('click', () => { close(); setTimeout(() => buildingSheet('keep'), 260); });
  m.querySelector('#b-run')?.addEventListener('click', () => { close(); go('rift'); });
  m.querySelector('#bx')!.addEventListener('click', close);
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') close(); });
  m.querySelector('#b-up')?.addEventListener('click', () => { upgrade(id); close(); render(); });
  m.querySelector('#b-collect')?.addEventListener('click', () => { close(); finishWithMoment(id); });
  m.querySelector('#b-now')?.addEventListener('click', () => {
    const job = building(id); if (!job) return;
    const cost = finishNowCost(job);
    if (!spendGlass(cost, 'finish_building')) { close(); premiumSheet(); return; }
    job.ends = Date.now(); save(); close(); finishWithMoment(id);
  });
  m.querySelector('#sluice-take')?.addEventListener('click', () => { takeSluice(); close(); render(); });
  m.querySelector('#b-go')?.addEventListener('click', () => { close(); if (id === 'gate') openRaidSend(); else if (d.go === 'hold') go('rift'); else go(d.go as Tab); });
}
// Where the next-step ring sits in the scene.
const STEP_TARGET: Partial<Record<Tab | 'hold', string>> = { forge: 'furnace', map: 'gate', chests: 'vault', squad: 'hall', hold: 'hold' };
function homeView() {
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
  const canOpen = canOpenKind('hero');
  const giftBadge = giftsReady(), raidBadge = raidsReady();
  // v13: shortcuts; the red badge appears only when something can be claimed. v16 adds Raids and Upgrades.
  const quick = (id: string, label: string, art: string, badge = 0, tabT?: Tab) =>
    `<button class="qb ${badge ? 'has' : ''}" ${tabT ? `data-tab="${tabT}"` : `id="${id}"`} aria-label="${label}${badge ? ', ready to claim' : ''}"><span class="qb-sock">${SIDE_IC.has(label) ? `<img class="qb-ic" src="/img/v31/side-${label === 'Grow' ? 'build' : label.toLowerCase()}.webp?v=2" alt="" draggable="false">` : img(`${art}-sm`, 'qb-ic', '')}</span><span class="qb-l">${label}</span>${badge ? '<b class="badge claim" aria-hidden="true"></b>' : ''}</button>`;
  if (!coachVisit && !coachSeen()) coachVisit = true;
  const en = energy();
  const overlays = `<button class="hub-rift" data-tab="rift" aria-label="Enter the Rift, ${en} of ${energyCap()} energy"><img class="hr-ic" src="/img/v31/dock-rift.webp?v=2" alt=""><span><b>Enter the Rift</b><small>${en >= RUN_COST ? `${en}/${energyCap()} energy` : `Next run in ${fmtLeft(msUntil())}`}</small></span></button>
    <div class="hubq left">${quick('q-gift', 'Gifts', 'ic-gift', giftBadge)}${use3d() ? '' : bl('gate') ? quick('q-raid', 'Raids', 'ic-raids', raidBadge) : ''}${quick('q-up', 'Upgrades', '')}${use3d() ? quick('q-build', 'Grow', '') : ''}${quick('', 'Story', '', 0, 'story')}${quick('q-nb', 'Neighbours', '')}</div>
    ${use3d() && !coachVisit ? stripHTML(goalNow()) : ''}${coachVisit ? `<button class="guide" id="guide">
      ${lead ? img(heroCut(lead), 'g-hero', '') : ''}<span class="bubble"><b>${st.text}</b><small>${st.sub}</small></span></button>` : ''}`;
  // v15: the Town in 3D (town3d.ts). Plaques are real buttons the 3D layer moves onto their plots; a tap on the
  // island clicks the same button, so every handler below stays the one the painted hub used.
  if (use3d()) {
    const upIds = (['keep', 'furnace', 'hall', 'gate', 'tower', 'sluice', ...landIds()] as BId[]).filter(id => upgradeGate(id).ok);
    const bestUp = upIds.includes(ring as BId) ? ring as BId : upIds.sort((a, b) => bGold(a, bl(a) + 1) - bGold(b, bl(b) + 1))[0];
    const tBtn = (id: BId) => {
      const d = bDef(id), l = bl(id), b = building(id), g = upgradeGate(id), locked = !l && bl('keep') < d.opens;
      // Something to take (a finished upgrade, ore, a haul) is a suffix on the plaque itself, not a chip above it.
      const take = id === 'gate' && ((S.raid && raidDone() && !raidAlert()) || raidsReady()) ? 'Haul ready' : b && Date.now() >= b.ends ? 'Finish' : !b && id === 'sluice' && l && sluiceStore().ore ? 'Collect' : '';
      const tag = take ? '' : id === 'gate' && S.raid && raidAlert() ? '<span class="btag alert">Event</span>'
        : b ? buildBar(b)
        : id === 'gate' && S.raid ? '<span class="btag timer-static">On a raid</span>'
        : '';
      // v18: the best upgrade's arrow sits inside its plaque (a brass glyph), not as a chip over the next building.
      const dot = !take && !tag && g.ok && l ? (id === bestUp ? `<i class="upg" aria-hidden="true">${svg('<path d="M12 19V6M6 11l6-6 6 6"/>', 14)}</i>` : '<i class="updot" aria-hidden="true"></i>') : '';
      const sfx = take ? `<em class="take" aria-hidden="true">${take}</em>` : '';
      return `<div class="t3l" data-pick="${id}"><button class="tb ${locked ? 'locked' : ''}" data-b="${id}" aria-label="${d.name}, ${l ? `level ${l}` : locked ? `opens at Keep level ${d.opens}` : 'ready to build'}${b ? (Date.now() >= b.ends ? ', upgrade ready to finish' : `, upgrading, ${fmtTime(b.ends - Date.now())} left`) : ''}${!b && g.ok ? ', can upgrade now' : ''}${id === 'gate' && l ? '. Send heroes on raids' : ''}">${tag}
        ${locked ? `<span class="lockpin">${svg(ICON.lock, 12)}</span>` : `<span class="plaque ${l >= B_MAX ? 'max' : ''} ${take ? 'has-take' : ''}"><b>${d.name.replace('Riftwatch ', '')}</b>${l ? `<i>${l}</i>` : '<small>Build</small>'}${dot}${sfx}</span>`}</button></div>`;
    };
    return `<section class="riftside t3on">
    <div class="t3" id="t3"><div class="t3-labels">
      ${(['keep', 'furnace', 'hall', 'gate', 'tower', 'sluice', ...landIds()] as BId[]).map(tBtn).join('')}
      ${LAND[landStage()] ? `<div class="t3l" data-pick="land"><button class="tb" id="land-next" aria-label="New land, ${LAND[landStage()].name}: docks at Keep level ${LAND[landStage()].keep}, yours is ${bl('keep')}"><span class="plaque landq"><b>New land</b><small>Keep ${bl('keep')} of ${LAND[landStage()].keep}</small></span></button></div>` : ''}
      ${islePlots() < ISLE_PLOTS && (S.hold?.runs ?? 0) > 0 ? `<div class="t3l" data-pick="pad"><button class="tb" id="pad-next" aria-label="Next plot: ${S.land?.bits ?? 0} of ${landNeed(S.land?.pieces ?? 0)} Driftstone"><span class="plaque landq"><i class="g38-ds" aria-hidden="true"></i><b>${S.land?.bits ?? 0}/${landNeed(S.land?.pieces ?? 0)}</b></span></button></div>` : ''}
      <div class="t3l" data-pick="market"><button class="tb" data-tab="market" aria-label="Market"><span class="plaque"><b>Market</b></span></button></div>
      <div class="t3l" data-pick="plot"><button class="tb" id="hordiy" aria-label="Hordiy the Surveyor, on the last plot">${bl('keep') >= 6 ? '<span class="plaque"><b>Listening Well</b></span>' : '<span class="npcpin">!</span>'}</button></div>
      <div class="t3l t3-vault" data-pick="vault"><div id="chestart" class="chest-stage hub-chest" aria-hidden="true"><div class="plinth"></div>${img('chest-sm', 'chest-img', '')}<div class="burst"></div></div>
        ${canOpen ? `<button class="tb" id="hub-open" aria-label="Open the Hero chest. Temple of Keys: ${heroCh()} ${heroCh() === 1 ? 'Hero chest' : 'Hero chests'}"><span class="plaque has-take"><b>Temple of Keys</b><em class="take" aria-hidden="true">Open${heroCh() > 1 ? ` ×${heroCh()}` : ''}</em></span></button>`
          : `<button class="tb vault-obj" data-tab="chests" aria-label="Temple of Keys: the Hero chest"><span class="plaque"><b>Temple of Keys</b></span></button>`}</div>
      <div class="t3l" data-pick="relics"><button class="tb" data-tab="relics" aria-label="Relic Hall: ${relicCount()} of ${RELICS.length} relics found"><span class="plaque"><b>Relic Hall</b>${relicNew() ? '<i class="updot" aria-hidden="true"></i>' : ''}</span></button></div>
      ${(() => { // v23: one bubble for all ready taps, on the front-most one, with the total they hold
        const rdy = (t: { lv: number; t: number }) => tapStored(t) >= TAP_RATE[t.lv] * TAP_HOURS / 4, lead = (S.taps ?? []).filter(rdy).sort((a, b) => (S.town?.pos?.[a.id]?.[1] ?? 0) - (S.town?.pos?.[b.id]?.[1] ?? 0))[0]?.id;
        return (S.taps ?? []).map(t => { const ready = t.id === lead, st = ready ? tapsStored() : tapStored(t); return `<div class="t3l" data-pick="${t.id}"><button class="tb" data-tap="${t.id}" aria-label="${ready ? `Rift Tap, level ${t.lv}: collect ${tapsStored()} Rift Dust` : `Rift Tap, level ${t.lv}, ${st} Rift Dust stored`}"><span class="plaque tapq tl${t.lv} ${ready ? 'has-take' : ''}"><b>Rift Tap</b><i>${t.lv}</i>${ready ? `<em class="take" aria-hidden="true"><img src="${ART('ic-dust-sm')}" alt="">+${st}</em>` : ''}</span></button></div>`; }).join(''); })()}
    </div></div>
    ${overlays}
  </section>`;
  }
  return `<section class="riftside">
    ${img('hub-tall', 'scene-fill tall', '')}${img('hub-wide', 'scene-fill wide', '')}
    <div class="scene">
      ${img('hub-tall', 'scene-bg tall', '')}${img('hub-wide', 'scene-bg wide', '')}<span class="rift-breath" aria-hidden="true"></span>
      ${(['keep', 'hall', 'tower', 'sluice', ...landIds()] as BId[]).map(bBtn).join('')}
      <button class="bld" data-tab="market" style="${pos(PLOTS.market)}" aria-label="Market">${img(`b-market-${marketStage()}-sm`, 'b-art', '')}<span class="plaque"><b>Market</b></span></button>
      ${(['gate', 'furnace'] as BId[]).map(bBtn).join('')}
      <button class="bld empty ${bl('keep') >= 6 ? '' : 'locked'} npc-plot" id="hordiy" style="${pos(PLOTS.plot)}" aria-label="Hordiy the Surveyor, on the last plot">${img(bl('keep') >= 6 ? 'ui-plot-open-sm' : 'ui-plot-locked-sm', 'b-art plot', '')}${img('npc-hordiy-sm', 'npc', '')}${bl('keep') >= 6 ? '<span class="plaque"><b>Listening Well</b></span>' : ''}</button>
      <div class="vault-spot ${ring === 'vault' ? 'ring' : ''}" style="${pos(VAULT_POS)}">
        <button class="vault-obj" data-tab="chests" aria-label="Temple of Keys: ${S.chests} ${S.chests === 1 ? 'chest' : 'chests'}, ${S.bkeys ?? 0} Guild ${(S.bkeys ?? 0) === 1 ? 'key' : 'keys'}${S.keys ? `, ${S.keys} bought` : ''}"><div id="chestart" class="chest-stage hub-chest"><div class="plinth"></div>${img('chest-sm', 'chest-img', '')}<div class="burst"></div></div>${S.chests ? `<b class="badge">${S.chests}</b>` : ''}</button>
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
  const seen = +(S.flags.land ?? 0), fresh = new Set(LAND.slice(seen, landStage()).flatMap(x => x.ids));
  const out: import('./town3d').TownPlot[] = (['keep', 'furnace', 'hall', 'gate', 'tower', 'sluice', ...landIds()] as BId[]).map(id => {
    const l = bl(id), b = building(id), ready = !!b && Date.now() >= b.ends, lv = ready ? l + 1 : l, locked = !l && !b && bl('keep') < bDef(id).opens;
    return { key: id, kind: id === 'keep' ? 'big' : 'bld', art: lv ? ART(`b-${id}-${stageOf(lv)}-sm`) : !locked ? ART(`b-${id}-1-sm`) : undefined, scale: lv ? stageScale(lv) : 1, lv: Math.max(1, l),
      state: locked ? 'locked' : b ? (ready ? 'ready' : 'building') : l ? 'built' : 'empty', ring: ring === id, fresh: fresh.has(id) };
  });
  out.push({ key: 'market', kind: 'bld', art: ART(`b-market-${marketStage()}-sm`), scale: [1, 1.12, 1.24][marketStage() - 1], state: 'built' });
  out.push({ key: 'plot', kind: 'npc', art: ART('npc-hordiy-sm'), state: bl('keep') >= 6 ? 'empty' : 'locked' });
  out.push({ key: 'vault', kind: 'bld', art: ART(`b-vault-${stageOf(Math.max(1, bl('keep')))}-sm`), scale: 1.12, state: 'built', ring: ring === 'vault' }); // v20: the chest waits inside the Temple of Keys
  out.push({ key: 'relics', kind: 'bld', art: ART('b-relics-1-sm'), state: 'built' });
  if (townPos()) for (const t of S.taps ?? []) if (S.town?.pos?.[t.id]) out.push({ key: t.id, kind: 'tap', art: `/img/v22/b-tap-${t.lv}.webp?v=1`, state: 'built' });
  return out;
}
// v16: the island grows. Keep 3 and Keep 5 each raise new land with two buildings; the first Town visit after
// that eases the camera out over the new ground, then Hordiy says what the land is for.
const landStage = () => LAND.filter(x => bl('keep') >= x.keep).length;
function landIds(): BId[] { return LAND.slice(0, landStage()).flatMap(x => x.ids); }
// v17: the card waits its turn: it opens only when no other window is up (the coach bar hides while it is open, see
// v16fix.css), and the land counts as seen only once the card has really been shown.
let landPending = false;
function landSeen() {
  const seen = +(S.flags.land ?? 0), now = landStage(); if (now <= seen || landPending) return;
  landPending = true;
  const x = LAND[now - 1]; sfx('land');
  const show = (n: number) => {
    if (tab !== 'home') { landPending = false; return; }
    if (document.querySelector('.modal')) { if (n < 40) setTimeout(() => show(n + 1), 1500); else landPending = false; return; }
    landPending = false; S.flags.land = now; save();
    const m = modal(`<div class="panel npc-card land-card"><button class="iconbtn x" id="hx" aria-label="Close">${svg(ICON.close, 18)}</button>${img('npc-hordiy-sm', 'npc-art', '')}<div><h2>${x.name}</h2><small class="muted">Hordiy the Surveyor</small><p>${x.line}</p><button class="btn heat" id="land-ok">${x.ids.length ? `Build the ${bDef(x.ids[0]).name}` : 'See the new plots'}</button></div></div>`);
    const close = () => closeModal(m);
    m.querySelector('#hx')?.addEventListener('click', close);
    m.querySelector('#land-ok')?.addEventListener('click', () => { close(); setTimeout(() => x.ids.length ? app.querySelector<HTMLElement>(`[data-b="${x.ids[0]}"]`)?.click() : growNow(), 260); });
  };
  setTimeout(() => show(0), reduced() ? 300 : 2600);
}
// v21 build anywhere: the player's spots and the shard's size go to the 3D island; a long press or the sheet's Move lifts a building.
// v23 (owner rule): the shard grows a row of cells at a time. Keep milestones give rows for sure; land pieces from the
// Rift add one row each, up to LAND_MAX, and each piece needs more Driftstone than the one before.
const LAND_MAX = 8;
const landNeed = (pieces: number) => 2 + pieces * 2;
// v38: one full set of Driftstone always clears one plot; the first two rocks from the Keep bring 1 and 2 more. Eight
// plots lie on the island, two on the rock that docks at Keep 7.
const ISLE_PLOTS = 8, PLOTS_FROM_LAND = [0, 1, 3, 3];
const shardStage = () => PLOTS_FROM_LAND[landStage()] + Math.min(LAND_MAX, S.land?.pieces ?? 0);
const islePlots = () => Math.min(ISLE_PLOTS, 2 + shardStage());
const openPlots = () => islePlots() + (landStage() >= 3 ? 2 : 0);
/** Driftstone is certain at the latest on every third run that reaches room 5 (the very first one brings it too). */
const STONE_SURE = 3, stoneSure = () => S.land ? Math.max(1, STONE_SURE - (S.land.dry ?? 0)) : 1;
const TAP_RATE = [0, 4, 8, 14], TAP_HOURS = 8, TAP_MAX = 3;
const tapCost = (n: number) => Math.round(150 * Math.pow(1.6, n));
const tapUp = (lv: number) => ({ gold: 300 * lv * lv, dust: 30 * lv });
const tapStored = (t: { lv: number; t: number }, now = Date.now()) => Math.floor(Math.min(TAP_RATE[t.lv] * TAP_HOURS, TAP_RATE[t.lv] * (now - t.t) / 3600000));
const tapsStored = () => (S.taps ?? []).reduce((a, t) => a + tapStored(t), 0);
function collectTaps() {
  const n = tapsStored(); if (!n) return 0;
  const now = Date.now();
  for (const t of S.taps ?? []) { const got = tapStored(t, now); if (got) t.t = TAP_RATE[t.lv] * TAP_HOURS <= got ? now : t.t + got / TAP_RATE[t.lv] * 3600000; }
  S.dust = (S.dust ?? 0) + n; save(); sfx('coin'); track('taps_collected', { dust: n, taps: S.taps?.length ?? 0 }); return n;
}
/** the custom (build anywhere) plan is on once anything was moved, a Tap was built, or land came back */
const townPos = () => S.town?.pos ?? ((S.taps?.length || S.land?.pieces) ? {} : null);
function buildTap() {
  if (!town3d || tab !== 'home') return;
  const n = S.taps?.length ?? 0, cost = tapCost(n);
  if (S.gold < cost) { toast(`You need ${cost} gold for a Rift Tap.`); return; }
  if (!S.town?.pos) { S.town = { ...(S.town ?? {}), pos: {} }; town3d.setLayout({}, shardStage()); }
  const id = `tap${Date.now().toString(36)}`, spot = town3d.freeSpot(id);
  if (!spot) { toast(islePlots() < ISLE_PLOTS ? 'Every open plot is taken. Driftstone from the Rift clears another.' : 'Every plot is taken.'); return; }
  S.gold -= cost; (S.taps ??= []).push({ id, lv: 1, t: Date.now() }); S.town.pos = { ...S.town.pos, [id]: spot }; save(); render();
  track('tap_built', { n: n + 1 });
  setTimeout(() => startMove(id, { title: 'New Rift Tap', done: () => { const lv = document.getElementById('tap-live') ?? Object.assign(document.body.appendChild(document.createElement('div')), { id: 'tap-live', className: 'sr-live' }); lv.setAttribute('role', 'status'); lv.textContent = `Rift Tap built. It fills with Rift Dust over ${TAP_HOURS} hours.`; }, cancel: () => {
    S.taps = (S.taps ?? []).filter(t => t.id !== id); if (S.town?.pos) delete S.town.pos[id]; S.gold += cost; save(); render(); } }), 500);
}
function tapSheet(id: string) {
  const t = (S.taps ?? []).find(x => x.id === id); if (!t) return;
  const st = tapStored(t), up = t.lv < TAP_MAX ? tapUp(t.lv) : null, can = !!up && S.gold >= up.gold && (S.dust ?? 0) >= up.dust;
  const m = modal(`<div class="panel bsheet v16"><button class="iconbtn x" id="bx" aria-label="Close">${svg(ICON.close, 18)}</button>
    <div class="bs-top"><img class="bs-thumb" src="/img/v22/b-tap-${t.lv}.webp?v=1" alt="" decoding="async">
      <div><h2>Rift Tap</h2><p class="bs-lvl">Level ${t.lv}</p><p class="bs-what">Draws Rift Dust from the seam under the shard.</p></div></div>
    <p class="bs-fx">${TAP_RATE[t.lv]} dust an hour, holds ${TAP_RATE[t.lv] * TAP_HOURS}${up ? `.<br>Level ${t.lv + 1}: ${TAP_RATE[t.lv + 1]} an hour, holds ${TAP_RATE[t.lv + 1] * TAP_HOURS}.` : '.'}</p>
    <div class="bs-store">${st || tapsStored() ? `<span>Stored <b>${st}</b> Rift Dust</span><button class="btn teal sm" id="tap-take">${(S.taps ?? []).length > 1 ? 'Collect all' : 'Collect'}</button>` : `<span>Empty. It refills over ${TAP_HOURS} hours.</span>`}</div>
    <div class="bs-act">${up ? `<button class="btn primary big" id="tap-up" ${can ? '' : 'disabled'}>${can ? `Level ${t.lv + 1} for ${fmtN(up.gold)} gold, ${fmtN(up.dust)} dust` : (S.gold < up.gold && (S.dust ?? 0) < up.dust ? 'Need more gold and dust' : S.gold < up.gold ? 'Need more gold' : 'Need more dust')}</button>` : '<p class="bs-max">Highest level</p>'}</div>
    <button class="ec-link bs-move" id="tap-move">Move the Rift Tap</button></div>`);
  const close = () => closeModal(m);
  m.querySelector<HTMLButtonElement>('#bx')!.onclick = close;
  { const tb = m.querySelector<HTMLButtonElement>('#tap-take'); if (tb) tb.onclick = () => { const n = collectTaps(); close(); render(); if (n) toast(`+${n} Rift Dust`); }; }
  m.querySelector<HTMLButtonElement>('#tap-up')?.addEventListener('click', () => { if (!up) return; collectTaps(); S.gold -= up.gold; S.dust = (S.dust ?? 0) - up.dust; t.lv++; save(); sfx('equip'); track('tap_upgraded', { lv: t.lv }); close(); render(); toast(`Rift Tap reached level ${t.lv}.`); });
  m.querySelector<HTMLButtonElement>('#tap-move')!.onclick = () => { close(); startMove(id, { title: 'Move the Rift\u00a0Tap' }); };
}
function landGrew() {
  const ld = S.land; if (!ld || (ld.seen ?? 0) >= ld.pieces) return;
  ld.seen = ld.pieces; save(); sfx('land'); town3d?.showPad?.(); toast('The mist lifted: a new plot is open. Grow has room for a Rift Tap.', 'epic');
}
// ---------- v38: what opens next ----------
const THUMB = (id: BId) => id === 'keep' ? `/img/v30/keep-thumb${stageOf(Math.max(1, bl('keep')))}.webp?v=1` : `/img/v31/thumb-${id}.webp?v=3`;
/** What a Keep level brings besides the higher cap: the same list on the Keep's sheet, in Grow and on the land card. */
function keepOpens(k: number): Opens[] {
  const land = LAND.find(l => l.keep === k), out: Opens[] = [];
  if (land) out.push({ name: `New land: ${land.name.toLowerCase()}`, what: land.ids.length ? 'A rock with room for two buildings' : 'A rock with two more plots for Rift Taps', art: LAND_ART[LAND.indexOf(land)] });
  for (const d of BUILDINGS) if (d.opens === k) out.push({ name: d.name, what: BUILD_WHAT[d.id] ?? d.what, art: THUMB(d.id) });
  if (k === 5) out.push({ name: 'A second builder', what: 'Two buildings go up at once', art: '/img/v32/scaffold.webp?v=1' });
  if (k === 6) out.push({ name: 'The Listening Well', what: 'A new story chapter with Hordiy', art: '/img/v31/thumb-tap.webp?v=3' });
  if (!out.length) out.push({ name: `Level ${k} for every building`, what: 'No building rises above the Keep', art: THUMB('keep') });
  return out;
}
const warmed = new Set<Tab>();
const LAND_ART = ['/img/v30/land-south.webp?v=1', '/img/v30/land-far.webp?v=1', '/img/v30/land-far.webp?v=1'];
const runGo = (label = 'Start a run') => ({ label, run: () => go('rift') });
/** Where to look for one kind of ore: raids bring only their own three, a run brings any of the eight. */
const oreFrom = (el: El, r: Rarity) => `${['Often', 'Sometimes', 'Rarely', 'Very rarely'][r]} from a raid to ${RIFTS.filter(x => x.els.includes(el)).map(x => x.name).join(' or ')}${r > 1 ? ', best in Resource chests' : ''}`;
/** The one goal the Town works towards: the next Keep level, and past the last one the next floor's power. */
function goalNow(): Goal {
  const l = bl('keep'), next = l + 1, job = building('keep');
  if (l >= B_MAX) {
    const h = leadHero(), d = Math.min(10, holdState().depth), need = needPower(d), have = h ? heroPower(h) : 0;
    return { title: `Floor ${d}: ${theFloor(d)}`, opens: [{ name: d < 10 ? `Floor ${d + 1}` : 'The last guardian', what: 'Better ore and more gold in every room', art: THUMB('gate') }], needs: [{ icon: svg(ICON.bolt, 18), name: 'Hero power', have, need }], ready: have >= need, share: Math.min(1, have / need), strip: `Floor ${d} asks for ${need} power`,
      go: have >= need ? runGo() : { label: 'Get stronger', run: () => strongerSheet(d) } };
  }
  const opens = keepOpens(next), ore = bOre(next), first = opens[0].name, el = bDef('keep').el;
  const needs: Need[] = [{ icon: '<i class="coin"></i>', name: 'Gold', have: S.gold, need: bGold('keep', next), from: 'Runs, gifts and selling in the Market' }, { icon: '<i class="dust"></i>', name: 'Rift Dust', have: S.dust ?? 0, need: bDust('keep', next), from: 'Rift Taps, runs and gifts' }];
  if (ore) needs.push({ icon: matImg(el), name: `${RARITY[ore[0]]} ${ELEMENTS[el].name.toLowerCase()} ore`, have: oreHave(el, ore[0]), need: ore[1], from: oreFrom(el, ore[0]) });
  const ready = needs.every(x => x.have >= x.need), share = needs.reduce((a, x) => a + Math.min(1, x.have / x.need), 0) / needs.length;
  const toKeep = (label: string) => ({ label, run: () => buildingSheet('keep') });
  if (job) { const done = Date.now() >= job.ends; return { title: `Keep level ${next} is going up`, line: done ? 'The work is done.' : `${fmtTime(job.ends - Date.now())} left.`, opens, needs: [], ready: done, share: done ? 1 : Math.max(0, 1 - (job.ends - Date.now()) / Math.max(1, job.starts ? job.ends - job.starts : bTime('keep', next))), strip: done ? `Keep ${next} is ready: ${first}` : `Keep ${next} is going up`, go: toKeep(done ? 'Finish the Keep' : 'See the Keep') }; }
  const lack = needs.find(x => x.have < x.need);
  return { title: `Next: Keep level ${next}`, opens, needs, ready, share: ready ? 1 : Math.min(0.99, share), strip: ready ? `Raise the Keep to level ${next}` : `Keep ${next} needs ${needs.filter(x => x.have < x.need).map(x => `${fmtN(x.need - x.have)} ${x === needs[0] ? 'gold' : x === needs[1] ? 'dust' : 'ore'}`).join(', ')}`,
    go: ready ? toKeep('Raise the Keep') : lack === needs[2] && bl('gate') ? { label: 'Send a raid for ore', run: () => openRaidSend() } : runGo() };
}
function wells(): Wells {
  const used = S.taps?.length ?? 0, open = openPlots(), cost = tapCost(used), more = islePlots() < ISLE_PLOTS, room = used < open;
  return { used, open, max: ISLE_PLOTS + 2, bits: S.land?.bits ?? 0, need: more ? landNeed(S.land?.pieces ?? 0) : 0, sure: stoneSure(), cost, run: runGo(),
    build: room && S.gold >= cost ? { label: `Build a Rift Tap for ${fmtN(cost)} gold`, run: buildTap } : undefined,
    warn: (() => { const k = bl('keep') + 1, g = k <= B_MAX ? bGold('keep', k) : 0, short = g - (S.gold - cost); return g && !building('keep') && short > 0 ? `That leaves you ${fmtN(short)} gold short of Keep&nbsp;level&nbsp;${k}.` : undefined; })(),
    why: !room ? (more ? 'Every open plot is taken. Clear the next one with Driftstone.' : landStage() < 3 ? 'Every open plot is taken. Two more come with Keep level 7.' : 'Every plot is taken.') : `A new Tap costs ${fmtN(cost)} gold. You need ${fmtN(cost - S.gold)} more.` };
}
function growNow() {
  const k = bl('keep'), hs = holdState(), best = Math.max((hs.rooms ?? {})[1] ?? 0, hs.depth > 1 ? floorRooms(false) : 0), town: GrowRow[] = [], rift: GrowRow[] = [];
  for (const d of BUILDINGS) if (!bl(d.id) && k >= d.opens && !building(d.id)) town.push({ art: THUMB(d.id), name: d.name, what: BUILD_WHAT[d.id] ?? d.what, at: 'Its plot is ready.', go: { label: 'Build', run: () => buildingSheet(d.id) } });
  for (let n = k + 2; n <= B_MAX && town.length < 4; n++) { const o = keepOpens(n)[0]; if (o.name.startsWith('Level')) continue; const all = keepOpens(n); town.push({ art: o.art, name: o.name, what: all.length > 1 ? `With ${all.slice(1).map(x => x.name).join(', ')}` : o.what, at: `Keep level ${n}`, have: k, need: n }); }
  const add = (r: GrowRow | false) => { if (r) rift.push(r); };
  add(!isOpen('squad') && { art: '/img/v31/dock-heroes.webp?v=2', name: 'Heroes', what: 'Levels, gear and superpowers', at: 'Reach room 5 on floor 1, or play three runs', have: Math.max(Math.min(5, best) / 5, Math.min(3, hs.runs) / 3) * 100, need: 100, go: runGo('Run') });
  add(!isOpen('forge') && { art: '/img/v31/dock-forge.webp?v=2', name: 'The Forge', what: 'Gear from ore, at no gold', at: 'Bring back any ore from a run', go: runGo('Run') });
  add(!isOpen('chests') && { art: '/img/v31/dock-temple.webp?v=2', name: 'Temple of Keys', what: 'New heroes', at: 'Win a chest: beat the guardian of your first run', go: runGo('Run') });
  if (hs.depth < 10) add({ art: '/img/v31/dock-rift.webp?v=2', name: `Floor ${hs.depth + 1}`, what: `${FLOORS[hs.depth]}. Better ore and more gold`, at: `Clear floor ${hs.depth}, or reach room ${REACH_OPEN} three times`, have: Math.max(((hs.rooms ?? {})[hs.depth] ?? 0) / floorRooms(false), (hs.r8?.[hs.depth] ?? 0) / 3) * 100, need: 100, go: runGo('Run') });
  add(!deepOpen() && { art: '/img/v31/dock-rift.webp?v=2', name: 'Deep run', what: '50 rooms, two supply chests at the end', at: 'Clear floor 1' });
  add(!endlessOpen() && { art: '/img/v31/dock-rift.webp?v=2', name: 'Endless', what: 'Hold out as long as you can', at: 'Clear floor 2' });
  add(isOpen('chests') && !canOpenKind('hero') && { art: '/img/v31/dock-temple.webp?v=2', name: 'Hero chest', what: 'Guild keys come from guild levels, daily tasks and three duel wins a day', at: `${Math.min(HERO_KEYS, S.bkeys ?? 0)} of ${HERO_KEYS} Guild keys`, have: S.bkeys ?? 0, need: HERO_KEYS });
  growSheet({ goal: goalNow(), town, rift, wells: wells() });
}
function landNext() {
  const i = landStage(), l = LAND[i]; if (!l) return;
  landSheet({ name: l.name, art: LAND_ART[i], opens: keepOpens(l.keep).slice(1).concat(l.ids.length ? [] : [{ name: 'Two plots for Rift Taps', what: 'More Rift Dust while you are away', art: '/img/v31/thumb-tap.webp?v=3' }]), keep: l.keep, at: bl('keep'), go: { label: 'Go to the Keep', run: () => buildingSheet('keep') } });
}
/** "Get stronger": every step the player can take now, the most power for the least first. */
function strongerSheet(depth: number) {
  const h = leadHero(); if (!h) { go('squad'); return; }
  const name = h.name.split(',')[0], steps: (Plan['steps'][number] & { w: number })[] = [], locked: string[] = [];
  const spare = S.items.filter(i => !worn(i.id) && !listed(i.id) && canWear(i, h));
  const best = new Map<string, number>(); for (const i of spare) { const on = S.items.find(x => x.id === kit(h)[i.slot]), up = itemPower(i) - (on ? itemPower(on) : 0); if (up > (best.get(i.slot) ?? 0)) best.set(i.slot, up); }
  const wear = [...best.values()].reduce((a, b) => a + b, 0), mats = Object.values(S.mats).reduce((a, b) => a + b, 0), l = h.lvl ?? 1, c = lvlCost(h);
  if (isOpen('squad')) {
    if (wear > 0) steps.push({ w: 1000, icon: svg('<path d="M12 19V6M6 11l6-6 6 6"/>', 20), what: `Wear better gear on ${name}`, gain: `+${wear}`, cost: 'Free', go: { label: 'Equip', run: () => { autoEquip([h]); save(); render(); } } });
    if (l < lvlCap()) steps.push({ w: S.gold >= c.gold && (S.dust ?? 0) >= c.dust ? 500 : 60, icon: '<i class="dust"></i>', what: `Level ${name} up to ${l + 1}`, gain: `+${growOf(h)}`, cost: `${fmtN(c.gold)} gold, ${c.dust} dust`, go: { label: 'Open', run: () => openHero(h.id) } });
    else if (bl('hall') < B_MAX) steps.push({ w: 300, icon: svg(ICON.lock, 18), what: `${name} is at level ${l} of ${lvlCap()}`, gain: `${lvlCap() + 3}`, cost: `Hall of Oaths level ${bl('hall') + 1} raises the limit`, go: { label: 'Go', run: () => { go('home'); setTimeout(() => buildingSheet('hall'), 350); } } });
    steps.push({ w: 200, icon: '<i class="coin"></i>', what: 'Train attack, health and more', gain: '+1 to +5', cost: 'Gold and dust, a lucky strike counts more', go: { label: 'Open', run: () => upgradesSheet('heroes', h.id) } });
  } else locked.push('Heroes open at room 5 of floor 1.');
  if (isOpen('forge')) { if (mats >= 2) steps.push({ w: 700, icon: svg('<path d="M4 9h11a4 4 0 004-3h1v4a5 5 0 01-5 5v2h2v3H7v-3h2v-2a6 6 0 01-5-6z"/>', 20), what: 'Forge gear', gain: '+10 to +30', cost: `You have ${mats} ore, no gold needed`, go: { label: 'Forge', run: () => go('forge') } }); else locked.push('Bring ore back to forge gear.'); }
  else locked.push('The Forge opens with your first ore.');
  if (isOpen('chests')) steps.push({ w: canOpenKind('hero') ? 650 : 40, icon: svg(ICON.key, 20), what: 'Find a rarer hero', gain: `+${GROW[2]} to +${GROW[4]} a level`, cost: canOpenKind('hero') ? 'You can open a Hero chest now' : `${Math.min(HERO_KEYS, S.bkeys ?? 0)} of ${HERO_KEYS} Guild keys`, go: { label: 'Temple', run: () => go('chests') } });
  planSheet({ hero: name, have: heroPower(h), need: needPower(depth), steps: steps.sort((a, b) => b.w - a.w).slice(0, 5), locked });
}
const MOVE_NAME: Record<string, string> = { market: 'Market', vault: 'Temple of Keys', relics: 'Relic Hall', plot: 'Listening Well' };
function startMove(key: string, o: { title?: string; say?: string; done?: () => void; noCancel?: boolean; cancel?: () => void } = {}) {
  if (!town3d || tab !== 'home') return;
  document.querySelector('.t3-movebar')?.remove();
  const name = key.startsWith('tap') ? 'Rift Tap' : MOVE_NAME[key] ?? bDef(key as BId)?.name ?? 'Building';
  const bar = document.createElement('div'); bar.className = 't3-movebar'; bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-label', o.title ?? `Move ${name}`);
  const sayOk = o.say ?? town3d.moveSay ?? 'Pick open ground, or drag it.';
  bar.innerHTML = `<p><b>${o.title ?? `Move ${name}`}</b><span id="mv-say">${sayOk}</span></p><div>${o.noCancel ? '' : '<button class="btn" id="mv-no">Cancel</button>'}<button class="btn primary" id="mv-ok">Place here</button></div>`;
  app.appendChild(bar);
  const ok = bar.querySelector<HTMLButtonElement>('#mv-ok')!, say = bar.querySelector<HTMLElement>('#mv-say')!;
  ok.disabled = true;
  // the first move opens the whole shard: the island switches to the build-anywhere plan before the building lifts
  const fresh = !S.town?.pos; if (fresh) town3d.setLayout({}, shardStage());
  const lift = () => {
    if (!town3d || !bar.isConnected) return;
    const started = town3d.beginMove(key, free => { ok.disabled = !free; say.textContent = free ? sayOk : town3d?.moveSay ?? 'No room there. Try open ground.'; });
    if (!started) bar.remove();
  };
  if (fresh) setTimeout(lift, 450); else lift();
  const done = (commit: boolean) => {
    const spot = town3d?.endMove(commit) ?? null; bar.remove();
    if (!spot && fresh) town3d?.setLayout(townPos(), shardStage());
    if (!spot && o.cancel) o.cancel();
    if (spot) { S.town = S.town ?? {}; S.town.pos = { ...(S.town.pos ?? {}), ...(town3d?.layoutNow?.() ?? {}), [key]: spot }; save(); sfx('equip'); track('building_moved', { key }); render(); if (o.done) o.done(); else toast(`${name} moved.`); }
  };
  ok.onclick = () => done(true); const no = bar.querySelector<HTMLButtonElement>('#mv-no'); if (no) no.onclick = () => done(false);
  ok.focus();
}
function mountTown() {
  const host = app.querySelector<HTMLElement>('#t3'); if (!host) return;
  if (town3d) { town3d.setLayout(townPos(), shardStage()); town3d.attach(host); town3d.update(townPlots()); landSeen(); landGrew(); return; }
  if (town3dLoading) return;
  town3dLoading = true;
  const fail = () => { town3dFailed = true; town3d?.dispose(); town3d = null; if (tab === 'home') render(); };
  // v29: the painted Town from the owner's key art; ?t3d brings back the v15-v28 3D island
  (new URLSearchParams(location.search).has('t3d') ? import('./town3d') : import('./town2d')).then(m => {
    town3d = m.createTown({
      reduced,
      onFail: fail,
      onPick: key => app.querySelector<HTMLElement>(`.t3l[data-pick="${key}"] button`)?.click(),
      onHold: key => startMove(key),
    });
    if (!town3d) { fail(); return; }
    if (holdRunning) { dropTown(); return; } // a run started while the Town was loading
    if (tab === 'home') mountTown();
  }).catch(fail).finally(() => { town3dLoading = false; });
}

// ---------- the Rift: the battle screen, next to Town in the dock ----------
// Each depth is a floor of fifty rooms (floorRooms(), rooms.ts), like a chapter: its own name and painting, a best room, six chests on the way.
// Names without an article; a sentence adds "the" (theFloor), so it never reads "Clear The Breach Deck".
const FLOORS = ['Breach Deck', 'Cinder Nave', 'Cable Catacombs', 'Choir of Wires', 'Slag Foundry', 'Drowned Reliquary', 'Lantern Spine', 'Glass Cloister', 'Hollow Engine', 'Heart of the Rift'];
const theFloor = (d: number) => 'the ' + FLOORS[d - 1];
// One line per floor, shown under its name on the Rift screen (same order as FLOORS).
const FLOOR_LINE = [
  'Where the capital fell. Its gate still holds.',
  'The cathedral burned a year. The ash is warm.',
  'Old tombs, new cables. Something feeds here.',
  'Wires strung like harps. Misstep, they sing.',
  'The capital\'s great forge. Nobody stokes it.',
  'Drowned saints. Keep to the walkways.',
  'Follow the lamps, not the voices.',
  'Violet glass walls. Minisol grows here.',
  'The city\'s clockwork heart. It still turns.',
  'The bottom. Every Heart beats in time here.',
];
const floorArt = (d: number) => `fl-${d}`;
// v26 chest track for the 20-room floor: four chests at rooms 5, 10, 15 and 20, each bigger than the last (the six
// chests of the old 50-room floor folded into four). Rare ore of the floor's element at 10 (one) and 20 (two).
interface Ms { at: number; gold: number; dust: number; ore?: El; oreN?: number; glass?: number }
const FLOOR_EL = (d: number) => (Object.keys(ELEMENTS) as El[])[(d - 1) % Object.keys(ELEMENTS).length];
const MS = (d: number): Ms[] => [
  { at: 5, gold: 60 + 20 * d, dust: 10 + 3 * d }, { at: 10, gold: 0, dust: 30 + 8 * d, ore: FLOOR_EL(d), oreN: 1, glass: 5 },
  { at: 15, gold: 160 + 50 * d, dust: 40 + 10 * d }, { at: 20, gold: 300 + 100 * d, dust: 60 + 15 * d, ore: FLOOR_EL(d), oreN: 2, glass: 15 },
];
const msWhat = (m: Ms) => [m.ore && `${m.oreN === 2 ? 'two' : 'a'} Rare ${ELEMENTS[m.ore].name.toLowerCase()} ore`, m.gold && `${m.gold} gold`, m.dust && `${m.dust} dust`, m.glass && `${m.glass} Minisol`].filter(Boolean).join(', ');
// The next depth also opens after three delves that reach this room (room 8 of 10 before v16).
const REACH_OPEN = 16;
// Room gold: the rift pays piles that grow over the first decade; a 50-room floor would pay about 8 times a 10-room one.
// This brings a full floor to about 2.5 times the old pay. The tutorial floor (10 rooms) keeps full pay.
const ROOM_GOLD_K = 0.6; // v26: floors are 20 rooms, so each room pays twice what it did on the 50-room floor
// Delve gold comes from the gold banked in cleared rooms; this rate keeps a floor 1 clear near its v12 pay.
const BANK_RATE = 1; // the rift's room piles are already in real gold, Gold tooth and depth included
// v16: the Long watch talent adds an hour of patrol per level.
const patrolMax = () => (12 + talent('patrol')) * 3600_000;
const QUICK_PATROL = 1 * 3600_000; // one hour of patrol for a run's worth of energy
// Patrol pays by how far the player has reached: a floor's worth per floor below the open one plus the best room on it,
// counted in tenths of a 50-room floor so the rate stays where it was with 10-room floors.
const reach = () => { const hs = holdState(), F = floorRooms(false); return ((Math.min(10, hs.depth) - 1) * F + ((hs.rooms ?? {})[Math.min(10, hs.depth)] ?? 0)) * 10 / F; };
const patrolRate = () => { const p = Math.max(1, reach()); return { gold: Math.round(10 + 1.5 * p), dust: Math.round(2 + 0.2 * p) }; }; // per hour
function patrolHaul() {
  const hs = holdState(); if (hs.patrol === undefined) return { gold: 0, dust: 0, ms: 0 };
  if (hs.patrol > Date.now()) hs.patrol = Date.now();
  const ms = Math.max(0, Math.min(patrolMax(), Date.now() - hs.patrol)), r = patrolRate();
  return { gold: Math.floor(r.gold * ms / 3600_000), dust: Math.floor(r.dust * ms / 3600_000), ms };
}
function readyMs() {
  const hs = holdState(), got = hs.ms ?? [], out: string[] = [];
  for (let d = 1; d <= Math.min(10, hs.depth); d++) { const best = (hs.rooms ?? {})[d] ?? 0; for (const m of MS(d)) if (best >= m.at && !got.includes(`${d}:${m.at}`)) out.push(`${d}:${m.at}`); }
  return out;
}
function collectables() {
  const ph = patrolHaul(), ms = readyMs(), builds = S.builds!.filter(b => Date.now() >= b.ends);
  const raid = raidDone(), exped = !!S.exped && Date.now() >= S.exped.ends, qr = raidsReady();
  return { ph, ms, builds, raid, exped, qr, any: ph.gold > 0 || ms.length > 0 || builds.length > 0 || raid || exped || qr > 0 };
}
let viewDepth = 0;
const RV_YAW = 0.9; // three-quarter view, facing the player
function riftView() {
  const hs = holdState(), afford = canRun(), open = Math.min(10, hs.depth), F = floorRooms(false), got = hs.ms ?? [];
  const first = !hs.runs;
  // v17: every floor is on the row; floors past the open one show locked, with what opens them
  if (!viewDepth || viewDepth > 10) viewDepth = Math.min(open, Math.max(1, +(S.flags.lastDepth ?? open)));
  if (first) viewDepth = 1;
  const hero = leadHero();
  const col = collectables(), ph = col.ph, r8 = hs.r8?.[open] ?? 0;
  const floors: RsFloor[] = Array.from({ length: first ? 1 : 10 }, (_, i) => {
    const d = i + 1, best = (hs.rooms ?? {})[d] ?? 0, ms = MS(d), locked = d > open;
    // v16: chests sit evenly along the rail (rooms 5 and 10 would touch at a true scale); the fill follows the same steps
    const railAt = (r: number) => { let a = 0, pa = 0; for (let k = 0; k < ms.length; k++) { const b = ms[k].at, pb = (k + 1) / ms.length * 100; if (r <= b) return pa + (pb - pa) * (r - a) / Math.max(1, b - a); a = b; pa = pb; } return 100; };
    return { d, name: FLOORS[i], line: FLOOR_LINE[i], art: ART(floorArt(d)), best, rooms: F, rec: needPower(d), fill: Math.min(100, railAt(best)), locked,
      lock: d === open + 1 ? `Clear ${theFloor(open)}, or reach room ${REACH_OPEN} there three times (${r8} of 3).` : `Opens after ${theFloor(d - 1)}.`,
      chests: ms.map(m => { const id = `${d}:${m.at}`, done = got.includes(id); return { id, at: m.at, what: msWhat(m), state: done ? 'done' : best >= m.at ? 'ready' : '', pos: railAt(m.at) } as RsChest; }) };
  });
  const extra = [col.ms.length && `${col.ms.length} ${col.ms.length === 1 ? 'chest' : 'chests'}`, col.builds.length && `${col.builds.length} ${col.builds.length === 1 ? 'build' : 'builds'}`, (col.raid || col.qr) && 'raid haul', col.exped && 'expedition'].filter(Boolean) as string[];
  const gather = extra.length > 0; // patrol alone is collected by the Patrol button itself
  const d0 = rollDay(), taskBadge = !d0.paid && dailyAllDone();
  const pr = patrolRate(), haul = [ph.gold && `${ph.gold} gold`, ph.dust && `${ph.dust} dust`].filter(Boolean).join(' and ');
  const left: RsSide[] = first ? [] : [
    gather ? { key: 'collect', label: 'Collect', icon: img('ic-hold-sm', '', ''), badge: true, ember: true, aria: `Collect all: ${[haul, ...extra].filter(Boolean).join(', ')}` }
      : { key: 'patrol', label: 'Patrol', icon: img('ic-hold-sm', '', ''), ring: Math.min(1, ph.ms / patrolMax()), aria: `Patrol: ${haul || 'nothing yet'} gathered. Fills for up to ${Math.round(patrolMax() / 3600_000)} hours. Tap to collect` },
    { key: 'quick', label: 'Quick', icon: svg(ICON.bolt, 24), aria: `Quick patrol: ${RUN_COST} energy for one hour of patrol, ${pr.gold} gold and ${pr.dust} dust` },
    { key: 'tasks', label: 'Tasks', icon: svg('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5"/>', 24), badge: taskBadge, aria: `Daily tasks${taskBadge ? ', reward ready' : ''}` },
  ];
  const modes: RsSide[] = first ? [] : [
    { key: 'duel', label: 'Duels', icon: svg('<path d="M4 4l10.5 10.5M20 4L9.5 14.5"/><path d="M12 17l5-5M7 12l5 5M15 15l4.5 4.5M9 15l-4.5 4.5"/>', 24), aria: 'Duels: fight one rival, hero against hero. No energy needed' },
    ...(deepOpen() ? [{ key: 'deep', label: 'Deep run', icon: svg('<path d="M6 4l6 5 6-5"/><path d="M6 10l6 5 6-5"/><path d="M6 16l6 5 6-5"/>', 24), aria: `Deep run: ${floorRooms(false, true)} rooms, far tougher${(holdState().deep ?? 0) ? `, your best is room ${holdState().deep}` : ''}` }] : []),
    ...(endlessOpen() ? [{ key: 'endless', label: 'Endless', icon: svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', 24), aria: 'Endless: survive as long as you can and keep what you pick up' }] : []),
  ];
  const tw = twistOf(dayKey());
  const right: RsSide[] = first ? [] : [
    { key: 'twist', label: 'Today', icon: svg('<path d="M12 3a9 9 0 109 9"/><path d="M12 7v5l3 2"/><path d="M17 3l1 2.5L20.5 6.5 18 7.5 17 10l-1-2.5L13.5 6.5 16 5.5z"/>', 24), aria: `Today in the Rift: ${tw.name}. ${tw.text}` },
    ...(bl('gate') ? [{ key: 'raids', label: 'Raids', icon: img('ic-raids-sm', '', ''), badge: raidsReady() > 0, aria: `Raids${raidsReady() ? ', a haul is ready' : ''}` }] : []),
  ];
  rsModel = { floors, cur: viewDepth - 1, first, hero: hero && { name: hero.name.split(',')[0], power: heroPower(hero), cut: img(heroCut(hero), 'rs-cut', '') },
    canRaise: isOpen('squad'), start: { afford, cost: RUN_COST, wait: fmtLeft(msUntil()) }, left, right, modes };
  return riftScreen(rsModel, RS_DEPS);
}
let rsModel: RsModel | null = null;
const RS_DEPS: RsDeps = { svg, lock: ICON.lock, bolt: svg(ICON.bolt, 18), chest: img('chest-sm', '', '') };
/** v37: how the Rift behaves today, and what comes next. */
function twistSheet() {
  const t = twistOf(dayKey());
  const m = modal(`<div class="panel ec-sheet twsheet"><div class="ec-head"><h2>Today: ${t.name}</h2><button class="iconbtn x" id="tx" aria-label="Close">${svg(ICON.close, 18)}</button></div>
    <p class="tw-main">${t.text}</p><p class="tw-tip">${t.tip}</p>
    <ul class="tw-next">${[1, 2].map(n => { const q = twistOf(dayKey(), n); return `<li><b>${n === 1 ? 'Tomorrow' : 'The day after'}</b><span>${q.name}. ${q.text}</span></li>`; }).join('')}</ul>
    <p class="hu-note">The Rift changes at midnight, the same way for every guild. Duels stay as they are.</p></div>`);
  m.querySelector('#tx')!.addEventListener('click', () => closeModal(m)); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') closeModal(m); });
}
function patrolCollect() {
  const p = patrolHaul(); if (!p.gold && !p.dust) { toast(`Hordiy's chain-men are still out on the edge. They gather gold and dust for up to ${Math.round(patrolMax() / 3600_000)} hours.`); return; }
  const pg = capGold(p.gold); S.gold += pg; S.dust = (S.dust ?? 0) + p.dust; holdState().patrol = Date.now(); save(); sfx('coin'); render(); toast(`Patrol back: +${pg} gold, +${p.dust} dust`);
}
function bindRiftScreen() {
  if (!rsModel) return;
  const hero = leadHero();
  bindRift(app, rsModel, RS_DEPS, {
    art: bindArt,
    floor: d => { viewDepth = d; if (d <= Math.min(10, holdState().depth)) { S.flags.lastDepth = d; save(); } sfx('tap'); },
    start: riftStart, claim: claimMilestone, raise: () => strongerSheet(viewDepth), gear: () => { openGear(); go('squad'); },
    hero: () => { holdState().mode = 'delve'; holdStart(); },
    locked: msg => toast(msg),
    side: k => ({ collect: collectAll, patrol: patrolCollect, quick: quickPatrol, gifts: giftSheet, tasks: tasksSheet, raids: () => openRaidSend(), twist: twistSheet,
      duel: () => openDuels(DUEL), endless: () => { holdState().mode = 'hold'; holdStart(); }, deep: () => { holdState().mode = 'deep'; holdStart(); } } as Record<string, () => void>)[k]?.(),
    mountHero: host => { const mu = hero && heroModel(hero); if (mu) stage3d(host, mu, { clip: 'idle', spin: 0, drag: false, tilt: 0.12, zoom: 2.1 }).then(st => { if (st) st.pivot.rotation.y = RV_YAW; }); },
  });
}
function riftStart() {
  const hs = holdState(), hero = leadHero();
  if (!hero) { toast('All your heroes are away. Wait for the expedition.', 'warn'); return; }
  const first = !hs.runs;
  if (!first && viewDepth > Math.min(10, hs.depth)) return; // a locked tunnel: its Start says why
  // v16: not enough energy opens the energy sheet (gifts, a Minisol refill, or a practice run) instead of starting.
  if (!first && !canRun()) { energySheet({ practise: () => holdRun(hero, viewDepth || 1, true, false, 'delve') }); return; }
  hs.mode = 'delve';
  const go2 = () => holdRun(hero, first ? 1 : viewDepth || 1, false, first, 'delve');
  const card = document.querySelector<HTMLElement>('.rs');
  // The one moment of this screen: the hero walks into the tunnel as its depths rush up.
  // While it plays, the other buttons on the screen are off so a second tap cannot start anything else.
  if (card && !reduced()) {
    if (card.classList.contains('descend')) return;
    card.classList.add('descend'); sfx('tap');
    document.querySelectorAll<HTMLButtonElement>('.rs button').forEach(b => b.disabled = true);
    setTimeout(go2, 620);
  } else go2();
}
// Pays one floor chest. Returns what it gave, or null when it was claimed already or not reached.
function payMs(id: string): Ms | null {
  const hs = holdState(), [d, at] = id.split(':').map(Number);
  if ((hs.ms ??= []).includes(id) || ((hs.rooms ?? {})[d] ?? 0) < at) return null;
  const m = MS(d).find(x => x.at === at); if (!m) return null;
  hs.ms.push(id); S.gold += m.gold; S.dust = (S.dust ?? 0) + m.dust; if (m.ore) { addMat(m.ore, 1, m.oreN ?? 1); S.flags.oreRun = true; }
  if (m.glass) S.glass = (S.glass ?? 0) + m.glass;
  track('chest_opened', { kind: 'floor', depth: d, at });
  return m;
}
function claimMilestone(id: string) {
  const m = payMs(id); if (!m) return;
  save(); sfx('coin'); buzz(30);
  const b = document.querySelector<HTMLElement>(`[data-ms="${id}"]`);
  if (b && !reduced()) { b.classList.add('pop'); setTimeout(render, 650); } else render();
  toast(m.ore ? `+${m.oreN ?? 1} Rare ${ELEMENTS[m.ore].name}` : [m.gold && `+${m.gold} gold`, m.dust && `+${m.dust} dust`, m.glass && `+${m.glass} Minisol`].filter(Boolean).join(', '));
}
// Collect all: patrol, ready floor chests and finished builds in one tap; a finished raid or expedition opens its haul after.
function collectAll() {
  const c = collectables(), hs = holdState(); let gold = 0, dust = 0, ore = 0;
  if (c.ph.gold || c.ph.dust) { const pg = capGold(c.ph.gold); S.gold += pg; S.dust = (S.dust ?? 0) + c.ph.dust; hs.patrol = Date.now(); gold += pg; dust += c.ph.dust; }
  let glass = 0;
  for (const id of c.ms) { const m = payMs(id); if (m) { gold += m.gold; dust += m.dust; glass += m.glass ?? 0; if (m.ore) ore += m.oreN ?? 1; } }
  for (const b of c.builds) finishBuild(b.id, true);
  const raids = c.qr ? collectAllRaids() : [];
  save(); sfx('coin'); buzz(30); track('collect_all', { chests: c.ms.length, builds: c.builds.length, raid: c.raid, raids: raids.length });
  const parts = [gold && `+${gold} gold`, dust && `+${dust} dust`, glass && `+${glass} Minisol`, ore && `+${ore} Rare ore`, c.builds.length && `${c.builds.length} ${c.builds.length === 1 ? 'upgrade' : 'upgrades'} done`, raids.length && `${raids.length} ${raids.length === 1 ? 'raid' : 'raids'} back`].filter(Boolean);
  render(); if (parts.length) toast(parts.join(', '));
  if (c.raid) loot(); else if (c.exped) takeExped();
}
function quickPatrol() {
  if (!spendEnergy(RUN_COST)) { energySheet(); return; }
  const r = patrolRate(), g = capGold(Math.round(r.gold * QUICK_PATROL / 3600_000)), du = Math.round(r.dust * QUICK_PATROL / 3600_000);
  S.gold += g; S.dust = (S.dust ?? 0) + du; save(); sfx('coin'); track('quick_patrol', { gold: g });
  render(); toast(`Quick patrol: +${g} gold, +${du} dust`);
}
// ---------- Hold the Rift ----------
// One hero against endless waves. Energy limits rewarded runs; without enough you can still practise.
const KIT: Record<HeroClass, { hp: number; spd: number; atk: string }> = {
  smith: { hp: 1.15, spd: 0.95, atk: 'Hammer arc around you' }, hacker: { hp: 0.9, spd: 1, atk: 'Rune bolt that jumps to a second enemy' },
  hunter: { hp: 1, spd: 1.1, atk: 'Long-range crossbow bolts' }, oracle: { hp: 1, spd: 1, atk: 'Crystal motes circle you' },
  warden: { hp: 1.3, spd: 0.9, atk: 'Shield bash that pushes back' }, medic: { hp: 1.1, spd: 1, atk: 'Salve flask that splashes and heals you' },
  scout: { hp: 0.9, spd: 1.15, atk: 'Twin daggers, very fast' },
};
// v16: raised from 1,500 with the 50-room floors (a full floor pays about 2.5 times an old one).
const HOLD_GOLD_CAP = 2500;
// Every source of rift gold (runs, patrol, quick patrol, Collect all) counts toward the daily cap; past it, a quarter is paid.
function capGold(g: number) {
  const hs = holdState(), full = Math.max(0, Math.min(g, HOLD_GOLD_CAP - hs.gold));
  hs.gold += g; return full + Math.round((g - full) * 0.25);
}
const INFO = {
  gold: 'Gold: from runs, raids, guardians and sales. Spent on buildings, hero levels and the market. Never paid out in SOL.',
  dust: 'Rift Dust: from Rift runs, patrols and raids. Spent on buildings and hero levels. It cannot be traded.',
  keys: 'Guild keys: earned in play. One opens a supply chest, five open the Hero chest.',
  bought: 'Bridge keys, bought on the Market: one opens the Hero chest. Five Guild keys open the same chest with the same odds.',
};
const weekKey = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localDay(d.getTime()); };
function holdState() {
  const h = (S.hold ??= { depth: 1, best: {}, day: '', gold: 0, week: '', hearts: 0, keys: 0, runs: 0, r50: true });
  if (h.day !== dayKey()) { h.day = dayKey(); h.gold = 0; }
  if (h.week !== weekKey()) { h.week = weekKey(); h.hearts = 0; h.keys = 0; }
  // Saves from before floors had a best room: every floor below the open one counts as cleared.
  if (!h.rooms) { h.rooms = {}; for (let d = 1; d < h.depth; d++) h.rooms[d] = floorRooms(false); }
  // v13 moved the floor chests from rooms 5 and 10 to rooms 3, 6 and 10. A claimed room 5 chest counts as rooms 3 and 6 claimed; room 10 keeps its id.
  if (!h.ms13) { h.ms13 = true; const ms = (h.ms ??= []); for (const id of [...ms]) { const [d, at] = id.split(':').map(Number); if (at === 5) for (const a of [3, 6]) if (!ms.includes(`${d}:${a}`)) ms.push(`${d}:${a}`); } }
  // v16: floors grew from 10 rooms to 50. Once: a cleared floor stays cleared, any other best room scales by five,
  // and every new floor chest at or below the scaled best counts as taken (the old chests paid for that ground).
  if (!h.r50) {
    h.r50 = true; const F = floorRooms(false), ms = (h.ms ??= []);
    // only ground whose old chest was actually claimed counts as paid: unclaimed old chests stay claimable as new ones
    for (const k of Object.keys(h.rooms)) { const d = +k, v = h.rooms[d] ?? 0; h.rooms[d] = v >= 10 ? F : v * 5;
      const paid = 5 * Math.max(0, ...ms.filter(id => id.startsWith(`${d}:`)).map(id => +id.split(':')[1]).filter(a => a <= 10));
      for (const m of MS(d)) if (m.at <= Math.min(paid, h.rooms[d]) && !ms.includes(`${d}:${m.at}`)) ms.push(`${d}:${m.at}`); }
  }
  // v26: floors went from 50 rooms to 20. Once: best rooms scale by 2/5 (a cleared floor stays cleared), and a new
  // chest counts as taken when an old chest at least as far along the floor (2.5 times its room) was claimed.
  if (!h.r20) {
    h.r20 = true; const ms = (h.ms ??= []);
    for (const k of Object.keys(h.rooms ?? {})) { const d = +k, v = h.rooms![d] ?? 0; h.rooms![d] = v >= 50 ? 20 : Math.floor(v * 2 / 5);
      const old = ms.filter(id => id.startsWith(`${d}:`)).map(id => +id.split(':')[1]), top = Math.max(0, ...old);
      for (let i = ms.length - 1; i >= 0; i--) if (ms[i].startsWith(`${d}:`)) ms.splice(i, 1);
      for (const m of MS(d)) if (top >= m.at * 2.5 || (top >= 50 && m.at <= 20)) ms.push(`${d}:${m.at}`); }
    for (const k of Object.keys(h.r8 ?? {})) h.r8![+k] = 0;
  }
  return h;
}
const heroHp = (h: Hero) => Math.round((100 + 4 * heroPower(h)) * KIT[h.cls].hp);
const heroAtk = (h: Hero) => Math.round(10 + 0.6 * heroPower(h));
const powerOf = (h: Hero) => POWERS[h.hid ?? COMMON_HERO[h.cls]] ?? POWERS[COMMON_HERO[h.cls]];
function holdStart() {
  if (holdRunning || document.querySelector('.holdpick')) return;
  const hs = holdState();
  const pool = runPool();
  if (!pool.length) { toast('All your heroes are away. Wait for them to come back.', 'warn'); return; }
  let lead = leadHero()!, depth = Math.min(hs.depth, Math.max(1, +(S.flags.lastDepth ?? hs.depth)));
  const first = !hs.runs;
  let mode: 'delve' | 'hold' | 'deep' = hs.mode === 'deep' && deepOpen() ? 'deep' : endlessOpen() ? (hs.mode === 'deep' ? 'delve' : hs.mode ?? 'delve') : 'delve';
  const draw = () => {
    const sel = lead, p = powerOf(sel), team = heroPower(sel), floor = mode === 'deep' ? deepDepth() : first ? 1 : depth, need = needPower(floor), short = teamShort(floor, team);
    if (m) dropStages(m);
    m.innerHTML = `<div class="panel holdpick"><button class="iconbtn x" id="hx" aria-label="Close">${svg(ICON.close, 18)}</button>
      <div class="hp-mode" role="radiogroup" aria-label="Mode" ${endlessOpen() || deepOpen() ? '' : 'hidden'}>${([['delve', 'Floor run', `${floorRooms(false)} rooms, a guardian in the last`, true], ['deep', 'Deep run', `${floorRooms(false, true)} rooms, far tougher`, deepOpen()], ['hold', 'Endless', 'Open field, no last room', endlessOpen()]] as [string, string, string, boolean][]).filter(x => x[3]).map(([k, n, sub]) => `<button role="radio" class="${mode === k ? 'on' : ''}" aria-checked="${mode === k}" data-m="${k}"><b>${n}</b><small>${sub}</small></button>`).join('')}</div>
      <p class="hp-lead">${mode === 'delve' ? 'Move to dodge. Stop to attack. Clear the room, take the gate.' : mode === 'deep' ? `Fifty rooms, foes as on floor ${deepDepth()}.${(hs.deep ?? 0) ? ` Your best: room ${hs.deep}.` : ''} Clear it for two guild chests.` : 'Survive as long as you can. You keep what you pick up.'}</p>
      ${first ? '' : `<p class="hp-need ${short > 1.02 ? 'low' : 'ok'}">${sel.name.split(',')[0]} has <b>${team}</b> power. ${mode === 'deep' ? 'The Deep run' : `Floor ${floor}`} asks for <b>${need}</b>${short > 1.02 ? `, so foes will be ${short >= 6 ? 'far too tough' : `${short.toFixed(1)} times tougher`}. Rare heroes grow fastest.` : '. You are strong enough.'}</p>`}
      <div class="hp-sel t${sel.rarity}" style="--tc:${TIER_COLOR[sel.rarity]}"><span class="hp-art3d m3d">${img(heroCut(sel), 'hp-art', '')}</span>
        <div><h3>${sel.name.split(',')[0]}</h3><p class="meta"><span>${TIER[sel.rarity]}</span><span>${CLASSES[sel.cls].name}</span><span>Power ${heroPower(sel)}</span></p>
        <p class="hp-stats"><span>Health <b>${heroHp(sel)}</b></span><span>Attack <b>${heroAtk(sel)}</b></span></p>
        <p class="hp-sp">${powImg(sel.hid, p.kind)}<b>${p.name}</b> ${p.text} <small>Every ${Math.max(3, p.cd - sel.rarity)}&nbsp;s.</small></p><p class="hp-atk">${KIT[sel.cls].atk}. ${p.passive}.</p></div></div>
      <div class="hp-row" role="listbox" aria-label="Hero">${pool.slice(0, 16).map(h => `<button class="hp-h t${h.rarity} ${h === sel ? 'on' : ''}" data-h="${h.id}" style="--tc:${TIER_COLOR[h.rarity]}" aria-label="${h.name}, power ${heroPower(h)}" aria-selected="${h === sel}">${img(heroArt(h), '', '')}<b>${heroPower(h)}</b></button>`).join('')}</div>
      ${first || mode === 'deep' ? '' : `<div class="hp-depth"><span>Floor</span>${Array.from({ length: Math.min(10, hs.depth) }, (_, i) => `<button class="dbtn ${i + 1 === depth ? 'on' : ''}" data-d="${i + 1}" aria-pressed="${i + 1 === depth}">${i + 1}</button>`).join('')}
        <small>${hs.depth < 10 ? `Clear floor ${hs.depth}, or reach room ${REACH_OPEN} there three times, to open floor ${hs.depth + 1}.` : 'All floors open.'}</small></div>`}
      <div class="hp-go"><span class="charges en-line">${boltIcon(18)}<b>${energy()}/${energyCap()}</b><small>${first ? 'First run is free' : `${RUN_COST} energy a run`}</small></span>
        <button class="btn primary big" id="hgo">${canRun() || first ? (mode === 'delve' ? 'Enter the Rift' : mode === 'deep' ? 'Start the Deep run' : 'Start endless') : `${RUN_COST} energy in ${fmtLeft(msUntil())}`}</button></div></div>`;
    bindArt(m);
    const mu = heroModel(sel); if (mu) stage3d(m.querySelector<HTMLElement>('.hp-art3d')!, mu, { clip: 'idle', spin: 0.4, drag: false, tilt: 0.1, zoom: 2.2 });
    m.querySelector('#hx')!.addEventListener('click', () => closeModal(m));
    m.querySelectorAll<HTMLButtonElement>('[data-h]').forEach(b => b.onclick = () => {
      lead = pool.find(x => x.id === b.dataset.h)!; hs.last = lead.id; save(); draw(); m.querySelector<HTMLElement>(`[data-h="${lead.id}"]`)?.focus(); });
    m.querySelectorAll<HTMLButtonElement>('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m as 'delve' | 'hold' | 'deep'; hs.mode = mode; draw(); m.querySelector<HTMLElement>(`[data-m="${mode}"]`)?.focus(); });
    m.querySelectorAll<HTMLButtonElement>('[data-d]').forEach(b => b.onclick = () => { depth = +b.dataset.d!; draw(); m.querySelector<HTMLElement>(`[data-d="${depth}"]`)?.focus(); });
    m.querySelector('#hgo')!.addEventListener('click', () => { closeModal(m); if (!first && !canRun()) { energySheet({ practise: () => holdRun(lead, depth, true, false, mode) }); return; } holdRun(lead, first ? 1 : depth, false, first, mode); });
  };
  const m = modal(''); m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') closeModal(m); });
  draw(); requestAnimationFrame(() => m.querySelector<HTMLElement>('#hgo')?.focus());
}
// Classes that have a rigged 3D model in public/models/heroes (Meshy, with idle, run and attack clips).
const HERO3D: HeroClass[] = ['smith', 'hacker', 'hunter', 'oracle', 'warden', 'medic', 'scout'];
// v17: every hero of a class stands as the class's model, told apart by tier: `t=` (the hero's rarity) gives the body a
// rim of tier colour and the weapon its tier's metal and runes (weapons3d.ts). Common heroes leave it out.
const heroModel = (h: { cls: HeroClass; hid?: string; rarity?: number; gear?: Record<string, string> }) => HERO3D.includes(h.cls) ? `/models/heroes/${(h.hid && HERO_BODY[h.hid]) || h.cls}.glb?v=3${h.rarity ? `&t=${h.rarity}` : ''}${h.hid && HERO_HUE[h.hid] ? `&hue=${HERO_HUE[h.hid]}` : ''}${h.hid && HERO_WEAPON[h.hid] ? `&w=${HERO_WEAPON[h.hid]}` : ''}${armOf(h)}` : undefined;
/** The equipped trade weapon, seen in the hero's hands. */
const armOf = (h: { gear?: Record<string, string> }) => { const i = h.gear?.weapon && S.items.find(x => x.id === h.gear!.weapon); return i && i.cls ? `&wt=${armTier(i.rarity)}` : ''; };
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
async function holdRun(h: Hero, depth: number, practice: boolean, tutorial: boolean, mode: 'delve' | 'hold' | 'deep' = 'delve') {
  if (holdRunning) return;
  holdRunning = true;
  dropTown();
  try { await holdRunInner(h, depth, practice, tutorial, mode); } finally { holdRunning = false; }
}
// v37: a duel. The rival's numbers come from the same rules as a player's hero of that trade and power.
const DUEL: DuelDeps = { hero: () => leadHero() as Hero | undefined, pool: () => runPool(), pick: h => { holdState().last = h.id; save(); render(); }, fight: (h, r) => { void duelRun(h as Hero, r); } };
const runHero = (h: Hero) => ({ hid: h.hid, name: h.name, cls: h.cls, art: ART(heroCut(h)), tier: h.rarity, power: heroPower(h), hpMul: KIT[h.cls].hp * (powerOf(h).passive.startsWith('Health +') ? 1 + parseInt(powerOf(h).passive.slice(8)) / 100 : 1), spdMul: KIT[h.cls].spd, sp: powerOf(h), startHp: (1 + bl('tower') / 100) * heroStats(h).hpMul, atkMul: heroStats(h).atkMul * (1 + 0.03 * bl('armory')), crit: heroStats(h).crit, aspd: heroStats(h).aspdMul, mspd: heroStats(h).mspdMul });
async function duelRun(h: Hero, r: Rival) {
  if (holdRunning) return; holdRunning = true; dropTown(); app.inert = true; track('duel_started', { hero: h.hid ?? h.cls, rival: r.hid });
  try {
    const { runRift, DUEL_HP } = await import('./rift').catch(() => { toast('The hall did not load. Check your connection and try again.', 'warn'); render(); return { runRift: null, DUEL_HP: 1 }; }); if (!runRift) return;
    await new Promise(f => setTimeout(f, 240)); app.inert = true; duelBegins(r); // the closing sheet has let go of the page by now
    const kit = KIT[r.def.cls], boost = 1 + 0.02 * ((h.lvl ?? 1) - 1) * 0.5;
    const out = await runRift({ hero: runHero(h), depth: 1, practice: true, tutorial: false, heartsLeft: 0, keysLeft: 0, mode: 'delve', floorName: 'The Oath Ring',
      duel: { name: r.def.name, hid: r.hid, cls: r.def.cls, art: ART(heroCut({ cls: r.def.cls, hid: r.hid })), tier: r.tier, hp: Math.round((100 + 4 * r.power) * kit.hp * DUEL_HP * boost), atk: (10 + 0.6 * r.power) * 0.55, spd: 235 * kit.spd, sp: r.sp, model: heroModel({ cls: r.def.cls, hid: r.hid, rarity: r.tier }) },
      enemyArt: i => i < 30 ? ART(`enemy-${i}-sm`) : `/img/v38/foe-${i}.webp`, arenaArt: ART('arena-sm'), groundArt: ART('rg-ground'), propArt: i => ART(`rp-${i}-sm`), iconArt: n => ART(`pw-icons${n}`), heroModel: heroModel(h), floorArt: ART(`${floorArt(1)}-sm`) });
    if (out.floorCleared) { const q = rollDay().done; q.duel = (q.duel ?? 0) + 1; }
    app.inert = false; duelResult(h, r, out.floorCleared, out.seconds, DUEL, capGold);
  } finally { holdRunning = false; app.inert = !!document.querySelector('.modal'); }
}
/** v37: a hero's superpower, tried out on foes that keep coming. Costs nothing, pays nothing. */
async function trialRun(id: string) {
  const h = S.heroes.find(x => x.id === id); if (!h || holdRunning) return; holdRunning = true; dropTown(); app.inert = true; track('power_tried', { hero: h.hid ?? h.cls });
  try {
    const mod = await import('./rift').catch(() => null); if (!mod) { toast('The practice hall did not load. Check your connection and try again.', 'warn'); render(); return; }
    await new Promise(f => setTimeout(f, 240)); app.inert = true;
    await mod.runRift({ hero: runHero(h), trial: true, depth: 1, practice: true, tutorial: false, heartsLeft: 0, keysLeft: 0, mode: 'delve', floorName: 'Practice hall',
      enemyArt: i => i < 30 ? ART(`enemy-${i}-sm`) : `/img/v38/foe-${i}.webp`, arenaArt: ART('arena-sm'), groundArt: ART('rg-ground'), propArt: i => ART(`rp-${i}-sm`), iconArt: n => ART(`pw-icons${n}`), heroModel: heroModel(h), floorArt: ART(`${floorArt(1)}-sm`) });
    render(); openHero(id);
  } finally { holdRunning = false; app.inert = !!document.querySelector('.modal'); }
}
async function holdRunInner(h: Hero, depth: number, practice: boolean, tutorial: boolean, mode: 'delve' | 'hold' | 'deep') {
  const hs = holdState();
  // ?debug3d room jumps are test runs: they cost nothing and pay nothing
  if (/[?&]debug3d/.test(location.search)) practice = true;
  if (!practice && !tutorial && !spendEnergy(RUN_COST)) { app.inert = false; document.querySelector('.rs.descend')?.classList.remove('descend'); render(); return; }
  app.inert = true;
  const runDepth = mode === 'deep' ? deepDepth() : depth;
  hs.last = h.id; S.flags.lastDepth = depth; save();
  track('hold_started', { depth, hero: h.hid ?? h.cls, practice, mode });
  sfx('tap');
  const { runRift } = await import('./rift');
  app.inert = true;
  const twist = tutorial ? undefined : twistOf(dayKey()); // the day it began decides, also past midnight
  const r = await runRift({
    hero: runHero(h),
    twist,
    short: tutorial ? 1 : teamShort(runDepth, heroPower(h)),
    goldMul: (1 + 0.25 * (depth - 1)) * (tutorial ? 1 : ROOM_GOLD_K) * (1 + 0.05 * talent('gold')) * (1 + 0.04 * bl('beacon')), depth: mode === 'deep' ? deepDepth() : depth, floorName: mode === 'deep' ? 'The Deep Run' : FLOORS[depth - 1],
    town: { spiritHeal: 0.04 * bl('shrine'), revive: bl('shrine') >= 3 ? 0.2 + 0.02 * bl('shrine') : 0, rerolls: bl('workshop') ? 1 + Math.floor((bl('workshop') - 1) / 3) : 0 }, practice, tutorial, heartsLeft: 2 - hs.hearts, keysLeft: 1 - hs.keys, enemyArt: i => i < 30 ? ART(`enemy-${i}-sm`) : `/img/v38/foe-${i}.webp`, arenaArt: ART('arena-sm'), groundArt: ART('rg-ground'), propArt: i => ART(`rp-${i}-sm`), iconArt: n => ART(`pw-icons${n}`), mode: mode === 'deep' ? 'delve' : mode, deep: mode === 'deep', heroModel: heroModel(h),
    floorArt: ART(`${floorArt((depth - 1) % FLOORS.length + 1)}-sm`), chestModel: '/models/chest/rift-chest.glb',
  });
  app.inert = false;
  if (mode !== 'hold') track('delve_finished', { depth, rooms: r.rooms, cleared: r.floorCleared, seconds: r.seconds, kills: r.kills });
  holdResult(h, mode === 'deep' ? deepDepth() : depth, practice, tutorial, r, mode, twist?.dust);
}
// The cheapest way to more power, named after three failed runs in a row.
function cheapestUpgrade(h: Hero): { text: string; tab: Tab; btn: string } | null {
  const name = h.name.split(',')[0];
  const free = S.items.filter(i => !worn(i.id) && !listed(i.id) && canWear(i, h) && !kit(h)[i.slot]).sort((a, b) => b.power - a.power)[0];
  if (free && isOpen('squad')) return { text: `Equip ${free.name} on ${name}: +${free.power} power, free.`, tab: 'squad', btn: 'Equip it' };
  const mats = Object.values(S.mats).reduce((a, b) => a + b, 0);
  if (mats >= 2 && isOpen('forge')) return { text: `Forge gear from your ${mats} ore. It costs no gold.`, tab: 'forge', btn: 'Open the Forge' };
  if ((h.lvl ?? 1) < lvlCap() && isOpen('squad')) { const c = lvlCost(h); return { text: `Level up ${name} for ${c.gold} gold and ${c.dust} dust: +${growOf(h)} power.`, tab: 'squad', btn: 'Level up' }; }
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
function flyDust(from: DOMRect[], n: number) {
  const dst = document.querySelector<HTMLElement>('.hud .chip[data-info="dust"]'), live = document.getElementById('tap-live') ?? Object.assign(document.body.appendChild(document.createElement('div')), { id: 'tap-live', className: 'sr-live' });
  live.setAttribute('role', 'status'); live.textContent = `+${n} Rift Dust`;
  const num = dst?.querySelector('b'); if (num && !reduced()) num.textContent = fmtN((S.dust ?? 0) - n); // the number lands with the dust
  const pulse = () => { if (num) num.textContent = fmtN(S.dust ?? 0); return dst?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)', filter: 'brightness(1.5)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'ease-out' }); };
  if (!dst) { toast(`+${n} Rift Dust`); return; }
  if (reduced()) { pulse(); return; }
  const b = dst.getBoundingClientRect();
  from.forEach((a, j) => { for (let i = 0; i < 4; i++) {
    const e = document.createElement('img'); e.src = ART('ic-dust-sm'); e.className = 'fly-loot'; e.alt = '';
    const x0 = a.left + 4 + i * 5, y0 = a.top - 4, dx = b.left + 16 - (x0 + 14), dy = b.top + b.height / 2 - (y0 + 14);
    e.style.left = `${x0}px`; e.style.top = `${y0}px`; document.body.appendChild(e);
    const an = e.animate([{ transform: 'translate(0,0) scale(.8)', opacity: 1 }, { transform: `translate(${dx * 0.4}px, ${dy * 0.5 - 30}px) scale(1.05)`, opacity: 1, offset: 0.45 }, { transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: 0.3 }],
      { duration: 640, delay: j * 90 + i * 50, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' });
    an.onfinish = () => e.remove(); setTimeout(() => e.remove(), 1600);
  } });
  setTimeout(pulse, 600 + from.length * 90);
}
function holdResult(h: Hero, depth: number, practice: boolean, tutorial: boolean, r: import('./rift').RunResult, mode: 'delve' | 'hold' | 'deep' = 'hold', dustMul = 1) {
  const hs = holdState(), deep = mode === 'deep', mult = 1 + 0.25 * (depth - 1), delve = mode === 'delve' || deep;
  const prevRooms = deep ? hs.deep ?? 0 : (hs.rooms ?? {})[depth] ?? 0, reached = r.floorCleared ? floorRooms(tutorial, deep) : r.rooms, prevBest = hs.best[depth] ?? 0;
  const record = !practice && (delve ? reached > prevRooms : r.seconds > prevBest);
  if (!delve && record) hs.best[depth] = r.seconds;
  // Legacy scoring for a rift build without banked gold: a cleared floor counts like 5:00 held, each of the 50 rooms like 6 s.
  const sec = delve ? (r.floorCleared ? 300 : r.rooms * 300 / floorRooms(false)) : r.seconds;
  const died = delve && !r.floorCleared && !r.left, lost = r.lostRoom ?? (died ? r.rooms + 1 : undefined);
  let gold = 0, dust = 0, chest = false, opened = 0, refund = false, landGot = 0, relicsGot: import('./relics').Relic[] = [];
  const ore: [El, Rarity][] = [], msGot: Ms[] = [];
  if (!practice) {
    hs.runs++;
    if (deep) hs.deep = Math.max(prevRooms, reached);
    else if (delve) { (hs.rooms ??= {})[depth] = Math.max(prevRooms, reached); if (hs.patrol === undefined) hs.patrol = Date.now(); }
    const goldt = 1 + 0.1 * r.picks.filter(p => p === 'goldt').length;
    // A delve pays exactly the gold banked in the HUD (the rift already applied the depth multiplier and Gold tooth).
    const raw = Math.round(delve && r.bankGold !== undefined ? BANK_RATE * r.bankGold : (0.05 * r.kills + 0.25 * sec) * mult * goldt);
    gold = capGold(Math.round(raw * (1 + relicGoldPct() / 100)));
    // v16: 1.25 dust a room (2.5 on the 10-room tutorial), so a 50-room floor pays about 2.5 times an old floor.
    dust = Math.round((r.kills / 25 + (delve ? (tutorial || !deep ? 2.5 : 1.25) * reached : sec / 12)) * mult * (1 + 0.06 * talent('dust') + relicDustPct() / 100) * dustMul);
    if (tutorial) { gold = Math.max(gold, 250); dust = Math.max(dust, 40); }
    const n = tutorial ? Math.max(r.ore, 4) : r.ore;
    for (let i = 0; i < n; i++) {
      const el = tutorial && i < 3 ? 'iron' : rnd() < 0.5 ? (RIFTS[new Date().getDate() % RIFTS.length].els[i % 3]) : pick(Object.keys(ELEMENTS) as El[]);
      const x = rnd(), rr: Rarity = x < 0.74 - 0.01 * (depth - 1) ? 0 : x < 0.96 ? 1 : x < 0.997 ? 2 : 3;
      addMat(el, rr); ore.push([el, rr]);
    }
    if (ore.length) S.flags.oreRun = true;
    if (delve && !tutorial) relicsGot = runRelics(depth, reached, r.floorCleared);
    // v23: a run that reached room 5 may bring back Driftstone; enough of it clears one more plot for a Rift Tap
    if (delve && !tutorial && reached >= 5 && islePlots() < ISLE_PLOTS && !(rnd() < 0.35 || stoneSure() <= 1)) (S.land ??= { pieces: 0, bits: 0 }).dry = (S.land?.dry ?? 0) + 1;
    else if (delve && !tutorial && reached >= 5 && islePlots() < ISLE_PLOTS) {
      const ld = (S.land ??= { pieces: 0, bits: 0 }); ld.bits++; ld.dry = 0; landGot = 1;
      if (ld.bits >= landNeed(ld.pieces)) { ld.bits -= landNeed(ld.pieces); ld.pieces++; landGot = 2; track('land_grown', { pieces: ld.pieces }); }
    }
    S.gold += gold; S.dust = (S.dust ?? 0) + dust; r.hearts = Math.max(0, Math.min(r.hearts, 2 - hs.hearts)); r.gkeys = Math.max(0, Math.min(r.gkeys, 1 - hs.keys));
    S.hearts += r.hearts; hs.hearts += r.hearts; S.bkeys = (S.bkeys ?? 0) + r.gkeys; hs.keys += r.gkeys;
    addXp(10 + (delve ? (tutorial ? 5 : deep ? 2 : 4) * reached : Math.floor(sec / 6)));
    // The next depth opens on a floor clear (or 4:00 held), or after three delves that reach room 40 (REACH_OPEN).
    if (!deep && depth === hs.depth && hs.depth < 10) {
      if (delve && reached >= REACH_OPEN && !r.floorCleared) (hs.r8 ??= {})[depth] = (hs.r8[depth] ?? 0) + 1;
      // the 10-room tutorial is not the 50-room floor: it never opens the next depth
      if (delve ? (r.floorCleared && !tutorial) || (hs.r8?.[depth] ?? 0) >= 3 : sec >= 240) { hs.depth++; opened = hs.depth; }
    }
    if (tutorial && r.floorCleared && !S.flags.tutChest) { S.flags.tutChest = true; addChests(1); chest = true; }
    else if (deep && r.floorCleared) { addChests(2); chest = true; }
    else if (!deep && !tutorial && (delve ? r.floorCleared : sec >= 300) && !(hs.c5 ??= []).includes(depth)) { hs.c5.push(depth); addChests(1); chest = true; }
    // v27b testnet trial: the guardian of floor 3 driven back gives the one hero chest a tester can earn
    if (delve && !deep && !tutorial && r.floorCleared && depth >= 3 && !S.flags.tnPass) { S.flags.tnPass = true; S.hchest = (S.hchest ?? 0) + 1; chest = true; setTimeout(() => toast('The guardian of floor 3 fell: a free Hero chest waits in the Temple.', 'epic'), 1800); }
    // Floor chests reached in this run open here; the track on the Rift screen keeps any left over.
    if (delve && !deep) for (const m of MS(depth)) if (reached >= m.at) { const p = payMs(`${depth}:${m.at}`); if (p) msGot.push(p); }
    if (delve) hs.fails = died ? (hs.fails ?? 0) + 1 : r.floorCleared ? 0 : hs.fails ?? 0;
    // Softer failure: once a day, a fall before room 2 is cleared gives the energy back.
    if (died && !tutorial && lost !== undefined && lost <= 1 && hs.refund !== dayKey()) { hs.refund = dayKey(); addEnergy(RUN_COST); refund = true; }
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
    for (const m of msGot) if (m.gold > 0 || m.dust > 0 || m.ore || m.glass) tile(`msc ${m.ore ? 'r1' : ''}`, `${m.ore ? matImg(m.ore) : img('chest-sm', 'mimg', '')}<small>${m.ore ? `Room ${m.at}: ${m.oreN === 2 ? '2 ' : ''}Rare ${ELEMENTS[m.ore].name.toLowerCase()}` : `Room ${m.at}: ${[m.gold && `+${m.gold} gold`, m.dust && `+${m.dust} dust`, m.glass && `+${m.glass} Minisol`].filter(Boolean).join(', ')}`}</small>`, m.ore ? RARITY_COLOR[1] : '#ffc247');
    if (r.hearts) tile('', `${img('heart-sm', 'mimg')}<small>Rift Heart</small>`);
    if (r.gkeys) tile('gkey', `<span class="mimg kicon">${svg(ICON.key, 40)}</span><small>Guild key</small>`);
    if (chest) tile('', `${img('chest-sm', 'mimg')}<small>Guild chest</small>`);
    if (landGot) tile('land', `<img class="mimg" src="/img/v20/town/crystals.webp?v=1" alt=""><small>${landGot === 2 ? 'New plot' : 'Driftstone'}</small><em>${landGot === 2 ? 'Room for a Rift Tap' : `${S.land?.bits ?? 0} of ${landNeed(S.land?.pieces ?? 0)} for new land`}</em>`, '#3fe6ff', landGot === 2 ? 'A row of land: the shard grows' : `Driftstone, ${S.land?.bits ?? 0} of ${landNeed(S.land?.pieces ?? 0)} for new land`);
    for (const x of relicsGot) tile(`relic t${x.r}`, `${relicImg(x, 'mimg')}<small>${x.name}</small><em>${x.fresh ? 'New ' : ''}${TIER[x.r]} relic</em>`, TIER_COLOR[x.r], `Relic: ${x.name}, ${TIER[x.r]}`);
  }
  const title = deep ? (r.floorCleared ? 'The Deep run, all 50 rooms' : record ? `Deep run, new best: room ${reached}` : r.left ? `Left the Deep run in room ${r.rooms + 1}` : `Lost in room ${lost ?? r.rooms + 1} of 50`) : delve ? (r.floorCleared ? (tutorial ? 'You drove the Breachguard back' : `${FLOORS[depth - 1]} cleared`) : record ? `New best: room ${reached}` : r.left ? `Left in room ${r.rooms + 1}` : `Lost in room ${lost ?? r.rooms + 1}`) : `${fmtSec(r.seconds)} held`;
  const notes = [
    practice ? `Practice run, no rewards. Energy comes back 1 every ${Math.round(regenMs() / 60_000)} minutes.` : '',
    refund ? 'Your energy is back. One early fall a day is free.' : '',
    tutorial && r.floorCleared ? `It retreats to room ${floorRooms(false)} of the Breach Deck. Beat it there and floor 2 opens.` : '',
    !practice && delve && !deep && r.floorCleared && depth === FLOORS.length ? 'The last guardian falls. There is one more chapter to read.' : '',
    !practice && deep && r.floorCleared ? 'Two supply chests wait in Heroes, under Inventory.' : '',
    !practice && delve && !deep && r.floorCleared && !tutorial ? (depth < FLOORS.length ? 'The way down is open. A floor gift waits in Gifts.' : 'A floor gift waits in Gifts.') : '',
    opened ? `Floor ${opened} is open: ${theFloor(opened)}.` : '',
    !practice && hs.gold > HOLD_GOLD_CAP ? `Past ${HOLD_GOLD_CAP.toLocaleString('en')} gold today, runs pay a quarter of their gold.` : '',
  ].filter(Boolean).map(t => `<p class="hr-note ${t.startsWith('Floor') ? 'epic' : ''}">${t}</p>`).join('');
  const m = modal(`<div class="panel holdres"><h2 class="${record || r.floorCleared ? 'best' : ''}">${title}</h2>${!delve && record && prevBest ? '<p class="hr-rec">New best</p>' : ''}
    ${tiles.length ? `<div class="haul-grid">${tiles.join('')}</div>` : ''}
    <dl class="hr-sum">${([['Foes beaten', r.kills], ['Powers used', r.supers], ['Close calls', r.calls], ['Time', fmtSec(r.seconds)]] as [string, string | number][]).map(([k, n]) => `<div><dt>${k}</dt><dd>${n}</dd></div>`).join('')}</dl>
    ${notes}
    ${tip ? `<div class="hr-tip"><p>${tip.text}</p>${tip.tab === 'forge' && ore.length && forgeable ? '' : `<button class="btn teal sm" id="hr-tip">${tip.btn}</button>`}</div>` : ''}
    <div class="bs-act">${!practice && delve && r.floorCleared && depth === FLOORS.length && chapterOpen('skip') ? '<button class="btn primary big" id="hr-read">Read "The skipped beat"</button>' : ''}${ore.length && forgeable ? `<button class="btn ${!practice && delve && r.floorCleared && depth === FLOORS.length ? 'ghost' : 'primary big'}" id="hr-forge">Forge with it</button>` : ''}<button class="btn ${ore.length && forgeable ? 'ghost' : 'primary big'}" id="hr-home">Back to the Rift</button></div></div>`);
  // The unlock toast waits until the result closes, and shows once.
  const leave = (t: Tab) => { flyLoot(m); closeModal(m); holdingToasts = false; if (t === 'rift') { tab = 'rift'; render(); } else go(t); if (newlyOpen.length) render(); };
  m.querySelector('#hr-forge')?.addEventListener('click', () => leave('forge'));
  m.querySelector('#hr-read')?.addEventListener('click', () => { leave('rift'); setTimeout(() => openStory('skip', true), 380); });
  m.querySelector('#hr-tip')?.addEventListener('click', () => leave(tip!.tab));
  m.querySelector('#hr-home')!.addEventListener('click', () => leave('rift'));
  render();
}
const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// v16: the task sheet shows the three tasks only; the daily gift ladder lives in the gift sheet (gifts.ts).
function tasksSheet() {
  const m = modal(`<div class="panel ec-sheet tsheet"><div class="ec-head"><h2>Today's tasks</h2><button class="iconbtn x" id="tx" aria-label="Close">${svg(ICON.close, 18)}</button></div>${todayHTML()}</div>`);
  m.querySelector('#tx')!.addEventListener('click', () => closeModal(m));
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') closeModal(m); });
  m.querySelector('#dpay')?.addEventListener('click', () => { claimTasks(); closeModal(m); render(); });
}
function claimTasks() {
  const d = rollDay(); if (d.paid || !dailyAllDone()) return; d.paid = true;
  S.bkeys = (S.bkeys ?? 0) + 1; S.gold += 60; track('daily_tasks_paid'); save(); sfx('good'); toast('Tasks done: a Guild key and 60 gold.', 'epic');
}

function todayHTML() {
  const d = rollDay(), all = dailyAllDone();
  return `<div class="ec-body"><ul class="ec-rows tk-list">${DAILY_TASKS.map(t => { const n = Math.min(t.n, d.done[t.k] ?? 0);
      return `<li class="${n >= t.n ? 'ok' : ''}"><span class="ec-what"><b>${t.t}</b><span class="tk-bar" aria-hidden="true"><i style="width:${n / t.n * 100}%"></i></span></span><span class="tk-n">${n >= t.n ? svg('<path d="M5 12.5l4.5 4.5L19 7"/>', 18) : `${n}/${t.n}`}</span></li>`; }).join('')}</ul>
    ${d.paid ? '<p class="ec-line">Done for today. New tasks tomorrow.</p>' : `<button class="btn ${all ? 'primary' : ''} big" id="dpay" ${all ? '' : 'disabled'}>${all ? 'Claim' : 'Finish all three'}${chips({ key: 1, gold: 60 })}</button>`}</div>`;
}

// Hero levels: +2 power each, paid in gold and Rift Dust. The Hall of Oaths sets how high they go.
const lvlCap = () => 3 + 3 * (S.bld?.hall ?? 0);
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
    if (l.kind === 'hero') S.heroes = S.heroes.filter(h => h.id !== l.ref); else { S.items = S.items.filter(i => i.id !== l.ref); takeOff(l.ref); }
    S.gold += net; sold++;
    (S.trades ??= []).unshift({ at: Date.now(), text: `Sold for ${l.price} gold (you got ${net} after the 5% fee).`, sig: l.sig });
    toast(`Sold on the market: +${net} gold`, 'epic');
  }
  if (sold) { S.listings = (S.listings ?? []).filter(l => l.sellAt !== -1); save(); }
  return sold;
}
// v21: a stronger piece than the one worn in some slot (the Heroes dock button gets a dot)
const bestFor = (h: Hero, slot: string) => S.items.filter(i => i.slot === slot && !listed(i.id) && canWear(i, h) && (wearerOf(i.id) ?? h) === h).sort((a, b) => itemPower(b) - itemPower(a))[0];
const wornIn = (h: Hero, slot: string) => S.items.find(i => i.id === h.gear?.[slot]);
const betterFor = (h: Hero) => SLOTS.some(k => { const b = bestFor(h, k), c = wornIn(h, k); return !!b && itemPower(b) > (c ? itemPower(c) : 0); });
const betterGear = () => [leadHero()].some(h => !!h && betterFor(h));
const listed = (id: string) => (S.listings ?? []).some(l => l.ref === id);
// v16: the Market is a marketplace grid (market.ts).
function marketView() { return marketView16(); }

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
      <p class="muted">Each guild level brings a gift and a Guild key. Squad power, the sum of your three strongest heroes, opens farther rifts.</p>
      <h3>Portrait</h3>
      <div class="ava-grid heroes">${[...new Map([...S.heroes].sort((a, b) => +(S.avatar === 'h:' + a.id) - +(S.avatar === 'h:' + b.id)).map(h => [h.hid ?? h.cls, h])).values()].map(h => `<button class="ava-pick t${h.rarity} ${S.avatar === 'h:' + h.id ? 'on' : ''}" data-ava="h:${h.id}" aria-label="${h.name}" aria-pressed="${S.avatar === 'h:' + h.id}">${heroFace(h)}</button>`).join('')}</div>
      <h3>Frame</h3>
      <div class="frames">${FRAME_NAME.map((n, i) => `<span class="frame-chip fr-${i} ${i === frameTier() ? 'on' : i > frameTier() ? 'next' : ''}"><i></i>${n}<small>${i > frameTier() ? `at level ${FRAME_AT[i]}` : i === frameTier() ? 'yours' : ''}</small></span>`).join('')}</div>
      <h3>Crest</h3>
      <p class="muted">Your crest colour flies on every building in your town.</p>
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
      <span class="node-tag">${locked ? svg(ICON.lock, 12) : ''}<b>${x.name}</b><small>${locked ? `Power ${p} of ${x.minPower}` : active ? (raidAlert() ? 'Needs you' : raidDone() ? 'Haul ready' : 'Raiding…') : `${x.seconds}s raid`}</small></span>
    </button>`;
  }).join('');
  const sel = openRift === '' ? null : openRift ?? r?.rift;
  const gl = bl('gate');
  return `${head('The Marches', 'Rift map', 'Pick a rift. Your top three heroes go.')}
  <div class="gate-strip">${img(`b-gate-${stageOf(Math.max(1, gl))}-sm`, 'gs-art', '')}<div><b>Raid Gate, level ${gl}</b><small>${gl ? `Raids ${4 * gl}% faster.` : 'Build it in Town.'}</small></div><button class="btn sm" id="gate-up">${building('gate') ? (Date.now() >= building('gate')!.ends ? 'Finish' : 'Building') : gl >= B_MAX ? 'Details' : 'Upgrade'}</button></div>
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
      <small class="kicker meta"><span>${x.minPower ? `Needs ${x.minPower} power` : 'Starter rift'}</span><span>${x.seconds}&nbsp;s raid</span></small>
      <h2>${x.name}</h2><p class="lore">${x.lore}</p>
      <div class="drops">${x.els.map(e => `<span class="drop">${matImg(e)}<small>${ELEMENTS[e].name}</small></span>`).join('')}</div>
      <p class="guardian-line">Guardian: <b>${GUARDIANS[x.id]?.name ?? 'unknown'}</b>. You fight it near the end of the raid. ${S.flags[`won-${x.id}`] ? 'One win in four leaves a chest.' : 'The first win always leaves a chest.'}</p>
      <div class="squadrow">${squad}<span class="sp">Squad power, your three strongest heroes <b>${p}</b></span></div>
      ${ally ? `<p class="allyname">Travelling with ${ally.guild}, led by ${ally.lead}</p>` : ''}
      ${here && r ? `
        <div class="progress ${raidAlert() ? 'paused' : ''}"><div id="prog"></div></div>
        ${fightAlert() ? `<button class="btn primary big pulse" id="fight">Fight the guardian</button>` : evAlert() ? `<button class="btn primary big pulse" id="event">Decide on the road</button>`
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
  if (tickEnergy() && !document.querySelector('.modal, .holdrun')) { save(); render(); }
  document.querySelectorAll<HTMLElement>('.btag.timer').forEach(e => { const left = +e.dataset.ends! - Date.now(); if (left <= 0 && !document.querySelector('.modal')) render(); else if (e.classList.contains('cbar')) { e.querySelector('b')!.textContent = fmtTime(Math.max(0, left)); e.querySelector('i')!.style.width = `${Math.max(2, Math.min(100, 100 * (1 - left / +e.dataset.total!)))}%`; } else e.textContent = fmtTime(Math.max(0, left)); });
  if (S.exped && !S.flags.exReady && Date.now() >= S.exped.ends) { S.flags.exReady = true; render(); toast('The expedition is back. Tap the Raid Gate in Town.', 'epic'); }
  const r = S.raid; if (!r || document.querySelector('.title, .story-play, .holdrun')) return; // road events wait until the front door closes
  if (r.ev && !r.ev.done && r.ev.paused === undefined && 1 - (r.ends - Date.now()) / r.total >= r.ev.at) {
    r.ev.paused = Math.max(0, r.ends - Date.now()); save(); buzz([60, 40, 60]); sfx('alert');
    render();
    if (tab === 'map') showEncounter(); else toast('Your squad stopped on the road. Tap the Raid Gate in Town.', 'warn');
    return;
  }
  if (raidAlert()) return;
  const f = r.fight;
  if (f && !f.done && f.paused === undefined && (!r.ev || r.ev.done) && 1 - (r.ends - Date.now()) / r.total >= f.at) {
    f.paused = Math.max(0, r.ends - Date.now()); save(); buzz([60, 40, 60]); sfx('alert');
    render();
    if (tab === 'map') startClash(); else toast('A guardian blocks the road. Tap the Raid Gate in Town to fight.', 'warn');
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
    if (!S.flags[`won-${rift.id}`] || rnd() < 0.25) { addChests(1); r.log.push('<b>A sealed chest</b> lay in its hoard. It waits in the Temple of Keys.'); setTimeout(() => toast('A guardian\'s chest waits in the Temple.', 'epic'), 400); }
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
  const rk = 1 + 0.08 * talent('raid'); // v16: the Sure roads talent
  const gold = Math.round((10 + Math.floor(rnd() * 15) + r.mods.gold) * rk); S.gold += gold;
  const dust = Math.round((5 + Math.floor(rnd() * 6)) * rk); S.dust = (S.dust ?? 0) + dust;
  const shared = r.ally !== undefined;
  const relic = rnd() < 0.5 ? grantRelics([rollRelic(2 + Math.floor(r.power / 40))])[0] : undefined; // v20: raids are where relics hide
  gainXp('raid');
  track('raid_finished', { rift: rift.id, items: got.length, shared });
  S.flags.raid = true; S.flags.raids = +(S.flags.raids ?? 0) + 1; S.raid = null; openRift = null; save(); buzz([30, 30, 80]); sfx('loot');
  const m = modal(`<div class="panel haul"><small class="kicker">${rift.name}</small><h2>The haul${shared ? ', shared with allies' : ''}</h2>
    <div class="haul-grid">${got.map(([el, rar], i) => `<span class="htile r${rar}" style="--i:${i};--rc:${RARITY_COLOR[rar]}">${matImg(el)}<small>${ELEMENTS[el].name}</small><em>${RARITY[rar]}</em></span>`).join('')}
    <span class="htile gold" style="--i:${got.length}"><i class="coin big"></i><small>+${gold} gold</small></span><span class="htile"><i class="dust big"></i><small>+${dust} dust</small></span>${relic ? `<span class="htile relic t${relic.r}" style="--i:${got.length + 2};--rc:${TIER_COLOR[relic.r]}">${relicImg(relic, 'mimg')}<small>${relic.name}</small><em>${relic.fresh ? 'New ' : ''}${TIER[relic.r]} relic</em></span>` : ''}</div>
    ${scroll ? `<p class="epic">Recipe scroll: ${scroll}</p>` : ''}<button class="btn primary big" id="ok">Take it to the forge</button></div>`);
  m.querySelector('#ok')!.addEventListener('click', () => { closeModal(m); go('forge'); render(); });
}

// ---------- forge ----------
const forgeCtx = (): ForgeCtx => ({ mats: S.mats, knows: k => !!S.found[k] || S.scrolls.includes(k) || (!S.items.length && RECIPES[0].key === k), hearts: S.hearts, empty: !Object.values(S.mats).some(n => n > 0), matImg, itemImg, art: bindArt, img, sfx, buzz, toRift: () => go('rift'), smelt,
  forged: S.items.length ? `<details class="fg-made"><summary>Forged so far <b>${S.items.length}</b></summary><div class="items">${S.items.slice().reverse().slice(0, 30).map(itemTile).join('')}</div></details>` : '' });
const forgeView = () => forgeHtml(forgeCtx());

function itemTile(i: Item) {
  return `<div class="itile r${i.rarity}" style="--rc:${RARITY_COLOR[i.rarity]}">${itemImg(i.icon)}
    <div><b>${i.name}${i.serial ? ` <em>#${i.serial}</em>` : ''}</b><small class="meta"><span>${RARITY[i.rarity]} ${slotName(i.slot)}</span><span>Quality ${i.quality}</span><span>+${i.power} power</span></small></div></div>`;
}

let busy = false;
async function smelt() {
  if (busy || !RECIPES.some(r => r.key === recipeKey(mix.map(k => k.split(':')[0] as El)))) return;
  busy = true;
  try { await smeltInner(); } finally { busy = false; }
}
async function smeltInner() {
  const used = [...mix], els = used.map(k => k.split(':')[0] as El), rars = used.map(k => +k.split(':')[1]), rec = RECIPES.find(r => r.key === recipeKey(els)); if (!rec) return;
  track('forge_started', { materials: used.length, heart: heart.on });
  const quality = await strikeGame((18 + rnd() * 12) * (1 + 0.03 * (S.bld?.furnace ?? 1)) * (S.heroes.some(h => h.hid === 'yevka') ? 1.05 : 1), n => track('forge_strike', { result: n >= 80 ? 'good' : n >= 50 ? 'mid' : 'bad' }));
  used.forEach(k => { S.mats[k]--; }); mix.length = 0;
  let rarity = Math.min(2, Math.floor((rars.reduce((a, b) => a + b, 0) / rars.length) + (quality >= 90 ? 0.5 : 0))) as Rarity;
  let serial: number | undefined;
  if (heart.on && S.hearts > 0) {
    if (quality >= 80 && Math.max(...rars) >= 2) { S.hearts--; rarity = 3; serial = ++S.legendSerial; }
    else toast('The Heart rejected the metal: quality 80+ and one Mythic ore needed. The Heart is kept.', 'warn');
  }
  const power = Math.round(rec.base * (1 + rarity * 0.6) * (0.5 + quality / 100));
  const uniq = [...new Set(els)];
  const props = uniq.map(e => `${ELEMENTS[e].prop} +${Math.round(power / uniq.length / 2) + rarity}`);
  const first = !S.found[rec.key];
  gainXp(first ? 'recipe' : 'forge');
  if (first) { S.found[rec.key] = { by: playerName(), at: Date.now() }; track('recipe_discovered', { recipe: rec.key, rarity }); }
  const best = Math.max(-1, ...S.items.filter(i => i.slot === rec.slot).map(i => i.power));
  S.items.push({ id: uidGen(), name: rec.name, slot: rec.slot, rarity, quality, power, props, by: playerName(), serial, icon: rec.icon });
  heart.on = false; save(); render();
  const m = modal(forgedHtml({ icon: rec.icon, name: rec.name, rarity, slot: slotName(rec.slot), quality, power, props, best, first, head: serial ? `Legendary number ${serial}` : first ? 'New recipe discovered' : 'Forged' }, itemImg)); m.classList.add('fgr-m');
  playForged(m, () => { sfx(serial || first ? 'epic' : 'good'); buzz(serial || first ? [30, 40, 60] : 25); if (serial || first) fx.then(f => f.burst(m.querySelector('.fgr-art') as HTMLElement, serial ? 0xffd166 : 0x4fd6c8)).catch(() => {}); });
  m.querySelector('#ok')!.addEventListener('click', () => { closeModal(m); go('squad'); });
  m.querySelector('#stay')!.addEventListener('click', () => closeModal(m));
}

// ---------- chests ----------
// v16: the Vault is a treasure hall (vaulthall.ts); openChest below still runs the opening on its #chestart.
function chestsView() { return vaultView(); }

// How many of each hero, at each tier, the 10,000 chests hold on average: tier pool times the hero's share of the roster weights.
function oddsTable() {
  const w = HEROES.map(d => [6, 3, 2, 1][d.rarity]), sum = w.reduce((a, b) => a + b, 0);
  const f = (n: number) => { const p = n / 100; return p >= 1 ? p.toFixed(1) + '%' : p >= 0.01 ? p.toFixed(2) + '%' : p.toFixed(3) + '%'; };
  return `<p class="muted">Chance per Bridge key chest of each hero at each tier.</p><div class="otable" role="table"><div class="orow oh" role="row"><span role="columnheader">Hero</span>${TIER.map((t, i) => `<span role="columnheader" style="color:${TIER_COLOR[i]}">${t}</span>`).join('')}</div>
    ${HEROES.map((d, j) => `<div class="orow" role="row"><span role="cell">${d.name.split(',')[0]}</span>${HERO_POOL.map(n => `<span role="cell">${f(n * w[j] / sum)}</span>`).join('')}</div>`).join('')}</div>`;
}

// v27b (owner, 2026-12-15): three chests instead of one.
//  - Hero chest: heroes only, the rarest. The guardian of floor 3 gives one free; after that five Guild keys
//    or one Bridge key open it. Draws from the fixed hero pool.
//  - Gear chest: weapons and armour (two pieces). Opened with a Guild key.
//  - Resource chest: ore, dust, gold, sometimes a Rift Heart or a recipe scroll. Opened with a Guild key.
// Guild chests won in play are S.chests in total; S.gearCh of them are gear chests, the rest resource chests.
type ChestKind = 'hero' | 'gear' | 'res';
const gearCh = () => Math.min(S.chests, S.gearCh ?? 0), resCh = () => S.chests - gearCh();
const heroCh = () => chestCounts().hero;
/** Adds n guild chests, each a gear or a resource chest at even odds. */
function addChests(n: number) { for (let i = 0; i < n; i++) { S.chests++; if (rnd() < 0.5) S.gearCh = (S.gearCh ?? 0) + 1; } }
const canOpenKind = (k: ChestKind) => k === 'hero' ? heroCh() > 0 : (S.bkeys ?? 0) > 0 && (k === 'gear' ? gearCh() : resCh()) > 0;
const CHEST_NAME: Record<ChestKind, string> = { hero: 'Hero chest', gear: 'Gear chest', res: 'Resource chest' };
// v28: the Inventory's sheets ask for a supply chest to open through this event (inventory.ts cannot reach openChest).
document.addEventListener('rf-supply', e => { const d = (e as CustomEvent<string>).detail, k = (d === 'any' ? (['gear', 'res'] as ChestKind[]).find(canOpenKind) : d) as ChestKind | undefined;
  if (k && canOpenKind(k)) setTimeout(() => openChest(k), 240); else toast((S.bkeys ?? 0) > 0 ? 'No supply chest yet. Guardians in the Rift drop them.' : 'You need a Guild key. Daily tasks, guild levels and deep runs give them.'); });
async function openChest(kind: ChestKind | boolean = 'res') {
  if (busy) return;
  busy = true;
  try { await openChestInner(kind === true ? 'hero' : kind === false ? (resCh() ? 'res' : 'gear') : kind); } finally { busy = false; }
}
async function openChestInner(kind: ChestKind) {
  if (!canOpenKind(kind)) return;
  gainXp('chest'); S.flags.chest = true;
  if (kind === 'hero') return openHeroChest();
  S.bkeys!--; S.chests--; if (kind === 'gear') S.gearCh = Math.max(0, (S.gearCh ?? 0) - 1);
  track('chest_opened', { kind, key_type: 'guild' });
  return kind === 'gear' ? openGearChest() : openResChest();
}
const againBtn = (k: ChestKind) => { const n = k === 'hero' ? heroCh() : Math.min(S.bkeys ?? 0, k === 'gear' ? gearCh() : resCh()); return n > 0 ? `<button class="btn primary big" id="again">Next chest<small>${n} left</small></button>` : ''; };
async function openHeroChest() {
  // A testnet hero chest opens free; then a bought Bridge key is spent; then five Guild keys, which are earned in play.
  const free = (S.hchest ?? 0) > 0, paid = !free && S.keys > 0;
  if (free) S.hchest!--; else if (paid) S.keys--; else S.bkeys! -= HERO_KEYS;
  // v28: one Hero chest for everyone. Any tier, drawn by what is left in the fixed public pool (the odds are the pool).
  const LO = 0;
  const total = S.pool.slice(LO).reduce((a, b) => a + b, 0);
  let x = rnd() * total, rar: Tier = LO as Tier;
  for (let i = 4; i >= LO; i--) { if (x < S.pool[i]) { rar = i as Tier; break; } x -= S.pool[i]; }
  S.pool[rar] = Math.max(0, S.pool[rar] - 1); const serial = HERO_POOL[rar] - S.pool[rar];
  track('chest_opened', { kind: 'hero', rarity: rar, key_type: free ? 'testnet' : paid ? 'bought' : 'guild' });
  const reelT = TIER.map((n, i) => ({ name: n, color: TIER_COLOR[i], w: S.pool[i] + (i === rar ? 1 : 0) })).slice(LO);
  const firstPaid = paid && !S.flags.paidChest; if (paid) S.flags.paidChest = true;
  S.hearts++;
  const def = (() => { const w = HEROES.map(d => [6, 3, 2, 1][d.rarity]); let y = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < HEROES.length; i++) { if (y < w[i]) return HEROES[i]; y -= w[i]; } return HEROES[0]; })();
  // v28 (owner): a hero from a Hero chest cannot be traded for 30 days.
  const hero: Hero = { id: uidGen(), hid: def.id, cls: def.cls, name: def.name, rarity: rar, base: 10 + rar * 6 + def.rarity * 2 + Math.floor(rnd() * 4), src: 'pool', serial, lockUntil: Date.now() + 30 * 864e5 };
  // the hero is in the guild before the show starts: closing the page halfway through loses nothing
  S.heroes.push(hero); milestones(); save();
  const o = await chestCeremony(reelT, rar - LO, 'hero');
  lootSheet('hero', o, `<h2 style="--rc:${TIER_COLOR[rar]}"><small>${TIER[hero.rarity]} hero</small>${def.name}</h2><div class="lt lt-card" style="--rc:${TIER_COLOR[rar]}">${cardHTML(hero, hero.base, 'big')}</div>
    <p class="lt-line">${firstPaid ? 'The key turns like it was cut for this lock alone.' : def.line}</p><div class="lt-row"><span class="lt lt-i">${img('heart-sm', 'mimg')}<b>+1</b><small>Rift Heart</small></span></div>
    <div class="lt-go">${againBtn('hero')}<button class="btn ${againBtn('hero') ? 'ghost' : 'primary'} big" id="ok">Add to squad</button></div>`);
}
const ITEM_W = [60, 30, 9, 1]; // gear chest: Common, Rare, Mythic, Legendary pieces
/** Two weapons in three are made for a trade, and most of those for a trade you have a hero of. */
function rollArm(r: Rarity): Item {
  const own = [...new Set(S.heroes.map(h => h.cls))], cls: HeroClass = own.length && rnd() < 0.8 ? pick(own) : pick(ARMS_CLS), quality = 50 + Math.floor(rnd() * 46);
  const power = Math.round(ARM_BASE * (1 + r * 0.6) * (0.5 + quality / 100));
  return { id: uidGen(), name: ARSENAL[cls][r], slot: 'weapon', rarity: r, quality, power, props: [], by: 'Temple of Keys', icon: armIcon(cls, r), cls };
}
function rollItem(r: Rarity): Item {
  if (rnd() < 0.5) return rollArm(r);
  const rec = pick(RECIPES.filter(x => x.slot === 'weapon' || x.slot === 'armor')), quality = 50 + Math.floor(rnd() * 46);
  const power = Math.round(rec.base * (1 + r * 0.6) * (0.5 + quality / 100)), els = [...new Set(rec.key.split('+'))] as El[];
  const props = els.map(e => `${ELEMENTS[e].prop} +${Math.round(power / els.length / 2) + r}`);
  return { id: uidGen(), name: rec.name, slot: rec.slot, rarity: r, quality, power, props, by: 'Temple of Keys', serial: r === 3 ? ++S.legendSerial : undefined, icon: rec.icon };
}
async function openGearChest() {
  const roll = () => { let x = rnd() * 100; for (let i = 0; i < 4; i++) { if (x < ITEM_W[i]) return i as Rarity; x -= ITEM_W[i]; } return 0 as Rarity; };
  const rs = [roll(), roll()].sort((a, b) => b - a) as Rarity[];
  const had = (slot: string) => Math.max(-1, ...S.items.filter(i => i.slot === slot).map(i => i.power));
  const got = rs.map(rollItem).sort((a, b) => b.rarity - a.rarity || b.power - a.power), best = got.map((it, i) => Math.max(had(it.slot), ...got.filter((o, j) => j !== i && o.slot === it.slot).map(o => o.power))); S.items.push(...got); const newArm = got.map(foundArm); const relic = grantRelics([rollRelic(3, 0.2)])[0]; save();
  const o = await chestCeremony(RARITY.map((n, i) => ({ name: n, color: RARITY_COLOR[i], w: ITEM_W[i] })), rs[0], 'gear');
  lootSheet('gear', o, `<h2>Gear for the squad</h2><div class="lt-gear">
    ${got.map((it, i) => ({ it, b: best[i] })).map(({ it, b }, i) => `<div class="lt lt-g${i ? '' : ' top'}" style="--rc:${RARITY_COLOR[it.rarity]}">${itemImg(it.icon, 'mimg')}<span><b>${it.name}</b><small>${RARITY[it.rarity]} ${it.cls ? `weapon for a ${CLASSES[it.cls].name.toLowerCase()}` : slotName(it.slot)}${newArm[got.indexOf(it)] ? ', new in the arsenal' : ''}</small></span><em class="pw">+${it.power} power${it.power > b ? `<i>${b < 0 ? 'New best' : `Better by ${it.power - b}`}</i>` : ''}</em></div>`).join('')}
    <div class="lt lt-g" style="--rc:${TIER_COLOR[relic.r]}">${relicImg(relic, 'mimg')}<span><b>${relic.name}</b><small>${TIER[relic.r]} relic</small></span>${relic.fresh ? `<em class="up">New, +${relicPowerOf(relic)} power</em>` : ''}</div></div>
    <div class="lt-go">${againBtn('gear')}<button class="btn ${againBtn('gear') ? 'ghost' : 'primary'} big" id="ok">Go to squad</button></div>`, 'squad');
}
async function openResChest() {
  // the reel picks how rich the chest is: Normal, Rich, Hoard, Treasury
  const RES = [{ name: 'Normal', color: '#5fcf5a', w: 66 }, { name: 'Rich', color: '#3fa8ff', w: 24 }, { name: 'Hoard', color: '#a066ff', w: 8 }, { name: 'Treasury', color: '#ffc247', w: 2 }];
  let x = rnd() * 100, q = 0; for (let i = 0; i < 4; i++) { if (x < RES[i].w) { q = i; break; } x -= RES[i].w; }
  const k = [1, 2, 3, 5][q], mats: [El, Rarity][] = [];
  for (let i = 0; i < 3 + 2 * k; i++) { const el = pick(Object.keys(ELEMENTS) as El[]); const r: Rarity = rnd() < 0.06 * k ? 2 : 1; addMat(el, r); mats.push([el, r]); }
  const gold = Math.round((120 + rnd() * 80) * k), dust = Math.round((30 + rnd() * 20) * k), heart = q >= 2 || rnd() < 0.2;
  S.gold += gold; S.dust = (S.dust ?? 0) + dust; if (heart) S.hearts++;
  let scroll = ''; if (rnd() * 100 < CHEST_ODDS.recipeScroll * k) { const hidden = RECIPES.filter(r => !S.found[r.key] && !S.scrolls.includes(r.key)); if (hidden.length) { const r = pick(hidden); S.scrolls.push(r.key); scroll = r.name; } }
  save(); const o = await chestCeremony(RES, q, 'res');
  const sum = new Map<string, number>(); for (const [el, r] of mats) sum.set(`${el}:${r}`, (sum.get(`${el}:${r}`) ?? 0) + 1);
  const it = (pic: string, n: string, what: string, c = '#4a546c') => `<span class="lt lt-i" style="--rc:${c}">${pic}<b>${n}</b><small>${what}</small></span>`;
  lootSheet('res', o, `<h2>Into the storehouse</h2><div class="lt-row">${it('<i class="coin big"></i>', `+${gold}`, 'Gold')}${it(img('ic-dust-sm', 'mimg'), `+${dust}`, 'Rift Dust')}
    ${[...sum].sort((a, b) => +a[0].split(':')[1] - +b[0].split(':')[1]).map(([key, n]) => { const [el, r] = key.split(':') as [El, string]; return it(matImg(el), `+${n}`, `${RARITY[+r]} ${ELEMENTS[el].name}`, RARITY_COLOR[+r]); }).join('')}${heart ? it(img('heart-sm', 'mimg'), '+1', 'Rift Heart', RARITY_COLOR[3]) : ''}</div>
    ${scroll ? `<p class="lt-line">Recipe scroll: <b>${scroll}</b> is now in the Forge.</p>` : ''}
    <div class="lt-go">${againBtn('res')}<button class="btn ${againBtn('res') ? 'ghost' : 'primary'} big" id="ok">To the Forge</button></div>`, 'forge');
}

// The chest ceremony: a full-screen moment inside the dimmed Temple (chest35.ts draws it, still pictures of the same
// chest stand in where that cannot load). The chest drops onto its step, three knocks draw the three bolts, a rarity
// reel spins under it and settles on the result already drawn, then the lid is thrown open in that colour. Tap skips
// ahead. The open chest stays at the foot of the screen for the loot: end() takes it away when the loot is closed.
interface Opened { mouth: { x: number; y: number } | null; end(): void }
function chestCeremony(tiers: { name: string; color: string; w: number }[], rar: number, kind: ChestKind): Promise<Opened> {
  const ov = document.createElement('div'); ov.className = `co-ov co-${kind}`; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', `Opening the ${CHEST_NAME[kind].toLowerCase()}`);
  ov.innerHTML = `<div class="co-bg" aria-hidden="true"></div><div class="co-3d35" aria-hidden="true"></div><p class="co-kind">${CHEST_NAME[kind]}</p><div class="co-stage"><span class="co-rays" aria-hidden="true"></span><span class="co-glow" aria-hidden="true"></span><span class="co-floor" aria-hidden="true"></span>
    <img class="co-chest co-shut" src="/img/v38/chest-${kind}.webp?v=1" alt=""><img class="co-chest co-open" src="/img/v38/chest-${kind}-open.webp?v=1" alt=""><span class="co-beam" aria-hidden="true"></span></div>
    <div class="co-foot"><div class="co-reel"></div><p class="co-tier" aria-live="polite"></p></div>`;
  document.body.appendChild(ov); app.inert = true;
  const st = ov.querySelector<HTMLElement>('.co-stage')!, col = tiers[rar].color;
  ov.style.setProperty('--tc', col);
  const skipFns: (() => void)[] = []; let skipping = false;
  const wait = (ms: number) => new Promise<void>(r => { const t = setTimeout(r, ms); skipFns.push(() => { clearTimeout(t); r(); }); });
  ov.addEventListener('click', () => { skipping = true; skipFns.splice(0).forEach(f => f()); });
  let gone = false;
  const c3p = import('./chest35').then(m => m.chestStage(ov.querySelector<HTMLElement>('.co-3d35')!, col, kind, reduced())).then(c => { if (gone) { c?.dispose(); return null; } if (c) ov.classList.add('has35'); return c; }).catch(() => null);
  const end = () => { gone = true; ov.classList.add('closing'); setTimeout(() => { ov.remove(); c3p.then(c => c?.dispose()); }, 240); };
  // v27e: the rolled rarity sets the size of the moment (0 Common .. 4 Legendary); ?colv=N previews one, look only.
  const lvl = +(new URLSearchParams(location.search).get('colv') ?? Math.max(0, TIER_COLOR.indexOf(col)));
  return (async () => {
    ov.classList.add('in');
    const c3 = await Promise.race([c3p, new Promise<null>(r => setTimeout(() => r(null), 2500))]), tier = ov.querySelector<HTMLElement>('.co-tier')!;
    if (!c3) { gone = true; ov.classList.add('flat'); }
    if (reduced()) { ov.classList.add('open'); tier.textContent = tiers[rar].name; c3?.open(lvl); c3?.settle(); await new Promise(r => setTimeout(r, 700)); }
    else {
      sfx('drop'); await wait(620);
      for (let i = 0; i < 3 && !skipping; i++) { st.classList.remove('knock'); void st.offsetWidth; st.classList.add('knock'); st.style.setProperty('--leak', String(0.25 + i * 0.3)); c3?.knock(i); sfx('bolt'); buzz(30 + i * 20); await wait(380 - i * 50); }
      const ms = skipping ? 200 : 1900, reel = spinReel(ov.querySelector<HTMLElement>('.co-reel')!, tiers, rar, ms); c3?.build(ms); if (!skipping) sfx('dial');
      ov.addEventListener('click', () => ov.querySelector<HTMLElement>('.rl')?.click(), { once: true });
      await reel;
      tier.textContent = tiers[rar].name; ov.classList.add(`lv${lvl}`);
      if (lvl >= 3 && !skipping) { ov.classList.add('charge'); buzz(lvl === 4 ? [30, 40, 30, 40, 60] : [30, 50, 40]); }
      const o = c3?.open(lvl); if (lvl >= 3) await new Promise(r => setTimeout(r, lvl === 4 ? 900 : 520));
      ov.classList.add('lift'); sfx('lid'); sfx(lvl >= 3 ? 'legend' : 'reveal'); buzz([40, 30, 80]); if (o) await new Promise(r => setTimeout(r, 200)); else await wait(340);
      ov.classList.add('open'); buzz(120);
      if (!c3) fx.then(m => m.burst(st, parseInt(col.slice(1), 16))).catch(() => {});
      await wait([650, 750, 900, 1250, 1700][lvl]); c3?.settle();
    }
    ov.classList.add('loot'); return { mouth: c3 ? c3.mouth() : null, end };
  })();
}

/** The loot sheet over the open chest: no box, every piece flies out of the chest to its own place, the best one last. */
function lootSheet(k: ChestKind, o: Opened, html: string, goTo?: Tab) {
  const m = modal(`<div class="loot35 l-${k}">${html}</div>`); m.classList.add('loot-m'); let closed = false; const close = (then: () => void) => { if (closed) return; closed = true; closeModal(m); o.end(); then(); };
  m.querySelector('#ok')!.addEventListener('click', () => close(() => { if (goTo && goTo !== tab) go(goTo); else render(); }));
  m.querySelector('#again')?.addEventListener('click', () => close(() => { render(); setTimeout(() => openChest(k), 300); }));
  requestAnimationFrame(() => requestAnimationFrame(() => m.querySelector<HTMLElement>('#ok')?.focus({ preventScroll: true })));
  const tiles = [...m.querySelectorAll<HTMLElement>('.lt')];
  if (reduced()) return m;
  const from = o.mouth ?? { x: innerWidth / 2, y: innerHeight * 0.8 };
  if (k === 'gear') tiles.reverse(); // the best piece stands on top and lands last
  tiles.forEach((t, i) => { const r = t.getBoundingClientRect(), dx = from.x - r.x - r.width / 2, dy = from.y - r.y - r.height / 2, last = i === tiles.length - 1, delay = 90 + i * Math.min(110, 700 / tiles.length);
    const up = Math.min(-40, -dy * 0.12), F: Keyframe[] = [0, 0.25, 0.5, 0.75, 1].map(p => { const e = 1 - (1 - p) ** 2.2; return { transform: `translate(${dx * (1 - e)}px, ${dy * (1 - e) + up * 4 * e * (1 - e)}px) scale(${0.12 + 0.88 * e + (p === 0.75 ? 0.12 : 0)}) rotate(${(dx > 0 ? 1 : -1) * 50 * (1 - e)}deg)`, opacity: p ? 1 : 0, filter: `brightness(${3 - 2 * e})` }; });
    t.animate(F, { duration: k === 'hero' ? 620 : 460, delay, easing: 'linear', fill: 'backwards' }).onfinish = () => { if (!m.isConnected) return; t.classList.add('in'); sfx(last ? 'good' : 'item'); if (last) buzz(20); }; });
  return m;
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
      ${left > 0 ? `<span class="ex-time">Back in ${Math.floor(left / 3600_000)}&nbsp;h ${Math.floor(left % 3600_000 / 60_000)}&nbsp;min</span>` : '<button class="btn primary" id="exped-take">Collect the expedition</button>'}</div>`;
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

// Gear (v36): Equip best fills one hero's slots with the strongest pieces that fit them and that no one else wears.
function autoEquip(hs: Hero[] = [gearHero()].filter(Boolean)) {
  for (const h of hs) for (const slot of SLOTS) { const b = bestFor(h, slot), c = wornIn(h, slot); if (b && (!c || itemPower(b) > itemPower(c))) equip(h, b); }
  save(); sfx('equip'); render(); toast(hs.length === 1 ? `${hs[0].name.split(',')[0]} has the best free gear on.` : 'Best gear equipped.');
}
function gearPicker(hid: string, slot: string) {
  const who = S.heroes.find(h => h.id === hid) ?? gearHero(); if (!who) return;
  const cur = kit(who)[slot];
  const free = S.items.filter(x => x.slot === slot && !listed(x.id) && canWear(x, who)).sort((a, b) => itemPower(b) - itemPower(a));
  const m = modal(`<div class="panel picker"><h2>${SlotName(slot)} for ${who.name.split(',')[0]}</h2>
    <div class="pick-list">${free.map(x => `<button class="pick ${x.id === cur ? 'on' : ''}" data-pick="${x.id}" style="--rc:${RARITY_COLOR[x.rarity]}">${itemImg(x.icon, 'eq-ic')}<span><b>${x.name}${x.serial ? ' #' + x.serial : ''}</b><small>+${itemPower(x)} power, ${RARITY[x.rarity]}${wearerOf(x.id) && wearerOf(x.id) !== who ? `, worn by ${wearerOf(x.id)!.name.split(',')[0]}` : ''}</small></span></button>`).join('') || `<p class="muted">No ${slotName(slot)} yet. Forge one: the Book shows which mixes make ${slot === 'armor' ? 'armour' : 'a ' + slot}.</p>`}
    ${cur ? '<button class="pick none" data-pick="">Unequip</button>' : ''}</div><button class="btn ghost" id="ok">Close</button></div>`);
  m.querySelectorAll<HTMLButtonElement>('[data-pick]').forEach(b => b.onclick = () => {
    const it = S.items.find(x => x.id === b.dataset.pick); if (it) equip(who, it); else delete kit(who)[slot];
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

const powImg = (hid: string | undefined, kind: PKind) => `<img class="pw-img" src="/img/v37/pw-${lookOf(hid, kind).prop}.webp" alt="" width="44" height="44">`;
function superHTML(h: Hero) {
  const p = powerOf(h);
  return `<div class="super"><span class="sp-ic pic" aria-hidden="true">${powImg(h.hid, p.kind)}</span><div><b>${p.name}</b><p>${p.text}</p><small><span>Every ${Math.max(3, p.cd - h.rarity)}&nbsp;s</span><span>${p.passive}</span></small></div>${onExped(h.id) ? '' : `<button class="btn sm sp-try" data-try="${h.id}">Try it</button>`}</div>`;
}
function levelHTML(h: Hero) {
  const l = h.lvl ?? 1, cap = lvlCap(), c = lvlCost(h), ok = S.gold >= c.gold && (S.dust ?? 0) >= c.dust;
  return `<div class="lvrow"><span class="lv">Level <b>${l}</b><small>of ${cap}</small></span>
    ${l >= cap ? `<button class="btn sm ghost" data-b="hall">${S.bld?.hall ? 'Upgrade the Hall for more' : 'Build the Hall of Oaths'}</button>` : `<button class="btn sm ${ok ? 'teal' : ''}" data-train="${h.id}" ${ok ? '' : 'disabled'}>Level up <small><i class="coin"></i>${c.gold} <i class="dust"></i>${c.dust}</small></button>`}
    <button class="btn sm ghost" data-run="${h.id}" ${onExped(h.id) ? 'disabled' : ''}>Rift</button></div>`;
}
// v16: Heroes and Inventory grids with the hero card (heroes-grid.ts, inventory.ts).
function squadView() { return heroesView(); }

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
  // No chapter numbers: chapters open out of order (a squad-power chapter can come before a Keep one).
  return `${head('The Marches', 'Story')}
  <section class="story"><p class="story-count">${CHAPTERS.filter(c => chapterOpen(c.id)).length} of ${CHAPTERS.length} chapters open</p>
  <nav class="story-toc" aria-label="Chapters">${CHAPTERS.filter(c => chapterOpen(c.id)).map(c => `<button type="button" data-chjump="${c.id}">${c.title}</button>`).join('')}</nav>${CHAPTERS.map((c, i) => {
    if (!chapterOpen(c.id)) return `<article class="chapter locked" id="ch-${c.id}" tabindex="-1" style="--i:${i}"><h2>${c.title}</h2><p class="muted">${svg(ICON.lock, 14)} Opens when you ${c.unlock}.</p></article>`;
    return `<article class="chapter st" id="ch-${c.id}" tabindex="-1" style="--i:${i}">
      <button type="button" class="st-go" data-story="${c.id}"><img src="${storyPoster(c.id)}" alt="" width="640" height="360" loading="lazy"><span class="st-cap"><i>${svg('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', 20)}</i><span><b>${c.title}</b><small>Listen, ${storyLength(c.id)}</small></span></span></button>
      <details><summary>Read the text</summary>${c.text.map(p => `<p>${p}</p>`).join('')}</details></article>`;
  }).join('')}</section>`;
}

/** The story player over the whole screen: the open chapters in order, starting with this one. */
function openStory(id: string, only = false) {
  const list = CHAPTERS.filter(c => only ? c.id === id : chapterOpen(c.id)); if (!list.some(c => c.id === id)) return;
  const prev = document.activeElement as HTMLElement | null, el = shell('story-play', '', 'Story');
  storyPlayer(el, list, { first: list.findIndex(c => c.id === id), svg, onPart: c => { if (!S.seenCh.includes(c)) { S.seenCh.push(c); save(); } }, onClose: () => { leave(el); if (!document.querySelector('.modal, .title, .story-play, .holdrun')) { app.inert = false; if (prev?.isConnected) setTimeout(() => prev.focus({ preventScroll: true }), 420); } } });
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
    if (!document.querySelector('.modal, .title, .story-play, .holdrun')) { app.inert = false; const pv = (m as HTMLElement & { _prev?: HTMLElement | null })._prev; (pv?.isConnected ? pv : pv?.dataset.b ? app.querySelector<HTMLElement>(`[data-b="${pv.dataset.b}"]`) : null)?.focus?.(); }
  }, 220);
}

// The title screen opens every new session: full-bleed key art, the wordmark, one button, then the seven trades.
// First-time players then see the three-picture story before the map.
const TALE: { id: string; text: string }[] = [
  { id: 'tale1', text: 'Seven years ago the sky split like river ice, and the old capital fell into the Rift.' },
  { id: 'tale2', text: 'Rift ore fell with it. It never rusts and remembers who forged it. Guardians came too.' },
  { id: 'tale3', text: 'Your forge burns on the Rift\'s edge. Go down, bring ore back, forge, go deeper.' },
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
    if (document.querySelector('.modal, .title, .story-play')) return;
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
        <h2 class="t-word" aria-label="Riftforge">Rift<span>forge</span></h2>
        <p>The sky cracked open over the Marches. What falls through is worth forging, if your squad comes back.</p>
        <div class="t-cta"><button class="btn primary big" id="t-go">${back ? 'Continue' : 'Play'}</button>
        ${back ? '<button class="t-link" id="t-tale">Watch the story</button>' : ''}</div>
      </div>
      <a class="t-more" href="#t-guild">Meet the guild</a>
    </section>
    <section class="t-guild" id="t-guild" aria-labelledby="t-gh">
      <h2 id="t-gh">Seven trades, one squad</h2>
      <p class="t-sub">One hero goes down the Rift. Three go on raids. Some roads open only for the right trade.</p>
      <ul class="t-line">${cls.map(c => `<li style="--cc:${CLASSES[c].color}"><span class="t-arch">${img(heroCut({ cls: c }, false), '', '')}</span><b>${CLASSES[c].name}</b><small>${CLASSES[c].skill}</small></li>`).join('')}</ul>
      <button class="btn primary big" id="t-go2">${back ? 'Continue' : 'Play'}</button>
    </section>`, 'Riftforge');
  requestAnimationFrame(() => t.querySelector<HTMLElement>('#t-go')?.focus({ preventScroll: true }));
  let started = false;
  const go = () => { if (started) return; started = true; sfx('go'); leave(t); if (!back) tale(); };
  t.querySelector('#t-go')!.addEventListener('click', go);
  t.querySelector('#t-go2')!.addEventListener('click', go);
  t.querySelector('#t-tale')?.addEventListener('click', () => { if (started) return; started = true; leave(t); tale(); });
  t.querySelector<HTMLAnchorElement>('.t-more')!.onclick = e => { e.preventDefault(); t.querySelector('#t-guild')!.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
}
// v21 prologue: lived on the island itself. The Rift splits the land; the hero crosses to our side; the far land falls
// away and our shard floats; then the player sets the Keep wherever they like. Calm voice: nothing here is a disaster.
let proOn = false;
async function prologue() {
  if (proOn) return; proOn = true;
  tab = 'home'; render();
  const t0 = Date.now();
  while (!town3d && !town3dFailed && Date.now() - t0 < 9000) await new Promise(r => setTimeout(r, 150));
  if (!town3d) { proOn = false; tale(); return; }
  await new Promise(r => setTimeout(r, 400));
  const h = S.heroes[0], name = h ? h.name.split(' ')[0] : 'Bor';
  const pro = town3d.prologue(ART(heroCut(h ?? { cls: 'smith', hid: 'bor' }, false)));
  document.body.classList.add('in-pro'); town3d.solo('keep');
  const el = document.createElement('div'); el.className = 'pro'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Prologue');
  el.innerHTML = `<button class="t-link pro-skip" id="pro-skip">Skip</button><i class="pro-hint" aria-hidden="true" hidden></i>
    <div class="pro-cap"><p id="pro-txt" aria-live="polite"></p><button class="btn primary" id="pro-next" hidden></button></div>`;
  document.body.appendChild(el);
  const txt = el.querySelector<HTMLElement>('#pro-txt')!, next = el.querySelector<HTMLButtonElement>('#pro-next')!, hint = el.querySelector<HTMLElement>('.pro-hint')!;
  let skipped = false;
  const show = (on: boolean) => { next.hidden = !on; next.style.display = on ? '' : 'none'; };
  const say = (t: string, btn?: string) => new Promise<void>(res => { txt.textContent = t; if (!btn) { show(false); res(); return; } show(true); next.textContent = btn; next.focus({ preventScroll: true }); next.onclick = () => { sfx('tap'); show(false); res(); }; });
  const end = (placed: boolean) => {
    if (!proOn) return; proOn = false; S.intro = true; S.flags.pro = 1; save();
    el.remove(); document.body.classList.remove('in-pro');
    try { pro.close(); } catch { /* already closed */ }
    town3d?.solo(null);
    track('prologue_done', { skipped, placed });
    render();
  };
  el.querySelector<HTMLButtonElement>('#pro-skip')!.onclick = () => { skipped = true; end(false); };
  try {
    await pro.open(); if (!proOn) return;
    await say(`Morning on the old road. ${name} hears a hum.`, 'Take a look');
    if (!proOn) return;
    await say('The ground splits. Soft light fills the seam.'); await pro.crack(); if (!proOn) return;
    await say(`That's the Rift. Drag ${name} over the seam.`);
    hint.hidden = false;
    await pro.cross((x, y) => { if (x < 0) { hint.hidden = true; return; } const r = document.querySelector<HTMLElement>('#t3')?.getBoundingClientRect(); hint.style.transform = `translate(${(r?.left ?? 0) + x}px, ${(r?.top ?? 0) + y}px)`; });
    hint.hidden = true; if (!proOn) return; sfx('go');
    await say('The far side drifts off, slow and quiet.'); await pro.tear(); if (!proOn) return;
    await say('Our side floats now: a shard of our own.', 'Next'); if (!proOn) return;
    await say(`${name}: "Everything is fine. Just a new address."`, 'Next'); if (!proOn) return;
    await say(town3d.fixed?.('keep') ? `${name}: "The Keep held. Now we build."` : `${name}: "First, a Keep. Then we build anywhere."`, town3d.fixed?.('keep') ? 'Raise the town' : 'Place the Keep'); if (!proOn) return;
    pro.close(); el.querySelector('.pro-cap')!.remove();
    if (town3d.fixed?.('keep')) { toast('The Keep stands. Our old workshops came too.', 'epic'); end(true); return; }
    startMove('keep', { title: 'Your Keep', say: 'Pick open ground, or drag it.', noCancel: true, done: () => { toast('The Keep stands. Our old workshops came too.', 'epic'); end(true); } });
  } catch { end(false); }
}
// v26: "How to play", three cards over the Town for a new player (and on ?howto). Each card names one place and one
// action; the last one sends the player into the Rift.
const HOWTO: { art: string; title: string; text: string }[] = [
  { art: 'ic-riftside-sm', title: 'This shard is your base', text: 'Build and upgrade here. Drag a building to move it.' },
  { art: 'ic-hold-sm', title: 'Fight in the Rift', text: 'Drag to run, stop to shoot. Clear each room, then take the gate.' },
  { art: 'ic-forge-sm', title: 'Bring the loot home', text: 'Forge gear from the ore you bring back. Every run makes you stronger.' },
];
function howTo() {
  if (document.querySelector('.howto')) return;
  let i = 0;
  const m = modal(''); m.classList.add('howto-m');
  const draw = () => {
    const c = HOWTO[i], last = i === HOWTO.length - 1;
    m.innerHTML = `<div class="panel howto"><span class="ht-ic">${img(c.art, '', '')}</span>
      <h3 id="ht-t">${c.title}</h3><p>${c.text}</p>
      <div class="ht-nav"><span class="ht-dots" aria-label="Card ${i + 1} of ${HOWTO.length}">${HOWTO.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span>
      ${last ? '' : '<button class="t-link" id="ht-skip">Skip</button>'}<button class="btn primary" id="ht-next">${last ? 'Enter the Rift' : 'Next'}</button></div></div>`;
    bindArt(m);
    const nx = m.querySelector<HTMLButtonElement>('#ht-next')!; m.setAttribute('aria-labelledby', 'ht-t'); setTimeout(() => nx.focus(), 40);
    nx.onclick = () => { sfx('tap'); if (!last) { i++; draw(); return; } S.flags.howto = true; save(); closeModal(m); track('howto_done', {}); go('rift'); };
    m.querySelector<HTMLButtonElement>('#ht-skip')?.addEventListener('click', () => { S.flags.howto = true; save(); closeModal(m); });
  };
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') { S.flags.howto = true; save(); closeModal(m); } });
  draw();
}
function tale() {
  const el = shell('story-play', '', 'The story');
  // v26 (owner): a new player lands in Town, on the base, and three short cards say what to do there.
  storyPlayer(el, TALE.map(p => ({ id: p.id, title: '', text: [p.text] })), { tale: true, endLabel: 'To the base', svg, onClose: () => { S.intro = true; save(); leave(el); sfx('go'); if (!S.hold?.runs) { tab = 'home'; render(); setTimeout(howTo, 450); } } });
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
      S.keysBought++; S.keys++; (S.trades ??= []).unshift({ at: Date.now(), text: `Bought a Bridge key for ${DEVNET_KEY_PRICE} devnet SOL.`, sig });
      save(); sfx('coin'); track('key_bought', { chain: 'devnet' }); render(); toast('Bridge key bought on devnet. Open its chest in the Temple.', 'epic');
    } catch (err) { btn.disabled = false; render(); toast((err as Error).message?.slice(0, 140) || 'The payment was not signed.', 'warn'); }
  });
  app.querySelectorAll<HTMLButtonElement>('[data-train]').forEach(b => b.onclick = () => {
    const h = S.heroes.find(x => x.id === b.dataset.train); if (!h || (h.lvl ?? 1) >= lvlCap()) return;
    const c = lvlCost(h); if (S.gold < c.gold || (S.dust ?? 0) < c.dust) return;
    S.gold -= c.gold; S.dust = (S.dust ?? 0) - c.dust; h.lvl = (h.lvl ?? 1) + 1; save(); sfx('equip'); track('hero_levelled', { level: h.lvl }); render();
  });
  app.querySelectorAll<HTMLButtonElement>('[data-run]').forEach(b => b.onclick = () => { holdState().last = b.dataset.run; save(); holdStart(); });
  document.getElementById('dpay')?.addEventListener('click', () => { claimTasks(); render(); });
  document.getElementById('freekey')?.addEventListener('click', () => { if (S.flags.freeKey) return; S.flags.freeKey = true; S.bkeys = (S.bkeys ?? 0) + 1; save(); sfx('coin'); render(); toast('A Guild key waits in the Temple. It is bound to you.'); });
  app.querySelectorAll<HTMLButtonElement>('.res .chip[data-info]').forEach(c => c.onclick = () => toast(INFO[c.dataset.info as keyof typeof INFO]));
  app.querySelector<HTMLButtonElement>('.res [data-en]')?.addEventListener('click', () => energySheet());
  app.querySelector<HTMLButtonElement>('.res [data-glass]')?.addEventListener('click', premiumSheet);
  document.getElementById('hold')?.addEventListener('click', () => go('home'));
  app.querySelectorAll<HTMLButtonElement>('[data-b]').forEach(b => b.onclick = () => {
    const id = b.dataset.b as BId, job = building(id); sfx('tap');
    const onPlot = b.matches('.bld, .tb');
    if (onPlot && job && Date.now() >= job.ends) { finishWithMoment(id); return; }
    // v16: the Raid Gate opens the raid sheet (send, timers, collect); a guardian raid that needs you still opens the map.
    if (onPlot && id === 'gate' && bl('gate') && (raidAlert() || raidDone())) { go('map'); return; }
    if (onPlot && id === 'gate' && bl('gate') && !job) { openRaidSend(); return; }
    buildingSheet(id);
  });
  document.getElementById('hordiy')?.addEventListener('click', () => { sfx('tap'); hordiy(); });
  if ((tab === 'rift' || tab === 'chests') && !warmed.has(tab)) { warmed.add(tab); const set = tab === 'rift' ? 'foes' : 'chests'; setTimeout(() => void import('./foes3d').then(m => m.warmFoes(set)), 1200); } // the next scene's files, ahead of the tap
  if (tab === 'rift') bindRiftScreen(); // v17: the tunnel row binds its own taps (riftscreen.ts)
  document.getElementById('gate-up')?.addEventListener('click', () => buildingSheet('gate'));
  app.querySelectorAll<HTMLButtonElement>('[data-ava]').forEach(b => b.onclick = () => { S.avatar = b.dataset.ava; save(); sfx('equip'); render(); });
  app.querySelectorAll<HTMLButtonElement>('[data-crest]').forEach(b => b.onclick = () => { const [k, v] = b.dataset.crest!.split(':'); const c = crest(); S.crest = k === 'e' ? [+v, c[1]] : [c[0], +v]; save(); sfx('tap'); render(); });
  document.getElementById('hub-open')?.addEventListener('click', () => { if (canOpenKind('hero')) openChest('hero'); else go('chests'); });
  app.querySelectorAll<HTMLButtonElement>('[data-sup]').forEach(b => b.onclick = () => { const k = b.dataset.sup as ChestKind; if (canOpenKind(k)) openChest(k); else { sfx('tap'); toast((S.bkeys ?? 0) > 0 ? 'No chest of this kind yet. Guardians in the Rift drop them.' : 'You need a Guild key. Daily tasks, guild levels and deep runs give them.'); } });
  document.getElementById('q-tasks')?.addEventListener('click', tasksSheet);
  document.getElementById('q-gift')?.addEventListener('click', giftSheet);
  document.getElementById('q-raid')?.addEventListener('click', () => openRaidSend());
  document.getElementById('q-up')?.addEventListener('click', () => upgradesSheet());
  document.getElementById('q-build')?.addEventListener('click', () => { sfx('tap'); growNow(); });
  document.getElementById('goal38')?.addEventListener('click', () => { sfx('tap'); growNow(); });
  document.getElementById('land-next')?.addEventListener('click', () => { sfx('tap'); landNext(); });
  document.getElementById('pad-next')?.addEventListener('click', () => { sfx('tap'); plotSheet(wells()); });
  // v23: a ready Rift Tap (its dust bubble shows) collects every tap's dust, which flies up to the dust pill; any other tap opens its sheet
  app.querySelectorAll<HTMLButtonElement>('[data-tap]').forEach(b => b.onclick = () => {
    sfx('tap'); if (!b.querySelector('.has-take')) { tapSheet(b.dataset.tap!); return; }
    const from = [...app.querySelectorAll<HTMLElement>('.plaque.tapq.has-take .take')].map(e => e.getBoundingClientRect());
    const n = collectTaps(); render(); flyDust(from, n);
  });
  document.getElementById('guide')?.addEventListener('click', () => { const st = nextStep(); if (st.tab === 'hold') go('rift'); else if (st.ring === 'tasks') tasksSheet(); else if (st.ring) buildingSheet(st.ring as BId); else { if (st.inv) showInventory(); go(st.tab as Tab); if (st.inv) render(); } });
  document.getElementById('mute2')?.addEventListener('click', () => { setMuted(!isMuted()); render(); });
  document.getElementById('sc-prev')?.addEventListener('click', () => { showIdx--; sfx('tap'); render(); });
  document.getElementById('sc-next')?.addEventListener('click', () => { showIdx++; sfx('tap'); render(); });
  const gname = document.getElementById('gname') as HTMLInputElement | null;
  if (gname) gname.onchange = () => { S.guild = gname.value.trim().slice(0, 24) || undefined; save(); render(); };
  document.getElementById('mute')!.onclick = () => { setMuted(!isMuted()); render(); };
  document.getElementById('install')?.addEventListener('click', () => { installEvt?.prompt(); installEvt = null; render(); });
  if (tab === 'forge') bindForge(app);
  app.querySelectorAll<HTMLButtonElement>('.node[data-rift]').forEach(b => b.onclick = () => { openRift = b.dataset.rift!; sfx('tap'); render(); });
  document.getElementById('closesheet')?.addEventListener('click', () => { openRift = ''; render(); });
  document.getElementById('send')?.addEventListener('click', e => startRaid((e.currentTarget as HTMLElement).dataset.go!));
  document.getElementById('event')?.addEventListener('click', showEncounter);
  document.getElementById('fight')?.addEventListener('click', startClash);
  document.getElementById('loot')?.addEventListener('click', loot);
  document.getElementById('open')?.addEventListener('click', e => openChest(((e.currentTarget as HTMLElement).dataset.kind ?? 'res') as ChestKind));
  document.getElementById('claim')?.addEventListener('click', () => { S.betaChest = true; addChests(1); save(); sfx('good'); render(); toast('Beta tester chest claimed. Open it with a Guild key.'); });
  app.querySelectorAll<HTMLButtonElement>('[data-gear]').forEach(b => b.onclick = () => { const [hid, slot] = b.dataset.gear!.split(':'); gearPicker(hid, slot); });
  app.querySelectorAll<HTMLButtonElement>('[data-h3d]').forEach(b => b.onclick = () => { const h = S.heroes.find(x => x.id === b.dataset.h3d); if (h) heroShowcase(h); });
  app.querySelectorAll<HTMLButtonElement>('[data-fuse]').forEach(b => b.onclick = () => { if (b.dataset.armed) return fuse(b.dataset.fuse!); b.dataset.armed = '1'; b.textContent = 'Tap again: the weaker copy is used up'; b.classList.add('primary'); });
  document.getElementById('autoeq')?.addEventListener('click', () => autoEquip());
  document.getElementById('mergeall')?.addEventListener('click', async () => { const { mergeAll } = await import('./inventory'); const n = mergeAll(); if (n) { const h = leadHero(); if (h) autoEquip([h]); toast(`${n} ${n === 1 ? 'merge' : 'merges'} done. Best gear equipped.`, 'epic'); } render(); });
  document.getElementById('exped-go')?.addEventListener('click', startExped);
  document.getElementById('exped-take')?.addEventListener('click', takeExped);
  bindV16();
}
// v16 screens hook: wire the Market, Heroes/Inventory and Vault views, the Neighbours button, and refresh an open sheet.
function bindV16() {
  bindMarket(app); bindHeroes(app); bindVault(app); bindRelics(app); refreshSheet();
  // p10 r11: the Story chapter list jumps to a chapter
  app.querySelectorAll<HTMLButtonElement>('[data-story]').forEach(b => { b.onclick = () => openStory(b.dataset.story!); });
  app.querySelectorAll<HTMLButtonElement>('[data-chjump]').forEach(b => b.onclick = () => { const el = document.getElementById(`ch-${b.dataset.chjump}`); el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); el?.focus({ preventScroll: true }); });
  document.getElementById('q-nb')?.addEventListener('click', () => { sfx('tap'); openNeighbours(); });
}
Object.assign(G, {
  S, save, render, toast, ART, img, svg, ICON, modal, closeModal, bindArt, heroCut, heroPower, superHTML, top3, onExped, listed, worn,
  offers, heroValue, itemValue, exchLeft, exchBudget, saleDelay, uidGen, go: (t: string) => go(t as Tab), heroModel, stage3d, gearPicker, kit: h => kit(h ? S.heroes.find(x => x.id === h.id) : undefined), autoEquip, riftHero: leadHero, gearHero, wearerOf, equip: (h, i) => equip(h as Hero, i as Item), takeOff, growOf, bestFor: (h, s) => bestFor(h as Hero, s), foundArm: i => foundArm(i as Item), fuse, lvlCap, lvlCost,
  level, guildName, bl, found, squadPower, buildingSheet, oddsTable, expedHTML, seeded, dayKey,
  tryPower: (id: string) => void trialRun(id),
  runHero: (id: string) => { holdState().last = id; save(); holdStart(); },
} satisfies Ctx16);
// v16 economy bridge (econ.ts): energy, Minisol, upgrades, gifts and sent raids read the game through this.
setCtx({
  S: () => S, save, render, toast, modal, closeModal, img, bindArt, matImg, heroArt: h => heroArt(h as Hero), itemArt: icon => `item-${icon}-sm`,
  bl, level, heroPower: h => heroPower(h as Hero), go: t => go(t as Tab), dayKey, holdState, rollDay, dailyAllDone,
  tasksDone: () => { const d = rollDay(); return [DAILY_TASKS.filter(t => (d.done[t.k] ?? 0) >= t.n).length, DAILY_TASKS.length]; },
  claimTasks, tasksSheet, addMat, oreHave, takeOre, oreRarity, gainXp, squadPower,
  busy: id => onExped(id) || listed(id),
});

const fx = import('./fx');
render();
intro();
if (/[?&]howto\b/.test(location.search)) setTimeout(howTo, 900);
window.setInterval(tick, 250);
window.setInterval(() => { if ((S.listings ?? []).length && settleSales() && !document.querySelector('.modal, .title, .story-play')) render(); }, 2000);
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
    const r = cv.getBoundingClientRect(), dpr = crisp(3);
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
