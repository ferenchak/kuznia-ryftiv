// The arena's rivals (v59: five against five). Three squads wait at a time, for now led by the game: one a little weaker than your squad, one
// even, one stronger, always five, with two tanks in front, a support or two and damage dealers behind. This file knows the rivals, the renown and the ranks; the place they are
// met in, the Laurels and the shop are arena55.ts, the fight is clash5.ts and arena59.ts.
import { newDay } from './state';
import { G } from './ctx';
import { isLegend } from './legends';
import { HEROES, POWERS, type HeroDef, type Power, type Tier } from './data';
import { ROLE, type Entry, type Role } from './clash5';
import { midMark } from './marks70';
import './duels.css';
import { GUILD_NAMES } from './rivals';

export interface DuelState { renown: number; best: number; wins: number; losses: number; streak: number; day: string; today: number; keyDay?: string; /** the highest rank whose gift has been paid */ paid?: number;
  /** a fight that has begun and has no result yet; day: when it began, paid: one of the five, wins: before it */ open?: { hid?: string; name?: string; m: number; day?: string; paid?: boolean; wins?: number };
  /** v59: the three squads that wait. w: how the squad's power is shared among its heroes */ fives?: { m: number; g: number; name: number; ids: string[]; w: number[] }[]; seed?: number }
/** One hero of a rival squad. */
export interface Rival { hid: string; def: HeroDef; sp: Power; tier: Tier; power: number; guard: number; mark?: number }
export interface Squad { name: string; guild: string; m: number; stake: number; power: number; list: Rival[] }
const GUILDS = GUILD_NAMES; // v53: one list of guilds for the whole game
const NAMES = ['The Cinder Five', 'The Last Watch', 'The Iron Oath', 'The Hollow Bells', 'The Grey Banner', 'The Glass Hounds', 'The Night Lanterns', 'The Broken Crown', 'The Star Reapers', 'The Quiet Hammers', 'The Salt Road', 'The Long Dark'];
export const RANKS: [number, string][] = [[0, 'Newcomer'], [60, 'Sworn blade'], [160, 'Hall fighter'], [320, 'Oathkeeper'], [560, 'Champion'], [900, 'Riftlord']];
/** what reaching each rank pays, once */
export const RANK_PAY: { gold?: number; dust?: number; keys?: number }[] = [{}, { gold: 150, dust: 20 }, { keys: 2 }, { gold: 400, dust: 60 }, { keys: 5 }, { gold: 1500, keys: 5 }];
const MULT = [0.92, 1, 1.07];

export function duelState(): DuelState {
  const S = G.S as typeof G.S & { duel?: DuelState }, d = (S.duel ??= { renown: 0, best: 0, wins: 0, losses: 0, streak: 0, day: '', today: 0 });
  if (newDay(d, 'day')) d.today = 0; return d;
}
export const rankOf = (r: number) => { let i = 0; while (i + 1 < RANKS.length && r >= RANKS[i + 1][0]) i++; return { i, name: RANKS[i][1], from: RANKS[i][0], to: RANKS[i + 1]?.[0] }; };
/** v64: how a rival squad is made up. All three are fair to each other (tests/clash5.test.mjs). */
const PLANS: Role[][] = [['tank', 'tank', 'support', 'damage', 'damage'], ['tank', 'tank', 'damage', 'damage', 'damage'], ['tank', 'tank', 'support', 'support', 'damage']];
/** Calls three new squads. */
export function reroll() {
  const d = duelState(), rnd = G.seeded(`duel${d.seed = (d.seed ?? Math.floor(Math.random() * 1e6)) + 1}`), rank = rankOf(d.renown).i, out: DuelState['fives'] = [], names = new Set<number>();
  for (let i = 0; i < 3; i++) {
    const l: HeroDef[] = [], fits = (h: HeroDef) => !l.includes(h) && l.filter(x => x.cls === h.cls).length < 2 && (isLegend(h.id) ? i === 2 && rank >= 3 && !l.some(x => isLegend(x.id)) : h.rarity <= 1 + i + Math.floor(rank / 2));
    for (const r of PLANS[rnd() < 0.5 ? 0 : rnd() < 0.5 ? 1 : 2]) { const of = HEROES.filter(h => ROLE[h.cls] === r && !l.includes(h)), good = of.filter(fits), from = good.length ? good : of.filter(h => !isLegend(h.id)); l.push(from[Math.floor(rnd() * from.length)]); }
    let name = Math.floor(rnd() * NAMES.length); while (names.has(name)) name = (name + 1) % NAMES.length; names.add(name);
    out.push({ m: MULT[i], g: Math.floor(rnd() * GUILDS.length), name, ids: l.map(h => h.id), w: l.map(() => 0.85 + rnd() * 0.3) });
  }
  d.fives = out; G.save();
}
/** v79: of the ten thousand each one lives once, so a rival never fields a hero who stands in your own squad: another of the same
 *  class (then the same duty) takes the place, of the nearest rarity. The choice is the same every time, so the page and the fight agree. */
export function apart(list: HeroDef[], us: { hid?: string }[]): HeroDef[] {
  const mine = new Set(us.map(e => e.hid)), out = [...list], far = (a: HeroDef, b: HeroDef) => (isLegend(a.id) === isLegend(b.id) ? 0 : 100) + (a.cls === b.cls ? 0 : 10) + Math.abs(a.rarity - b.rarity);
  list.forEach((h, i) => { if (!mine.has(h.id)) return; const [to] = HEROES.filter(x => ROLE[x.cls] === ROLE[h.cls] && (isLegend(h.id) || !isLegend(x.id)) && !mine.has(x.id) && !out.includes(x) && !list.includes(x)).sort((a, b) => far(a, h) - far(b, h)); if (to) out[i] = to; });
  return out;
}
/** The three squads, measured against yours: power in step with your total. */
export function rivals(us: Entry[]): Squad[] {
  const d = duelState(), n = us.length, total = us.reduce((a, e) => a + e.power, 0), guard = Math.round(us.reduce((a, e) => a + e.guard, 0) / Math.max(1, n)), mark = midMark(us); if (d.fives?.length !== 3 || d.fives.some(f => f.ids.length !== 5 || f.ids.some(id => !POWERS[id]))) reroll();
  return d.fives!.map(f => { const sum = f.w.reduce((a, x) => a + x, 0), list = apart(f.ids.map(id => HEROES.find(h => h.id === id)!), us).map((def, i): Rival => { const id = def.id; return { hid: id, def, sp: POWERS[id], tier: (isLegend(id) ? 4 : Math.min(3, def.rarity + (f.m > 1 ? 1 : 0))) as Tier, power: Math.max(8, Math.round(total * f.m * f.w[i] / sum)), guard, mark }; });
    return { name: NAMES[f.name % NAMES.length], guild: GUILDS[f.g % GUILDS.length], m: f.m, stake: f.m < 1 ? 12 : f.m > 1 ? 30 : 20, power: list.reduce((a, r) => a + r.power, 0), list }; });
}

/** Renown a lost fight takes. */
export const lossOf = (m: number) => m < 1 ? 14 : m > 1 ? 6 : 10;
/** A fight is going on on this page right now. */
export let fighting = false;
/** Called as a fight starts: leaving the page in the middle counts as a loss. */
export function duelBegins(r: Squad, paid: boolean, a: { day: string; wins: number }) { fighting = true; duelState().open = { name: r.name, m: r.m, day: a.day, paid, wins: a.wins }; G.save(); }
export const duelEnds = () => { fighting = false; const d = duelState(); d.open = undefined; d.fives = undefined; delete (d as { picks?: unknown }).picks; };
