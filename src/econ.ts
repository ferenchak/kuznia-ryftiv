// v16 economy and meta: shared state types, the bridge to main.ts and small render helpers.
// energy.ts, premium.ts, upgrades.ts, gifts.ts and raids.ts read the game state through cx(), which main.ts sets once.
import './v16econ.css';
import { BUILDINGS, type BId, type El, type Rarity } from './data';

export interface Energy { n: number; at: number }
export interface QRaid { id: string; rift: string; heroes: string[]; power: number; starts: number; ends: number }
export type Stat = 'atk' | 'hp' | 'crit' | 'aspd' | 'mspd';
export interface EconState {
  /** Archero-style energy: n can sit above the cap when it came from gifts. */
  energy?: Energy;
  /** Minisol: bought on devnet or given as gifts. Bound to the player: never sold, listed, traded or converted. */
  glass?: number; glassBought?: number;
  talents?: Record<string, number>;
  gifts?: { free?: number; freeN?: number; lv?: number; got?: string[]; refill?: { day: string; n: number } };
  qraids?: QRaid[];
}
export interface EHero { id: string; name: string; cls: string; hid?: string; rarity: number; base: number; lvl?: number; up?: Partial<Record<Stat, number>>; upv?: Partial<Record<Stat, number>>; uq?: Partial<Record<Stat, string>>; gear?: Record<string, string> }
export interface EItem { id: string; name: string; slot: string; rarity: number; power: number; plus?: number; icon: number }
export type EState = EconState & {
  gold: number; dust?: number; heroes: EHero[]; items: EItem[]; mats: Record<string, number>; bkeys?: number; xp?: number; chests: number;
  flags: Record<string, boolean | number | string>; wallet: string | null; bld?: Record<string, number>; charges?: { n: number; at: number };
  trades?: { at: number; text: string; sig?: string }[];
};
export interface Ctx {
  S(): EState; save(): void; render(): void; toast(m: string, k?: 'ok' | 'warn' | 'epic'): void;
  modal(html: string): HTMLElement; closeModal(m: HTMLElement): void;
  img(n: string, cls?: string, alt?: string): string; bindArt(scope: ParentNode): void; matImg(el: El): string; heroArt(h: EHero): string; itemArt(icon: number): string;
  bl(id: BId): number; level(): number; heroPower(h: EHero): number; go(tab: string): void; dayKey(): string;
  holdState(): { depth: number; rooms?: Record<number, number>; runs: number };
  rollDay(): { day: string; streak: number; gift: boolean; done: Record<string, number>; paid: boolean };
  dailyAllDone(): boolean; tasksDone(): [number, number]; claimTasks(): void; tasksSheet(): void;
  addMat(el: El, r: Rarity, n?: number): void; oreHave(el: El, r: Rarity): number; takeOre(el: El, r: Rarity, n: number): void; oreRarity(boost: number): Rarity;
  gainXp(k: 'raid'): void; busy(id: string): boolean; squadPower(): number;
}
let C: Ctx;
export const setCtx = (c: Ctx) => { C = c; };
export const cx = () => C;

export const svg = (d: string, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const BOLT = '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>';
export const CLOSE = '<path d="M6 6l12 12M18 6L6 18"/>';
/** Minisol: one violet (#9b5cff) cut gem, the same everywhere (top bar, market, costs, packs). Inline so it never waits on art. */
export const glassIcon = (s = 18) => `<svg class="rg-ic" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="M12 1.5l7.5 6.2-7.5 14.8L4.5 7.7z" fill="#9b5cff"/><path d="M12 1.5l7.5 6.2H12z" fill="#c7a6ff"/><path d="M12 1.5L4.5 7.7H12z" fill="#e3d3ff"/><path d="M4.5 7.7H12v14.8z" fill="#8447f2"/><path d="M12 7.7h7.5L12 22.5z" fill="#5f2cc0"/><path d="M12 1.5l7.5 6.2-7.5 14.8L4.5 7.7z" fill="none" stroke="#0e1420" stroke-width="1.3" stroke-linejoin="round"/><path d="M8.6 5.2l1.2-.9" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></svg>`;
export const boltIcon = (s = 16) => `<svg class="en-ic" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="#ffc247" stroke="#0e1420" stroke-width="1.4" stroke-linejoin="round"/></svg>`;

/** Compact numbers for the top bar: 980, 1.2k, 12k, 1.4M. */
export const fmtN = (n: number) => { n = Math.floor(n); const a = Math.abs(n); return a < 1000 ? String(n) : a < 10_000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : a < 1e6 ? `${Math.floor(n / 1000)}k` : `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`; };
export const fmtClock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = (n: number) => String(n).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`; };
/** "24 min", "1 h 5 min", "40 s". */
export const fmtLeft = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}\u00a0h${s % 3600 >= 60 ? ` ${Math.floor(s % 3600 / 60)}\u00a0min` : ''}` : s >= 60 ? `${Math.ceil(s / 60)}\u00a0min` : `${s}\u00a0s`; };

export interface Reward { gold?: number; dust?: number; energy?: number; glass?: number; key?: number; ore?: number }
/** One row of cost or reward chips. `have` marks a cost the player cannot pay yet. */
export function chips(r: Reward, have?: Partial<Record<keyof Reward, number>>) {
  const one = (k: keyof Reward, ic: string, label: string) => {
    const n = r[k]; if (!n) return '';
    const short = have && (have[k] ?? 0) < n;
    return `<span class="ec-chip ${short ? 'short' : ''}" aria-label="${n} ${label}${short ? ', not enough' : ''}">${ic}<b>${fmtN(n)}</b></span>`;
  };
  return `<span class="ec-chips">${one('gold', '<i class="coin"></i>', 'gold')}${one('dust', '<i class="dust"></i>', 'dust')}${one('energy', boltIcon(15), 'energy')}${one('glass', glassIcon(15), 'Minisol')}${one('key', svg('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>', 15), r.key === 1 ? 'Guild key' : 'Guild keys')}${one('ore', svg('<path d="M12 3l7 6-7 12-7-12z"/>', 15), 'Rare ore')}</span>`;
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
  furnace: l => [`${3 * l}%`, 'wider strike zone'],
  hall: l => [String(Math.max(3, 3 * l)), 'hero level cap'],
  tower: l => [String(20 + 2 * l), 'energy cap'],
  gate: l => [String(raidSlots(l)), l >= 1 ? `raid ${raidSlots(l) === 1 ? 'slot' : 'slots'}, ${4 * l}% faster` : 'raid slots'],
  sluice: l => [`${l < 4 ? 1 : l < 7 ? 2 : l < 10 ? 3 : 4}`, `ore and ${5 * l} gold an hour`],  armory: l => [`+${3 * l}%`, 'attack in runs'],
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
