// v53: the client side of the one record of the ten thousand (owner of this file: crypto). For now a local stand-in with the final shape.
import { hidOf, SUPPLY } from '../shared/places.mjs';
import { S, type Hero } from './state';
import type { Tier } from './data';

export interface World { /** by rarity */ asleep: number[]; held: number[]; ash: number[]; drawn: number; at: number }
export interface Place { t: Tier; n: number; i: number; how: 'draw' | 'claim' }
export interface Call { id: string; t: Tier; ns: number[] }
/** The world's true counts, or null while they are not known: show a dash, never a guess. */
export const world = (): World | null => null;
/** Runs f whenever the counts change. Returns a function that stops it. */
export function onWorld(f: () => void) { addEventListener('rf-ledger', f); return () => removeEventListener('rf-ledger', f); }
/** The hero's place among the ten thousand, or null for one who has none. */
export const placeOf = (h: Pick<Hero, 'born'>): Place | null => (h.born ? { t: h.born.t, n: h.born.n, i: 0, how: 'draw' } : null);
export const passportUrl = (t: number, n: number) => `/hero/${['common', 'uncommon', 'rare', 'mythic', 'legendary'][t]}/${n}`;
/** Up to three sleeping numbers of one rarity answer a Hero chest. */
export async function callThree(): Promise<Call | { error: string }> {
  const total = SUPPLY.reduce((a, b) => a + b, 0); let x = Math.random() * total, t = 0; for (let i = 4; i >= 0; i--) { if (x < SUPPLY[i]) { t = i; break; } x -= SUPPLY[i]; }
  const ns: number[] = [], mine = new Set(S.heroes.filter(h => h.born?.t === t).map(h => h.born!.n)), hids = new Set<string>();
  for (let k = 0; k < 400 && ns.length < 3; k++) { const n = 1 + Math.floor(Math.random() * SUPPLY[t]), hid = hidOf(t, n)!; if (mine.has(n) || ns.includes(n) || (hids.has(hid) && k < 200)) continue; ns.push(n); hids.add(hid); }
  return { id: Math.random().toString(36).slice(2), t: t as Tier, ns };
}
/** The player keeps one of the three; the others go back to sleep. */
export async function choose(call: Call, n: number): Promise<Place | { error: string }> { return { t: call.t, n, i: 0, how: 'draw' }; }
/** Called by toAsh for every hero that is gone for good. */
export function reportAsh(_gone: Pick<Hero, 'born'>[], _heir?: Pick<Hero, 'born'>) { /* crypto */ }
