// The save: its shape, a fresh one, loading it with every fix older saves need, and writing it back.
// S is one object for the whole session: change its fields, never replace it.
import { hidOf } from '../shared/places.mjs';
import { isLegend } from './legends';
import { HEROES, HERO_POOL, type BId, type HeroClass, type Rarity, type Tier } from './data';
import { type EconState } from './econ';
import { lift } from './gearpower';
export interface Hero { /** v59 (five59.ts): level of this Marshal's barracks */ guard?: number; /** v62: the next level in training */ drill?: { ends: number; ms: number }; /** v62: levels paid at the prices of v59, for what comes back when the hero burns */ guard59?: number; /** v62 (rest62.ts): runs of a day */ tired?: { d: string; n: number }; /** v55: the price of the fifth flame is paid */ crown?: boolean; /** v57: joined before the five seats, takes none of them */ old57?: boolean; id: string; lvl?: number; /** v51: the level it was bought with */ lvl0?: number; hid?: string; cls: HeroClass; name: string; rarity: Tier; base: number; itemId?: string; gear?: Record<string, string>; src?: 'guild' | 'pool' | 'market' | 'start'; serial?: number; lockUntil?: number; /** v52 (flames.ts): fire taken from burned heroes */ fire?: number; /** what it did */ deed?: import('./flames').Deed; /** ids of the heroes burned for it */ kin?: string[]; /** when it joined; 'old' for heroes from before records were kept */ since?: number; from?: 'old'; /** the pool number it was drawn with, kept for good */ born?: { t: Tier; n: number }; /** v53: its number from before the record, a keepsake */ old?: { t: Tier; n: number }; /** v53: the rarity it counts from in standing (flames.ts birthOf) */ b0?: Tier; /** v53: halls and days counted for a hero from before v53 on the road to the next rarity */ road?: [number, number]; /** v53 (hire.ts): a hired blade, and when its day ends */ hire?: number; up?: Partial<Record<'atk' | 'hp' | 'crit' | 'aspd' | 'mspd', number>>; upv?: Partial<Record<'atk' | 'hp' | 'crit' | 'aspd' | 'mspd', number>>; uq?: Partial<Record<'atk' | 'hp' | 'crit' | 'aspd' | 'mspd', string>> }
export interface Item { id: string; name: string; slot: string; rarity: Rarity; quality: number; power: number; props: string[]; by?: string; serial?: number; icon: number; plus?: number; /** v100: how often it was tempered */ heat?: number; /** v36: a trade weapon (arsenal.ts) fits only this trade */ cls?: HeroClass }
export interface Raid { /** v55: the share it pays */ pay?: number; /** v42: by the sealed way, and who went */ sealed?: boolean; squad?: string[];
  rift: string; ends: number; power: number; total: number;
  ev?: { id: string; at: number; done: boolean; paused?: number };
  mods: { loot: number; gold: number; rare: number; scroll?: boolean };
  fight?: { at: number; done: boolean; paused?: number; win?: boolean; started?: boolean };
  ally?: number; wound?: boolean; log: string[]; /** v46: its return has been said */ told?: boolean;
}
export interface Listing { id: string; kind: 'hero' | 'item'; ref: string; price: number; at: number; sellAt: number; sig?: string }
export interface State extends EconState {
  /** v59 (five59.ts): the five Marshals in their order, and heroes sent off the squad by hand */ five?: string[]; off5?: string[];
  /** v65 (tales65.ts): how far each hero's road home has come, by hero */ roads65?: Record<string, import('./tales65').Road65>;
  /** v53: the book of ash (graves.ts) */ graves?: import('./graves').Grave[];
  /** v53 (night.ts): beats of the night this guild let go: beat, who it was, who carries it */ quiet?: [number, string, string][]; /** beats whose heroes went back to the floor they stood on */ back?: number[];
  /** v53 (tale.ts): letters, trust, marks on the road, the chronicle */ tale?: import('./tale').Tale;
  /** v52: heroes gone for good, and how many of them carried a pool number, by the rarity they were drawn at */ ash?: { n: number; nums: number[] };
  /** v53 (ledger.ts): the guild's own key and what the devnet record said */ seal?: { x: string; y: string; d: string }; rec?: import('./ledger').Rec; /** v74 (mirror74.ts): copies on Solana devnet by the hero's number: token, wallet, transaction, when, and whether the server has seen it */ copies?: Record<string, { m: string; w: string; /** the transaction */ s?: string; at: number; ok?: 1 }>;
  /** v53 (calling.ts): heroes called since then, and who answered and was not taken in yet */ called?: number; /** v57: Hero chests opened since a chest brings one hero */ called57?: number; call?: { c?: { id: string; t: Tier; ns: number[] } };
  /** v60 (clanhall60.ts) */ clan?: import('./clanhall60').ClanState;
  /** v55 (arena55.ts): won only in the arena */ laurels?: number; /** arena seals by hero id, +1 power each */ seals?: Record<string, number>; /** today's fights and the arena shop */ ar?: import('./arena55').ArenaState;
  /** v53 (muster.ts) */ muster?: import('./muster').MusterSave;
  /** v53 (posts.ts): who keeps which building, and since when */ posts?: Partial<Record<BId, { h: string; at: number }>>;
  v: 3; wallet: string | null; gold: number; mats: Record<string, number>; hearts: number;
  heroes: Hero[]; items: Item[]; found: Record<string, { by: string; at: number }>; scrolls: string[];
  chests: number; gearCh?: number; hchest?: number; betaChest: boolean; keys: number; keysBought: number; legendSerial: number;
  /** v113 (recipes100.ts) */ strike?: import('./recipes100').Strike;
  raid: Raid | null; flags: Record<string, boolean | number | string>; seenCh: string[]; pool: number[]; intro: boolean; xp?: number; guild?: string;
  listings?: Listing[]; bought?: string[]; day?: string; trades?: { at: number; text: string; sig?: string }[];
  /** v109 (shop94.ts): recipes the traders are asked to look for */ wish?: string[];
  bkeys?: number; /** v62 (keys62.ts): pieces of the next key, and how many this week brought */ shards?: { n: number; week: string; got: number; /** v109: waiting for Monday */ wait?: number }; /** v62 (rest62.ts): runs in full the whole squad had today */ full62?: { d: string; n: number }; /** v62 (rest62.ts): rests bought today */ rests?: { d: string; n: number }; exped?: { ends: number; heroes: string[]; power: number }; daily?: Daily; ledger?: { day: string; in: number; out: number }; exch?: { day: string; spent: number; /** v55 (exchange55.ts): gold turned into Minisol today */ d?: string; n?: number };
  /** v55 (econ55.ts): runs, raids and stokes of a day */ runsDay?: { d: string; n: number }; raidsDay?: { d: string; n: number }; stokeDay?: { d: string; n: number }; /** chests the guardians of raids left today */ raidChest?: { d: string; n: number };
  /** before v36: one set of gear for the whole guild (now Hero.gear) */ kit?: Record<string, string>; /** v36: trade weapons found so far, armKey() */ arms?: string[]; relics?: Record<number, [number, number]>;
  /** v21 build anywhere: where the player put each building on the shard (island units). */
  town?: { pos?: Record<string, [number, number]>; /** the 3D base on trial: its yards, and the heaps cleared on each wild land (a bit each) */ pos3?: Record<string, [number, number]>; wild?: Record<number, number> };
  /** v23: Rift Taps the player built (as many as the shard can hold) and land brought back from the Rift */
  taps?: { id: string; lv: number; t: number }[]; land?: { pieces: number; bits: number; seen?: number; dry?: number };
  dust?: number; bld?: Record<BId, number>; builds?: { id: BId; ends: number; starts?: number }[]; charges?: { n: number; at: number }; sluiceAt?: number;
  avatar?: string; crest?: [number, number];
  /** v51: power every hero gained from the Keep's ember */ ember?: number; /** the day a missed day was last forgiven */ graceAt?: string;
  hold?: { /** the day of the last repeat chest */ again?: string; depth: number; best: Record<number, number>; rooms?: Record<number, number>; ms?: string[]; ms13?: boolean; r50?: boolean; patrol?: number; fails?: number; r8?: Record<number, number>; refund?: string; openRun?: string; /** v105: what the run under way has won so far, room by room; paid at the next visit if the page closes */ cut?: { r: import('./rift').RunResult; h: string; /** v158: the day it began, and that it was already taken up once */ day?: string; d0?: number; back?: boolean; /** v116: who the lent hero was */ hid?: string; depth: number; mode: import('./runsetup').RunMode; dust?: number; pay: number; hall?: import('./runsetup').HallPick }; cutBack?: string; day: string; gold: number; week: string; hearts: number; keys: number; runs: number; last?: string; c5?: number[]; mode?: 'delve' | 'hold' | 'deep'; deep?: number; r20?: boolean; /** floors of fifty rooms */ r158?: boolean; /** v158: pages of each floor's tale already read in its caches */ tale?: Record<number, number>; /** v43 Endless (endless.ts): the best wave ever, this week's best, the week's prizes taken */ /** v60 Survival, in seconds (`wave` is Endless until v59) */ surv?: { best: number; week: string; top: number; got: number[] }; /** v98: the Deep run's week, in rooms */ deepW?: { best: number; week: string; top: number; got: number[] }; wave?: { best: number; week: string; top: number; got: number[] } };
}
// One day of play: a login streak (gift once a day) and three small tasks that pay a Guild key.
export interface Daily { day: string; streak: number; gift: boolean; done: Record<string, number>; paid: boolean; /** v51: today's three, by key */ tasks?: string[]; /** v69: tasks whose own share is taken */ got?: string[]; /** v70: the day's one swap is used */ swap?: boolean; part?: { gold: number; dust: number }; /** the missed day before this one was forgiven */ kept?: boolean }

// ?slot=<name> keeps a separate save (for test runs and screenshots) without touching the main one.
export const SLOT = new URLSearchParams(location.search).get('slot')?.replace(/[^a-z0-9-]/gi, '').slice(0, 20);
export const KEY = 'riftforge-state-v3' + (SLOT ? ':' + SLOT : '');
export const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
export const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
export const uidGen = () => Math.random().toString(36).slice(2, 9);

export function fresh(): State {
  return {
    v: 3, wallet: null, gold: 50, mats: { 'iron:0': 3, 'ash:0': 2, 'crystal:0': 2, 'copper:0': 1 }, hearts: 0,
    heroes: [
      { id: uidGen(), hid: 'bor', cls: 'smith', name: 'Bor Anvilson', rarity: 0, base: 10, src: 'start', since: Date.now() },
    ],
    items: [], found: {}, scrolls: [], chests: 0, betaChest: false, keys: 0, keysBought: 0, legendSerial: 0,
    raid: null, flags: { tiers: true, pool2: true, gate: true, staged: true, placed: 'keep' }, seenCh: ['night'], pool: [...HERO_POOL], intro: false,
  };
}
// v53: one tab plays. The tab opened last owns the save; another one stops writing, or its older state would wipe out what was won
// here, and with it the guild's key. `known` is the text this tab last read or wrote: anything else in its place came from elsewhere.
const TAB = `${KEY}:tab`, me = Math.random().toString(36).slice(2) + Date.now().toString(36); let frozen = false, asleep = false, known: string | null = null;
try { localStorage.setItem(TAB, me); } catch { /* no storage: nothing to lose */ }
/** This tab no longer writes: the game goes on in another one. */
export const tabAsleep = () => asleep;
const sleepTab = () => { if (asleep || frozen) return; asleep = frozen = true; dispatchEvent(new Event('rf-other-tab')); };
/** True while the stored save is this tab's own. */
function ours() { try { const t = localStorage.getItem(TAB), now = localStorage.getItem(KEY); return (t === null || t === me) && (now === null || now === known); } catch { return true; } }
addEventListener('storage', e => { if ((e.key === KEY || e.key === TAB) && e.newValue !== null && !ours()) sleepTab(); });
export let S: State = (() => {
  try { known = localStorage.getItem(KEY); const s = JSON.parse(known || ''); if (s?.v === 3) return s; } catch { /* new state */ }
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
// v44: the seven Legends are always Legendary; a save that has one from before keeps the hero and gets the rarity.
if (!S.flags.legends) { for (const h of S.heroes) if (isLegend(h.hid) && h.rarity < 4) { h.base += (4 - h.rarity) * 6; h.rarity = 4; delete h.serial; S.flags.legendGift = true; } S.flags.legends = true; }
// Saves from before the Guild/pool split: the pool counts only heroes drawn with bought keys.
if (!S.flags.pool2) {
  S.pool = HERO_POOL.map((n, t) => n - S.heroes.filter(h => h.src === 'pool' && h.rarity === t).length);
  for (const h of S.heroes) if (h.src !== 'pool') delete h.serial;
  S.flags.pool2 = true;
}
// v53: a number that does not exist (a damaged save) is dropped before anything reads it.
for (const h of S.heroes) for (const k of ['born', 'old'] as const) { const x = h[k]; if (x && !(Number.isInteger(x.t) && Number.isInteger(x.n) && hidOf(x.t, x.n))) delete h[k]; }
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
// v27 test gift (owner, 2026-12-15): 20 Guild chests and 20 Guild keys, once, for saves that have played. v55: a guild that began under the
// new pace (step55) does not get it on its second visit; the tester pack in the Temple is for trying things out.
if (!S.flags.gift27 && S.flags.step55 === undefined && (S.xp ?? 0) > 0) { S.chests += 20; S.bkeys = (S.bkeys ?? 0) + 20; S.flags.gift27 = true; }
// v27b: guild chests split into gear and resource chests (half each); testers get three hero chests to try the new chest
if (!S.flags.ch3) { S.gearCh = Math.floor(S.chests / 2); S.flags.ch3 = true; }
if (!S.flags.gift27h && S.flags.step55 === undefined && (S.xp ?? 0) > 0) { S.hchest = (S.hchest ?? 0) + 3; S.flags.gift27h = true; }

// Days turn at the player's local midnight.
export const localDay = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function dayKey() { return localDay(Date.now()); }
// v55: a counted day only moves forward. A clock set back stays in the day that was saved, so nothing is counted anew. A day far ahead
// (the clock was wrong once) becomes today and keeps its counts, so nobody is locked out until that day comes.
/** For week keys: one Monday ahead still counts as the saved week. */
export const WEEK_AHEAD = 9;
/** The day (or week) kept in o[k] has not passed yet: its counts and marks still hold. */
export function sameDay<T extends object>(o: T, k: keyof T, now = dayKey(), ahead = 2): boolean {
  const d = o[k] as unknown; if (typeof d !== 'string' || d < now) return false;
  if (d > now && !((Date.parse(d) - Date.parse(now)) / 864e5 <= ahead)) (o as Record<keyof T, unknown>)[k] = now;
  return true;
}
/** Turns o[k] to today when its day has passed. True: the counts beside it start again. */
export function newDay<T extends object>(o: T, k: keyof T, now = dayKey(), ahead = 2): boolean {
  if (sameDay(o, k, now, ahead)) return false; (o as Record<keyof T, unknown>)[k] = now; return true;
}

if (S.daily && !S.daily.paid && (S.daily.done.offers ?? 0) >= 2 && !S.daily.done.duel) S.daily.done.duel = 1; // the day the duel task took the place of "Pick 2 powers"
if (S.kit) {
  const h = S.heroes.find(x => x.id === S.hold?.last) ?? [...S.heroes].sort((a, b) => b.base + 2 * (b.lvl ?? 1) - a.base - 2 * (a.lvl ?? 1))[0];
  if (h) { for (const x of S.heroes) delete x.gear; h.gear = S.kit; }
  delete S.kit;
}

// Every gold change is counted in today's ledger, so the profile can show what came in and what went out.
/** v51: the save as text, without the wallet; and back. Returns why a text can not be used, or nothing when it was written (the page then reloads). */
export const saveText = () => { const { wallet: _w, ...rest } = S as State & { wallet?: string }; void _w; const b = new TextEncoder().encode(JSON.stringify(rest)); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return `RF1.${btoa(s)}`; };
/** Names and ids of a save are drawn as HTML: no text or key may carry a mark that ends an attribute or opens a tag. */
const clean = (v: unknown): unknown => typeof v === 'string' ? v.replace(/[<>"`]/g, '') : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [String(clean(k)), clean(x)])) : v;
const whole = (x: unknown, nums: string[]) => { const o = x as Record<string, unknown> | null; return !!o && typeof o === 'object' && typeof o.id === 'string' && nums.every(k => Number.isFinite(o[k])); };
const DAMAGED = 'This save is damaged. Copy it again, from RF1 to the end.';
export function putSave(text: string): string | undefined {
  const t = text.trim(); if (!t.startsWith('RF1.')) return 'This is not a Riftforge save. It starts with RF1.';
  try { return takeSave(new TextDecoder().decode(Uint8Array.from(atob(t.slice(4)), c => c.charCodeAt(0)))); } catch { return DAMAGED; }
}
/** What a pasted text holds, to be shown before it takes the place of the base; nothing when it is no save. */
export function peekSave(text: string): { heroes: number; keep: number; gold: number } | undefined {
  try { const s = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.trim().slice(4)), c => c.charCodeAt(0)))) as State; return Array.isArray(s.heroes) && Number.isFinite(s.gold) ? { heroes: s.heroes.length, keep: Number(s.bld?.keep ?? 0), gold: Math.floor(s.gold) } : undefined; } catch { return; }
}
/** A whole save takes the place of the one in this browser, which stays under `:bak`. `seal`: the key of the base it belongs to (v71, save71.ts). The page must be loaded again after it. */
export function takeSave(raw: string, seal?: State['seal']): string | undefined {
  try {
    const s = clean(JSON.parse(raw)) as Record<string, unknown>;
    if (s.v !== 3 || !Array.isArray(s.heroes) || !s.heroes.length || !s.heroes.every(h => whole(h, ['rarity', 'base']) && typeof h.cls === 'string' && typeof h.name === 'string') || !Array.isArray(s.items) || !s.items.every(i => whole(i, ['rarity', 'power']) && typeof i.slot === 'string') || !Number.isFinite(s.gold) || !s.mats || typeof s.mats !== 'object') return DAMAGED;
    if (seal) s.seal = seal; delete s.wallet; if (S.wallet) s.wallet = S.wallet; if (!s.seal && S.seal) { s.seal = S.seal; s.rec = S.rec; } /* a save from before the record joins the base that is here */ const old = localStorage.getItem(KEY); if (old) localStorage.setItem(`${KEY}:bak`, old); localStorage.setItem(KEY, JSON.stringify(s)); frozen = true; return;
  } catch { return DAMAGED; }
}
let prevGold = S.gold, saveFailed = false;
export const save = () => {
  if (frozen) return; // a restored save waits for the reload
  lift(S.items); // v100: a Legendary piece is never weaker than a Mythic one
  if (!ours()) { sleepTab(); return; }
  S.ledger ??= { day: '', in: 0, out: 0 }; if (newDay(S.ledger, 'day')) S.ledger.in = S.ledger.out = 0;
  const d = S.gold - prevGold; if (d > 0) S.ledger.in += d; else S.ledger.out -= d; prevGold = S.gold;
  try { const text = JSON.stringify(S); localStorage.setItem(KEY, text); known = text; saveFailed = false; } catch { if (!saveFailed) { saveFailed = true; dispatchEvent(new Event('rf-save-failed')); } }
};
