// The Rift run: an endless defense on Canvas 2D. One hero, waves out of the crack, harder every second.
// The run always ends in defeat; everything picked up is kept. main.ts turns the result into gold, dust and ore.
import { cardHTML, chosen, focusOffer, powerPic, spin, warmPicks } from './picks54';
import { crispLayer, sharpness } from './crisp';
import type { Power } from './data';
import { HERO_K } from './ownmodels';
import { handHTML } from './hand91';
import { powerFx, castLook, zoneLook, lookOf, type Put } from './powerfx';
import { guardFx, guardHue } from './guardfx';
import { word } from './wordcache';
import type { PowKind } from './powers3d';
import { artsRun, type GlowPut } from './arts';
import { GIFTS, type LegendId } from './legends';
import { markMul } from './marks70';
import { ARTS, SUPER_STEP, type ArtId } from './skills';
import type { FoePose } from './room3d';
import { livePowers } from './live54';
import { flat54, K54 } from './lights54';
import { foeFx, guardShot, SHOT_HUE, SHOT_OF, type FoeHaz, type FoeShot, type Spill, type Spilt } from './foefx';
import { BY54, FIRST54, GROW54, pickPower, POWERS54, powersFromUrl, rollRarity, type Power as Power54, type R54 } from './powers54';
import { S, save } from './state';
import { ELEMENT_COL, ENEMIES, FAMILY, FLOOR_FOES, foesOf, preyOf, wavesOf, WEAK, type EDef, type Made } from './foes108';
import { foeArt } from './cards';
import './block108.css';
import { BLOWS, isTask, raceTime, SPOTS, taskAt, TASK_S, THIEF, type Task98 } from './tasks98';
import './tasks98.css';
import { sfx, isMuted, setMuted } from './sound';
import { FLOOR_AT } from './deaths58';
import { fightSound } from './fightsound';
import { bindSoundSet, soundSet } from './soundset';
import { ICON, svg } from './icons';
import './run13.css';

export interface RunHero {
  /** which hero of the forty: picks the look of the superpower */ hid?: string;
  /** v70: every fifth level (marks70.ts) */ mark?: number; name: string; cls: string; art: string; tier: number; power: number; hpMul: number; spdMul: number; sp: Power; startHp: number;
  /** v16 upgrades: attack multiplier and extra crit chance (0.03 = +3%) from the hero's stat steps. */
  atkMul?: number; crit?: number; aspd?: number; mspd?: number;
  /** v42: the skills the hero's rarity has opened (skills.ts), and what the weapon in hand adds (perks.ts) */
  arts?: ArtId[]; /** v44: a Legend's own gift */ legend?: LegendId; /** v52: flames it carries (flames.ts) */ flames?: number; /** v109: the hero's own strike colour (strike109.ts) */ strike?: string; perk?: { text: string; cards?: Record<string, number>; art?: ArtId };
}
/** v16 town buildings that change a run: Spirit Shrine (spirit heal bonus, one revive), Rune Workshop (rerolls). */
export interface RunTown { spiritHeal?: number; revive?: number; rerolls?: number }
import { TIER_COLOR } from './data';
/** v158: where a run stands at the door of a room, so one cut off by a closed page can go on from there. Shares of health, not points: the hero may have grown since. */
export interface RunAt { xp: number; need: number; max: number; hp: number; maxMul: number; picksN: number; dry: number; free: number; rerolls: number; /** the gifts that work once a run and were used: revived, shrine, eternal flame */ once: string }
export interface RunOpts { /** v158: go on with a run that was cut off */ from?: RunResult; /** v158: the next page of the floor's tale, asked for as the k-th cache opens; nothing when it was read before */ page?: (k: number) => { head: string; text: string } | undefined; /** v105: called at each new room with what the run would pay if it ended here, so a closed page costs no more than leaving */ onRoom?: (r: RunResult) => void; /** v93: five runs behind them: the line on how to move is no longer needed */ known?: boolean; /** v60: Survival (survival60.ts) */ endless?: boolean; deep?: boolean; hero: RunHero; depth: number; practice: boolean; heartsLeft: number; keysLeft: number; tutorial: boolean; enemyArt: (i: number) => string;
  groundArt?: string; propArt?: (i: number) => string; iconArt?: (sheet: 1 | 2) => string;
  town?: RunTown;
  /** A rigged GLB with run, idle and attack clips; when it loads, it replaces the painted hero in the run. */
  heroModel?: string;
  /** v37: try a hero's superpower: one room, foes keep coming, nothing is won or lost */ trial?: boolean;
  /** v36: how short the hero is of the floor's power (1 = enough). Foes get that much tougher and hit that much harder. */
  short?: number;
  /** delve: the depth's gold multiplier, so the gold in the HUD is the gold that is paid. */
  goldMul?: number; /** v55: the share of ore this run drops (econ55.ts) */ oreMul?: number;
  /** v37: how the Rift behaves today (twists.ts) */
  twist?: import('./twists').Twist;
  /** delve: the floor's painting (fl-<depth>); the 3D room takes its tint and accent from it. */
  floorArt?: string;
  /** v122: the crystal on the foes, by the floor's star (worlds.ts). */ coat?: number; /** v48: which photographed hall the 3D room is (halls.ts). */
  hall?: import('./halls').HallName;
  /** delve: the treasure cache as a GLB, shown in the 3D room. */
  chestModel?: string;
  /** delve: the floor's name (FLOORS[depth - 1] in main.ts), for the guardian's card; default `Floor <depth>`. */
  floorName?: string }
export interface RunResult { at?: RunAt; /** v75: frames a second, the share of slow ones in percent, stops over a tenth of a second, sharpness left in percent, no 3D */ pace?: { fps: number; slow: number; stalls: number; sharp: number; flat: boolean }; /** v37: superpowers used and attacks slipped by a hand's breadth */ supers: number; calls: number; rooms: number; floorCleared: boolean; seconds: number; kills: number; ore: number; bosses: number; hearts: number; gkeys: number; level: number; picks: string[]; left: boolean; /** v105: the page closed in the middle of it (cutRun in main.ts) */ cut?: boolean;
  /** delve: gold banked from cleared rooms (room-clear piles and treasure chests). */
  bankGold?: number;
  /** delve: the room the hero fell in; undefined on a clear or when leaving. Loot from that room is lost. */
  lostRoom?: number; /** what brought the hero down, and what to do about it */ fell?: string; /** v108: the best moment of the run, a picture */ still?: string; /** v96: the picture of the foe that did it */ fellBy?: number;
  /** delve: guaranteed ore drops collected (elite rooms, caches, every mini-guardian, the guardian). */
  oreRooms?: number }

// ROOMS, floorRooms and roomKind live in rooms.ts so main.ts can use them without pulling in the run.
import { floorRooms, askRise, needPower, roomKind } from './rooms';
import { clock, crowdAt, depthAt, guardAt, nextGuard, RAGE, rageAt } from './survival60';
import { guardDepth, HEART_WORLD, LAST_WORLD, LAWS, lawOf, payMul, type StarLaw, worldAt } from './worlds';
import { accOf, backOf, CLOSE, dodge, prowl, STYLES, TELL, think, turnsFor, type BossAtk, type Mind, type Room, type Step } from './foeai';
export { ROOMS, floorRooms, roomKind } from './rooms';
/** v16 room types that change how a room plays (layout, floor, light or how foes arrive). */
export type RoomType = '' | 'pillars' | 'bridge' | 'spikes' | 'dark' | 'ambush' | 'crystal' | Task98;
const TYPE_NAME: Record<RoomType, string> = { '': '', pillars: 'Pillar hall', bridge: 'Rift bridge', spikes: 'Spike floor', dark: 'Lightless room', ambush: 'Ambush', crystal: 'Crystal cave', stand: 'Hold out', race: 'Against the clock', circle: 'Circle of light', lamps: 'Three lamps', thief: 'The gold thief', light: 'Light feet' };
/** One line under the room's name when it opens: how the room plays. */
const TYPE_TIP: Record<RoomType, string> = { '': '', pillars: 'Use the pillars as cover.', bridge: 'Stay on the span.', spikes: 'Step off when the plates glow.', dark: 'Foes show only near your light.', ambush: 'Three waves from the sides.', crystal: 'Break the crystals for ore.', stand: 'Stay alive until the bar is full.', race: 'Beat them all before the bar runs out: double gold.', circle: 'Stand in the light until the bar is full.', lamps: 'Stand by each lamp until it burns.', thief: 'Catch him before the bar runs out: double gold.', light: 'Take fewer than three blows: double gold.' };

/** v128: how a room plays is told the first two times; after that its name is enough. */
const newTip = (t: RoomType) => { try { const k = 'rf-tip-' + t, n = +(localStorage.getItem(k) ?? 0); if (n < 2) localStorage.setItem(k, String(n + 1)); return n < 2; } catch { return true; } };

let W = 720, H = 1280;
/** A WebGL context can be made here (checked once, then released). */
function webglOk() {
  try { const c = document.createElement('canvas'), g = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null; if (!g) return false; g.getExtension('WEBGL_lose_context')?.loseContext(); return true; } catch { return false; }
}
// The run is an open field much larger than the screen; the camera follows the hero.
let WW = 2600, WH = 2600;
let RIFT = { x: WW / 2, y: WH / 2 };
const rmq = matchMedia('(prefers-reduced-motion: reduce)');
let rmOn = rmq.matches; rmq.addEventListener?.('change', e => { rmOn = e.matches; });
const reduced = () => rmOn;

// ---------- power-ups ----------
// v54: the list is powers54.ts, what they do and look like live54.ts. `val` holds what a weapon adds (perks.ts), `lv` the levels taken in the run.

// ---------- enemies ----------
// v18 pass 7: hue turn for common foes per floor (the painted foes are mostly violet): cyan, moss, ember in turn.
/** A desktop-wide window. Asked many times a frame: innerWidth would make the browser lay the page out each time. */
const WIDE = matchMedia('(min-width: 1024px)');
const FLOOR_HUE = [182, 92, 32, 182, 92, 182, 32, 92, 182, 32]; // target hues: cyan, moss, ember
// v26 (owner): bodies were too big for the room (the hero filled a fifth of the screen). Every body (hero and foes,
// their hit circles, melee reach and slam rings) is BODY times its old size, so the same room reads with real volume.
/** What the fall screen calls a foe. */
const FOE_NAME: Record<string, string> = { shard: 'A shardling', hound: 'A rift hound', husk: 'A husk', sling: 'A slinger', geode: 'A geode brood', wisp: 'A wisp', shield: 'A shieldbearer', imp: 'An imp', spider: 'A spider', beetle: 'A beetle', jelly: 'A jelly', serpent: 'A serpent', brute: 'A brute',
  boar: 'A boar', archer: 'An archer', sapper: 'A sapper', scorpion: 'A scorpion', crab: 'A crab', chanter: 'A chanter', gargoyle: 'A gargoyle', stag: 'A stag' };
const BURSTS = new Set(['wisp', 'jelly', 'sapper']), RUNS = new Set(['boar', 'gargoyle', 'hound', 'beetle']);
export const BODY = 0.5, MREACH = 0.65, PROP_K = 0.62;
for (const d of Object.values(ENEMIES)) d.r = Math.round(d.r * BODY);
/** v108: what a step raises on each floor: ash in the cinder hall, bone dust in the crypt, spray where water stands. */
const DUST: Record<string, string> = { citadel: '#cfc3ad', cinder: '#8f7468', crypt: '#d8d0b8', drowned: '#a9d6dc', glass: '#c9b9ea', engine: '#b3a48c' };
const RANGED = new Set(['sling', 'serpent', 'archer']);
// v16: how each foe attacks, Archero style: a tell (v124: a pose and what gathers on the body, foefx.ts; no mark on the floor), the strike,
// then a short recovery when it stands open and takes 25% more damage. lunge: a short leap along a locked line;
// shot / spread: aimed spit along a line that stops tracking at 60% of the tell; slam: a ring around itself;
// charge: a long run along a lane; burst: shards out in a ring. Wisps, jellies and sappers keep their fuse. v38: triple:
// three bolts along one line; mortar: two stings that run under the floor to where the hero is and is going; chant: mends its pack
// and drops a bell; dive: up, then down on one spot. v124: lob: a ball of acid thrown high that leaves a puddle; leap: the whole body comes down on the hero.
type FoeAtkKind = 'lunge' | 'shot' | 'spread' | 'slam' | 'charge' | 'burst' | 'triple' | 'mortar' | 'chant' | 'dive' | 'lob' | 'leap';
interface FoeAtk { type: FoeAtkKind; range: number; tell: number; cd: number; rec: number; len?: number; r?: number; spd?: number }
const FOE_ATK: Record<string, FoeAtk> = {
  shard: { type: 'lunge', range: 130, tell: 0.5, cd: 2.4, rec: 0.45, len: 110 },
  hound: { type: 'lunge', range: 200, tell: 0.5, cd: 2.1, rec: 0.5, len: 190 },
  imp: { type: 'lunge', range: 180, tell: 0.45, cd: 2.0, rec: 0.4, len: 170 },
  spider: { type: 'lunge', range: 300, tell: 0.55, cd: 2.6, rec: 0.55, len: 270 },
  sling: { type: 'lob', range: 460, tell: 0.6, cd: 2.6, rec: 0.4, r: 42 },
  serpent: { type: 'spread', range: 560, tell: 0.65, cd: 3.0, rec: 0.5 },
  husk: { type: 'slam', range: 115, tell: 0.65, cd: 2.6, rec: 0.6, r: 120 },
  brute: { type: 'leap', range: 250, tell: 0.8, cd: 2.8, rec: 0.75, r: 86 },
  geode: { type: 'burst', range: 380, tell: 0.6, cd: 3.4, rec: 0.5 },
  shield: { type: 'charge', range: 280, tell: 0.6, cd: 2.8, rec: 0.6, len: 200, spd: 400 },
  beetle: { type: 'charge', range: 520, tell: 0.7, cd: 3.2, rec: 0.7, len: 300, spd: 430 },
  boar: { type: 'charge', range: 600, tell: 0.75, cd: 3.0, rec: 0.85, len: 460, spd: 520 },
  archer: { type: 'triple', range: 560, tell: 0.7, cd: 2.9, rec: 0.55 },
  scorpion: { type: 'mortar', range: 480, tell: 0.6, cd: 3.2, rec: 0.55 },
  crab: { type: 'slam', range: 165, tell: 0.75, cd: 2.4, rec: 0.7, r: 175 },
  chanter: { type: 'chant', range: 620, tell: 0.85, cd: 4.0, rec: 0.7 },
  gargoyle: { type: 'dive', range: 360, tell: 0.7, cd: 3.0, rec: 0.75, r: 78, spd: 640 },
  stag: { type: 'burst', range: 400, tell: 0.65, cd: 3.2, rec: 0.55 },
};
for (const a of Object.values(FOE_ATK)) { a.cd *= 0.82; // v37: they come again sooner
  if (a.type === 'lunge' || a.type === 'charge') { a.range *= 0.75; a.len = (a.len ?? 0) * 0.7; } if (a.type === 'slam') { a.range *= 0.6; a.r = (a.r ?? 0) * 0.6; } }
/** v124: with no mark on the floor the first floors give a longer look at the body before the blow. */
const patience = (depth: number) => depth <= 2 ? 1.15 : depth <= 5 ? 1.08 : 1;
// Four guardians, one per floor in turn. Each has a fixed attack order with a one-second tell, and one more attack below half health.
// v133: ten bodies, each with its own order of attacks (STYLES in foeai.ts, the same order as here).
interface Guardian { name: string; art: number; r: number; filter: string }
// v16: mini-guardians stand in rooms 10, 20, 30 and 40: the guardians' figures at lower health, with an escort.
// v50: who they are, and which of the ten bodies they wear, belongs to the world (worlds.ts).
const bodyOf = (depth: number) => worldAt(depth).body;
/** "Guardian of the Breach Deck": the floor's name in a sentence takes a lower-case "the". */
const ofThe = (name: string) => 'the ' + name.replace(/^the\s+/i, '');
const BOSSES: Guardian[] = [
  // v14: each guardian has its own painted figure (enemy-14..17), drawn in the same style as the heroes.
  { name: 'Ghorzag the Breachguard', art: 14, r: 52, filter: 'none' },
  { name: 'Quorra, Mother Geode', art: 15, r: 58, filter: 'none' },
  { name: 'Skrixx the Carapace Tyrant', art: 16, r: 60, filter: 'none' },
  { name: 'KX-0, the Hollow Colossus', art: 17, r: 64, filter: 'none' },
  // v133: six more, art-src/foes/foes.py: a furnace, a bone serpent, a lamp spider, an abbot of glass, an engine knight, a heart moth
  { name: 'Morgrat the Slag Marshal', art: 22, r: 62, filter: 'none' },
  { name: 'Ossara, the Reliquary Mother', art: 23, r: 54, filter: 'none' },
  { name: 'Vashk the Lamp-Eater', art: 24, r: 60, filter: 'none' },
  { name: 'Iridion, the Glass Abbot', art: 25, r: 54, filter: 'none' },
  { name: 'VX-9, the Engine Knight', art: 26, r: 62, filter: 'none' },
  { name: 'Nyxatha, the Heartmother', art: 27, r: 56, filter: 'none' },
];
/** The figures a floor will bring, first come first: its own foes, those met on the floors above, its elites, its guardian and the star's others, then the smith and the broker. */
export function floorArts(depth: number): number[] {
  const n = FLOOR_FOES.length, F = foesOf(depth), next = foesOf(depth + 1), known = FLOOR_FOES.slice(0, Math.min(depth + 1, n));
  return [...new Set([...['shard', F.foe, F.late, ...known.flatMap(f => [f.foe, f.late]), F.elite, F.elite2, next.elite, next.elite2].map(k => ENEMIES[k].art), ...[10, 20, 30, 40, 50].map(r => BOSSES[bodyOf(guardDepth(depth, r))].art), 20, 21])];
}
for (const g of BOSSES) g.r = Math.round(g.r * BODY * 1.3); // guardians shrink a little less, so they still tower
// Hand-made room layouts in room units (0..1 across, 0..1 down the floor). p = rock pillar, c = crystal, b = low stone block.
type LayoutItem = [kind: 'p' | 'c' | 'b' | 'x', x: number, y: number]; // x = a crystal that breaks (crystal caves)
const row = (y: number, x0: number, x1: number, n: number): LayoutItem[] => Array.from({ length: n }, (_, i) => ['b', x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : 0), y] as LayoutItem);
const col = (x: number, y0: number, y1: number, n: number): LayoutItem[] => Array.from({ length: n }, (_, i) => ['b', x, y0 + (y1 - y0) * (n > 1 ? i / (n - 1) : 0)] as LayoutItem);
const LAYOUTS: LayoutItem[][] = [
  [['p', 0.27, 0.3], ['p', 0.73, 0.3], ['p', 0.27, 0.66], ['p', 0.73, 0.66]], // four pillars
  [...col(0.32, 0.3, 0.58, 4), ...col(0.68, 0.3, 0.58, 4)], // two lanes
  [...row(0.62, 0.2, 0.36, 2), ...row(0.62, 0.64, 0.8, 2), ['c', 0.5, 0.3]], // cover line with a gap
  [['p', 0.24, 0.28], ['p', 0.5, 0.47], ['p', 0.76, 0.66]], // diagonal
  [...row(0.4, 0.14, 0.42, 3), ...row(0.62, 0.58, 0.86, 3)], // chicane
  [['c', 0.18, 0.28], ['c', 0.82, 0.28], ['c', 0.18, 0.72], ['c', 0.82, 0.72], ['p', 0.5, 0.5]], // corners and a centre rock
  [...row(0.56, 0.38, 0.62, 3), ['b', 0.3, 0.46], ['b', 0.7, 0.46]], // bastion, open to the far wall so it never traps the way in
  [['c', 0.5, 0.3], ['c', 0.3, 0.42], ['c', 0.7, 0.42], ['c', 0.3, 0.62], ['c', 0.7, 0.62]], // crystal ring
  [['p', 0.3, 0.5], ['p', 0.7, 0.5], ...row(0.3, 0.44, 0.56, 2), ...row(0.7, 0.44, 0.56, 2)], // cross
  // v16: eleven more, so a 50-room floor rarely repeats one (each is also mirrored, flipped or jittered at random)
  [['p', 0.5, 0.32], ['b', 0.3, 0.55], ['b', 0.7, 0.55]], // arrowhead
  [...row(0.34, 0.25, 0.75, 4)], // a far firing line
  [['p', 0.2, 0.45], ['p', 0.8, 0.45], ['c', 0.5, 0.6]], // flanks
  [...col(0.5, 0.3, 0.48, 3), ['p', 0.24, 0.64], ['p', 0.76, 0.64]], // spine
  [['c', 0.3, 0.3], ['c', 0.7, 0.3], ['b', 0.5, 0.46], ['c', 0.3, 0.66], ['c', 0.7, 0.66]], // shrine
  [...row(0.3, 0.16, 0.34, 2), ...row(0.48, 0.66, 0.84, 2), ...row(0.66, 0.16, 0.34, 2)], // zigzag
  [['p', 0.34, 0.34], ['p', 0.66, 0.34], ['p', 0.5, 0.6]], // triangle
  [...row(0.46, 0.32, 0.68, 4)], // a wall across the middle, open at both ends
  [['b', 0.22, 0.32], ['b', 0.78, 0.32], ['b', 0.22, 0.62], ['b', 0.78, 0.62], ['c', 0.5, 0.47]], // four posts
  [['p', 0.3, 0.28], ['c', 0.62, 0.4], ['p', 0.4, 0.6], ['c', 0.75, 0.68]], // scatter
  [...col(0.25, 0.34, 0.6, 3), ['p', 0.66, 0.46]], // a lane and a rock
];
// Layouts for room types: the pillar hall, the crystal cave (x crystals break for ore) and the bridge (cover on the span).
const TYPE_LAYOUTS: Partial<Record<RoomType, LayoutItem[][]>> = {
  pillars: [
    [['p', 0.22, 0.28], ['p', 0.5, 0.28], ['p', 0.78, 0.28], ['p', 0.22, 0.48], ['p', 0.78, 0.48], ['p', 0.22, 0.68], ['p', 0.5, 0.62], ['p', 0.78, 0.68]],
    [['p', 0.18, 0.32], ['p', 0.39, 0.32], ['p', 0.61, 0.32], ['p', 0.82, 0.32], ['p', 0.18, 0.6], ['p', 0.39, 0.6], ['p', 0.61, 0.6], ['p', 0.82, 0.6]],
  ],
  crystal: [
    [['x', 0.24, 0.3], ['x', 0.31, 0.37], ['x', 0.72, 0.48], ['x', 0.66, 0.55], ['x', 0.28, 0.66], ['c', 0.52, 0.38]],
    [['x', 0.5, 0.3], ['x', 0.2, 0.45], ['x', 0.8, 0.45], ['x', 0.42, 0.62], ['x', 0.58, 0.62], ['p', 0.5, 0.46]],
  ],
  bridge: [[['b', 0.44, 0.38], ['b', 0.56, 0.62]], [['b', 0.5, 0.48]], [['b', 0.42, 0.32], ['b', 0.58, 0.32], ['b', 0.5, 0.64]]],
};
// A procedural layout: two to four mirrored pairs scattered across the middle of the room, never on the way in.
function procLayout(rnd: () => number): LayoutItem[] {
  const out: LayoutItem[] = [], n = 2 + Math.floor(rnd() * 3), kinds: LayoutItem[0][] = ['p', 'b', 'c'];
  for (let tries = 0; out.length < n * 2 && tries < 60; tries++) {
    const x = 0.14 + rnd() * 0.3, y = 0.26 + rnd() * 0.46, k = kinds[Math.floor(rnd() * 3)];
    if (out.some(([, ox, oy]) => Math.hypot(ox - x, oy - y) < 0.17)) continue;
    out.push([k, x, y], [k, 1 - x, y]);
  }
  if (rnd() < 0.5) out.push([rnd() < 0.5 ? 'p' : 'c', 0.5, 0.3 + rnd() * 0.3]);
  return out;
}
interface Enemy extends Mind { ph?: number; /** seconds to the next beat of a guardian's second wind */ wind?: number; /** its lunge came close */ near?: boolean; /** seconds left on a harpoon's line, reeled towards the hero */ drag?: number; /** seconds left stitched to its neighbours */ link?: number;
  /** A guardian's moves: a leap (time left in the air, from, to), digging, turning, blows left in a combo, runs left, time spent running in. */
  /** v133: an act that lasts (its name, seconds left, of how many, the angle it started at, the spot it runs round); a glass double's seconds left */ chan?: BossAtk; chanT?: number; chan0?: number; ca?: number; cx?: number; cy?: number; echo?: number; /** v133: this sweep of fire has burned the hero already */ lit?: boolean; /** a double is drawn as large as the one it copies */ big?: 'boss' | 'mini'; /** it has just stepped among its doubles and will stand open after the throw */ open?: boolean;
  air?: number; sx?: number; sy?: number; tx?: number; ty?: number; dig?: number; spin?: number; spinA?: number; combo?: number; legs?: number; hasteT?: number;
  /** v108: when a power it fears last struck it */ weakAt?: number; k: string; d: EDef; x: number; y: number; hp: number; max: number; slow: number; stun: number; hitCd: number; t: number; poison: number; poisonT: number; intent?: string; intentT?: number; vx?: number; vy?: number; fuse?: number; dead?: boolean; hitFlash?: number; kbx?: number; kby?: number; kbT?: number; touch?: number; chargeT?: number; pop?: number; emerge?: number; hold?: number; g?: Guardian; seqI?: number; enr?: boolean; numFx?: Fx; numAt?: number; burn?: number; burnT?: number; chill?: number; stk?: number; detour?: number; dvx?: number; dvy?: number;
  /** v16 attack state: tell length, recovery left (open to +25% damage), time to the next attack, lunge already hit, spit recoil. */
  tellD?: number; /** v35: how long its fall takes, and the attack it last wound up with the seconds since. */ pop0?: number; lastAct?: string; since?: number; hx?: number; hy?: number; rec?: number; atkCd?: number; struck?: boolean; spit?: number; /** v54 (live54.ts) */ w54?: Float64Array; fz?: number; sd54?: number }
interface Shot { near?: boolean; /** v124: what a foe threw (foefx.ts), and its own number */ fs?: FoeShot; seed?: number; /** v37: a superpower's thing in flight */ pow?: PowKind; spun?: number; kind?: 'arrow' | 'bolt' | 'knife' | 'bullet' | 'orb' | 'flask'; /** height above the ground in game px (shots leave from the weapon hand) */ h?: number; h0?: number; life0?: number; land?: boolean; x: number; y: number; vx: number; vy: number; dmg: number; r: number; life: number; foe?: boolean; chain?: number; splash?: number; pierce?: number; hit?: Set<Enemy>; col: string; /** v54: walls it may still bounce off, ice, what a pass through a foe leaves of its harm */ bounce?: number; ice?: boolean; fade?: number; tint?: number }
interface Drop { x: number; y: number; k: 'xp' | 'ore' | 'heal' | 'heart' | 'key' | 'gold'; v: number; t: number; g?: boolean; fl?: number; fx0?: number; fy0?: number;
  /** v36: seconds since it fell, where it sprang from, how high it is (game px) and which way it faces. */ a?: number; ox?: number; oy?: number; tx?: number; ty?: number; h?: number; sp?: number }
interface Fx { x: number; y: number; r: number; t: number; life: number; col: string; ring?: boolean; text?: string; /** a label on an ink plate, with an optional tip line under it */ plate?: boolean; sub?: string; kind?: 'spawn' | 'muzzle' | 'slash' | 'spark' | 'dust' | 'bolt' | 'poof' | 'num' | 'shock' | 'beam' | 'spike' | 'crag'; x2?: number; y2?: number; h?: number; h2?: number; a?: number; arc?: number; vx?: number; vy?: number; num?: number; crit?: boolean; t1?: number }
interface Zone { x: number; y: number; r: number; dps: number; t: number; slow?: number; heal?: number; boom?: number; fire?: boolean; t0?: number; /** an aura: it stays on its hero */ on?: boolean; col?: string }
interface Prop { x: number; y: number; r: number; art: number; s: number; block?: boolean; /** a crystal that breaks */ hp?: number; max?: number; hitT?: number }
interface Ally { t: number; a: number; dmg: number; cd: number; kind: 'wolf' | 'bee' | 'drone' | 'blade'; x: number; y: number; fx: number; fy: number; ph: number; age: number; since: number; go?: number; /** the wolf that never leaves (legends.ts) */ own?: boolean; /** v54: one of the Spirit wolves */ pack?: boolean }

// v36: foes grow with the power a floor asks for (rooms.ts NEED), so a hero who meets it fights as hard as on floor 1.
const floorHp = (d: number, e = needPower(d)) => { return Math.pow((10 + 0.6 * e) / 16, 0.95); };
/** v50: how much further along its road a floor starts. needPower already carries the growth; before v50 a second, steeper curve stood on top of it. */
const depthVt = (d: number) => Math.min(d - 1, 9) * 6 + Math.max(0, d - 10) * 2;
const floorDmg = (d: number, e = needPower(d)) => Math.pow((100 + 4 * e) / 140, 0.7);
/** Survival: the depth of its minute without what floors ask above that since v95, so a record made before it still stands for the same feat. */
const holdAsk = (d: number) => needPower(d) - askRise(d);
export function runRift(opts0: RunOpts): Promise<RunResult> {
  const o = opts0.endless ? { ...opts0, depth: depthAt(1) } : opts0; // v60 Survival: its own ladder of depths, a step each minute (survival60.ts)
  return new Promise(resolve => {
    // v16 floor plan: ROOMS rooms (10 in the tutorial); see roomKind() for what each decade of ten holds.
    // ?debug3d&treasure makes every room a treasure cache (to check the chest opening)
    const forceT = location.search.includes('debug3d') && /[?&]treasure\b/.test(location.search);
    const EN = !!o.endless, WAVE = EN ? 'Minute' : 'Room';
    const LAST = o.trial ? 1 : EN ? 9999 : floorRooms(o.tutorial, o.deep), kindOf = (r: number) => o.trial ? '' as const : forceT && r < LAST ? 'treasure' as const : EN ? '' as const : roomKind(r, o.tutorial, o.deep);
    const brokerAfter = (r: number) => !o.tutorial && !EN && (r === 15 || r === 35);
    // Room types, planned once per floor: rooms 3 and 7 of the first decade ease them in (a pillar hall, a crystal
    // cave); later decades add the bridge and the ambush, then spike traps, then the dark room, and use them more often.
    const rtype: RoomType[] = [];
    { const unlock: RoomType[][] = [['pillars', 'crystal'], ['pillars', 'crystal', 'bridge', 'ambush'], ['pillars', 'crystal', 'bridge', 'ambush', 'spikes'], ['pillars', 'crystal', 'bridge', 'ambush', 'spikes', 'dark'], ['pillars', 'crystal', 'bridge', 'ambush', 'spikes', 'dark']];
      let prev: RoomType = '';
      if (!EN) for (let r = 1; r <= LAST; r++) {
        const k = kindOf(r), dec = Math.floor((r - 1) / 10), d = r % 10; let ty: RoomType = '';
        if (!o.tutorial && (k === '' || k === 'elite') && !brokerAfter(r)) {
          const all = o.twist?.rooms, kinds = unlock[4].filter(x => x !== prev && !(k === 'elite' && x === 'ambush'));
          if (all) ty = all === 'mix' ? kinds[Math.floor(Math.random() * kinds.length)] : all === 'ambush' && k === 'elite' ? '' : all; // v73: a hall of the season
          else if (d === 4) ty = taskAt(o.depth, dec); // v98: one room of every ten asks for something else than a clean floor
          else if (dec === 0) ty = d === 3 ? 'pillars' : d === 7 ? 'crystal' : '';
          else if (d > 1 && Math.random() < [0, 0.5, 0.6, 0.65, 0.7][dec]) { const pool = unlock[dec].filter(x => x !== prev && !(k === 'elite' && x === 'ambush')); ty = pool[Math.floor(Math.random() * pool.length)]; }
        }
        rtype[r] = ty; if (ty) prev = ty;
      }
    }
    const typeOf = (r: number) => rtype[r] ?? '';
    const law: StarLaw = o.trial || o.tutorial ? '' : o.twist?.own ? o.twist.star ?? '' : lawOf(o.depth);
    const labelOf = (r: number) => { const k = EN ? guardAt(r) : kindOf(r);
      return k === 'boss' ? 'Guardian' : k === 'mini' ? 'Mini-guardian' : k === 'rest' ? 'Forge spirit' : k === 'treasure' ? 'Treasure cache' : k === 'elite' ? (brokerAfter(r) ? 'Elite, then the broker' : typeOf(r) ? `Elite, ${TYPE_NAME[typeOf(r)].toLowerCase()}` : 'Elite') : TYPE_NAME[typeOf(r)] || `${WAVE} ${r}`; };
    // The strip and the side list show the ten rooms of the current decade.
    const stripKind = (r: number) => EN ? guardAt(r) : kindOf(r);
    const stripHtml = (b: number) => Array.from({ length: Math.min(10, LAST - b) }, (_, i) => `<li data-r="${b + i + 1}" class="${stripKind(b + i + 1) === 'mini' ? 'boss mini' : stripKind(b + i + 1)}"></li>`).join('');
    const sideHtml = (b: number) => Array.from({ length: Math.min(10, LAST - b) }, (_, i) => `<li data-r="${b + i + 1}" class="${stripKind(b + i + 1) === 'mini' ? 'boss mini' : stripKind(b + i + 1)}"><i></i><span>${labelOf(b + i + 1)}</span></li>`).join('');
    // Titles and card names use the display face: wait for it (at most 1.5 s) before the first offer, so cards never reflow.
    let fontsOk = !document.fonts;
    const fontsReady = fontsOk ? Promise.resolve() : Promise.race([Promise.all(['700 21px "Almendra"', '700 40px "Almendra"', '500 14px "Exo 2"', '600 12px "Exo 2"', '700 16px "Exo 2"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(() => { fontsOk = true; });
    WW = 760; WH = 1150; RIFT = { x: WW / 2, y: WH / 2 };
    // The arena is 720 wide; on tall phones it grows taller so it fills the screen instead of leaving bars.
    // Phones see a closer camera (600 wide) so the hero and foes read at thumb size; wide screens see more of the field.
    const portrait = innerWidth < innerHeight;
    // v15: the delve room is drawn in real 3D under this canvas when WebGL works (room3d.ts); the 2D room stays as the fallback.
    const want3d = webglOk();
    // In a portrait delve the camera zooms so the room's far wall starts just under the slim HUD (about 58 px).
    W = portrait && want3d ? WW : portrait ? (Math.round(Math.max(520, Math.min(600, WH * innerWidth / Math.max(1, innerHeight - 58))))) : innerWidth >= 1100 ? 960 : Math.round(Math.min(1500, Math.max(1000, 820 * innerWidth / innerHeight))); H = portrait ? Math.round(Math.min(want3d ? 2400 : 1400, Math.max(980, W * innerHeight / innerWidth))) : 820;
    // In 3D the phone sees the whole width of the room, as in the genre; the far wall rises into the space under the HUD.
    const root = document.createElement('div');
    root.className = o.trial ? 'holdrun trial' : 'holdrun';
    root.setAttribute('role', 'application'); root.setAttribute('aria-label', 'Rift run');
    root.innerHTML = `<div class="hr-stage" style="aspect-ratio:${W} / ${H}"><canvas width="${W}" height="${H}"></canvas>${want3d ? `<div class="hr-cover${o.tutorial ? ' first' : ''}" aria-hidden="true"${o.floorArt ? ` style="--fa:url('${o.floorArt}')"` : ''}><b>${o.floorName ? o.floorName.replace(/[<>&"]/g, '') : `Floor ${o.depth}`}</b>${!o.trial ? `<small>${EN ? 'Stronger every minute' : `${LAST} rooms`}</small>` : ''}<em>Lighting the hall</em>${o.tutorial ? `<p class="hr-teach">${handHTML('drag')}<span>Drag to run</span><span>Stop to strike</span></p>` : ''}</div>` : ''}
      <div class="hr-top r13 delve"><div class="hr-hp" role="img" aria-label="Health"><i></i><span></span></div>
        <button class="hr-pause" aria-label="${o.trial ? 'Leave practice' : 'Pause'}">${o.trial ? '✕' : 'II'}</button>
        <div class="hr-xpw"><b class="hr-lv">Lv 1</b><span class="hr-hpn" role="img" aria-label="Health"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14S2 10 2 5.5A3 3 0 018 4a3 3 0 016 1.5C14 10 8 14 8 14z"/></svg><b aria-hidden="true"></b></span><div class="hr-xp"><i></i></div></div>
        <div class="hr-stats"><span class="hr-gold" role="img" aria-label="0 gold banked"><i class="hr-coin" aria-hidden="true"></i><b aria-hidden="true">0</b></span><span class="hr-ore" role="img" aria-label="0 ore"><i class="hr-coin ore" aria-hidden="true"></i><b aria-hidden="true">0</b></span></div>${`<div class="hr-roomw"><ol class="hr-rooms" aria-hidden="true">${stripHtml(0)}</ol><b class="hr-rn">${EN ? '0:00' : `1/${LAST}`}</b><small class="hr-next" aria-live="polite"></small></div>`}
        <div class="hr-boss" hidden>${EN ? '<em class="hr-bc">0:00</em>' : ''}<b></b><div><i></i></div></div></div>
      <div class="hr-bossintro" hidden aria-live="polite" style="animation-duration:2.6s"><small>Guardian of ${o.floorName ? ofThe(o.floorName) : `floor ${o.depth}`}</small><b></b><span class="hr-bossline" style="display:block;max-width:34ch;margin:6px auto 0;font:500 13px/1.35 var(--ui);color:#d9d2c3;text-wrap:balance"></span></div>
      <button class="hr-super" aria-label="${o.hero.sp.name}"><i class="s92"><img class="ic" src="/img/v92/pw/${lookOf(o.hero.hid, o.hero.sp.kind).prop}.webp?v=1" alt=""><svg viewBox="0 0 112 112" aria-hidden="true"><circle class="cd" cx="56" cy="56" r="42.6" pathLength="113"/></svg><img class="rim" src="/img/v92/super-a.webp?v=1" alt=""></i><kbd class="hr-key" aria-hidden="true">Space</kbd><span>${o.hero.sp.name}</span></button>
      <div class="hr-joy" hidden><i></i></div><div class="hr-over" hidden></div>
      <p class="hr-hint${o.tutorial ? ' h91-h gone' : o.known ? ' gone' : ''}">${o.trial ? (matchMedia('(pointer: coarse)').matches ? `Practice. Tap the round button for ${o.hero.sp.name}. It recharges faster here.` : `Practice. Press Space for ${o.hero.sp.name}. It recharges faster here.`) : o.tutorial ? '' : matchMedia('(pointer: coarse)').matches ? 'Drag to move. Tap the round button for your superpower.' : 'Move with WASD or arrows. Space for your superpower.'}</p>
      <p class="hr-rname" hidden aria-live="polite"><b></b><span></span></p><p class="hr-page" aria-live="polite"><b></b><span></span></p></div>${!portrait ? `
      <aside class="hr-side l" aria-label="Powers this run"><h3>${o.hero.name.split(',')[0]}</h3><p class="hs-sp"><b>${o.hero.sp.name}</b>${o.hero.sp.text}</p>${o.hero.legend ? `<h4>Gift</h4><ul class="hs-sk"><li><b>${GIFTS[o.hero.legend].name}</b><small>${GIFTS[o.hero.legend].text}</small></li></ul>` : ''}${o.hero.arts?.length || o.hero.perk ? `<h4>Skills</h4><ul class="hs-sk">${(o.hero.arts ?? []).map(a => `<li><b>${ARTS[a].name}</b><small>${ARTS[a].text}</small></li>`).join('')}${o.hero.perk ? `<li><b>Your weapon</b><small>${o.hero.perk.text}.</small></li>` : ''}</ul>` : ''}<h4>Powers</h4><ul class="hs-pw"><li class="none">Level up to pick one.</li></ul></aside>
      <aside class="hr-side r" aria-label="Floor"><h3>${EN ? 'Survival' : `Floor ${o.depth}`}</h3><p class="hs-dec">${WAVE}s 1 to 10${EN ? '' : ` of ${LAST}`}</p><ol class="hs-floor">${sideHtml(0)}</ol></aside>` : ''}`;
    document.body.appendChild(root);
    document.documentElement.classList.add('in-run');
    const cv = root.querySelector('canvas')!, ctx = cv.getContext('2d')!; crispLayer(cv, ctx, W, H);
    const hpBar = root.querySelector<HTMLElement>('.hr-hp i')!, hpTxt = root.querySelector<HTMLElement>('.hr-hp span')!, hpNum = root.querySelector<HTMLElement>('.hr-hpn b')!, hpNumW = root.querySelector<HTMLElement>('.hr-hpn')!, xpBar = root.querySelector<HTMLElement>('.hr-xp i')!;
    const lvEl = root.querySelector<HTMLElement>('.hr-lv')!;
    const oEl = root.querySelector<HTMLElement>('.hr-ore')!, gEl = root.querySelector<HTMLElement>('.hr-gold'), rnEl = root.querySelector<HTMLElement>('.hr-rn'), nxEl = root.querySelector<HTMLElement>('.hr-next'); if (EN) nxEl?.classList.add('keep');
    // p10 r15: the segment row is explained by one line, what the next room holds
    const KIND_LABEL: Record<string, string> = { boss: 'Guardian', mini: 'Mini-guardian', rest: 'Rest', treasure: 'Treasure', elite: 'Elite', '': 'Fight' };
    const bossEl = root.querySelector<HTMLElement>('.hr-boss')!, bossBar = bossEl.querySelector<HTMLElement>('i')!, roomW = root.querySelector<HTMLElement>('.hr-roomw'), introEl = root.querySelector<HTMLElement>('.hr-bossintro')!;
    const hud = { ore: -1, gold: -1, lv: -1, room: -1, boss: '', clock: '' };
    const supBtn = root.querySelector<HTMLButtonElement>('.hr-super')!, supRing = root.querySelector<SVGCircleElement>('.cd')!;
    warmPicks(); const over = root.querySelector<HTMLElement>('.hr-over')!, joy = root.querySelector<HTMLElement>('.hr-joy')!, hint = root.querySelector<HTMLElement>('.hr-hint')!;
    // v17 round 3: the room's name and how it plays, as a line of text under the HUD for a moment (never over the hero).
    const rnameEl = root.querySelector<HTMLElement>('.hr-rname')!; let rnameT = 0;
    const roomName = (name: string, tip: string) => { rnameEl.querySelector('b')!.textContent = name; rnameEl.querySelector('span')!.textContent = tip; rnameEl.hidden = false; rnameEl.classList.remove('on'); void rnameEl.offsetWidth; rnameEl.classList.add('on'); rnameT = 2.2; };

    // v158: a page of the floor's tale lies in each cache. Nobody fights here, so it stays on the screen until the hero walks on.
    const pageEl = root.querySelector<HTMLElement>('.hr-page')!;
    const showPage = () => { const q = o.page?.(Math.floor(room / 10) + 1); if (!q) return; pageEl.querySelector('b')!.textContent = q.head; pageEl.querySelector('span')!.textContent = q.text; pageEl.classList.add('on'); };

    // art
    const load = (src: string) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };
    const heroImg = load(o.hero.art);
    const eImg = Array.from({ length: 38 }, (_, i) => i < 18 || i > 21 && i < 28 || i >= 30 ? load(o.enemyArt(i)) : new Image());
    const pImg = Array.from({ length: 6 }, (_, i) => load(o.propArt ? o.propArt(i) : ''));
    // The animated 3D hero, when there is one.
    let rig: import('./hero3d').HeroRig | null = null, atkFlag = false, frameDt = 0;
    let r3: import('./room3d').Room3D | null = null, r3Done = !want3d;
    // The GPU context went away mid-run: the rest of the run is drawn by the 2D renderer (room, foes and hero).
    const drop3d = () => {
      const r = r3; r3Done = true; if (!r) return;
      r3 = null; VW = W; VH = H; camSnap = true; r.dispose();
      if ((globalThis as { __r3?: unknown }).__r3 === r) delete (globalThis as { __r3?: unknown }).__r3;
    };
    const loadRig = () => { if (o.heroModel) import('./hero3d').then(m => m.heroRig(o.heroModel!)).then(r => { if (ended) r?.dispose(); else rig = r; }).catch(() => {}); };
    if (want3d) import('./room3d').then(m => { const now = [...new Set([...enemies.map(e => e.g?.art ?? e.d.art), ...waves.flat().flatMap(k => ENEMIES[k] && !ENEMIES[k].boss && !ENEMIES[k].mini ? [ENEMIES[k].art] : [])])]; return m.createRoom3D({ stage: root.querySelector<HTMLElement>('.hr-stage')!, W, H, WW, WH, top: ROOM_TOP, door: DOOR, spot: SPOT, hall: o.hall ?? 'citadel', coat: o.coat, arts: [...new Set([...now, ...floorArts(o.depth)])], first: now.length || 5,
      props: pImg, foes: eImg, heroArt: heroImg, heroModel: o.heroModel, chestModel: o.chestModel, phone: matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600, reduced, onLost: drop3d }); })
      .then(r => { r3Done = true; if (!r) { loadRig(); return; } if (ended) { r.dispose(); return; } r3 = r; if (location.search.includes('debug3d')) (globalThis as { __r3?: unknown }).__r3 = r; cv.before(r.canvas); r.canvas.insertAdjacentHTML('afterend', '<i class="hr-vig" aria-hidden="true"></i>'); r.setRoom(props, { chest: treasure, heroCap: heroH() * 0.8, hall: isBigRoom() }); r.theme(decade, rt === 'dark'); r.bridge(bridgeHalf); })
      .catch(e => { if (location.search.includes('debug3d')) console.error(e); r3Done = true; loadRig(); });
    else loadRig();
    // White silhouettes of each foe, made once, for the hit flash (works the same on every browser).
    const sil: (HTMLCanvasElement | null)[] = [];
    const silOf = (i: number) => { if (sil[i] !== undefined) return sil[i]; const im = eImg[i]; if (!im.complete || !im.naturalWidth) return null;
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d')!; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return (sil[i] = c); };
    // v13: a solid 3 px rim in the foe's role colour (rushers orange, shooters teal, elites gold) with a thin dark edge outside it.
    // Made once per art, size and colour: the silhouette stamped around itself.
    const rims: Record<string, { c: HTMLCanvasElement; pad: number }> = {};
    const rimOf = (i: number, s: number, col: string) => { const key = i + ':' + Math.round(s) + col; if (rims[key]) return rims[key]; const im = eImg[i]; if (!im.complete || !im.naturalWidth) return null;
      const k = im.naturalWidth / s, pad = Math.max(2, Math.round(4 * k)), inner = Math.max(1, Math.round(3 * k)), c = document.createElement('canvas'); c.width = im.naturalWidth + pad * 2; c.height = im.naturalHeight + pad * 2; const x = c.getContext('2d')!;
      const ring = (r: number, fill: string) => { const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const y = t.getContext('2d')!;
        for (let a = 0; a < 16; a++) y.drawImage(im, pad + Math.round(Math.cos(a * Math.PI / 8) * r), pad + Math.round(Math.sin(a * Math.PI / 8) * r));
        y.globalCompositeOperation = 'source-in'; y.fillStyle = fill; y.fillRect(0, 0, t.width, t.height); x.drawImage(t, 0, 0); };
      ring(pad, '#0b0d14'); ring(inner, col); return (rims[key] = { c, pad }); };
    const roleCol = (e: Enemy) => e.d.elite ? '#e0b866' : '#ffe9c4'; // brass and bone; cyan belongs to the hero alone, red to ground that burns
    // v13: the hero gets a light 2 px outline. A scratch canvas makes the silhouette each frame (the 3D rig changes every frame).
    const scratch = document.createElement('canvas'), sx = scratch.getContext('2d')!;
    function outlined(src: CanvasImageSource, x: number, y: number, w: number, hh: number) {
      const pw = Math.ceil(w) + 8, ph = Math.ceil(hh) + 8; if (scratch.width < pw || scratch.height < ph) { scratch.width = Math.max(scratch.width, pw); scratch.height = Math.max(scratch.height, ph); }
      sx.clearRect(0, 0, scratch.width, scratch.height); sx.globalCompositeOperation = 'source-over'; sx.drawImage(src, 4, 4, w, hh);
      sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#eaf6ff'; sx.fillRect(0, 0, pw, ph); sx.globalCompositeOperation = 'source-over';
      const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * 0.9;
      for (let a = 0; a < 8; a++) ctx.drawImage(scratch, 0, 0, pw, ph, x - 4 + Math.cos(a * Math.PI / 4) * 2, y - 4 + Math.sin(a * Math.PI / 4) * 2, pw, ph);
      ctx.globalAlpha = a0; ctx.drawImage(src, x, y, w, hh);
    }
    // Soft glows drawn once and stamped, instead of building gradients for every object every frame.
    const glow = (col: string) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
    const G = { warp: glow('rgba(155,92,255,.85)'), fire: glow('rgba(255,150,50,.9)'), teal: glow('rgba(63,230,208,.9)'), gold: glow('rgba(255,210,122,.9)'), red: glow('rgba(255,107,91,.9)'), green: glow('rgba(126,224,168,.9)'), pink: glow('rgba(255,107,138,.9)'), violet: glow('rgba(191,166,255,.9)'),
      rush: glow('rgba(255,122,61,.9)'), range: glow('rgba(63,230,255,.9)'), elite: glow('rgba(255,194,71,.9)'), shot: glow('rgba(255,77,109,.9)') };
    const stamp = (c: HTMLCanvasElement, x: number, y: number, r: number, a = 1) => { ctx.globalAlpha = a; ctx.drawImage(c, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; };
    // Ground: the painted tile is mirrored into a 2x2 block so its edges always meet.
    let groundPat: CanvasPattern | null = null;
    if (o.groundArt) { const g = load(o.groundArt); g.onload = () => {
      // v12: the deck tile is truly seamless (a plate grid), so it repeats as is, darkened to sit under the fight.
      const s = 512, c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d')!;
      x.filter = 'saturate(.85) contrast(.9) brightness(.7)'; x.drawImage(g, 0, 0, s, s); x.filter = 'none';
      x.fillStyle = 'rgba(17,20,28,.15)'; x.fillRect(0, 0, s, s);
      groundPat = ctx.createPattern(c, 'repeat'); }; }

    // hero
    const h = o.hero, tier = h.tier;
    const P = {
      x: RIFT.x, y: WH - 140, r: 28 * BODY, slowT: 0, max: (100 + 4 * h.power) * h.hpMul * o.hero.startHp, hp: 0, atk: (10 + 0.6 * h.power) * (h.atkMul ?? 1) * ((h.flames ?? 0) >= 4 ? 1.12 : 1), face: 0, inv: 0,
      vx: 0, vy: 0, mx: 0, my: -1, pace: 0, ph: 0, moving: false, lunge: 0, flip: 1, atkT: 0, spT: 3, buffT: 0, buffK: '', shieldHits: 0, shieldT: 0, /** health still to come from a dressing, over how long */ hot: 0, hotT: 0, hotL: 1, emberT: 0, revived: false, dashT: 0,
    };
    P.hp = P.max; const body0 = P.max;
    const lv: Record<string, number> = {}, L54 = (id: string) => lv[id] ?? 0, val: Record<string, number> = { ...h.perk?.cards };
    const v = (id: string) => val[id] ?? 0;
    const st = {
      dmg: (): number => (o.twist?.hitAll ?? 1) * (1 + v('whet')) * (1 + GROW54.dmg * (level - 1)) * (P.buffK === 'dmg' && P.buffT > 0 ? h.sp.v : 1) * AR.dmgMul(),
      aspd: () => (1 + v('quick') + 0.1 * L54('quick')) * (h.aspd ?? 1) * AR.aspdMul(), proj: () => Math.round(v('split')) + L54('split'), crit: () => 0.05 + v('keen') + PAS.crit + (h.crit ?? 0), area: () => 1 + v('reach'),
      armor: () => Math.min(0.6, v('iron')), speed: () => 260 * h.spdMul * (h.mspd ?? 1) * (1 + v('fleet') + PAS.speed) * (P.buffK === 'speed' && P.buffT > 0 ? 1.3 : 1),
      magnet: () => 150 * (1 + PAS.pickup) * LV.magnet(), cd: () => Math.max(3, (h.sp.cd - tier) * (o.twist?.cd ?? 1) * (h.sp.passive.startsWith('Superpower') ? 0.92 : 1) / (h.sp.kind === 'shield' && !h.sp.t ? markMul(h.mark) : 1)), // a shield that counts blows comes back sooner instead of growing
      spMul: () => (1 + SUPER_STEP * tier) * markMul(o.hero.mark),
    };
    // Passives that matter in a run, read from the hero's passive line.
    const pv = (re: RegExp) => { const m = h.sp.passive.match(re); return m ? +m[1] / 100 : 0; };
    const PAS = { crit: pv(/^\+(\d+)% crit/), speed: pv(/^Speed \+(\d+)%/), pickup: pv(/^Pickup radius \+(\d+)%/), heal: pv(/^Heal pickups \+(\d+)%/), dodge: pv(/^(\d+)% chance to dodge/),
      reflect: pv(/^Reflect (\d+)% of damage/), elite: pv(/^\+(\d+)% damage to elites/), ore: pv(/^Ore drops \+(\d+)%/), rare: pv(/^Rare drop chance \+(\d+)%/), revive: /^Revive once/.test(h.sp.passive) };
    const short = Math.max(1, Math.min(6, o.short ?? 1));
    const ask0 = o.endless ? holdAsk(o.depth) : needPower(o.depth); let depthHp = floorHp(o.depth, ask0) * Math.pow(short, 1.15), depthDmg = floorDmg(o.depth, ask0) * Math.pow(short, 0.85);

    let pendingOffer = 0;
    let packT = 0, packA = 0, hurtT = 0, /** v130: how much of the health the last blow took, 0.35 to 1 */ hurtK = 1, /** when the superpower was pressed, and how wide its light stands */ castAt = -1e9, castR = 200, castMs = 520, /** v131: a guardian that has just fallen holds the light instead of the hero */ castOn: { x: number; y: number } | null = null; /** v108: where the last blow came from, and where the shot that is landing flew from */ let from108: number | undefined, shotFrom: number | undefined;
    let t = 0, kills = 0, ore = 0, bosses = 0, hearts = 0, gkeys = 0, level = 1, xp = 0, need = 9, paused = false, ended = false, surgeT = 0, shake = 0, stopT = 0, slowT = 0;
    const picks: string[] = [];
    const enemies: Enemy[] = [], shots: Shot[] = [], drops: Drop[] = [], fxs: Fx[] = [], zones: Zone[] = [], allies: Ally[] = [], haz: { x: number; y: number; r: number; t: number; t0: number; dmg: number; k: 'fall' | 'crag' | 'blast' | FoeHaz; own?: boolean; /** where it set out from, how high */ sx?: number; sy?: number; sh?: number; seed?: number }[] = [], spills: Spill[] = [], saws: { x: number; y: number; vx: number; vy: number; r: number; t: number; turn: number; dmg: number; cut?: number }[] = [];
    let burnT = 0; // to the next bite of the ground it stands on
    const ST: Step = { x: 0, y: 0, k: 1 }, RM: Room = { px: 0, py: 0, hvx: 0, hvy: 0, w: 0, top: 0, bottom: 0, mates: [], see: true };
    let rerolls = 0, eDmgCur = 1;
    const MAXE = EN ? (WIDE.matches ? 52 : 34) : 140; // Survival: what a phone can draw and an eye can read
    const cam = { x: WW <= W ? (WW - W) / 2 : P.x - W / 2, y: WH <= H ? WH - H : Math.max(0, Math.min(WH - H, P.y - H / 2)) };
    // The ground in view, in game px. In 2D it is the canvas; in 3D the perspective camera reports it each step.
    let VW = W, VH = H, camSnap = true;
    const vbox = { x: 0, y: 0, w: 0, h: 0 };
    // Scattered rocks, crystals and ruins: they block feet (not wings) and give the field landmarks.
    const props: Prop[] = [];
    const pushOut = (o2: { x: number; y: number }, r: number) => { for (const q of props) { const dx = o2.x - q.x, dy = o2.y - q.y, d = Math.hypot(dx, dy), m = q.r + r; if (d < m && d > 0.01) { o2.x = q.x + dx / d * m; o2.y = q.y + dy / d * m; } } };

    function rnd0() { return Math.random(); }
    // Line of sight past the delve's cover: false when a pillar or block sits on the segment.
    function los(ax: number, ay: number, bx: number, by: number) {
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
      for (const q of props) { if (!q.block) continue; const k = Math.max(0, Math.min(1, ((q.x - ax) * dx + (q.y - ay) * dy) / L2)), px = ax + dx * k - q.x, py = ay + dy * k - q.y; if (px * px + py * py < (q.r * 0.85) ** 2) return false; }
      return true;
    }
    // ---------- delve: rooms ----------
    let maxMul = 1, restOffer = false, brokerOffer = false, broker = false, brokerUsed = false;
    let room = 1, roomOpen = false, waves: string[][] = [], floorDone = false, fade = 0, rest = false, restUsed = false;
    // v13: loot at risk. Gold piles drop on each clear and are banked; dying loses what the current room gave.
    const OM = o.oreMul ?? 1;
    let bankGold = 0, oreRooms = 0, clearT = 9, treasure = false, chestOpen = false, tickAt = 0, introT = 0, cardT = 0, landed = true;
    let snap = { ore: 0, hearts: 0, gkeys: 0, oreRooms: 0 };
    const lastKill = { x: 0, y: 0 };
    const heroH = () => (rig || r3?.hasModel ? 148 * HERO_K : 118) * BODY;
    const DOOR = { x: WW / 2, y: 40, w: 150 };
    let slip = 1, slipT = -9; // which way round a piece of cover, and when it was last touched
    const ROOM_TOP = 150; // the foot of the far wall: the deck starts here
    const SPOT = { x: WW / 2, y: WH * 0.45 }; // where the forge spirit, the broker and the treasure chest stand
    // v16: the room in hand: its type, the decade it sits in, the bridge's half width, the spike traps, ambush timing.
    let rt: RoomType = '', decade = 0, stripBase = -1, bridgeHalf = 0, roomT = 0, waveT = 0;
    // v98: the room's task: seconds held or left (`taskT`), won or lost, and who may still step in while it lasts.
    let raceS = 1, taskT = 0, taskMore = 0, taskWon = false, taskPool: string[] = []; let blows = 0, thief: Enemy | null = null;
    /** v108: the places of light: one circle, or three lamps; `t` is how long the hero has stood there. */
    const spotsOf = (k: 'circle' | 'lamps') => SPOTS[k].map(q => ({ x: WW * q.x, y: ROOM_TOP + (WH - ROOM_TOP) * q.y, r: q.r, t: 0 })); let lamps = spotsOf('circle');
    const inLamp = (q: { x: number; y: number; r: number }) => Math.hypot(P.x - q.x, (P.y - q.y) / 0.9) < q.r;
    const taskMax = () => TASK_S[rt as 'stand'];
    const BRIDGE = 150;
    interface Trap { x: number; y: number; s: number; off: number; hitAt: number }
    const traps: Trap[] = [];
    const TRAP_P = 3, TRAP_WARN = 1.8, TRAP_ON = 2.5; // a 3 s cycle: 0.7 s of warning, then 0.5 s of spikes
    // Difficulty along the floor: CA0 a room up to the first guardian, CA to room 20, then CB to the floor's guardian in room 50. Set with the autopilot
    // (art-src/balance/autopilot.js), so a hero gets as far along the fifty rooms as the same hero got along the twenty.
    const CA0 = 7.5, CA = 3.7, CB = 9.5, roomVt = (r: number) => o.tutorial ? (r - 1) * 14 : r <= 10 ? (r - 1) * CA0 : r <= 20 ? 9 * CA0 + (r - 10) * CA : 9 * CA0 + 10 * CA + (r - 20) * CB;
    const TW: import('./twists').Twist = o.twist ?? { id: '', name: '', text: '', tip: '' };
    let supers = 0, calls = 0, callT = 0;
    /** An attack that passed close by a running hero: it gives a second of the superpower back. */
    function closeCall() { if (callT > t || P.inv > 0 || !P.moving || P.hp <= 0) return; callT = t + 0.6; calls++; if (P.spT > 0) P.spT = Math.max(0, P.spT - 1); addFx(P.x, P.y - 78, 0, '#9ff3ff', 0.7, false, calls <= 3 ? 'Close call, power -1 s' : 'Close call'); }
    function vt() { return EN ? (room - 1) * 14 : roomVt(room) + depthVt(o.depth); }
    /** Survival never opens the gate. */
    const gated = () => room < LAST && !EN;
    const isBigRoom = () => kindOf(room) === 'boss' || kindOf(room) === 'mini';
    // Twenty hand-made layouts, shuffled once per floor; each comes mirrored, flipped front to back or jittered at
    // random, and every third plain room draws a procedural one, so a 50-room floor does not repeat itself.
    const bag = LAYOUTS.map((_, i) => i).sort(() => rnd0() - 0.5);
    let bagI = 0, plainN = 0;
    function pickLayout(): LayoutItem[] {
      const typed = TYPE_LAYOUTS[rt];
      if (typed) return typed[Math.floor(rnd0() * typed.length)];
      if (++plainN % 3 === 0 && room > 10) return procLayout(rnd0);
      const L = LAYOUTS[bag[bagI++ % bag.length]];
      // Flip front to back only when the layout keeps clear of the way in and the gate.
      const flip = rnd0() < 0.35 && L.every(([, , y]) => y > 0.22 && y < 0.78), jit = room > 10 ? 0.025 : 0;
      return L.map(([k, x, y]) => [k, Math.max(0.1, Math.min(0.9, x + (rnd0() - 0.5) * jit)), flip ? 1.0 - y : y] as LayoutItem);
    }
    function layoutRoom() {
      props.length = 0; traps.length = 0;
      if (isBigRoom()) return; // the guardians' halls are bare
      if (rest) { props.push({ x: SPOT.x, y: SPOT.y, r: 62, art: 4, s: 1.1 }); return; }
      if (treasure) return;
      const L = pickLayout(), mirror = rnd0() < 0.5, FH = WH - 30 - ROOM_TOP;
      for (const [k, fx, fy] of L) {
        const x = 34 + (mirror ? 1 - fx : fx) * (WW - 68), y = ROOM_TOP + fy * FH;
        if ((rt === 'circle' || rt === 'lamps') && lamps.some(q => Math.hypot(x - q.x, y - q.y) < q.r + 60)) continue; // the light stands clear
        if (brokerAfter(room) && Math.hypot(x - SPOT.x, y - SPOT.y) < 130) continue; // keep the broker's spot clear
        if (k === 'x') { const hp = 26 * Math.pow(1 + vt() / 40, 1.2) * depthHp; props.push({ x, y, r: 30, art: [1, 3, 5][Math.floor(rnd0() * 3)], s: 1, block: true, hp, max: hp }); continue; }
        props.push(k === 'b' ? { x, y, r: 30, art: -1, s: 1, block: true } : k === 'p' ? { x, y, r: 44, art: 0, s: 1, block: true } : { x, y, r: 30, art: [1, 3, 5][Math.floor(rnd0() * 3)], s: 1, block: true });
      }
      for (const q of props) q.r *= PROP_K; // v26: cover shrinks with the bodies (a little less), the hall stays as big
      if (rt === 'spikes') {
        // A grid of trap plates in two alternating groups, half a cycle apart, clear of cover and of the way in.
        const xs = [0.25, 0.5, 0.75].map(k => WW * k), ys = [0.3, 0.5, 0.7].map(k => ROOM_TOP + FH * k);
        xs.forEach((x, i) => ys.forEach((y, j) => { if (!props.some(q => Math.abs(q.x - x) < q.r + 52 && Math.abs(q.y - y) < q.r + 52)) traps.push({ x, y, s: 70, off: (i + j) % 2 ? TRAP_P / 2 : 0, hitAt: -9 }); }));
      }
    }
    /** v158: the world whose guardian this room holds */
    const gd = () => EN || o.tutorial || o.trial ? o.depth : guardDepth(o.depth, room, o.deep);
    const roomWaves = () => wavesOf({ depth: o.depth, room, kind: kindOf(room), type: rt, tutorial: o.tutorial, twist: TW, rnd: rnd0 });
    function spawnWave(list: string[]) {
      const side = rt === 'ambush' && !isBigRoom();
      let wall = rnd0() < 0.5 ? -1 : 1;
      for (const k of list) {
        let x = 0, y = 0;
        if (side) { wall = -wall; x = wall < 0 ? 190 : WW - 190; y = ROOM_TOP + 120 + rnd0() * (WH - ROOM_TOP - 420); }
        else for (let i = 0; i < 30; i++) {
          x = bridgeHalf ? WW / 2 + (rnd0() - 0.5) * 2 * (bridgeHalf - 40) : 140 + rnd0() * (WW - 280); y = ROOM_TOP + (WIDE.matches ? 140 : 50) + rnd0() * (WH * 0.5); // v18: inside the phone's view, never half off the screen
          if (Math.hypot(x - P.x, y - P.y) > 320 && !props.some(q => Math.hypot(q.x - x, q.y - y) < q.r + 40) && !enemies.some(o => !o.dead && Math.hypot(o.x - x, o.y - y) < 90)) break; // v18: 90px apart, no clumps
        }
        // The guardian stands well down the hall (30% of its depth), clear of the HUD and the gate.
        const big = k === 'boss' || k === 'mini', bx = big ? WW / 2 : x, by = big ? WH * 0.3 : y;
        const n0 = enemies.length; spawn(k, bx, by);
        const e = enemies.length > n0 ? enemies[enemies.length - 1] : null; if (e) { e.hold = isBigRoom() ? 1.3 : 0.9; e.emerge = 0.9; } // a spawn hold, not a stun: no stun mark
        if (fxs.length < 160) fxs.push({ kind: 'spawn', x: bx, y: by, r: 44, t: 0, life: 0.9, col: '#3fe6d0' }); // p10 r1: a spawn tell that closes in and fills
      }
      waveT = 0; if (list.length) snd.rise(WW / 2); snd.music(enemies.some(e => (e.d.boss || e.d.mini) && !e.dead));
    }
    // Desktop side panels: the powers picked so far, and the decade's ten rooms with the current one lit.
    function sidePowers() {
      const ul = root.querySelector('.hs-pw'); if (!ul) return;
      ul.innerHTML = Object.keys(lv).map(id => { const c = BY54[id]!;
        return `<li>${iconOf(c)}<b>${c.name}</b><small>Level ${lv[id]} of ${c.max}</small></li>`; }).join('');
    }
    function sideFloor() {
      const b = Math.floor((Math.min(room, LAST) - 1) / 10) * 10;
      if (b !== stripBase) {
        stripBase = b;
        const strip = root.querySelector('.hr-rooms'), side = root.querySelector('.hs-floor'), dec = root.querySelector('.hs-dec');
        if (strip) strip.innerHTML = stripHtml(b); if (side) side.innerHTML = sideHtml(b);
        if (dec) dec.textContent = `${WAVE}s ${b + 1} to ${Math.min(LAST, b + 10)}${EN ? '' : ` of ${LAST}`}`;
      }
      root.querySelectorAll<HTMLElement>('.hs-floor li, .hr-rooms li').forEach(li => { const r = +li.dataset.r!; li.classList.toggle('done', r < room); li.classList.toggle('now', r === room); if (r === room && treasure) li.classList.add('treasure'); if (r === room) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    }
    /** The trial room's foes: a loose pack, near enough for any power to reach. */
    function trialWave() { ['shard', 'hound', 'shard', 'shard', 'hound', 'shard'].forEach((k, i) => { const a = -Math.PI / 2 + (i - 2.5) * 0.42; spawn(k, clamp(P.x + Math.cos(a) * 230, 70, WW - 70), clamp(P.y + Math.sin(a) * 230, ROOM_TOP + 60, WH - 70)); }); for (const e of enemies) if (!e.dead) { e.hp *= 3; e.max *= 3; } }
    const split8 = (all: string[][]) => all.flatMap(w => { const out: string[][] = [], big = w.filter(k => k === 'boss' || k === 'mini'), rest2 = w.filter(k => k !== 'boss' && k !== 'mini');
      for (let i = 0; i < rest2.length; i += 8) out.push(rest2.slice(i, i + 8)); if (big.length) (out[0] ??= []).unshift(...big); return out.length ? out : [w]; });
    // ---------- v60 Survival: one hall, one clock ----------
    let rage = rageAt(1), packIn = 0, eliteIn = 30;
    /** The next minute: what was won so far is safe, the hero gets his breath back, and everything that comes from now on is stronger. */
    function nextMinute() {
      const gv = Math.round((8 + 2 * Math.min(room, 10)) * payMul(Math.min(o.depth, 30)) * (o.goldMul ?? 1) * (TW.gold ?? 1));
      drops.push({ x: P.x, y: P.y - 60, k: 'gold', v: gv, t: 0 });
      room++; snap = { ore, hearts, gkeys, oreRooms }; soFar(); o.depth = depthAt(room); depthHp = floorHp(o.depth, holdAsk(o.depth)); depthDmg = floorDmg(o.depth, holdAsk(o.depth)); rage = rageAt(room);
      const g = guardAt(room); P.hp = Math.min(P.max, P.hp + P.max * 0.1); flameDoor(); sideFloor(); eliteIn = 30; packIn = 0;
      if (g) { spawnWave([g]); if (!reduced()) shakeIt(5); }
      clearSay = { text: g ? (g === 'boss' ? 'A guardian comes' : 'A mini-guardian comes') : room === RAGE + 1 ? 'The Rift is furious' : 'They grow stronger', t: 0 }; sfx(g ? 'drop' : 'gate');
    }
    /** Packs keep coming while there is room in the hall: sooner when it is nearly empty, bigger and more often each minute. */
    function surviveTick(dt: number, alive: number) {
      if (t >= room * 60) { nextMinute(); return; }
      const C = crowdAt(room), cap = WIDE.matches ? C.cap : Math.min(28, C.cap); packIn -= dt; eliteIn -= dt;
      if (eliteIn <= 0) { eliteIn = 99; if (room > 1) { const F = foesOf(o.depth); spawnWave([room % 2 ? F.elite : F.elite2]); } }
      if ((packIn > 0 && alive > 2) || alive >= cap) return;
      packIn = C.every; spawnWave(pack60(Math.min(C.pack, cap - alive)));
    }
    /** Three or four kinds at a time, so a pack reads at a glance; which ones changes every minute. */
    let kinds60: string[] = [], kindsOf = 0;
    function pack60(n: number) {
      if (kindsOf !== room) { kindsOf = room; const F = foesOf(o.depth), known = [...new Set(FLOOR_FOES.slice(0, Math.min(o.depth + 1, FLOOR_FOES.length)).flatMap(f => [f.foe, f.late]))].sort(() => rnd0() - 0.5); kinds60 = [...new Set(['shard', F.foe, ...(room > 1 ? [F.late] : []), ...known])].slice(0, Math.min(5, 2 + Math.floor(room / 2))); }
      const all = kinds60.reduce((q, k) => q + (ENEMIES[k].w ?? 1), 0);
      return Array.from({ length: n }, () => { let x = rnd0() * all; for (const k of kinds60) { x -= ENEMIES[k].w ?? 1; if (x < 0) return k; } return kinds60[0]; });
    }
    /** v52: the second flame warms the hero at every door, the third keeps the superpower ready. */
    function flameDoor() {
      if (o.trial || room <= 1) return; const n = h.flames ?? 0;
      if (n >= 2 && P.hp > 0) P.hp = Math.min(P.max, P.hp + P.max * 0.04);
      if (n >= 3) P.spT = Math.min(P.spT, 0);
    }
    const soFar = () => o.onRoom?.({ supers, calls, rooms: room - 1, floorCleared: false, seconds: Math.floor(t), kills, ore: snap.ore, bosses, hearts: snap.hearts, gkeys: snap.gkeys, level, picks: [...picks], left: true, bankGold: Math.round(bankGold), oreRooms: snap.oreRooms, cut: true, at: EN ? undefined : { xp, need, max: P.max / body0, hp: P.hp / P.max, maxMul, picksN, dry, free: freeReroll, rerolls, once: `${P.revived ? 'r' : ''}${shrineUsed ? 's' : ''}${eternal ? 'e' : ''}` } });
    function enterRoom() {
      pfx.leave(); AR.leave(); LV.leave();
      rest = kindOf(room) === 'rest'; restUsed = false; broker = false; brokerUsed = false;
      // The sixth room of each decade holds a treasure cache instead of foes.
      treasure = kindOf(room) === 'treasure'; chestOpen = false;
      rt = typeOf(room); decade = EN ? Math.floor(rnd0() * 5) : Math.min(4, Math.floor((room - 1) / 10)); bridgeHalf = rt === 'bridge' ? BRIDGE : 0; roomT = 0;
      sideFloor();
      snap = { ore, hearts, gkeys, oreRooms }; landed = true; lastKill.x = lastKill.y = 0; soFar();
      lamps = spotsOf(rt === 'lamps' ? 'lamps' : 'circle'); layoutRoom(); r3?.setRoom(props, { chest: treasure, heroCap: heroH() * 0.8, hall: isBigRoom() }); r3?.theme(decade, rt === 'dark'); bossEl.classList.remove('rage'); r3?.bridge(bridgeHalf);
      roomOpen = rest; clearT = rest ? 9 : -1; shots.length = 0; zones.length = 0; haz.length = 0; spills.length = 0; saws.length = 0; ffx.clear(); pend = null;
      P.x = WW / 2; P.y = WH - 140; P.vx = P.vy = 0; cam.y = WH - H; camSnap = true;
      supBtn.classList.toggle('nolabel', room > 1);
      // v18: at most 8 foes come in at once (a 22-foe wave merged into one mass on a phone); the rest follow as more waves
      // of the same foes, so the room's total threat stays the same.
      waves = rest || treasure || EN ? [] : split8(roomWaves()); taskT = 0; taskMore = 0; taskWon = false; blows = 0; thief = null; taskPool = isTask(rt) ? waves.flat() : []; raceS = raceTime(taskPool.length);
      if (o.trial) { waves = []; P.spT = 0.8; if (h.sp.kind === 'heal' || h.sp.heal) P.hp = P.max * 0.5; trialWave(); } else if (waves.length) spawnWave(waves.shift()!);
      if (rt === 'thief') { thief = enemies.find(e => !e.d.elite && !BURSTS.has(e.k)) ?? enemies.find(e => !e.d.elite) ?? null; if (thief) { thief.max *= THIEF.hp; thief.hp = thief.max; } }
      flameDoor(); if (!waves.length && !isBigRoom()) snd.music(false);
      if (rest) plate(SPOT.x, SPOT.y - 190, '#ffd27a', 'Forge spirit', 'A smith the Rift took. It keeps a fire for you.');
      pageEl.classList.remove('on');
      if (treasure) plate(SPOT.x, SPOT.y - 165, '#ffc247', 'Treasure cache', 'Someone hid this before the Rift took them.');
      if (room === 1 && TW.own) roomName(TW.name, TW.text); else if (rt && rt !== TW.rooms) roomName(TYPE_NAME[rt], newTip(rt) ? TYPE_TIP[rt] : ''); else if (room === 1 && law) roomName(LAWS[law].name, LAWS[law].text); else if (room === 1 + (law ? 1 : 0) && TW.id && !TW.own) roomName(`Today: ${TW.name}`, TW.text); else rnameEl.hidden = true;
      // The how-to-play line belongs to the first two rooms only.
      if (room > 2 && !o.tutorial) hint.classList.add('gone');
      if (isBigRoom()) {
        // The guardian's entrance, 1.2 s: the gate slams shut, its name card shows, the camera nudges toward it.
        // With reduced motion only the name card shows. Foes stand still until it is over.
        const mini = kindOf(room) === 'mini';
        const wd = worldAt(gd()), guest = gd() !== o.depth;
        // The card stays up longer than the 1.2 s entrance (2.6 s) so its third line can be read.
        introT = 1.2; cardT = 2.6; surgeT = 2; introEl.querySelector('b')!.textContent = mini ? wd.mini : wd.boss;
        introEl.querySelector('small')!.textContent = mini ? guest ? `Mini-guardian from ${ofThe(wd.name)}` : `Mini-guardian, ${WAVE.toLowerCase()} ${room}` : o.deep ? `Guardian of ${ofThe(wd.name)}` : `Guardian of ${o.floorName ? ofThe(o.floorName) : `floor ${o.depth}`}`;
        introEl.querySelector('.hr-bossline')!.textContent = mini ? wd.miniLine : wd.bossLine; introEl.hidden = false;
        if (!reduced()) { shakeIt(mini ? 4 : 7); sfx('drop'); }
        const g58 = enemies.find(q => q.d.boss || q.d.mini); if (g58) { snd.roar(g58); snd.music(true); }
      }
    }
    // The room-clear moment, the one big motion of the screen: the gate bars lift, every drop and the room's gold pile
    // fly to the hero along arcs with a coin tick each, then the gate lights up.
    const POP = 0.42, LIFT = 0.24; // everything on the floor rises a hand's breadth before it flies
    function roomClear(label: string, gx: number, gy: number) {
      roomOpen = true; clearT = 0; sfx('gate'); snd.music(false); rig?.cheer(); r3?.cheer(); haz.length = 0; saws.length = 0; for (const z of spills) z.t = Math.min(z.t, 0.4); clearSay = { text: label, t: 0 }; for (const f of fxs) if (f.kind === 'num') f.life = Math.min(f.life, f.t + 0.12);
      // Room gold grows over the first decade, then only a little (one more per decade), so a 50-room floor pays
      // about ten times a 10-room one for five times the rooms. The depth multiplier comes from main.ts.
      const base = 2 + Math.min(room, 10) + Math.floor(Math.max(0, room - 10) / 10);
      const gv = Math.round(base * (treasure || taskWon ? 2 : 1) * (o.goldMul ?? 1) * (TW.gold ?? 1));
      if (gx === 0 && gy === 0) { gx = WW / 2; gy = (ROOM_TOP + WH) / 2; } // a room cleared without a kill: the pile sits mid-room
      drops.push({ x: gx, y: gy, k: 'gold', v: gv, t: 0 });
      // Foe shots still in the air fade out: a cleared room is safe.
      for (let i = shots.length - 1; i >= 0; i--) if (shots[i].foe) shots.splice(i, 1);
      // A rest of 8% max health on every clear.
      if (!treasure) { P.hp = Math.min(P.max, P.hp + P.max * (law === 'first' ? 0.16 : 0.08)); }
      landed = false;
      // Guaranteed ore: every elite room (the mini-guardians and the guardian drop theirs on the kill).
      if (kindOf(room) === 'elite' && !o.practice && rnd() < OM) drops.push({ x: gx + 22, y: gy + 6, k: 'ore', v: 1, t: 0, g: true });
      // A cache holds an ore, and one time in four a power as well.
      if (treasure) { if (!o.practice && rnd() < OM) drops.push({ x: gx - 22, y: gy + 6, k: 'ore', v: 1, t: 0, g: true }); if (rnd() < 0.25) { pendingOffer++; addFx(P.x, P.y - 90, 0, '#ffe2a0', 1.6, false, 'And a power'); } }
      let i = 0;
      for (const d of drops) { d.fx0 = d.x; d.fy0 = d.y; d.fl = reduced() ? 0.5 : -LIFT - Math.min(0.45, i++ * 0.035); }
    }
    const FADE = () => reduced() ? 0.4 : 0.8;
    function delveTick(dt: number) {
      // Through the gate (v35): he runs on into the rift while it closes round him, and the next hall opens round him.
      if (fade > 0) { const half = FADE() / 2; if (fade > half && !reduced()) { P.y -= 150 * dt; P.x += (DOOR.x - P.x) * Math.min(1, dt * 9); } fade -= dt; if (fade <= half && fade + dt > half) { room++; enterRoom(); } return; }
      roomT += dt;
      if (broker && !brokerUsed && Math.hypot(P.x - SPOT.x, P.y - SPOT.y) < 90) { brokerUsed = true; for (const f of fxs) if (f.plate) f.life = Math.min(f.life, f.t + 0.05); brokerOffer = true; addFx(SPOT.x, SPOT.y, 120, '#b48cff', 0.6, true); pendingOffer++; }
      if (rest && !restUsed && Math.hypot(P.x - SPOT.x, P.y - SPOT.y) < 90) { restUsed = true; for (const f of fxs) if (f.plate) f.life = Math.min(f.life, f.t + 0.05); restOffer = true; addFx(SPOT.x, SPOT.y, 120, "#ffd27a", 0.6, true); pendingOffer++; }
      if (treasure && !chestOpen && Math.hypot(P.x - SPOT.x, P.y - SPOT.y) < 125) { chestOpen = true; sfx('lid'); for (const f of fxs) if (f.plate) f.life = Math.min(f.life, f.t + 0.4); const rNow = room; setTimeout(() => { if (!ended && room === rNow && !roomOpen) { roomClear('Cache opened', SPOT.x, SPOT.y - 10); showPage(); } }, reduced() ? 0 : 1100); }
      if (roomOpen) clearT += dt; for (const g of gains) g.t += dt; while (gains.length && gains[0].t > 1.5) gains.shift(); if (clearSay && (clearSay.t += dt) > 1.7) clearSay = null;
      if (introT > 0) { introT -= dt; }
      if (rnameT > 0) { rnameT -= dt; if (rnameT <= 0) rnameEl.hidden = true; }
      if (cardT > 0) { cardT -= dt; if (cardT <= 0) introEl.hidden = true; }
      // Spike traps bite while the room is shut: the hero standing on a plate when its spikes come up takes a hit.
      if (traps.length && !roomOpen && roomT > 2) for (const tr of traps) {
        const ph = (roomT + tr.off) % TRAP_P;
        if (ph >= TRAP_ON && t - tr.hitAt > 0.6 && Math.abs(P.x - tr.x) < tr.s / 2 + 8 && Math.abs(P.y + 20 - tr.y) < tr.s / 2 + 8) { tr.hitAt = t; hurt(ENEMIES.shard.dmg * 1.6 * (1 + vt() / 90) * depthDmg * (o.tutorial ? 0.4 : 1), undefined, 'The floor spikes got you. Cross them while they are down.'); }
      }
      // Once every clear drop has landed, the room's loot is safe: the snapshot moves past it.
      if (!landed && !drops.some(d => d.fl !== undefined)) { landed = true; snap = { ore, hearts, gkeys, oreRooms }; }
      // The floor ends from here once the guardian's drops have all landed and no level-up offer is waiting.
      if (floorDone) { if (landed && clearT > 0.9 && !enemies.some(e => e.dead && (e.pop0 ?? 0) > 1.5 && (e.pop ?? 0) > 0.3) && !pendingOffer && xp < need && over.hidden) finish(true); return; }
      const alive = enemies.filter(e => !e.dead).length;
      if (o.trial) { if (alive) clearT = 0; else if (clearT > 0.7 || clearT < 0) { clearT = 0; trialWave(); } else clearT += dt; return; }
      if (EN) { surviveTick(dt, alive); root.dataset.room = String(room); return; }
      // An ambush sends its next wave when two foes are left, or after seven seconds.
      waveT += dt;
      if (!roomOpen && rt === 'ambush' && waves.length && (alive <= 2 || waveT > 7)) spawnWave(waves.shift()!);
      const busy = !roomOpen && isTask(rt) && taskTick(dt, alive);
      if (!busy && !roomOpen && !alive && !floorDone && !treasure) {
        if (waves.length) spawnWave(waves.shift()!);
        else if (room >= LAST) { floorDone = true; roomClear('Floor cleared', lastKill.x, lastKill.y); sfx('win'); if (kindOf(room) === 'boss') plate(WW / 2, ROOM_TOP + 40, '#ffc247', o.tutorial ? 'The Breachguard falls back.' : 'The guardian falls.', o.tutorial ? `It will wait for you in room ${floorRooms(false)}.` : o.depth === HEART_WORLD ? 'For a moment, nothing down here beats.' : o.depth >= LAST_WORLD ? 'The oldest light is yours. The Rift has no farther world.' : `Beyond it lies ${worldAt(o.depth + 1).name}.`); return; }
        else {
          if (rt === 'race') taskWon = taskT < raceS; else if (rt === 'light') taskWon = blows < BLOWS;
          roomClear(!taskWon ? 'Room clear' : rt === 'thief' ? 'Thief caught' : rt === 'light' ? 'Light feet' : 'In time', lastKill.x, lastKill.y);
          // After the elites of rooms 15 and 35 a warp broker appears: a power for part of your health, or walk past.
          if (brokerAfter(room)) { broker = true; plate(SPOT.x, SPOT.y - 175, '#b48cff', 'The pale broker waits'); }
        }
      }
      root.dataset.room = String(room); root.dataset.open = roomOpen ? '1' : ''; root.dataset.hx = String(Math.round(P.x - DOOR.x)); root.dataset.hy = String(Math.round(P.y));
      root.dataset.rt = rt;
      if (roomOpen && gated() && P.y < DOOR.y + 70 && Math.abs(P.x - DOOR.x) < DOOR.w / 2 + 40) fade = FADE();
    }
    /** The coin over the thief's head. */
    function drawCoin() {
      if (!thief || thief.dead) return; const bob = reduced() ? 0 : Math.sin(t * 6) * 4, c = d3now ? scr(thief.x, thief.y, 78) : { x: thief.x, y: thief.y - 78 }, R = 12 * pxK, y = c.y + bob;
      ctx.save(); if (d3now) ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0b0d14'; ctx.beginPath(); ctx.arc(c.x, y, R + 2.5 * pxK, 0, 7); ctx.fill(); ctx.fillStyle = '#ffc247'; ctx.beginPath(); ctx.arc(c.x, y, R, 0, 7); ctx.fill(); ctx.strokeStyle = '#a86a10'; ctx.lineWidth = 2 * pxK; ctx.beginPath(); ctx.arc(c.x, y, R * 0.62, 0, 7); ctx.stroke(); ctx.restore();
    }
    /** v108: the thief runs from the hero, along the walls when they stop him, and stands panting now and then: that is when he is caught. */
    function flee(e: Enemy, s: { x: number; y: number; k: number }) {
      const T = THIEF.run + THIEF.rest, pant = t % T > THIEF.run; if (pant) { s.k = 0; return; }
      const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1, cx = WW / 2 - e.x, cy = (ROOM_TOP + WH) / 2 - e.y, wall = Math.max(0, Math.abs(cx) / (WW / 2) - 0.62, Math.abs(cy) / ((WH - ROOM_TOP) / 2) - 0.62) * 3.2, side = (e.side ??= 1);
      const x = dx / d - dy / d * side * wall + cx / WW * wall * 1.6, y = dy / d + dx / d * side * wall + cy / WH * wall * 1.6, l = Math.hypot(x, y) || 1;
      s.x = x / l; s.y = y / l; s.k = (d > 420 ? 0.5 : 1) * 215 / e.d.spd; e.run = 1; e.look = false;
    }
    /** v98: a room with a task. Holding out and the circle end by the bar, with foes coming all the while; the race only measures. */
    function taskTick(dt: number, alive: number) {
      if (rt === 'race' || rt === 'light') { taskT += dt; return false; }
      if (rt === 'thief') { // he runs with the gold; when his time is up he is gone, and the room is a plain one
        if (thief && !thief.dead && (taskT += dt) >= THIEF.s) { addFx(thief.x, thief.y, 60, '#ffc247', 0.4, true); addFx(thief.x, thief.y - 60, 0, '#ffd27a', 1.2, false, 'He got away'); thief.dead = true; thief = null; }
        return false; }
      // The packs that come after the room's own foes are counted: once there have been as many again, no more come and the light fills by itself.
      const dry = !waves.length && taskMore >= taskPool.length;
      if (rt === 'stand') { if (roomT > 1) taskT += dt; }
      else { const each = taskMax() / lamps.length; let left = dry ? dt * 0.5 : 0;
        for (const q of lamps) if (q.t < each) { const was = q.t; if (inLamp(q)) q.t += dt; else if (left) { q.t += left; left = 0; } if (q.t >= each) { q.t = each; if (was < each && lamps.length > 1) { sfx('good'); addFx(q.x, q.y, q.r, '#ffc247', 0.4, true); } } }
        taskT = lamps.reduce((a, q) => a + q.t, 0); }
      if (taskT < taskMax() - 1e-6) {
        if (alive <= 2 && waveT > 2 && !dry) spawnWave(waves.shift() ?? (taskMore += 3, Array.from({ length: 3 }, () => taskPool[Math.floor(rnd0() * taskPool.length)])));
        return true;
      }
      taskWon = true; waves = []; for (const e of enemies) if (!e.dead) kill(e);
      const at = rt === 'stand' ? lastKill : rt === 'lamps' ? P : lamps[0];
      roomClear(rt === 'stand' ? 'You held out' : rt === 'lamps' ? 'The lamps burn' : 'The light holds', at.x, at.y);
      return true;
    }
    /** The circles on the floor: each fills with light while the hero stands in it. */
    function drawLamps() {
      const each = taskMax() / lamps.length;
      for (const q of lamps) { const k = roomOpen ? 1 : Math.min(1, q.t / each);
        if (r3) { // it calls with a second ring while he stands outside it
          const out = k >= 1 || inLamp(q) ? 0 : reduced() ? 10 : 10 + 12 * (0.5 + 0.5 * Math.sin(t * 5));
          r3.tell(0, q.x, q.y, 0, q.r, q.r * 0.9, k, '#ffdf9a', true); r3.tell(0, q.x, q.y, 0, q.r + out, (q.r + out) * 0.9, 0, '#ffc247', true); continue; }
        ctx.save(); ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 3; ctx.fillStyle = 'rgba(255,210,122,.14)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.r, q.r * 0.9, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,210,122,.34)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.r * k, q.r * 0.9 * k, 0, 0, 7); ctx.fill(); ctx.restore(); }
    }
    /** The thief is ringed with gold, so he is found among the rest. */
    function drawThief() {
      if (!thief || thief.dead) return; const q = Math.max(40, thief.d.r * 3);
      if (r3) { r3.tell(0, thief.x, thief.y, 0, q, q * 0.9, 1, '#ffc247', true); return; }
      ctx.save(); ctx.strokeStyle = '#ffc247'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(thief.x, thief.y, q, q * 0.9, 0, 0, 7); ctx.stroke(); ctx.restore();
    }
    // ---------- input ----------
    const keys = new Set<string>();
    const onKey = (e: KeyboardEvent) => {
      if (ended) return;
      const k = e.key.toLowerCase();
      if (e.type === 'keydown' && !over.hidden && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && over.querySelector('.hr-card')) { // the offer answers to 1, 2, 3 and R
        const b = /^[1-3]$/.test(k) ? over.querySelectorAll<HTMLElement>('.hr-card')[+k - 1] : k === 'r' ? over.querySelector<HTMLElement>('.hr-reroll') : null; if (b) { e.preventDefault(); b.click(); return; }
      }
      if (e.type === 'keydown') {
        if (k === 'escape' || k === 'p') { e.preventDefault(); togglePause(); return; }
        if (k === ' ' && !paused) { e.preventDefault(); useSuper(); return; }
        if (!paused && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { e.preventDefault(); keys.add(k); }
      } else keys.delete(k);
    };
    // a key let go in another window never tells us: forget them all, and wait
    const onBlur = () => { keys.clear(); if (!paused && !ended && !o.trial) togglePause(); };
    addEventListener('keydown', onKey); addEventListener('keyup', onKey); addEventListener('blur', onBlur);
    let jId = -1, jx = 0, jy = 0, jdx = 0, jdy = 0;
    const stage = root.querySelector<HTMLElement>('.hr-stage')!, JOY_R = 62; let sbId = -1, sbx = 0, sby = 0, sbAt = 0, sbDrag = false;
    function startJoy(e: PointerEvent, x: number, y: number) {
      jId = e.pointerId; jx = x; jy = y; jdx = jdy = 0;
      joy.hidden = false; joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; if (!o.tutorial) hint.classList.add('gone');
      stage.setPointerCapture(e.pointerId);
    }
    stage.addEventListener('pointerdown', e => {
      if ((e.target as HTMLElement).closest('button, .hr-over')) return;
      startJoy(e, e.clientX, e.clientY);
    });
    stage.addEventListener('pointermove', e => {
      if (e.pointerId !== jId) return;
      let dx = e.clientX - jx, dy = e.clientY - jy, d = Math.hypot(dx, dy);
      if (d > JOY_R) { const k = (d - JOY_R) / d; jx += dx * k; jy += dy * k; dx -= dx * k; dy -= dy * k; d = JOY_R; joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; } // v98: the stick follows the thumb, so turning back answers at once
      const m = Math.min(1, d / 50);
      jdx = d ? dx / d * m : 0; jdy = d ? dy / d * m : 0;
      (joy.firstElementChild as HTMLElement).style.transform = `translate(${jdx * 34}px, ${jdy * 34}px)`;
    });
    const endJoy = (e: PointerEvent) => { if (e.pointerId !== jId) return; jId = -1; jdx = jdy = 0; joy.hidden = true; if (sbDrag && e.type === 'pointerup' && performance.now() - sbAt < 220) useSuper(); /* a quick tap that slipped is still a tap */ sbDrag = false; };
    stage.addEventListener('pointerup', endJoy); stage.addEventListener('pointercancel', endJoy);
    supBtn.addEventListener('click', () => useSuper());
    // v98: the button lies where a right thumb rests. A press on it is the superpower; a drag that starts on it moves the hero.
    supBtn.addEventListener('pointerdown', e => { if (e.button) return; sbAt = performance.now(); sbId = e.pointerId; sbx = e.clientX; sby = e.clientY; });
    supBtn.addEventListener('pointermove', e => { if (!e.buttons) sbId = -1; if (e.pointerId !== sbId || jId !== -1 || Math.hypot(e.clientX - sbx, e.clientY - sby) < 20) return; sbId = -1; sbDrag = true; startJoy(e, sbx, sby); });
    for (const ev of ['pointerup', 'pointercancel'] as const) supBtn.addEventListener(ev, () => { sbId = -1; });
    const hand = () => root.classList.toggle('lefty', !!S.flags.lefty); hand();
    root.querySelector('.hr-pause')!.addEventListener('click', () => o.trial ? finish(true) : togglePause());
    const onVis = () => { if (document.hidden && !paused && !ended) togglePause(); };
    document.addEventListener('visibilitychange', onVis);

    // ---------- helpers ----------
    const rnd = Math.random;
    const dist2 = (a: { x: number; y: number }, b: { x: number; y: number }) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
    const nearest = (x: number, y: number, max = 1e9, skip?: Set<Enemy>) => {
      let best: Enemy | null = null, bd = max * max;
      for (const e of enemies) { if (e.dead || (e.emerge ?? 0) > 0.12 || skip?.has(e)) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
      return best;
    };
    const addFx = (x: number, y: number, r: number, col: string, life = 0.35, ring = false, text?: string) => { if (fxs.length < 160) fxs.push({ x, y, r, t: 0, life, col, ring, text }); };
    /** A room's name (and a one-line tip) on an ink plate with a brass hairline, so it reads over the busy floor. */
    const plate = (x: number, y: number, col: string, text: string, sub?: string) => { if (fxs.length < 160) fxs.push({ x, y, r: 0, t: 0, life: sub ? 3.4 : 2.4, col, text, sub, plate: true }); };

    /** col: the colour of the sparks, matched to the weapon that struck. */
    let threadT = 0;
    const snd = fightSound({ pan: x => reduced() ? 0 : ((x - cam.x) / VW * 2 - 1) * 0.6, deep: !!o.endless || o.depth >= 6 });
    function hit(e: Enemy, dmg: number, opts: { kb?: number; fromX?: number; fromY?: number; noProc?: boolean; col?: string; /** v108: what the power is made of */ el?: Made; /** a share of another blow: no bonuses or crit of its own */ raw?: boolean; /** v54: a small steady touch (a ring, a cloud): no sparks, no knock, its numbers gathered */ soft?: boolean } = {}) {
      if (e.dead || (e.emerge ?? 0) > 0.12) return; // p10 r3: a foe still stepping out of its tell can't be hit
      let d = dmg;
      if (e.k === 'shield' && !opts.raw && opts.fromX !== undefined) {
        // The slab shield blocks most of what comes from the front.
        const fx = Math.sign(P.x - e.x), fy = Math.sign(P.y - e.y), ax = opts.fromX - e.x, ay = opts.fromY! - e.y;
        if (fx * ax + fy * ay > 0) d *= 0.2;
      }
      const weak = !!opts.el && !e.g && FAMILY[e.k] === opts.el; if (weak) { d *= WEAK; e.weakAt = t; }
      if (e.d.elite && !opts.raw) d *= 1 + PAS.elite;
      if ((e.rec ?? 0) > 0 && !opts.raw) d *= 1.25; // recovering from its own attack: open
      if ((e.chill ?? 0) > 0 && v('rime') && !opts.raw) d *= 1 + v('rime');
      const crit = !opts.raw && !opts.soft && rnd() < st.crit(); if (crit) d *= 2; const crit0 = crit;
      if ((e.link ?? 0) > 0 && !opts.noProc) for (const q of [...enemies]) if (q !== e && !q.dead && (q.link ?? 0) > 0) hit(q, d * 0.6, { noProc: true, raw: true, col: opts.col });
      if (e.dead) return;
      e.hp -= d; if (opts.soft) { e.sd54 = (e.sd54 ?? 0) + d; if (t - (e.numAt ?? -9) > 0.6) { dmgNum(e, e.sd54, false); e.sd54 = 0; } if (e.hp <= 0) kill(e); return; }
      e.hitFlash = 0.1; snd.hit(e, crit0);
      // p10 r1: a 6 px visual knock away from the source (ease-out over 120 ms) and a short hit-stop on crits
      { const sx0 = opts.fromX ?? P.x, sy0 = opts.fromY ?? P.y, kl = Math.hypot(e.x - sx0, e.y - sy0) || 1; e.kbx = (e.x - sx0) / kl; e.kby = (e.y - sy0) / kl; e.kbT = 0.12; }
      if (crit0 && !opts.noProc && !reduced()) stopT = Math.max(stopT, 0.045);
      if (fxs.length < 140) for (let i = 0, n = crit0 ? 9 : 6, a0 = Math.atan2(e.kby ?? 0, e.kbx ?? 0); i < n; i++) { const a = a0 + (rnd() - 0.5) * 1.5, sp = 180 + rnd() * 320; /* v35: they fly on past the foe, the way the blow went */ fxs.push({ kind: 'spark', x: e.x, y: e.y - e.d.r * 0.6, r: 3, t: 0, life: 0.16 + rnd() * 0.12, col: crit0 ? '#fff4c2' : opts.col ?? '#ffd27a', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }); }
      dmgNum(e, d, crit);
      if (opts.kb) { const a = Math.atan2(e.y - P.y, e.x - P.x); e.x += Math.cos(a) * opts.kb; e.y += Math.sin(a) * opts.kb; }
      if (!opts.noProc) {
        if (v('frost') && rnd() < v('frost')) e.stun = Math.max(e.stun, 1);
        if (v('venom')) { e.poison = Math.max(e.poison, v('venom') * P.atk); e.poisonT = 3; }
        if (v('cinder')) { e.burn = Math.max(e.burn ?? 0, v('cinder') * P.atk); e.burnT = 3; }
        if (v('rime')) { e.chill = 1.5; e.slow = Math.max(e.slow, 1.5); }
        if (v('spark') && rnd() < v('spark')) {
          const seen = new Set([e]); let from: Enemy = e;
          for (let i = 0; i < 3; i++) { const n = nearest(from.x, from.y, 200, seen); if (!n) break; seen.add(n); addFx((from.x + n.x) / 2, (from.y + n.y) / 2, 6, '#3fd6f0', 0.2); hit(n, dmg * 0.6, { noProc: true }); from = n; }
        }
        if (h.cls === 'medic') P.hp = Math.min(P.max, P.hp + 1);
        if (!opts.raw) { AR.onHit(); LV.onHit(e); }
      }
      if (v('exec') && !e.d.elite && e.hp > 0 && e.hp < e.max * v('exec')) e.hp = 0;
      if (e.hp <= 0) kill(e);
    }
    // v13: a number on every hit. Hits on one foe within 0.15 s add up into one number; crits are gold and larger.
    let numSide = 1; // v47: numbers leave to the left and right in turn, so the foe stays in sight
    function dmgNum(e: Enemy, d: number, crit: boolean) {
      const f = e.numFx;
      if (f && t - (e.numAt ?? -9) < 0.15 && f.t < f.life) { f.num = (f.num ?? 0) + d; if (crit && !f.crit) { f.crit = true; f.t = 0; f.life = 0.6; } e.numAt = t; return; }
      if (f) f.life = Math.min(f.life, f.t); // v89: one number over a foe, the last one
      // a blow on a crowd: three numbers at a time are read, the rest only cover each other
      let busy = 0; for (const q of fxs) if (q.kind === 'num' && q.t < 0.25 && q.life > q.t) busy++; if (busy >= 3 && !e.d.boss && !e.d.mini && !e.d.elite) return;
      if (fxs.length >= 160) return;
      const by = Math.abs(e.x - P.x) < 150 && Math.abs(e.y - P.y) < 170; numSide = by ? (e.x < P.x ? -1 : 1) : -numSide; // v79: beside the hero a number leaves outward and higher, so it never covers them
      const nf: Fx = { kind: 'num', x: e.x + numSide * (by ? 1.6 : 1) * (e.d.r * 0.5 + 6 + rnd() * 10), y: e.y - e.d.r * 1.35 * (r3 ? r3.foeK : 1) - (e.d.fly ? 26 : 0) - (by ? 22 : 0) - busy * 20, r: 0, t: 0, life: crit ? 0.6 : 0.45, col: e.weakAt === t ? ELEMENT_COL[FAMILY[e.k]] : '#fff', num: d, crit };
      fxs.push(nf); e.numFx = nf; e.numAt = t;
    }
    // v108: the run's best moment. The strongest burst of kills (a guardian counts for many) is kept as one picture for the result.
    let burstN = 0, burstAt = -9, bestScore = 2, snapDue = false, still108: HTMLCanvasElement | null = null; const snapAt = { x: 0, y: 0, boss: false };
    function moment(e: Enemy) {
      if (o.trial) return; burstN = t - burstAt < 0.7 ? burstN + 1 : 1; burstAt = t;
      const score = burstN + (e.d.boss ? 12 : e.d.mini ? 6 : e.d.elite ? 1 : 0); if (score > bestScore) { bestScore = score; snapDue = true; snapAt.x = e.x; snapAt.y = e.y; snapAt.boss = !!(e.d.boss || e.d.mini); }
    }
    function keepMoment() {
      snapDue = false; if (!r3) return;
      const c = still108 ??= Object.assign(document.createElement('canvas'), { width: 720, height: 460 }), g = c.getContext('2d')!, S0 = r3.canvas, hh = Math.min(H, W * c.height / c.width), /* v138: a guardian fills the frame from its feet up, wherever the hero stands */ q = snapAt.boss ? scr(snapAt.x, snapAt.y) : scr((P.x + snapAt.x) / 2, (P.y + snapAt.y) / 2), y0 = Math.max(0, Math.min(H - hh, q.y - hh * (snapAt.boss ? 0.5 : 0.4))), draw1 = (x: HTMLCanvasElement) => g.drawImage(x, 0, y0 / H * x.height, x.width, hh / H * x.height, 0, 0, c.width, c.height);
      draw1(S0); draw1(cv);
    }
    function kill(e: Enemy) {
      if (e.echo !== undefined) { e.dead = true; e.pop = e.pop0 = 0.01; ffx.shatter(e.x, e.y); snd.burst(e.x, true); return; } // a double was only glass: nothing falls out of it
      if (e.d.boss || e.d.mini) { saws.length = 0; for (const q of [...enemies]) if (q.echo !== undefined && !q.dead) kill(q); }
      AR.onKill(); LV.onKill(e); e.dead = true; kills++; if (e === thief) { taskWon = true; thief = null; for (let i = 0; i < 6; i++) sparks(e.x, e.y, '#ffc247', 4, 120); } moment(e); snd.die(e); lastKill.x = e.x; lastKill.y = e.y;
      // p10 r4: the kill moment, an ember burst that rises as the figure shrinks away
      if (fxs.length < 150) for (let i = 0, n = reduced() ? 4 : 12; i < n; i++) { const a2 = -Math.PI / 2 + (rnd() - 0.5) * 2.4, sp = 140 + rnd() * 220; fxs.push({ kind: 'spark', x: e.x, y: e.y - e.d.r * 0.5, r: 3, t: 0, life: 0.3 + rnd() * 0.15, col: i % 3 ? '#ffb35a' : '#fff0c8', vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp }); }
      if (!reduced()) stopT = Math.max(stopT, e.d.boss ? 0.24 : e.d.mini ? 0.16 : e.d.elite ? 0.045 : 0); // v98: time holds its breath only for a strong blow (a crit, an elite, a guardian, the superpower)
      if ((e.d.boss || e.d.mini) && !reduced()) r3?.boom(e.x, e.y);
      // v131: a guardian's fall is the other big moment of a run: the hall sinks into the dark round it and one gold wave crosses the floor
      if ((e.d.boss || e.d.mini) && !o.trial && !enemies.some(q => q !== e && !q.dead && (q.d.boss || q.d.mini))) {
        castAt = performance.now(); castMs = e.d.boss ? 1100 : 800; castR = Math.max(170, e.d.r * 3); castOn = { x: e.x, y: e.y };
        fxs.push({ kind: 'shock', x: e.x, y: e.y + 20, r: reduced() ? 150 : 720, a: 0, arc: Math.PI, t: 0, life: reduced() ? 0.4 : 0.8, col: '#ffc247' });
      }
      if (e.d.boss || e.d.mini) { gfx.fall(e); r3?.rage(enemies.some(q => q !== e && !q.dead && !!q.enr)); }
      if (o.trial) { addFx(e.x, e.y, e.d.r * 1.2, '#9fe9df', 0.3, true); drops.push({ x: e.x, y: e.y, k: 'xp', v: 0, t: 0 }); return; }
      if (law === 'ember' && e.d.elite && !e.d.boss && !e.d.mini) haz.push({ x: e.x, y: e.y, r: 78, t: 1, t0: 1, dmg: e.d.dmg * eDmgCur * 0.8, k: 'blast' });
      const luck = 1 + PAS.rare;
      drops.push({ x: e.x, y: e.y, k: 'xp', v: e.d.boss ? 25 : e.d.mini ? 12 : e.d.elite ? 4 : 1, t: 0 });
      if (e.d.mini && !o.practice && rnd() < OM) drops.push({ x: e.x + 14, y: e.y, k: 'ore', v: 1, t: 0, g: true }); // a mini-guardian always drops ore
      const oreCh = (h.sp.passive.startsWith('Frozen') && e.stun > 0 ? 1.1 : 1) * (e.d.boss ? 1 : e.d.elite ? 0.05 : 0.003) * (TW.ore ?? 1) * (1 + PAS.ore) * (o.tutorial && e.d.boss ? 3 : 1);
      if (e.d.boss && !o.practice && rnd() < OM) drops.push({ x: e.x + 14, y: e.y, k: 'ore', v: 1, t: 0, g: true }); // the guardian always drops ore
      else if (!o.practice && ore + drops.filter(d => d.k === 'ore').length < 30 && rnd() < oreCh * OM) drops.push({ x: e.x + 14, y: e.y, k: 'ore', v: 1, t: 0 });
      if (rnd() < 0.015 * (TW.heal ?? 1)) drops.push({ x: e.x - 12, y: e.y, k: 'heal', v: 0.15, t: 0 });
      if (e.d.boss) {
        bosses++; shakeIt(10); if (!reduced()) slowT = 0.75;
        if (!o.practice && hearts + drops.filter(x => x.k === 'heart').length < o.heartsLeft && rnd() < 0.01 * luck) drops.push({ x: e.x, y: e.y + 20, k: 'heart', v: 1, t: 0 });
        if (!o.practice && gkeys + drops.filter(x => x.k === 'key').length < o.keysLeft && rnd() < 0.005 * luck) drops.push({ x: e.x - 20, y: e.y + 20, k: 'key', v: 1, t: 0 });
      }
      if (e.k === 'geode') for (let i = 0; i < 3; i++) spawn('shard', e.x + (rnd() - 0.5) * 40, e.y + (rnd() - 0.5) * 40);
      if (e.d.boss || e.d.mini) addFx(e.x, e.y, e.d.r * 1.2, '#3fd6f0', 0.3, true); // v98: an ordinary foe leaves the embers alone, a guardian the ring and the cloud too
      if ((e.d.boss || e.d.mini) && fxs.length < 140) for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, sp = 40 + rnd() * 90; fxs.push({ kind: 'poof', x: e.x, y: e.y, r: e.d.r * 0.35, t: 0, life: 0.5, col: i % 2 ? '#b98cff' : '#cfc4dd', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30 }); }
    }
    /** v58: a falling body meets the floor: dust rolls out from under it, and a big one is felt. */
    function landed58(e: Enemy) {
      const big = e.d.boss || e.d.mini, n = big ? 14 : e.d.elite ? 7 : 4;
      if (fxs.length < 150) for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd() * 0.5, sp = (big ? 190 : 90) * (0.7 + rnd() * 0.6); fxs.push({ kind: 'dust', x: e.x, y: e.y + e.d.r * 0.5, r: e.d.r * (big ? 0.28 : 0.22), t: 0, life: big ? 0.75 : 0.45, col: '#8c93a3', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 }); }
      snd.fell(e); if (big) { shakeIt(e.d.boss ? 9 : 5); r3?.boom(e.x, e.y); }
    }
    function spawn(k: string, x?: number, y?: number) {
      if (enemies.length >= MAXE && k !== 'boss' && k !== 'mini') return;
      // A guardian is the boss body re-dressed: its own art, size and tint, and a fixed attack order.
      // v16: a mini-guardian is a guardian's figure at 42% of its health, a little smaller, hitting 20% softer.
      const mini = k === 'mini', mi = bodyOf(gd()), bn = gd();
      const g = k === 'boss' ? { ...BOSSES[bodyOf(bn)], name: worldAt(bn).boss } : mini ? { ...BOSSES[mi], name: worldAt(bn).mini } : undefined;
      // Guardians are 1.6 times a foe's size on screen (hitbox 1.25 times), and hit 15% softer on depth 1.
      const d: EDef = mini ? { ...ENEMIES.boss, boss: false, mini: true, art: g!.art, r: g!.r * 1.05, hp: ENEMIES.boss.hp * 0.42, dmg: ENEMIES.boss.dmg * 0.8 * (o.depth <= 1 ? 0.85 : 1) }
        : g ? { ...ENEMIES.boss, art: g.art, r: g.r * 1.25, dmg: ENEMIES.boss.dmg * (o.depth <= 1 ? 0.85 : 1) } : ENEMIES[k];
      if (x === undefined) {
        // The Rift at the top; side cracks from 1:30, a bottom crack from 3:00.
        // Foes come out of the ground just beyond the screen, from every side; now and then a pack from one side.
        const cx = cam.x + VW / 2, cy = cam.y + VH / 2, rr = Math.hypot(VW, VH) / 2 + 40 + rnd() * 60;
        for (let tries = 0; tries < 8; tries++) {
          const a = packT > 0 && tries < 3 ? packA + (rnd() - 0.5) * 0.5 : rnd() * Math.PI * 2;
          x = clamp(cx + Math.cos(a) * rr, 30, WW - 30); y = clamp(cy + Math.sin(a) * rr, 30, WH - 30);
          if (!(x > cam.x - 30 && x < cam.x + VW + 30 && y > cam.y - 30 && y < cam.y + VH + 30)) break;
        }
      }
      const hp = d.hp * Math.pow(1 + vt() / 40, 1.5) * depthHp * (EN ? rage.hp : 1) * (TW.foeHp ?? 1) * (o.tutorial ? 0.5 : 1);
      enemies.push({ k, d, x: x!, y: y!, hp, max: hp, slow: 0, stun: 0, hitCd: 0, t: rnd() * 6, poison: 0, poisonT: 0, fuse: 0, g, seqI: 0, intentT: g ? 2 : undefined });
    }
    // Foe shots: v124, each kind throws a thing of its own (foefx.ts); never faster than 260 px/s, at most 6 alive on depth 1.
    let voiceAt = -1;
    function foeShot(x: number, y: number, a: number, sp: number, dmg: number, r = 10, fs?: FoeShot) {
      if (o.depth <= 1) { let n = 0; for (const s of shots) if (s.foe) n++; if (n >= 6) return; }
      const k = fs ?? guardShot(gd()); if (!fs && t - voiceAt > 0.09) { voiceAt = t; ffx.voice(k, x); } sp = Math.min(260, sp * (h.sp.passive.startsWith('Enemy shots') ? 0.85 : 1));
      shots.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r, life: 4, foe: true, dmg, col: hex6(SHOT_HUE[k]), fs: k, seed: rnd() });
    }
    const hex6 = (n: number) => '#' + n.toString(16).padStart(6, '0');
    /** Ground that goes on harming where a blow fell: the oldest gives way to the newest. */
    const spill = (k: Spilt, x: number, y: number, r: number, sec: number, dmg: number) => { if (roomOpen) return; if (spills.length >= 8) spills.shift(); spills.push({ k, x: clamp(x, 50, WW - 50), y: clamp(y, ROOM_TOP + 20, WH - 50), r, t: sec, t0: sec, dmg, seed: rnd() }); };
    function shakeIt(n: number) { if (!reduced()) shake = Math.max(shake, n); }
    let heardAt = -9;
    /** v47: battle sounds never pile up: one at a time, 0.12 s apart */
    const blow = (c: 'thump' | 'go' | 'item' | 'hitGood') => { if (performance.now() - heardAt < 120) return; heardAt = performance.now(); sfx(c); };
    let lastHit = '', lastBy: number | undefined;
    /** Who did it and what helps, for the fall screen. */
    const blame = (src?: Enemy, how = '') => src ? (src.g ? `${src.g.name} got you. ${/charge|bounce/.test(src.lastAct ?? '') || (src.chargeT ?? 0) > 0 ? 'Step sideways when it lowers itself to run.' : 'It draws back before every blow: step away then.'}`
      : `${FOE_NAME[src.k] ?? 'A foe'} got you. ${BURSTS.has(src.k) ? 'Step back when it flashes.' : RUNS.has(src.k) ? 'Step sideways when it runs at you.' : src.d.elite ? 'Strike it right after it swings.' : 'Keep a step away from the pack.'}`) : how;
    const guarded = () => P.shieldHits > 0 || P.shieldT > 0;
    function hurt(dmg: number, src?: Enemy, how = 'A shot got you. Keep moving sideways, or stand behind a pillar.', /** the floor bites: it spends no block, and gives no moment of safety */ ground = false) {
      if (P.inv > 0 || ended) return;
      if (P.shieldHits > 0 || P.shieldT > 0) {
        if (P.shieldHits > 0) { P.shieldHits--; if (h.sp.kind === 'shield' && src) hit(src, P.atk * 1.5 * st.spMul()); }
        addFx(P.x, P.y, 44, '#3fd6f0', 0.25, true); P.inv = 0.2; snd.ward(); return;
      }
      if (!ground && (AR.block() || LV.block(src))) { P.inv = 0.25; return; }
      if (!ground && PAS.dodge && rnd() < PAS.dodge) { addFx(P.x, P.y - 50, 0, '#bfa6ff', 0.6, false, 'Dodge'); P.inv = 0.2; return; }
      let d = dmg * (1 - st.armor());
      if (src && PAS.reflect) hit(src, dmg * PAS.reflect, { noProc: true });
      if (P.buffK === 'guard' && P.buffT > 0) { d *= h.sp.v; if (src) hit(src, dmg * 0.5); }
      P.hp -= d; blows++; from108 = src ? Math.atan2(src.y - P.y, src.x - P.x) : shotFrom; shotFrom = undefined; lastHit = blame(src, how); lastBy = src?.d.art; P.inv = ground ? 0.02 : 0.35; hurtT = 0.18 + Math.min(0.2, d / P.max); hurtK = clamp(0.35 + 2.6 * d / P.max, 0.35, 1); snd.wound(d / P.max); shakeIt(clamp(2 + 16 * d / P.max, 2, 7)); rig?.hit(); r3?.jolt(src ? P.x - src.x : -Math.cos(P.face), src ? P.y - src.y : -Math.sin(P.face));
      if (fxs.length < 150) fxs.push({ x: P.x, y: P.y - 70, r: 0, t: 0, life: 0.6, col: '#ff6b6b', text: `-${Math.round(d)}`, h: 1 + Math.min(0.7, 3 * d / P.max) });
      if (src) { const a = Math.atan2(P.y - src.y, P.x - src.x); P.x = clamp(P.x + Math.cos(a) * 14, 40, WW - 40); P.y = clamp(P.y + Math.sin(a) * 14, 40, WH - 40); }
      if (src && v('thorns')) hit(src, dmg * v('thorns'), { noProc: true });
      if (P.hp > 0) { AR.onHurt(); LV.onHurt(); }
      if (o.trial) P.hp = Math.max(P.hp, P.max * 0.35);
      if (P.hp <= 0) {
        { const up = LV.onFall(); if (up) { P.hp = P.max * up; P.inv = 2; return; } }
        if ((v('wind') || PAS.revive) && !P.revived) { P.revived = true; P.hp = P.max * (PAS.revive && !v('wind') ? 0.4 : 0.3); P.inv = 2; addFx(P.x, P.y, 120, '#3fd6f0', 0.6, true); return; }
        if ((o.town?.revive ?? 0) > 0 && !shrineUsed) { shrineUsed = true; P.hp = P.max * o.town!.revive!; P.inv = 2; addFx(P.x, P.y, 140, '#3fe6ff', 0.7, true); addFx(P.x, P.y - 90, 0, '#3fe6ff', 2, false, 'The shrine holds you'); return; }
        if ((h.flames ?? 0) >= 5 && !eternal) { eternal = true; P.hp = P.max * 0.5; P.inv = 2; addFx(P.x, P.y, 150, '#ffd27a', 0.8, true); addFx(P.x, P.y - 90, 0, '#ffd27a', 2, false, 'The eternal flame holds'); return; }
        finish(false);
      }
    }

    // ---------- v16: weapons ----------
    // Each class attacks with what it holds, and its sparks take the weapon's colour: the smith's hammer slams the
    // floor (a shock arc and ember sparks), the warden's blade sweeps an arc, the scout's daggers slash twice up close
    // and are thrown from range, the hunter looses arrows, the oracle's staff casts violet bolts (her motes still
    // circle), the hacker's rune tech fires a cyan beam that jumps, the medic lobs a salve flask that splashes.
    const MELEE = new Set(['smith', 'warden']);
    const ATK_GAP: Record<string, number> = { smith: 0.85, warden: 0.95, scout: 0.45, hunter: 0.7, hacker: 0.8, medic: 0.8, oracle: 0.9 };
    const WCOL: Record<string, string> = { smith: '#ffb35a', warden: '#cfe3f7', scout: '#dfe6f0', hunter: '#f3e2bf', hacker: '#3fe6ff', medic: '#7ee0a8', oracle: '#b48cff' };
    const wcol = h.strike ?? WCOL[h.cls] ?? '#ffd27a'; // v109: the colour taken for this hero
    interface Pend { t: number; a0: number; tgt: Enemy | null; crys: Prop | null; reps: number }
    let pend: Pend | null = null;
    const later: { t: number; f: () => void }[] = [];
    const hv = { x: 0, y: 0, h: 0 };
    /** Where shot i leaves: v17, the muzzle of the 3D hero's weapon (projected to the ground plus a height: the rifle's
     *  muzzle, the bow, the staff's crystal, the injector; the scout's odd shots from the left pistol), else a hand's reach ahead. */
    function handPos(a: number, i = 0) {
      if (r3 && r3.heroHand(hv, i) && Math.hypot(hv.x - P.x, hv.y - (P.y + 28)) < 140) return { x: hv.x, y: hv.y, h: hv.h };
      return { x: P.x + Math.cos(a) * 26, y: P.y + 10 + Math.sin(a) * 10, h: 40 };
    }
    let smithBeat = -1; // the forge spirit's hammer lands 0.6 of the way through its 1.7 s swing (foes3d.ts)
    const smithSparks = () => { const b = r3!.smithBeat(t); if (b === smithBeat) return; const first = smithBeat < 0; smithBeat = b; if (first || reduced()) return; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (rnd() - 0.5) * 2.2, sp = 90 + rnd() * 170; fxs.push({ kind: 'spark', x: SPOT.x - 4, y: SPOT.y - 12, r: 3, t: 0, life: 0.25 + rnd() * 0.2, col: i % 3 ? '#ffb35a' : '#fff0c8', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }); } };
    const sparks = (x: number, y: number, col: string, n: number, sp0 = 120) => { if (fxs.length > 150) return; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, sp = sp0 + rnd() * 200; fxs.push({ kind: 'spark', x, y, r: 3, t: 0, life: 0.28, col, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 }); } };
    // Footfall dust: a fixed pool of puffs reused in turn (no allocation while running); none with reduced motion.
    const puffs: Fx[] = Array.from({ length: 14 }, () => ({ kind: 'dust', x: 0, y: 0, r: 9, t: 1, life: 1, col: DUST[o.hall ?? ''] ?? '#c3c8d4', vx: 0, vy: 0 }));
    let puffI = 0;
    function puff(x: number, y: number, dx: number, dy: number) {
      if (reduced()) return; const f = puffs[puffI++ % puffs.length];
      f.x = x; f.y = y; f.r = 7 + rnd() * 4; f.t = 0; f.life = 0.42; f.vx = dx * 24 + (rnd() - 0.5) * 18; f.vy = dy * 24 - 6;
    }
    function nearestCrystal() { let b: Prop | null = null, bd = 760 * 760; for (const q of props) if ((q.hp ?? 0) > 0) { const d = dist2(q, P); if (d < bd) { bd = d; b = q; } } return b; }
    /** v133: the serpent does not go round the stones of the hall: what lies in its way breaks. */
    function crush(e: Enemy) {
      let any = false; for (let i = props.length - 1; i >= 0; i--) { const q = props[i]; if (!q.block || q.art === 0 || dist2(q, e) > (q.r + e.d.r * 0.75) ** 2) continue; props.splice(i, 1); any = true; ffx.rubble(q.x, q.y); }
      if (any) { r3?.setRoom(props, { chest: treasure, heroCap: heroH() * 0.8, hall: isBigRoom(), enter: false }); shakeIt(3); }
    }
    function crystalHit(q: Prop, dmg: number) {
      if (!((q.hp ?? 0) > 0)) return;
      q.hp! -= dmg; q.hitT = 0.12; sparks(q.x, q.y - 24, '#bfe9ff', 4);
      if (q.hp! > 0) return;
      // A broken crystal: a burst of shards, a little experience and gold, and a fair chance of ore.
      const i = props.indexOf(q); if (i >= 0) props.splice(i, 1);
      r3?.setRoom(props, { chest: treasure, heroCap: heroH() * 0.8, hall: isBigRoom(), enter: false });
      sparks(q.x, q.y - 24, '#3fe6ff', 8, 160); addFx(q.x, q.y, 50, '#bfe9ff', 0.3, true);
      drops.push({ x: q.x, y: q.y, k: 'xp', v: 2, t: 0 }, { x: q.x + 10, y: q.y + 6, k: 'gold', v: Math.round((1 + room / 10) * (o.goldMul ?? 1) * (TW.gold ?? 1)), t: 0 });
      if (!o.practice && ore + drops.filter(d => d.k === 'ore').length < 30 && rnd() < 0.22 * (TW.ore ?? 1) * (1 + PAS.ore) * OM) drops.push({ x: q.x - 12, y: q.y, k: 'ore', v: 1, t: 0 });
    }
    /** A melee arc: every foe (and breakable crystal) within reach and inside the arc takes the hit. */
    function sweepArc(ang: number, half: number, reach: number, dmg: number, kb: number, struck: Set<Enemy>) {
      let n = 0;
      for (const e of enemies) {
        if (e.dead || struck.has(e)) continue; if (dist2(e, P) > (reach + e.d.r) ** 2) continue;
        let da = Math.atan2(e.y - P.y, e.x - P.x) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) < half) { struck.add(e); n++; hit(e, dmg, { kb, fromX: P.x, fromY: P.y, col: wcol, el: LV.ice ? 'ice' : undefined }); if (LV.ice && !e.dead) LV.onIce(e); }
      }
      for (const q of [...props]) { if (!((q.hp ?? 0) > 0) || dist2(q, P) > (reach + q.r) ** 2) continue; let da = Math.atan2(q.y - P.y, q.x - P.x) - ang; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) < half) { crystalHit(q, dmg); n++; } }
      return n;
    }
    /** The hacker's rune beam: instant along a line to the first foe (or cover) within 720 px, then it jumps on. */
    function beam(from: { x: number; y: number; h: number }, a: number, dmg: number, chains: number) {
      const ca = Math.cos(a), sa = Math.sin(a); let best: Enemy | null = null, bt = 720, wall: Prop | null = null;
      for (const e of enemies) { if (e.dead) continue; const rx = e.x - from.x, ry = e.y - from.y, pr = rx * ca + ry * sa; if (pr < 0 || pr > bt) continue; if (Math.abs(-rx * sa + ry * ca) < e.d.r + 12) { bt = pr; best = e; } }
      for (const q of props) { if (!q.block) continue; const rx = q.x - from.x, ry = q.y - from.y, pr = rx * ca + ry * sa; if (pr < 0 || pr >= bt) continue; if (Math.abs(-rx * sa + ry * ca) < q.r * 0.85) { bt = Math.max(0, pr - q.r * 0.6); best = null; wall = q; } }
      const end = best ? { x: best.x, y: best.y, h: 46 } : { x: from.x + ca * bt, y: from.y + sa * bt, h: from.h * 0.8 };
      if (fxs.length < 160) fxs.push({ kind: 'beam', x: from.x, y: from.y, h: from.h, x2: end.x, y2: end.y, h2: end.h, r: 0, t: 0, life: 0.22, col: wcol });
      if (wall?.hp) crystalHit(wall, dmg); else if (wall) sparks(end.x, end.y, '#8c93a3', 3);
      if (!best) return;
      hit(best, dmg, { fromX: from.x, fromY: from.y, col: wcol, el: LV.ice ? 'ice' : undefined }); if (LV.ice && !best.dead) LV.onIce(best);
      const seen = new Set<Enemy>([best]); let at0 = best;
      for (let i = 0; i < chains; i++) {
        const n = nearest(at0.x, at0.y, 220, seen); if (!n) break; seen.add(n);
        if (fxs.length < 160) fxs.push({ kind: 'beam', x: at0.x, y: at0.y, h: 46, x2: n.x, y2: n.y, h2: 46, r: 0, t: 0, life: 0.22, col: wcol });
        hit(n, dmg, { fromX: at0.x, fromY: at0.y, col: wcol }); at0 = n;
      }
    }
    // ---------- v42: skills of the hero's rarity, and the weapon's ----------
    const AR = artsRun<Enemy>([...(h.arts ?? []), ...(h.perk?.art ? [h.perk.art] : [])], {
      P, foes: enemies, atk: (): number => P.atk * st.dmg(), area: (): number => st.area(), calm: reduced, k: 1,
      hit: (e, d, q) => hit(e, d, q), open: e => (e.emerge ?? 0) <= 0.12,
      ring: (x, y, r, col) => addFx(x, y, r, col, 0.35, true), spark: (x, y, col, n) => sparks(x, y, col, n, 150), shake: shakeIt,
      bolt: (x, y) => { if (fxs.length < 165) fxs.push({ kind: 'bolt', x, y, r: 0, t: 0, life: 0.24, col: '#dff4ff' }); },
      blade: (a, dmg, col) => { shots.push({ pow: 'blade', x: P.x, y: P.y, h: 44, h0: 44, vx: Math.cos(a) * 820, vy: Math.sin(a) * 820, dmg, r: 26, life: 0.9, life0: 0.9, pierce: 99, hit: new Set(), col }); },
      heal: n => { P.hp = Math.min(P.max, P.hp + n); }, say: (text, col) => addFx(P.x, P.y - 118, 0, col, 1, false, text),
      wolf: (t, dmg) => { const own = allies.find(a => a.own); if (own) { own.t = t; own.dmg = dmg; } else allies.push({ own: true, x: P.x - 50, y: P.y + 30, fx: 1, fy: 0, ph: 0, age: 0, since: 9, t, a: 2.4, dmg, cd: 0.3, kind: 'wolf' }); },
    }, h.legend);
    // ---------- v54: the living powers ----------
    /** the hits a blow leaps on to: Ricochet and a weapon's own */
    const leaps = () => Math.round(v('glance')) + L54('rico');
    const LV = livePowers<Enemy>({
      P, foes: enemies, shots, atk: (): number => P.atk * st.dmg(), area: (): number => st.area(), calm: reduced, k: 1, box: { x0: 44, x1: WW - 44, y0: ROOM_TOP + 6, y1: WH - 44 },
      hit: (e, d, q) => hit(e, d, q), open: e => (e.emerge ?? 0) <= 0.12,
      shot: (x, y, a, mul, tint, life = 0.9) => {
        const wave = MELEE.has(h.cls) || life > 1, k: Shot['kind'] = wave ? undefined : h.cls === 'hunter' ? 'arrow' : h.cls === 'scout' ? 'bullet' : h.cls === 'medic' ? 'flask' : h.cls === 'oracle' ? 'orb' : 'bolt', sp2 = wave ? 720 : k === 'flask' ? 520 : 760;
        if (shots.length < 120) shots.push({ kind: k, ...(wave ? { pow: 'blade' as const } : {}), x: x + Math.cos(a) * 18, y: y + Math.sin(a) * 18, h: 42, h0: 42, life0: life, vx: Math.cos(a) * sp2, vy: Math.sin(a) * sp2, r: wave ? 22 : 10, life, dmg: P.atk * st.dmg() * mul, splash: k === 'flask' ? 60 : 0, hit: new Set(), col: wcol, tint, ...flight54() });
      },
      turn: (r, dmg) => { let n = 0; for (const s of shots) if (s.foe && s.life > 0 && dist2(s, P) < r * r) { n++; s.foe = false; s.near = false; s.land = false; s.vx *= -1.9; s.vy *= -1.9; s.life = 1.2; s.dmg = dmg; s.hit = new Set(); s.col = '#b9f3ff'; s.fs = undefined; } return n; },
      heal: n => { P.hp = Math.min(P.max, P.hp + n); }, shake: shakeIt, stop: s => { if (!reduced()) stopT = Math.max(stopT, s); }, sound: k => blow(k), say: (text, col) => addFx(P.x, P.y - 118, 0, col, 1.1, false, text),
      wolf: (n, dmg) => { let i = 0; for (const a of allies) if (a.pack) { a.t = 1; a.dmg = dmg; i++; } for (; i < n; i++) allies.push({ pack: true, x: P.x + (i % 2 ? 60 : -60), y: P.y + 30, fx: 1, fy: 0, ph: i, age: 0, since: 9, t: 1, a: 2.4 + i * 2.1, dmg, cd: 0.3 + i * 0.2, kind: 'wolf' }); },
      ghost: (i, dx, dy, a) => !!r3?.ghost(i, dx, dy, a), heroPx: () => r3 ? r3.heroPx : 112,
    }, lv, val);
    /** what Wall bounce, Piercing, Ricochet and Ice bolts lend a shot as it leaves */
    const flight54 = () => { const b = LV.bounce(), p = Math.max(LV.pierce(), b); return { bounce: b, pierce: p, fade: b ? 0.75 : 1, chain: leaps(), ice: LV.ice }; };
    /** a shot meets a wall or a pillar and still has a bounce left */
    const reflect = (s: Shot, nx: number, ny: number) => { const d = s.vx * nx + s.vy * ny; if (d < 0) { s.vx -= 2 * d * nx; s.vy -= 2 * d * ny; } s.bounce!--; s.hit!.clear(); s.life = Math.max(s.life, 0.7); LV.onBounce(s.x, s.y, s.h ?? 40); };
    const flat = flat54(ctx, () => performance.now() / 1000);
    function release(p: Pend, A: number) {
      AR.onAttack(p.tgt && !p.tgt.dead ? Math.atan2(p.tgt.y - P.y, p.tgt.x - P.x) : p.a0);
      for (let rep = 0; rep < p.reps; rep++) {
        // Aim again at the strike: the target may have moved or fallen since the swing began.
        const tg = p.tgt && !p.tgt.dead ? p.tgt : nearest(P.x, P.y, 2000);
        const aim: { x: number; y: number } | null = tg ?? (p.crys && (p.crys.hp ?? 0) > 0 ? p.crys : null);
        const a0 = aim ? Math.atan2(aim.y - P.y, aim.x - P.x) : p.a0, extra = st.proj();
        P.face = a0; LV.onAttack(a0, MELEE.has(h.cls) || h.cls === 'hacker' || (h.cls === 'scout' && !!tg && Math.hypot(tg.x - P.x, tg.y - P.y) < 150 + tg.d.r));
        if (h.cls !== 'scout') snd.swing(h.cls);
        if (MELEE.has(h.cls)) {
          // Flanking brands widen the arc; Backbiter adds a back-swing; Glancing sigil sends a shockwave past the reach.
          const smith = h.cls === 'smith', rr = (smith ? 125 : 145) * MREACH * st.area(), arc = Math.min(Math.PI, ((smith ? 1.3 : 1.0) + extra * 0.3)), struck = new Set<Enemy>();
          const mul = smith ? 1.1 : 0.9, kb = smith ? 8 : 26;
          sweepArc(a0, arc, rr, A * mul, kb, struck);
          if (leaps()) { let g = leaps(); // a blow leaps past the reach
            for (const e of [...enemies].sort((a, b) => dist2(a, P) - dist2(b, P))) { if (g <= 0) break; if (e.dead || struck.has(e) || dist2(e, P) > (rr + 170) ** 2) continue;
              g--; struck.add(e); hit(e, A * 0.6, { fromX: P.x, fromY: P.y, col: wcol }); LV.onLeap(P.x, P.y, e.x, e.y); } }
          if (smith) shock(a0, rr, arc);
          else if (fxs.length < 150) fxs.push({ kind: 'slash', x: P.x, y: P.y - 10, r: rr, a: a0, arc, t: 0, life: 0.22, col: wcol });
          P.lunge = 0.14;
        } else if (h.cls === 'scout' && tg && Math.hypot(tg.x - P.x, tg.y - P.y) < 150 + tg.d.r) {
          // Up close the daggers slash twice, crossing, 0.08 s apart.
          const half = 0.8, struck1 = new Set<Enemy>(), struck2 = new Set<Enemy>();
          const cut = (a: number, set: Set<Enemy>) => { snd.swing('scout', true); sweepArc(a, half, 125, A * 0.55, 6, set); if (fxs.length < 150) fxs.push({ kind: 'slash', x: P.x, y: P.y - 10, r: 112, a, arc: half, t: 0, life: 0.16, col: wcol }); };
          cut(a0 + 0.25, struck1); later.push({ t: 0.08, f: () => cut(a0 - 0.25, struck2) });
          P.lunge = 0.12;
        } else {
          const from = handPos(a0);
          const fire = (a: number, mul: number, src = from) => {
            if (h.cls === 'hacker') { beam(src, a, A * mul * 0.9, 1 + (h.sp.passive.startsWith('+1 chain') ? 1 : 0) + leaps()); return; }
            const k: Shot['kind'] = h.cls === 'hunter' ? 'arrow' : h.cls === 'scout' ? 'bullet' : h.cls === 'medic' ? 'flask' : h.cls === 'oracle' ? 'orb' : 'bolt';
            const sp2 = { hunter: 780, scout: 820, medic: 520, oracle: 600 }[h.cls] ?? 640;
            if (k !== 'flask' && fxs.length < 160) fxs.push({ kind: 'muzzle', x: src.x, y: src.y - (src.h ?? 34), r: k === 'arrow' ? 16 : 20, t: 0, life: 0.06, col: k === 'orb' ? 'violet' : k === 'bolt' ? 'teal' : 'gold' }); // p10 r1: a 50 ms flash where the shot leaves
            // The flask is lobbed to where the target stands and bursts there.
            const dist = aim ? Math.hypot(aim.x - src.x, aim.y - src.y) : 400, fl = flight54(), life0 = k === 'flask' ? (fl.pierce ? 1.1 : Math.max(0.25, Math.min(0.95, dist / sp2))) : 0.9;
            shots.push({ kind: k, x: src.x, y: src.y, h: src.h, h0: src.h, life0, land: k === 'flask', vx: Math.cos(a) * sp2, vy: Math.sin(a) * sp2, r: k === 'flask' ? 12 : 9, life: life0,
              dmg: A * mul * ({ hunter: 1.1, scout: 0.5, medic: 0.8, oracle: 0.6 }[h.cls] ?? 0.9),
              splash: k === 'flask' ? 70 : 0, hit: new Set(), col: wcol, ...fl });
          };
          const n = (h.cls === 'scout' ? 2 : 1) + extra, spread = h.cls === 'scout' ? 0.12 : 0.18;
          // aimed from the hand, not the body, so a beam or a bolt runs true to the target
          const aH = aim ? Math.atan2(aim.y - from.y, aim.x - from.x) : a0;
          // v17: the scout's twin pistols fire one after the other (right, then left 0.07 s later, as the pose kicks);
          // each shot leaves its own muzzle, aimed from there.
          if (h.cls === 'scout') for (let i = 0; i < n; i++) {
            const off = (i - (n - 1) / 2) * spread, go = () => { snd.swing('scout'); const src = handPos(a0, i); const at = aim && (!tg || !tg.dead) ? Math.atan2(aim.y - src.y, aim.x - src.x) : a0; fire(at + off, 1, src); };
            if (i % 2 && !reduced()) later.push({ t: 0.07, f: go }); else go();
          }
          else for (let i = 0; i < n; i++) fire(aH + (i - (n - 1) / 2) * spread, 1);
          // v17: the rune rifle fires a three-shot burst; the first carries the damage, the two after it are tracers from
          // the muzzle (timed with the rifle's recoil and flash), toward the same foe. None with reduced motion.
          if (h.cls === 'hacker' && !reduced()) for (const dt2 of [0.08, 0.16]) later.push({ t: dt2, f: () => {
            if (ended || fxs.length >= 160) return; const src = handPos(a0); const e2 = tg && !tg.dead ? tg : null;
            const ex = e2 ? e2.x : src.x + Math.cos(aH) * 420, ey = e2 ? e2.y : src.y + Math.sin(aH) * 420;
            fxs.push({ kind: 'beam', x: src.x, y: src.y, h: src.h, x2: ex + (rnd() - 0.5) * 16, y2: ey + (rnd() - 0.5) * 10, h2: e2 ? 46 : src.h * 0.8, r: 0, t: 0, life: 0.14, col: wcol });
          } });
          P.lunge = 0.08;
        }
      }
    }
    /** The hammer's slam: the head lands a little ahead, a shock arc runs out along the floor, ember sparks fly up. */
    function shock(a: number, rr: number, arc: number) {
      const ix = P.x + Math.cos(a) * rr * 0.45, iy = P.y + 20 + Math.sin(a) * rr * 0.8 * 0.45;
      if (fxs.length < 156) fxs.push({ kind: 'shock', x: ix, y: iy, r: rr * 0.75, a, arc: Math.min(arc, 1.5), t: 0, life: 0.34, col: wcol });
      sparks(ix, iy, '#ffd27a', 5, 90); sparks(ix, iy, wcol, 4, 140);
      puff(ix, iy, Math.cos(a), Math.sin(a));
    }

    // ---------- superpower ----------
    const PUT: Put = (k, hue, x, y, hh, size, yaw, pitch, roll) => r3!.pow(k, hue, x, y, hh, size, yaw, pitch, roll);
    const GLOW: GlowPut = (kind, hue, x, y, r, hh, a, tt, q) => r3!.glow(kind, hue, x, y, r, hh, a, tt, q);
    /** without 3D a skill is a plain ring on the ground */
    const flatGlow: GlowPut = (kind, hue, x, y, r, _h, a, _t, q) => { ctx.save(); ctx.globalAlpha = Math.min(1, a) * 0.7; ctx.strokeStyle = '#' + hue.toString(16).padStart(6, '0'); ctx.lineWidth = 4; ctx.beginPath(); if (kind === 'strand') { ctx.moveTo(x, y); ctx.lineTo(q?.x2 ?? x, q?.y2 ?? y); } else ctx.arc(x, y, Math.max(1, r), 0, 7); ctx.stroke(); ctx.restore(); };
    const ALLY_FIG: NonNullable<FoePose['fig']> = { x: 0, y: 0, dx: 0, dy: 1, r: 17, act: '', wind: 0, since: 9, charging: false, hit: 0, kx: 0, ky: 0, slump: 0, born: 1, gone: 0, dt: 0, still: false };
    const ALLY_POSE: FoePose = { art: 1, col: 'h188', x: 0, top: 0, w: 60, h: 60, lift: 0, flip: 1, rot: 0, sx: 1, sy: 1, alpha: 1, flash: 0, ring: '#3fe6ff', ringRx: 30, ringRy: 23, ringY: 0, phase: 0, stride: 0, crouch: 0, recoil: 0, breathe: 0, time: 0, fig: ALLY_FIG };
    function drawPowers() {
      const real = r3 && r3!.hasPow; { const put: Put = real ? PUT : () => {}, gl = r3 ? GLOW : flatGlow; if (r3) { r3.lights.dim = haz.length || spills.length || enemies.some(e => e.g && e.intent && !e.dead) ? 0.55 : 1; pfx.draw(put, gl); } AR.draw(gl, put); LV.draw(r3 ? r3.lights : flat, gl, put, !!real); } // the light needs no models, so it shows while they still load
      for (const al of allies) {
        const u = Math.min(1, al.age / 0.25, al.t / 0.3);
        if (real && (al.kind === 'bee' || al.kind === 'blade')) { const yaw = Math.atan2(al.fx, al.fy), w = reduced() ? 0 : t * (al.kind === 'bee' ? 9 : 5); if (al.kind === 'bee') PUT('bee', 0xffb02e, al.x, al.y, 62 + 6 * Math.sin(w), 40 * u, yaw, 0, 0.12 * Math.sin(w * 6)); else PUT('blade', lookOf(h.hid, h.sp.kind).hue, al.x, al.y, 50, 74 * u, yaw, Math.PI / 2 - (al.since < 0.25 ? 1.5 * (1 - al.since / 0.25) : 0), 0.2 * Math.sin(w)); continue; }
        const art = al.kind === 'drone' ? 9 : 1;
        if (r3 && r3!.hasFig(art) && (al.kind === 'wolf' || al.kind === 'drone')) {
          const f = ALLY_FIG, q = ALLY_POSE; q.art = art; q.phase = al.ph; q.stride = al.go ?? 0; q.time = al.age; f.x = al.x; f.y = al.y + 14; f.dx = al.fx; f.dy = al.fy; f.r = al.kind === 'drone' ? 13 : 18; f.act = 'lunge'; f.wind = 0; f.since = al.since; f.born = Math.min(1, al.age / 0.4); f.gone = al.t < 0.35 ? 1 - Math.max(0, al.t) / 0.35 : 0; f.dt = frameDt; f.run = (al.go ?? 0) > 0.6 ? 1 : 0; f.still = reduced(); q.flash = al.pack ? 0.42 : 0; r3!.foe(al, q);
          if (al.pack) { const D = r3!.lights; D.at(K54.glow, 0x2fb8ff, al.x, al.y + 14, 20, 46, 0.85 * u); D.on(K54.glow, 0x7fe6ff, al.x, al.y + 14, 48, 0.55 * u); if ((al.go ?? 0) > 0.3) D.line(K54.streak, 0x7fe6ff, al.x - al.fx * 86, al.y + 14 - al.fy * 86, 22, al.x, al.y + 14, 24, 20, 0.8 * u); }
          continue;
        }
        at(al.x, al.y); ctx.fillStyle = al.kind === 'bee' ? '#ffd36b' : al.kind === 'drone' ? '#cfd8e6' : '#9aa7b8'; ctx.beginPath(); ctx.arc(al.x, al.y, al.kind === 'bee' ? 7 : 14, 0, 7); ctx.fill(); ctx.strokeStyle = '#1b2330'; ctx.lineWidth = 2; ctx.stroke();
      }
      if (real) for (const s of shots) if (s.pow) { const yaw = Math.atan2(s.vx, s.vy), age = (s.life0 ?? 1) - s.life, hue = parseInt(s.col.slice(1), 16);
        if (s.pow === 'mill') PUT('mill', hue, s.x, s.y, 54, 108, Math.atan2(-s.vy, s.vx), 0, -age * 11); else PUT(s.pow, hue, s.x, s.y, s.h ?? 44, s.pow === 'harpoon' ? 130 : 66, yaw, Math.PI / 2, 0); }
    }
    const pfx = powerFx(reduced), hids = '#' + (lookOf(h.hid, h.sp.kind).hue.toString(16).padStart(6, '0'));
    // v92: the first run is taught by a hand, one thing at a time, and each goes away when it is done: pull, stop, the gate, the superpower
    let ran = 0, tx = P.x, ty = P.y, lesson = '';
    function teach() {
      ran += Math.min(20, Math.hypot(P.x - tx, P.y - ty)); tx = P.x; ty = P.y;
      const at = introT > 0 || !over.hidden ? '' : room === 1 && ran < 160 ? 'drag' : room === 1 && !kills ? 'stop' : roomOpen && room <= 2 && clearT > 0.8 ? 'up' : room > 1 && !supers && P.spT <= 0 && !roomOpen ? 'tap' : '';
      if (at === lesson) return; lesson = at; supBtn.querySelector('.h91')?.remove(); if (at === 'tap') supBtn.insertAdjacentHTML('beforeend', handHTML('tap'));
      const said = at === 'drag' ? 'Drag to run' : at === 'stop' ? 'Stop to strike' : at === 'up' ? 'To the gate' : '';
      if (said) hint.innerHTML = `${at === 'stop' ? '' : handHTML(at as 'drag' | 'up')}<span>${said}</span>`; hint.classList.toggle('gone', !said);
    }
    // v124: what foes attack with. A foe's height comes from its figure, so light sits on its hands, jaws and horns.
    const ffx = foeFx({ lights: () => r3 ? r3.lights : flat, put: () => in3d() ? PUT : null, calm: reduced, tall: e => r3?.hasFig((e as Enemy).d.art) ? r3.figTop((e as Enemy).d.art, e.d.r) + ((e as Enemy & { up?: number }).up ?? 0) : e.d.r * 2.6, hero: P, cue: (c, x, k, rate) => snd.foe(c, x, k, rate) });
    const gfx = guardFx(pfx, gd, reduced, () => pfx.list.length > 40), in3d = () => !!r3?.hasPow; // v43: a guardian's blows in the hall's light
    let shieldEnds = false;
    function useSuper() {
      if (paused || ended || P.spT > 0) return;
      // v42: from Rare on the superpower knows one thing more (skills.ts MASTERY)
      const K70 = markMul(h.mark), M = tier >= 2, sp0: Power = ['shield', 'control', 'buff'].includes(h.sp.kind) && h.sp.t ? { ...h.sp, t: h.sp.t * K70 } : h.sp, sp: Power = !M ? sp0 : sp0.kind === 'fan' ? { ...sp0, n: Math.round((sp0.n ?? 8) * 1.5) } : sp0.kind === 'zone' ? { ...sp0, r: (sp0.r ?? 200) * 1.25, t: (sp0.t ?? 6) * 1.5 } : sp0.kind === 'summon' ? { ...sp0, n: (sp0.n ?? 1) + 1 } : sp0.kind === 'buff' ? { ...sp0, t: (sp0.t ?? 8) + 4 } : sp0;
      const small = !!sp0.r && sp0.r < 100; // a trail of fire, not a stretch of ground
      const look = lookOf(h.hid, sp.kind), m = st.spMul(), A = P.atk * m * (o.twist?.hitAll ?? 1), r = (sp.r ?? 200) * st.area();
      snd.power(look); supers++; P.spT = o.trial ? Math.min(st.cd(), Math.max(4, (sp.t ?? 0) + 1.5)) : st.cd();
      const ang = Math.atan2(P.my, P.mx), tgt = nearest(P.x, P.y), aim = tgt ? Math.atan2(tgt.y - P.y, tgt.x - P.x) : ang;
      // The one big moment of a fight: a held breath, a wave of its light over the floor.
      // v130: no name in the air (the button carries it); the hall goes dark round the hero for the held breath, then one wave crosses it.
      castAt = performance.now(); castR = Math.max(150, Math.min(r, 330)); castMs = 520; castOn = null; if (fxs.length < 150) fxs.push({ kind: 'shock', x: P.x, y: P.y + 20, r: reduced() ? 150 : 620, a: 0, arc: Math.PI, t: 0, life: reduced() ? 0.4 : 0.6, col: hids });
      r3?.flare(P.x, P.y, parseInt(hids.slice(1, 7), 16)); // v97: its light falls on the floor and on the foes around
      sparks(P.x, P.y - 20, hids, 10, 160); if (!reduced()) stopT = Math.max(stopT, 0.14);
      castLook(pfx, P, sp, h.hid, r, enemies.filter(e => !e.dead && dist2(e, P) < r * r), () => sp.kind === 'shield' ? P.shieldT > 0 || P.shieldHits > 0 : P.buffT > 0, () => P.shieldHits);
      switch (sp.kind) {
        case 'burst': {
          // a hammer or a bell has to land first; the damage comes with it
          const land = (k = 1) => { let n = 0; if (ended) return;
            for (const e of [...enemies].sort((a, b) => dist2(a, P) - dist2(b, P))) {
              if (e.dead || dist2(e, P) > r * r) continue; if (sp.n && n++ >= sp.n) break;
              if (sp.t) e.stun = Math.max(e.stun, sp.t); hit(e, A * sp.v * k, { kb: h.hid === 'yevka' ? 90 : 30 });
            }
            addFx(P.x, P.y, Math.min(r, 700), hids, 0.45, true); shakeIt(8); };
          if (look.prop === 'spike') land(); else { P.inv = Math.max(P.inv, 0.2); later.push({ t: 0.15, f: () => land() }); }
          if (M) later.push({ t: 0.7, f: () => { pfx.wall(P, 'burst', Math.min(r, 520), 0, look.hue, 0.5); pfx.wall(P, 'fire', Math.min(r, 520) * 0.92, 70, look.hue, 0.6); land(0.6); } });
          break;
        }
        case 'fan': {
          const n = sp.n ?? 8;
          if (h.hid === 'lira') { // a bolt that jumps from foe to foe
            const seen = new Set<Enemy>(); let from: { x: number; y: number; e?: Enemy } = P, e = tgt;
            for (let i = 0; i < n && e; i++) { const q = e, f = from; seen.add(q); later.push({ t: i * 0.06, f: () => { if (fxs.length < 165) fxs.push({ kind: 'beam', x: f.x, y: f.y, h: 46, x2: q.x, y2: q.y, h2: 46, r: 0, t: 0, life: 0.34, col: hids }); addFx(q.x, q.y, 40, hids, 0.25, true); if (!q.dead) hit(q, A * sp.v, { col: hids }); } }); pfx.hold(q, look, 46, q.d.r * 1.4, 0.7); from = q; e = nearest(q.x, q.y, 420, seen); }
          } else if (look.prop === 'frost') { // shards fall on the nearest foes, one after another
            const on = enemies.filter(e => !e.dead).sort((a, b) => dist2(a, P) - dist2(b, P));
            for (let i = 0; i < n; i++) { const e = on[i % Math.max(1, on.length)], at0 = e ? { x: e.x, y: e.y } : { x: P.x + Math.cos(aim + i) * 140, y: P.y + Math.sin(aim + i) * 140 }, w = 0.34 + i * 0.1;
              pfx.fall(at0, look, 120, w); later.push({ t: w, f: () => { for (const q of enemies) if (!q.dead && dist2(q, at0) < 95 ** 2) hit(q, A * sp.v, { kb: 16, fromX: at0.x, fromY: at0.y, col: hids }); addFx(at0.x, at0.y, 95, hids, 0.3, true); sparks(at0.x, at0.y, hids, 6); shakeIt(4); } }); }
          } else for (let i = 0; i < n; i++) { const a = aim + (i - (n - 1) / 2) * (n > 6 ? 0.16 : 0.35); shots.push({ pow: look.prop, x: P.x, y: P.y, h: 44, h0: 44, vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, dmg: A * sp.v, r: 14, life: 1.2, life0: 1.2, pierce: 2, hit: new Set(), col: hids }); }
          break;
        }
        case 'cone': for (const [da, k] of M ? [[0, 1], [-0.34, 0.6], [0.34, 0.6]] : [[0, 1]]) shots.push({ pow: look.prop, x: P.x, y: P.y, h: 44, h0: 44, vx: Math.cos(aim + da) * (look.prop === 'mill' ? 620 : 1100), vy: Math.sin(aim + da) * (look.prop === 'mill' ? 620 : 1100), dmg: A * sp.v * k, r: look.prop === 'mill' ? 46 : 30, life: look.prop === 'mill' ? 1 : 0.6, life0: look.prop === 'mill' ? 1 : 0.6, pierce: 99, hit: new Set(), col: hids }); shakeIt(4); break;
        case 'zone': { const near = !!sp.near; const zn: Zone = { t0: sp.t ?? 6, x: P.x, y: P.y, r, dps: A * sp.v, t: sp.t ?? 6, slow: small ? 0 : 0.3, on: near, col: hids }; zones.push(zn); zoneLook(pfx, zn, sp, h.hid); if (h.hid === 'marta') enemies.filter(e => !e.dead).sort((a, b) => dist2(a, P) - dist2(b, P)).slice(0, 5).forEach(e => { e.link = sp.t ?? 6; }); if (small) P.buffK = 'trail', P.buffT = sp.t ?? 6; break; }
        case 'control': for (const e of enemies) if (dist2(e, P) < r * r) { if (sp.v >= 1) e.stun = Math.max(e.stun, sp.t ?? 2); else e.slow = Math.max(e.slow, sp.t ?? 3); }
          if (M) for (const e of [...enemies]) if (!e.dead && dist2(e, P) < r * r) hit(e, A * 1.2, { col: hids });
          if (sp.heal) { P.hp = Math.min(P.max, P.hp + P.max * 0.25); pfx.rise(P, { prop: 'leaf', hue: 0x3fe08a }); }
          addFx(P.x, P.y, Math.min(r, 700), hids, 0.6, true); break;
        case 'summon': for (let i = 0; i < (sp.n ?? 1); i++) { const a = i / (sp.n ?? 1) * 6.283 + 0.6; allies.push({ x: P.x + Math.cos(a) * 60, y: P.y + Math.sin(a) * 60, fx: Math.cos(a), fy: Math.sin(a), ph: 0, age: 0, since: 9, t: (sp.t ?? 10) * (h.sp.passive.includes('Summons') ? 1.3 : 1), a: i * 2.1, dmg: A * sp.v, cd: 0.3, kind: h.hid === 'iryna' ? 'blade' : h.cls === 'medic' ? 'bee' : h.cls === 'scout' ? 'drone' : 'wolf' }); addFx(P.x + Math.cos(a) * 60, P.y + Math.sin(a) * 60, 50, hids, 0.4, true); } break;
        case 'shield': if (sp.t) P.shieldT = sp.t; else P.shieldHits = sp.v; shieldEnds = M; break;
        case 'heal': if (h.hid === 'fedir') { P.hp = Math.min(P.max, P.hp + P.max * sp.v * m); P.buffK = 'speed'; P.buffT = sp.t ?? 8; } else { P.hot = P.max * sp.v * m; P.hotT = sp.t ?? 3; P.hotL = P.hotT; } addFx(P.x, P.y, 80, '#7ee0a8', 0.6, true); if (M) { P.shieldHits = 2; pfx.shell(P, 60, 126, look.hue, 600, 0.8, () => P.shieldHits > 0); } break;
        case 'buff': if (M) P.hp = Math.min(P.max, P.hp + P.max * 0.15); P.buffT = sp.t ?? 8; P.buffK = sp.v < 1 ? 'guard' : sp.v > 1.2 && sp.v < 1.3 ? 'pull' : 'dmg';
          if (P.buffK === 'pull') for (const d of drops) d.t = -1; break;
        case 'dash': {
          const x0 = P.x, y0 = P.y, marks: { x: number; y: number }[] = [];
          P.x = clamp(P.x + Math.cos(ang) * r, 40, WW - 40); P.y = clamp(P.y + Math.sin(ang) * r, 40, WH - 40); P.inv = 0.4;
          const n = (h.hid === 'kit' ? 4 : 3) + (M ? 2 : 0);
          for (let i = 1; i <= n; i++) { const x = x0 + (P.x - x0) * i / n, y = y0 + (P.y - y0) * i / n; marks.push({ x, y }); zones.push({ x, y, r: 80, dps: 0, t: 0.6 + i * 0.07, boom: A * sp.v, col: hids }); }
          pfx.marks(marks, look, 0.75); break;
        }
      }
      if (tier >= 4) AR.awaken();
    }
    const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

    // ---------- level-up ----------
    function levelUp() {
      sfx('level'); level++; xp -= need; need = Math.round(5 + 4 * Math.pow(level, 1.3));
      { const more = (100 + 4 * h.power) * h.hpMul * o.hero.startHp * GROW54.hp * maxMul; P.max += more; P.hp += more; } // v54: each level makes the hero a little tougher by itself
      stopT = reduced() ? 0 : 0.3;
      pendingOffer++;
      addFx(P.x, P.y - 30, 150, '#ffd27a', 0.5, true); addFx(P.x, P.y - 30, 90, '#fff4c2', 0.35, true);
      // Every level-up pulls in all the loot on screen, so the player never has to fight their way to it.
      for (const d of drops) if (d.x > cam.x - 40 && d.x < cam.x + VW + 40 && d.y > cam.y - 40 && d.y < cam.y + VH + 40) d.t = -1;
    }
    // Fair draws: the first offer holds a power that suits the hero; powers you carry and the other half of a pair come up twice as often;
    // after three offers with nothing Rare or better the next one has one; one free reroll a floor.
    let shrineUsed = false, eternal = false; // each works once a run
    let picksN = 0, dry = 0, freeReroll = 1 + (o.town?.rerolls ?? 0);
    /** the painted card, over today's icon until it is there */
    const iconOf = powerPic;
    const preyPics = (c: Power54) => EN || o.trial ? [] : preyOf(c.id, o.depth).map(k => foeArt(ENEMIES[k].art));
    /** the other half of a pair is already in hand: the card shows the two pictures and the name; what they do is said when it is taken */
    const pairOf = (c: Power54) => (c.pair && lv[c.pair.with] ? `<u class="hr-pair" aria-label="${c.pair.name}. ${c.pair.line}"><span aria-hidden="true">${iconOf(c)}${iconOf(POWERS54.find(x => x.id === c.pair!.with)!)}</span><b>${c.pair.name}</b></u>` : '');
    // What this run already carries, as small pictures with their level.
    const carried = () => { const own = POWERS54.filter(c => lv[c.id]); return own.length ? `<ul class="hr-have" aria-label="Powers you carry">${own.map(c => `<li>${iconOf(c)}<b>${lv[c.id]}</b><span class="tn-name">${c.name}, level ${lv[c.id]}</span></li>`).join('')}</ul>` : ''; };
    function applyCard(c: Power54) { const pair = !lv[c.id] && c.pair && lv[c.pair.with] ? c.pair : undefined; if (pair) { sfx('epic'); setTimeout(() => { if (!ended) roomName(pair.name, pair.line); }, 60); } lv[c.id] = L54(c.id) + 1; picks.push(c.id); sidePowers(); }
    let forced: Power54[] = [], still = 0;
    function offer() {
      if (ended) return;
      paused = true;
      if (!fontsOk) { fontsReady.then(() => { if (!ended) offer(); }); return; }
      jId = -1; jdx = jdy = 0; joy.hidden = true; const openedAt = performance.now();
      const close = () => { over.hidden = true; over.innerHTML = ''; over.onclick = null; over.classList.remove('pk-gold'); paused = false; restOffer = false; brokerOffer = false; last = performance.now(); };
      const early = () => performance.now() - openedAt < 300;
      over.hidden = false; clearSay = null; rnameEl.hidden = true;
      if (restOffer) {
        // The forge spirit: rest, or temper a power you already carry by one level.
        const owned = POWERS54.filter(c => lv[c.id] && lv[c.id] < c.max), up = owned.length ? owned[Math.floor(rnd() * owned.length)] : pickPower(rnd, lv, [], rollRarity(rnd)), now = up ? L54(up.id) : 0;
        // Below 80% health the spirit offers a rest; at or above it, more max health instead.
        const hurtNow = P.hp < P.max * 0.8;
        over.innerHTML = `<div class="hr-cards pk-all"><h2>The forge spirit</h2><p>${hurtNow ? 'Rest here, or temper a power you carry.' : 'Harden your body, or temper a power you carry.'}</p><div class="hr-row pk-row two">
          <button class="hr-card pk set r0 hr-heal"><span class="pk-win"><img class="pk-pic" src="/img/v54/pw/${hurtNow ? 'rest' : 'harden'}.webp?v=2" alt=""></span><span class="pk-say"><em>${hurtNow ? 'Rest' : 'Harden'}</em><b>${hurtNow ? 'Heal 40%' : 'A tougher body'}</b><span class="pk-line">${hurtNow ? 'Sit by the fire and get back 40% of your health.' : 'The fire hardens you: a tenth more health for this run.'}</span></span></button>
          ${up ? cardHTML(up, 1, now, pairOf(up), 'hr-up set') : ''}</div></div>`;
        over.querySelector('.hr-heal')!.addEventListener('click', () => { if (early()) return;
          if (hurtNow) P.hp = Math.min(P.max, P.hp + P.max * 0.4 * (1 + (o.town?.spiritHeal ?? 0))); else { maxMul *= 1.1; const add2 = P.max * 0.1; P.max += add2; P.hp += add2; }
          addFx(P.x, P.y - 40, 90, '#7ee0a8', 0.6, true); close(); });
        over.querySelector('.hr-up')?.addEventListener('click', () => { if (early() || !up) return; applyCard(up); close(); });
        focusOffer(over);
        return;
      }
      const rolled: Power54[] = [], add = (min: R54 = 0) => { const c = pickPower(rnd, lv, rolled, rollRarity(rnd, min), min); if (c) rolled.push(c); return !!c; };
      if (forced.length) rolled.push(...forced.splice(0)); else if (brokerOffer) { if (add(2)) add(2); } // the broker deals only Mythic or Legendary powers, two of them
      else {
        const first = picksN === 0 && !lv[FIRST54[h.cls]] ? BY54[FIRST54[h.cls]] : undefined; if (first) rolled.push(first);
        while (rolled.length < 3 && add(dry >= 3 && rolled.length === 0 ? 1 : 0)) { /* three cards */ }
        rolled.sort(() => rnd() - 0.5);
      }
      if (!rolled.length) { P.hp = Math.min(P.max, P.hp + P.max * 0.25); addFx(P.x, P.y - 118, 0, '#7ee0a8', 1.2, false, 'Every power is yours'); close(); return; }
      const canRe = !brokerOffer && (freeReroll > 0 || rerolls > 0);
      over.innerHTML = `<div class="hr-cards pk-all"><h2>${brokerOffer ? 'The pale broker' : `Level ${level}`}</h2><p>${brokerOffer ? 'He trades power for blood: 15% of your max health.' : 'Pick one. It lasts this run.'}</p><div class="hr-row pk-row ${rolled.length === 2 ? 'two' : ''}">${rolled.map((c, i) => cardHTML(c, i, L54(c.id), pairOf(c), '', preyPics(c))).join('')}</div>${brokerOffer ? '<button class="btn ghost hr-walk">Walk past</button>' : ''}${canRe ? `<button class="btn ghost sm hr-reroll">${brokerOffer ? '' : `Reroll, ${freeReroll + rerolls} free left`}</button>` : ''}${carried()}</div>`;
      let taken = false; const reels = spin(over.querySelector<HTMLElement>('.pk-row')!, rolled, reduced(), () => focusOffer(over)), broker = brokerOffer;
      over.onclick = e => { if (!over.querySelector('.pk-row.spinning')) return; if (!early() && !(e.target as Element).closest('.hr-reroll, .hr-walk')) reels.skip(); };
      over.querySelectorAll<HTMLButtonElement>('.hr-card').forEach(b => b.onclick = () => {
        if (early() || taken || !reels.done()) return; taken = true;
        chosen(b, reduced(), () => {
          if (ended) return; applyCard(rolled[+b.dataset.i!]);
          if (broker) { maxMul *= 0.85; P.max *= 0.85; P.hp = Math.min(P.hp, P.max); addFx(P.x, P.y - 40, 0, '#b48cff', 1.2, false, '-15% health'); }
          else { picksN++; dry = rolled.some(x => x.r >= 1) ? 0 : dry + 1; }
          close();
        });
      });
      over.querySelector('.hr-walk')?.addEventListener('click', () => { if (early() || taken) return; reels.skip(); close(); });
      over.querySelector('.hr-reroll')?.addEventListener('click', () => { if (taken) return; reels.skip(); over.classList.remove('pk-gold'); if (freeReroll > 0) freeReroll--; else rerolls--; offer(); });
    }
    if (h.sp.passive.startsWith('One free card reroll')) rerolls++;

    function togglePause() {
      if (ended || (!over.hidden && !over.querySelector('.hr-pausebox'))) return;
      const sndText = () => isMuted() ? 'Turn sound on' : 'Turn sound off';
      const sndPic = () => svg(isMuted() ? ICON.mute : ICON.sound, 22), handText = () => S.flags.lefty ? 'Superpower button to the right' : 'Superpower button to the left';
      paused = !paused; keys.clear();
      if (paused) {
        over.hidden = false;
        over.innerHTML = `<div class="hr-pausebox"><h2>Paused</h2><p>${o.trial ? h.sp.text : EN ? `You have held for ${clock(t)}` : `Room ${Math.min(LAST, room)} of ${LAST}`}</p>
          <button class="btn primary big" id="hr-resume">Resume</button><button class="btn ghost" id="hr-leave">${o.trial ? 'Done' : 'Leave with loot'}</button>
          <div class="hr-set138"><button class="hr-snd" type="button" aria-label="${sndText()}">${sndPic()}</button>${soundSet()}<button class="hr-snd hr-hand${S.flags.lefty ? ' left' : ''}" type="button" aria-label="${handText()}"><i aria-hidden="true"></i></button></div>${carried()}</div>`;
        const say = () => { const b = over.querySelector<HTMLElement>('.hr-snd')!; b.innerHTML = sndPic(); b.setAttribute('aria-label', sndText()); }, sliders = () => { over.querySelector('.snd58')!.outerHTML = soundSet(); bindSoundSet(over, say); };
        over.querySelector<HTMLButtonElement>('.hr-snd')!.onclick = () => { setMuted(!isMuted()); say(); sliders(); }; bindSoundSet(over, say);
        over.querySelector<HTMLButtonElement>('.hr-hand')!.onclick = e => { S.flags.lefty = !S.flags.lefty; save(); hand(); const b = e.currentTarget as HTMLElement; b.classList.toggle('left', !!S.flags.lefty); b.setAttribute('aria-label', handText()); };
        over.querySelector('#hr-resume')!.addEventListener('click', () => togglePause());
        // leaving ends a paid run: the first tap says what that means, the second one leaves
        over.querySelector<HTMLButtonElement>('#hr-leave')!.addEventListener('click', e => { const b = e.currentTarget as HTMLButtonElement; if (o.trial || b.dataset.sure) { finish(true); return; }
          b.dataset.sure = '1'; b.textContent = `End the run with ${Math.round(bankGold)} gold and ${ore} ore`; b.setAttribute('aria-live', 'polite'); });
        requestAnimationFrame(() => over.querySelector<HTMLElement>('#hr-resume')?.focus());
      } else { over.hidden = true; over.innerHTML = ''; last = performance.now(); }
    }

    // What the hero has just picked up, in at most three rows over his head: one row a kind, and it counts up.
    const gains: { k: string; n: number; name: string; col: string; t: number }[] = []; let clearSay: { text: string; t: number } | null = null;
    const GI: Record<string, HTMLImageElement> = {}; for (const k of ['ore', 'gold', 'heart', 'key']) { const i = new Image(); i.src = `/img/v44/r-${k}.webp?v=2`; GI[k] = i; }
    function gain(k: string, n: number, name: string, col: string) { const g = gains.find(x => x.k === k); if (g) { g.n += n; g.t = Math.min(g.t, 0.12); } else { gains.push({ k, n, name, col, t: 0 }); if (gains.length > 3) gains.shift(); } }
    function collect(d: Drop) {
      if (d.k === 'xp') { xp += d.v * (TW.xp ?? 1) * (P.buffK === 'pull' ? 1.25 : 1); LV.onGem(); }
      else if (d.k === 'ore') { ore++; if (d.g) oreRooms++; gain('ore', 1, 'ore', '#ffc46a'); }
      else if (d.k === 'gold') { bankGold += d.v; gain('gold', d.v, 'gold', '#ffd76a'); coinFly(d.x, d.y); }
      else if (d.k === 'heal') P.hp = Math.min(P.max, P.hp + P.max * d.v * (1 + PAS.heal));
      else if (d.k === 'heart') { hearts++; gain('heart', 1, 'Rift Heart', '#ffb0c8'); }
      else if (d.k === 'key') { gkeys++; gain('key', 1, 'Key shard', '#ffe2a0'); }
    }
    function finish(left: boolean) {
      if (ended) return; ended = true; introEl.hidden = true;
      // Drops still flying to the hero (or frozen by hit-stop or an offer) are the hero's: collect them first.
      for (let i = drops.length - 1; i >= 0; i--) if (drops[i].fl !== undefined || (EN && drops[i].k !== 'xp')) { collect(drops[i]); drops.splice(i, 1); }
      // A fall loses what the unfinished room gave; everything from cleared rooms is kept.
      // A room that is cleared but not yet left counts as cleared.
      const clearedHere = roomOpen && !floorDone;
      const lost = !left && !floorDone && !clearedHere ? room : undefined;
      if (lost !== undefined && !EN) { ore = snap.ore; hearts = snap.hearts; gkeys = snap.gkeys; oreRooms = snap.oreRooms; }
      const roomsDone = floorDone ? room : clearedHere ? room : room - 1;
      removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('blur', onBlur); document.removeEventListener('visibilitychange', onVis);
      if (!left) { r3?.fall(); snd.fallen(); } snd.done();
      setTimeout(() => { rig?.dispose(); r3?.dispose(); }, left ? 1200 : 2000);
      setTimeout(() => {
        root.remove(); document.documentElement.classList.remove('in-run');
        resolve({ still: still108?.toDataURL('image/jpeg', 0.84), pace: pace.ms > 5000 ? { fps: Math.round(pace.n * 1000 / pace.ms), slow: Math.round(pace.slow * 100 / pace.n), stalls: pace.stall, sharp: sharpness(), flat: !in3d() } : undefined, supers, calls, rooms: roomsDone, floorCleared: floorDone, seconds: Math.floor(t), kills, ore, bosses, hearts, gkeys, level, picks, left: left && !floorDone, bankGold: Math.round(bankGold), oreRooms, lostRoom: lost, ...(lost !== undefined && lastHit ? { fell: lastHit, fellBy: lastBy } : {}) });
      }, left ? 0 : reduced() ? 300 : 1700);
      if (!left) setTimeout(() => { over.hidden = false; over.innerHTML = `<div class="hr-fall"><h2>${EN ? `You held for ${clock(t)}` : lost !== undefined ? `Lost in room ${lost}` : 'You have fallen'}</h2></div>`; }, reduced() ? 0 : 650); // v58: first the hero is seen to fall
    }

    // ---------- loop ----------
    let last = performance.now(); const bootAt = last, pace = { n: 0, ms: 0, slow: 0, stall: 0 };
    const step = (now: number) => {
      if (!root.isConnected) return;
      const gap = now - last; let dt = Math.min(0.05, gap / 1000); last = now;
      // The run waits behind the hall's picture until the 3D room stands: the flat room is only for a phone without 3D, so it
      // must never show first. Past 3 s a line says what is going on; 25 s is a dead connection.
      if (!r3Done && now - bootAt < 25000) { if (now - bootAt > 3000) root.querySelector('.hr-cover')?.classList.add('slow'); draw(); ctx.fillStyle = '#0b0d14'; ctx.fillRect(0, 0, W, H); last = now; requestAnimationFrame(step); return; }
      { const cov = root.querySelector<HTMLElement>('.hr-cover'); if (cov && !cov.classList.contains('off')) { cov.classList.add('off'); setTimeout(() => cov.remove(), 500); } } // p10 r7: the tunnel cover lifts once the room is drawn
      if (stopT > 0) { stopT -= dt; dt = 0; }
      else if (slowT > 0) { slowT -= dt; dt *= 0.32; } // v35: a guardian's fall plays slowly
      else if (pendingOffer > 0 && !ended && !paused && !(roomOpen && clearT < 0.6 && fade <= 0)) /* v130: the cleared room has its beat first */ { pendingOffer--; offer(); }
      const frozen = (globalThis as { __run?: { freeze?: boolean } }).__run?.freeze === true;
      frameDt = ended || paused || frozen ? 0 : dt; snd.muffled(paused && !ended);
      if (!paused && !ended && !frozen && !document.hidden && gap < 1000) { pace.n++; pace.ms += gap; if (gap > 34) pace.slow++; if (gap > 100) pace.stall++; } // v75: how the fight really ran on this device
      if (!paused && !ended && dt > 0 && !frozen) update(dt);
      if (!paused || !(still++ % 4)) draw(); // under a menu the hall is drawn at a quarter of the rate, so the reels run smoothly
      requestAnimationFrame(step);
    };

    function update(dt: number) {
      t += dt;
      // movement
      let mx = jdx, my = jdy;
      if (keys.has('a') || keys.has('arrowleft')) mx -= 1; if (keys.has('d') || keys.has('arrowright')) mx += 1;
      if (keys.has('w') || keys.has('arrowup')) my -= 1; if (keys.has('s') || keys.has('arrowdown')) my += 1;
      const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
      if (ml > 0.1) { P.mx = mx; P.my = my; }
      P.slowT = Math.max(0, P.slowT - dt); const sp = st.speed() * (P.slowT > 0 ? 0.6 : 1);
      // v16: the hero speeds up and slows down along a short exponential curve (about 0.14 s to full speed, 0.1 s to a
      // stop) instead of jumping to full speed, and the velocity left after walls and cover is what carries on.
      const acc = 1 - Math.exp(-dt * (ml > 0.1 ? 16 : 22)), x0 = P.x, y0 = P.y;
      P.vx += (mx * sp - P.vx) * acc; P.vy += (my * sp - P.vy) * acc;
      const xLo = (bridgeHalf ? WW / 2 - bridgeHalf + 30 : 60), xHi = (bridgeHalf ? WW / 2 + bridgeHalf - 30 : WW - 60);
      P.x = clamp(P.x + P.vx * dt, xLo, xHi); P.y = clamp(P.y + P.vy * dt, !(roomOpen && Math.abs(P.x - WW / 2) < 75) ? ROOM_TOP + 14 : 40, WH - 60);
      const bx = P.x, by = P.y; let ex = 0, ey = 0; pushOut(P, P.r);
      // v116.2: on the way to the open door cover is walked round, also when the stick points straight at it. One side is chosen and kept; in a fight cover holds as before
      if (roomOpen && Math.hypot(P.x - bx, P.y - by) > .01) { const nx = P.x - bx, ny = P.y - by, nl = Math.hypot(nx, ny), v = Math.hypot(mx, my), on = v > .1 ? -(mx * nx + my * ny) / (v * nl) : 0;
        if (on > .5) { const turn = (mx * ny - my * nx) / (v * nl); if (t - slipT > .4) slip = Math.abs(turn) > .08 ? Math.sign(turn) : Math.sign((WW / 2 - P.x) * ny) || 1;
          // as much as is missing to nine tenths of a walk along the cover; it stays out of the speed that is carried on, or it would add up from frame to frame
          slipT = t; const go = Math.max(0, .9 - slip * turn) * slip * v * sp * dt / nl, x1 = P.x, y1 = P.y; P.x += ny * go; P.y -= nx * go; pushOut(P, P.r); ex = P.x - x1; ey = P.y - y1; } }
      P.x = clamp(P.x, Math.max(40, xLo - 2), Math.min(WW - 40, xHi + 2)); P.y = clamp(P.y, 40, WH - 40);
      if (dt > 0) { P.vx = (P.x - ex - x0) / dt; P.vy = (P.y - ey - y0) / dt; }
      const wasPh = P.ph, gsp = Math.hypot(P.vx, P.vy); P.moving = ml > 0.1; P.pace = Math.min(1, gsp / Math.max(1, sp));
      if (gsp > 20) { P.ph += dt * gsp / 34; if (P.vx < -12) P.flip = -1; else if (P.vx > 12) P.flip = 1;
        // Footfall dust for the painted hero; the 3D hero reports its own footfalls from the run clip (see drawHero).
        if (!r3 && Math.floor(wasPh / Math.PI) !== Math.floor(P.ph / Math.PI)) puff(P.x - P.vx / gsp * 14, P.y + 24, -P.vx / gsp, -P.vy / gsp); }
      P.lunge = Math.max(0, P.lunge - dt);
      const lead = P.moving ? 70 : 0; // A room smaller than the screen sits centred across and bottom-aligned, leaving the top for the HUD.
      const camT = (p0: number, view: number, world: number, bottom = false) => world <= view ? (bottom ? world - view : (world - view) / 2) : clamp(p0 - view / 2, bottom ? -150 : 0, world - view);
      // During the guardian's entrance a room taller than the view pans up to frame it, then follows the hero again.
      const intro = introT > 0 && (WH > H || r3 !== null) && !reduced() ? enemies.find(e => (e.d.boss || e.d.mini) && !e.dead) : undefined;
      if (r3) { r3.frame(intro ? intro.y + 120 : P.y + P.my * lead, dt, camSnap, vbox); camSnap = false; cam.x = vbox.x; cam.y = vbox.y; VW = vbox.w; VH = vbox.h; }
      else { cam.x += (camT(P.x + P.mx * lead, W, WW) - cam.x) * Math.min(1, dt * 6); cam.y += (camT(intro ? intro.y + H * 0.1 : P.y + P.my * lead, H, WH, true) - cam.y) * Math.min(1, dt * (intro ? 4 : 6)); }
      P.inv -= dt; P.spT -= dt; P.buffT -= dt; P.shieldT -= dt;
      if (P.buffT <= 0) P.buffK = '';
      if (v('regen')) P.hp = Math.min(P.max, P.hp + P.max * v('regen') * dt);
      if (P.hotT > 0) { P.hp = Math.min(P.max, P.hp + P.hot * Math.min(dt, P.hotT) / P.hotL); P.hotT -= dt; }
      if (h.sp.passive.startsWith('+1 health')) P.hp = Math.min(P.max, P.hp + dt);

      // spawning
      delveTick(dt);
      packT -= dt; if (t > 20 && packT < -12 - rnd() * 10) { packT = 3; packA = rnd() * Math.PI * 2; }
      surgeT -= dt;
      const eDmg = (TW.hitAll ?? 1) * (1 + vt() / 90) * depthDmg * (EN ? rage.dmg : 1) * (o.tutorial ? 0.4 : 1); eDmgCur = eDmg;

      // auto-attack by trade
      P.atkT -= dt * st.aspd();
      const A = P.atk * st.dmg();
      // In the delve, shooters aim at the nearest foe they can see past the cover; melee takes the nearest.
      let tgt = nearest(P.x, P.y, 2000);
      if (tgt && !MELEE.has(h.cls) && !los(P.x, P.y - 34, tgt.x, tgt.y)) {
        let bd = 1e12; for (const e of enemies) { if (e.dead) continue; const dd = dist2(e, P); if (dd < bd && los(P.x, P.y - 34, e.x, e.y)) { bd = dd; tgt = e; } } }
      // v16: with no foe left, the hero works on the crystals of a crystal cave.
      const crys = !tgt ? nearestCrystal() : null;
      // v16: an attack is a swing with a strike frame. The clip starts now; the hit or the shot leaves at the clip's
      // strike moment (measured from the model, about 0.1-0.3 s in), from the weapon hand. Moving cancels a swing
      // that has not struck yet (as in the genre), and the next one starts as soon as the hero stands still again.
      if (pend) {
        if (P.moving) { pend = null; P.atkT = Math.min(P.atkT, 0.1); }
        else { pend.t -= dt; if (pend.t <= 0) { const p0 = pend; pend = null; release(p0, A); } }
      }
      // Melee heroes only swing when a foe is within reach (or the shockwave's); shooters fire at any foe in sight.
      else if (P.atkT <= 0 && (tgt || crys) && !P.moving && !(MELEE.has(h.cls) && Math.sqrt(dist2((tgt ?? crys)!, P)) > (h.cls === 'smith' ? 125 : 145) * MREACH * st.area() + (tgt ? tgt.d.r : 30) + (leaps() && tgt ? 170 : 30))) {
        const aim = tgt ?? crys!, a0 = Math.atan2(aim.y - P.y, aim.x - P.x);
        P.face = a0; atkFlag = true; P.atkT = ATK_GAP[h.cls] ?? 0.8;
        pend = { t: reduced() ? 0.06 : Math.min(0.3, r3?.heroStrike ?? rig?.strikeAt ?? 0.12), a0, tgt, crys, reps: P.buffK === 'dmg' && h.sp.v === 2 ? 2 : 1 };
      }
      // orbiting motes (oracle) and orbit shards
      const motes: { x: number; y: number; dmg: number }[] = [];
      const nm = (h.cls === 'oracle' ? 2 + st.proj() : 0), ns = Math.round(v('shards'));
      // v16: the motes hit a little softer (0.55) now that the oracle's staff also casts bolts.
      for (let i = 0; i < nm; i++) { const a = t * 3 + i * Math.PI * 2 / nm; motes.push({ x: P.x + Math.cos(a) * 95 * st.area(), y: P.y + Math.sin(a) * 95 * st.area(), dmg: A * 0.55 }); }
      for (let i = 0; i < ns; i++) { const a = -t * 2.4 + i * Math.PI * 2 / ns; motes.push({ x: P.x + Math.cos(a) * 140, y: P.y + Math.sin(a) * 140, dmg: P.atk * 0.4 * st.dmg() }); }
      for (const m of motes) for (const e of enemies) if (!e.dead && e.hitCd <= 0 && dist2(e, m) < (e.d.r + 16) ** 2) { e.hitCd = 0.45; hit(e, m.dmg, { el: LV.ice ? 'ice' : undefined }); if (LV.ice && !e.dead) LV.onIce(e);
        if (h.cls === 'oracle' && leaps()) { const seen = new Set([e]); let from = e; for (let i = 0; i < leaps(); i++) { const nx = nearest(from.x, from.y, 220, seen); if (!nx) break; seen.add(nx); LV.onLeap(from.x, from.y, nx.x, nx.y); hit(nx, m.dmg * 0.6, { noProc: true }); from = nx; } } }
      (P as unknown as { motes: typeof motes }).motes = motes;
      // timed powers
      if (P.buffK === 'trail') { P.emberT -= dt; if (P.emberT <= 0) { P.emberT = 0.3; zones.push({ x: P.x + (rnd() - 0.5) * 10, y: P.y + 18, r: h.sp.kind === 'zone' && tier >= 2 ? 50 : 40, dps: P.atk * h.sp.v * st.spMul(), t: 2.5, t0: 2.5, fire: true }); } }

      // a harpoon reels its catch in; stitched foes share a wound
      for (const e of enemies) { if ((e.link ?? 0) > 0) e.link! -= dt; if ((e.drag ?? 0) > 0 && !e.dead) { e.drag! -= dt; const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1; if (d > 95) { const q = Math.min(d - 95, 900 * dt); e.x += dx / d * q; e.y += dy / d * q; } if (fxs.length < 150) fxs.push({ kind: 'beam', x: P.x, y: P.y, h: 44, x2: e.x, y2: e.y, h2: 40, r: 0, t: 0, life: 0.05, col: hids }); } }
      if (enemies.some(e => (e.link ?? 0) > 0) && (threadT -= dt) <= 0) { threadT = 0.12; const on = enemies.filter(e => !e.dead && (e.link ?? 0) > 0); for (let i = 1; i < on.length && fxs.length < 150; i++) fxs.push({ kind: 'beam', x: on[i - 1].x, y: on[i - 1].y, h: 44, x2: on[i].x, y2: on[i].y, h2: 44, r: 0, t: 0, life: 0.16, col: hids }); }
      // allies from superpowers
      { const fight = introT <= 0 && !ended && enemies.some(e => !e.dead); pfx.tick(dt); AR.tick(dt, fight); LV.tick(dt, fight); }
      const dtF = dt * LV.foeTime(); // v54, Slow time: foes and what they throw run on this clock
      if (shieldEnds && P.shieldT <= 0 && P.shieldHits <= 0) { shieldEnds = false; const A2 = P.atk * st.spMul() * 2.5, R2 = 190 * st.area(); pfx.wall(P, 'ice', R2, 90, lookOf(h.hid, h.sp.kind).hue, 0.6); for (const e of [...enemies]) if (!e.dead && dist2(e, P) < R2 * R2) hit(e, A2, { kb: 30, col: hids }); shakeIt(5); }
      for (const al of allies) {
        al.t -= dt; al.a += dt * 2; al.cd -= dt; al.age += dt; al.since += dt;
        // It runs at the nearest foe, bites, and comes back to its hero's side when nothing is left.
        const ground = al.kind === 'wolf' || al.kind === 'drone', reach = al.kind === 'drone' ? 260 : 34; const e = nearest(al.x, al.y, 640);
        const ox = P.x + Math.cos(al.a * 0.6) * 78, oy = P.y + 10 + Math.sin(al.a * 0.6) * 70, gx = e ? e.x : ox, gy = e ? e.y : oy, dx = gx - al.x, dy = gy - al.y, d = Math.hypot(dx, dy) || 1, stop = e ? e.d.r + reach : 14;
        if (e || d > 30) { al.fx += (dx / d - al.fx) * Math.min(1, dt * 9); al.fy += (dy / d - al.fy) * Math.min(1, dt * 9); }
        if (d > stop) { const v0 = Math.min(ground ? 430 : 360, d * 5); al.x += dx / d * v0 * dt; al.y += dy / d * v0 * dt; al.ph += dt * v0 / 30; al.go = Math.min(1, v0 / 200); if (ground) pushOut(al, 14); } else al.go = 0;
        if (al.cd <= 0 && e && d < stop + 14) { al.cd = al.kind === 'wolf' ? 0.5 : 1; al.since = 0; if (al.kind === 'drone') { if (fxs.length < 160) fxs.push({ kind: 'beam', x: al.x, y: al.y, h: 40, x2: e.x, y2: e.y, h2: 46, r: 0, t: 0, life: 0.18, col: hids }); } else addFx(e.x, e.y, 26, hids, 0.2, true); hit(e, al.dmg, { fromX: al.x, fromY: al.y, col: hids, kb: 4 }); }
        if (al.kind === 'drone') for (const q of drops) if (dist2(q, P) < 600 * 600) q.t = -1;
      }
      for (let i = allies.length - 1; i >= 0; i--) if (allies[i].t <= 0) allies.splice(i, 1);
      // zones
      // v18: foes that stand still (a wind-up, a stun) are pushed apart too, half the overlap each, once per frame.
      for (let i = 0; i < enemies.length; i++) { const a = enemies[i]; if (a.dead || a.d.fly) continue;
        for (let j = i + 1; j < enemies.length; j++) { const b = enemies[j]; if (b.dead || b.d.fly) continue;
          const sx = a.x - b.x, sy = a.y - b.y, sd = Math.hypot(sx, sy * 0.6), sm = (a.d.r + b.d.r) * 1.6; if (sd >= sm || sd < 0.01) continue;
          const k = (sm - sd) * 0.5 / sd, fa = a.d.boss || a.d.mini ? 0 : 1, fb = b.d.boss || b.d.mini ? 0 : 1;
          a.x += sx * k * fa * (fb ? 1 : 2); a.y += sy * k * fa * (fb ? 1 : 2); b.x -= sx * k * fb * (fa ? 1 : 2); b.y -= sy * k * fb * (fa ? 1 : 2);
          // keep both inside the room; a foe the wall stops leaves its share to the other
          const yMin = ROOM_TOP + (WIDE.matches ? 140 : 50), xLo = bridgeHalf ? WW / 2 - bridgeHalf + 20 : 56, xHi = bridgeHalf ? WW / 2 + bridgeHalf - 20 : WW - 56;
          for (const [e1, e2] of [[a, b], [b, a]] as const) { const cx = clamp(e1.x, xLo, xHi), cy = clamp(e1.y, yMin, WH - 50); if (!(e2.d.boss || e2.d.mini)) { e2.x -= cx - e1.x; e2.y -= cy - e1.y; } e1.x = cx; e1.y = cy; } } }
      for (const z of zones) { z.t -= dt; if (z.on) { z.x = P.x; z.y = P.y; } if (z.dps) for (const e of enemies) if (!e.dead && dist2(e, z) < (z.r + e.d.r) ** 2) { e.hp -= z.dps * dt * (h.sp.passive.startsWith('Burn') ? 1.2 : 1); if (z.slow) e.slow = Math.max(e.slow, 0.2); if (e.hp <= 0) kill(e); } }
      for (let i = zones.length - 1; i >= 0; i--) if (zones[i].t <= 0) {
        const z = zones[i]; zones.splice(i, 1);
        if (z.boom) { for (const e of enemies) if (!e.dead && (e.x - z.x) ** 2 + (e.y - z.y) ** 2 < 100 * 100) hit(e, z.boom); addFx(z.x, z.y, 100, z.col ?? '#ff9a3c', 0.35, true); sparks(z.x, z.y, z.col ?? '#ff9a3c', 6); }
      }

      // What is on its way to a spot: falling rock, a ball of acid, a sting, a bell, crystal breaking up through the floor, a body coming up under it.
      for (let i = haz.length - 1; i >= 0; i--) {
        const z = haz[i]; z.t -= dtF; if (z.t > 0) continue; haz.splice(i, 1);
        if (dist2(z, P) < (z.r + P.r * 0.35) ** 2 && z.dmg > 0) hurt(z.dmg, undefined, 'Something fell on you. Move when a shadow gathers under your feet.');
        if (z.k === 'glob' || z.k === 'sting' || z.k === 'bell' || z.k === 'net') { ffx.arrive(z); if (z.k === 'net') spill('web', z.x, z.y, z.r, 3.2, 0); if (z.k === 'glob') spill('acid', z.x, z.y, z.r * 1.05, 2.2, z.dmg * 0.16); if (z.k === 'bell') shakeIt(2); continue; }
        if (z.k !== 'blast' && in3d()) gfx.crag(z.x, z.y, z.r, (z.x * 7 + z.y * 3) % 6.28);
        else if (z.k !== 'blast' && fxs.length < 170) fxs.push({ kind: 'crag', x: z.x, y: z.y, r: z.r, a: (z.x * 7 + z.y * 3) % 6.28, t: 0, life: z.k === 'crag' ? 0.75 : 0.55, col: '#a86bff' });
        addFx(z.x, z.y, z.r * 1.15, hex6(guardHue(gd())), 0.3, true); sparks(z.x, z.y, hex6(guardHue(gd())), 3, 110); snd.slam(z.x, z.k === 'fall' ? 0.8 : 0.55); if (z.k === 'fall') shakeIt(2);
      }

      // v133: the engine knight's gears run about the hall and come back off its walls and pillars.
      for (let i = saws.length - 1; i >= 0; i--) { const z = saws[i]; z.t -= dtF; if (z.t <= 0) { saws.splice(i, 1); continue; } z.x += z.vx * dtF; z.y += z.vy * dtF; z.turn += (z.vx < 0 ? 1 : -1) * 11 * dtF; let hitW = false;
        if ((z.x < 60 && z.vx < 0) || (z.x > WW - 60 && z.vx > 0)) { z.vx = -z.vx; hitW = true; } if ((z.y < ROOM_TOP + 40 && z.vy < 0) || (z.y > WH - 56 && z.vy > 0)) { z.vy = -z.vy; hitW = true; }
        for (const q of props) if (q.block) { const nx = z.x - q.x, ny = z.y - q.y, l = Math.hypot(nx, ny) || 1, s = (z.vx * nx + z.vy * ny) / l; if (l < q.r * 0.85 + z.r * 0.7 && s < 0) { z.vx -= 2 * s * nx / l; z.vy -= 2 * s * ny / l; hitW = true; } }
        if (hitW) ffx.clank(z.x, z.y); z.cut = Math.max(0, (z.cut ?? 0) - dtF); if (z.t > 0.3 && z.t < 4.75 && !z.cut && dist2(z, P) < (z.r * 0.8 + P.r) ** 2) { z.cut = 0.9; hurt(z.dmg, undefined, 'A running gear cut you. Watch which wall it comes back from.'); } }
      // v124: ground that goes on harming. It bites twice a second and gives no moment of safety after the bite; a web only holds the feet.
      ffx.tick(dt); burnT -= dt;
      for (let i = spills.length - 1; i >= 0; i--) {
        const z = spills[i]; z.t -= dtF; if (z.t <= 0) { spills.splice(i, 1); continue; } if (z.t < 0.4 || z.t0 - z.t < 0.15 || dist2(z, P) > (z.r + P.r * 0.2) ** 2) continue;
        if (z.k === 'web') P.slowT = Math.max(P.slowT, 0.15); else if (burnT <= 0 && P.inv <= 0 && !guarded()) { burnT = 0.5; hurt(z.dmg, undefined, 'The ground burned you. Walk round what glows red on the floor.', true); }
      }

      // shots
      // v16: queued follow-ups (the scout's second slash) and the footfall puffs.
      for (let i = later.length - 1; i >= 0; i--) { const l = later[i]; l.t -= dt; if (l.t <= 0) { later.splice(i, 1); l.f(); } }
      for (const f of puffs) if (f.t < f.life) { f.t += dt; f.x += f.vx! * dt; f.y += f.vy! * dt; f.vx! *= 0.9; f.vy! *= 0.9; }
      for (const q of props) if ((q.hitT ?? 0) > 0) q.hitT! -= dt;
      const splash = (s: Shot, first: Enemy | null) => { if (s.foe) { if (dist2(s, P) < s.splash! ** 2) hurt(s.dmg * 0.8); } else for (const o2 of enemies) if (o2 !== first && !o2.dead && dist2(o2, s) < s.splash! ** 2) hit(o2, s.dmg * 0.6, { noProc: true, col: s.col }); addFx(s.x, s.y, s.splash!, s.col, 0.25, true); sparks(s.x, s.y, s.col, 5, 80); snd.burst(s.x, s.kind === 'flask'); };
      for (const s of shots) {
        if (law === 'verge' && s.foe && !s.land && s.life > 2.8) { const sp = Math.hypot(s.vx, s.vy), a = Math.atan2(s.vy, s.vx), w = Math.atan2(P.y - s.y, P.x - s.x) - a, b = a + clamp(Math.atan2(Math.sin(w), Math.cos(w)), -0.6 * dt, 0.6 * dt); s.vx = Math.cos(b) * sp; s.vy = Math.sin(b) * sp; } // the Hollow law
        { const d1 = s.foe ? dtF : dt; s.x += s.vx * d1; s.y += s.vy * d1; s.life -= d1; }
        if (s.bounce && !s.foe && s.life > 0) { if (s.x < 44) { s.x = 44; reflect(s, 1, 0); } else if (s.x > WW - 44) { s.x = WW - 44; reflect(s, -1, 0); } else if (s.y < ROOM_TOP + 6) { s.y = ROOM_TOP + 6; reflect(s, 0, 1); } else if (s.y > WH - 44) { s.y = WH - 44; reflect(s, 0, -1); } }
        // The flask flies in an arc and bursts where it lands; other shots ease down to chest height of the foes.
        if (s.kind === 'flask' && s.life0) { const k = Math.min(1, 1 - s.life / s.life0); s.h = s.h0! * (1 - k) + 18 * k + Math.sin(Math.PI * k) * 70; if (s.life <= 0 && s.land) { s.land = false; splash(s, null); } }
        else if (s.h !== undefined && s.h0 !== undefined) s.h += (46 - s.h) * Math.min(1, dt * 4);
        // In the delve, pillars and cover blocks stop shots from both sides; a crystal in a crystal cave takes the hit.
        if (props.length) { let blocked: Prop | null = null; for (const q of props) if (q.block && dist2(s, q) < (q.r * 0.85) ** 2) { blocked = q; break; }
          if (blocked && s.foe) ffx.burst(s);
          if (blocked && s.bounce && !s.foe) { if (blocked.hp) crystalHit(blocked, s.dmg); const l = Math.sqrt(dist2(s, blocked)) || 1, nx = (s.x - blocked.x) / l, ny = (s.y - blocked.y) / l; s.x = blocked.x + nx * blocked.r * 0.87; s.y = blocked.y + ny * blocked.r * 0.87; reflect(s, nx, ny); }
          else if (blocked) { s.life = 0; if (!s.foe && blocked.hp) crystalHit(blocked, s.dmg); else if (fxs.length < 140) fxs.push({ kind: 'dust', x: s.x, y: s.y, r: 8, t: 0, life: 0.3, col: '#8c93a3', vx: -s.vx * 0.1, vy: -s.vy * 0.1 }); if (s.land) { s.land = false; splash(s, null); } continue; } }
        if (s.foe) { if (dist2(s, P) < (P.r + s.r) ** 2) { if (s.fs) ffx.burst(s); const had = P.hp; shotFrom = Math.atan2(-s.vy, -s.vx); hurt(s.dmg); shotFrom = undefined; if (law === 'salt' && P.hp < had) P.slowT = Math.max(P.slowT, 0.9); if (s.land) { s.land = false; addFx(s.x, s.y, s.splash!, s.col, 0.25, true); } if (!s.pierce) s.life = 0; s.near = false; } else { const q = dist2(s, P), R = P.r + s.r + 26; if (q < R * R) s.near = true; else if (s.near) { s.near = false; closeCall(); } } continue; }
        for (const e of enemies) {
          if (e.dead || s.hit!.has(e) || dist2(s, e) > (s.r + e.d.r) ** 2) continue;
          s.hit!.add(e); hit(e, s.dmg, { fromX: s.x - s.vx * 0.05, fromY: s.y - s.vy * 0.05, col: s.col, el: s.ice ? 'ice' : undefined }); if (s.ice && !e.dead) LV.onIce(e);
          if (s.pow === 'harpoon' && !e.dead && !e.d.boss && !e.d.mini) { e.drag = 0.45; e.stun = Math.max(e.stun, 0.8); }
          // A small flash where it lands, in the weapon's colour.
          if (fxs.length < 150) addFx(s.x, s.y, 22, s.col, 0.14, true);
          if (s.splash) { s.land = false; splash(s, e); }
          if (s.chain && s.chain > 0) { const n = nearest(e.x, e.y, 220, s.hit); if (n) { const a = Math.atan2(n.y - e.y, n.x - e.x), sp = Math.hypot(s.vx, s.vy); LV.onLeap(e.x, e.y, n.x, n.y); s.x = e.x; s.y = e.y; s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp; s.chain--; s.life = 0.5; s.life0 = 0.5; s.land = false; break; } }
          if ((s.pierce ?? 0) > 0) { s.pierce!--; if (s.fade) s.dmg *= s.fade; continue; }
          s.life = 0; break;
        }
      }
      for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; if (s.life <= 0 || !s.bounce && (s.x < cam.x - 80 || s.x > cam.x + VW + 80 || s.y < cam.y - 80 || s.y > cam.y + VH + 80)) shots.splice(i, 1); }

      // enemies
      let turns = 0, alive = 0; for (const e of enemies) if (!e.dead) { alive++; if (e.intent && !e.g) turns++; } const maxTurns = turnsFor(alive);
      RM.hvx = P.vx; RM.hvy = P.vy; RM.w = WW; RM.top = ROOM_TOP + (WIDE.matches ? 140 : 50); RM.bottom = WH - 50; RM.mates = enemies; RM.see = true;
      for (const e of enemies) {
        const dt = dtF; if (e.dead) continue;
        e.t += dt; e.hitCd -= dt; if (e.emerge) e.emerge = Math.max(0, e.emerge - dt); e.hitFlash = Math.max(0, (e.hitFlash ?? 0) - dt); if (e.kbT) e.kbT = Math.max(0, e.kbT - dt);
        if (e.poisonT > 0) { e.poisonT -= dt; e.hp -= e.poison * (!e.g && FAMILY[e.k] === 'venom' ? WEAK : 1) * dt; if (e.hp <= 0) { kill(e); continue; } }
        if ((e.burnT ?? 0) > 0) { e.burnT! -= dt; e.hp -= (e.burn ?? 0) * (!e.g && FAMILY[e.k] === 'fire' ? WEAK : 1) * dt; if (e.hp <= 0) { kill(e); continue; } }
        if ((e.chill ?? 0) > 0) e.chill! -= dt;
        if ((e.hold ?? 0) > 0) { e.hold! -= dt; continue; }
        if (e.stun > 0) { e.stun -= dt; if (!e.g) e.air = 0; continue; }
        const slowK = e.slow > 0 ? 0.4 : 1; e.slow -= dt;
        const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1;
        if (e.echo !== undefined) { // v133: a glass double of the Abbot: it throws once, together with him, and breaks
          e.echo -= dt; e.intentT = Math.max(0, e.echo); e.look = true; if (e.echo > e.tellD! * 0.4) { e.vx = dx / d; e.vy = dy / d; }
          if (e.echo <= 0) { const a = Math.atan2(e.vy!, e.vx!); for (let i = -1; i < 2; i++) foeShot(e.x, e.y, a + i * 0.26, 220, e.d.dmg * eDmg * 0.5, 11); kill(e); } continue; }
        let spd = e.d.spd * (TW.foeSpd ?? 1) * slowK * (EN ? rage.spd : 1 + Math.min(0.6, vt() / 600));
        let ux = dx / d, uy = dy / d, still = false; e.look = false; e.run = 0;
        const see = !(RANGED.has(e.k) || e.k === 'geode') || los(e.x, e.y, P.x, P.y - 20);
        if (!e.g) { // its own way of running (foeai.ts)
          if ((e.awayT ?? 0) > 0) e.awayT! -= dt; if ((e.dodgeT ?? 0) > 0) e.dodgeT! -= dt; e.dodgeCd = Math.max(0, (e.dodgeCd ?? 0) - dt);
          if (o.depth > 1 && !e.dodgeCd && !(e.rec! > 0)) for (const s of shots) if (!s.foe && dodge(e, s.x, s.y, s.vx, s.vy, rnd())) break;
          RM.px = P.x; RM.py = P.y; RM.see = see; think(e, RM, ST); if (e === thief) flee(e, ST); ux = ST.x; uy = ST.y; spd = e.dodgeT! > 0 ? 380 * slowK : spd * ST.k;
        }
        // v16: tell, strike, recover (see FOE_ATK).
        const FA = e.g || e === thief ? undefined : FOE_ATK[e.k]; if (e === thief) { e.touch = t + 1; e.fuse = 0; }
        if (FA) {
          e.atkCd = (e.atkCd ?? 0.6 + rnd() * 1.4) - dt;
          if ((e.spit ?? 0) > 0) e.spit! -= dt;
          if (e.air) { // v124, a brute's jump: it comes down where the hero stood
            e.air = Math.max(0, e.air - dt); const k = 1 - e.air / 0.5; e.x = e.sx! + (e.tx! - e.sx!) * k; e.y = e.sy! + (e.ty! - e.sy!) * k; spd = 0; e.touch = t + 0.2;
            if (!e.air) { const hit = Math.hypot(P.x - e.x, P.y - e.y) < FA.r! + P.r * 0.4; if (hit) hurt(e.d.dmg * eDmg, e); ffx.land(e, FA.r!, hit); e.lastAct = 'slam'; e.since = 0; e.rec = FA.rec; e.awayT = FA.rec + backOf(e.k); if (d < 600) shakeIt(4); }
          } else if ((e.chargeT ?? 0) > 0) {
            // The strike of a lunge or a charge: a fast run along the locked line; it hurts once on contact.
            e.chargeT! -= dt; ux = e.vx!; uy = e.vy!; spd = FA.spd ?? FA.len! / 0.24;
            if (!e.struck && d < P.r + e.d.r + 10) { e.struck = true; const open = P.inv <= 0 && !guarded(); hurt(e.d.dmg * eDmg * (FA.type === 'charge' ? 1.2 : 1), e); if (e.k === 'shield' && open) { P.x = clamp(P.x + ux * 26, 40, WW - 40); P.y = clamp(P.y + uy * 26, ROOM_TOP + 10, WH - 40); } ffx.land(e, 0, true); }
            if (d < P.r + e.d.r + 48) e.near = true;
            if (e.k === 'imp' && (e.spit ?? 0) <= 0 && e.chargeT! < 0.12) { e.spit = 0.3; spill('fire', e.x, e.y + 8, 32, 2, e.d.dmg * eDmg * 0.16); }
            if (e.chargeT! <= 0) { if (FA.type === 'dive') { if (d < FA.r! + P.r * 0.4) hurt(e.d.dmg * eDmg, e); shakeIt(3); } if (!e.struck || FA.type === 'dive') ffx.land(e, FA.r ?? 0, false); if (e.k === 'spider') spill('web', e.x, e.y + 8, 50, 3, 0); if (e.near && !e.struck) closeCall(); e.near = false; e.rec = FA.rec; e.awayT = FA.rec + backOf(e.k); }
          } else if ((e.rec ?? 0) > 0) { e.rec! -= dt; spd = 0; }
          else if (e.intent) {
            e.intentT! -= dt; spd = 0;
            // An aimed line follows the hero for the first 60% of the tell, then holds still: step aside to dodge.
            if ((FA.type === 'lob' || FA.type === 'shot' || FA.type === 'spread' || FA.type === 'triple') && e.intentT! > e.tellD! * 0.4) { e.vx = dx / d; e.vy = dy / d; }
            if (FA.type === 'dive' && e.intentT! > e.tellD! * 0.35) { e.tx = clamp(P.x, 80, WW - 80); e.ty = clamp(P.y, ROOM_TOP + 60, WH - 70); e.vx = e.tx - e.x || 0.01; e.vy = e.ty - e.y; }
            if (FA.type === 'leap' && e.intentT! > e.tellD! * 0.3) { const q = Math.min(1, 260 / d); e.tx = clamp(e.x + dx * q, 80, WW - 80); e.ty = clamp(e.y + dy * q, ROOM_TOP + 60, WH - 70); e.vx = dx / d; e.vy = dy / d; }
            if (e.intentT! <= 0) {
              const a = Math.atan2(e.vy!, e.vx!), dmg = e.d.dmg * eDmg;
              e.intent = undefined; e.atkCd = FA.cd * (0.85 + rnd() * 0.3); e.rec = FA.rec; e.awayT = FA.rec + backOf(e.k); turns--; { const l = Math.hypot(e.vx!, e.vy!) || 1; e.vx! /= l; e.vy! /= l; } ffx.strike(e, FA.r);
              if (FA.type === 'lunge' || FA.type === 'charge') { e.chargeT = FA.len! / (FA.spd ?? FA.len! / 0.24); e.struck = false; e.rec = 0; }
              else if (FA.type === 'lob') { haz.push({ x: clamp(P.x + P.vx * 0.15, 70, WW - 70), y: clamp(P.y + P.vy * 0.15, ROOM_TOP + 40, WH - 60), r: FA.r!, t: 0.8, t0: 0.8, dmg, k: 'glob', sx: e.x, sy: e.y, sh: 40, seed: rnd() }); e.spit = 0.16; }
              else if (FA.type === 'leap') { e.air = 0.5; e.sx = e.x; e.sy = e.y; e.rec = 0; }
              else if (FA.type === 'triple') { for (let i = 0; i < 3; i++) foeShot(e.x - Math.cos(a) * i * 40, e.y - Math.sin(a) * i * 40, a, 255, dmg, 8, 'bolt'); e.spit = 0.16; }
              else if (FA.type === 'mortar' || FA.type === 'chant') {
                const spot = (k: number, wait: number) => haz.push({ x: clamp(P.x + P.vx * k, 80, WW - 80), y: clamp(P.y + P.vy * k, ROOM_TOP + 60, WH - 70), r: 58, t: wait, t0: wait, dmg, k: FA.type === 'chant' ? 'bell' : 'sting', sx: e.x, sy: e.y + e.d.r, seed: rnd() });
                spot(0, FA.type === 'chant' ? 1 : 0.85); if (FA.type === 'mortar') spot(0.7, 1.1); e.spit = 0.16;
                if (FA.type === 'chant') for (const q of enemies) if (q !== e && !q.dead && !q.g && q.hp < q.max && dist2(q, e) < 320 * 320) { q.hp = Math.min(q.max, q.hp + q.max * 0.25); addFx(q.x, q.y, q.d.r * 1.6, '#7dffb0', 0.5, true); sparks(q.x, q.y - 14, '#7dffb0', 4, 60); }
              }
              else if (FA.type === 'dive') { const L = Math.hypot(e.tx! - e.x, e.ty! - e.y) || 1; e.vx = (e.tx! - e.x) / L; e.vy = (e.ty! - e.y) / L; e.chargeT = L / FA.spd!; e.struck = true; e.rec = 0; }
              else if (FA.type === 'spread') { for (const da of [-0.25, 0, 0.25]) foeShot(e.x, e.y, a + da, 210, dmg, 9, 'fire'); e.spit = 0.16; }
              else if (FA.type === 'burst') { const n = e.k === 'stag' ? 8 : 6; for (let i = 0; i < n; i++) foeShot(e.x, e.y, a + i * Math.PI * 2 / n, 200, dmg * 0.7, 9, SHOT_OF[e.k]); e.spit = 0.16; }
              else if (FA.type === 'slam') { snd.slam(e.x, 0.75); if (d < FA.r! + P.r * 0.5) hurt(dmg, e); }
            }
          }
          else if (e.atkCd <= 0 && d < FA.range && (see || !RANGED.has(e.k)) && !(e.emerge ?? 0) && turns < maxTurns) {
            turns++;
            snd.growl(e); e.intent = FA.type === 'lob' ? 'shot' : FA.type; e.intentT = e.tellD = FA.tell * patience(o.depth); e.tx = P.x; e.ty = P.y; e.vx = dx / d; e.vy = dy / d; spd = 0;
          }
        }
        if (e.k === 'jelly') { if (d < 70 && !e.fuse) e.fuse = 0.9; if (e.fuse) { e.fuse -= dt; spd *= 0.1; if (e.fuse <= 0) { if (d < 100) hurt(e.d.dmg * eDmg, e); ffx.blast(e, 100); snd.die(e); e.dead = true; continue; } } }
        if (e.k === 'sapper') { // the keg: a hiss, then it goes up and takes its own side with it
          if (d < 78 && !e.fuse) e.fuse = 0.85;
          if (e.fuse) { e.fuse -= dt; spd *= 0.15; if (e.fuse <= 0) { if (d < 100) hurt(e.d.dmg * eDmg, e); ffx.blast(e, 100); spill('fire', e.x, e.y + 8, 58, 2.4, e.d.dmg * eDmg * 0.16); snd.slam(e.x); shakeIt(4); for (const q of enemies) if (q !== e && !q.dead && !q.g && dist2(q, e) < 110 * 110) q.hp = Math.max(1, q.hp - q.max * 0.35); e.dead = true; continue; } }
        }
        if (e.k === 'wisp') { if (d < 70 && !e.fuse) e.fuse = 0.8; if (e.fuse) { e.fuse -= dt; spd *= 0.2; if (e.fuse <= 0) { if (d < 90) hurt(e.d.dmg * eDmg, e); ffx.blast(e, 90); snd.die(e); e.dead = true; continue; } } }
        if (e.g) {
          // A guardian follows its floor's order of attacks (foeai.ts). Each is announced first and leaves it open for a
          // moment after. At half health it roars, uses its extra attack at once, then keeps it in the order.
          const dmgBig = e.d.dmg * eDmg, dmg = dmgBig * 0.6, tellOf = (a: BossAtk) => TELL[a] * (e.d.mini ? 0.85 : 1) * patience(o.depth), top = ROOM_TOP + (WIDE.matches ? 140 : 50);
          const inRoom = (x: number, y: number): [number, number] => [clamp(x, 90, WW - 90), clamp(y, top, WH - 70)];
          const blast = (r: number) => { snd.slam(e.x, 1.2); if (in3d()) { if (!ffx.smash(e, r, gd())) gfx.slam(e, r); } else { addFx(e.x, e.y, r, hex6(guardHue(gd())), 0.45, true); addFx(e.x, e.y, r * 0.6, '#ffd9a0', 0.3, true); } sparks(e.x, e.y, '#ffb35a', 9, 170); if (d < 700) shakeIt(e.d.mini ? 5 : 8); };
          if (e.air) { // in the air: it comes down where its shadow gathers
            e.air = Math.max(0, e.air - dt); const k = 1 - e.air / 0.5; e.x = e.sx! + (e.tx! - e.sx!) * k; e.y = e.sy! + (e.ty! - e.sy!) * k; still = true; e.vx = e.tx! - e.sx! || 0.01; e.vy = e.ty! - e.sy!;
            if (!e.air) { if (Math.hypot(P.x - e.x, P.y - e.y) < 140 + P.r * 0.4) hurt(dmgBig, e); blast(150); e.lastAct = 'slam'; e.since = 0; e.rec = 0.7; if (e.enr) for (let i = 0; i < 6; i++) foeShot(e.x, e.y, i * Math.PI / 3 + e.t, 200, dmg, 11); }
          } else if (e.dig) { // under the floor: it follows, then the plates shake where it comes up
            const was = e.dig; e.dig = Math.max(0, e.dig - dt); still = true; e.emerge = 0.9 * Math.min(1, (1.9 - e.dig) / 0.4);
            if (e.dig > 0.6 && e.dig < 1.5) { const q = 1 - Math.exp(-dt * 3.2), [hx, hy] = inRoom(P.x, P.y); e.x += (hx - e.x) * q; e.y += (hy - e.y) * q; if (Math.floor(was * 9) !== Math.floor(e.dig * 9)) puff(e.x, e.y, 0, -0.4); }
            if (was > 0.6 && e.dig <= 0.6) haz.push({ x: e.x, y: e.y, r: 135, t: 0.6, t0: 0.6, dmg: dmgBig, k: 'blast' });
            if (!e.dig) { e.emerge = 0.35; e.lastAct = 'roar'; e.since = 0; e.rec = 0.75; blast(135); if (!in3d()) for (let i = 0; i < 7; i++) fxs.push({ kind: 'crag', x: e.x + Math.cos(i * 0.9) * 105, y: e.y + Math.sin(i * 0.9) * 95, r: 38, a: i, t: 0, life: 0.6, col: '#a86bff' }); for (let i = 0; i < 8; i++) foeShot(e.x, e.y, i * Math.PI / 4 + e.t, 190, dmg, 11); }
          } else if (e.chan) { // v133: an act that lasts: fire swept across the hall, a ring run round the hero, the pull of a heart
            const c = e.chan, was = e.chanT!, left = e.chanT = Math.max(0, was - dt), u = 1 - left / e.chan0!, each = (s: number) => Math.floor(was / s) !== Math.floor(left / s); still = true;
            if (c === 'bellows') { const a = e.ca! + 1.7 * u * (e.side ?? 1), off = Math.atan2(Math.sin(Math.atan2(dy, dx) - a), Math.cos(Math.atan2(dy, dx) - a)); e.vx = Math.cos(a); e.vy = Math.sin(a);
              if (u > 0.04 && u < 0.96 && d < 345 * Math.min(1, u * 8, (1 - u) * 8) /* as far as the fire is drawn */ && Math.abs(off) < 0.17 + 22 / d && !e.lit && los(e.x, e.y, P.x, P.y)) { e.lit = true; hurt(dmg, e); } /* one blow a sweep */ if (each(0.26)) { const q = 130 + rnd() * 190, fx = e.x + e.vx * q, fy = e.y + e.vy * q; if (los(e.x, e.y, fx, fy)) spill('fire', fx, fy, 40, 2, dmgBig * 0.16); snd.foe('foeFire', e.x, 1.3, 0.7); } }
            else if (c === 'coil') { const s = e.side ?? 1, R0 = Math.hypot(e.sx! - e.cx!, e.sy! - e.cy!), k0 = Math.max(0.18, Math.abs(R0 - 168) / 700 / e.chan0!), k = clamp(u / k0, 0, 1), a = e.ca! + s * 7.4 * (u < k0 ? u * u / 2 / k0 : u - k0 / 2) / (1 - k0 / 2), R = R0 + (168 - R0) * k * k * (3 - 2 * k), [nx, ny] = inRoom(e.cx! + Math.cos(a) * R, e.cy! + Math.sin(a) * R), l = Math.hypot(nx - e.x, ny - e.y); if (l > 0.01) { e.vx = (nx - e.x) / l; e.vy = (ny - e.y) / l; } e.x = nx; e.y = ny; crush(e); if (u > k0 && each(0.25)) spill('acid', e.x, e.y + e.d.r * 0.4, 38, 1.7, dmgBig * 0.16); }
            else if (c === 'beat') { e.vx = dx / d; e.vy = dy / d; const now = Math.floor(u * 4), q = u * 4 - now; if (now !== Math.floor((1 - was / e.chan0!) * 4) && left > 0) ffx.throb(e, false); if (now > 0 && q < 0.42 && d > P.r + e.d.r + 14) { const by = Math.min(310 * dt, d - (P.r + e.d.r + 14)); P.x = clamp(P.x - dx / d * by, 40, WW - 40); P.y = clamp(P.y - dy / d * by, ROOM_TOP + 20, WH - 40); pushOut(P, P.r); } }
            if (left <= 0) { e.chan = undefined; e.lit = undefined; e.rec = 0.75; e.since = 0;
              if (c === 'coil') { e.touch = Math.max(e.touch ?? 0, t + 0.5); e.rec = 0; e.intent = 'charge'; e.intentT = e.tellD = 0.5; e.legs = 0; e.vx = dx / d; e.vy = dy / d; snd.growl(e); } // the ring is shut: now through the middle of it
              if (c === 'beat') { if (d < 160 + P.r * 0.4) hurt(dmgBig, e); blast(165); ffx.throb(e, true); } }
          } else if (e.spin) { // turning on the spot, throwing shots in a spiral
            const was = e.spin; e.spin = Math.max(0, e.spin - dt); still = true;
            if (Math.floor(was / 0.11) !== Math.floor(e.spin / 0.11)) { e.spinA = (e.spinA ?? 0) + 0.42; for (let i = 0; i < (e.enr ? 3 : 2); i++) foeShot(e.x, e.y, e.spinA + i * Math.PI * 2 / (e.enr ? 3 : 2), 185, dmg, 11); }
            if (!e.spin) e.rec = 0.8;
          } else if ((e.chargeT ?? 0) > 0) {
            e.chargeT! -= dt; ux = e.vx!; uy = e.vy!; spd = 560; if (worldAt(gd()).body === 5) crush(e);
            const wall = ((e.x < 70 && ux < 0) || (e.x > WW - 70 && ux > 0) || (e.y > WH - 62 && uy > 0) || (e.y < top + 12 && uy < 0));
            if (wall && e.chargeT! > 0) { e.chargeT = 0; sparks(e.x, e.y, '#ffb35a', 8, 150); shakeIt(6); }
            if (e.chargeT! <= 0) { if ((e.legs ?? 0) > 0) { e.legs!--; e.intent = 'bounce'; e.intentT = e.tellD = 0.45; e.vx = dx / d; e.vy = dy / d; } else e.rec = wall ? 1 : 0.6; } // a wall stuns it for longer
          } else if ((e.rec ?? 0) > 0) { e.rec! -= dt; still = true; }
          else if (e.intent) {
            const it = e.intent as BossAtk; e.intentT! -= dt; still = true; const early = e.intentT! > e.tellD! * 0.4;
            // It aims early in the wind-up, then holds its line: that is the moment to step aside.
            if (early && (it === 'leap')) [e.tx, e.ty] = inRoom(P.x, P.y);
            if (early && (it === 'bellows' || it === 'gears' || (it === 'volley' && worldAt(gd()).body > 3) || it === 'combo' || it === 'charge' || it === 'bounce' || it === 'fissure' || it === 'leap')) { e.vx = dx / d; e.vy = dy / d; }
            if (it === 'bellows') { if (e.intentT! > e.tellD! - dt * 1.5 || e.ca === undefined) e.side = rnd() < 0.5 ? 1 : -1; if (early) e.ca = Math.atan2(dy, dx); else { const a = e.ca! - 0.85 * e.side! * clamp((1 - e.intentT! / e.tellD! - 0.6) / 0.32, 0, 1); e.vx = Math.cos(a); e.vy = Math.sin(a); } } // it turns to the side the fire will start from
            if (it === 'combo' && early && d > 95) { still = false; ux = e.vx!; uy = e.vy!; spd = 210; }
            if (e.intentT! <= 0) {
              const a0 = Math.atan2(e.vy!, e.vx!); e.intent = undefined; e.rec = 0.55; e.intentT = (e.enr ? 0.62 : 1.05) * (e.d.mini ? 1.15 : 1);
              if (it === 'slam') { if (d < 135) hurt(dmgBig, e); blast(150); }
              else if (it === 'combo') { const cx = e.x + Math.cos(a0) * 75, cy = e.y + Math.sin(a0) * 75; if (Math.hypot(P.x - cx, P.y - cy) < 92 + P.r * 0.4) hurt(dmgBig * 0.45, e); fxs.push({ kind: 'slash', x: e.x, y: e.y, r: 135, a: a0, arc: 1.25, t: 0, life: 0.26, col: hex6(guardHue(gd())) }); shakeIt(3);
                if ((e.combo = (e.combo ?? 3) - 1) > 0) { e.intent = 'combo'; e.intentT = e.tellD = 0.42; e.rec = 0; } else e.rec = 0.7; }
              else if (it === 'leap') { e.air = 0.5; e.sx = e.x; e.sy = e.y; e.rec = 0; addFx(e.x, e.y, 80, '#c9bfae', 0.3, true); }
              else if (it === 'burrow') { e.dig = 1.9; e.rec = 0; addFx(e.x, e.y, 90, '#c9bfae', 0.4, true); }
              else if (it === 'spiral') { e.spin = e.enr ? 1.8 : 1.4; e.spinA = a0; e.rec = 0; gfx.spin(e, e.spin); }
              else if (it === 'bounce') { e.legs ??= 0; e.chargeT = 0.75; e.rec = 0; }
              else if (it === 'charge') { e.legs = 0; e.chargeT = 0.6; e.rec = 0; }
              else if (it === 'rain') { const n = e.enr ? 9 : 6; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, q = i % 3 === 0 ? 0 : 70 + rnd() * 190, [hx, hy] = inRoom(P.x + P.vx * 0.25 + Math.cos(a) * q, P.y + P.vy * 0.25 + Math.sin(a) * q); haz.push({ x: hx, y: hy, r: 62, t: 0.85 + i * 0.17, t0: 0.85, dmg, k: 'fall' }); } }
              else if (it === 'fissure') { for (const da of e.enr ? [-0.45, 0, 0.45] : [0]) for (let i = 0; i < 9; i++) haz.push({ x: e.x + Math.cos(a0 + da) * (70 + i * 62), y: e.y + Math.sin(a0 + da) * (70 + i * 62), r: 44, t: 0.05 + i * 0.07, t0: 0.4, dmg: dmgBig * 0.8, k: 'crag' }); shakeIt(6); }
              else if (it === 'summon') { const kid = o.depth >= 3 ? 'hound' : 'shard'; for (let i = 0; i < (e.d.mini ? 3 : 4); i++) spawn(i < 2 ? kid : 'shard', e.x + (rnd() - 0.5) * 160, e.y + (rnd() - 0.5) * 160); if (in3d()) gfx.call(e); else addFx(e.x, e.y, 130, '#b48cff', 0.5, true); }
              else if (it === 'bellows') { e.side ??= 1; e.chan = it; e.chan0 = e.chanT = e.enr ? 1.9 : 1.7; e.ca = a0; e.rec = 0; }
              else if (it === 'coil') { [e.cx, e.cy] = [clamp(P.x, 250, Math.max(250, WW - 250)), clamp(P.y, top + 160, WH - 230)]; e.sx = e.x; e.sy = e.y; e.ca = Math.atan2(e.y - e.cy, e.x - e.cx); e.side = rnd() < 0.5 ? 1 : -1; e.chan = it; e.chan0 = e.chanT = 1.9 + Math.max(0.41, Math.abs(Math.hypot(e.x - e.cx, e.y - e.cy) - 168) / 700); /* from far away it takes longer to reach the ring, so it can be seen coming */ e.rec = 0; }
              else if (it === 'beat') { e.chan = it; e.chan0 = e.chanT = 2; e.rec = 0; }
              else if (it === 'net') { const n = e.enr ? 5 : 3; for (let i = 0; i < n; i++) { const a = i * 2.2 + e.t, q = i ? 105 : 0, [hx, hy] = inRoom(P.x + P.vx * 0.3 + Math.cos(a) * q, P.y + P.vy * 0.3 + Math.sin(a) * q); haz.push({ x: hx, y: hy, r: 62, t: 0.7 + i * 0.1, t0: 0.7 + i * 0.1, dmg: 0, k: 'net', sx: e.x + dx / d * e.d.r * 1.7, sy: e.y + e.d.r * 0.8 + dy / d * e.d.r * 1.5, sh: 40, seed: rnd() }); } snd.foe('foeWeb', e.x, 1.3, 0.7);
                e.intent = 'leap'; e.intentT = e.tellD = 1.05; e.rec = 0; [e.tx, e.ty] = inRoom(P.x, P.y); } // and jumps on whoever is caught
              else if (it === 'mirror') { ffx.shatter(e.x, e.y, 16); snd.burst(e.x, true); const n = (e.d.mini ? 3 : 4) + (e.enr ? 1 : 0), me = Math.floor(rnd() * n), b = rnd() * 6.28, T = 1.15, put: { x: number; y: number }[] = [];
                  // each stands clear of the hero and of the others: by a wall or in a corner the next free place round the hero is taken
                  const spotFor = (i: number) => { let best = { x: P.x, y: P.y - 235 }, far = -1e9; for (let j = 0; j < 32; j++) { const a = Math.PI * 0.5 + 0.95 + (((b / 6.283 + i) / n + (j % 16) / 16) % 1) * 4.38 /* the side of the camera stays open: a double there hid the hero */, R = j < 16 ? 235 : 330, [x, y] = inRoom(P.x + Math.cos(a) * R, P.y + Math.sin(a) * R), q = { x, y }; pushOut(q, e.d.r); const free = Math.min(Math.hypot(q.x - P.x, q.y - P.y) - 180, ...put.map(w => Math.hypot(q.x - w.x, q.y - w.y) - 110)); if (free > far) { best = q; far = free; } if (free >= 0) break; } put.push(best); return best; };
                  for (let i = 0; i < n; i++) { const { x: hx, y: hy } = spotFor(i), l = Math.hypot(P.x - hx, P.y - hy) || 1, vx = (P.x - hx) / l, vy = (P.y - hy) / l; ffx.gatherGlass(hx, hy, e.x, e.y);
                  if (i === me) { e.x = hx; e.y = hy; e.vx = vx; e.vy = vy; e.wx = e.wy = 0; } else enemies.push({ k: 'echo', d: { ...e.d, boss: false, mini: false, elite: false }, big: e.d.boss ? 'boss' : 'mini', x: hx, y: hy, hp: e.max * 0.004, max: e.max * 0.004, slow: 0, stun: 0, hitCd: 0, t: e.t + i, poison: 0, poisonT: 0, seqI: 0, echo: T, intent: 'volley', intentT: T, tellD: T, vx, vy }); }
                e.intent = 'volley'; e.intentT = e.tellD = T; e.rec = 0; e.open = true; }
              else if (it === 'gears') { const n = e.enr ? 3 : 2; for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.75; { const q = Math.max(60, e.d.r * 1.9); saws.push({ x: clamp(e.x + Math.cos(a) * q, 46, WW - 46), y: clamp(e.y + Math.sin(a) * q, ROOM_TOP + 40, WH - 46), vx: Math.cos(a) * 245, vy: Math.sin(a) * 245, r: 32, t: 5, turn: 0, dmg }); } } ffx.clank(e.x, e.y); shakeIt(3); }
              else if (it === 'volley') { for (let i = 0; i < 5; i++) foeShot(e.x, e.y, a0 + (i - 2) * 0.22, 240, dmg, 12); if (e.open) { e.open = undefined; e.rec = 1.9; } } // found among the glass: time for a sword to reach it
              else if (it === 'ring') for (let i = 0; i < 10; i++) foeShot(e.x, e.y, i * Math.PI / 5 + e.t, 200, dmg, 12);
              else if (it === 'roar') { blast(190); e.rec = 0.25; e.intentT = 0.3; }
            }
          } else {
            if (!e.enr && e.hp < e.max * 0.5) { e.enr = true; e.seqI = -2; e.intentT = 0; gfx.rage(e); r3?.rage(true); }
            // v51: under the later stars a guardian finds a second wind, in the star's own manner
            if (law && e.d.boss && !e.wind && e.hp < e.max * 0.4) { e.wind = 1.2; clearSay = { text: 'Second wind', t: 0 }; sfx('drop'); }
            if (e.wind && (e.wind -= dt) <= 0) {
              e.wind = 2.8;
              if (law === 'ember') for (let i = 0; i < 3; i++) haz.push({ x: e.x + (i - 1) * 90, y: e.y + 40, r: 62, t: 1.1, t0: 1.1, dmg, k: 'blast' });
              else if (law === 'salt') for (let i = 0; i < 5; i++) { const a = i * 1.257 + e.t, [hx, hy] = inRoom(P.x + Math.cos(a) * 130, P.y + Math.sin(a) * 130); haz.push({ x: hx, y: hy, r: 50, t: 1, t0: 1, dmg, k: 'crag' }); }
              else if (law === 'verge') { const [hx, hy] = inRoom(P.x * 0.4 + e.x * 0.6, P.y * 0.4 + e.y * 0.6); addFx(e.x, e.y, 90, '#b48cff', 0.4, true); e.x = hx; e.y = hy; addFx(hx, hy, 110, '#b48cff', 0.4, true); e.rec = 0.6; }
              else for (let i = 0; i < 8; i++) foeShot(e.x, e.y, i * Math.PI / 4 + e.t, 170, dmg, 11);
            }
            e.intentT = (e.intentT ?? 1.6) - dt;
            const sty = STYLES[bodyOf(gd())], list = e.enr && !e.d.mini ? [...sty.seq, sty.extra] : sty.seq, i = e.seqI ?? 0, next: BossAtk = i === -2 ? 'roar' : i === -1 ? (e.d.mini ? sty.seq[0] : sty.extra) : list[i % list.length];
            const want = CLOSE[next], haste = e.intentT <= 0 && !!want && d > want && (e.hasteT = (e.hasteT ?? 0) + dt) < 1.6; // it runs in for a blow
            if (e.intentT <= 0 && !haste && !(e.emerge ?? 0)) { if (next === 'roar' || next === 'summon') snd.roar(e); else snd.growl(e); e.intent = next; e.seqI = i < 0 ? i + 1 : i + 1; e.intentT = e.tellD = tellOf(next); gfx.tell(e, e.tellD); e.vx = dx / d; e.vy = dy / d; e.hasteT = 0; if (next === 'combo') e.combo = 3; if (next === 'bounce') e.legs = e.enr ? 3 : 2; if (next === 'leap') [e.tx, e.ty] = inRoom(P.x, P.y); still = true; }
            else { RM.px = P.x; RM.py = P.y; prowl(e, sty.gait, RM, haste, ST); ux = ST.x; uy = ST.y; spd = Math.min(e.d.spd * slowK * ST.k, 215); }
          }
          if (still) spd = 0;
        }
        // Early floors stay readable: nothing walks faster than 140 px/s, or runs faster than 170, before depth 3 (telegraphed charges excepted).
        if (o.depth < 3 && !e.g && !(e.chargeT && e.chargeT > 0) && !(e.dodgeT! > 0)) spd = Math.min(spd, (e.run ? 170 : 140) * (TW.foeSpd ?? 1));
        // A foe wedged against cover walks sideways along it for a moment instead of pressing into it for ever.
        if ((e.detour ?? 0) > 0) { e.detour! -= dt; ux = e.dvx!; uy = e.dvy!; }
        const x0 = e.x, y0 = e.y;
        // A body has weight: it gathers speed, brakes and turns in a curve. Only a locked lunge or charge starts at full speed.
        if ((e.chargeT ?? 0) > 0) { e.wx = ux * spd; e.wy = uy * spd; }
        else { const q = 1 - Math.exp(-dt * (spd === 0 ? 14 : e.dodgeT! > 0 ? 30 : e.g ? 5 : accOf(e.k))); e.wx = (e.wx ?? 0) + (ux * spd - (e.wx ?? 0)) * q; e.wy = (e.wy ?? 0) + (uy * spd - (e.wy ?? 0)) * q; }
        if (!e.air) { e.x += e.wx * dt; e.y += e.wy * dt; }
        e.x = clamp(e.x, (bridgeHalf && !e.d.fly ? WW / 2 - bridgeHalf + 20 : 56), (bridgeHalf && !e.d.fly ? WW / 2 + bridgeHalf - 20 : WW - 56)); e.y = clamp(e.y, ROOM_TOP + (WIDE.matches ? 140 : 50), WH - 50); if (!e.air && !e.d.fly && !e.d.boss && !e.d.mini) { for (const o of enemies) { if (o === e || o.dead || o.d.fly) continue; const sx = e.x - o.x, sy = e.y - o.y, sd = Math.hypot(sx, sy * 0.6), sm = (e.d.r + o.d.r) * 1.6; if (sd < sm && sd > 0.01) { e.x += sx / sd * (sm - sd); e.y += sy / sd * (sm - sd); } } } /* v18: foes keep apart while they move */ if (!e.d.fly && !e.air) { const ox = e.x, oy = e.y; pushOut(e, e.d.r * 0.7); if (ox !== e.x || oy !== e.y) { e.x += -uy * spd * dt * 0.8; e.y += ux * spd * dt * 0.8; } }
        if (!e.d.fly && spd > 20 && dt > 0) {
          e.stk = Math.hypot(e.x - x0, e.y - y0) < spd * dt * 0.3 ? (e.stk ?? 0) + dt : Math.max(0, (e.stk ?? 0) - dt);
          if (e.stk > 0.45 && !(e.detour! > 0)) { const side = (e.x < WW / 2 ? 1 : -1) * ((e.t * 7 | 0) % 3 === 0 ? -1 : 1); e.dvx = side; e.dvy = 0.25; e.detour = 0.9; e.stk = 0; }
        }
        if (d < P.r + e.d.r && e.k !== 'wisp' && e.k !== 'jelly' && e.k !== 'sapper' && !(e.k === 'gargoyle' && (e.chargeT ?? 0) > 0) && !e.air && !e.dig) { if ((e.touch ?? 0) <= t && e.chan !== 'coil' /* its ring may pass over a hero by the wall: the acid it lays is the harm */) { hurt(e.d.dmg * eDmg, e); e.touch = t + 0.8; if ((e.d.boss || e.d.mini) && (e.chargeT ?? 0) > 0) { ffx.crash(e, gd()); if (worldAt(gd()).body > 3) { e.chargeT = 1e-4; { const back = worldAt(gd()).body === 8 ? 100 : worldAt(gd()).body === 6 ? 96 : 34; e.x = clamp(e.x - dx / d * back, 56, WW - 56); e.y = clamp(e.y - dy / d * back, ROOM_TOP + (WIDE.matches ? 140 : 50), WH - 50); if (!e.d.fly) pushOut(e, e.d.r * 0.7); } } /* the blow stops it a step short: the hero is not lost under it */ } } const push = (P.r + e.d.r - d); e.x -= dx / d * push; e.y -= dy / d * push; }
        // v20 r6: no foe stands inside the hero's floor ring (its body would cover him); contact damage keeps the old reach
        { const keep = P.r * 1.35 + e.d.r * 0.85, dd = Math.hypot(P.x - e.x, P.y - e.y) || 1; if (dd < keep && !e.air && !e.dig) { const k = (keep - dd) / dd; e.x -= (P.x - e.x) * k; e.y -= (P.y - e.y) * k; } }
      }
      // light separation so swarms do not stack into one dot
      for (let i = 0; i < enemies.length; i += 2) { const a = enemies[i], b = enemies[(i + 7) % enemies.length]; if (!b || a === b || a.dead || b.dead || a.air || b.air) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = a.d.r + b.d.r; if (d < m) { const k = (m - d) / 2 / d; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; } }
      // Foes left far behind come back around just off screen, so the field never fills with stragglers.
      const dying = enemies.reduce((n, e) => n + (e.dead ? 1 : 0), 0);
      for (const e of enemies) if (e.dead && (e.pop ?? 0) <= 0) e.pop = e.pop0 = r3?.hasFig(e.d.art) ? (reduced() ? 0.2 : e.d.boss ? 2.4 : e.d.mini ? 1.7 : dying > 12 ? 0.55 : e.d.elite ? 1.15 : 0.9) : 0.14; // v58: a jointed figure goes down, then burns away where it lies
      for (const e of enemies) if (e.dead) { const was = e.pop!, at = e.pop0! * (1 - FLOOR_AT); e.pop! -= dt; if (was > at && e.pop! <= at && e.pop0! > 0.5) landed58(e); }
      for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].dead && enemies[i].pop! <= 0) enemies.splice(i, 1);

      // drops
      const mag = st.magnet();
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        if (d.fl !== undefined) {
          // Room clear: an eased arc from where it lay to the hero's chest, 0.5 s, a coin tick as each lands.
          d.fl += dt; const k = Math.max(0, Math.min(1, d.fl / 0.5)), e2 = k * k * (1.6 - 0.6 * k), up = Math.max(0, Math.min(1, 1 + d.fl / LIFT));
          d.x = d.fx0! + (P.x - d.fx0!) * e2; d.y = d.fy0! + (P.y - d.fy0!) * e2; d.h = 34 * up * (2 - up) + 16 * k + Math.sin(Math.PI * k) * 80; d.a = (d.a ?? 9) + dt; d.sp = (d.sp ?? 0) + dt * (up > 0 ? 9 : 0);
          if (k >= 1) { collect(d); drops.splice(i, 1); if (t - tickAt > 0.045) { tickAt = t; sfx('coin'); } }
          continue;
        }
        // It springs out of the foe in an arc, bounces once and lies where it fell; the magnet waits for that.
        if (d.a === undefined) { d.sp = rnd0() * 6.28; if (reduced()) d.a = 9; else { const a = rnd0() * 6.28, q = d.k === 'gold' && roomOpen ? 0 : 18 + rnd0() * 26; d.a = 0; d.ox = d.x; d.oy = d.y; d.tx = clamp(d.x + Math.cos(a) * q, 46, WW - 46); d.ty = clamp(d.y + Math.sin(a) * q, ROOM_TOP + 16, WH - 56); } }
        if (d.a < POP) { d.a += dt; const k = Math.min(1, d.a / POP), u = Math.min(1, k / 0.68), b = Math.max(0, (k - 0.68) / 0.32); d.x = d.ox! + (d.tx! - d.ox!) * k; d.y = d.oy! + (d.ty! - d.oy!) * k; d.h = b > 0 ? 44 * b * (1 - b) : 30 * (1 - u) + 240 * u * (1 - u); d.sp! += dt * 10 * (1 - k); if (d.t >= 0) d.t += dt; continue; }
        d.a += dt; d.h = (d.h ?? 0) * Math.pow(0.001, dt);
        const dd = Math.sqrt(dist2(d, P));
        if (d.t >= 0) d.t += dt;
        if (EN && d.t > 1) d.t = -1; // Survival never clears a hall: the loot comes by itself after a second
        if (dd < mag || d.t < 0) { const k = Math.min(1, dt * 12); d.x += (P.x - d.x) * k; d.y += (P.y - d.y) * k; d.h = Math.min(34, d.h + dt * 260); d.sp! += dt * 9; }
        if (dd < P.r + 10) { collect(d); drops.splice(i, 1); }
      }
      if (drops.length > 260) { const i = drops.findIndex(x => x.k === 'xp'); if (i >= 0) drops.splice(i, 1); }
      if (xp >= need && !paused && !pendingOffer) levelUp();
      const damp = Math.pow(0.002, dt);
      for (const f of fxs) { f.t += dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy! * dt; f.vx *= damp; f.vy! *= damp; } }
      for (let i = fxs.length - 1; i >= 0; i--) if (fxs[i].t >= fxs[i].life) fxs.splice(i, 1);
      shake *= Math.pow(0.02, dt); hurtT -= dt;
      // HUD
      hpBar.style.width = `${Math.max(0, P.hp / P.max) * 100}%`; hpTxt.textContent = `${Math.max(0, Math.ceil(P.hp))}`;
      const hpI = Math.max(0, Math.ceil(P.hp)); if (hpNum.textContent !== String(hpI)) { hpNum.textContent = String(hpI); hpNumW.dataset.max = `of ${Math.round(P.max)}`; hpNumW.setAttribute('aria-label', `Health ${hpI} of ${Math.round(P.max)}`); hpNumW.classList.toggle('low', P.hp < P.max * 0.3); hpTxt.parentElement!.classList.toggle('low', P.hp < P.max * 0.3); hpTxt.parentElement!.setAttribute('aria-label', hpNumW.getAttribute('aria-label')!); }
      { const sh = P.shieldHits > 0 || P.shieldT > 0; hpNumW.classList.toggle('shield', sh); hpBar.parentElement!.classList.toggle('shield', sh); }
      xpBar.style.width = `${Math.min(1, xp / need) * 100}%`; xpBar.parentElement!.classList.toggle('none', xp <= 0 && level <= 1); // p10 r10: no empty bar beside the health number before the first XP
      if (ore !== hud.ore) { hud.ore = ore; oEl.querySelector('b')!.textContent = String(ore); oEl.setAttribute('aria-label', `${ore} ore`); }
      if (gEl && Math.round(bankGold) !== hud.gold) { hud.gold = Math.round(bankGold); gEl.querySelector('b')!.textContent = String(hud.gold); gEl.setAttribute('aria-label', `${hud.gold} gold banked`); }
      if (level !== hud.lv) { hud.lv = level; lvEl.textContent = `Lv ${level}`; }
      if (EN && rnEl && clock(t) !== hud.clock) { hud.clock = clock(t); rnEl.textContent = hud.clock; const bc = bossEl.querySelector('.hr-bc'); if (bc) bc.textContent = hud.clock; }
      if (rnEl && room !== hud.room) { hud.room = room; if (!EN) rnEl.textContent = `${Math.min(LAST, room)}/${LAST}`; if (nxEl) { const nk = room < LAST ? kindOf(room + 1) : ''; nxEl.textContent = EN ? `${guardAt(nextGuard(room)) === 'boss' ? 'Guardian' : 'Mini-guardian'} at ${nextGuard(room) - 1}:00` : room < LAST ? nk && KIND_LABEL[nk] ? `Next: ${KIND_LABEL[nk]}` : '' : 'Last room'; nxEl.dataset.k = nk || 'fight'; } }
      // The guardian's name and health across the top while one is alive.
      const boss = enemies.find(e => (e.d.boss || e.d.mini) && !e.dead);
      // In the guardian's room its bar takes the room strip's place, so nothing new covers the arena.
      if (boss?.g) { if (hud.boss !== boss.g.name) { hud.boss = boss.g.name; bossEl.querySelector('b')!.textContent = boss.g.name; } bossEl.hidden = false; bossEl.classList.toggle('rage', !!boss.enr); if (roomW) roomW.hidden = true; bossBar.style.width = `${Math.max(0, boss.hp / boss.max) * 100}%`; }
      else if (isTask(rt) && !roomOpen && !(rt === 'race' && taskT > raceS) && !(rt === 'thief' && (!thief || thief.dead)) && !(rt === 'light' && blows >= BLOWS)) { // v98: the task's bar stands where a guardian's does
        const on = `task ${rt}`; if (hud.boss !== on) { hud.boss = on; bossEl.querySelector('b')!.textContent = TYPE_NAME[rt]; bossEl.classList.add('task'); }
        bossEl.hidden = false; if (roomW) roomW.hidden = true; bossBar.style.width = `${(rt === 'race' ? 1 - taskT / raceS : rt === 'thief' ? 1 - taskT / THIEF.s : rt === 'light' ? 1 - blows / BLOWS : Math.min(1, taskT / taskMax())) * 100}%`; }
      else if (!bossEl.hidden) { bossEl.hidden = true; bossEl.classList.remove('task'); hud.boss = ''; if (roomW) roomW.hidden = false; }
      const k = Math.max(0, P.spT) / st.cd();
      supRing.style.strokeDashoffset = String(113 * k); { const on = P.spT <= 0; if (on && !supBtn.classList.contains('ready') && t > 1) sfx('tick'); supBtn.classList.toggle('ready', on); }
      if (o.tutorial) teach(); else if (t > 6) hint.classList.add('gone');
    }

    // Canvas pixels per screen pixel, so damage numbers stay 16 px (22 for crits) on the phone where the canvas is scaled down.
    let pxK = 1, pxAt = -1;
    // v15b: in 3D the 2D layer follows the perspective camera object by object: at(x, y) sets the canvas transform so the
    // game point (x, y) lands on its projected screen point, at the local scale there. In 2D it does nothing.
    const pj = { x: 0, y: 0, k: 1 };
    let d3now = false;
    // With h, the point h game px above the ground at (x, y) is the anchor: draw it at (x, y - h).
    const at = (x: number, y: number, h = 0) => { if (!d3now) return; r3!.proj(x, y, pj, h); ctx.setTransform(pj.k, 0, 0, pj.k, pj.x - pj.k * x, pj.y - pj.k * (y - h)); };
    /** The point h game px above (x, y): canvas px in 3D (draw with an identity transform), game px in 2D. */
    // p10 r11: picked-up gold flies to the HUD counter (400 ms, ease-in) and the counter pops; reduced motion: the pop only
    const coinFly = (x: number, y: number) => {
      if (!gEl) return; const bump = () => { gEl.classList.remove('bump'); void gEl.offsetWidth; gEl.classList.add('bump'); };
      if (reduced() || !d3now) { bump(); return; }
      const q = scr(x, y, 20), cr = cv.getBoundingClientRect(), to = gEl.getBoundingClientRect();
      const fx = cr.left + q.x / W * cr.width, fy = cr.top + q.y / H * cr.height;
      const c = document.createElement('i'); c.className = 'hr-fly'; c.setAttribute('aria-hidden', 'true'); c.style.left = `${fx}px`; c.style.top = `${fy}px`; document.body.appendChild(c);
      const a = c.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(calc(${to.left + 10 - fx}px - 50%), calc(${to.top + to.height / 2 - fy}px - 50%)) scale(.7)` }], { duration: 400, easing: 'cubic-bezier(.55,0,1,.45)' });
      a.onfinish = () => { c.remove(); bump(); }; a.oncancel = () => c.remove();
    };
    const scr = (x: number, y: number, h = 0) => { if (!d3now) return { x, y: y - h }; const q = { x: 0, y: 0, k: 1 }; r3!.proj(x, y, q, h); return { x: q.x, y: q.y }; };
    // A soft vignette at the edges only, made once per canvas size (3D only; the 2D room draws its own walls).
    let gloom: HTMLCanvasElement | null = null, vig: CanvasGradient | null = null, low: CanvasGradient | null = null;
    function draw() {
      if (t - pxAt > 1 || pxAt < 0) { pxAt = t; const cw = cv.getBoundingClientRect().width; pxK = cw > 0 ? Math.max(1, Math.min(2, W / cw)) : 1; }
      const vis = (x: number, y: number, m = 120) => x > cam.x - m && x < cam.x + VW + m && y > cam.y - m && y < cam.y + VH + m; seen = vis;
      ctx.save();
      // One camera offset for both layers: shake, the guardian's entrance nudge (a little toward it and back), the follow.
      let shx = 0, shy = 0;
      if (shake > 0.5) { shx = (Math.random() - 0.5) * shake; shy = (Math.random() - 0.5) * shake; }
      if (introT > 0 && !reduced() && WH <= H) shy += Math.sin((1.2 - introT) / 1.2 * Math.PI) * 22;
      const d3 = r3 !== null; d3now = d3;
      // In 3D nothing shares one transform: each object is placed through the camera with at(x, y) below.
      if (d3) { r3!.begin(shx, shy); ctx.clearRect(0, 0, W, H); }
      else ctx.translate(shx - Math.round(cam.x), shy - Math.round(cam.y));
      // ground
      if (d3) { /* the 3D layer draws the floor, walls, props, foes and hero */ }
      else if (groundPat) { ctx.fillStyle = groundPat; ctx.fillRect(cam.x - 20, cam.y - 20, W + 40, H + 40); }
      // calm the deck under the fight so violet foes read against it
      // v18: in 3D the canvas is in screen space, so the tint covers the whole screen (a world-space rect left a band at x~812)
      if (groundPat) { ctx.fillStyle = 'rgba(11,13,20,.18)'; if (d3) ctx.fillRect(0, 0, W, H); else ctx.fillRect(cam.x - 20, cam.y - 20, W + 40, H + 40); }
      else if (!d3) { ctx.fillStyle = '#5a4a3a'; ctx.fillRect(cam.x - 20, cam.y - 20, W + 40, H + 40); }
      // the Rift at the centre of the field: a glowing crack that breathes
      // edges of the field: dark cliffs fade in so the border reads as a wall
      const edge = (x: number, y: number, w: number, hh: number, x2: number, y2: number) => { const g = ctx.createLinearGradient(x, y, x2, y2); g.addColorStop(0, 'rgba(17,20,28,.95)'); g.addColorStop(1, 'rgba(17,20,28,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, hh); };
      if (!d3) {
        // a soft pool of light in the middle of the floor, so the fight sits on the brightest ground
        const cy = (ROOM_TOP + WH) / 2, lg = ctx.createRadialGradient(WW / 2, cy, 0, WW / 2, cy, 470); lg.addColorStop(0, 'rgba(255,244,226,.12)'); lg.addColorStop(0.6, 'rgba(255,244,226,.05)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = lg; ctx.fillRect(0, ROOM_TOP, WW, WH - ROOM_TOP);
        drawRoom();
        // A bridge room in 2D: the void on both sides of the span, edged in rift cyan.
        if (bridgeHalf) { ctx.fillStyle = '#07080d'; ctx.fillRect(34, ROOM_TOP, WW / 2 - bridgeHalf - 34, WH - 30 - ROOM_TOP); ctx.fillRect(WW / 2 + bridgeHalf, ROOM_TOP, WW / 2 - bridgeHalf - 34, WH - 30 - ROOM_TOP);
          ctx.fillStyle = 'rgba(63,230,255,.6)'; ctx.fillRect(WW / 2 - bridgeHalf - 3, ROOM_TOP, 3, WH - 30 - ROOM_TOP); ctx.fillRect(WW / 2 + bridgeHalf, ROOM_TOP, 3, WH - 30 - ROOM_TOP); }
        // Each decade's tint over the 2D floor (the 3D room changes its own materials).
        if (decade) { ctx.fillStyle = ['', 'rgba(108,132,88,.14)', 'rgba(201,154,75,.14)', 'rgba(155,92,255,.12)', 'rgba(8,10,16,.3)'][decade]; ctx.fillRect(34, ROOM_TOP, WW - 68, WH - 30 - ROOM_TOP); }
      }
      if (d3) drawGateGlow();
      if ((treasure && !chestOpen) || (rest && !restUsed) || (broker && !brokerUsed)) drawBeckon();
      if (treasure && !(d3 && r3!.hasChest)) drawChest();
      if (d3) r3!.chestOpen(chestOpen);
      const near = 1 - clamp((Math.hypot(P.x - SPOT.x, P.y - SPOT.y) - 90) / 160, 0, 1);
      if (d3 && rest && r3!.npc(20, SPOT.x, SPOT.y + 14, 118, P.x - SPOT.x, P.y - SPOT.y, near, t, frameDt)) smithSparks();
      if (broker && !brokerUsed && d3 && r3!.npc(21, SPOT.x, SPOT.y + 10, 112, P.x - SPOT.x, P.y - SPOT.y, near, t, frameDt)) { /* drawn by the room */ }
      else if (broker && !brokerUsed) { const bx = WW / 2, by = WH * 0.45, pu = reduced() ? 0.8 : 0.7 + 0.2 * Math.sin(t * 3); at(bx, by);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.warp, bx, by, 90, 0.7 * pu); stamp(G.warp, bx, by - 40, 46, 0.9); ctx.restore();
        ctx.fillStyle = '#1c1530'; ctx.beginPath(); ctx.moveTo(bx, by - 90); ctx.quadraticCurveTo(bx + 34, by - 30, bx + 26, by + 10); ctx.lineTo(bx - 26, by + 10); ctx.quadraticCurveTo(bx - 34, by - 30, bx, by - 90); ctx.fill();
        ctx.strokeStyle = '#b48cff'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#e6d6ff'; ctx.fillRect(bx - 12, by - 56, 6, 4); ctx.fillRect(bx + 6, by - 56, 6, 4); }
      else if (!d3) {
        if (cam.x < 80) edge(0, cam.y, 80, H, 80, cam.y); if (cam.y < 80) edge(cam.x, 0, W, 80, cam.x, 80);
        if (cam.x + W > WW - 80) edge(WW - 80, cam.y, 80, H, WW - 80, cam.y); if (cam.y + H > WH - 80) edge(cam.x, WH - 80, W, 80, cam.x, WH - 80);
      }
      // ground effects: fire trail, power zones
      for (const z of zones) {
        if (!vis(z.x, z.y)) continue;
        at(z.x, z.y);
        const life = z.t0 ? Math.max(0, z.t / z.t0) : 1;
        if (z.fire) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          stamp(G.fire, z.x, z.y, z.r * 1.1, 0.5 * life);
          for (let i = 0; i < 3; i++) {
            const fl = reduced() ? 0.8 : 0.75 + 0.25 * Math.sin(t * 14 + i * 2 + z.x), hgt = (16 + i * 6) * life * fl, fx = z.x + (i - 1) * 12, wv = reduced() ? 0 : Math.sin(t * 9 + i) * 3;
            const tongue = (k: number) => { ctx.beginPath(); ctx.moveTo(fx - 7 * life * k, z.y); ctx.quadraticCurveTo(fx - 6 * life * k, z.y - hgt * 0.5 * k, fx + wv, z.y - hgt * k); ctx.quadraticCurveTo(fx + 6 * life * k, z.y - hgt * 0.5 * k, fx + 7 * life * k, z.y); ctx.fill(); };
            ctx.fillStyle = `rgba(255,110,30,${0.8 * life})`; tongue(1); ctx.fillStyle = `rgba(255,215,110,${0.8 * life})`; tongue(0.55);
          }
          ctx.restore(); continue;
        }
        if (!z.dps && !z.boom) continue;
        ctx.save(); ctx.globalAlpha = Math.min(1, life * 2);
        const g = ctx.createRadialGradient(z.x, z.y, z.r * 0.2, z.x, z.y, z.r); g.addColorStop(0, z.col ? z.col + '52' : z.slow ? 'rgba(63,230,208,.32)' : 'rgba(255,122,47,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 7); ctx.fill();
        ctx.strokeStyle = z.col ?? (z.slow ? '#6ff5e0' : '#ffb35c'); ctx.lineWidth = 4; ctx.setLineDash([22, 16]); ctx.lineDashOffset = -t * 60;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.r * 0.92, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      }
      // loot: glowing gems lying still
      for (const d of drops) {
        if (!vis(d.x, d.y)) continue;
        const h = d.h ?? 0;
        if (d3 && r3!.hasLoot) { // v36: real things; a pile of gold is as many coins as it is worth, up to nine
          const a = d.a ?? 0, pop = Math.min(1, 0.35 + a / 0.14), fly = d.fl !== undefined, k = fly ? Math.max(0, Math.min(1, d.fl! / 0.5)) : 0, sp = d.sp ?? 0, calm = reduced();
          if (d.k === 'gold') { const n = Math.max(1, Math.min(9, d.v)); for (let j = 0; j < n; j++) { const an = j * 2.4 + 0.6, q = j ? 9 + 5.5 * Math.sqrt(j) : 0, lag = 1 - k * (1 - j / n) * 0.35, up = h > 1 ? 1 : 0; r3!.loot('gold', d.x + Math.cos(an) * q * (1 - k * 0.7), d.y + Math.sin(an) * q * 0.8 * (1 - k * 0.7) + k * (1 - lag) * 60, h * (0.75 + 0.5 * ((j * 7) % 9) / 9) + (up ? 0 : (j % 3) * 3), pop * (1 - 0.45 * k), sp + j * 1.7, up ? 0.5 + 0.5 * Math.sin(sp * 1.3 + j) : 0); } }
          else { const rare = d.k !== 'xp', idle = rare && !fly && a > POP && !calm; r3!.loot(d.k, d.x, d.y, h + (idle ? 5 + 4 * Math.sin(t * 2.4 + sp) : 0), pop * (d.k === 'xp' ? d.v > 3 ? 1.45 : 1 : 1) * (1 - 0.4 * k), rare && !fly && a > POP ? calm ? 0.4 : Math.sin(t * 0.9 + sp) * 0.7 : sp, 1); }
          continue;
        }
        at(d.x, d.y);
        if (d.k === 'gold') { // a little stack of coins
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.elite, d.x, d.y - h, 34, 0.5); ctx.restore();
          for (const [ox, oy] of [[-8, 4], [8, 4], [0, -4]]) { ctx.fillStyle = '#ffc247'; ctx.strokeStyle = '#0b0d14'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(d.x + ox, d.y - h + oy, 9, 6, 0, 0, 7); ctx.fill(); ctx.stroke(); }
          continue;
        }
        const col = d.k === 'xp' ? '#3fe6d0' : d.k === 'ore' ? '#ffb347' : d.k === 'heal' ? '#7ee0a8' : d.k === 'heart' ? '#ff6b8a' : '#ffd27a';
        const r = d.k === 'xp' ? (d.v > 3 ? 12 : 8) : 13, by = -h;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(d.k === 'xp' ? G.teal : d.k === 'ore' ? G.fire : d.k === 'heal' ? G.green : d.k === 'heart' ? G.pink : G.gold, d.x, d.y + by, r * 2.6, 0.55); ctx.restore();
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(d.x, d.y + by - r); ctx.lineTo(d.x + r * 0.8, d.y + by); ctx.lineTo(d.x, d.y + by + r); ctx.lineTo(d.x - r * 0.8, d.y + by); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#1b2330'; ctx.lineWidth = 2; ctx.stroke();
      }
      if (traps.length) drawTraps(); if ((rt === 'circle' || rt === 'lamps') && !(roomOpen && clearT > 0.9)) drawLamps(); if (thief) drawThief();
      // v124: foes' attacks. Ground that burns, what falls, what gathers on a body, and what flies, each in its own shape.
      if (r3) r3.lights.dim = 1;
      if (!floorDone) for (const z of spills) if (vis(z.x, z.y, 160)) { at(z.x, z.y); ffx.spill(z); }
      drawHaz(); if (r3) foeLights();
      // everything that stands on the ground, drawn back to front
      const list: [number, () => void][] = [];
      for (const q of props) if (!d3 && vis(q.x, q.y, 280)) list.push([q.y, () => {
        // v13: props step back: muted and darker, no glow, and in the delve never taller than 0.8 of the hero.
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(q.x, q.y + 4, q.r * 1.05, q.r * 0.38, 0, 0, 7); ctx.fill();
        if (q.art < 0) { // a low cover block: a riveted iron-bound stone plate, top face lit, front face in shade
          const x0 = q.x - 30, yT = q.y - 40, yF = q.y - 16, yB = q.y + 8;
          ctx.fillStyle = '#0b0d14'; ctx.fillRect(x0 - 1, yT - 1, 62, yB - yT + 2);
          const gF = ctx.createLinearGradient(0, yF, 0, yB); gF.addColorStop(0, '#2a303c'); gF.addColorStop(1, '#171b23'); ctx.fillStyle = gF; ctx.fillRect(x0, yF, 60, yB - yF);
          const gT = ctx.createLinearGradient(0, yT, 0, yF); gT.addColorStop(0, '#59606d'); gT.addColorStop(1, '#424957'); ctx.fillStyle = gT; ctx.fillRect(x0, yT, 60, yF - yT);
          ctx.fillStyle = '#7b8291'; ctx.fillRect(x0 + 2, yT + 1, 56, 2); ctx.fillRect(x0 + 1, yT + 1, 2, yF - yT - 2); // bevel light
          ctx.fillStyle = '#2b303a'; ctx.fillRect(x0 + 57, yT + 2, 2, yF - yT - 2); ctx.fillRect(x0 + 2, yF - 3, 56, 2); // bevel shade
          ctx.strokeStyle = '#353b47'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 + 22, yT + 4); ctx.lineTo(x0 + 18, yF - 4); ctx.moveTo(x0 + 40, yT + 6); ctx.lineTo(x0 + 44, yF - 5); ctx.stroke(); // seams
          ctx.fillStyle = '#9c7e3c'; ctx.fillRect(x0, yF, 60, 3); // brass band
          for (const rx of [x0 + 7, x0 + 30, x0 + 53]) { ctx.fillStyle = '#0b0d14'; ctx.beginPath(); ctx.arc(rx, yF + 13, 3.4, 0, 7); ctx.fill(); ctx.fillStyle = '#a3a9b5'; ctx.beginPath(); ctx.arc(rx - 0.6, yF + 12.4, 2.2, 0, 7); ctx.fill(); }
          return;
        }
        const im = pImg[q.art]; if (!im.complete || !im.naturalWidth) return;
        let w = q.r * 2.6, hh = w * im.naturalHeight / im.naturalWidth;
        if (hh > heroH() * 0.8) { w *= heroH() * 0.8 / hh; hh = heroH() * 0.8; }
        ctx.filter = 'saturate(.35) brightness(.7)'; ctx.drawImage(im, q.x - w / 2, q.y + q.r * 0.35 - hh, w, hh); ctx.filter = 'none';
      }]);
      for (const e of enemies) if (vis(e.x, e.y, e.intent ? 280 : 130)) list.push([e.y, () => drawFoe(e)]);
      list.push([P.y, drawHero]);
      list.sort((a, b) => a[0] - b[0]);
      for (const [, f] of list) f();
      if (!r3) foeLights();
      // allies
      drawPowers();
      for (const m of ((P as unknown as { motes?: { x: number; y: number }[] }).motes ?? [])) {
        at(m.x, m.y);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.violet, m.x, m.y, 24, 0.8); ctx.fillStyle = '#e3d8ff'; ctx.beginPath(); ctx.arc(m.x, m.y, 8, 0, 7); ctx.fill(); ctx.restore();
      }
      // shots: drawn where they fly, at their height above the floor (they leave from the weapon hand)
      for (const s of shots) {
        if (!vis(s.x, s.y, 60)) continue;
        const sh = s.h ?? 34, sy = s.y - sh;
        at(s.x, s.y, sh);
        const a = Math.atan2(s.vy, s.vx);
        if (s.fs) { if (!r3) ffx.shot(s); continue; }
        if (s.foe && (s.kind || s.pow)) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.shot, s.x, sy, s.r * 3, 0.75); ctx.restore(); } // a foe's shaped shot keeps its shape in a glow
        // A trail that grows over the first tenth of a second, so a fresh shot doesn't draw a line back through the hero.
        const age = (s.life0 ?? 0.9) - s.life, tl = Math.min(1, age / 0.1);
        if (s.pow && d3 && r3!.hasPow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const len = s.pow === 'mill' ? 130 : 110, g = ctx.createLinearGradient(s.x - Math.cos(a) * len * tl, sy - Math.sin(a) * len * tl, s.x, sy); g.addColorStop(0, s.col + '00'); g.addColorStop(1, s.col + 'aa'); ctx.strokeStyle = g; ctx.lineWidth = s.pow === 'mill' ? 34 : 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(s.x - Math.cos(a) * len * tl, sy - Math.sin(a) * len * tl); ctx.lineTo(s.x - Math.cos(a) * 26, sy - Math.sin(a) * 26); ctx.stroke(); ctx.restore(); continue; }
        ctx.save(); ctx.translate(s.x, sy); ctx.rotate(a);
        if (s.kind === 'arrow') {
          const g = ctx.createLinearGradient(-90 * tl, 0, -10, 0); g.addColorStop(0, 'rgba(255,214,150,0)'); g.addColorStop(1, 'rgba(255,226,170,.9)');
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.strokeStyle = g; ctx.lineWidth = 7; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.moveTo(-90 * tl, 0); ctx.lineTo(-10, 0); ctx.stroke(); ctx.lineWidth = 3; ctx.globalAlpha = 1; ctx.stroke(); ctx.restore(); // p10 r1: a 12 px glowing trail
          ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(10, 0); ctx.stroke();
          ctx.fillStyle = '#e8eef5'; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(8, -5); ctx.lineTo(8, 5); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#c99a4b'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-24, -5); ctx.lineTo(-12, 0); ctx.lineTo(-24, 5); ctx.closePath(); ctx.fill();
        } else if (s.kind === 'bullet') {
          // v17: a pistol round: a hot brass core with a short pale tracer
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ffd8a0'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-46 * tl, 0); ctx.lineTo(-4, 0); ctx.stroke();
          ctx.globalAlpha = 1; ctx.fillStyle = '#fff4dc'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#c99a4b'; ctx.beginPath(); ctx.ellipse(-3, 0, 4, 2.5, 0, 0, 7); ctx.fill();
        } else if (s.kind === 'knife') {
          // a thrown dagger: a steel blade with a short pale streak
          ctx.globalAlpha = 0.6; ctx.strokeStyle = s.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-56 * tl, 0); ctx.lineTo(-8, 0); ctx.stroke(); ctx.globalAlpha = 1; ctx.scale(1.5, 1.5);
          ctx.fillStyle = '#e8eef5'; ctx.strokeStyle = '#141824'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(0, -4); ctx.lineTo(-4, 0); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#3a4252'; ctx.fillRect(-11, -2, 7, 4);
        } else if (s.kind === 'flask') {
          // the salve flask turns over as it flies; a few green drops trail behind
          ctx.rotate(reduced() ? 0 : age * 12);
          ctx.fillStyle = 'rgba(126,224,168,.35)'; for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(-i * 11 * tl, 0, 3 - i * 0.6, 0, 7); ctx.fill(); }
          ctx.scale(1.35, 1.35); ctx.fillStyle = '#7ee0a8'; ctx.strokeStyle = '#141824'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 9, 7, 0, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#c99a4b'; ctx.fillRect(8, -3, 6, 6); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-4, -4, 4, 2);
        } else if (s.kind === 'orb') {
          // a staff bolt in the oracle's violet: a glowing head with a tapering tail
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = s.col; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(-60 * tl, 0); ctx.lineTo(0, -9); ctx.lineTo(0, 9); ctx.closePath(); ctx.fill();
          stamp(G.violet, 0, 0, 30, 0.95); ctx.globalAlpha = 1; ctx.fillStyle = '#f1ebff'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
        } else {
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = s.col; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(-50 * tl, 0); ctx.lineTo(0, -s.r * 0.8); ctx.lineTo(0, s.r * 0.8); ctx.closePath(); ctx.fill();
          stamp(s.col === '#7ee0a8' ? G.green : G.teal, 0, 0, s.r * 2.2, 0.7);
          ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, s.r * 0.6, 0, 7); ctx.fill();
        }
        ctx.restore();
      }
      // footfall puffs (a fixed pool)
      for (const f of puffs) { if (f.t >= f.life || !vis(f.x, f.y)) continue; const k = f.t / f.life; at(f.x, f.y); ctx.globalAlpha = (1 - k) * 0.32; ctx.fillStyle = f.col; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r * (0.6 + k), f.r * (0.6 + k) * 0.6, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      // effects
      if ((gains.length || clearSay) && !(snapDue && r3)) { // v126: the frame kept for the result shows the blow, not the words over it
        ctx.save(); const u = pxK; if (d3now) ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b0d14'; ctx.textBaseline = 'middle';
        const q = d3now ? scr(P.x, P.y, r3!.heroPx + 26) : { x: P.x, y: P.y - 120 };
        gains.forEach((g, i) => {
          const y = q.y - (gains.length - 1 - i) * 24 * u - 8 * u, a = Math.min(1, (1.5 - g.t) / 0.3), pop = reduced() ? 1 : 1 + 0.35 * Math.max(0, 1 - g.t / 0.14), txt = g.k === 'heart' || g.k === 'key' ? (g.n > 1 ? `${g.name} x${g.n}` : g.name) : `+${g.n}`;
          ctx.font = `700 ${Math.round(16 * u)}px "Exo 2", sans-serif`; ctx.textAlign = 'left'; const w = ctx.measureText(txt).width, x0 = q.x - (w + 24 * u) / 2; ctx.globalAlpha = Math.max(0, a);
          const s = 22 * u * pop; if (GI[g.k].complete && GI[g.k].naturalWidth) ctx.drawImage(GI[g.k], x0 + 9 * u - s / 2, y - s / 2, s, s); ctx.lineWidth = 5 * u; ctx.strokeText(txt, x0 + 24 * u, y); ctx.fillStyle = g.col; ctx.fillText(txt, x0 + 24 * u, y);
        });
        if (clearSay) { // the end of a room is said once, under the gate, not on the hero
          const c = clearSay, rm = reduced(), k = rm ? 1 : Math.min(1, c.t / 0.22), a = Math.min(1, c.t / 0.12, (1.7 - c.t) / 0.35), z = scr(DOOR.x, ROOM_TOP + 90), y = d3now ? Math.max(z.y, H * 0.30) : cam.y + H * 0.30; ctx.globalAlpha = Math.max(0, a); ctx.textAlign = 'center'; ctx.font = `700 ${Math.round(34 * u * (1.25 - 0.25 * k * (2 - k)))}px "Almendra", Exo 2, serif`; ctx.lineWidth = 7 * u; const x = d3now ? W / 2 : P.x; ctx.strokeText(c.text, x, y); ctx.fillStyle = '#ffe9bd'; ctx.fillText(c.text, x, y);
        }
        ctx.restore();
      }
      for (const f of fxs) {
        if (!vis(f.x, f.y, 200)) continue;
        at(f.x, f.y);
        const k = f.t / f.life;
        if (f.kind === 'num') {
          if (snapDue && r3) continue; // v131: no numbers and no bars in the frame kept for the result
          // p10 r1: every number pops in (1.4 to 1 over 90 ms, ease-out-back; crits from 1.6), rises 28 px with an ease-out
          // over its life and fades over the last 200 ms.
          const rm = reduced(), u = Math.min(1, f.t / 0.09), back = 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2);
          const pop = rm ? 1 : (f.crit ? 1.6 : 1.4) + (1 - (f.crit ? 1.6 : 1.4)) * back, txt = String(Math.max(1, Math.round(f.num ?? 0)));
          const rise = rm ? 0 : 28 * (1 - Math.pow(1 - k, 3)), left = f.life - f.t;
          ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, left / 0.2)); ctx.translate(f.x, f.y - rise); { const m = ctx.getTransform(), pad = 22 * (devicePixelRatio || 1); m.e = Math.max(pad, Math.min(W - pad, m.e)); ctx.setTransform(m); } ctx.scale(pop, pop); // v18: never clipped at the screen edge
          word(ctx, txt, 0, 0, Math.round((f.crit ? 22 : f.col !== '#fff' ? 19 : 16) * pxK), f.crit ? '#ffc247' : f.col, '#0b0d14', f.crit ? 6 : 5); ctx.restore(); continue;
        }
        if (f.plate && f.text) {
          if (snapDue && r3) continue; // v157: nor the words over it
          // Screen-sized: 17 px name, 13 px tip (CSS px), held still, fading in and out (no drift).
          const q = scr(f.x, f.y), u = pxK, fade = Math.min(1, f.t / 0.15, (f.life - f.t) / 0.4);
          ctx.save(); if (d3now) ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalAlpha = Math.max(0, fade); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
          const f1 = `700 ${Math.round(17 * u)}px "Exo 2", sans-serif`, f2 = `500 ${Math.round(13 * u)}px "Exo 2", sans-serif`;
          ctx.font = f1; const w1 = ctx.measureText(f.text).width; ctx.font = f2; const w2 = f.sub ? ctx.measureText(f.sub).width : 0;
          const pw = Math.max(w1, w2) + 28 * u, ph = (f.sub ? 50 : 32) * u, c = 5 * u;
          const cx = d3now ? Math.max(pw / 2 + 8 * u, Math.min(W - pw / 2 - 8 * u, q.x)) : q.x, x0 = cx - pw / 2, y0 = q.y - ph / 2;
          // A plate with clipped corners: ink at 70%, a brass hairline round it.
          ctx.beginPath(); ctx.moveTo(x0 + c, y0); ctx.lineTo(x0 + pw - c, y0); ctx.lineTo(x0 + pw, y0 + c); ctx.lineTo(x0 + pw, y0 + ph - c); ctx.lineTo(x0 + pw - c, y0 + ph);
          ctx.lineTo(x0 + c, y0 + ph); ctx.lineTo(x0, y0 + ph - c); ctx.lineTo(x0, y0 + c); ctx.closePath();
          ctx.fillStyle = 'rgba(16, 19, 28, 0.7)'; ctx.fill(); ctx.lineWidth = Math.max(1, u); ctx.strokeStyle = '#c99a4b'; ctx.stroke();
          ctx.font = f1; ctx.fillStyle = f.col; ctx.fillText(f.text, cx, y0 + 22 * u);
          if (f.sub) { ctx.font = f2; ctx.fillStyle = '#e4ddd0'; ctx.fillText(f.sub, cx, y0 + 40 * u); }
          ctx.restore(); continue;
        }
        if (f.text) { ctx.globalAlpha = 1 - k; word(ctx, f.text, f.x, f.y - k * 40, Math.round(26 * (f.h ?? 1)), f.col, '#1b2330', 4); ctx.globalAlpha = 1; continue; }
        if (f.kind === 'crag') { // crystal shot up through the plates: out in a blink, a moment still, then it sinks back
          const up = reduced() ? 1 : Math.min(1, f.t / 0.07) * (k > 0.6 ? 1 - ((k - 0.6) / 0.4) ** 2 : 1); at(f.x, f.y, 40); ctx.save(); ctx.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1;
          for (const [q, w, hh, r] of [[-0.42, 0.42, 0.75, -0.30], [0.44, 0.38, 0.62, 0.34], [0, 0.55, 1.25, 0.05 * Math.sin(f.a!)]]) shardShape(f.x + q * f.r, f.y + (q ? 2 : 8), f.r * w, f.r * 1.5 * hh * up, r, f.col);
          ctx.restore(); continue;
        }
        if (f.kind === 'shock') {
          // The hammer's shock: an arc of ember along the floor that runs out from the hero and fades (drawn flat, 0.8 tall).
          const R = f.r * (0.35 + 0.65 * (1 - (1 - k) ** 2));
          ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, 0.8); ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = f.col; ctx.lineWidth = 10 * (1 - k) + 2; ctx.beginPath(); ctx.arc(0, 0, R, f.a! - f.arc!, f.a! + f.arc!); ctx.stroke();
          ctx.globalAlpha = (1 - k) * 0.6; ctx.strokeStyle = '#fff4dc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R * 0.92, f.a! - f.arc! * 0.8, f.a! + f.arc! * 0.8); ctx.stroke();
          ctx.restore(); continue;
        }
        if (f.kind === 'beam') {
          // The rune beam: drawn in screen space between its two projected ends, a bright core inside a cyan glow.
          const A2 = scr(f.x, f.y, f.h ?? 40), ax = A2.x, ay = A2.y, B2 = scr(f.x2!, f.y2!, f.h2 ?? 40);
          ctx.save(); if (d3now) ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
          const sc = d3now ? Math.max(0.6, pj.k) : 1, fa = 1 - k * k;
          ctx.globalAlpha = fa * 0.45; ctx.strokeStyle = f.col; ctx.lineWidth = 16 * sc * (1 - k * 0.5); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(B2.x, B2.y); ctx.stroke();
          ctx.globalAlpha = fa * 0.9; ctx.lineWidth = 6 * sc; ctx.stroke();
          ctx.globalAlpha = fa; ctx.strokeStyle = '#effeff'; ctx.lineWidth = 2.5 * sc; ctx.stroke();
          // the rune node at the muzzle and the burn where it lands
          ctx.fillStyle = f.col; ctx.globalAlpha = fa * 0.8; ctx.beginPath(); ctx.arc(ax, ay, 7 * sc, 0, 7); ctx.arc(B2.x, B2.y, 9 * sc * (1 - k * 0.5), 0, 7); ctx.fill();
          ctx.restore(); continue;
        }
        if (f.kind === 'slash') {
          // A crescent sweeps across the arc: thick at the leading edge, fading behind it.
          // v16: swung at waist height (in 3D anchored 48 px above the hero's feet) and flattened, so it reads as a
          // horizontal sweep around the body; the warden's blade leaves a cyan edge behind the white lead.
          const sweep = Math.min(1, 0.3 + k * 1.8), a1 = f.a! - f.arc!, a2 = a1 + f.arc! * 2 * sweep, fa = 1 - k * k;
          at(f.x, f.y + 48, 48);
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(f.x, f.y); ctx.scale(1, 0.62);
          for (let i = 0; i < 4; i++) {
            const b = a2 - i * 0.22; if (b < a1) break;
            ctx.globalAlpha = fa * (0.95 - i * 0.2); ctx.strokeStyle = i === 0 ? '#ffffff' : i === 1 && h.cls === 'warden' ? '#3fe6ff' : f.col; ctx.lineWidth = (26 - i * 5) * (1 - k * 0.5);
            ctx.beginPath(); ctx.arc(0, 0, f.r * (0.8 - i * 0.04), Math.max(a1, b - 0.5), b); ctx.stroke();
          }
          ctx.restore(); continue;
        }
        if (f.kind === 'spark') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx! * 0.04, f.y - f.vy! * 0.04); ctx.stroke(); ctx.restore(); continue; }
        if (f.kind === 'muzzle') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G[f.col as 'gold' | 'teal' | 'violet'] ?? G.gold, f.x, f.y, f.r * (1 + 0.4 * k), 1 - k); ctx.restore(); continue; }
        if (f.kind === 'spawn') {
          // closes from 1.3x to 0.7x of its size as a disc fills under it, then flashes as the foe steps out
          const rm = reduced(), rr = f.r * (rm ? 1 : 1.3 - 0.6 * k), fade = k > 0.85 ? (1 - k) / 0.15 : Math.min(1, k / 0.1);
          ctx.save(); ctx.globalAlpha = fade * (0.18 + 0.32 * k); ctx.fillStyle = f.col; ctx.beginPath(); ctx.arc(f.x, f.y, rr * k, 0, 7); ctx.fill();
          ctx.globalAlpha = fade * 0.9; ctx.strokeStyle = f.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, rr, 0, 7); ctx.stroke(); ctx.restore(); continue;
        }
        if (f.kind === 'dust' || f.kind === 'poof') { ctx.globalAlpha = (1 - k) * 0.5; ctx.fillStyle = f.col; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.6 + k), 0, 7); ctx.fill(); ctx.globalAlpha = 1; continue; }
        if (f.kind === 'bolt') {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(f.x + 30, f.y - 420);
          for (let i = 1; i <= 7; i++) ctx.lineTo(f.x + (Math.random() - 0.5) * 40 * (1 - i / 7), f.y - 420 + i * 60); ctx.stroke(); ctx.restore(); continue;
        }
        ctx.globalAlpha = (1 - k) * 0.8; ctx.strokeStyle = f.col; ctx.fillStyle = f.col; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (f.ring ? 0.4 + k * 0.6 : 1), 0, 7); if (f.ring) ctx.stroke(); else { ctx.globalAlpha = (1 - k) * 0.25; ctx.fill(); }
        ctx.globalAlpha = 1;
      }
      // A crystal that has been struck shows how much it has left.
      for (const q of props) if (q.hp !== undefined && q.hp > 0 && q.hp < q.max! && vis(q.x, q.y)) { at(q.x, q.y, 70); ctx.fillStyle = '#141824'; ctx.fillRect(q.x - 22, q.y - 71, 44, 6); ctx.fillStyle = '#bfe9ff'; ctx.fillRect(q.x - 21, q.y - 70, 42 * q.hp / q.max!, 4); }
      if (r3 && d3 && P.hp > 0 && !snapDue) heroBar();
      ctx.restore();
      // v130: the breath before a superpower. Everything but the hero and the reach of the power sinks into the dark, and comes back.
      const cast = (performance.now() - castAt) / castMs, lit = castOn ?? P;
      if (d3 && cast >= 0 && cast < 1 && !reduced() && !snapDue) {
        const c = scr(lit.x, lit.y + 10), R = Math.max(80, Math.abs(scr(lit.x + castR, lit.y + 10).x - c.x)), g = ctx.createRadialGradient(c.x, c.y, R * 0.7, c.x, c.y, R * 1.5), a = 0.66 * (1 - cast * cast);
        g.addColorStop(0, 'rgba(6,8,16,0)'); g.addColorStop(1, `rgba(6,8,16,${a})`); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
      }
      // v16 dark room: everything but a pool of light around the hero sinks into the dark. Foes keep a faint ring in
      // their role colour, and whatever attacks lights its own way through (v124), so nothing that can hurt the hero hides in it.
      if (rt === 'dark' && !floorDone) {
        const c = scr(P.x, P.y + 28, 70), R = Math.min(W, H) * (d3 ? 0.36 : 0.3);
        ctx.save(); if (d3) ctx.setTransform(1, 0, 0, 1, 0, 0); else ctx.translate(shx - Math.round(cam.x), shy - Math.round(cam.y));
        const g = ctx.createRadialGradient(c.x, c.y, R * 0.45, c.x, c.y, R); g.addColorStop(0, 'rgba(6,7,12,0)'); g.addColorStop(1, 'rgba(6,7,12,.8)');
        if (d3) { // v82: a foe carries a faint light of its own, so its shape is seen in the dark and not only its ring
          const q = 4, D = (gloom ??= document.createElement('canvas')), w = Math.ceil(W / q), h = Math.ceil(H / q); if (D.width !== w || D.height !== h) { D.width = w; D.height = h; }
          const n = D.getContext('2d')!; n.setTransform(1, 0, 0, 1, 0, 0); n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, w, h); n.scale(1 / q, 1 / q); n.fillStyle = g; n.fillRect(0, 0, W + q, H + q); n.globalCompositeOperation = 'destination-out';
          for (const e of enemies) { if (e.dead || !vis(e.x, e.y)) continue; const f = scr(e.x, e.y, e.d.r), r = Math.max(46, e.d.r * 2.1), l = n.createRadialGradient(f.x, f.y, r * .3, f.x, f.y, r); l.addColorStop(0, 'rgba(0,0,0,.72)'); l.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = l; n.fillRect(f.x - r, f.y - r, r * 2, r * 2); }
          const lit = (x: number, y: number, up: number, r: number) => { if (!vis(x, y, 60)) return; const f = scr(x, y, up), l = n.createRadialGradient(f.x, f.y, r * .35, f.x, f.y, r); l.addColorStop(0, 'rgba(0,0,0,.95)'); l.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = l; n.fillRect(f.x - r, f.y - r, r * 2, r * 2); };
          for (const s2 of shots) if (s2.foe) lit(s2.x, s2.y, 34, 46); for (const z of haz) if (z.t <= z.t0) { lit(z.x, z.y, 0, z.r * 1.2); if (z.k === 'glob') { const k = 1 - z.t / z.t0; lit(z.sx! + (z.x - z.sx!) * k, z.sy! + (z.y - z.sy!) * k, 40 + Math.sin(Math.PI * k) * 150, 56); } } for (const z of spills) lit(z.x, z.y, 0, z.r * 1.3);
          for (const e of enemies) if (!e.dead && (e.intent || e.air || e.fuse || (e.chargeT ?? 0) > 0)) lit(e.x, e.y, e.d.r, Math.max(70, e.d.r * 3));
          ctx.drawImage(D, 0, 0, w * q, h * q);
        } else { ctx.fillStyle = g; ctx.fillRect(cam.x - 20, cam.y - 20, W + 40, H + 40); } ctx.restore();
        ctx.save(); if (!d3) ctx.translate(shx - Math.round(cam.x), shy - Math.round(cam.y));
        for (const e of enemies) { if (e.dead || !vis(e.x, e.y)) continue; at(e.x, e.y); ctx.strokeStyle = roleCol(e); ctx.globalAlpha = 0.75; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.d.r * 0.8, e.d.r, e.d.r * 0.38, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
        }
        if (!d3) { for (const z of spills) ffx.spill(z); drawHaz(); foeLights(0); for (const s2 of shots) if (s2.fs) ffx.shot(s2); }
        ctx.restore();
      }
      if (d3) {
        if (!vig) { vig = ctx.createRadialGradient(W / 2, H * 0.56, Math.min(W, H) * 0.5, W / 2, H * 0.56, Math.hypot(W, H) * 0.56); vig.addColorStop(0, 'rgba(8,10,16,0)'); vig.addColorStop(1, 'rgba(8,10,16,.42)'); }
        ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
      }
      if (thief) drawCoin();
      // screen space: arrows to big foes off screen, a red edge when hurt
      for (const e of enemies) {
        const big = e.d.boss || e.d.mini || e === thief || e.d.elite && e.k === 'brute'; if (e.dead || !big && !e.intent && !(e.fuse! > 0) || vis(e.x, e.y, -20)) continue; // v108: whoever is about to strike from out of sight is marked too
        const cx = cam.x + VW / 2, cy = cam.y + VH / 2, a = Math.atan2(e.y - cy, e.x - cx);
        const ex = clamp(W / 2 + Math.cos(a) * W, 30, W - 30), ey = clamp(H / 2 + Math.sin(a) * H, 150, H - 30);
        ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); if (!big) ctx.scale(0.72, 0.72); ctx.fillStyle = e === thief ? '#ffc247' : e.d.boss || !big ? '#ff6b5b' : '#ffb35c'; ctx.strokeStyle = '#1b2330'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -13); ctx.lineTo(-4, 0); ctx.lineTo(-10, 13); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      if (!o.trial && P.hp > 0 && P.hp < P.max * 0.3) { // v47: low health, a red edge that leaves the fight readable and does not blink
        if (!low) { low = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.5, W / 2, H / 2, Math.hypot(W, H) * 0.52); low.addColorStop(0, 'rgba(200,24,36,0)'); low.addColorStop(0.62, 'rgba(200,24,36,0)'); low.addColorStop(1, 'rgba(200,24,36,.42)'); }
        ctx.fillStyle = low; ctx.fillRect(0, 0, W, H);
      }
      if (hurtT > 0 && from108 !== undefined) { // v108: the edge reddens on the side the blow came from
        const hx = W / 2 + Math.cos(from108) * W * 0.62, hy = H / 2 + Math.sin(from108) * H * 0.56, g = ctx.createRadialGradient(hx, hy, 0, hx, hy, Math.min(W, H) * 0.62); g.addColorStop(0, `rgba(226,34,44,${Math.min(0.9, hurtT * 4.2) * hurtK})`); g.addColorStop(1, 'rgba(226,34,44,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
      else if (hurtT > 0) { ctx.fillStyle = `rgba(220,30,40,${Math.min(0.35, hurtT * 2)})`; ctx.fillRect(0, 0, W, 10); ctx.fillRect(0, H - 10, W, 10); ctx.fillRect(0, 0, 10, H); ctx.fillRect(W - 10, 0, 10, H); }
      if (surgeT > 0) { ctx.fillStyle = `rgba(255,107,91,${Math.min(0.25, surgeT / 8)})`; ctx.fillRect(0, 0, W, 8); }
      if (fade > 0 && reduced()) { ctx.fillStyle = `rgba(11,13,20,${Math.min(1, (0.4 - Math.abs(fade - 0.2)) / 0.2)})`; ctx.fillRect(0, 0, W, H); }
      else if (fade > 0) {
        // The rift's iris: it shuts on the hero in the gate, then opens from where he steps out.
        const half = FADE() / 2, k = Math.abs(fade - half) / half, q = scr(P.x, P.y - 24), R = Math.hypot(Math.max(q.x, W - q.x), Math.max(q.y, H - q.y)) * (fade > half ? k * k : k ** 1.7), u = pxK;
        ctx.save(); if (d3) ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#0a0c16'; ctx.beginPath(); ctx.rect(-2, -2, W + 4, H + 4); ctx.moveTo(q.x + Math.max(0.1, R), q.y); ctx.arc(q.x, q.y, Math.max(0.1, R), 0, Math.PI * 2); ctx.fill('evenodd');
        const lip = Math.min(1, R / (30 * u)); for (const [w, a] of [[26, 0.16], [12, 0.35], [3, 1]]) { ctx.globalAlpha = a * lip; ctx.strokeStyle = a === 1 ? '#c8fff4' : '#3fe6d0'; ctx.lineWidth = w * u; ctx.beginPath(); ctx.arc(q.x, q.y, R, 0, 7); ctx.stroke(); }
        ctx.restore();
      }
      if (d3) {
        // The gate: bars down while the room is shut (and slammed by the guardian's entrance), lit once it opens.
        const lift = !roomOpen ? 0 : reduced() ? 1 : Math.min(1, Math.max(0, clearT) / (r3!.hasLoot ? 0.95 : 0.3)), lit = !roomOpen || !gated() ? 0 : reduced() ? 1 : Math.min(1, Math.max(0, clearT - 0.5) / 0.25);
        const slam = isBigRoom() && introT > 0 && !reduced() ? Math.min(1, (1.2 - introT) / 0.25) ** 2 : 1;
        r3!.gate((1 - lift) * slam, lit, roomOpen && gated(), !roomOpen ? 0 : reduced() || clearT > 1.2 ? 1 : clamp((clearT - 0.05) / 0.6, 0.001, 1));
        r3!.render(); if (snapDue) keepMoment();
      }
    }
    // 3D mode: the lit gate's glow and the arrow over it stay in the 2D layer (the bars are geometry).
    function drawGateGlow() {
      const lit = !roomOpen || !gated() ? 0 : reduced() ? 1 : Math.min(1, Math.max(0, clearT - 0.5) / 0.25);
      if (lit <= 0) return;
      at(DOOR.x, ROOM_TOP);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.teal, DOOR.x, 80, 120, 0.5 * lit); stamp(G.teal, DOOR.x, 60, 70, 0.9 * lit); ctx.restore();
      ctx.globalAlpha = lit; ctx.fillStyle = '#7cf3d4'; ctx.beginPath(); const ay = ROOM_TOP + 40; ctx.moveTo(DOOR.x, ay - 22); ctx.lineTo(DOOR.x + 18, ay); ctx.lineTo(DOOR.x - 18, ay); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    }
    // The room: dark stone walls around a floor, a gate in the top wall that opens when the room is clear.
    function drawRoom() {
      ctx.fillStyle = '#0b0d14';
      if (cam.x < 0) ctx.fillRect(cam.x - 2, cam.y - 2, -cam.x + 2, H + 4);
      if (cam.x + W > WW) ctx.fillRect(WW, cam.y - 2, cam.x + W - WW + 2, H + 4);
      if (cam.y < 0) ctx.fillRect(cam.x - 2, cam.y - 2, W + 4, -cam.y + 2);
      if (cam.y + H > WH) ctx.fillRect(cam.x - 2, WH, W + 4, cam.y + H - WH + 2);
      // v12: the room has volume. The camera looks down from the south, so the far wall shows a tall face,
      // the side walls show their tops and a sliver of inner face, and the near wall is a low ledge.
      const CAP = 28, FB = ROOM_TOP, SW = 34, gx = DOOR.x - DOOR.w / 2, gr = DOOR.x + DOOR.w / 2;
      const plates = (x: number, y: number, w: number, hh: number, a: string, b: string) => { ctx.fillStyle = a; ctx.fillRect(x, y, w, hh);
        for (let yy = y; yy < y + hh; yy += 40) for (let xx = x + ((Math.round(yy / 40)) % 2 ? 30 : 0); xx < x + w; xx += 60) {
          const pw = Math.min(56, x + w - xx - 2), ph = Math.min(36, y + hh - yy - 2); if (pw < 4 || ph < 4) continue;
          ctx.fillStyle = b; ctx.fillRect(xx + 2, yy + 2, pw, ph); ctx.fillStyle = '#ffffff10'; ctx.fillRect(xx + 2, yy + 2, pw, 2); } };
      // floor shading: ambient occlusion where the deck meets the walls
      const ao = (x: number, y: number, w: number, hh: number, x2: number, y2: number, a: number) => { const g = ctx.createLinearGradient(x, y, x2, y2); g.addColorStop(0, `rgba(5,7,12,${a})`); g.addColorStop(1, 'rgba(5,7,12,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, hh); };
      ao(SW, FB, WW - 2 * SW, 90, SW, FB + 90, 0.75); ao(SW, FB, 70, WH - FB, SW + 70, FB, 0.6); ao(WW - SW - 70, FB, 70, WH - FB, WW - SW, FB, 0.6); ao(SW, WH - 30 - 50, WW - 2 * SW, 50, SW, WH - 30, 0.55);
      // the far wall: a tall gothic face with recessed arches lit by rune light
      const face = (x0: number, x1: number) => {
        if (x1 - x0 < 4) return;
        const g = ctx.createLinearGradient(0, CAP, 0, FB); g.addColorStop(0, '#2b3240'); g.addColorStop(1, '#161a23'); ctx.fillStyle = g; ctx.fillRect(x0, CAP, x1 - x0, FB - CAP);
        for (let ax = x0 + 26; ax + 60 < x1; ax += 96) {
          ctx.fillStyle = '#0d1017'; ctx.beginPath(); ctx.moveTo(ax, FB - 14); ctx.lineTo(ax, CAP + 46); ctx.quadraticCurveTo(ax + 30, CAP + 4, ax + 60, CAP + 46); ctx.lineTo(ax + 60, FB - 14); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#9c7e3c'; ctx.lineWidth = 2; ctx.stroke();
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.teal, ax + 30, CAP + 64, 34, 0.35); ctx.restore();
          ctx.fillStyle = '#3fe6ff'; ctx.fillRect(ax + 28, CAP + 40, 4, 34);
          ctx.fillStyle = '#3a4252'; ctx.fillRect(ax + 66, CAP + 6, 22, FB - CAP - 10); ctx.fillStyle = '#ffffff12'; ctx.fillRect(ax + 66, CAP + 6, 4, FB - CAP - 10);
        }
        ctx.fillStyle = '#9c7e3c'; ctx.fillRect(x0, FB - 8, x1 - x0, 4); ctx.fillStyle = '#0b0d14'; ctx.fillRect(x0, FB - 4, x1 - x0, 4);
      };
      face(SW, gx); face(gr, WW - SW);
      plates(0, 0, gx, CAP, '#1a1f29', '#323a49'); plates(gr, 0, WW - gr, CAP, '#1a1f29', '#323a49');
      // side walls: tops plus a thin inner face that leans toward the camera
      for (const [x, dir] of [[0, 1], [WW - SW, -1]] as [number, number][]) {
        plates(x, CAP, SW, WH - CAP, '#1a1f29', '#2c3341');
        const fx = dir > 0 ? SW : WW - SW - 12, g = ctx.createLinearGradient(fx, 0, fx + 12, 0);
        g.addColorStop(0, dir > 0 ? '#202632' : '#0e1118'); g.addColorStop(1, dir > 0 ? '#0e1118' : '#202632'); ctx.fillStyle = g; ctx.fillRect(fx, FB, 12, WH - FB - 30);
        for (let y = FB + 120; y < WH - 80; y += 220) { ctx.fillStyle = '#9c7e3c'; ctx.fillRect(x + 8, y, SW - 16, 6); ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.teal, x + SW / 2, y + 3, 18, 0.5); ctx.restore(); }
      }
      // the near wall: a low ledge with a brass lip
      plates(0, WH - 30, WW, 30, '#1a1f29', '#2c3341'); ctx.fillStyle = '#9c7e3c'; ctx.fillRect(SW, WH - 32, WW - 2 * SW, 3);
      ctx.fillStyle = 'rgba(63,230,255,.3)'; ctx.fillRect(SW, FB, WW - 2 * SW, 2);
      // the gate: an arch cut through the far wall
      ctx.fillStyle = roomOpen ? '#0b2a2a' : '#0b0d14'; ctx.beginPath(); ctx.moveTo(gx, FB); ctx.lineTo(gx, CAP + 30); ctx.quadraticCurveTo(DOOR.x, -24, gr, CAP + 30); ctx.lineTo(gr, FB); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#c9a04a'; ctx.lineWidth = 5; ctx.stroke();
      // Clear: the bars lift over 0.3 s, then (once the loot has landed) the gate lights teal. No idle motion after that.
      const lift = !roomOpen ? 0 : reduced() ? 1 : Math.min(1, Math.max(0, clearT) / 0.3), lit = !roomOpen || !gated() ? 0 : reduced() ? 1 : Math.min(1, Math.max(0, clearT - 0.5) / 0.25);
      if (lit > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.teal, DOOR.x, 80, 120, 0.5 * lit); stamp(G.teal, DOOR.x, 60, 70, 0.9 * lit); ctx.restore();
        ctx.globalAlpha = lit; ctx.fillStyle = '#7cf3d4'; ctx.beginPath(); const ay = FB + 40; ctx.moveTo(DOOR.x, ay - 22); ctx.lineTo(DOOR.x + 18, ay); ctx.lineTo(DOOR.x - 18, ay); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      }
      // The guardian's gate slams down in its first 0.25 s.
      const slam = isBigRoom() && introT > 0 && !reduced() ? Math.min(1, (1.2 - introT) / 0.25) ** 2 : 1;
      if (lift < 1) { const bot = 14 + (FB - lift * (FB - 14) - 14) * slam; ctx.strokeStyle = '#8a7440'; ctx.lineWidth = 6; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(gx + i * DOOR.w / 5, 14); ctx.lineTo(gx + i * DOOR.w / 5, bot); ctx.stroke(); } }
    }
    // v14 shadows with volume: each figure casts its own silhouette onto the floor, skewed away from the forge light
    // (upper left), so the shadow moves with every step, swing and hop. A soft contact shadow grounds the feet.
    const shCan = document.createElement('canvas'), shCtx = shCan.getContext('2d')!, shCache = new Map<CanvasImageSource, HTMLCanvasElement>();
    function silhouette(src: CanvasImageSource, w: number, h: number, live: boolean) {
      const nat = src as HTMLImageElement, W = Math.max(1, Math.ceil(live ? w : nat.naturalWidth || w)), H = Math.max(1, Math.ceil(live ? h : nat.naturalHeight || h));
      let c = live ? shCan : shCache.get(src);
      if (c && !live) return c;
      if (!c) { c = document.createElement('canvas'); shCache.set(src, c); }
      c.width = W; c.height = H; const x = c === shCan ? shCtx : c.getContext('2d')!;
      x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; x.drawImage(src, 0, 0, W, H);
      x.globalCompositeOperation = 'source-in'; x.fillStyle = '#05060a'; x.fillRect(0, 0, W, H); return c;
    }
    // The contact shadow is one soft disc rendered once and stretched, not a new gradient per figure per frame.
    const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })();
    function contact(x: number, y: number, rx: number, ry: number, a: number) { ctx.globalAlpha = a; ctx.drawImage(blob, x - rx, y - ry, rx * 2, ry * 2); ctx.globalAlpha = 1; }
    /** src drawn w x h with its feet at footY (fraction of h from the top); gx, gy is the ground point under the feet. */
    function castShadow(src: CanvasImageSource, gx: number, gy: number, w: number, h: number, foot: number, lift: number, flip: number, live = false) {
      const sil = silhouette(src, w, h, live), fade = Math.max(0.25, 1 - lift / 60);
      ctx.save(); ctx.translate(gx + lift * 0.35, gy + lift * 0.2);
      ctx.transform(1, 0, -0.5, -0.4, 0, 0); ctx.scale(flip, 1);
      ctx.globalAlpha = 0.36 * fade; ctx.drawImage(sil, -w / 2, -h * foot, w, h);
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function drawFoe(e: Enemy) {
      const im = eImg[e.d.art], s = e.d.r * 3.1 * (e.d.boss || e.big === 'boss' ? 1.28 : e.d.mini || e.big ? 1.18 : 1), fly = e.d.fly;
      const hover = fly ? 26 + (reduced() ? 0 : Math.sin(e.t * 5 + e.max) * 6) : 0;
      if (r3) { drawFoe3D(e, im, s, hover); return; }
      contact(e.x, e.y + e.d.r * 0.8, e.d.r * (fly ? 0.75 : 1.1) * (fly ? 0.8 : 1), e.d.r * 0.36, fly ? 0.3 : 0.55);
      // Role reads from the solid rim colour on the sprite; elites also stand in a gold ring.
      if (!e.dead && e.d.elite) { ctx.strokeStyle = '#ffc247'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.d.r * 0.8, e.d.r * 1.1, e.d.r * 0.4, 0, 0, 7); ctx.stroke(); }
      if (im.complete && im.naturalWidth) {
        // v12 gait: the step follows the distance walked, not the clock, so a foe that stops stands still,
        // and it faces the way it moves (turning smoothly), not always the hero.
        const g = e as Enemy & { gx?: number; gy?: number; gp?: number; gs?: number; fx?: number };
        const moved = g.gx === undefined ? 0 : Math.hypot(e.x - g.gx, e.y - g.gy!), dirx = g.gx === undefined ? 0 : e.x - g.gx;
        g.gx = e.x; g.gy = e.y; g.gp = (g.gp ?? e.max) + moved * (fly ? 0.05 : 0.11); g.gs = (g.gs ?? 0) * 0.85 + Math.min(1, moved / 3) * 0.15;
        g.fx = (g.fx ?? (P.x < e.x ? -1 : 1)); if (Math.abs(dirx) > 0.4) g.fx += (Math.sign(dirx) - g.fx) * 0.25; else if (!moved) g.fx += ((P.x < e.x ? -1 : 1) - g.fx) * 0.05;
        const flip = g.fx >= 0 ? Math.max(0.15, g.fx) : Math.min(-0.15, g.fx), ar = im.naturalHeight / im.naturalWidth;
        const still = reduced() || e.stun > 0 || (e.hold ?? 0) > 0, step = still ? 0 : Math.sin(g.gp) * g.gs, breathe = still ? 0 : Math.sin(e.t * 2.4 + e.max) * (1 - g.gs);
        const hop = fly ? 0 : Math.abs(step) * 7;
        if (!e.emerge && !e.dead) { const sh = s * ar; castShadow(im, e.x, e.y + e.d.r * 0.8, s, sh, Math.min(1, (sh / 2 + e.d.r * 1.1) / sh), hover + hop, flip); }
        ctx.save(); ctx.translate(e.x, e.y - hover - hop); ctx.scale(flip, 1); ctx.rotate((fly ? step * 0.05 : step * 0.07) + g.gs * 0.08);
        // landing squash at the bottom of each step, a slow breath when standing
        const land = fly ? 0 : Math.max(0, 1 - Math.abs(step) * 3) * g.gs;
        ctx.scale(1 + land * 0.06 + breathe * 0.015, 1 - land * 0.07 + breathe * 0.02);
        // Tells and reactions: a wind-up crouches and trembles, a leap or charge stretches along the move, a hit squashes back.
        if (!still && e.intent) { const k = Math.min(1, 1 - (e.intentT ?? 0) / (e.tellD ?? 0.8)); ctx.translate(Math.sin(e.t * 60) * 2 * k, 0); ctx.scale(1 + 0.12 * k, 1 - 0.12 * k); }
        if (!still && (e.chargeT ?? 0) > 0) ctx.scale(1.18, 0.86);
        if (!still && (e.rec ?? 0) > 0) ctx.scale(1.05, 0.94);
        if (!still && (e.hitFlash ?? 0) > 0) { const k = (e.hitFlash ?? 0) / 0.12; ctx.scale(1 - 0.1 * k, 1 + 0.06 * k); }
        if (e.emerge) { const k = 1 - e.emerge / 0.9; ctx.globalAlpha = k; ctx.scale(0.4 + 0.6 * k, 0.4 + 0.6 * k); }
        if (e.dead) { const k = Math.max(0, (e.pop ?? 0) / (e.pop0 ?? 0.14)); ctx.scale(0.3 + k * 0.9, 0.3 + k * 0.9); }
        const rim = rimOf(e.d.art, s, roleCol(e)); if (rim) { const k = s / im.naturalWidth; ctx.drawImage(rim.c, -s / 2 - rim.pad * k, -s * ar / 2 - e.d.r * 0.3 - rim.pad * k, rim.c.width * k, rim.c.height * k); }
        if (e.g && e.g.filter !== 'none') ctx.filter = e.g.filter;
        ctx.drawImage(im, -s / 2, -s * ar / 2 - e.d.r * 0.3, s, s * ar); ctx.filter = 'none';
        const fl = e.dead ? 0.9 : Math.min(1, (e.hitFlash ?? 0) / 0.1) * 0.75;
        if (fl > 0) { const sc = silOf(e.d.art); if (sc) { ctx.globalAlpha = fl; ctx.drawImage(sc, -s / 2, -s * ar / 2 - e.d.r * 0.3, s, s * ar); } }
        ctx.restore();
      } else { ctx.fillStyle = '#2f8f86'; ctx.beginPath(); ctx.arc(e.x, e.y, e.d.r, 0, 7); ctx.fill(); }
      if (!e.d.boss && !e.d.mini && e.hp < e.max && !e.dead) { const bw = Math.max(40, e.d.r * 2); ctx.fillStyle = '#141824'; ctx.fillRect(e.x - bw / 2 - 1, e.y - hover - e.d.r * 1.6 - 1, bw + 2, 7); ctx.fillStyle = '#ff5d6c'; ctx.fillRect(e.x - bw / 2, e.y - hover - e.d.r * 1.6, bw * Math.max(0, e.hp / e.max), 5); }
      if (e.stun > 0) { ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y - hover - e.d.r * 1.3, 8, 0, 7); ctx.stroke(); }
      // Cinder hex burns show as a low flame, Rimebound chill as a pale frost ring.
      if (!e.dead && (e.burnT ?? 0) > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.fire, e.x, e.y - hover, e.d.r * 1.1, 0.45); ctx.restore(); }
      if (!e.dead && (e.chill ?? 0) > 0) { ctx.strokeStyle = 'rgba(191,233,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.d.r * 0.8, e.d.r * 0.95, e.d.r * 0.34, 0, 0, 7); ctx.stroke(); }
    }
    // v15b: the foe as an upright figure in the 3D room, FOE_K times its 2D size, standing on the same feet. It walks in
    // the vertex shader (room3d.ts): rift.ts hands over the gait phase (from distance walked, a stride that scales with the
    // body), how hard it is moving, the wind-up of a tell, the recoil of a hit and a breath when still. With reduced motion,
    // or while stunned, it only slides. The marks over it (health, stun, fuse, burn) stay in the 2D layer.
    const pose: import('./room3d').FoePose = { art: 0, col: '', x: 0, top: 0, w: 0, h: 0, lift: 0, flip: 1, rot: 0, sx: 1, sy: 1, alpha: 1, flash: 0, ring: '', ringRx: 0, ringRy: 0, ringY: 0,
      phase: 0, stride: 0, crouch: 0, recoil: 0, breathe: 0, time: 0 };
    // v35: the jointed figure of a foe (foes3d.ts). This only reads the fight's state; all the bending happens there.
    const fig: NonNullable<import('./room3d').FoePose['fig']> = { x: 0, y: 0, dx: 0, dy: 1, r: 10, act: '', wind: 0, since: 9, charging: false, hit: 0, kx: 0, ky: 0, slump: 0, born: 1, gone: 0, dt: 0, still: false };
    const SWELL = 0.3, isSmall = (e: Enemy) => !e.d.boss && !e.d.mini && !e.d.elite && e.d.r <= 28;
    const drawnBack = (e: Enemy): [number, number] => { const g = e as Enemy & { hdx?: number; hdy?: number; coil?: number }, c = reduced() ? 0 : 17 * (g.coil ?? 0); return [-(g.hdx ?? 0) * c, -(g.hdy ?? 1) * c * 0.8]; };
    /** the foe where its body is drawn, for the light of its wind-up */
    const atCoil = (e: Enemy): Enemy => { if (!((e as Enemy & { coil?: number }).coil! > 0.01)) return e; const [bx, by] = drawnBack(e), q = Object.create(e) as Enemy; q.x = e.x + bx; q.y = e.y + by; return q; };
    /** Ground covered by one step (half a gait cycle) in footprint radii: long-legged runners stride, bugs scuttle. */
    const STEP: Record<number, number> = { 0: 1.5, 1: 2.9, 2: 1.7, 3: 2.6, 4: 1.2, 6: 1.9, 8: 1.3, 10: 1.7, 11: 1.6, 12: 2.2, 14: 1.7, 15: 1.4, 16: 1.5, 17: 1.8, 30: 2.2, 31: 2.1, 32: 1.4, 33: 1.4, 34: 1.3, 35: 1.2, 37: 3.4 };
    function drawFig(e: Enemy, hover: number, K: number): [number, number] {
      const g = e as Enemy & { gx?: number; gy?: number; gp?: number; gs?: number; hdx?: number; hdy?: number; wasIntent?: string; rn?: number; coil?: number; up?: number };
      const still = reduced(), froze = e.stun > 0, r = e.d.r * (e.d.boss || e.big === 'boss' ? 1.05 : 1);
      const mx = g.gx === undefined ? 0 : e.x - g.gx, my = g.gx === undefined ? 0 : e.y - g.gy!, moved = Math.hypot(mx, my);
      const big = e.d.boss || e.d.mini, stepPx = (STEP[e.d.art] ?? 1.7) * r * (big ? 0.95 : 1), full = Math.max(0.3, e.d.spd * frameDt * 0.55);
      g.gx = e.x; g.gy = e.y; const back = e.look && mx * (g.hdx ?? 0) + my * (g.hdy ?? 1) < 0 ? -1 : 1; g.rn = (g.rn ?? 0) + ((e.run || (e.chargeT ?? 0) > 0 ? 1 : 0) - (g.rn ?? 0)) * (1 - Math.exp(-frameDt * 7));
      if (moved < 60 && !e.air && !e.dig) g.gp = (g.gp ?? e.max) + back * Math.min(moved / (stepPx * (1 + 0.35 * g.rn)) * Math.PI, 19 * frameDt + 1e-6); // longer steps at a run, backward steps when it backs off
      g.gs = froze ? 0 : frameDt > 0 ? Math.min(1, moved / full) : g.gs ?? 0;
      // Heading: the way it walks, but it squares up to the hero (or its locked line) to attack and right after.
      const run = (e.chargeT ?? 0) > 0, busy = run || !!e.air || !!e.dig || !!e.spin || !!e.chan, face = !!e.intent || busy || !!e.look || (e.rec ?? 0) > 0 || !!e.fuse || moved < 0.2 || !!e.emerge;
      const tx = face ? (e.vx !== undefined && (e.intent || run || e.air || e.chan) ? e.vx : P.x - e.x) : mx, ty = face ? (e.vy !== undefined && (e.intent || run || e.air || e.chan) ? e.vy : P.y - e.y) : my, tl = Math.hypot(tx, ty) || 1, kh = 1 - Math.exp(-frameDt * (face ? 14 : 6));
      if (!e.dead && !froze) { g.hdx = (g.hdx ?? tx / tl) + (tx / tl - (g.hdx ?? 0)) * (g.hdx === undefined ? 0 : kh); g.hdy = (g.hdy ?? ty / tl) + (ty / tl - (g.hdy ?? 0)) * (g.hdy === undefined ? 0 : kh); }
      // the attack: its wind-up, then the time since it let go
      const act = (e.fuse ? 'fuse' : e.intent === 'combo' && e.combo === 2 ? 'combo2' : e.intent ?? '') as typeof fig.act;
      if (act) { g.lastAct = act; g.since = 9; } else if (g.wasIntent && !e.dead) g.since = 0; else g.since = Math.min(9, (g.since ?? 9) + frameDt);
      g.wasIntent = act;
      if ((e.hitFlash ?? 0) > 0 && e.kbx !== undefined) { g.hx = e.kbx; g.hy = e.kby; }
      const dur = e.pop0 ?? 0.5, gone = e.dead ? Math.max(0, Math.min(1, 1 - (e.pop ?? dur) / dur)) : 0, kb = still || !e.kbT ? 0 : 6 * K * Math.pow(e.kbT / 0.12, 3), shiver = !still && e.intent && (e.intentT ?? 0) < (e.tellD ?? 0.8) * 0.33 ? Math.sin(e.t * 62) * 1.3 : 0;
      fig.x = e.x + shiver + kb * (e.kbx ?? 0) + (e.dead && !still ? (g.hx ?? 0) * 26 * (1 - (1 - gone) ** 2) : 0); fig.y = e.y + e.d.r * 0.8 + kb * (e.kby ?? 0) * 0.6 + (e.dead && !still ? (g.hy ?? 0) * 18 * (1 - (1 - gone) ** 2) : 0);
      fig.dx = g.hdx ?? 0; fig.dy = g.hdy ?? 1; fig.r = r; fig.act = (act || g.lastAct || '') as typeof fig.act; fig.wind = e.fuse ? Math.max(0.05, Math.min(1, 1 - e.fuse / 0.8)) : e.intent ? Math.max(0.02, Math.min(1, 1 - (e.intentT ?? 0) / (e.tellD ?? 0.8))) : 0;
      fig.since = g.since ?? 9; fig.charging = busy; fig.run = still ? 0 : g.rn ?? 0; fig.hit = e.dead ? Math.max(0, 1 - gone * 9) : Math.min(1, (e.hitFlash ?? 0) / 0.09); fig.kx = g.hx ?? 0; fig.ky = g.hy ?? 0; fig.slump = (e.rec ?? 0) > 0 && (g.since ?? 9) > 0.3 ? 1 : 0;
      // v125: a small body is a few millimetres on a phone, too little for a pose to be read. So the whole of it winds up:
      // it draws back from the hero and swells, a biter rises off the floor on the last beat, and at the blow it is let go.
      const last = fig.wind > 0 ? clamp((fig.wind - 0.74) / 0.2, 0, 1) : 0, want = fig.wind > 0 && isSmall(e) ? still ? 0.5 : 0.6 * clamp(fig.wind / 0.45, 0, 1) + 0.4 * last : 0;
      g.coil = !e.dead && fig.wind > 0 ? want : still ? 0 : (g.coil ?? 0) * Math.exp(-frameDt * 14); // with less motion asked for: one still, larger size, and no drawing back
      if (g.coil > 0.01) { const [bx, by] = drawnBack(e); fig.x += bx; fig.y += by; fig.r = r * (1 + SWELL * g.coil); }
      fig.born = e.emerge ? (still ? 1 : Math.max(0, 1 - e.emerge / 0.9)) : 1; fig.gone = gone; fig.dt = frameDt; fig.still = still;
      pose.art = e.d.art; pose.col = e.d.elite || big || e.echo !== undefined ? '' : `h${FLOOR_HUE[(o.depth - 1) % 10]}`; const lift = e.air ? (still ? 30 : 150) * Math.sin(Math.PI * (1 - e.air / 0.5)) : e.k === 'imp' ? hover : e.k === 'gargoyle' ? ((e.chargeT ?? 0) > 0 ? 34 * Math.min(1, e.chargeT! / 0.18) : hover * 0.7 + (e.intent && !still ? 34 * fig.wind : 0)) * ((e.rec ?? 0) > 0 ? 0.25 : 1) : e.k === 'shard' && !still ? (fig.wind > 0 ? 16 * last * (2 - last) : run ? 16 : 0) : 0; pose.lift = lift * Math.max(0, 1 - (gone / FLOOR_AT) ** 2);
      g.up = pose.lift + (g.coil > 0.01 ? r3!.figTop(e.d.art, r) * SWELL * g.coil : 0); pose.phase = g.gp ?? 0; pose.stride = run ? 1 : g.gs; pose.time = still ? 0 : e.t; pose.flash = e.dead ? Math.max(0, 0.8 - gone * 4) : fig.hit * (big ? (e.d.art >= 14 && e.d.art <= 27 ? 0.03 : 0.3) : 0.8); if (e.echo !== undefined) pose.flash = Math.max(pose.flash, 0.13); /* glass: paler than the one it copies */ pose.burn = e.dead ? 1 : 0;
      const chill = !e.dead && (e.chill ?? 0) > 0;
      pose.ring = e.dead || e.emerge || e.echo !== undefined ? '' : chill ? '#bfe9ff' : (e.rec ?? 0) > 0 ? '#e6eefa' : roleCol(e); pose.ringRx = e.d.r * K * (chill ? 0.95 : 1.1); pose.ringRy = pose.ringRx * 0.78;
      pose.stun = froze && !e.dead ? (still ? 0.001 : 0.001 + e.t * 4) : 0; pose.fig = fig; r3!.foe(e, pose); pose.fig = undefined;
      const bottom = e.y + e.d.r * 0.8; return [bottom - r3!.figTop(e.d.art, r) - lift, bottom];
    }
    function drawFoe3D(e: Enemy, im: HTMLImageElement, s: number, hover: number) {
      const fly = e.d.fly, K = r3!.foeK * (e.d.boss || e.big === 'boss' ? 0.82 : e.d.mini || e.big ? 0.86 : 1); // guardians are already large
      at(e.x, e.y);
      let top = e.y - hover - e.d.r * 1.6 * K, bottom = e.y;
      if (r3!.hasFig(e.d.art)) { [top, bottom] = drawFig(e, hover, K); at(e.x, bottom, bottom - top); }
      else if (im.complete && im.naturalWidth) {
        const g = e as Enemy & { gx?: number; gy?: number; gp?: number; gs?: number; fx?: number; vxs?: number; fsg?: number; fht?: number };
        const moved = g.gx === undefined ? 0 : Math.hypot(e.x - g.gx, e.y - g.gy!), dirx = g.gx === undefined ? 0 : e.x - g.gx;
        const ar = im.naturalHeight / im.naturalWidth, still = reduced() || e.stun > 0 || (e.hold ?? 0) > 0;
        // v27 (animation review): one step is 0.3 of the figure's height, so the painted feet keep pace with the ground
        // (slide was ~40% after the v26 shrink); the legs never cycle faster than 16 rad/s (charges used to strobe).
        const hFig = s * ar * K, rate = fly ? 0.05 * Math.sqrt(24 / e.d.r) / K : Math.PI / (0.3 * Math.max(8, hFig)), full = Math.max(0.4, e.d.spd * frameDt * 0.6);
        const kS = frameDt > 0 ? 1 - Math.exp(-frameDt * 12) : 0, kF = frameDt > 0 ? 1 - Math.exp(-frameDt * 14) : 0;
        g.gx = e.x; g.gy = e.y; g.gp = (g.gp ?? e.max) + Math.min(moved * rate, 16 * frameDt + 1e-6); g.gs = (g.gs ?? 0) + (Math.min(1, moved / full) - (g.gs ?? 0)) * kS;
        // Facing follows the smoothed sideways speed and turns only once the new side has held for a quarter second, so
        // the weave never flips a figure back and forth; a turn eases through edge-on (|flip| down to 0.12) in ~0.15 s.
        // Winding up, charging or recovering, a foe faces the hero.
        if (frameDt > 0) g.vxs = (g.vxs ?? 0) + (dirx / frameDt - (g.vxs ?? 0)) * kF;
        const locked = !!e.intent || (e.chargeT ?? 0) > 0 || (e.rec ?? 0) > 0;
        const want = locked || !moved ? (P.x < e.x ? -1 : 1) : Math.abs(g.vxs ?? 0) > 0.35 * e.d.spd ? Math.sign(g.vxs!) : (g.fsg ?? (P.x < e.x ? -1 : 1));
        if (want !== g.fsg) { g.fht = (g.fht ?? 0) + frameDt; if (g.fht >= (locked ? 0.06 : 0.25) || g.fsg === undefined) { g.fsg = want; g.fht = 0; } } else g.fht = 0;
        g.fx = g.fx ?? g.fsg!; g.fx += (g.fsg! - g.fx) * kF;
        const gs = still ? 0 : g.gs ?? 0;
        let sx = 1, sy = 1, jx = 0, alpha = 1, crouch = 0;
        // v16 attack poses: the tell crouches and rears back (a shooter leans further back), trembling in its last
        // third; the strike stretches along the lunge; a spit recoils; the recovery slumps a little (open to hits).
        if (!still && e.intent) { const k = Math.min(1, 1 - (e.intentT ?? 0) / (e.tellD ?? 0.8)); jx = k > 0.66 ? Math.sin(e.t * 60) * 1.5 * k : 0; crouch = k * (RANGED.has(e.k) ? 0.7 : 1); }
        if (!still && (e.chargeT ?? 0) > 0) { sx *= 1.14; sy *= 0.9; crouch = Math.max(crouch, 0.4); jx += Math.sin(e.t * 70) * 2; }
        if (!still && (e.rec ?? 0) > 0) { crouch = Math.max(crouch, 0.3); sy *= 0.97; }
        // v20 body motion (owner: foes slid): the whole figure bounces on each step and rolls side to side as it walks,
        // squashes as a foot lands and stretches as it pushes off; standing, it sways and breathes; the strike after a
        // tell snaps forward and up; a hit squashes it and knocks it back. One light track per foe (strikeT, kick).
        const gx = e as Enemy & { lastTell?: number; strikeT?: number; kick?: number }, ph = g.gp ?? 0;
        let bounce = 0, roll = 0, lunge = 0;
        if (!still) {
          const tellK = e.intent ? Math.min(1, 1 - (e.intentT ?? 0) / (e.tellD ?? 0.8)) : 0;
          if (!e.intent && (gx.lastTell ?? 0) > 0.7) gx.strikeT = 0.22;
          gx.lastTell = tellK;
          if ((gx.strikeT ?? 0) > 0) { gx.strikeT = Math.max(0, gx.strikeT! - frameDt); const u = 1 - gx.strikeT / 0.22, k = u < 0.27 ? u / 0.27 : Math.pow(1 - (u - 0.27) / 0.73, 3); sy *= 1 + 0.16 * k; sx *= 1 - 0.08 * k; lunge = 10 * K * k; crouch = 0; }
          if (!fly) { bounce = Math.abs(Math.sin(ph)) * gs * e.d.r * 0.22 * K; const land = Math.max(0, 1 - Math.abs(Math.sin(ph)) * 3) * gs; sx *= 1 + 0.09 * land; sy *= 1 - 0.1 * land + 0.05 * gs * Math.abs(Math.sin(ph)); }
          roll = (fly ? 0.03 : 0.1) * Math.sin(ph) * gs + 0.04 * Math.sin(e.t * 1.7 + e.max) * (1 - gs);
          const hit = Math.min(1, (e.hitFlash ?? 0) / 0.12);
          if (hit > 0) { sx *= 1 + 0.14 * hit; sy *= 1 - 0.12 * hit; roll -= 0.12 * hit * Math.sign(g.fx || 1); }
        }
        if (e.emerge) { const k = 1 - e.emerge / 0.9; alpha = 0.4 * k; sx *= 0.4 + 0.6 * k; sy *= 0.4 + 0.6 * k; if (e.emerge < 0.1) e.hitFlash = Math.max(e.hitFlash ?? 0, 0.09); } // p10 r3: a ghost until the ring closes, then a white flash as it steps out
        if (e.dead) { const k = Math.max(0, (e.pop ?? 0) / (e.pop0 ?? 0.14)); sx *= 0.3 + k * 0.9; sy *= 0.3 + k * 0.9; }
        const h0 = s * ar, h = h0 * K; bottom = e.y - h0 / 2 - e.d.r * 0.3 + h0;
        pose.art = e.d.art; pose.col = e.d.elite || e.d.boss || e.d.mini ? '' : `h${FLOOR_HUE[(o.depth - 1) % 10]}`; /* v18: common foes take the floor's hue, so violet means elite */ const lux = e.vx ?? Math.sign(P.x - e.x || 1), luy = (e.vy ?? 0) * 0.6; const kb = still || !e.kbT ? 0 : 6 * K * Math.pow(e.kbT / 0.12, 3); pose.x = e.x + jx + lunge * lux + kb * (e.kbx ?? 0); bottom += lunge * luy + kb * (e.kby ?? 0) * 0.6; pose.top = bottom - h; pose.w = s * K; pose.h = h;
        pose.lift = hover + bounce; pose.flip = (g.fx >= 0 ? 1 : -1) * Math.max(0.12, Math.abs(g.fx));
        pose.rot = still ? 0 : roll; pose.sx = sx; pose.sy = sy; pose.alpha = alpha;
        pose.phase = g.gp; pose.stride = gs; pose.crouch = crouch; pose.recoil = still ? 0 : Math.max(Math.min(1, (e.hitFlash ?? 0) / 0.12), Math.min(1, (e.spit ?? 0) / 0.16) * 0.8);
        pose.breathe = still ? 0 : Math.sin(e.t * 2.4 + e.max) * (1 - gs); pose.time = still ? 0 : e.t;
        pose.flash = e.dead ? 0.75 : Math.min(1, (e.hitFlash ?? 0) / 0.09) * 0.85; pose.burn = e.dead ? 1 : 0; // v20 r4: cyan on hit, an ember burn as it dies (never a white wash)
        // Every foe stands in a floor ring in its role colour (the figure itself has only a thin ink edge);
        // chilled foes in a frost ring instead.
        const chill = !e.dead && (e.chill ?? 0) > 0;
        pose.ring = e.dead || e.emerge || e.echo !== undefined ? '' : chill ? '#bfe9ff' : (e.rec ?? 0) > 0 ? '#e6eefa' : roleCol(e); pose.ringRx = e.d.r * K * (chill ? 0.95 : 1.1); pose.ringRy = e.d.r * K * (chill ? 0.34 : 0.4); pose.ringY = e.y + e.d.r * 0.8;
        pose.stun = e.stun > 0 && !e.dead ? (reduced() ? 0.001 : 0.001 + e.t * 4) : 0;
        r3!.foe(e, pose);
        top = pose.top + h * 0.06 - hover; at(e.x, bottom, bottom - top);
      }
      // v17 round 3: every foe shows its health once hit (red, the foe colour; the hero's bar is green); guardians and
      // mini-guardians have the named bar in the HUD instead.
      if (!e.d.boss && !e.d.mini && e.hp < e.max && !e.dead && !snapDue) { const bw = Math.max(72, e.d.r * 2 * K * 0.8); ctx.fillStyle = '#141824'; ctx.fillRect(e.x - bw / 2 - 2, top - 16, bw + 4, 13); ctx.fillStyle = '#ff5d6c'; ctx.fillRect(e.x - bw / 2, top - 14, bw * Math.max(0, e.hp / e.max), 9); }
      if (!e.dead && (e.burnT ?? 0) > 0) { at(e.x, bottom, (bottom - top) * 0.4); ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.fire, e.x, bottom - (bottom - top) * 0.4, e.d.r * 1.3 * K, 0.45); ctx.restore(); }
    }
    /** is a spot on the screen (set by draw) */
    let seen: (x: number, y: number, m?: number) => boolean = () => true;
    /** v124: every foe's own light: a wind-up, a run, a jump's shadow, a fuse, its shots (foefx.ts). The body itself moves in foes3d.ts. */
    function foeLights(dt = frameDt) {
      for (const e of enemies) {
        if (e.dead || (e.emerge ?? 0) > 0.3 || !seen(e.x, e.y, 200)) continue; at(e.x, e.y);
        if (e.air) ffx.shadow(e.tx!, e.ty!, e.g ? 140 : FOE_ATK[e.k]?.r ?? 90, 1 - e.air / 0.5);
        else if (e.chan) ffx.hold(e, e.chan, 1 - e.chanT! / e.chan0!, dt, e.vx ?? 0, e.vy ?? 1);
        else if (e.fuse) ffx.fuse(atCoil(e), clamp(1 - e.fuse / 0.88, 0, 1), e.k === 'wisp' ? 90 : 100);
        else if ((e.chargeT ?? 0) > 0) { const FA = FOE_ATK[e.k], T = e.g ? 0.7 : FA?.type === 'dive' ? 0.4 : (FA?.len ?? 100) / (FA?.spd ?? (FA?.len ?? 100) / 0.24), k = clamp(1 - e.chargeT! / T, 0, 1); ffx.dash(e, k, dt, gd()); if (FA?.type === 'dive' && !e.g) ffx.shadow(e.tx!, e.ty!, FA.r!, k); }
        else if (e.intent) { const k = clamp(1 - (e.intentT ?? 0) / (e.tellD ?? 1), 0, 1), l = Math.hypot(e.vx ?? 0, e.vy ?? 0) || 1; ffx.wind(atCoil(e), e.intent, k, gd(), (e.vx ?? 0) / l, (e.vy ?? 1) / l); if (e.intent === 'dive') ffx.shadow(e.tx!, e.ty!, FOE_ATK[e.k].r! * 0.7, k * 0.35); }
      }
      if (r3) for (const s of shots) if (s.fs && seen(s.x, s.y, 60)) ffx.shot(s);
      ffx.draw();
    }
    /** What is on its way to a spot, and a guardian digging under the plates. */
    function drawHaz() {
      const hue = guardHue(gd());
      for (const e of enemies) if (e.dig && e.dig > 0.6 && e.dig < 1.6 && !e.dead) { at(e.x, e.y); ffx.mound(e, hue); }
      for (const z of saws) if (seen(z.x, z.y, 120)) { at(z.x, z.y); ffx.saw(z, frameDt); }
      for (const z of haz) if (seen(z.x, z.y, 200)) { at(z.x, z.y); ffx.haz(z, hue); }
    }
    /** One crystal standing on (x, y): dark ink edge, a lit and a shaded face, in the Rift's violet. rot PI: point down. */
    function shardShape(x: number, y: number, w: number, hgt: number, rot: number, col: string) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      const face = (pts: number[][], c: string) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0] * w, -q[1] * hgt) : ctx.moveTo(q[0] * w, -q[1] * hgt)); ctx.closePath(); ctx.fill(); };
      ctx.strokeStyle = '#0b0f14'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath(); [[-0.55, 0], [-0.7, 0.62], [0.05, 1], [0.62, 0.55], [0.5, 0]].forEach((q, i) => i ? ctx.lineTo(q[0] * w, -q[1] * hgt) : ctx.moveTo(q[0] * w, -q[1] * hgt)); ctx.closePath(); ctx.stroke();
      face([[-0.55, 0], [-0.7, 0.62], [0.05, 1], [-0.05, 0]], '#d9b8ff'); face([[-0.05, 0], [0.05, 1], [0.62, 0.55], [0.5, 0]], col); face([[0.22, 0], [0.3, 0.76], [0.62, 0.55], [0.5, 0]], '#5a2fa0'); ctx.restore();
    }
    // v16 spike traps: a slate plate at rest, an ember fill rising over the 0.7 s warning, red with spikes while up.
    function drawTraps() {
      for (const tr of traps) {
        const ph = roomOpen || roomT < 2 ? 0 : (roomT + tr.off) % TRAP_P, warn = ph >= TRAP_WARN && ph < TRAP_ON, on = ph >= TRAP_ON;
        const k = warn ? (ph - TRAP_WARN) / (TRAP_ON - TRAP_WARN) : on ? 1 : 0, col = on ? '#ff4d6d' : warn ? '#ffb35a' : '#8e96a8';
        if (r3) r3.tell(1, tr.x - tr.s / 2, tr.y, 0, tr.s, tr.s * 0.8, k, col);
        else { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.fillStyle = on ? 'rgba(255,77,109,.3)' : warn ? `rgba(255,179,90,${0.1 + 0.25 * k})` : 'rgba(142,150,168,.08)';
          ctx.fillRect(tr.x - tr.s / 2, tr.y - tr.s * 0.4, tr.s, tr.s * 0.8); ctx.strokeRect(tr.x - tr.s / 2, tr.y - tr.s * 0.4, tr.s, tr.s * 0.8); ctx.restore(); }
        if (on) { // nine steel spikes standing up out of the plate
          at(tr.x, tr.y); const up = reduced() ? 1 : Math.min(1, (ph - TRAP_ON) / 0.06);
          ctx.fillStyle = '#cfd6e2'; ctx.strokeStyle = '#141824'; ctx.lineWidth = 1.5;
          for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const x = tr.x + i * tr.s * 0.28, y = tr.y + j * tr.s * 0.22, hh = 22 * up;
            ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x, y - hh); ctx.lineTo(x + 6, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        }
      }
    }
    /** The hero's own bar: on top of everything on the floor, longer than a foe's and with a pale edge. */
    function heroBar() {
      const top = P.y + 50, k = Math.max(0, Math.min(1, P.hp / P.max)); at(P.x, top + 4, 0);
      ctx.fillStyle = '#f4ead2'; ctx.fillRect(P.x - 50, top - 5, 100, 22); ctx.fillStyle = '#141824'; ctx.fillRect(P.x - 47, top - 2, 94, 16); ctx.fillStyle = k < 0.3 ? '#ffb35a' : '#7fd17a'; ctx.fillRect(P.x - 45, top, 90 * k, 12);
    }
    function drawHero() {
      // A painted figure brought to life: a running bounce with lean and squash, breathing when still, a lunge on each attack.
      const still = reduced();
      const run = P.moving && !still, ph = P.ph;
      const bob = run ? Math.abs(Math.sin(ph)) * 11 : still ? 0 : Math.sin(t * 2.6) * 1.5;
      const lean = run ? Math.sin(ph) * 0.07 + (P.flip * 0.1) : 0;
      const sq = run ? 1 - Math.abs(Math.cos(ph)) * 0.07 : 1 + (still ? 0 : Math.sin(t * 2.6) * 0.012);
      const lx = P.lunge > 0 ? Math.cos(P.face) * 10 * (P.lunge / 0.14) : 0, ly = P.lunge > 0 ? Math.sin(P.face) * 6 * (P.lunge / 0.14) : 0;
      if (r3) {
        // v15: the hero stands in the 3D room and casts a real shadow. A slim health bar stays at the feet (v17 round 3).
        const fx = P.moving && !pend ? P.mx : Math.cos(P.face), fy = P.moving && !pend ? P.my : Math.sin(P.face);
        const gsp = Math.hypot(P.vx, P.vy), mv = P.moving || gsp > 40;
        // The run clip plays at the hero's real ground speed; a footfall it reports kicks up a small puff of dust.
        if (r3.hero(P.x + lx, P.y + 28 + ly, mv && gsp > 1 ? P.vx / gsp : fx, mv && gsp > 1 ? P.vy / gsp : fy, mv, atkFlag, P.pace, frameDt, P.inv > 0 && (reduced() || Math.floor(t * 20) % 2 === 1), P.vx, P.vy, Math.cos(P.face), Math.sin(P.face)) && frameDt > 0)
          { puff(P.x + (rnd() - 0.5) * 16, P.y + 30, -P.vx / Math.max(1, gsp), -P.vy / Math.max(1, gsp)); snd.step(h.cls); }
        atkFlag = false;
        at(P.x, P.y + 28, r3.heroPx * 0.5);
        if (P.shieldT > 0 || P.shieldHits > 0 || (P.buffK === 'guard' && P.buffT > 0)) { ctx.strokeStyle = '#3fd6f0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(P.x, P.y + 28 - r3.heroPx * 0.48, r3.heroPx * 0.46, 0, 7); ctx.stroke(); }
        // v17 round 3: the bar sits on the floor just in front of the feet (inside the tier ring's near edge): over the head
        // it crossed the weapon, which is held up-screen toward the foes most of the time.
        // v130: drawn by heroBar() after the foes and their bars, so a crowd never hides it.
        return;
      }
      contact(P.x, P.y + 26, 34 - bob * 0.8, 12 - bob * 0.25, 0.4);
      if (!rig && heroImg.complete && heroImg.naturalWidth) { const hh = 118, ww = hh * heroImg.naturalWidth / heroImg.naturalHeight; castShadow(heroImg, P.x + lx, P.y + 26 + ly, ww, hh, 1, bob, P.moving ? P.flip : (Math.cos(P.face) < 0 ? -1 : 1)); }
      // v13: the hero stands in a teal ring, so they are found at a glance in a crowd.
      ctx.strokeStyle = 'rgba(63,230,208,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(P.x, P.y + 26, 34, 13, 0, 0, 7); ctx.stroke();
      if (P.shieldT > 0 || P.shieldHits > 0 || (P.buffK === 'guard' && P.buffT > 0)) { ctx.strokeStyle = '#3fd6f0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(P.x, P.y - 30, 56, 0, 7); ctx.stroke(); }
      if (rig) {
        // Sized so the hero stands about as tall as a common foe, as in the genre.
        const S2 = 172, yaw = P.moving ? Math.atan2(P.mx, P.my) : Math.atan2(Math.cos(P.face), Math.sin(P.face));
        rig.step(frameDt, P.moving, yaw, atkFlag, P.pace, Math.atan2(Math.cos(P.face), Math.sin(P.face))); atkFlag = false;
        castShadow(rig.canvas, P.x + lx, P.y + 26 + ly, S2, S2, 0.86, 0, 1, true);
        if (P.inv > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = 0.55;
        outlined(rig.canvas, P.x + lx - S2 / 2, P.y + 30 + ly - S2 * 0.86, S2, S2); ctx.globalAlpha = 1;
      } else if (heroImg.complete && heroImg.naturalWidth) {
        const hh = 118, ww = hh * heroImg.naturalWidth / heroImg.naturalHeight;
        const face = P.moving ? P.flip : (Math.cos(P.face) < 0 ? -1 : 1);
        ctx.save(); ctx.translate(P.x + lx, P.y + 28 - bob + ly); ctx.rotate(lean); ctx.scale(face / sq, sq);
        if (P.inv > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = 0.55;
        outlined(heroImg, -ww / 2, -hh, ww, hh); ctx.restore();
      } else { ctx.fillStyle = '#f26a1b'; ctx.beginPath(); ctx.arc(P.x, P.y, P.r, 0, 7); ctx.fill(); }
      // a small health bar over the head
      const top = (rig ? P.y + 30 - 172 * 0.86 + 8 : P.y + 28 - 118) - 16, k = Math.max(0, Math.min(1, P.hp / P.max));
      ctx.fillStyle = '#141824'; ctx.fillRect(P.x - 32, top - 2, 64, 12); ctx.fillStyle = '#2a3242'; ctx.fillRect(P.x - 30, top, 60, 8); ctx.fillStyle = k < 0.3 ? '#ffb35a' : '#7fd17a'; ctx.fillRect(P.x - 30, top, 60 * k, 8);
    }
    // The treasure cache: a brass-bound chest on the floor, its lid thrown back once opened.
    /** v96: whatever waits in a quiet room calls: a gold ring on the floor around it, and three marks on the way there from the hero. */
    function drawBeckon() {
      const dx = SPOT.x - P.x, dy = SPOT.y - P.y, d = Math.hypot(dx, dy), k = reduced() ? 0.5 : (t * 0.8) % 1, col = broker ? '180,140,255' : '255,194,71'; ctx.save(); at(SPOT.x, SPOT.y);
      ctx.strokeStyle = `rgba(${col},.85)`; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(SPOT.x, SPOT.y + 16, 92, 66, 0, -0.35, Math.PI + 0.35); ctx.stroke();
      if (!reduced()) { ctx.strokeStyle = `rgba(${col},${0.7 * (1 - k)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(SPOT.x, SPOT.y + 16, 92 + 40 * k, 66 + 29 * k, 0, -0.35, Math.PI + 0.35); ctx.stroke(); }
      if (d > 210) { at(P.x, P.y); ctx.translate(P.x, P.y); ctx.rotate(Math.atan2(dy, dx)); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let i = 0; i < 3; i++) { const x = 74 + i * 26; ctx.strokeStyle = `rgba(${col},${reduced() ? 0.8 : 0.35 + 0.6 * Math.max(0, 1 - Math.abs(((k * 4) % 4) - i - 0.5))})`; ctx.beginPath(); ctx.moveTo(x - 9, -12); ctx.lineTo(x + 3, 0); ctx.lineTo(x - 9, 12); ctx.stroke(); } }
      ctx.restore();
    }
    function drawChest() {
      const x = SPOT.x, y = SPOT.y; at(x, y);
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(x, y + 22, 46, 14, 0, 0, 7); ctx.fill();
      if (!chestOpen) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; stamp(G.elite, x, y, 70, 0.35); ctx.restore(); }
      ctx.fillStyle = '#5a3b22'; ctx.fillRect(x - 40, y - 18, 80, 40); ctx.fillStyle = '#ffc247'; ctx.fillRect(x - 40, y - 4, 80, 4); ctx.fillRect(x - 4, y - 18, 8, 40);
      ctx.fillStyle = '#6b4a2b'; if (chestOpen) ctx.fillRect(x - 40, y - 46, 80, 18); else { ctx.beginPath(); ctx.moveTo(x - 40, y - 18); ctx.quadraticCurveTo(x, y - 50, x + 40, y - 18); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = '#0b0d14'; ctx.lineWidth = 2.5; ctx.strokeRect(x - 40, y - 18, 80, 40);
    }
    (P as unknown as { motes: unknown[] }).motes = [];
    // Test hooks, only with ?debug3d: start in room N (&room=N), force a room type (&rt=dark), and expose the state.
    if (location.search.includes('debug3d')) {
      const q = new URLSearchParams(location.search), r0 = +(q.get('room') ?? 1), ty = q.get('rt') as RoomType | null;
      if (r0 > 1 && r0 <= LAST) room = r0;
      if (ty && ty in TYPE_NAME) rtype[room] = ty;
      forced = (q.get('offer') ?? '').split(',').flatMap(x => BY54[x] ?? []); if (forced.length) pendingOffer++; // &offer=ring,chain,wyrm: the first choice
      for (const [id, n] of powersFromUrl(location.search)) for (let i = 0; i < n; i++) applyCard(BY54[id]);
      (globalThis as { __run?: unknown }).__run = { hero: h, AR, LV, lv, r3: () => r3, take: (id: string) => applyCard(BY54[id]), sup: useSuper, get calls() { return calls; }, P, enemies, drops, props, traps, shots, fxs, saws, spot: SPOT, get room() { return room; }, get rt() { return rt; }, get pend() { return pend; },
        // the balance autopilot (art-src/balance/autopilot.html) plays through these: one step of the clock, the stick, and what it must dodge
        haz, spills, spill, get open() { return roomOpen; }, get kind() { return kindOf(room); }, get done() { return ended; }, get paused() { return paused; }, get level() { return level; }, joy(x: number, y: number) { jdx = x; jdy = y; }, tick(dt: number) { if (pendingOffer > 0) { pendingOffer--; offer(); } else if (!paused && !ended) update(dt); },
        // freeze: the simulation stops (the picture keeps drawing); adv(s): step the simulation s seconds at once.
        gain(n: number) { xp += n; }, freeze: false, adv(sec: number) { for (let i = 0; i < sec * 60 && !ended; i++) { if (pendingOffer > 0) { pendingOffer = 0; over.hidden = true; paused = false; } update(1 / 60); } } };
    }
    const F = o.from, A = F?.at;
    if (F && A) { // v158: the run goes on where the page closed; the powers come back in the order they were picked
      for (const id of F.picks) if (BY54[id]) { lv[id] = L54(id) + 1; picks.push(id); } sidePowers();
      room = Math.min(LAST, F.rooms + 1); level = F.level; xp = A.xp; need = A.need; maxMul = A.maxMul; P.max = body0 * A.max; P.hp = P.max * Math.max(0.1, A.hp);
      picksN = A.picksN; dry = A.dry; freeReroll = A.free; rerolls = A.rerolls; P.revived = A.once.includes('r'); shrineUsed = A.once.includes('s'); eternal = A.once.includes('e');
      t = F.seconds; kills = F.kills; ore = F.ore; bosses = F.bosses; hearts = F.hearts; gkeys = F.gkeys; bankGold = F.bankGold ?? 0; oreRooms = F.oreRooms ?? 0; supers = F.supers; calls = F.calls;
    }
    enterRoom();
    // v43: a raised hero steps in out of the light of their rarity, the same light as on their card (art-src/rarity43)
    if (tier) { const hue = parseInt(TIER_COLOR[tier].slice(1), 16); pfx.circle(P, 60 + 14 * tier, hue, 1.8 + 0.2 * tier); if (tier > 1) pfx.stand(P, 'rise', 48 + 5 * tier, 90 + 36 * tier, hue, 1.4 + 0.2 * tier, 0.9); if (tier > 3) pfx.stand(P, 'fire', 66, 46, hue, 1.8, 0.8); }
    requestAnimationFrame(step);
    requestAnimationFrame(() => supBtn.focus({ preventScroll: true }));
  });
}
