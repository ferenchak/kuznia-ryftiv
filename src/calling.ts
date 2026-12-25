// v53: calling a hero. v57 (owner 2026-12-25): one Hero chest brings one hero, and a guild has room for five.
// The rarity and the number are drawn by the record (ledger.ts) from what still sleeps, so the odds are the pool itself. Here is
// the rule: how many seats a guild has, what a call costs, when the key is spent, what happens when the answer is late.
//   A numbered hero sits in one of five seats. The Keep opens them at levels 1, 3, 5, 7 and 10, so no pile of keys fills them at once.
//   A full table asks for a higher Keep, or for a hero to go into the Pyre: that frees the seat and makes another one stronger.
//   Heroes from before v57 keep their place in the guild and take no seat. The founder has no number and takes none either.
//   A key is spent only after someone has answered. An answer waits in the save, also through a reload, and is never paid twice.
import { G } from './ctx';
import { S, save, uidGen, type Hero } from './state';
import { HEROES, HERO_POOL } from './data';
import { hidOf } from '../shared/places.mjs';
import { callThree, choose, type Call } from './ledger';
import { note } from './chronicle';
import { track } from './analytics';

/** Keep levels that open the five seats. */
export const SEATS = [1, 3, 5, 7, 10];
const keep = () => S.bld?.keep ?? 1;
export const seatsOpen = () => SEATS.filter(l => keep() >= l).length;
/** Those who sit at the table: numbered heroes called since v57. */
export const seated = () => S.heroes.filter(h => h.born && !h.old57);
export const seatsFree = () => Math.max(0, seatsOpen() - seated().length);
/** The Keep level that opens the next seat, 0 when all five are open. */
export const nextSeat = () => SEATS.find(l => l > keep()) ?? 0;

/** Guild keys a call costs, by how many this guild has made since v57: ten for each of the first five, thirty for one who takes a freed seat. */
export const FIRST_KEYS = 10, LATER_KEYS = 30;
export const priceOf = (n: number) => Math.max(4, Math.round((n < SEATS.length ? FIRST_KEYS : LATER_KEYS) * (1 - 0.02 * (S.talents?.call ?? 0)))); // v55: the Clear call talent, 2% fewer keys a level
const made = () => S.called57 ?? 0;
export const heroKeys = () => priceOf(made());
/** Someone already answered, or a call is paid for and may be made again. */
export const waiting = () => !!S.call;
/** Hero chests that can be opened now: gifts and Guild keys at the price as it rises, never more than there are free seats. */
export function chestsNow() {
  if (S.call) return 1; const room = seatsFree(); if (!room || !S.pool.some(x => x > 0)) return 0;
  let gk = S.bkeys ?? 0, c = (S.hchest ?? 0) + S.keys;
  for (let n = made() + c; c < room && gk >= priceOf(n); n++, c++) gk -= priceOf(n); return Math.min(room, c);
}
export type Paid = 'gift' | 'bridge' | 'guild';
export const payWith = (): Paid | '' => (S.hchest ?? 0) > 0 ? 'gift' : S.keys > 0 ? 'bridge' : (S.bkeys ?? 0) >= heroKeys() ? 'guild' : '';

/** The hero a number is, as it stands before the player. The same number is the same hero in every browser. */
export function heroOf(t: number, n: number): Hero {
  const hid = hidOf(t, n)!, d = HEROES.find(h => h.id === hid)!, r = G.seeded(`base-${t}-${n}`)();
  return { id: uidGen(), hid, cls: d.cls, name: d.name, rarity: t as Hero['rarity'], base: 10 + t * 6 + d.rarity * 2 + Math.floor(r * 4), src: 'pool', serial: n, since: Date.now(), born: { t: t as Hero['rarity'], n } };
}
const failed = (x: object): x is { error: string } => 'error' in x;
/** Asks who answers. Resolves with the call, and with how it was paid the first time; null when nobody answered (said, and nothing spent). */
export async function askHero(): Promise<{ call: Call; paid: Paid | '' } | null> {
  if (S.call?.c) return { call: S.call.c, paid: '' };
  const by = S.call ? '' : payWith(); if (!S.call && (!by || !seatsFree())) return null;
  const a = await callThree(); if (failed(a) || !a.ns.length) { G.toast(failed(a) ? a.error : 'Nobody answered. Nothing was spent, try again in a moment.', 'warn'); return null; }
  if (by) { if (by === 'gift') S.hchest!--; else if (by === 'bridge') S.keys--; else S.bkeys! -= heroKeys(); S.called = (S.called ?? 0) + 1; S.called57 = made() + 1; }
  S.call = { c: { id: a.id, t: a.t, ns: a.ns } }; save(); if (by) track('hero_called', { rarity: a.t, key_type: by, nth: S.called! }); return { call: a, paid: by };
}
/** Takes in the one who answered: the first number of the draw. Null: the record did not answer, and the hero waits in the chest. */
export async function takeIn(call: Call): Promise<Hero | null> {
  for (let c = call; ;) {
    const p = await choose(c, c.ns[0]);
    if (!failed(p)) {
      if (S.heroes.some(x => x.born?.t === p.t && x.born.n === p.n)) { delete S.call; save(); return null; }
      const h = heroOf(p.t, p.n); S.heroes.push(h); delete S.call; S.pool[p.t] = Math.max(0, Math.min(S.pool[p.t], HERO_POOL[p.t]) - 1); note('drawn', { name: h.name, born: h.born }); save(); return h;
    }
    if (!['expired', 'no-call'].includes((p as { code?: string }).code ?? '')) { G.toast(p.error, 'warn'); return null; } // no-call: a record that never knew it, the key was paid all the same
    S.call = {}; save(); const next = await askHero(); if (!next) return null; c = next.call; // the call ran out: another one answers, free of charge
  }
}

// A pasted save may hold anything here.
S.called = Number.isFinite(S.called) ? Math.max(0, Math.floor(S.called!)) : 0;
S.called57 = Number.isFinite(S.called57) ? Math.max(0, Math.floor(S.called57!)) : 0;
if (!S.flags.s57) { if (S.xp || S.hold?.runs || S.called) for (const h of S.heroes) h.old57 = true; S.flags.s57 = true; }
if (S.call) { const c = S.call.c; if (typeof S.call !== 'object') delete S.call; else if (c && !(typeof c.id === 'string' && Array.isArray(c.ns) && c.ns.length && c.ns.every(n => hidOf(c.t, n)))) S.call = {}; }
