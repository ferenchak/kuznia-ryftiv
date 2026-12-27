// v53: calling a hero. v57: one Hero chest brings one hero. v62 (owner 2026-12-25): one key opens it, and a place and a Marshal are one thing.
// The rarity and the number are drawn by the record (ledger.ts) from what still sleeps, so the odds are the pool itself. Here is
// the rule: how many places a base has, when a call is open, when the key is spent, what happens when the answer is late.
//   Every hero of the base stands in one of the five places of the squad. The Keep opens them at levels 1, 1, 3, 5 and 7: the founder has
//   the first. A full squad may still call (from three places on): then one of them has to go into the Pyre and pass the fire on, and
//   until that is done no other chest opens.
//   Heroes from before v57 keep their place at the base and take none of the five. Hired blades take none either.
//   A key is spent only after someone has answered. An answer waits in the save, also through a reload, and is never paid twice.
import { G } from './ctx';
import { S, save, uidGen, type Hero } from './state';
import { HEROES, HERO_POOL } from './data';
import { hidOf } from '../shared/places.mjs';
import { callThree, choose, type Call } from './ledger';
import { note } from './chronicle';
import { track } from './analytics';
import { keysHeld, spendKey } from './keys62';
import { PLACE_AT, placesOpen } from './five59';

/** Those who hold a place of the five. */
export const seated = () => S.heroes.filter(h => !h.hire && !h.old57);
export const seatsFree = () => Math.max(0, placesOpen() - seated().length);
/** The Keep level that opens the next place, 0 when all five are open. */
export const nextSeat = () => PLACE_AT.find(l => l > (S.bld?.keep ?? 1)) ?? 0;
/** More heroes than places: one of them has to go before the next chest. */
export const tooMany = () => seated().length > placesOpen();
/** A full squad calls, and whoever answers takes the place of another. */
export const replaces = () => !seatsFree() && !tooMany() && placesOpen() >= 3;
const made = () => S.called57 ?? 0;
/** Someone already answered, or a call is paid for and may be made again. */
export const waiting = () => !!S.call;
/** Hero chests that can be opened now: gifts and keys, never more than the squad has room for. */
export function chestsNow() {
  if (S.call) return 1; const room = seatsFree() || +replaces(); if (!room || !S.pool.some(x => x > 0)) return 0;
  return Math.min(room, (S.hchest ?? 0) + S.keys + keysHeld());
}
export type Paid = 'gift' | 'bridge' | 'guild';
export const payWith = (): Paid | '' => (S.hchest ?? 0) > 0 ? 'gift' : S.keys > 0 ? 'bridge' : keysHeld() > 0 ? 'guild' : '';

/** The hero a number is, as it stands before the player. The same number is the same hero in every browser. */
export function heroOf(t: number, n: number): Hero {
  const hid = hidOf(t, n)!, d = HEROES.find(h => h.id === hid)!, r = G.seeded(`base-${t}-${n}`)();
  return { id: uidGen(), hid, cls: d.cls, name: d.name, rarity: t as Hero['rarity'], base: 10 + t * 6 + d.rarity * 2 + Math.floor(r * 4), src: 'pool', serial: n, since: Date.now(), born: { t: t as Hero['rarity'], n } };
}
const failed = (x: object): x is { error: string } => 'error' in x;
/** Asks who answers. Resolves with the call, and with how it was paid the first time; null when nobody answered (said, and nothing spent). */
export async function askHero(): Promise<{ call: Call; paid: Paid | '' } | null> {
  if (S.call?.c) return { call: S.call.c, paid: '' };
  const by = S.call ? '' : payWith(); if (!S.call && (!by || !(seatsFree() || replaces()))) return null;
  let a = await callThree(); if (failed(a) && a.code === 'wallet-first' && await (await import('./gate106')).firstWord()) a = await callThree(); // v106: only on the test server
  if (failed(a) || !a.ns.length) { G.toast(failed(a) ? a.error : 'Nobody answered. Nothing was spent, try again in a moment.', 'warn'); return null; }
  if (by) { if (by === 'gift') S.hchest!--; else if (by === 'bridge') S.keys--; else spendKey(); S.called = (S.called ?? 0) + 1; S.called57 = made() + 1; }
  S.call = { c: { id: a.id, t: a.t, ns: a.ns } }; save(); if (by) track('hero_called', { rarity: a.t, key_type: by, nth: S.called! }); return { call: a, paid: by };
}
/** Takes in the one who answered: the record says which number of the draw it is (v92: for the first four, somebody new). Null: the record did not answer, and the hero waits in the chest. */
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
