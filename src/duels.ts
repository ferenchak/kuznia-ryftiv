// The arena's rivals (v59: five against five). Three squads wait at a time, for now led by the game: one a little weaker than your squad, one
// even, one stronger, always five, with two tanks in front, a support or two and damage dealers behind. This file knows the rivals, the renown and the ranks; the place they are
// met in, the Laurels and the shop are arena55.ts, the fight is clash5.ts and arena59.ts.
import { ARSENAL } from './arsenal';
import { newDay } from './state';
import { G } from './ctx';
import { isLegend } from './legends';
import { HEROES, POWERS, type HeroDef, type Power, type Tier } from './data';
import { ROLE, type Entry, type Role } from './clash5';
import { midMark } from './marks70';
import './duels.css';
import { GUILD_NAMES } from './rivals';
import { FIRST61, LAST61 } from './names61';
import { guildCode } from './ledger';

export interface DuelState { renown: number; best: number; wins: number; losses: number; streak: number; /** v142: fights lost in a row */ low?: number; day: string; today: number; keyDay?: string; /** the highest rank whose gift has been paid */ paid?: number;
  /** a fight that has begun and has no result yet; day: when it began, paid: one of the five, wins: before it */ open?: { hid?: string; name?: string; m: number; day?: string; paid?: boolean; wins?: number };
  /** v59: the three squads that wait. w: how the squad's power is shared among its heroes */ fives?: { m: number; g: number; name: number; ids: string[]; w: number[]; /** v99: their style */ s?: Style; /** v111: the squad of a real base: the name the game gave it, its heroes and their powers */ real?: RealSquad }[]; seed?: number }
/** One hero of a rival squad. */
export interface Rival { hid: string; def: HeroDef; sp: Power; tier: Tier; power: number; guard: number; mark?: number }
/** v111: a squad of another player's base, as the server believes it. The game leads it in the ring. */
export interface RealSquad { name: [number, number]; l: [string, number][] }
export interface Squad { /** v111 */ real?: boolean; name: string; guild: string; /** v99: how they fight, for squads of the arena */ style?: Style; m: number; stake: number; power: number; list: Rival[] }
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
/** v64: how a rival squad is made up. Both are fair to each other (tests/clash5.test.mjs). */
const MIXED: Role[] = ['tank', 'tank', 'support', 'damage', 'damage'], HELPED: Role[] = ['tank', 'tank', 'support', 'support', 'damage'];
/** v99: every squad of the arena fights in a style of its own, and is called after it. Whoever has a power of that kind goes first; the empty places go to others. */
export type Style = 'fire' | 'chain' | 'shield' | 'blade' | 'pack';
export const STYLES: Record<Style, { name: string; glyph: string; of: string[]; plan: Role[]; names: number[] }> = {
  fire: { name: 'Fire', glyph: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z"/>', of: ['hnat', 'ruzha', 'zina', 'lada', 'myron'], plan: HELPED, names: [0, 6] },
  chain: { name: 'Chains', glyph: '<path d="M9 7a4 4 0 0 0 0 10h2v-2.500H9a1.500 1.500 0 0 1 0-5h2V7zm6 0h-2v2.500h2a1.500 1.500 0 0 1 0 5h-2V17h2a5 5 0 0 0 0-10zM8.500 10.800h7v2.400h-7z"/>', of: ['bor', 'yevka', 'mykyta', 'bohdan', 'taras', 'alder', 'mia', 'vira', 'lesya', 'yarko', 'vixen'], plan: MIXED, names: [3, 11] },
  shield: { name: 'Shields', glyph: '<path d="M12 2l8 3v6c0 5-3.400 9-8 11-4.600-2-8-6-8-11V5z"/>', of: ['tor', 'kael', 'halyna', 'nyx', 'orysia', 'olena', 'marta', 'svit', 'fedir', 'eos'], plan: MIXED, names: [1, 2, 4] },
  blade: { name: 'Blades', glyph: '<path d="M4 3l9 8-1.500 1.500zM20 3l-9 8 1.500 1.500zM13.500 12.500l4 4 1.500-1.500 1 1-2 2 2 2-1 1-2-2-2 2-1-1 1.500-1.500-4-4zM10.500 12.500l-4 4L5 15l-1 1 2 2-2 2 1 1 2-2 2 2 1-1-1.500-1.500 4-4z"/>', of: ['ostap', 'stepan', 'zoryana', 'lira', 'wren', 'bila', 'kit', 'ivo', 'oles', 'sava'], plan: MIXED, names: [7, 8, 9] },
  pack: { name: 'Pack', glyph: '<path d="M4 2l4 4h8l4-4 1 9-3 3-3 7-3 1-3-1-3-7-3-3z"/>', of: ['iryna', 'danka', 'vovk', 'pylyp'], plan: MIXED, names: [5, 10] },
};
let pool: RealSquad[] = [], asked = 0;
/** Asks for squads of real bases about as strong as this one, at most once in ten minutes. An empty answer is usual while few people play; then the game's own squads stand in the ring. */
export async function askReal(power: number) {
  if (Date.now() - asked < 6e5 || !(power > 0)) return; asked = Date.now();
  try { const r = await fetch(`/api/rivals?p=${Math.round(power)}&g=${(G.S as { seal?: object }).seal ? await guildCode() : ''}`, { signal: AbortSignal.timeout(8000) }); if (!r.ok) return; const x = await r.json() as { list?: RealSquad[] };
    pool = (Array.isArray(x.list) ? x.list : []).filter(goodReal); } catch { /* the game's squads stay */ }
}
const goodReal = (q?: RealSquad) => !!q && Array.isArray(q.name) && !!FIRST61[q.name[0]] && !!LAST61[q.name[1]] && Array.isArray(q.l) && q.l.length === 5 && q.l.every(([id, p]) => !!POWERS[id] && p > 0) && new Set(q.l.map(x => x[0])).size === 5;
/** The real squad nearest to this share of the player's power, within a few per cent of it. It leaves the pool, so that nobody stands in the ring twice. */
function takeReal(total: number, m: number): RealSquad | undefined {
  const near = pool.map(q => ({ q, d: Math.abs(q.l.reduce((a, x) => a + x[1], 0) / total / m - 1) })).filter(x => x.d < .06).sort((a, b) => a.d - b.d)[0]?.q; if (near) pool = pool.filter(q => q !== near); return near;
}
/** Calls three new squads. */
export function reroll(total = 0) {
  const d = duelState(), rnd = G.seeded(`duel${d.seed = (d.seed ?? Math.floor(Math.random() * 1e6)) + 1}`), rank = rankOf(d.renown).i, out: DuelState['fives'] = [], ways = (Object.keys(STYLES) as Style[]).map(s => ({ s, r: rnd() })).sort((a, b) => a.r - b.r).map(x => x.s);
  for (let i = 0; i < 3; i++) {
    const l: HeroDef[] = [], fits = (h: HeroDef) => !l.includes(h) && l.filter(x => x.cls === h.cls).length < 2 && (isLegend(h.id) ? i === 2 && rank >= 3 && !l.some(x => isLegend(x.id)) : h.rarity <= 1 + i + Math.floor(rank / 2));
    const s = ways[i], way = STYLES[s];
    for (const r of way.plan) { const of = HEROES.filter(h => ROLE[h.cls] === r && !l.includes(h)), good = of.filter(fits), own = of.filter(h => way.of.includes(h.id) && !isLegend(h.id) || way.of.includes(h.id) && fits(h)), from = own.length ? own : good.length ? good : of.filter(h => !isLegend(h.id)); l.push(from[Math.floor(rnd() * from.length)]); }
    const name = way.names[Math.floor(rnd() * way.names.length)];
    out.push({ s, m: MULT[i], g: Math.floor(rnd() * GUILDS.length), name, ids: l.map(h => h.id), w: l.map(() => 0.85 + rnd() * 0.3), ...(real => real ? { real } : {})(total ? takeReal(total, MULT[i]) : undefined) });
  }
  d.fives = out; G.save();
}
/** v80 (owner): a rival may lead a hero of the same name as yours, another one of the ten thousand with a weapon of their own. The weapon goes by
 *  the rival's rarity; where yours is the very same, theirs is another one of the trade. */
export function rivalArm(q: Pick<Rival, 'def' | 'tier'>, yours: readonly (string | undefined)[] = []) { const l = ARSENAL[q.def.cls], r = Math.min(3, q.tier); return [l[r], ...l].find(n => !yours.includes(n)) ?? l[r]; }
const LINE: Role[] = ['tank', 'support', 'damage'], nameText = (n: [number, number]) => `${FIRST61[n[0]]} ${LAST61[n[1]]}`;
/** v142: fights lost in a row; a save from before has no count: one that lost nearly everything starts with two. */
export const lostInRow = (d: Pick<DuelState, 'wins' | 'losses' | 'low'>) => d.low ?? (d.wins ? d.losses > d.wins * 3 ? 2 : 0 : d.losses);
/** v142: what share of the full measure the rivals bring. A recruit has only the plain power of the trade while all five rivals have their own, so every place without a Marshal is worth
 *  1.5% of the rival's power; and each fight lost in a row takes 4% off, three at the most; a win takes one of them back. The power on the card is the lowered one. */
export const easeOf = (marshals: number, low: number) => (1 - 0.015 * Math.max(0, 5 - marshals)) * (1 - 0.04 * Math.min(3, Math.max(0, low)));
/** The three squads, measured against yours: power in step with your total. */
export function rivals(us: Entry[]): Squad[] {
  const d = duelState(), n = us.length, total = us.reduce((a, e) => a + e.power, 0) * easeOf(us.filter(e => e.hid).length, lostInRow(d)), guard = Math.round(us.reduce((a, e) => a + e.guard, 0) / Math.max(1, n)), mark = midMark(us); if (d.fives?.length !== 3 || d.fives.some(f => f.ids.length !== 5 || !f.s || !STYLES[f.s] || f.ids.some(id => !POWERS[id]) || (f.real && !goodReal(f.real)))) reroll(total);
  return d.fives!.map(f => {
    // what the base brought itself, brought to the exact power of its band, so that no band can be shopped for a weaker one
    if (f.real) { const own = f.real.l.reduce((a, x) => a + x[1], 0), k = total * f.m / own, list = f.real.l.map(([hid, p]): Rival => { const def = HEROES.find(h => h.id === hid)!; return { hid, def, sp: POWERS[hid], tier: (isLegend(hid) ? 4 : Math.min(3, def.rarity)) as Tier, power: Math.max(8, Math.round(p * k)), guard, mark }; }).sort((a, b) => LINE.indexOf(ROLE[a.def.cls]) - LINE.indexOf(ROLE[b.def.cls]));
      return { real: true, name: nameText(f.real.name), guild: '', m: f.m, stake: f.m < 1 ? 12 : f.m > 1 ? 30 : 20, power: list.reduce((a, r) => a + r.power, 0), list }; }
    const sum = f.w.reduce((a, x) => a + x, 0), list = f.ids.map(id => HEROES.find(h => h.id === id)!).map((def, i): Rival => { const id = def.id; return { hid: id, def, sp: POWERS[id], tier: (isLegend(id) ? 4 : Math.min(3, def.rarity + (f.m > 1 ? 1 : 0))) as Tier, power: Math.max(8, Math.round(total * f.m * f.w[i] / sum)), guard, mark }; });
    return { style: f.s, name: NAMES[f.name % NAMES.length], guild: GUILDS[f.g % GUILDS.length], m: f.m, stake: f.m < 1 ? 12 : f.m > 1 ? 30 : 20, power: list.reduce((a, r) => a + r.power, 0), list }; });
}

/** Renown a lost fight takes. */
export const lossOf = (m: number) => m < 1 ? 14 : m > 1 ? 6 : 10;
/** A fight is going on on this page right now. */
export let fighting = false;
/** Called as a fight starts: leaving the page in the middle counts as a loss. */
export function duelBegins(r: Squad, paid: boolean, a: { day: string; wins: number }) { fighting = true; duelState().open = { name: r.name, m: r.m, day: a.day, paid, wins: a.wins }; G.save(); }
export const duelEnds = () => { fighting = false; const d = duelState(); d.open = undefined; d.fives = undefined; delete (d as { picks?: unknown }).picks; };
