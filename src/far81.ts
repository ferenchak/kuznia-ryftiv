// v82 (owner's choice, 2026-12-26: "a second circle of floors"): the far side of the Rift. Whoever has won the way past floor 30 finds that the thirty
// worlds have grown back on their other side. A star's five worlds open together once the Keep's chain has an anchor there, and an anchor is what
// spare gold is for. Each world keeps the law of its star and one of its own, asks for more power than floor 30, and pays twice, once ever:
// at room 20 and for its guardian. Numbers: art-src/balance/sim.mjs (mode `far`). Page: farpage81.ts, save: S.far81.
import { cx } from './econ';
import { giveShards } from './keys62';
import { floorRooms, needPower, REACH_TIMES } from './rooms';
import { track } from './analytics';
import type { Twist } from './twists';
import { LAST_WORLD, PER_SYSTEM, SYSTEMS, WORLDS } from './worlds';

/** The room that gives a world's first mark. */
export const FAR_ROOM = 20;
/** Gold for the anchor of each star, and what every anchor adds to the gold of any run. */
export const ANCHOR = [10000, 16000, 24000, 34000, 46000, 60000, 75000, 90000, 105000, 120000, 140000, 160000], ANCHOR_GOLD = 0.03;
/** v109: behind the six stars hangs a second ring: the same thirty worlds once more, under six harder laws. Its worlds are counted 31 to 60, its stars 6 to 11. */
export const STARS = 2 * SYSTEMS.length, FAR_WORLDS = 2 * LAST_WORLD;
export const worldOf = (n: number) => (n - 1) % LAST_WORLD + 1, ringOf = (n: number) => Math.floor((n - 1) / LAST_WORLD), sunOf = (star: number) => SYSTEMS[star % SYSTEMS.length];
/** Marks at a star (of ten) that let the chain reach the next one. */
export const MARKS_ON = 5;
/** The power world `n` (1 to 60) asks on its far side. */
export const farAsk = (n: number) => Math.round(1715 + 9 * (n - 1) + 0.3 * (n - 1) ** 2);
export interface FarPay { dust: number; laurels: number; glass: number }
/** What a mark pays: `k` 0 for room 20, 1 for the guardian. */
export const farPay = (n: number, k: number): FarPay => k ? { dust: 200 + 20 * n, laurels: 8, glass: 5 } : { dust: 100 + 10 * n, laurels: 3, glass: 0 };
/** All ten marks of a star, and all sixty. */
export const STAR_PRIZE = { shards: 2, gear: 1 };

type Law = Partial<Twist> & { text: string };
const STAR_LAW: Law[] = [
  { text: 'Half as many foes again, and each has 30% less health.', crowd: 1.5, foeHp: .7 },
  { text: 'You and your foes hit 40% harder, and foes leave healing twice as often.', hitAll: 1.4, heal: 2 },
  { text: 'Foes run 10% faster, and an elite bursts where it falls.', star: 'ember', foeSpd: 1.1 },
  { text: 'Foe shots chill you, and your superpower comes back 25% faster.', star: 'salt', cd: .75 },
  { text: 'Foe shots bend towards you, and foes leave 30% more experience.', star: 'verge', xp: 1.3 },
  { text: 'Each cleared room heals you twice as much, and foes have 20% more health.', star: 'first', foeHp: 1.2 },
  // the second ring
  { text: 'Many more foes, each with 40% less health, and they leave 30% more experience.', crowd: 1.7, foeHp: .6, xp: 1.3 },
  { text: 'Your superpower comes back twice as fast, and foes have 30% more health.', cd: .5, foeHp: 1.3 },
  { text: 'An elite bursts where it falls, and foes have 25% more health.', star: 'ember', foeHp: 1.25 },
  { text: 'Foe shots chill you, and foes leave healing three times as often.', star: 'salt', heal: 3 },
  { text: 'Foe shots bend towards you, and foes run 15% faster.', star: 'verge', foeSpd: 1.15 },
  { text: 'You and your foes hit 60% harder, and each cleared room heals you twice as much.', star: 'first', hitAll: 1.6 },
];
const ROOM_LAW: Record<string, Law> = {
  pillars: { text: 'Pillars stand in every room.', rooms: 'pillars' }, bridge: { text: 'Every room is a bridge.', rooms: 'bridge' }, spikes: { text: 'Spikes rise in every room.', rooms: 'spikes' },
  dark: { text: 'No lamp burns in any room.', rooms: 'dark' }, ambush: { text: 'Foes come from both side walls.', rooms: 'ambush' }, crystal: { text: 'Crystals grow in every room.', rooms: 'crystal' },
  chief: { text: 'An elite leads the foes in every room.', rooms: 'mix', elites: true },
};
/** The five worlds of each star, in order. The last one always has the elites. */
const ROOMS_OF = [['pillars', 'crystal', 'dark', 'bridge', 'chief'], ['crystal', 'dark', 'pillars', 'spikes', 'chief'], ['bridge', 'pillars', 'ambush', 'crystal', 'chief'], ['pillars', 'dark', 'crystal', 'spikes', 'chief'], ['dark', 'pillars', 'bridge', 'ambush', 'chief'], ['crystal', 'spikes', 'dark', 'bridge', 'chief']];
export const starOf = (n: number) => Math.floor((n - 1) / PER_SYSTEM);
export interface FarWorld extends Twist { world: number; starText: string; ownText: string }
/** World `n` on its far side: its law for a run. Rooms there pay 20% more gold. */
export function farWorld(n: number): FarWorld {
  const st = starOf(n), s = STAR_LAW[st], r = ROOM_LAW[ROOMS_OF[(st + 2 * ringOf(n)) % ROOMS_OF.length][(n - 1) % PER_SYSTEM]];
  return { ...s, ...r, id: `far${n}`, name: WORLDS[worldOf(n) - 1].name, text: `${s.text} ${r.text}`, tip: '', own: true, gold: 1.2, world: worldOf(n), starText: s.text, ownText: r.text };
}
/** Its foes: those of floor 30, tougher by what it asks above that. */
export const farFoes = (n: number) => ({ depth: LAST_WORLD, tougher: farAsk(n) / needPower(LAST_WORLD) });

// ---------- the save ----------
export interface Far81 { /** anchors dropped, 0 to 12 */ a: number; /** marks of each world, 0 to 2 */ m: number[] }
type Box = { far81?: Far81; gold: number; dust?: number; laurels?: number; glass?: number; chests: number; gearCh?: number; hchest?: number };
const S = () => cx().S() as unknown as Box, int = (x: unknown, max: number) => { const n = Math.floor(Number(x)); return n > 0 ? Math.min(n, max) : 0; };
let clean: unknown;
function box(): Far81 {
  const s = S(); if (s.far81 && s.far81 === clean) return s.far81;
  const r = (s.far81 && typeof s.far81 === 'object' ? s.far81 : {}) as Partial<Far81>, m = Array.isArray(r.m) ? r.m : [];
  return clean = s.far81 = { a: int(r.a, STARS), m: Array.from({ length: FAR_WORLDS }, (_, i) => int(m[i], 2)) };
}
/** The way past the last floor is won: its guardian fell, or two runs came close (the rule of every way down, main.ts wayWon). */
export function farOpen() { const h = cx().holdState() as { depth: number; rooms?: Record<number, number>; r8?: Record<number, number> }; return h.depth >= LAST_WORLD && ((h.rooms?.[LAST_WORLD] ?? 0) >= floorRooms(false) || (h.r8?.[LAST_WORLD] ?? 0) >= REACH_TIMES); }
export const marksOf = (n: number) => box().m[n - 1] ?? 0;
export const starMarks = (s: number) => box().m.slice(s * PER_SYSTEM, (s + 1) * PER_SYSTEM).reduce((a, b) => a + b, 0);
/** Marks of one ring of six stars, of sixty. */
export const farMarks = (ring = 0) => box().m.slice(ring * LAST_WORLD, (ring + 1) * LAST_WORLD).reduce((a, b) => a + b, 0);
export const anchors = () => box().a;
/** What stands between the player and the anchor of star `s`: nothing, the marks of the star before, or gold. */
export function anchorState(s: number): 'done' | 'far' | 'marks' | 'gold' | 'ready' { const a = box().a; return s < a ? 'done' : s > a ? 'far' : s > 0 && starMarks(s - 1) < MARKS_ON ? 'marks' : S().gold < ANCHOR[s] ? 'gold' : 'ready'; }
export function dropAnchor(s: number): boolean {
  if (!farOpen() || anchorState(s) !== 'ready') return false; const b = box(); S().gold -= ANCHOR[s]; b.a = s + 1; cx().save(); track('far_anchor', { star: s + 1, gold: ANCHOR[s] }); return true;
}
/** Gold of every run, for the anchors that hold. */
export const anchorGold = () => 1 + ANCHOR_GOLD * box().a;
/** The best of the open worlds to go to next: the first without a mark, then the first whose guardian stands. */
export function farNext(): number { const b = box(), open = b.a * PER_SYSTEM, i = b.m.slice(0, open).findIndex(x => x < 1), j = b.m.slice(0, open).findIndex(x => x < 2); return (i >= 0 ? i : j >= 0 ? j : Math.max(0, open - 1)) + 1; }

export interface FarWon extends FarPay { /** marks this world has now */ marks: number; /** all ten of its star */ star: boolean; /** what the star's key shards became: a full purse turns them into dust */ shards: number; shardDust: number; /** all sixty of its ring */ all: boolean }
/** A run on the far side has ended in room `reached`. Pays the marks that are new. */
export function farWin(n: number, reached: number, cleared: boolean): FarWon | null {
  const b = box(); if (n < 1 || n > b.a * PER_SYSTEM) return null; const was = b.m[n - 1], now = Math.max(was, cleared ? 2 : reached >= FAR_ROOM ? 1 : 0); if (now === was) return null;
  const s = S(), won: FarWon = { dust: 0, laurels: 0, glass: 0, marks: now, star: false, shards: 0, shardDust: 0, all: false };
  for (let k = was; k < now; k++) { const p = farPay(n, k); won.dust += p.dust; won.laurels += p.laurels; won.glass += p.glass; }
  b.m[n - 1] = now; s.dust = (s.dust ?? 0) + won.dust; s.laurels = (s.laurels ?? 0) + won.laurels; s.glass = (s.glass ?? 0) + won.glass;
  if (starMarks(starOf(n)) === 2 * PER_SYSTEM) { won.star = true; const g = giveShards(STAR_PRIZE.shards, true); won.shards = g.shards; won.shardDust = g.dust; s.chests += STAR_PRIZE.gear; s.gearCh = (s.gearCh ?? 0) + STAR_PRIZE.gear; }
  if (farMarks(ringOf(n)) === 2 * LAST_WORLD) { won.all = true; s.hchest = (s.hchest ?? 0) + 1; }
  track('far_mark', { world: n, marks: now, all: farMarks() + farMarks(1) }); return won;
}
