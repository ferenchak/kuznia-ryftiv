// v55: the rules of the seven resources. What a run or a raid pays by how many there were today, what ore is worth when it goes into
// a fire, stoking the builders' works, the ember's price, and what the rarest burning costs in Minisol. No pictures here: purse55.ts
// shows it, art-src/balance/sim.mjs runs the same numbers for sixty days. Nothing here ever takes away what a guild already holds.
import { S, newDay, rnd, sameDay } from './state';
import type { El, Rarity } from './data';

type Uses = { d: string; n: number };
const uses = (x?: Uses) => x && sameDay(x, 'd') ? x.n : 0;
const oneMore = (x: Uses = { d: '', n: 0 }) => { if (newDay(x, 'd')) x.n = 0; x.n++; return x; };

// ---------- what a day pays ----------
/** Runs of a day that pay in full, and up to where they pay half; past that a tenth. */
export const RUNS_FULL = 6, RUNS_HALF = 12, RAIDS_FULL = 6, RAID_CHESTS = 3;
export const RUN_PAY = [1, 0.5, 0.1], RAID_LATE = 0.25;
export const runsToday = () => uses(S.runsDay);
export const raidsToday = () => uses(S.raidsDay);
/** The share of gold, dust and ore the next run pays. Halls, records, deeds, light and chests always count in full. */
export const runPay = (n = runsToday()) => RUN_PAY[n < RUNS_FULL ? 0 : n < RUNS_HALF ? 1 : 2];
export const raidPay = (n = raidsToday()) => n < RAIDS_FULL ? 1 : RAID_LATE;
export const countRun = () => { S.runsDay = oneMore(S.runsDay); };
export const countRaid = () => { S.raidsDay = oneMore(S.raidsDay); };
/** Things that can not be cut in parts: the whole ones for sure, the rest by chance. */
export const partOf = (n: number, pay: number) => { const x = Math.max(0, n) * pay, k = Math.floor(x); return k + (rnd() < x - k ? 1 : 0); };
export const raidChestsLeft = () => Math.max(0, RAID_CHESTS - uses(S.raidChest));
/** A beaten guardian's chest. The first win over each always leaves one; when the day's are gone, the next win brings it. */
export function guardianChest(rift: string, pay: number) {
  const won = `won-${rift}`, owed = `owed-${rift}`, sure = !S.flags[won] || !!S.flags[owed]; S.flags[won] = true;
  if (!sure && rnd() >= 0.25 * pay) return false;
  if (!raidChestsLeft()) { if (sure) S.flags[owed] = true; return false; }
  delete S.flags[owed]; S.raidChest = oneMore(S.raidChest); return true;
}
/** Whole sentences, one for each case, so they can be translated as they stand. */
export function runLine(n = runsToday()) {
  const full = RUNS_FULL - n, half = RUNS_HALF - n;
  return full > 1 ? `Full pay for ${full} more runs today, then half for ${RUNS_HALF - RUNS_FULL}.` : full === 1 ? `Full pay for 1 more run today, then half for ${RUNS_HALF - RUNS_FULL}.` : half > 1 ? `Half pay for ${half} more runs today, then a tenth.` : half === 1 ? 'Half pay for 1 more run today, then a tenth.' : 'Runs pay a tenth until tomorrow.';
}
export function raidLine(n = raidsToday()) { const k = RAIDS_FULL - n; return k > 1 ? `Full pay for ${k} more raids today, then a quarter.` : k === 1 ? 'Full pay for 1 more raid today, then a quarter.' : 'Raids pay a quarter until tomorrow.'; }
/** Dust grows slower with the floors than gold does. */
export const dustMul = (payMul: number) => 1 + 0.4 * (payMul - 1);

// ---------- ore in the fire ----------
/** What one ore of each rarity counts when it burns. */
export const ORE_WORTH = [1, 4, 16, 64];
/** Ore for a fire that asks for `worth`: the plainest first, from the biggest piles, never a Legendary one. null: not enough. */
export function oreFor(worth: number, spare?: El | ''): [string, number][] | null {
  const out: [string, number][] = []; let left = worth;
  for (let r = 0; r < 3 && left > 0; r++) {
    const piles = Object.entries(S.mats).filter(([k, n]) => +k.split(':')[1] === r && n > 0).sort((a, b) => +(a[0].split(':')[0] === spare) - +(b[0].split(':')[0] === spare) || b[1] - a[1]);
    for (const [k, n] of piles) { if (left <= 0) break; const t = Math.min(n, Math.ceil(left / ORE_WORTH[r])); out.push([k, t]); left -= t * ORE_WORTH[r]; }
  }
  return left > 0 ? null : out;
}
/** All the ore that can burn, in the same measure. */
export const oreWorth = () => Object.entries(S.mats).reduce((a, [k, n]) => { const r = +k.split(':')[1] as Rarity; return r < 3 ? a + n * ORE_WORTH[r] : a; }, 0);
export const oreCount = () => Object.values(S.mats).reduce((a, b) => a + b, 0);
export function burnOre(list: [string, number][]) { for (const [k, n] of list) { S.mats[k] -= n; if (S.mats[k] <= 0) delete S.mats[k]; } }

// ---------- stoking ----------
export const STOKE = { ore: 40, ms: 30 * 60_000, day: 5 };
export const stokesLeft = () => Math.max(0, STOKE.day - uses(S.stokeDay));
/** Burns the ore and takes half an hour off the build. */
export function stoke(job: { ends: number }, spare?: El | '') {
  const list = oreFor(STOKE.ore, spare); if (!list || !stokesLeft() || job.ends <= Date.now()) return false;
  burnOre(list); job.ends = Math.max(Date.now(), job.ends - STOKE.ms); S.stokeDay = oneMore(S.stokeDay); return true;
}

// ---------- the ember of a full Keep ----------
/** The Keep level that has an ember. */
export const EMBER_AT = 10;
/** Every step is a tenth dearer in gold and dust, and asks for ore worth 30 more. */
export const emberCost = (n = S.ember ?? 0) => { const gold = Math.round(50 * 1.1 ** n) * 100; return { gold, dust: Math.round(gold / 60) * 10, ore: 100 + 30 * n }; };

// ---------- the rarest burning ----------
/** Minisol the Pyre asks for a hero, by rarity. */
export const BURN_GLASS = [0, 0, 0, 30, 100];
export const CROWN_GLASS = 300, LEGEND_GLASS = 60;

// ---------- a save from before ----------
const day = (x: unknown) => { const o = x as { d?: unknown; n?: unknown } | undefined; return !!o && typeof o === 'object' && typeof o.d === 'string' && Number.isFinite(o.n) && (o.n as number) >= 0; };
for (const k of ['runsDay', 'raidsDay', 'stokeDay', 'raidChest'] as const) if (S[k] !== undefined) { if (day(S[k])) sameDay(S[k]!, 'd'); else delete S[k]; }
if (S.exch) { const e = S.exch; e.spent = Number.isFinite(e.spent) ? Math.max(0, e.spent) : 0; if (!Number.isFinite(e.n) || typeof e.d !== 'string') { delete e.n; delete e.d; } }
if (S.laurels !== undefined && !(Number.isFinite(S.laurels) && S.laurels >= 0)) S.laurels = 0;
if (S.seals !== undefined && (!S.seals || typeof S.seals !== 'object' || Array.isArray(S.seals))) S.seals = {};
// One key: a Bridge key opened one Hero chest, so each becomes the chest itself.
if (Number.isFinite(S.keys) && S.keys > 0) S.hchest = (S.hchest ?? 0) + Math.floor(S.keys);
S.keys = 0;
// A fire that was gathered before the fifth flame had a price lights it as it always did.
if (!S.flags.e55) { for (const h of S.heroes) if ((h.fire ?? 0) >= 80) h.crown = true; S.flags.e55 = true; }
