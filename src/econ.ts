// v16 economy and meta: shared state types, the bridge to main.ts and small render helpers.
// energy.ts, premium.ts, upgrades.ts, gifts.ts and raids.ts read the game state through cx(), which main.ts sets once.
import './v16econ.css';
import { B_MAX, BUILDINGS, type BId, type El, type Rarity } from './data';

export interface Energy { n: number; at: number }
export interface QRaid { id: string; rift: string; heroes: string[]; power: number; starts: number; ends: number; /** v55 (econ55.ts): the share it pays, by how many went that day */ pay?: number; /** v57: a party's fight with the guardian */ fight?: { started?: boolean; win?: boolean }; /** v46: its return has been said */ told?: boolean; /** v53 (road.ts): what it met, until it is decided; then what that brought */ ev?: string; got?: { ore: number; rare: number; gold: number; scroll?: boolean } }
export type Stat = 'atk' | 'hp' | 'crit' | 'aspd' | 'mspd';
export interface EconState {
  /** Archero-style energy: n can sit above the cap when it came from gifts. */
  energy?: Energy;
  /** Minisol: bought on devnet or given as gifts. Bound to the player: never sold, listed, traded or converted. */
  glass?: number; glassBought?: number;
  talents?: Record<string, number>;
  /** v50: the guild season and the week's Minisol (season.ts) */ season?: import('./season').SeasonState; hchest?: number;
  gifts?: { /** v109: base gifts taken in all */ days?: number; free?: number; freeN?: number; lv?: number; got?: string[]; refill?: { day: string; n: number } };
  qraids?: QRaid[];
}
export interface EHero { id: string; name: string; cls: string; hid?: string; rarity: number; base: number; lvl?: number; up?: Partial<Record<Stat, number>>; upv?: Partial<Record<Stat, number>>; uq?: Partial<Record<Stat, string>>; gear?: Record<string, string> }
export interface EItem { id: string; name: string; slot: string; rarity: number; power: number; plus?: number; heat?: number; icon: number }
import type { Extra } from './notices';
import { forgeStep } from './recipes100';
export type EState = EconState & {
  gold: number; dust?: number; heroes: EHero[]; items: EItem[]; mats: Record<string, number>; bkeys?: number; xp?: number; chests: number; gearCh?: number;
  flags: Record<string, boolean | number | string>; wallet: string | null; bld?: Record<string, number>; charges?: { n: number; at: number };
  trades?: { at: number; text: string; sig?: string }[];
};
export interface Ctx {
  S(): EState; save(): void; render(): void; toast(m: string, k?: 'ok' | 'warn' | 'epic', x?: Extra): void;
  modal(html: string): HTMLElement; closeModal(m: HTMLElement): void;
  img(n: string, cls?: string, alt?: string): string; bindArt(scope: ParentNode): void; matImg(el: El): string; heroArt(h: EHero): string; itemArt(icon: number): string;
  bl(id: BId): number; level(): number; heroPower(h: EHero): number; go(tab: string): void; dayKey(): string;
  holdState(): { depth: number; rooms?: Record<number, number>; runs: number };
  rollDay(): { day: string; streak: number; gift: boolean; done: Record<string, number>; paid: boolean; kept?: boolean };
  dailyAllDone(): boolean; taskGift(): { key: number; gold: number; dust: number }; didTask(k: string, n?: number): void; /** the ore the next Keep level still lacks */ keepWants(): El | ''; tasksDone(): [number, number]; claimTasks(): void; tasksSheet(): void;
  addMat(el: El, r: Rarity, n?: number): void; oreHave(el: El, r: Rarity): number; takeOre(el: El, r: Rarity, n: number): void; oreRarity(boost: number): Rarity;
  gainXp(k: 'raid', pay?: number): void; busy(id: string): boolean; squadPower(): number;
}
let C: Ctx;
export const setCtx = (c: Ctx) => { C = c; };
export const cx = () => C;

export const svg = (d: string, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const CLOSE = '<path d="M6 6l12 12M18 6L6 18"/>';
/** Minisol: one violet (#9b5cff) cut gem, the same everywhere (top bar, market, costs, packs). Inline so it never waits on art. */
/** v36: what a purse holds, one modelled set (art-src/foes loot): gold, dust, energy, minisol, key, bridge, ore, heart, shard, heal. */
export const resIcon = (n: string, s = 18, cls = '') => `<img class="res-ic ${cls}" src="${n === 'laurel' ? '/img/v55/laurel' : `/img/v44/r-${n}`}.webp?v=1" width="${s}" height="${s}" alt="" draggable="false" decoding="async">`;
export const glassIcon = (s = 18) => resIcon('minisol', s, 'rg-ic');
export const boltIcon = (s = 16) => resIcon('energy', s, 'en-ic');

/** v110, one rule for every number of money: whole up to 9,999, then 24k, then 1.4M. What you have rounds down, what it costs rounds up,
    so a price never looks payable when it is not. Power, damage and a hero's number are always written whole. */
const short = (n: number, r: (x: number) => number) => { n = r(n); const a = Math.abs(n); return a < 10_000 ? n.toLocaleString('en') : a < 1e6 && Math.abs(r(n / 1000)) < 1000 ? `${r(n / 1000)}k` : `${(r(n / 1e5) / 10).toFixed(1).replace(/\.0$/, '')}M`; };
export const fmtN = (n: number) => short(n, Math.floor);
export const costN = (n: number) => short(n, Math.ceil);
export const fmtClock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = (n: number) => String(n).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`; };
/** "24 min", "1 h 5 min", "40 s". */
export const fmtLeft = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}\u00a0h${s % 3600 >= 60 ? ` ${Math.floor(s % 3600 / 60)}\u00a0min` : ''}` : s >= 60 ? `${Math.ceil(s / 60)}\u00a0min` : `${s}\u00a0s`; };

export interface Reward { gold?: number; dust?: number; energy?: number; glass?: number; /** key shards */ key?: number; ore?: number; /** v107: whole chests, opened in the Temple */ gchest?: number; rchest?: number; /** v116: opened without a key */ hchest?: number }
/** One row of cost or reward chips. `have` marks a cost the player cannot pay yet. */
export function chips(r: Reward, have?: Partial<Record<keyof Reward, number>>) {
  const one = (k: keyof Reward, ic: string, label: string) => {
    const n = r[k]; if (!n) return '';
    const less = have && (have[k] ?? 0) < n;
    return `<span class="ec-chip ${less ? 'short' : ''}" aria-label="${n} ${label}${less ? ', not enough' : ''}">${ic}<b>${have ? costN(n) : fmtN(n)}</b></span>`;
  };
  return `<span class="ec-chips">${one('gold', '<i class="coin"></i>', 'gold')}${one('dust', '<i class="dust"></i>', 'dust')}${one('energy', boltIcon(15), 'energy')}${one('glass', glassIcon(15), 'Minisol')}${one('key', '<img src="/img/v62/shard.webp?v=1" width="18" height="18" alt="">', r.key === 1 ? 'Key shard' : 'Key shards')}${one('ore', svg('<path d="M12 3l7 6-7 12-7-12z"/>', 15), 'Rare ore')}</span>`;
}
/** A modal sheet with a close button; Escape closes it. */
export function sheet(cls: string, title: string, body: string) {
  const m = C.modal(`<div class="panel ec-sheet ${cls}"><div class="ec-head"><h2>${title}</h2><button class="iconbtn x" data-close aria-label="Close">${svg(CLOSE, 18)}</button></div>${body}</div>`);
  const close = () => C.closeModal(m);
  m.querySelector('[data-close]')!.addEventListener('click', close);
  m.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') close(); });
  return { m, close };
}
/** Replace a sheet's body in place (after a purchase) and keep focus near where it was. */
export function redraw(m: HTMLElement, body: string, focusSel?: string) {
  const p = m.querySelector('.ec-sheet')!; p.querySelector('.ec-body')?.remove();
  p.insertAdjacentHTML('beforeend', body); C.bindArt(p);
  requestAnimationFrame(() => ((focusSel ? m.querySelector<HTMLElement>(focusSel) : null) ?? m.querySelector<HTMLElement>('.ec-body button:not(:disabled)') ?? m.querySelector<HTMLElement>('[data-close]'))?.focus({ preventScroll: true }));
}

// ---------- buildings: one short line per effect ----------
// The building sheet shows "now → next" with one unit; data.ts keeps the long sentences for other places.
const SHORT: Partial<Record<BId, (l: number) => [string, string]>> = {
  keep: l => [String(l), 'building level cap'],
  furnace: l => [`${3 * l}%`, forgeStep(l)],
  hall: l => [String(3 + 3 * l), 'hero level cap'],
  tower: l => [String(20 + 2 * l), 'energy cap'],
  gate: l => [String(raidSlots(l)), l >= 1 ? `raid ${raidSlots(l) === 1 ? 'slot' : 'slots'}, ${4 * l}% faster` : 'raid slots'],
  sluice: l => [`${5 * l}`, `gold an hour, with ${l < 4 ? 1 : l < 7 ? 2 : l < 10 ? 3 : 4} ore`],
  armory: l => [`+${3 * l}%`, 'attack in runs'],
  shrine: l => [`+${4 * l}%`, l >= 3 ? `spirit healing, revive at ${20 + 2 * l}%` : 'spirit healing'],
  workshop: l => { const n = l ? 1 + Math.floor((l - 1) / 3) : 0; return [String(n), n === 1 ? 'extra reroll a run' : 'extra rerolls a run']; },
  beacon: l => [`+${4 * l}%`, 'gold from rooms'],
};
export const raidSlots = (gateLevel: number) => gateLevel <= 0 ? 0 : Math.min(4, 1 + Math.floor(gateLevel / 3));
/** "3% → 6% wider strike zone". Buildings without a short form fall back to data.ts. */
export function effectLine(id: BId, l: number, next: number | null) {
  const f = SHORT[id];
  if (!f) { const d = BUILDINGS.find(b => b.id === id); return d ? (next !== null ? d.effect(next) : d.effect(l)) : ''; }
  const [a, unit] = f(l);
  if (next === null) return `<b>${a}</b> ${unit}`;
  const [b, unit2] = f(next);
  if (l && a === b && unit === unit2) { let k = next; while (k < B_MAX && f(k)[0] === a) k++; return `<b>${a}</b> ${unit}${f(k)[0] === a ? '' : `<span class="ec-later"><b class="ec-next">${f(k)[0]}</b> from level ${k}</span>`}`; } // v94: a level that changes nothing by itself says when the next change comes
  return l ? `<b>${a}</b> <span class="ec-arrow" aria-label="to">→</span> <b class="ec-next">${b}</b> ${unit2}` : `<b class="ec-next">${b}</b> ${unit2}`;
}
/** One line for what a building is for. */
export const BUILD_WHAT: Partial<Record<BId, string>> = {
  keep: 'No building rises above the Keep. It pulls new land from the Rift.',
  furnace: 'Forge gear from ore.',
  hall: 'Heroes train here.',
  tower: 'Reads the Rift\'s pulse, so the chains hold the way open longer: more energy. Runs start with more health.',
  gate: 'Sends heroes on raids for ore and gold.',
  sluice: 'Washes ore and gold out of the silt while you are away.',
  armory: 'Every hero hits harder in the Rift.',
  shrine: 'Forge spirits heal more. From level 3, one revive a run.',
  workshop: 'Lets you reroll power offers in runs.',
  beacon: 'Guides more gold home from the Rift.',
};

/** Guild talent level (account-wide upgrades, see upgrades.ts). */
export const talent = (id: string) => (C.S().talents ?? {})[id] ?? 0;
