// v53: calling a hero. Three of the ten thousand answer a Hero chest and one stays. The rarity is drawn from what still sleeps, so
// the odds are the pool itself; the choice is between three people of that rarity. Here is the rule: what a call costs, when the key
// is spent, and what happens when the answer is late. Who answers comes from the record (ledger.ts), how it looks from reveal53.ts.
//   A key is spent only after three have answered. No answer costs nothing.
//   The three are kept in the save until one is chosen, also through a reload. If they went back to sleep meanwhile, the next call is free.
import { G } from './ctx';
import { S, save, uidGen, type Hero } from './state';
import { HEROES, HERO_POOL } from './data';
import { hidOf } from '../shared/places.mjs';
import { callThree, choose, type Call } from './ledger';
import { showThree } from './reveal53';
import { note } from './chronicle';
import { track } from './analytics';

/** Guild keys a call costs, by how many this guild has made since v53: every hero called makes the next one a little dearer. */
export const priceOf = (n: number) => Math.max(4, Math.round((n < 3 ? 5 : n < 6 ? 10 : n < 9 ? 15 : 20) * (1 - 0.02 * (S.talents?.call ?? 0)))); // v55: the Clear call talent, 2% fewer keys a level
export const heroKeys = () => priceOf(S.called ?? 0);
/** Three already answered and wait, or a call is paid for and may be made again. */
export const waiting = () => !!S.call;
/** Hero chests that can be opened now: gifts and Guild keys at the price as it rises. */
export function chestsNow() {
  let gk = S.bkeys ?? 0, n = S.called ?? 0, c = (S.hchest ?? 0) + (S.call ? 1 : 0); if (!S.pool.some(x => x > 0)) return c;
  for (n += c + S.keys, c += S.keys; gk >= priceOf(n); n++, c++) gk -= priceOf(n); return c;
}
export type Paid = 'gift' | 'bridge' | 'guild';
export const payWith = (): Paid | '' => (S.hchest ?? 0) > 0 ? 'gift' : S.keys > 0 ? 'bridge' : (S.bkeys ?? 0) >= heroKeys() ? 'guild' : '';

/** The hero a number is, as it stands before the player. The same number is the same hero in every browser. */
export function heroOf(t: number, n: number): Hero {
  const hid = hidOf(t, n)!, d = HEROES.find(h => h.id === hid)!, r = G.seeded(`base-${t}-${n}`)();
  return { id: uidGen(), hid, cls: d.cls, name: d.name, rarity: t as Hero['rarity'], base: 10 + t * 6 + d.rarity * 2 + Math.floor(r * 4), src: 'pool', serial: n, since: Date.now(), born: { t: t as Hero['rarity'], n } };
}
const failed = (x: object): x is { error: string } => 'error' in x;
/** Asks for three. Resolves with the call, and with how it was paid the first time; null when nobody answered (said, and nothing spent). */
export async function askThree(): Promise<{ call: Call; paid: Paid | '' } | null> {
  if (S.call?.c) return { call: S.call.c, paid: '' };
  const by = S.call ? '' : payWith(); if (!S.call && !by) return null;
  const a = await callThree(); if (failed(a) || !a.ns.length) { G.toast(failed(a) ? a.error : 'Nobody answered. Nothing was spent, try again in a moment.', 'warn'); return null; }
  if (by) { if (by === 'gift') S.hchest!--; else if (by === 'bridge') S.keys--; else S.bkeys! -= heroKeys(); S.called = (S.called ?? 0) + 1; }
  S.call = { c: { id: a.id, t: a.t, ns: a.ns } }; save(); if (by) track('hero_called', { rarity: a.t, key_type: by, nth: S.called! }); return { call: a, paid: by };
}
/** Shows the three until one is taken in. Null: the player decides later, or the record did not answer. The three keep waiting. */
export async function chooseOne(call: Call): Promise<Hero | null> {
  for (let c = call; ;) {
    const three = c.ns.map(n => heroOf(c.t, n)), i = await showThree(three); if (i < 0 || !three[i]) return null;
    const p = await choose(c, c.ns[i]);
    if (!failed(p)) {
      const h = p.t === c.t && p.n === c.ns[i] ? three[i] : heroOf(p.t, p.n); // another device may have been faster: the record's word counts
      if (S.heroes.some(x => x.born?.t === p.t && x.born.n === p.n)) { delete S.call; save(); return null; }
      S.heroes.push(h); delete S.call; S.pool[p.t] = Math.max(0, Math.min(S.pool[p.t], HERO_POOL[p.t]) - 1); note('drawn', { name: h.name, born: h.born }, { of: c.ns.length }); save(); return h;
    }
    G.toast(p.error, 'warn'); if (!['expired', 'no-call'].includes((p as { code?: string }).code ?? '')) return null; // no-call: a record that never knew it, the key was paid all the same
    S.call = {}; save(); const next = await askThree(); if (!next) return null; c = next.call; // they went back to sleep: three others answer, free of charge
  }
}

// A pasted save may hold anything here.
S.called = Number.isFinite(S.called) ? Math.max(0, Math.floor(S.called!)) : 0;
if (S.call) { const c = S.call.c; if (typeof S.call !== 'object') delete S.call; else if (c && !(typeof c.id === 'string' && Array.isArray(c.ns) && c.ns.length && c.ns.every(n => hidOf(c.t, n)))) S.call = {}; }
