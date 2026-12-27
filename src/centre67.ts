// v67: the season of the Centre, its rules and its save (S.centre67); centrehall67.ts draws it. Thirteen weeks, then the Centre shares
// its legacy: half goes to the guilds by influence, three tenths to commanders by what each brought, two tenths evenly to everyone who
// came for eight weeks. No guild is counted for more than a fifth of all influence, so the first winner does not also win the second
// season. The numbers here are parts of an "even part", what one commander of 729 would get if all were alike. The other guilds are
// run by the game, and the page says so. Copied into art-src/balance/sim.mjs. Tested in tests/centre67.test.mjs.
import { cx } from './econ';
import { grow73 } from './halls73';
import { FIRST, guildWeek, hash, LIGHT_TOP, seasonNo, weekIn, WEEKS, weight } from './guild66';
import { giveShards } from './keys62';
import { season, sundayFight, weekOf, winGlass } from './season';
import { sameDay, newDay, WEEK_AHEAD } from './state';
import { SYSTEMS } from './worlds';
import { track } from './analytics';

export { FIRST, guildWeek, LIGHT_TOP, placeInf, seasonNo, weekIn, WEEKS, weight } from './guild66';
/** What all weeks of a season weigh together. */
export const WHOLE = WEEKS + 1;
/** The day the Centre shares: the Monday after the last week. */
export const shareDay = (no: number) => new Date(Date.parse(`${FIRST}T00:00:00Z`) + no * WEEKS * 7 * 864e5);

/** Influence a commander brings. Runs and the arena have a limit for a day, the rest is limited by itself. */
export const DAY_CAP = 150, CUP67 = 30, GIFT67 = 10, LAND67 = 60;
/** Influence that makes a week count, and how many such weeks earn the even fifth. */
export const WEEK_MIN = 100, NEED_WEEKS = 8;
/** What an ordinary commander brings in a week. */
export const USUAL = 680;
/** One even part of the legacy. */
export const EVEN = { laurels: 500, dust: 6000, glass: 200, key: 20 };
export const SPLIT = { guild: .5, own: .3, even: .2 }, GUILD_TOP = .2, OWN_TOP = 2;

/** The eight other guilds of a season, and what each brings in an ordinary week. */
const STRONG = [1900, 1600, 1350, 1150, 950, 750, 550, 400];
export function rivals67(no: number): { name: string; week: number }[] {
  const all = [...new Set(SYSTEMS.flatMap(s => s.guilds))].sort((a, b) => hash(`${a}${no}`) - hash(`${b}${no}`)); return STRONG.map((week, i) => ({ name: all[i], week }));
}
/** What a rival has by the part `f` of week `n`. */
export function rivalInf(r: { name: string; week: number }, no: number, n: number, f: number) { let sum = 0; for (let k = 1; k <= n; k++) sum += r.week * (.8 + .4 * hash(`${r.name}${no}-${k}`)) * weight(k) * (k < n ? 1 : f); return Math.round(sum); }

export interface Parts { guild: number; own: number; even: number }
/** The three parts of one commander, 1 being an even part. `weighed`: how many weeks have gone, the last one counted twice. */
export function partsOf(guild: number, others: number[], own: number, weighed: number, even: boolean): Parts {
  const all = guild + others.reduce((a, b) => a + b, 0);
  return { guild: all ? SPLIT.guild * 9 * Math.min(GUILD_TOP, guild / all) : 0, own: SPLIT.own * Math.min(OWN_TOP, own / (USUAL * Math.max(.5, weighed))), even: even ? SPLIT.even : 0 };
}
export const sumOf = (p: Parts) => p.guild + p.own + p.even;
export const payOf = (x: number) => ({ laurels: Math.round(EVEN.laurels * x), dust: Math.round(EVEN.dust * x / 10) * 10, glass: Math.round(EVEN.glass * x), key: Math.round(EVEN.key * x) });

// ---------- the save ----------
interface Total { n: number; /** influence of the season */ own: number; guild: number; /** weeks that count */ played: number }
export interface Centre67S extends Total { /** the week that runs, and what it brought */ week: string; now: number; /** the day, and what runs and the arena brought on it */ day: string; got: number; /** light of a shared guild this week, as the server last said */ light: number; /** the last season that was paid */ last?: number; /** the same of the week before, for a week that is closed late */ was?: { week: string; light: number }; /** seasons that wait to be shared */ due?: Total[]; /** v111: the hall of fame, one row for each season that was shared, the newest last */ past?: Past[] }
/** A season as it is remembered: its first three guilds ('' is the player's own), the guild's place, and what the player brought and got. */
export interface Past { n: number; top: string[]; place: number; own: number; laurels: number; first?: string }
type Box = { centre67?: Centre67S };
const whole = (x: unknown) => { const n = Math.floor(Number(x)); return n > 0 && n < 1e7 ? n : 0; };
let clean = false;
function box(): Centre67S {
  const S = cx().S() as unknown as Box, wk = weekOf(); let c = S.centre67;
  if (!c || typeof c !== 'object' || typeof c.week !== 'string') c = S.centre67 = { n: seasonNo(wk), own: 0, guild: 0, played: 0, week: wk, now: 0, day: '', got: 0, light: 0 };
  if (!clean) { clean = true; for (const k of ['own', 'guild', 'played', 'now', 'got', 'light'] as const) c[k] = whole(c[k]); c.n = whole(c.n) || seasonNo(c.week); if (c.last !== undefined) c.last = whole(c.last);
    if (c.due) { c.due = (Array.isArray(c.due) ? c.due : []).filter(d => d && whole(d.n)).map(d => ({ n: whole(d.n), own: whole(d.own), guild: whole(d.guild), played: whole(d.played) })); if (!c.due.length) delete c.due; } }
  if (!sameDay(c, 'week', wk, WEEK_AHEAD)) {
    if (c.now >= WEEK_MIN) c.played = Math.min(c.played + 1, weekIn(c.week)); c.was = { week: c.week, light: c.light }; c.week = wk; c.now = c.light = 0; const no = seasonNo(wk);
    if (no !== c.n) { if (c.own > 0 && c.n > (c.last ?? 0)) (c.due ??= []).push({ n: c.n, own: c.own, guild: c.guild, played: c.played }); c.n = no; c.own = c.guild = c.played = 0; }
    cx().save();
  } else if (seasonNo(c.week) < c.n) { // the clock was ahead and has come back: the season that was closed too early goes on
    const no = seasonNo(c.week), i = c.due?.findIndex(d => d.n === no) ?? -1, d = i >= 0 ? c.due!.splice(i, 1)[0] : { own: 0, guild: 0, played: 0 }; if (c.due && !c.due.length) delete c.due;
    c.n = no; c.own += d.own; c.guild += d.guild; c.played = Math.min(WEEKS, d.played); cx().save();
  }
  return c;
}
/** Influence of the week it was earned in: word of a shared clan's win can come after that week, even after its season. */
function put(n: number, week?: string) {
  const c = box(), w = week ?? c.week, x = n * weight(weekIn(w)), no = seasonNo(w); if (w === c.week) c.now += x;
  if (no === c.n) c.own += x; else { const d = c.due?.find(q => q.n === no); if (d) d.own += x; } return x;
}
const inShared = () => !!(cx().S() as { clan61?: { code?: string } }).clan61?.code;
/** The server has said what light the shared guild has. */
export function noteLight(week: string, light: number) { const c = box(), n = whole(light); if (week === c.week) c.light = n; else if (week === c.was?.week) c.was.light = n; }
/** From runs, Survival and the arena: the light they bring, up to the day's limit. */
export function riftInf(light: number) { const c = box(); if (newDay(c, 'day')) c.got = 0; const n = Math.min(light, DAY_CAP - c.got); if (n <= 0) return 0; c.got += n; return put(n); }
export const cupInf = (wins = 1, week?: string) => { grow73('cups', wins, week); return put(CUP67 * wins, week); }, giftInf = () => { grow73('gifts'); return put(GIFT67); }, landInf = () => put(LAND67), /** a seal or a goal of the season (halls73.ts): the same in every week, so nobody gains by keeping it for the last one */ goalInf = (n: number, week?: string) => put(n / weight(weekIn(week ?? box().week)), week);
/** A week of the guild is over (season.ts closes each one once). It counts for the season it belonged to, also when the word comes late. */
export function closeGuildWeek(week: string, light: number, rank: number, fought: boolean) {
  const c = box(); if (!fought) return; const no = seasonNo(week), n = guildWeek((inShared() && seenLight(week)) || light, rank) * weight(weekIn(week)); if (no === c.n) c.guild += n; else { const d = c.due?.find(x => x.n === no); if (d) d.guild += n; }
}
const gone = () => { const a = new Date(`${box().week}T00:00:00`).getTime(); return Math.min(1, Math.max(0, (Date.now() - a) / (7 * 864e5))); };

/** What the player's guild has gathered in the season that runs, this week's light with it. */
export function guildInf(): number { const c = box(); return c.guild + (sundayFight() ? Math.min(LIGHT_TOP, inShared() ? c.light : season().light) * weight(weekIn(c.week)) : 0); }
export interface Now { no: number; week: number; own: number; played: number; /** today's influence from runs and the arena */ today: number; clan: boolean; parts: Parts; rows: { name: string; inf: number; you: boolean }[]; place: number; /** the even fifth can still be reached */ can: boolean }
export function centreNow(): Now {
  const s = season(), c = box(), n = weekIn(c.week), f = gone(), clan = sundayFight(); if (newDay(c, 'day')) c.got = 0;
  const mine = c.guild + (clan ? Math.min(LIGHT_TOP, inShared() ? c.light : s.light) * weight(n) : 0), others = rivals67(c.n).map(r => ({ name: r.name, inf: rivalInf(r, c.n, n, f), you: false }));
  const rows = [...others, { name: '', inf: mine, you: true }].sort((a, b) => b.inf - a.inf || +b.you - +a.you), can = c.played + (c.now >= WEEK_MIN ? 1 : 0) + (WEEKS - n + (c.now >= WEEK_MIN ? 0 : 1)) >= NEED_WEEKS;
  return { no: c.n, week: n, own: c.own, played: c.played + (c.now >= WEEK_MIN ? 1 : 0), today: c.got, clan, rows, place: rows.findIndex(r => r.you) + 1, can, parts: partsOf(mine, others.map(o => o.inf), c.own, n - 1 + f * weight(n), can) };
}
/** The light the guild was seen with in a week that is being closed. */
export const seenLight = (week: string) => { const c = (cx().S() as unknown as Box).centre67; return c?.week === week ? c.light : c?.was?.week === week ? c.was.light : 0; };

// ---------- the sharing ----------
export interface Legacy { /** the nine guilds as they ended, '' is the player's own */ rows: { name: string; inf: number }[]; own: number; n: number; place: number; played: number; parts: Parts; pay: ReturnType<typeof payOf> }
/** A finished season whose share waits. A shared guild may still owe the word of its last Sunday. */
export function legacy(): Legacy | null {
  const s = season(), c = box(), d = c.due?.[0]; if (!d || s.due) return null; const o = rivals67(d.n).map(r => rivalInf(r, d.n, WEEKS, 1)), parts = partsOf(d.guild, o, d.own, WHOLE, d.played >= NEED_WEEKS);
  const rows = [...rivals67(d.n).map((r, i) => ({ name: r.name, inf: o[i] })), { name: '', inf: d.guild }].sort((a, b) => b.inf - a.inf || +!b.name - +!a.name);
  return { rows, own: d.own, n: d.n, place: o.filter(x => x > d.guild).length + 1, played: d.played, parts, pay: payOf(sumOf(parts)) };
}
const words3 = (x: unknown) => (Array.isArray(x) ? x : []).filter((w): w is string => typeof w === 'string' && w.length < 40).slice(0, 3);
/** The seasons behind, the newest first; a save may come from anywhere. */
export const past111 = (): Past[] => { const l = box().past; return (Array.isArray(l) ? l : []).filter(p => p && whole(p.n)).map(p => ({ n: whole(p.n), top: words3(p.top), place: Math.min(9, Math.max(1, whole(p.place))), own: whole(p.own), laurels: whole(p.laurels), ...(typeof p.first === 'string' ? { first: p.first.slice(0, 40) } : {}) })).sort((a, b) => b.n - a.n); };
/** `first`: the hero who led the squad as the season ended. */
export function takeLegacy(n: number, first?: string): Legacy | null {
  const l = legacy(); if (!l || l.n !== n) return null; const c = box(), S = cx().S() as ReturnType<ReturnType<typeof cx>['S']> & { laurels?: number }; c.due!.shift(); c.last = Math.max(c.last ?? 0, n); c.past = [...past111().filter(p => p.n !== n), { n, top: l.rows.slice(0, 3).map(r => r.name), place: l.place, own: l.own, laurels: l.pay.laurels, ...(first ? { first } : {}) }].sort((a, b) => a.n - b.n).slice(-24); if (!c.due!.length) delete c.due;
  S.laurels = (S.laurels ?? 0) + l.pay.laurels; S.dust = (S.dust ?? 0) + l.pay.dust; winGlass(l.pay.glass); if (l.pay.key) giveShards(l.pay.key, true); cx().save(); track('legacy_taken', { season: n, place: l.place, weeks: l.played }); return l;
}
