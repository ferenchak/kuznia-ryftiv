// v60: the clan, its rules without a screen (clanhall60.ts draws it and keeps the save). Nine commanders: the player and eight led by
// the game, and the screens say so. A week goes like this: from Monday to Thursday everybody strikes the clan's boss and clears rifts,
// which brings influence; on Friday influence sets the seats of a knockout of nine, all four rounds the same day; its winner is chief for a week
// and chooses what the clan's stores are spent on. What the eight do is worked out from the clan, the week and the hour, so nothing about
// them has to be saved and nobody can miss it. Tested in tests/clan60.test.mjs.
import type { HeroClass } from './data';
import { ROLE, type Role } from './clash5.ts';

export type ClanId = 'anvil' | 'road' | 'lamp';
export interface Clan { id: ClanId; name: string; line: string; /** its small advantage, which also says how it is played */ trait: string; tint: string; crest: string; people: string[] }
export const CLANS: Record<ClanId, Clan> = {
  anvil: { id: 'anvil', name: 'The Anvil Oath', tint: '#c2562e', line: 'They hit first and hold the meeting afterwards.', trait: 'Each strike at the boss brings 3 more influence.', crest: '<path d="M8 14h32v6c-7 0-10 3-10 8v3h6v7H12v-7h6v-3c0-5-3-8-10-8z"/>', people: ['Gorrim Ashbeard', 'Karg Two-Tusk', 'Oda Flint', 'Dorn Halloway', 'Sister Vael', 'Cog-12', 'Tam Reddock', 'Brannoc'] },
  road: { id: 'road', name: 'The Long Road', tint: '#2f7f9c', line: 'They have been everywhere once, and come back for the good parts.', trait: 'Rifts can bring you 45 influence a day instead of 35.', crest: '<path d="M20 6h8l3 12-3 8 6 16H14l6-16-3-8zM23 12h2v6h-2zM23 26h2v8h-2z" fill-rule="evenodd"/>', people: ['Lethiel', 'Nim Harrow', 'Captain Ysk', 'Thessa Crane', 'Unit Seven', 'Rook Salder', 'Maro the Lesser', 'Ilvane'] },
  lamp: { id: 'lamp', name: 'Lampkeepers', tint: '#b8892b', line: 'Nobody in this clan has ever walked home in the dark.', trait: 'A gift to the stores brings 15 influence instead of 10.', crest: '<path d="M19 6h10v4H19zM15 13h18l4 24H11zM20 18l-2 14h12l-2-14z" fill-rule="evenodd"/><path d="M24 20c4 4 3 8 0 10-3-2-4-6 0-10z"/><path d="M16 39h16v4H16z"/>', people: ['Oren Vash', 'Marrow Quill', 'Edda Lowlight', 'Brother Tamsin', 'Hush', 'Wick and Daughter', 'Pell Orrin', 'Sefa Dunmere'] },
};
export const CLAN_IDS = Object.keys(CLANS) as ClanId[];

/** The four bosses take turns, a week each. */
export const BOSSES60 = [
  { name: 'The Doorwarden', pic: 'hollow', line: 'It was built to keep one door shut. It took the door with it.' },
  { name: 'Mother of Crystals', pic: 'crack', line: 'Each stone on her back was a lamp in somebody’s town.' },
  { name: 'The Bell That Walks', pic: 'bell', line: 'It rings for people who have not left yet.' },
  { name: 'The Fallen Spire', pic: 'spire', line: 'The highest tower of the capital. It did not fall. It took off.' },
  { name: 'The Open Furnace', pic: 'stove', line: 'Somebody lit it to keep a street warm. The street is gone. It still burns.' },
  { name: 'The Procession of Bones', pic: 'coil', line: 'Every saint of the capital, in one line, and the line is hungry.' },
  { name: 'The Lamp That Hunts', pic: 'lamp', line: 'People follow a light in the dark. This one follows them back.' },
  { name: 'The Faceless Abbot', pic: 'rose', line: 'He looked into the first light for a year. It kept his face.' },
  { name: 'The Last Engine', pic: 'engine', line: 'It has one ticket left to punch. It will not say whose.' },
  { name: 'Queen of the Slow Heart', pic: 'moth', line: 'Her heart beats once for every town that went dark.' },
] as const;
const DAY = 864e5;
/** 'YYYY-MM-DD' of a Monday, as a number of weeks. */
export const weekNo = (week: string) => Math.round(Date.parse(`${week}T00:00:00Z`) / (7 * DAY));
/** v133: ten of them. The count starts so that the week of the change kept its boss; the weeks before it (an unpaid prize names its boss) keep the old count of four. */
export const bossOf = (week: string) => { const w = weekNo(week), n = w < 2972 ? 4 : BOSSES60.length, i = w < 2972 ? w : w - 2; return BOSSES60[((i % n) + n) % n]; };

/** The same numbers for the same words, on every device. */
export function roll(seed: string) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

export const STRIKES = 3, STRIKE_DAYS = 4, CUP_DAY = 4, STRIKE_SECONDS = 45;
export const RIFT_CAP = (c: ClanId) => c === 'road' ? 45 : 35;
export const giftWorth = (c: ClanId) => c === 'lamp' ? 15 : 10;
export const CUP_INF = 15;
/** Influence of one strike: 10 for coming, up to 8 for how hard it was against what this squad did when the week began. */
export const strikeInf = (c: ClanId, dmg: number, usual: number) => 10 + Math.round(8 * Math.min(1, dmg / Math.max(1, usual * 1.25))) + (c === 'anvil' ? 3 : 0);

/** One of the eight. `f`: strength against the player's squad as it was on Monday. `zeal`: how often they come. */
export interface Commander { i: number; name: string; f: number; zeal: number }
export function commanders(clan: ClanId, week: string): Commander[] {
  const r = roll(`${clan}-${week}`), place = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ i, x: r() })).sort((a, b) => a.x - b.x).map(p => p.i);
  return CLANS[clan].people.map((name, i) => ({ i, name, f: 0.785 + 0.05 * place[i] + r() * 0.04, zeal: 0.62 + r() * 0.36 }));
}
/** v102: from this Monday on each commander keeps hours of their own and one day off, the same every week, so that a player gets to know them. Weeks before it stay as they were counted. */
export const HABITS_FROM = '2026-12-28';
export interface Habit { /** morning, afternoon or evening */ hour: 0 | 1 | 2; /** the day off, 0 is Monday */ rest: number }
/** Spread over the clan, so that on every day and at every hour somebody comes and somebody rests. */
export function habitOf(clan: ClanId, i: number): Habit { const r = roll(`${clan}-habits`), at = (n: number) => CLANS[clan].people.map((_, k) => ({ k, x: r() })).sort((a, b) => a.x - b.x).findIndex(p => p.k === i) % n, hour = at(3) as Habit['hour']; return { hour, rest: at(7) }; }
const COMES = [0.28, 0.46, 0.68];
/** What a commander has done by this moment. `day`: days since Monday, 0 to 7. dmg counts in usual strikes of the player's squad; `today` and `gave` are of the day itself. */
export function doneBy(clan: ClanId, week: string, c: Commander, day: number) {
  const r = roll(`${clan}-${week}-${c.i}`), own = week >= HABITS_FROM ? habitOf(clan, c.i) : null, now = Math.min(6, Math.floor(day)); let inf = 0, runs = 0, dmg = 0, gifts = 0, strikes = 0, today = 0, gave = false;
  for (let d = 0; d < 7; d++) {
    // a day off is nearly empty, the other six make up for it; `when` puts a moment into the hours this commander keeps
    const off = own?.rest === d, k_ = own ? off ? 0.15 : 1.16 : 1, z = Math.min(0.99, c.zeal * k_), when = (usual: number, x: number) => d + (own ? COMES[own.hour] + x * 0.26 : usual);
    const x = r(), a = r(), rift = Math.round(Math.min(1, (0.35 + 0.65 * x) * c.zeal * k_) * RIFT_CAP(clan)), at = when(0.3 + a * 0.6, a); if (at <= day) { inf += rift; runs += rift; }
    const g = r() < z * 0.7, y = r(), gAt = when(0.35 + y * 0.5, y); if (g && gAt <= day) { gifts++; inf += giftWorth(clan); if (d === now) gave = true; }
    for (let k = 0; k < STRIKES; k++) { const comes = r() < z, s = r(), sAt = when(0.3 + 0.2 * k + s * 0.18, (k + s) / STRIKES), hit = c.f * (0.85 + r() * 0.3); if (d < STRIKE_DAYS && comes && sAt <= day) { strikes++; if (d === now) today++; dmg += hit; inf += strikeInf(clan, hit, 1); } }
  }
  return { inf, dmg, runs, gifts, strikes, today, gave };
}
/** Health of the boss in usual strikes: all that the eight will do, and six and a half good ones from the player. */
export const bossSize = (clan: ClanId, week: string) => commanders(clan, week).reduce((a, c) => a + doneBy(clan, week, c, 7).dmg, 0) + 6.5;

/** What the clan has worn off the boss, in percent, and what everybody who struck it gets for that. */
export const STEPS60 = [{ at: 25, dust: 60 }, { at: 50, keys: 1 }, { at: 75, laurels: 25 }, { at: 100, keys: 2, glass: 20 }] as { at: number; dust?: number; keys?: number; laurels?: number; glass?: number }[];

// ---------- v111: the goal of the week ----------
/** One of three the chief sets on Monday or Tuesday; everybody who helped is paid once it is reached. Its prize is one more step after the boss's four, numbered 101. */
export type GoalId = 'runs' | 'strikes' | 'gifts';
export const GOAL_IDS: GoalId[] = ['runs', 'strikes', 'gifts'], GOAL_AT = 101, GOAL_DAYS = 2, GOAL_PAY = { at: GOAL_AT, dust: 120, laurels: 20 };
/** Everything a clan pays by a button: the boss's steps and the goal. */
export const PAYS: typeof STEPS60 = [...STEPS60, GOAL_PAY];
/** What one person is counted for: nearly half of what they could do, so that the goal needs them and does not chain them. */
const PART: Record<GoalId, (clan: ClanId) => number> = { runs: c => 3.5 * RIFT_CAP(c), strikes: () => 6, gifts: () => 3 };
/** `bots`: the game's commanders of that week, `people`: how many places belong to people. */
export const goalSize = (clan: ClanId, week: string, id: GoalId, bots: Commander[], people: number) => Math.round(bots.reduce((a, k) => a + doneBy(clan, week, k, 7)[id], 0) + people * PART[id](clan));
export const chiefGoal = (clan: ClanId, week: string): GoalId => GOAL_IDS[Math.floor(roll(`${clan}-${week}-goal`)() * 3)];

// ---------- the stores ----------
export type WorkId = 'forge' | 'road' | 'drums';
/** Influence of all nine fills the stores; full, they pay for one work that helps everybody until Sunday night. */
export const STORES = 1000;
export const WORKS60: Record<WorkId, { name: string; text: string }> = {
  forge: { name: 'The common furnace', text: 'Runs bring 10% more dust.' }, road: { name: 'Guards on the road', text: 'Runs bring 10% more gold.' }, drums: { name: 'War drums', text: 'Your squad strikes the boss 10% harder.' },
};
export const WORK_IDS = Object.keys(WORKS60) as WorkId[];
export const chiefWork = (clan: ClanId, week: string): WorkId => WORK_IDS[Math.floor(roll(`${clan}-${week}-work`)() * WORK_IDS.length)];

// ---------- the knockout ----------
/** -1 is the player, 0 to 7 the commanders. */
export type Seat = number;
export interface Match { round: 0 | 1 | 2 | 3; a: Seat; b: Seat; won: Seat | null }
export const ROUNDS = ['First round', 'Last eight', 'Last four', 'Final'];
/**
 * The knockout of nine. `seats` in order of influence; `mine`: how the player's fights went so far ('w' and 'l').
 * Only the eighth and the ninth play the first round. Fights without the player are settled by strength and the week's seed; the ones that
 * wait for the player stay open, and so does everything behind them.
 */
export const cup = (clan: ClanId, week: string, seats: Seat[], mine: string): Match[] => { const cs = commanders(clan, week); return knock(seats, s => cs[s].f, `${clan}-${week}`, mine); };
/** One knockout of nine for a clan, a guild and a star (guild66.ts). `mine` null: nobody waits for the player, -1 fights by its strength too. */
export function knock(seats: Seat[], f: (s: Seat) => number, seed: string, mine: string | null): Match[] {
  const out: Match[] = []; let k = 0;
  const play = (round: Match['round'], a: Seat | null, b: Seat | null): Seat | null => {
    if (a === null || b === null) { out.push({ round, a: a ?? -9, b: b ?? -9, won: null }); return null; }
    let won: Seat | null;
    if (mine !== null && (a === -1 || b === -1)) { const w = mine[k++]; won = w === 'w' ? -1 : w === 'l' ? (a === -1 ? b : a) : null; }
    else { const x = f(a) ** 6, y = f(b) ** 6; won = roll(`${seed}-${a}-${b}`)() < x / (x + y) ? a : b; }
    out.push({ round, a, b, won }); return won;
  };
  const s = seats, low = play(0, s[7], s[8]), q = [play(1, s[0], low), play(1, s[3], s[4]), play(1, s[1], s[6]), play(1, s[2], s[5])], h = [play(2, q[0], q[1]), play(2, q[2], q[3])]; play(3, h[0], h[1]);
  return out;
}
export const winnerOf = (m: Match[]) => m[m.length - 1].won;
/** The fight that waits for the player, if there is one. */
export const nextOf = (m: Match[]) => m.find(x => x.won === null && (x.a === -1 || x.b === -1) && x.a !== -9 && x.b !== -9);
/** The player never came: whoever waited goes on. */
export const settled = (clan: ClanId, week: string, seats: Seat[], mine: string) => cup(clan, week, seats, mine.includes('l') ? mine : mine + 'l');
/** What a won round pays in Laurels, and the title. */
export const CUP_PAY = [10, 15, 25, 50];

const ORDER: Role[] = ['tank', 'support', 'damage'];
/** Eight different heroes, one to lead each commander's five: the face they are known by. */
export function leads<T>(clan: ClanId, all: T[]): T[] { const r = roll(`${clan}-leads`), l: T[] = []; for (let k = 0; l.length < Math.min(8, all.length) && k < 400; k++) { const h = all[Math.floor(r() * all.length)]; if (!l.includes(h)) l.push(h); } return l; }
/** Five fighters of a commander by role, like any squad of the ring (v64): two tanks in front, a support, two damage dealers. The lead is the strongest. */
export function squadOf<T extends { id: string; cls: HeroClass }>(seed: string, all: T[], lead: T): { h: T; w: number }[] {
  const r = roll(seed), l: T[] = [lead], need: Role[] = ['tank', 'tank', 'support', 'damage', 'damage'], at = need.indexOf(ROLE[lead.cls]); need.splice(at, 1);
  for (const k of need) { const of = all.filter(h => ROLE[h.cls] === k && !l.includes(h)); l.push(of[Math.floor(r() * of.length)]); }
  l.sort((a, b) => ORDER.indexOf(ROLE[a.cls]) - ORDER.indexOf(ROLE[b.cls])); const w = l.map(h => h === lead ? 1.25 : 0.85 + r() * 0.3), sum = w.reduce((a, b) => a + b, 0); return l.map((h, i) => ({ h, w: w[i] / sum }));
}
/** v61: when the rounds of a shared clan’s cup are fought, in days since Monday, UTC: all on Friday since v66, because Saturday belongs to the guild and Sunday to the star. */
export const ROUND_AT = [10, 13, 16, 19].map(h => CUP_DAY + h / 24);
