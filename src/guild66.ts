// v66: the guild, its rules without a screen (guildhall66.ts draws it, clanhost.ts counts it for clans of real people). Nine clans
// stand together. Friday's cup gives a clan its champion; on Saturday the nine champions fight for the master's chair; on Sunday the
// master fights eight other guilds for the week's star. Whoever is out may send their squad to help their champion, which adds strength.
// Three knockouts of nine, one shape (`knock` in clan60.ts). Places the player's side can hold are -1, the others 0 to 7.
// What the game's clans and guilds do comes from the week and a name, so nothing about them is saved. Tested in tests/guild66.test.mjs.
import { CLANS, CLAN_IDS, knock, roll, type ClanId, type Match, type Seat } from './clan60.ts';

/** Days since Monday: Saturday and Sunday. */
export const GUILD_DAY = 5, STAR_DAY = 6;
/** Rounds of a shared guild, in days since Monday, UTC: 10:00, 13:00, 16:00 and 19:00 on Saturday, the same on Sunday. */
export const SAT_AT = [10, 13, 16, 19].map(h => GUILD_DAY + h / 24), SUN_AT = [10, 13, 16, 19].map(h => STAR_DAY + h / 24);
/** One squad of help, and how many a champion can take. */
export const HELP = 0.05, HELPERS = 5;
/** The same help in a guild of real clans: there the server fights without a hand, and every per cent weighs more. */
export const HELP61 = 0.02;
/** Laurels: a champion's win on Saturday, a master's win on Sunday, and a helper's share for each round their champion won. */
export const SAT_PAY = [15, 20, 30, 60], SUN_PAY = [20, 25, 40, 80], HELP_PAY = 5;
/** Influence of the week that earns a share of Sunday's prize in a shared guild; with the game's clans it is light, the same number. */
export const SHARE_AT = 50;

// ---------- names ----------
export const GUILDS66 = ['The Wide Hearth', 'Nine Lamps', 'The Mended Road', 'Iron Orchard', 'The Far Bell', 'Harbour of Stars', 'The Second Dawn', 'Stone and Sail', 'The Open Hand', 'Winter Banner', 'The Ember League', 'Hall of Doors'];
export const guildNameOf = (code: string) => GUILDS66[code ? Math.floor(roll(code)() * GUILDS66.length) : 0];
export interface GClan { name: string; chief: string; tint: string; crest: string }
const OTHERS: GClan[] = [
  { name: 'Stone Cradle', chief: 'Hestor Vane', tint: '#6b7280', crest: '<path d="M6 34h36l-5-9H11zM14 22h20l-4-9H18z"/>' },
  { name: 'The Night Shift', chief: 'Unit Forty', tint: '#4b4f8f', crest: '<path d="M30 6a18 18 0 1 0 10 28A15 15 0 0 1 30 6z"/>' },
  { name: 'Brass Wolves', chief: 'Ragna Holt', tint: '#a6702a', crest: '<path d="M8 6l8 8h16l8-8v18L24 42 8 24zM16 22l5 4-5 1zM32 22l-5 4 5 1z" fill-rule="evenodd"/>' },
  { name: 'River Folk', chief: 'Old Tamsel', tint: '#2f8f9c', crest: '<path d="M6 14c6-5 12-5 18 0s12 5 18 0v7c-6 5-12 5-18 0s-12-5-18 0zM6 28c6-5 12-5 18 0s12 5 18 0v7c-6 5-12 5-18 0s-12-5-18 0z"/>' },
  { name: 'The Quiet Ones', chief: 'Sill', tint: '#5f7d5a', crest: '<path d="M4 24c10-14 30-14 40 0-10 14-30 14-40 0zm20-7a7 7 0 1 0 0 14 7 7 0 0 0 0-14z" fill-rule="evenodd"/>' },
  { name: 'Seventh Bell', chief: 'Corin Ash', tint: '#8a3f6b', crest: '<path d="M22 5h4v5c8 1 9 11 12 23H10C13 21 14 11 22 10zM19 36h10a5 5 0 0 1-10 0z"/>' },
];
/** The eight clans of the game beside the player's own: two the player could have joined, and six more. */
export const clansBeside = (mine: ClanId): GClan[] => [...CLAN_IDS.filter(k => k !== mine).map(k => ({ name: CLANS[k].name, chief: CLANS[k].people[0], tint: CLANS[k].tint, crest: CLANS[k].crest })), ...OTHERS];
/** The same eight for a guild of real clans: a name that people already carry comes last, and the last ones are the first to make room. */
export const besideReal = (kinds: ClanId[]): GClan[] => { const all = clansBeside(kinds[0] ?? 'anvil'), two = all.slice(0, 2), used = (x: GClan) => kinds.some(k => CLANS[k].name === x.name); return [...all.slice(2), ...two.filter(x => !used(x)), ...two.filter(used)]; };

// ---------- Saturday ----------
export interface Side { i: number; /** strength against the player's squad of Monday */ f: number; /** what sets their seat */ inf: number }
const places = (r: () => number) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ i, x: r() })).sort((a, b) => a.x - b.x).map(p => p.i);
/** The champions of the eight other clans, and what their clans brought by `day`. */
export function champions(seed: string, week: string, day = 7): Side[] {
  const r = roll(`g-${seed}-${week}`), at = places(r); return at.map((p, i) => ({ i, f: 0.9 + 0.04 * p + r() * 0.03, inf: Math.round((2000 + 1700 * r()) * Math.min(1, day / GUILD_DAY)) }));
}
/** Strength of a commander of the player's clan once they carry its banner. */
export const bannerF = (f: number, helpers: number) => Math.max(1, f + 0.08) * (1 + HELP * Math.min(HELPERS, helpers));
export const seatsBy = (mine: number, others: { i: number; inf: number }[]): Seat[] => [{ i: -1, inf: mine }, ...others].sort((a, b) => b.inf - a.inf || a.i - b.i).map(x => x.i);
/** `mine`: how the player's own fights went, or null when somebody else fights for the clan with strength `f`. */
export const guildCup = (seed: string, week: string, seats: Seat[], mine: string | null, f = 1): Match[] => { const c = champions(seed, week); return knock(seats, s => s === -1 ? f : c[s].f, `g-${seed}-${week}`, mine); };

// ---------- Sunday ----------
/** What each of the eight guilds brings in a whole week, before chance: a base that plays about ten runs a day ends near the third. */
const PACE = [1900, 1500, 1150, 880, 650, 460, 300, 160];
export function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
/** Every star a guild holds makes its rivals try harder. */
export const harder = (held: number) => 1 + .12 * held;
/** Light of the eight guilds over a star after the part `f` of a week. */
export function lights(guilds: string[], sys: string, week: string, held: number, f: number): number[] {
  return guilds.map((name, i) => {
    const total = PACE[(i + Math.floor(hash(week + sys) * 8)) % 8] * (.86 + .28 * hash(name + week)) * harder(held), days = f * 7, d = Math.floor(days);
    // a guild plays harder on some days than on others; the seven shares add up to one
    const w = Array.from({ length: 7 }, (_, k) => .5 + hash(name + week + k)), sum = w.reduce((a, b) => a + b, 0);
    let got = 0; for (let k = 0; k < Math.min(7, d); k++) got += w[k]; if (d < 7) got += w[d] * (days - d);
    return Math.round(total * got / sum);
  });
}
/** Strength of the eight masters. A guild with more stars meets stronger ones. */
export function masters(sys: string, week: string, held: number): number[] { const r = roll(`s-${sys}-${week}`), at = places(r); return at.map(p => (0.98 + 0.045 * p + r() * 0.03) * (1 + .02 * held)); }
export const starCup = (sys: string, week: string, held: number, seats: Seat[], mine: string | null, f = 1): Match[] => { const m = masters(sys, week, held); return knock(seats, s => s === -1 ? f : m[s], `s-${sys}-${week}`, mine); };
/** The place a finished knockout gives to -1: 1, 2, 3 for the last four, 6 for the last eight, 9 for the first round. The same places season.ts pays. */
export function placeOf(m: Match[]): number { const lost = m.find(x => (x.a === -1 || x.b === -1) && x.won !== null && x.won !== -1); return lost ? [9, 6, 3, 2][lost.round] : 1; }
/** Rounds -1 has won. */
export const roundsWon = (m: Match[]) => m.filter(x => x.won === -1).length;
/** The player never came: whoever waited goes on. */
export const orLost = (mine: string) => mine.includes('l') ? mine : `${mine}l`;
/** Light of a shared guild: what its nine most active commanders brought on average, so a friend who rarely comes takes nothing away. */
export const sharedLight = (inf: number[]) => Math.round([...inf].sort((a, b) => b - a).slice(0, 9).reduce((a, b) => a + b, 0) / 9 * 2.4);

// ---------- the season, for the page (centre67.ts) and the server alike ----------
/** The Monday the first season began. */
export const FIRST = '2026-12-21', WEEKS = 13;
const weeksIn = (week: string) => Math.round((Date.parse(`${week}T00:00:00Z`) - Date.parse(`${FIRST}T00:00:00Z`)) / (7 * 864e5));
export const seasonNo = (week: string) => Math.max(0, Math.floor(weeksIn(week) / WEEKS)) + 1;
/** 1 to 13. */
export const weekIn = (week: string) => Math.max(0, weeksIn(week)) % WEEKS + 1;
/** Everything in the last week counts twice. */
export const weight = (n: number) => n === WEEKS ? 2 : 1;
/** A guild's week: its light, up to a limit, and the place of its Sunday. */
export const LIGHT_TOP = 1500;
export const placeInf = (rank: number) => rank === 1 ? 500 : rank === 2 ? 350 : rank === 3 ? 200 : rank <= 6 ? 100 : 50;
export const guildWeek = (light: number, rank: number) => Math.min(LIGHT_TOP, light) + placeInf(rank);

// ---------- v111: the Bastion ----------
/** What a guild has gathered in a season raises one building for all of it: five floors, and each brings a little more gold home from the Rift. It starts anew with the season. */
export const BASTION = [1500, 4500, 8500, 13000, 18000], BASTION_GOLD = 2;
export const bastionOf = (n: number) => { const lv = BASTION.filter(x => n >= x).length; return { lv, from: lv ? BASTION[lv - 1] : 0, to: BASTION[lv] as number | undefined }; };
