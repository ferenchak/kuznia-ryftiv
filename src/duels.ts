// Duels (v37): one against one in a small hall, for now against fighters the game runs. Three rivals wait at a time, each
// from another trade, one a little weaker than your hero, one even, one stronger. This file knows the rivals, the renown and the
// ranks; the place they are fought in, the Laurels and the shop are arena55.ts (v55: duels no longer pay gold, dust or a daily key).
import { newDay } from './state';
import { G, type CHero } from './ctx';
import { isLegend } from './legends';
import { HEROES, POWERS, type HeroDef, type Power, type Tier } from './data';
import './duels.css';
import { GUILD_NAMES } from './rivals';

export interface DuelState { renown: number; best: number; wins: number; losses: number; streak: number; day: string; today: number; keyDay?: string; /** a duel that has begun and has no result yet */ /** the highest rank whose gift has been paid */ paid?: number; open?: { hid: string; m: number; /** v55: the day it began, whether it is one of the five, and the wins before it */ day?: string; paid?: boolean; wins?: number }; picks?: { hid: string; m: number; g: number }[]; seed?: number }
export interface Rival { hid: string; def: HeroDef; sp: Power; tier: Tier; power: number; m: number; guild: string; stake: number }
const GUILDS = GUILD_NAMES; // v53: one list of guilds for the whole game
export const RANKS: [number, string][] = [[0, 'Newcomer'], [60, 'Sworn blade'], [160, 'Hall fighter'], [320, 'Oathkeeper'], [560, 'Champion'], [900, 'Riftlord']];
/** what reaching each rank pays, once */
export const RANK_PAY: { gold?: number; dust?: number; keys?: number }[] = [{}, { gold: 150, dust: 20 }, { keys: 2 }, { gold: 400, dust: 60 }, { keys: 5 }, { gold: 1500, keys: 5 }];
const MULT = [0.85, 1, 1.2];

export function duelState(): DuelState {
  const S = G.S as typeof G.S & { duel?: DuelState }, d = (S.duel ??= { renown: 0, best: 0, wins: 0, losses: 0, streak: 0, day: '', today: 0 });
  if (newDay(d, 'day')) d.today = 0; return d;
}
export const rankOf = (r: number) => { let i = 0; while (i + 1 < RANKS.length && r >= RANKS[i + 1][0]) i++; return { i, name: RANKS[i][1], from: RANKS[i][0], to: RANKS[i + 1]?.[0] }; };
export function reroll(me: CHero) {
  const d = duelState(), rnd = G.seeded(`duel${d.seed = (d.seed ?? Math.floor(Math.random() * 1e6)) + 1}`), out: DuelState['picks'] = [], cls = new Set<string>([me.cls]);
  for (let i = 0; i < 3; i++) { let h = HEROES[0]; for (let k = 0; k < 40; k++) { h = HEROES[Math.floor(rnd() * HEROES.length)]; if (!cls.has(h.cls) && (isLegend(h.id) ? i === 2 && rankOf(d.renown).i >= 3 : h.rarity <= 1 + i + Math.floor(rankOf(d.renown).i / 2))) break; } cls.add(h.cls); out.push({ hid: h.id, m: MULT[i], g: Math.floor(rnd() * GUILDS.length) }); }
  d.picks = out; G.save();
}
export function rivals(me: CHero): Rival[] {
  const d = duelState(); if (!d.picks?.length || d.picks.some(p => p.hid === me.hid)) reroll(me); const pw = G.heroPower(me);
  return d.picks!.map(p => { const def = HEROES.find(h => h.id === p.hid) ?? HEROES[0]; return { hid: def.id, def, sp: POWERS[def.id], tier: (isLegend(def.id) ? 4 : Math.min(3, def.rarity + (p.m > 1 ? 1 : 0))) as Tier, power: Math.max(8, Math.round(pw * p.m)), m: p.m, guild: GUILDS[p.g % GUILDS.length], stake: p.m < 1 ? 12 : p.m > 1 ? 30 : 20 }; });
}

/** Renown a lost duel takes. */
export const lossOf = (m: number) => m < 1 ? 14 : m > 1 ? 6 : 10;
/** A duel is being fought on this page right now. */
export let fighting = false;
/** Called as a fight starts: leaving the page in the middle counts as a loss. */
export function duelBegins(r: Rival, paid: boolean, a: { day: string; wins: number }) { fighting = true; duelState().open = { hid: r.hid, m: r.m, day: a.day, paid, wins: a.wins }; G.save(); }
export const duelEnds = () => { fighting = false; const d = duelState(); d.open = undefined; d.picks = undefined; };
