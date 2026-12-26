// v52: what makes a hero worth keeping. No pictures here, only the rules, so the run, the Pyre screen, the hero card,
// the plate and the roll all count the same way.
//  Fire     heroes burned in the Pyre give their fire to one heir, 1, 2, 4, 8 or 16 by rarity. Fire lights five flames,
//           at 1, 3, 6, 10 and 16. That is the whole rule (v83).
//  Deeds    every hero remembers what it did and who burned for it. Titles come from deeds alone.
//  Standing one number a hero, the same for everybody, made of rarity, flames, deeds and time. The guild's roll is the
//           list of them. It is what a snapshot of holders would read; the game itself promises nothing for it.
import { bury } from './graves';
import { FOUNDER } from './people';
import { S, type Hero } from './state';
import { HERO_POOL, HEROES, shortName, TIER, type Tier } from './data';
import { isLegend } from './legends';
import { reportAsh } from './ledger';
import { dayKey, sameDay } from './state';
import { keepQuiet } from './night';

export interface Deed { /** v53: fires it got from a full Muster */ musters?: number; /** v53: days it went into the Rift, and the last of them */ days?: number; last?: string; runs?: number; rooms?: number; guards?: number; duels?: number; deep?: number }
export interface Born { t: Tier; n: number }
type H = Pick<Hero, 'crown' | 'id' | 'rarity' | 'hid' | 'name' | 'serial' | 'src' | 'fire' | 'deed' | 'kin' | 'since' | 'from' | 'born' | 'old' | 'lvl' | 'cls' | 'b0' | 'road' | 'hire'>;
const num = (x: unknown) => Number.isFinite(x) ? Math.max(0, Number(x)) : 0;

// ---------- fire and flames ----------
/** v83 (owner: one simple rule). Whoever burns gives this much fire, by rarity, and all the fire they carried. Nothing else changes it. */
export const FIRE = [1, 2, 4, 8, 16];
/** All the fire a hero needs for each flame, counted from nothing. Any hero can carry all five. */
export const AT = [1, 3, 6, 10, 20]; // v84: 20, was 16: with the Muster's fire the crown came by day 46 to someone who plays daily
export const FLAMES = 5;
export const FULL = AT[FLAMES - 1];
export const FLAME = [
  { name: 'Kindled', pow: 8, text: 'The first fire takes hold in the heart.' },
  { name: 'Fireborn', pow: 12, text: 'Heals 4% of full health on entering each hall.' },
  { name: 'Blazing', pow: 20, text: 'The superpower is ready on entering each hall.' },
  { name: 'Starfire', pow: 30, text: 'Every blow lands 12% harder.' },
  { name: 'Eternal', pow: 50, text: 'Once a run, a fallen hero rises at half health.' },
];
export const flamesAt = (fire: number, crown = false) => Math.min(crown ? FLAMES : FLAMES - 1, AT.filter(n => fire >= n).length);
type Lit = { fire?: number; crown?: boolean };
export const flamesOf = (h: Lit) => flamesAt(num(h.fire), h.crown);
/** v55: all the fire is there, but the fifth flame has not been lit (pyre.ts, for Minisol). */
export const crownWaits = (h: Lit) => !h.crown && num(h.fire) >= FULL;
export const flamePower = (h: Lit) => FLAME.slice(0, flamesOf(h)).reduce((a, f) => a + f.pow, 0);
/** Fire the next flame starts from and the fire it is lit at; null when all five burn. */
export const nextFlame = (h: Lit) => { const n = flamesOf(h); return n >= FLAMES ? null : { n, from: n ? AT[n - 1] : 0, at: AT[n] }; };
/** What burning this hero gives. */
export const fireFrom = (o: { rarity: number; fire?: number }) => FIRE[o.rarity] + num(o.fire);
/** Fire counted by the rules before v83 (flames at 2, 6, 15, 35 and 80) in today's measure: every flame stays, and a part of one is rounded up. */
export function fireNow(old: number) {
  const O = [2, 6, 15, 35, 80], n = O.filter(x => old >= x).length; if (n >= FLAMES) return FULL;
  const from = n ? O[n - 1] : 0, base = n ? AT[n - 1] : 0; return base + Math.ceil((old - from) / (O[n] - from) * (AT[n] - base));
}

/** Founders and hired blades are outside the ten thousand: nothing can ever use them up. */
export const bound = (h: Pick<H, 'src' | 'hire'>) => h.src === 'start' || !!h.hire;

// ---------- ash ----------
/** Books heroes that are gone for good. Numbered ones leave the 10,000 for ever. */
export function toAsh(gone: H[], heir?: H, /** what came back for each, for the book */ back?: (h: H) => { gold: number; dust: number }) {
  const a = (S.ash ??= { n: 0, nums: [0, 0, 0, 0, 0] });
  for (const h of gone) { a.n++; if (h.born) a.nums[h.born.t] = num(a.nums[h.born.t]) + 1; }
  reportAsh(gone, heir);
  keepQuiet(gone, heir); // v53: their moments of the night turn to ash (night.ts)
  if (!heir) return;
  const d = (heir.deed ??= {});
  for (const h of gone) {
    const o = h.deed ?? {};
    d.runs = num(d.runs) + num(o.runs); d.rooms = num(d.rooms) + num(o.rooms); d.guards = num(d.guards) + num(o.guards); d.duels = num(d.duels) + num(o.duels); d.deep = Math.max(num(d.deep), num(o.deep));
    heir.kin = [...(heir.kin ?? []), ...(h.kin ?? []), h.hid ?? ''].filter(Boolean).slice(-300);
    { const b = back?.(h); bury(h, heir, { f: fireFrom(h), g: b?.gold ?? 0, d: b?.dust ?? 0 }); }
  }
}
export const ashNumbers = () => (S.ash?.nums ?? []).reduce((a, n) => a + num(n), 0);
export const POOL_ALL = HERO_POOL.reduce((a, b) => a + b, 0);

// ---------- deeds ----------
export function addDeed(id: string, x: Deed) {
  const h = S.heroes.find(q => q.id === id); if (!h) return; const d = (h.deed ??= {});
  for (const k of ['runs', 'rooms', 'guards', 'duels'] as const) if (x[k]) d[k] = num(d[k]) + x[k]!;
  if (x.runs && x.rooms && !sameDay(d, 'last')) { d.last = dayKey(); d.days = num(d.days) + 1; }
  if (x.deep) d.deep = Math.max(num(d.deep), x.deep);
}
export const daysHeld = (h: H, now = Date.now()) => Math.max(0, Math.floor((now - (num(h.since) || now)) / 864e5));
const TITLES: [string, (h: H) => boolean][] = [
  ['Eternal', h => flamesOf(h) >= 5], ['Bane of guardians', h => num(h.deed?.guards) >= 50], ['Deepwalker', h => num(h.deed?.rooms) >= 1000],
  ['Oath Ring champion', h => num(h.deed?.duels) >= 50], ['Star-crowned', h => flamesOf(h) >= 4], ['Gatebreaker', h => num(h.deed?.guards) >= 10],
  ['Keeper of the oath', h => daysHeld(h) >= 60], ['Hallwalker', h => num(h.deed?.rooms) >= 200], ['Duellist', h => num(h.deed?.duels) >= 10],
  ['First through the gate', h => num(h.deed?.guards) >= 1], ['Fire-bearer', h => flamesOf(h) >= 1],
];
/** v55: the one title that is bought, with Laurels, for one hero (arena55.ts) */
export const LAUREL_TITLE = 'Laurel-bearer';
export const titleOf = (h: H) => ('id' in h && !!S.ar?.title && S.ar.title === h.id) ? LAUREL_TITLE : TITLES.find(([, ok]) => ok(h))?.[0] ?? '';
/** What the next title asks, for the card. */
export function nextTitle(h: H): string {
  const d = h.deed ?? {}, L: [string, number, number, string][] = [['Gatebreaker', num(d.guards), 10, 'guardians'], ['Hallwalker', num(d.rooms), 200, 'halls'], ['Duellist', num(d.duels), 10, 'duel wins'], ['Bane of guardians', num(d.guards), 50, 'guardians'], ['Deepwalker', num(d.rooms), 1000, 'halls'], ['Oath Ring champion', num(d.duels), 50, 'duel wins']];
  const n = L.filter(x => x[1] < x[2]).sort((a, b) => b[1] / b[2] - a[1] / a[2])[0];
  return n ? `${n[0]} at ${n[2].toLocaleString('en')} ${n[3]}, ${n[1].toLocaleString('en')} so far` : '';
}

// ---------- the road to the next rarity ----------
/** What this hero has done towards it: halls cleared and days in the Rift, with what was counted for it when the road opened. */
export const roadOf = (h: H) => ({ halls: num(h.deed?.rooms) + num(h.road?.[0]), days: num(h.deed?.days) + num(h.road?.[1]) });
/** The rarity a hero came with. A raised one is still a Common that rose. */
export const birthOf = (h: H): Tier => h.b0 ?? h.born?.t ?? (h as { old?: Born }).old?.t ?? h.rarity;

// ---------- standing ----------
const RANK = [10, 30, 100, 400, 1500], LIT = [0, 50, 200, 600, 1600, 4600];
export function standing(h: H, now = Date.now()) {
  const d = h.deed ?? {}, b = birthOf(h), rarity = Math.round(RANK[b] + .4 * Math.max(0, RANK[h.rarity] - RANK[b])) * (isLegend(h.hid) ? 2 : 1), flames = LIT[flamesOf(h)];
  const deeds = Math.min(1000, Math.floor(num(d.rooms) / 10) + num(d.guards) * 5 + num(d.duels) * 2), time = Math.min(365, daysHeld(h, now)) * (h.rarity + 1);
  return { rarity, flames, deeds, time, all: rarity + flames + deeds + time };
}
export const rollOf = (now = Date.now()) => S.heroes.filter(h => !h.hire).map(h => ({ h, s: standing(h, now) })).sort((a, b) => b.s.all - a.s.all);
/** The roll as plain data: names, numbers and deeds of the heroes, nothing about the player. */
export function snapshot(now = Date.now()) {
  const r = rollOf(now);
  return { game: 'Riftforge', kind: 'hero roll', network: 'devnet prototype', taken: new Date(now).toISOString(), standing: r.reduce((a, x) => a + x.s.all, 0),
    heroes: r.map(({ h, s }) => ({ name: shortName(h.name), rarity: TIER[h.rarity], legend: isLegend(h.hid), number: h.born ? `${TIER[h.born.t]} ${h.born.n} of ${HERO_POOL[h.born.t]}` : null, flames: flamesOf(h), fire: num(h.fire), held_days: daysHeld(h, now), deeds: { ...h.deed }, standing: s.all })) };
}

/** Where the hero came from, in one sentence. */
export function originOf(h: H) {
  if (h.old && !h.born) return `Drawn in the first age, before the world kept one record. The old number was ${TIER[h.old.t]} ${h.old.n.toLocaleString('en')}, and it is not one of the ten thousand.`;
  const day = h.since ? new Date(h.since).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  if (h.born) return `${h.from === 'old' ? 'Drawn from a Hero chest' : `Drawn from a Hero chest on ${day}`} as number ${h.born.n.toLocaleString('en')} of ${HERO_POOL[h.born.t].toLocaleString('en')} ${TIER[h.born.t]} heroes${h.rarity > h.born.t ? `, and raised to ${TIER[h.rarity]} at this base` : ''}.`;
  return (h.src === 'pool' ? '' : h.src === 'start' ? `${FOUNDER.line} ` : 'No number: here before the ten thousand were counted. ') + (h.from === 'old' ? `At the base since before ${day}, when its records began.` : h.src === 'market' ? `Joined from the market on ${day}.` : `Joined the base on ${day}.`);
}

// Saves from before v52: numbers and joining days start to be kept now.
// A save pasted by hand may hold anything in the new fields: they are set right once, here.
if (S.ash) S.ash = { n: num(S.ash.n), nums: Array.from({ length: 5 }, (_, i) => num(S.ash!.nums?.[i])) };
for (const h of S.heroes) {
  if (h.fire !== undefined) { if (!S.flags.fire83 && !S.flags.e55 && num(h.fire) >= 80) h.crown = true; /* as in econ55.ts, which may load later */ h.fire = S.flags.fire83 ? Math.floor(num(h.fire)) : fireNow(num(h.fire)); if (h.crown && h.fire < FULL) h.fire = FULL; /* lit when the fifth flame asked for 16 */ } delete (h as { keep?: boolean }).keep; if (h.kin && !(Array.isArray(h.kin) && h.kin.every(k => HEROES.some(d => d.id === k)))) delete h.kin;
  if (h.born && !(HERO_POOL[h.born.t] && Number.isFinite(h.born.n))) delete h.born; if (h.deed && typeof h.deed !== 'object') delete h.deed; if (h.since !== undefined && !num(h.since)) delete h.since;
}
S.flags.fire83 = true; // v83: fire is counted anew once, and the oath is gone: a burning asks for a long press instead
for (const h of S.heroes) { if (!h.since) { h.since = Date.now(); h.from = 'old'; } if (!h.born && h.src === 'pool' && num(h.serial)) h.born = { t: h.rarity, n: h.serial! }; }

// The three every guild began with are Founders. Saves from before v52 did not say so: the first unmarked Bor, Lira and Wren are they.
if (!S.heroes.some(h => h.src === 'start')) for (const hid of ['bor', 'lira', 'wren']) { const h = S.heroes.find(x => x.hid === hid && !x.src && !x.born && !num(x.serial) && !(x as { old?: Born }).old); if (h) h.src = 'start'; }

// v53: raising asks for deeds and no longer for other heroes. Whoever was here before gets halls and days counted from the level reached,
// and whoever was raised before keeps the standing of that rarity.
for (const h of S.heroes) {
  if (h.road !== undefined && !(Array.isArray(h.road) && h.road.length === 2)) delete h.road; if (h.b0 !== undefined && !(h.b0 >= 0 && h.b0 <= 4)) delete h.b0;
  if (S.flags.road53) continue;
  if (h.rarity > (h.born?.t ?? h.rarity)) h.b0 = h.rarity;
  if (h.rarity < 4 && (h.lvl ?? 1) > 1) { const l = (h.lvl ?? 1) - 1, halls = Math.max(0, l * 60 - num(h.deed?.rooms)), days = Math.max(0, Math.min(36, Math.max(l, daysHeld(h))) - num(h.deed?.days)); h.road = [halls, days]; }
}
S.flags.road53 = true;
