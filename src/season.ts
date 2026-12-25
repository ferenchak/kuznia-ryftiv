// v50: the guild season. Each week the guilds fight over one star. Runs, waves and duels bring light; the three brightest guilds hang
// a banner on the star, three banners take it, six stars are the galaxy. v66: for a player in a clan light only sets the seat, and the
// place is fought out on Sunday (guildhall66.ts, `onStar`); without a clan it is still the place by light. The other guilds are run by the game for now, and the
// screens say so. Minisol is counted here too: how much a guild may buy in a week, and how much it won. No screens: galaxy.ts draws.
import { cx } from './econ';
import { SYSTEMS, systemIx, type StarSystem } from './worlds';
import { localDay, sameDay, WEEK_AHEAD } from './state';
import { track } from './analytics';
import { note } from './chronicle';
import { addTrust } from './tale';
import { harder, lights, SHARE_AT } from './guild66';
import { closeGuildWeek, riftInf } from './centre67';

export interface SeasonResult { week: string; sys: string; rank: number; light: number; banners: number; took: boolean; galaxy?: boolean; /** the place was fought for on Sunday */ cup?: boolean }
export interface SeasonState {
  week: string; /** this week's star */ sys: string; light: number; /** what brought it, for the standings */ from: { rooms: number; guardians: number; waves: number; duels: number };
  banners: Record<string, number>; /** stars taken */ held: string[]; results?: SeasonResult[]; /** the day the last tribute was taken */ tribute?: string;
  /** the star a guild master chose for next week */ next?: string;
  /** v66: the last week that was closed, so that none is closed twice */ closed?: string;
  /** v66: a week whose place a shared guild still has to tell */ due?: { week: string; sys: string; light: number; rank: number };
  /** Minisol this week */ bought: number; won: number; /** the week the purse counts for */ pweek: string;
}
/** Minisol the Market sells one guild in a week. */
export const WEEK_STOCK = 500;
/** Banners that take a star. */
export const TAKE = 3;
/** The floor whose guardian must fall before a guild may raise its banner. */
export const SEASON_FLOOR = 3;
export const LIGHT = { room: 1, guardian: 6, /** a minute held in Survival */ wave: 3, duel: 12 };
export interface Prize { glass: number; hero?: number; chests?: number; banners: number }
export const PRIZES: { upTo: number; say: string; p: Prize }[] = [
  { upTo: 1, say: '1st', p: { glass: 120, hero: 1, chests: 2, banners: 3 } }, { upTo: 2, say: '2nd', p: { glass: 80, chests: 2, banners: 2 } },
  { upTo: 3, say: '3rd', p: { glass: 50, chests: 2, banners: 1 } }, { upTo: 6, say: '4th to 6th', p: { glass: 25, chests: 1, banners: 0 } }, { upTo: 9, say: '7th to 9th', p: { glass: 10, banners: 0 } }];
export const prizeOf = (rank: number) => PRIZES.find(x => rank <= x.upTo)!.p;
/** Light of the week that earns the whole prize of the guild's place; from SHARE_AT up to it, half the Minisol and no chests. */
export const FULL_AT = 800;
const NONE: Prize = { glass: 0, banners: 0 };
export function shareOf(rank: number, light: number): Prize { const p = prizeOf(rank); return light >= FULL_AT ? p : light >= SHARE_AT ? { glass: Math.ceil(p.glass / 2), banners: p.banners } : { ...NONE, banners: p.banners }; }
/** The best place a base without a clan can be paid for by light: the star itself is only won on a Sunday. */
export const ALONE = 3;
/** What a finished week pays: by share after a Sunday fight, by light for a base on its own. Weeks of before v66 say nothing about it and keep their prize. */
export const paidFor = (r: SeasonResult): Prize => r.cup ? shareOf(r.rank, r.light) : prizeOf(r.cup === false ? Math.max(ALONE, r.rank) : r.rank);

const monday = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
export const weekOf = (t = Date.now()) => localDay(monday(t).getTime());
/** Next Monday, by the calendar, so a clock change does not move it. */
export const weekEnds = () => { const d = monday(); d.setDate(d.getDate() + 7); return d.getTime(); };
export const seasonOpen = () => cx().holdState().depth > SEASON_FLOOR;

const byId = (id: string) => SYSTEMS.find(s => s.id === id) ?? SYSTEMS[0];
/** The first star the way reaches that is not yours yet; once all of them are, the farthest one is defended. */
/** Stars the way reaches and the guild does not hold yet. */
export const openStars = () => { const s = cx().S().season, far = systemIx(cx().holdState().depth); return SYSTEMS.filter((x, i) => i <= far && !s?.held.includes(x.id)); };
function pickStar(held: string[], next?: string): string {
  const far = systemIx(cx().holdState().depth), open = SYSTEMS.filter((_, i) => i <= far); if (next && !held.includes(next) && open.some(s => s.id === next)) return next;
  return (open.find(s => !held.includes(s.id)) ?? open[open.length - 1]).id;
}
export interface Row { name: string; light: number; you: boolean }
export const rivalsUp = () => Math.round((harder(season().held.length) - 1) * 100);
/** The standings at a moment of a week: `f` is the part of the week gone. */
function rows(s: SeasonState, f: number): Row[] {
  const sys = byId(s.sys), l = lights(sys.guilds, sys.id, s.week, s.held.length, f), out: Row[] = sys.guilds.map((name, i) => ({ name, light: l[i], you: false }));
  out.push({ name: '', light: s.light, you: true });
  return out.sort((a, b) => b.light - a.light || +b.you - +a.you);
}
const gone = () => { const a = monday().getTime(); return Math.min(1, Math.max(0, (Date.now() - a) / (weekEnds() - a))); };

/** v66: how the week's star was settled: a place, 'server' when a shared guild's answer brings it later, null for a base without a clan. */
let starPlace: (week: string) => number | 'server' | null = () => null, inGuild = () => false, sharedLight = (): number | null => null;
export const onStar = (place: typeof starPlace, member: typeof inGuild, light: typeof sharedLight) => { starPlace = place; inGuild = member; sharedLight = light; };
/** The player stands in a guild, so the star is fought for on Sunday. */
export const sundayFight = () => inGuild();
/** Light of the eight others and of the player for a week that may be over but not turned yet; null when the save knows another week. */
export function lightOf(week: string, f: number): { sys: string; held: number; mine: number; others: { i: number; inf: number }[] } | null {
  const s = cx().S().season; if (!s || s.week !== week) return null; const sys = byId(s.sys); return { sys: sys.id, held: s.held.length, mine: s.light, others: lights(sys.guilds, sys.id, week, s.held.length, f).map((inf, i) => ({ i, inf })) };
}
const weekBefore = (w: string) => new Date(Date.parse(`${w}T00:00:00Z`) - 7 * 864e5).toISOString().slice(0, 10);
/** A week over a star is finished: banners go up and the prize waits. A week is closed once, whoever tells of it: the server counts days by UTC, the season by the player's own clock. */
export function closeWeek(s: SeasonState, x: { week: string; sys: string; rank: number; light: number; cup?: boolean }) {
  if (x.week <= (s.closed ?? '')) return; s.closed = x.week; if (s.due && s.due.week <= x.week) delete s.due;
  closeGuildWeek(x.week, x.light, x.rank, !!x.cup); const p = prizeOf(x.cup ? x.rank : Math.max(ALONE, x.rank)), had = s.held.includes(x.sys), n = Math.min(TAKE, (s.banners[x.sys] ?? 0) + p.banners), took = !had && n >= TAKE;
  s.banners[x.sys] = n; if (took) s.held.push(x.sys);
  (s.results ??= []).push({ week: x.week, sys: x.sys, rank: x.rank, light: x.light, banners: p.banners, took, cup: !!x.cup, ...(took && s.held.length === SYSTEMS.length ? { galaxy: true } : {}) });
  const nm = byId(x.sys).name, end = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'last'][x.rank - 1];
  note('season', undefined, { text: took ? `The third banner went up over ${nm}. The star is ours.` : x.cup ? `The Sunday fight for ${nm} is over. ${x.rank === 1 ? 'Our master won it.' : x.rank <= 3 ? 'Our master came close.' : 'Our master went out early.'}` : `The week over ${nm} ended. We came ${end} of nine.`, keep: took ? 1 : 0 });
  if (x.rank === 1) { addTrust('gate', 1); addTrust('ferry', -1); } // Vell respects a win, Selma Spark was second again
  track('season_ended', { rank: x.rank, star: x.sys, took, cup: !!x.cup });
}
/** The shared guild has said all it knows. A week it paid nothing for is closed by light if the player only came to the clan during it (`by`), and forgotten otherwise. */
export function closeDue(by: (week: string) => boolean) { const s = cx().S().season, d = s?.due; if (!s || !d) return; delete s.due; if (d.light > 0 && by(d.week)) closeWeek(s, d); }
export function season(): SeasonState {
  const S = cx().S(), wk = weekOf();
  const s = (S.season ??= { week: wk, sys: pickStar([]), light: 0, from: { rooms: 0, guardians: 0, waves: 0, duels: 0 }, banners: {}, held: [], bought: 0, won: 0, pweek: wk });
  s.closed ??= weekBefore(s.week);
  if (!sameDay(s, 'pweek', wk, WEEK_AHEAD)) { // only forwards: a clock or a time zone set back is not a new week
    s.pweek = wk; s.bought = 0; s.won = 0; }
  if (!sameDay(s, 'week', wk, WEEK_AHEAD)) {
    const was = s.week, place = starPlace(was); if (s.week !== was) return s; // settling the clan's week paid a prize, which has turned this one already
    const byLight = { week: was, sys: s.sys, light: s.light, rank: rows(s, 1).findIndex(r => r.you) + 1 };
    if (place === 'server') { if (was > s.closed) s.due = byLight; } else if (s.light > 0) closeWeek(s, place ? { ...byLight, rank: place, cup: true } : byLight);
    s.week = wk; s.light = 0; s.from = { rooms: 0, guardians: 0, waves: 0, duels: 0 }; s.sys = pickStar(s.held, s.next); delete s.next; cx().save();
  }
  return s;
}
export const seasonStar = (): StarSystem => byId(season().sys);
export const standings = () => { const s = season(), l = sharedLight(); return rows(l === null ? s : { ...s, light: l }, gone()); };
export const myRank = () => standings().findIndex(r => r.you) + 1;
/** Light still needed to stand a place higher, and which place that is. */
export function nextPlace() { const l = standings(), i = l.findIndex(r => r.you); return i > 0 ? { place: i, light: l[i - 1].light - l[i].light + 1 } : null; }
/** Light still needed for a place that hangs banners; 0 once the guild stands there. */
export function toBanner() { const l = standings(), i = l.findIndex(r => r.you), t = PRIZES.filter(p => p.p.banners).length; return i < t ? 0 : l[t - 1].light - l[i].light + 1; }
export const holds = (id: string) => season().held.includes(id);
export const bannersOn = (id: string) => season().banners[id] ?? 0;
/** Light from a run or a duel. Returns what was added, 0 while the season is still closed to the guild. */
export function addLight(x: Partial<SeasonState['from']>) {
  if (!seasonOpen()) return 0;
  const s = season(), n = Math.round((x.rooms ?? 0) * LIGHT.room + (x.guardians ?? 0) * LIGHT.guardian + (x.waves ?? 0) * LIGHT.wave + (x.duels ?? 0) * LIGHT.duel); if (n <= 0) return 0;
  s.light += n; for (const k of Object.keys(s.from) as (keyof SeasonState['from'])[]) s.from[k] += x[k] ?? 0;
  riftInf(n);
  return n;
}

/** What the held stars pay each day; the home star always gives a little dust. */
export function tribute() { const n = season().held.length; return { dust: 15, gold: 60 * n, glass: 3 * n }; }
export const tributeReady = () => seasonOpen() && !sameDay(season(), 'tribute');
export function takeTribute() {
  if (!tributeReady()) return null; const t = tribute(), S = cx().S(); season().tribute = cx().dayKey();
  S.gold += t.gold; S.dust = (S.dust ?? 0) + t.dust; if (t.glass) winGlass(t.glass); cx().save(); track('tribute_taken', { stars: season().held.length }); return t;
}
/** Takes the oldest finished week that still has its prize waiting. */
export const seasonResult = () => season().results?.[0];
export function takeResult(week: string) {
  const s = season(); if (s.results?.[0]?.week !== week) return null; const r = s.results.shift()!; const p = paidFor(r), S = cx().S(), hero = (p.hero ?? 0) + (r.galaxy ? 2 : 0);
  winGlass(p.glass); S.chests += p.chests ?? 0; if (hero) S.hchest = (S.hchest ?? 0) + hero; cx().save(); return { r, p: { ...p, hero } };
}

// ---------- Minisol: how much there is ----------
/** Minisol that was won, not bought. Every source goes through here, so the purse can show both. */
export function winGlass(n: number) { if (n <= 0) return; const S = cx().S(); S.glass = (S.glass ?? 0) + n; season().won += n; }
export const stockLeft = () => Math.max(0, WEEK_STOCK - season().bought);
