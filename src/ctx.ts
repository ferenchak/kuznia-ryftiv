// v16 screens: the bridge between main.ts (which owns the game state and the shared helpers) and the screen modules
// (market.ts, heroes-grid.ts, inventory.ts, vaulthall.ts, neighbours.ts). main.ts fills G once, before the first render.
import type { BId, HeroClass, Rarity, Tier } from './data';

export interface CHero { /** v59 (five59.ts): level of this Marshal's barracks */ guard?: number; /** v62: the next level in training */ drill?: { ends: number; ms: number }; /** v62: levels paid at the prices of v59, for what comes back when the hero burns */ guard59?: number; /** v62 (rest62.ts): runs of a day */ tired?: { d: string; n: number }; crown?: boolean; old57?: boolean; id: string; lvl?: number; lvl0?: number; hid?: string; cls: HeroClass; name: string; rarity: Tier; base: number; itemId?: string; gear?: Record<string, string>; src?: 'guild' | 'pool' | 'market' | 'start'; serial?: number; lockUntil?: number; /** v52 (flames.ts): fire taken from burned heroes */ fire?: number; /** what it did */ deed?: import('./flames').Deed; /** ids of the heroes burned for it */ kin?: string[]; /** when it joined; 'old' for heroes from before records were kept */ since?: number; from?: 'old'; /** the pool number it was drawn with, kept for good */ born?: { t: Tier; n: number }; /** v53: its number from before the record */ old?: { t: Tier; n: number }; b0?: Tier; road?: [number, number]; hire?: number }
export interface CItem { id: string; name: string; slot: string; rarity: Rarity; quality: number; power: number; props: string[]; by?: string; serial?: number; icon: number; plus?: number; /** v100: how often a Legendary piece was tempered (temper100.ts) */ heat?: number; cls?: HeroClass }
export interface CListing { id: string; kind: 'hero' | 'item'; ref: string; price: number; at: number; sellAt: number; sig?: string }
export interface COffer { id: string; hero: CHero; price: number; guild: string }
export interface CState {
  /** v109 (shop94.ts): recipes the traders are asked to look for */ wish?: string[];
  /** v55 (arena55.ts): won only in the arena */ laurels?: number; /** arena seals by hero id, +1 power each */ seals?: Record<string, number>; /** today's fights and the arena shop */ ar?: import('./arena55').ArenaState;
  wallet: string | null; gold: number; dust?: number; mats: Record<string, number>; hearts: number;
  heroes: CHero[]; items: CItem[]; scrolls: string[]; found: Record<string, { by: string; at: number }>;
  arms?: string[]; chests: number; gearCh?: number; hchest?: number; called?: number; betaChest: boolean; keys: number; keysBought: number; bkeys?: number; pool: number[];
  flags: Record<string, boolean | number | string>; listings?: CListing[]; bought?: string[];
  trades?: { at: number; text: string; sig?: string }[]; bld?: Record<BId, number>; exped?: { ends: number; heroes: string[]; power: number }; guild?: string; xp?: number;
}
type StageOpt = import('./model3d').StageOptions;
type Stage = { play(clip: string): void; dispose(): void; pivot: { rotation: { y: number } } };

export interface Ctx {
  S: CState;
  save(): void; render(): void; toast(msg: string, kind?: 'ok' | 'warn' | 'epic', x?: { news?: boolean }): void;
  ART(n: string): string; img(n: string, cls?: string, alt?: string): string; svg(d: string, s?: number): string; ICON: Record<string, string>;
  modal(html: string): HTMLElement; closeModal(m: HTMLElement): void; bindArt(scope: ParentNode): void;
  heroCut(h: { cls: HeroClass; hid?: string }, sm?: boolean): string; heroPower(h: CHero): number;
  top3(): CHero[]; onExped(id: string): boolean; listed(id: string): boolean; worn(id: string): boolean;
  offers(): COffer[]; heroValue(h: { rarity: number; base: number }): number; itemValue(i: CItem): number;
  exchLeft(): number; exchBudget(): number; saleDelay(price: number, value: number): number; exchQuote(refs: string[]): { net: number; ok: boolean; n: number }; exchSell(refs: string[]): number;
  uidGen(): string; go(t: string): void; heroModel(h: { cls: HeroClass; hid?: string }): string | undefined;
  stage3d(host: HTMLElement, url: string, opt: StageOpt): Promise<Stage | null>;
  gearPicker(hid: string, slot: string): void; kit(h?: CHero): Record<string, string>; autoEquip(): void; riftHero(): CHero | undefined; gearHero(): CHero | undefined; wearerOf(id: string): CHero | undefined; equip(h: CHero, i: CItem): boolean; takeOff(id: string): void; growOf(h: { rarity: number }): number; bestFor(h: CHero, slot: string): CItem | undefined; foundArm(i: CItem): boolean; lvlCap(): number; lvlCost(h: CHero): { gold: number; dust: number };
  level(): number; guildName(): string; bl(id: BId): number; found(): number; squadPower(): number;
  buildingSheet(id: BId): void; /** v157: gold, dust, ore, the Keep and a free builder all allow the next level */ canBuild(id: BId): boolean; runHero(id: string): void; /** v73 the season's halls and goals */ season73(at?: { tab?: 'halls' | 'goals' }): void; tryPower(id: string): void; oddsTable(): string;
  seeded(seed: string): () => number; dayKey(): string;
}
export const G = {} as Ctx;
