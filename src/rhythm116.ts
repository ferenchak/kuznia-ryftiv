// v116 (owner 2026-12-27: "a whole rework of the bonuses, the weekly and the monthly events"): one thing a day, one event a week, one a
// month. This file holds the rules of the week's bar and the month's stars; goals114.ts draws them under the three tasks of the day.
// Nobody has to learn a new coin: whatever one plays fills the week, a finished day is a star, a full week two more. The counting hangs
// on grow73 (halls73.ts), which already hears of every room, fight, raid and forging. Prizes are plain data; gifts.ts pays them.
// The weeks go round in fours, and in each one kind of play counts twice. A season is three months of four weeks and one last week, in
// which everything counts twice. What was reached and not taken waits in Gifts. Pace: art-src/balance/sim.mjs (`norhythm` for the old gifts).
import { cx, type Reward } from './econ';
import { FIRST, seasonNo, weekIn, WEEKS } from './guild66';
import { weekOf } from './season';
import { dayKey, localDay, sameDay, WEEK_AHEAD } from './state';
import { track } from './analytics';

export type Fed = 'rooms' | 'guards' | 'minutes' | 'arena' | 'raids' | 'forged' | 'days';
export const WORTH: Partial<Record<Fed, number>> = { rooms: 1, guards: 6, minutes: 3, arena: 12, raids: 4, forged: 4 };
export interface Step { at: number; r: Reward }
/** The last prize of the month: 'hero' is a Hero chest, 'shards' five key shards. The owner decides; nothing else changes with it. */
export const MONTH_TOP: 'hero' | 'shards' = 'hero';
export const WEEK_STEPS: Step[] = [{ at: 100, r: { dust: 100 } }, { at: 250, r: { rchest: 1 } }, { at: 450, r: { glass: 40 } }, { at: 700, r: { gchest: 1 } }, { at: 1000, r: { key: 2 } }];
export const MONTH_STEPS: Step[] = [{ at: 6, r: { dust: 200 } }, { at: 12, r: { glass: 40 } }, { at: 18, r: { gchest: 1 } }, { at: 24, r: MONTH_TOP === 'hero' ? { hchest: 1 } : { key: 5 } }];
export const FULL_WEEK = WEEK_STEPS[4].at, FULL_STARS = 2;
export interface Theme { id: 'hunt' | 'duels' | 'raids' | 'forge' | 'last'; name: string; say: string; art: string; to: string; twice: Fed[] }
export const THEMES: Theme[] = [
  { id: 'hunt', name: 'The Hunt', say: 'Rift rooms, guardians and Survival minutes count twice this week.', art: '/img/v57/guard-crack.webp?v=1', to: 'rift', twice: ['rooms', 'guards', 'minutes'] },
  { id: 'duels', name: 'Duels', say: 'Arena wins count twice this week.', art: '/img/v55/dock-arena.webp?v=1', to: 'arena', twice: ['arena'] },
  { id: 'raids', name: 'Raids', say: 'Raids count twice this week.', art: '/img/v44/r-map.webp?v=1', to: 'map', twice: ['raids'] },
  { id: 'forge', name: 'The Forge', say: 'Forging counts twice this week.', art: '/img/v44/dock-forge.webp?v=1', to: 'forge', twice: ['forged'] },
];
const LAST: Theme = { id: 'last', name: 'The last week', say: 'Everything counts twice in the last week of the season.', art: '/img/v55/crown.webp?v=1', to: 'rift', twice: ['rooms', 'guards', 'minutes', 'arena', 'raids', 'forged'] };
/** The hero of each month, lent for one run a day: those with a battle model of their own (ownmodels.ts). */
export const MOON = ['kael', 'vixen', 'nyx', 'lira', 'tor', 'eos', 'wren', 'bor', 'olena', 'pylyp'];
/** What a run with the lent hero brings of the gold, dust and ore of an ordinary one. Copied in sim.mjs (LENT). */
export const LENT_PAY = .5;

// ---------- the calendar ----------
const MONTH = 4, shift = (week: string, n: number) => localDay(new Date(`${week}T12:00:00`).setDate(new Date(`${week}T12:00:00`).getDate() + n * 7));
export const themeOf = (week: string) => weekIn(week) === WEEKS ? LAST : THEMES[(weekIn(week) - 1) % MONTH];
/** The Monday a week's month began, or '' in the last week of a season, which belongs to none. */
export const monthOf = (week: string) => weekIn(week) === WEEKS ? '' : shift(week, -((weekIn(week) - 1) % MONTH));
const monthNo = (week: string) => (seasonNo(week) - 1) * 3 + Math.floor((weekIn(week) - 1) / MONTH);

// ---------- the save ----------
interface Owe { k: 'w' | 'm'; at: string; got: number }
/** A week or a month that was left, kept in case the clock had only run ahead and comes back. */
interface Left extends Owe { n: number }
export interface Rhythm { /** the first day here: week and month come into sight on the next */ born: string; week: string; pts: number; /** prizes taken, a bit each */ got: number; mon: string; stars: number; mgot: number; /** prizes reached and not taken, of weeks and months gone by */ owe?: Owe[]; left?: Left[]; /** the day of the last lent run */ lent?: string }
type Box = { rhythm?: Rhythm; season?: { week?: string; light?: number }; halls73?: { n?: number; sum?: { days?: number } }; gifts?: { days?: number }; hold?: { runs?: number }; daily?: { streak?: number } };
const int = (x: unknown, max: number) => { const n = Math.floor(Number(x)); return n > 0 ? Math.min(n, max) : 0; }, day = (x: unknown) => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) ? x : '';
const reached = (l: Step[], n: number, got: number) => l.reduce((a, s, i) => n >= s.at && !(got >> i & 1) ? a | 1 << i : a, 0);
const daysIn = (mon: string) => Math.max(0, Math.round((Date.parse(dayKey()) - Date.parse(mon)) / 864e5));
/** Someone who comes in the middle of a month gets half a star for each day they could not play, twelve at most. */
const head = (mon: string) => mon ? Math.min(12, Math.floor(daysIn(mon) / 2)) : 0;
function begin(S: Box): Rhythm {
  const week = weekOf(), mon = monthOf(week), old = (S.gifts?.days ?? 0) > 0 && ((S.hold?.runs ?? 0) > 3 || (S.daily?.streak ?? 1) > 1);
  // a base that played before v116 brings the light of this week and the finished days of this season
  const pts = S.season?.week === week ? int(S.season.light, 1e6) : 0, days = S.halls73?.n === seasonNo(week) ? Math.min(int(S.halls73.sum?.days, 99), daysIn(mon || week) + 1) : 0;
  return { born: old ? FIRST : dayKey(), week, pts, got: 0, mon, stars: mon ? Math.max(days, head(mon)) + (pts >= FULL_WEEK ? FULL_STARS : 0) : 0, mgot: 0 };
}
let clean: unknown = null;
function box(): Rhythm {
  const S = cx().S() as unknown as Box, week = weekOf(), mon = monthOf(week);
  if (clean !== S.rhythm || !S.rhythm) { const r = S.rhythm as Partial<Rhythm> | undefined;
    S.rhythm = !r || typeof r !== 'object' || !day(r.week) ? begin(S) : { born: day(r.born) > dayKey() ? dayKey() : day(r.born) || FIRST, week: day(r.week), pts: int(r.pts, 1e6), got: int(r.got, 31), mon: day(r.mon), stars: int(r.stars, 99), mgot: int(r.mgot, 15), ...(day(r.lent) && { lent: r.lent }),
      ...(Array.isArray(r.owe) && { owe: r.owe.filter(o => o && (o.k === 'w' || o.k === 'm') && day(o.at) && int(o.got, 31)).slice(-12).map(o => ({ k: o.k, at: o.at, got: int(o.got, o.k === 'w' ? 31 : 15) })) }),
      ...(Array.isArray(r.left) && { left: r.left.filter(o => o && (o.k === 'w' || o.k === 'm') && day(o.at)).slice(-6).map(o => ({ k: o.k, at: o.at, n: int(o.n, 1e6), got: int(o.got, 31) })) }) }; clean = S.rhythm; }
  const x = S.rhythm!;
  // what is reached goes to Gifts, the rest is remembered; a week or month that was left before is taken up again as it was, with nothing to pay a second time
  const turn = (k: Owe['k'], from: string, to: string, l: Step[], n: number, got: number) => {
    const due = from ? reached(l, n, got) : 0, back = x.left?.find(o => o.k === k && o.at === to); if (due) (x.owe ??= []).push({ k, at: from, got: due });
    x.left = [...(x.left ?? []).filter(o => o !== back), ...(from ? [{ k, at: from, n, got: got | due }] : [])].slice(-6); return { n: back?.n ?? 0, got: back?.got ?? 0 };
  };
  const over = (at: string, to: string, ahead: number) => at < to || (Date.parse(at) - Date.parse(to)) / 864e5 > ahead;
  if (over(x.week, week, WEEK_AHEAD)) { const t = turn('w', x.week, week, WEEK_STEPS, x.pts, x.got); x.week = week; x.pts = t.n; x.got = t.got; cx().save(); }
  if (mon ? over(x.mon, mon, 30) : x.mon && x.mon < week) { const t = turn('m', x.mon, mon, MONTH_STEPS, x.stars, x.mgot); x.mon = mon; x.stars = t.n; x.mgot = t.got; cx().save(); }
  return x;
}
/** Something was played: called by grow73 for what belongs to this week. The caller saves. */
export function feed(id: string, n: number) {
  const x = box(); if (!(n > 0)) return; if (id === 'days') { if (x.mon) x.stars += Math.floor(n); return; }
  const w = WORTH[id as Fed]; if (!w) return; const was = x.pts; x.pts += Math.floor(n) * w * (themeOf(x.week).twice.includes(id as Fed) ? 2 : 1);
  if (was < FULL_WEEK && x.pts >= FULL_WEEK) { if (x.mon) x.stars += FULL_STARS; track('week_full', { theme: themeOf(x.week).id }); }
}

// ---------- what the sheet shows ----------
export interface StepNow extends Step { got: boolean; due: boolean }
const steps = (l: Step[], n: number, got: number): StepNow[] => l.map((s, i) => ({ ...s, got: !!(got >> i & 1), due: n >= s.at && !(got >> i & 1) }));
/** On the very first day the sheet holds the three tasks alone. */
export const rhythmOpen = () => box().born < dayKey();
export const weekNow = () => { const x = box(), end = new Date(`${shift(x.week, 1)}T00:00:00`).getTime(); return { theme: themeOf(x.week), pts: x.pts, steps: steps(WEEK_STEPS, x.pts, x.got), left: end - Date.now() }; };
export const monthNow = () => { const x = box(); if (!x.mon) return null; return { hero: MOON[monthNo(x.mon) % MOON.length], stars: x.stars, steps: steps(MONTH_STEPS, x.stars, x.mgot), left: new Date(`${shift(x.mon, MONTH)}T00:00:00`).getTime() - Date.now(), lent: !lentLeft() }; };
/** Prizes of the week and the month that can be taken. */
export const rhythmDue = () => { if (!rhythmOpen()) return 0; const x = box(); return [...steps(WEEK_STEPS, x.pts, x.got), ...(x.mon ? steps(MONTH_STEPS, x.stars, x.mgot) : [])].filter(s => s.due).length; };
/** Marks a prize as taken and says what it is; the caller pays it and saves. Null: it is not reached, or taken already. */
export function takeStep(k: 'w' | 'm', i: number): Reward | null {
  const x = box(), l = k === 'w' ? WEEK_STEPS : MONTH_STEPS, s = steps(l, k === 'w' ? x.pts : x.stars, k === 'w' ? x.got : x.mgot)[i]; if (!s?.due || (k === 'm' && !x.mon)) return null;
  if (k === 'w') x.got |= 1 << i; else x.mgot |= 1 << i; track(k === 'w' ? 'week_prize' : 'month_prize', { step: i + 1 }); return s.r;
}
/** What weeks and months gone by still owe, one gift each. */
export const owed116 = () => (box().owe ?? []).map(o => ({ id: `${o.k}:${o.at}`, k: o.k, list: (o.k === 'w' ? WEEK_STEPS : MONTH_STEPS).filter((_, i) => o.got >> i & 1).map(s => s.r) }));
export function payOwed(id: string) { const x = box(); x.owe = x.owe?.filter(o => `${o.k}:${o.at}` !== id); if (!x.owe?.length) delete x.owe; }

// ---------- the lent hero ----------
export const lentLeft = () => { const x = box(); return !!x.mon && !sameDay(x, 'lent'); };
/** `on`: the day the run began, so one that ends after midnight, or is paid the next morning, leaves the new day its own. */
export function useLent(on: string) { const x = box(); if (!(x.lent! > on) || !sameDay(x, 'lent')) x.lent = on; }
