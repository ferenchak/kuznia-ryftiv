// What the Town view (town2d.ts) is given and what it can do. main.ts talks to it only through these.
export type PlotState = 'built' | 'empty' | 'locked' | 'building' | 'ready';
export type PlotKind = 'big' | 'bld' | 'chest' | 'npc' | 'tap';
export interface TownPlot { key: string; kind: PlotKind; art?: string; scale?: number; state: PlotState; ring?: boolean; /** built level */ lv?: number;
  /** v16: this plot's land has just risen: the island eases out to show it. */
  fresh?: boolean }
export interface TownOpts { onPick(key: string): void; reduced(): boolean; onFail(): void;
  /** v21: a long press on a building (main.ts offers to move it). */
  onHold?(key: string): void;
  /** the 3D base: which heaps of a wild land are broken, a bit each; undefined before the land was ever reached */
  wild?: { get(land: number): number | undefined; set(land: number, done: number): void } }
export type Spot2 = [number, number];
export interface Town {
  /** Move the canvas into a freshly rendered host (main.ts re-renders the view often) and re-read its labels. */
  attach(host: HTMLElement): void;
  update(plots: TownPlot[]): void;
  /** The level-up moment: the new art drops onto its platform, dust rings out. */
  levelUp(key: string, stageUp: boolean): void;
  /** v21 build anywhere: the player's own spots (null = the designed layout) and the shard's size (0..2, grows with the Keep). */
  setLayout(pos: Record<string, Spot2> | null, stage: number): void;
  /** v38 painted Town: the mist lifts off the newest pad. */
  showPad?(): void;
  /** v23: the first free spot for a plot of this kind (front of the shard first), or null when the shard is full. */
  freeSpot(key: string): Spot2 | null;
  /** v21: lift a building; a ghost follows taps and drags over a snap grid. cb says whether the spot is free. */
  beginMove(key: string, cb: (ok: boolean) => void): boolean;
  /** Put it down (commit and the spot is free: returns the spot) or drop the move. */
  endMove(commit: boolean): Spot2 | null;
  dispose(): void;
  /** v29 painted Town: every plot's saved spot (a swap moves two buildings at once). */
  layoutNow?(): Record<string, Spot2>;
  /** v29: this plot is part of the painting and cannot move (the Keep, the Listening Well). */
  fixed?(key: string): boolean;
  /** v29: what the move bar says. */
  moveSay?: string;
}
