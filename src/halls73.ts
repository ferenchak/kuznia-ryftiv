// v73: what fills the thirteen weeks of a season. Every Monday one more hall opens, each with a law of its own, and each hall gives three
// seals: the first asks for what a casual commander has in that week, the second for a daily one, the third for a keen one (numbers from
// art-src/balance/season73.mjs). Beside them twelve great goals run from the first day to the last, four steps each. Both bring influence
// (centre67.ts). An open hall stays open, so whoever comes late or rests a week loses nothing. Page: hallpage73.ts, save: S.halls73.
import { cx, type EHero } from './econ';
import { FIRST, goalInf, seasonNo, weekIn, WEEKS } from './centre67';
import { giveShards } from './keys62';
import { needPower } from './rooms';
import { weekOf, winGlass } from './season';
import { track } from './analytics';
import type { Twist } from './twists';
import { LAST_WORLD } from './worlds';

export interface Hall73 extends Twist { /** the world whose hall and painting it borrows */ world: number }
const h = (world: number, id: string, name: string, text: string, tip: string, law: Partial<Twist>): Hall73 => ({ id, name, text, tip, world, own: true, ...law });
/** In the order of the weeks of the first season; later seasons shuffle all but the last. */
export const HALLS73: Hall73[] = [
  h(1, 'crowd', 'The Crowded Stair', 'Half as many foes again, and each has 40% less health. Rooms pay 20% more gold.', 'Take a hero whose attack hits many at a time.', { crowd: 1.5, foeHp: .6, gold: 1.2 }),
  h(3, 'dark', 'The Lampless Hall', 'No lamp burns here. Foes show only near your own light, and ore drops 50% more often.', 'Go slowly, and let them come to you.', { rooms: 'dark', ore: 1.5 }),
  h(11, 'run', 'The Running Floor', 'Foes run 20% faster, and your superpower comes back 40% faster.', 'Use the superpower as soon as it is ready.', { foeSpd: 1.2, cd: .6 }),
  h(8, 'vault', 'The Crystal Vault', 'Crystals grow in every room, and no foe leaves healing behind.', 'Break the crystals for ore, and guard your health.', { rooms: 'crystal', heal: 0, ore: 1.2 }),
  h(9, 'spikes', 'The Spiked Gallery', 'Spikes rise from the floor of every room. Rooms pay 40% more gold.', 'Step off when the plates glow.', { rooms: 'spikes', gold: 1.4 }),
  h(12, 'captains', 'The Captains’ Hall', 'An elite leads the foes in every room. They leave 50% more experience.', 'Fell the elite first, then the rest.', { elites: true, xp: 1.5 }),
  h(18, 'chill', 'The Drowned Walk', 'Foe shots chill you and slow your step. Runs bring back 60% more dust.', 'Dodge the shots, not the foes.', { star: 'salt', dust: 1.6 }),
  h(7, 'pillars', 'The Thousand Pillars', 'Pillars stand in every room. You and your foes hit 30% harder.', 'Put a pillar between you and the archers.', { rooms: 'pillars', hitAll: 1.3 }),
  h(13, 'bridge', 'The Long Bridge', 'Every room is a bridge over the Rift. There is little room to step aside, and foes leave 50% more experience.', 'Take a hero with a shield, or one who keeps foes away.', { rooms: 'bridge', xp: 1.5 }),
  h(21, 'bend', 'The Hungry Dark', 'Foe shots bend towards you. Rooms pay 40% more gold.', 'Hide behind a pillar, or run across the shots.', { star: 'verge', gold: 1.4 }),
  h(4, 'ambush', 'The Ambush Hall', 'Foes come from both side walls, in three waves. They leave healing three times as often.', 'Stand in the middle and turn to the nearer wall.', { rooms: 'ambush', heal: 3 }),
  h(10, 'glass', 'The Glass Hour', 'You and your foes hit 80% harder. Foes leave healing three times as often.', 'Two good strikes end a fight, also yours.', { hitAll: 1.8, heal: 3 }),
  h(30, 'heart', 'The Heart of the Centre', 'Every kind of room, and an elite in each. Foes have 25% less health, and rooms pay 50% more gold.', 'Bring your best hero. It is the last week, and it counts twice.', { rooms: 'mix', elites: true, foeHp: .75, gold: 1.5 }),
];
/** What each seal of the hall of week 1 to 13 asks for. */
export const ASK: [number, number, number][] = [[150, 240, 340], [300, 450, 560], [410, 580, 680], [480, 720, 870], [530, 810, 960], [560, 920, 1100], [590, 960, 1150], [620, 980, 1230], [670, 1010, 1330], [690, 1080, 1430], [760, 1110, 1500], [780, 1150, 1580], [800, 1180, 1660]]; // v96: 82% of a casual, 96% of a daily and 98% of a keen leader's power in that week (sim.mjs far)
/** v96: what the halls of a later season ask of a base that began it with a leader of power `p`, in parts of that power: the first and the last week of each seal.
 *  A base in its first season has no `p` and meets the table above; a stronger one never finds a hall it has outgrown. */
const LATER: [number, number][] = [[.85, 1.05], [1.05, 1.35], [1.2, 1.6]];
export const askOf = (week: number, k: number, p = box().p ?? 0) => Math.max(ASK[week - 1][k], Math.round(p * (LATER[k][0] + (LATER[k][1] - LATER[k][0]) * (week - 1) / (WEEKS - 1)) / 10) * 10);
export const SEAL = [{ laurels: 5, inf: 10 }, { laurels: 10, inf: 15 }, { laurels: 20, inf: 25 }];
const seeded = (s: string) => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return (x >>> 0) / 4294967296; };
/** The thirteen halls of a season, week by week. */
export function hallsOf(no: number): Hall73[] { return no <= 1 ? HALLS73 : [...HALLS73.slice(0, 12).sort((a, b) => seeded(a.id + no) - seeded(b.id + no)), HALLS73[12]]; }

/** Seals of the whole season pay once more: the season's pass (v109). It costs nothing and cannot be bought; every third seal pays, and the
 *  three great gifts of the road before it stay where they were. */
export interface Gift73 { at: number; what: string; dust?: number; glass?: number; shards?: number; chest?: 'res' | 'gear' | 'hero'; /** one of the three great ones */ big?: true }
export const ROAD73: Gift73[] = [
  { at: 3, what: '300 dust', dust: 300 }, { at: 6, what: '10 Minisol', glass: 10 }, { at: 9, what: 'Resource chest', chest: 'res' }, { at: 13, what: 'Gear chest', chest: 'gear', big: true },
  { at: 16, what: '500 dust', dust: 500 }, { at: 19, what: '20 Minisol', glass: 20 }, { at: 22, what: 'Resource chest', chest: 'res' }, { at: 26, what: '3 key shards', shards: 3, big: true },
  { at: 29, what: '800 dust', dust: 800 }, { at: 32, what: '30 Minisol', glass: 30 }, { at: 35, what: 'Gear chest', chest: 'gear' }, { at: 39, what: 'Hero chest', chest: 'hero', big: true },
];

export type GoalId = 'rooms' | 'guards' | 'arena' | 'raids' | 'forged' | 'strikes' | 'cups' | 'levels' | 'minutes' | 'days' | 'gifts' | 'faces';
export interface Goal { id: GoalId; name: string; steps: [number, number, number, number]; to: string }
export const GOALS: Goal[] = [
  { id: 'rooms', name: 'Clear rooms of the Rift', steps: [400, 6000, 16000, 32000], to: 'rift' },
  { id: 'guards', name: 'Bring down guardians', steps: [8, 100, 250, 550], to: 'rift' },
  { id: 'faces', name: 'Bring down a guardian with different heroes', steps: [2, 6, 9, 12], to: 'rift' },
  { id: 'minutes', name: 'Hold out in Survival, in minutes', steps: [10, 120, 400, 800], to: 'rift' },
  { id: 'arena', name: 'Win in the arena', steps: [5, 80, 180, 250], to: 'arena' },
  { id: 'raids', name: 'Bring raids home', steps: [25, 400, 1100, 2100], to: 'map' },
  { id: 'forged', name: 'Forge gear', steps: [20, 250, 650, 1200], to: 'forge' },
  { id: 'levels', name: 'Raise the levels of your heroes', steps: [5, 50, 110, 150], to: 'squad' },
  { id: 'strikes', name: 'Strike the clan’s boss', steps: [3, 50, 100, 130], to: 'clan' },
  { id: 'cups', name: 'Win cup fights for your clan and guild', steps: [1, 12, 40, 65], to: 'clan' },
  { id: 'gifts', name: 'Give to the clan’s stores', steps: [3, 30, 55, 72], to: 'clan' },
  { id: 'days', name: 'Finish all three tasks of a day', steps: [3, 30, 55, 72], to: 'rift' },
];
export const STEP = [{ inf: 10, glass: 5 }, { inf: 30, glass: 10 }, { inf: 40, glass: 15 }, { inf: 50, glass: 25 }];

// ---------- the save ----------
export interface Run73 { /** the season */ n: number; /** the leader's power when this season began for a base that had played before */ p?: number; /** seals of each hall, 0 to 3 */ got: number[]; /** what is counted for the goals */ sum: Partial<Record<GoalId, number>>; /** steps already taken */ took: Partial<Record<GoalId, number>>; /** heroes who brought a guardian down */ faces: string[]; /** gifts of the road taken */ road: number; /** v109: which gifts of the pass are taken, one bit each. `road` used to count the three great ones */ pass?: number }
/** `was`: the season before. `next`: one the clock had run ahead to, kept so that nothing in it is paid twice. */
const GREAT = ROAD73.flatMap((g, i) => g.big ? [i] : []);
type Box = { halls73?: Run73 & { was?: Run73; next?: Run73 } };
const int = (x: unknown, max = 1e7) => { const n = Math.floor(Number(x)); return n > 0 ? Math.min(n, max) : 0; };
const empty = (n: number): Run73 => ({ n, got: Array(WEEKS).fill(0), sum: {}, took: {}, faces: [], road: 0, pass: 0 });
function tidy(x: unknown): Run73 | undefined {
  const r = x as Partial<Run73> | undefined; if (!r || typeof r !== 'object' || !int(r.n)) return undefined; const e = empty(int(r.n)), o = (q: unknown) => (q && typeof q === 'object' ? q : {}) as Record<string, unknown>;
  e.got = e.got.map((_, i) => int((Array.isArray(r.got) ? r.got : [])[i], 3)); for (const g of GOALS) { const s = int(o(r.sum)[g.id]), t = int(o(r.took)[g.id], 4); if (s) e.sum[g.id] = s; if (t) e.took[g.id] = t; }
  e.faces = (Array.isArray(r.faces) ? r.faces : []).filter(f => typeof f === 'string').slice(0, 60); e.road = int(r.road, GREAT.length); e.pass = r.pass === undefined ? GREAT.slice(0, e.road).reduce((a, i) => a | 1 << i, 0) : int(r.pass, (1 << ROAD73.length) - 1); if (int(r.p)) e.p = int(r.p); return e;
}
let clean = false;
const strongest = () => Math.max(0, ...((cx().S() as unknown as { heroes?: EHero[] }).heroes ?? []).filter(h => !(h as { hire?: unknown }).hire).map(h => cx().heroPower(h)));
function box() {
  const S = cx().S() as unknown as Box, no = seasonNo(weekOf()); if (!clean) { clean = true; const r = tidy(S.halls73), was = tidy(S.halls73?.was), next = tidy(S.halls73?.next); if (r) S.halls73 = { ...r, ...(was && { was }), ...(next && { next }) }; else delete S.halls73; }
  let c = S.halls73; if (!c) c = S.halls73 = empty(no); if (c.n === no) return c;
  if (c.n > no) { const { was, next: _next, ...ahead } = c; void _next; c = S.halls73 = { ...(was?.n === no ? was : empty(no)), next: ahead }; cx().save(); return c; } // the clock was ahead and has come back
  for (const g of GOALS) while (due(c, g)) take(c, g, lastWeek(c.n)); // what was reached but not taken is not lost
  payRoad(c); const { was: _was, next, ...old } = c; void _was; c = S.halls73 = { ...(next?.n === no ? next : { ...empty(no), p: strongest() }), was: old, ...(next && next.n > no && { next }) }; cx().save(); return c;
}
/** The Monday of the last week of season `n`. */
const lastWeek = (n: number) => new Date(Date.parse(`${FIRST}T00:00:00Z`) + (n * WEEKS - 1) * 7 * 864e5).toISOString().slice(0, 10);
const due = (c: Run73, g: Goal) => (c.took[g.id] ?? 0) < 4 && (c.sum[g.id] ?? 0) >= g.steps[c.took[g.id] ?? 0];
function take(c: Run73, g: Goal, week?: string) { const k = c.took[g.id] ?? 0, p = STEP[k]; c.took[g.id] = k + 1; const inf = goalInf(p.inf, week); winGlass(p.glass); track('season_goal', { goal: g.id, step: k + 1 }); return { inf, glass: p.glass }; }
const seals = (c: Run73) => c.got.reduce((a, b) => a + b, 0), hasGift = (c: Run73, i: number) => !!((c.pass ?? 0) >> i & 1);
/** Every gift of the pass the seals have reached and that is not taken yet. A save from before v109 gets the small ones it had already earned. */
function payRoad(c: Run73): Gift73[] {
  const S = cx().S() as unknown as { chests: number; gearCh?: number; hchest?: number; dust?: number }, out: Gift73[] = [], n = seals(c);
  ROAD73.forEach((g, i) => { if (g.at > n || hasGift(c, i)) return; c.pass = (c.pass ?? 0) | 1 << i; if (g.big) c.road++; out.push(g);
    if (g.dust) S.dust = (S.dust ?? 0) + g.dust; if (g.glass) winGlass(g.glass); if (g.shards) giveShards(g.shards, true);
    if (g.chest === 'hero') S.hchest = (S.hchest ?? 0) + 1; else if (g.chest) { S.chests++; if (g.chest === 'gear') S.gearCh = (S.gearCh ?? 0) + 1; } });
  return out;
}

/** The season's halls open with the third floor, when a player knows what a run is. */
export const halls73Open = () => (cx().holdState().depth ?? 1) >= 3;
/** Something the player has done. Counted from the first day, also before the page is open to them. */
export function grow73(id: Exclude<GoalId, 'faces'>, n = 1, /** the week it belongs to, when word of it comes late */ week?: string) {
  if (!(n > 0)) return; const now = box(), old = week !== undefined && seasonNo(week) !== now.n, c = old ? now.was : now; if (!c || (old && c.n !== seasonNo(week))) return;
  c.sum[id] = (c.sum[id] ?? 0) + Math.floor(n); if (old) { const g = GOALS.find(x => x.id === id)!; while (due(c, g)) take(c, g, week); }
}
export function face73(hero: string) { const c = box(); if (!c.faces.includes(hero)) { c.faces.push(hero); c.sum.faces = c.faces.length; } }

export interface HallNow { hall: Hall73; /** 1 to 13 */ week: number; open: boolean; opens: Date; got: number }
/** What waits on the pass and has been reached without a new seal: only saves from before it was made longer. */
export function lateGifts(): Gift73[] { const c = box(), out = payRoad(c); if (out.length) cx().save(); return out; }
export function halls73(): { no: number; week: number; seals: number; /** gifts of the pass, taken or not */ road: boolean[]; list: HallNow[] } {
  const c = box(), week = weekIn(weekOf()), start = Date.parse(`${FIRST}T00:00:00Z`) + (c.n - 1) * WEEKS * 7 * 864e5;
  return { no: c.n, week, seals: seals(c), road: ROAD73.map((_, i) => hasGift(c, i)), list: hallsOf(c.n).map((hall, i) => ({ hall, week: i + 1, open: i + 1 <= week, opens: new Date(start + i * 7 * 864e5), got: c.got[i] })) };
}
export interface GoalNow { goal: Goal; have: number; /** steps taken */ took: number; /** the step that is counted now; undefined when all four are taken */ need?: number; ready: boolean }
export function goals73(): GoalNow[] { const c = box(); return GOALS.map(goal => { const took = c.took[goal.id] ?? 0; return { goal, have: c.sum[goal.id] ?? 0, took, need: goal.steps[took], ready: due(c, goal) }; }); }
export function takeGoal(id: GoalId) { const c = box(), g = GOALS.find(x => x.id === id)!; if (!due(c, g)) return null; const p = take(c, g); cx().save(); return p; }
export const ready73 = () => goals73().filter(g => g.ready).length;

// ---------- a run ----------
/** The foes of a seal: the floor whose strength is nearest below what it asks, and how much tougher than that floor. */
export function foesOf73(ask: number) { let d = 1; while (d < LAST_WORLD && needPower(d + 1) <= ask) d++; return { depth: d, tougher: Math.max(1, ask / needPower(d)) }; }
/** The guardian of a hall has fallen to a run for seal `k` (0 to 2). Seals come in order, and a higher one brings those below it. */
export function winSeal(no: number, week: number, k: number): { laurels: number; inf: number; gifts: Gift73[] } | null {
  const c = box(); if (c.n !== no || week < 1 || week > WEEKS || c.got[week - 1] > k) return null; let laurels = 0, inf = 0; const S = cx().S() as unknown as { laurels?: number };
  for (let i = c.got[week - 1]; i <= k; i++) { laurels += SEAL[i].laurels; inf += goalInf(SEAL[i].inf); } c.got[week - 1] = k + 1; S.laurels = (S.laurels ?? 0) + laurels;
  const gifts = payRoad(c); track('season_seal', { week, seal: k + 1, seals: seals(c) }); return { laurels, inf, gifts };
}
