// v50: the guild season. Each week the guilds fight over one star. Runs, waves and duels bring light; the three brightest guilds hang
// a banner on the star, three banners take it, six stars are the galaxy. The other guilds are run by the game for now, and the
// screens say so. Minisol is counted here too: how much a guild may buy in a week, and how much it won. No screens: galaxy.ts draws.
import { cx } from './econ';
import { SYSTEMS, systemIx, type StarSystem } from './worlds';
import { localDay, sameDay, WEEK_AHEAD } from './state';
import { track } from './analytics';
import { note } from './chronicle';
import { addTrust } from './tale';

export interface SeasonResult { week: string; sys: string; rank: number; light: number; banners: number; took: boolean; galaxy?: boolean }
export interface SeasonState {
  week: string; /** this week's star */ sys: string; light: number; /** what brought it, for the standings */ from: { rooms: number; guardians: number; waves: number; duels: number };
  banners: Record<string, number>; /** stars taken */ held: string[]; results?: SeasonResult[]; /** the day the last tribute was taken */ tribute?: string;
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
  { upTo: 1, say: '1st', p: { glass: 120, hero: 1, chests: 2, banners: 3 } }, { upTo: 2, say: '2nd', p: { glass: 80, hero: 1, banners: 2 } },
  { upTo: 3, say: '3rd', p: { glass: 50, chests: 2, banners: 1 } }, { upTo: 6, say: '4th to 6th', p: { glass: 25, chests: 1, banners: 0 } }, { upTo: 9, say: '7th to 9th', p: { glass: 10, banners: 0 } }];
export const prizeOf = (rank: number) => PRIZES.find(x => rank <= x.upTo)!.p;

const monday = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
export const weekOf = (t = Date.now()) => localDay(monday(t).getTime());
/** Next Monday, by the calendar, so a clock change does not move it. */
export const weekEnds = () => { const d = monday(); d.setDate(d.getDate() + 7); return d.getTime(); };
export const seasonOpen = () => cx().holdState().depth > SEASON_FLOOR;

const byId = (id: string) => SYSTEMS.find(s => s.id === id) ?? SYSTEMS[0];
/** The first star the way reaches that is not yours yet; once all of them are, the farthest one is defended. */
function pickStar(held: string[]): string {
  const far = systemIx(cx().holdState().depth), open = SYSTEMS.filter((_, i) => i <= far);
  return (open.find(s => !held.includes(s.id)) ?? open[open.length - 1]).id;
}
function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
/** What each of the eight brings in a whole week, before chance: a guild that plays about ten runs a day ends near the third. */
const PACE = [1900, 1500, 1150, 880, 650, 460, 300, 160];
export interface Row { name: string; light: number; you: boolean }
/** Every star a guild holds makes its rivals try harder. */
const harder = (held: number) => 1 + .12 * held;
export const rivalsUp = () => Math.round((harder(season().held.length) - 1) * 100);
/** The standings at a moment of a week: `f` is the part of the week gone. */
function rows(s: SeasonState, f: number): Row[] {
  const sys = byId(s.sys), hard = harder(s.held.length);
  const out: Row[] = sys.guilds.map((name, i) => {
    const total = PACE[(i + Math.floor(hash(s.week + s.sys) * 8)) % 8] * (.86 + .28 * hash(name + s.week)) * hard, days = f * 7, d = Math.floor(days);
    // a guild plays harder on some days than on others; the seven shares add up to one
    const w = Array.from({ length: 7 }, (_, k) => .5 + hash(name + s.week + k)), sum = w.reduce((a, b) => a + b, 0);
    let got = 0; for (let k = 0; k < Math.min(7, d); k++) got += w[k]; if (d < 7) got += w[d] * (days - d);
    return { name, light: Math.round(total * got / sum), you: false };
  });
  out.push({ name: '', light: s.light, you: true });
  return out.sort((a, b) => b.light - a.light || +b.you - +a.you);
}
const gone = () => { const a = monday().getTime(); return Math.min(1, Math.max(0, (Date.now() - a) / (weekEnds() - a))); };

export function season(): SeasonState {
  const S = cx().S(), wk = weekOf();
  const s = (S.season ??= { week: wk, sys: pickStar([]), light: 0, from: { rooms: 0, guardians: 0, waves: 0, duels: 0 }, banners: {}, held: [], bought: 0, won: 0, pweek: wk });
  if (!sameDay(s, 'pweek', wk, WEEK_AHEAD)) { // only forwards: a clock or a time zone set back is not a new week
    s.pweek = wk; s.bought = 0; s.won = 0; }
  if (!sameDay(s, 'week', wk, WEEK_AHEAD)) {
    if (s.light > 0) {
      const rank = rows(s, 1).findIndex(r => r.you) + 1, p = prizeOf(rank), had = s.held.includes(s.sys), n = Math.min(TAKE, (s.banners[s.sys] ?? 0) + p.banners), took = !had && n >= TAKE;
      s.banners[s.sys] = n; if (took) s.held.push(s.sys);
      (s.results ??= []).push({ week: s.week, sys: s.sys, rank, light: s.light, banners: p.banners, took, ...(took && s.held.length === SYSTEMS.length ? { galaxy: true } : {}) });
      const nm = byId(s.sys).name, end = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'last'][rank - 1];
      note('season', undefined, { text: took ? `The third banner went up over ${nm}. The star is ours.` : `The week over ${nm} ended. We came ${end} of nine.`, keep: took ? 1 : 0 });
      if (rank === 1) { addTrust('gate', 1); addTrust('ferry', -1); } // Vell respects a win, Selma Spark was second again
      track('season_ended', { rank, star: s.sys, took });
    }
    s.week = wk; s.light = 0; s.from = { rooms: 0, guardians: 0, waves: 0, duels: 0 }; s.sys = pickStar(s.held); cx().save();
  }
  return s;
}
export const seasonStar = (): StarSystem => byId(season().sys);
export const standings = () => rows(season(), gone());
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
  const s = season(); if (s.results?.[0]?.week !== week) return null; const r = s.results.shift()!; const p = prizeOf(r.rank), S = cx().S(), hero = (p.hero ?? 0) + (r.galaxy ? 2 : 0);
  winGlass(p.glass); S.chests += p.chests ?? 0; if (hero) S.hchest = (S.hchest ?? 0) + hero; cx().save(); return { r, p: { ...p, hero } };
}

// ---------- Minisol: how much there is ----------
/** Minisol that was won, not bought. Every source goes through here, so the purse can show both. */
export function winGlass(n: number) { if (n <= 0) return; const S = cx().S(); S.glass = (S.glass ?? 0) + n; season().won += n; }
export const stockLeft = () => Math.max(0, WEEK_STOCK - season().bought);
