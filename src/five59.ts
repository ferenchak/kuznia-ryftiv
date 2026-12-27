// v59 (owner 2026-12-25): the squad. Five places for five Marshals and never a sixth. A Marshal is any hero of yours who stands in one of
// them; each has a barracks of their own with soldiers of their trade, who add a little power everywhere and do one thing in the arena.
// Order matters: places 1 and 2 stand in front and take the blows first.
// This file knows the rules and the save (S.five, S.off5, hero.guard); squad59.ts draws the screen, clash5.ts fights.
import { G, type CHero } from './ctx';
import { S } from './state';
import { type El, type HeroClass, type Rarity } from './data';
import { markOf } from './marks70';
import { seasonNo } from './centre67';
import { weekOf } from './season';
import { GUARD, inRow, ROLE, type Entry, type Role } from './clash5';

export const PLACES = 5, GUARD_MAX = 20;
/** v109: every season a base has lived through opens ten more levels of its barracks, up to sixty: what the dust of a later season is for (sim.mjs season2). */
export const guardMax = () => { const no = seasonNo(weekOf()), f = G.S.flags as Record<string, unknown>, had = Number(f.born109 ?? no), born = Number.isFinite(had) ? Math.min(had, no) : no; if (f.born109 !== born) f.born109 = born; return Math.min(60, GUARD_MAX + 10 * (no - born)); };
/** v62: the Keep levels that open the five places. */
export const PLACE_AT = [1, 1, 3, 5, 7];
export const placesOpen = () => PLACE_AT.filter(l => (S.bld?.keep ?? 1) >= l).length;
/** A base from before v57 keeps heroes who take no place of the five: each of them may stand in the squad beside the open places. */
export const room = (all: CHero[] = G.S.heroes.filter(fit)) => Math.min(PLACES, placesOpen() + all.filter(h => h.old57).length);
/** Power each level of a barracks adds to its Marshal. */
export const GUARD_POWER = 2;
const fit = (h: CHero) => !h.hire && !G.listed(h.id);
const save5 = () => G.S as typeof G.S & { five?: string[]; off5?: string[]; /** v60: the player chose the order by hand */ ord5?: boolean; /** v99: the whole ring in the order set by hand on the arena screen, recruits too: ids, and `r:` with a recruit's name */ row5?: string[] };

/** The Marshals in their order, one to five. A free place is taken by the strongest hero who was not sent off by hand. */
export function five(): CHero[] {
  const S = save5(), all = S.heroes.filter(fit), ids = new Set(all.map(h => h.id));
  const seen = new Set<string>(), now = (Array.isArray(S.five) ? S.five : []).filter(id => ids.has(id) && !seen.has(id) && !!seen.add(id)).slice(0, room(all)), off = [...new Set(Array.isArray(S.off5) ? S.off5 : [])].filter(id => ids.has(id) && !seen.has(id));
  const free = all.filter(h => !now.includes(h.id) && !off.includes(h.id));
  if (now.length < room(all) && free.length) now.push(...free.map(h => ({ id: h.id, p: G.heroPower(h) })).sort((a, b) => b.p - a.p).slice(0, room(all) - now.length).map(x => x.id));
  // the squad is never empty: when the last Marshal is gone, the strongest of those sent off comes back
  if (!now.length && off.length) { const id = all.reduce((a, b) => G.heroPower(b) > G.heroPower(a) ? b : a).id; now.push(id); off.splice(off.indexOf(id), 1); }
  let l = now.map(id => all.find(h => h.id === id)!); if (!S.ord5) l = byRole(l); // until the player orders them, they stand by role
  S.five = l.map(h => h.id); S.off5 = off; return l;
}
export const isMarshal = (id: string) => five().some(h => h.id === id);
/** Puts a hero into a place. Someone already in the squad changes places; anyone else takes over from who stood there. */
export function place(id: string, at: number): boolean {
  const l = five().map(h => h.id), h = G.S.heroes.find(x => x.id === id), S = save5(); if (!h || !fit(h) || at < 0 || at >= room(S.heroes.filter(fit))) return false;
  const was = l.indexOf(id); if (was === at) return false;
  if (was >= 0) { if (at >= l.length) return false; [l[was], l[at]] = [l[at], l[was]]; }
  else if (at < l.length) { S.off5!.push(l[at]); l[at] = id; } else l.push(id);
  S.off5 = S.off5!.filter(x => x !== id); S.five = l.slice(0, PLACES); S.ord5 = true; delete S.row5; G.save(); return true;
}
/** v60: the best order by role: tanks in front (the strongest first), then whoever is left strongest; damage dealers and supports behind. */
const byRole = (squad: CHero[]) => { const l = squad.map(h => ({ h, p: G.heroPower(h) })).sort((a, b) => b.p - a.p), tanks = l.filter(x => ROLE[x.h.cls] === 'tank'), rest = l.filter(x => ROLE[x.h.cls] !== 'tank'), front = [...tanks.slice(0, 2), ...rest.slice(0, Math.max(0, 2 - tanks.length))]; return [...front, ...l.filter(x => !front.includes(x))].map(x => x.h); };
const inPlace = (l: CHero[]) => l.filter((h, i) => inRow(h.cls, i)).length;
/** Would a new order put more of them in their row? */
export const canArrange = () => inPlace(byRole(five())) > inPlace(five());
export function arrange(): boolean { if (!canArrange()) return false; delete save5().ord5; delete save5().row5; five(); G.save(); return true; }
/** Sends a Marshal off: the place stays free until someone is chosen. The last one stays. */
export function dismiss(id: string): boolean { const l = five(), S = save5(); if (l.length < 2 || !l.some(h => h.id === id)) return false; S.five = l.filter(h => h.id !== id).map(h => h.id); S.off5!.push(id); delete S.row5; G.save(); return true; }
export const squadPower = () => five().reduce((a, h) => a + G.heroPower(h), 0);

// ---------- the barracks ----------
export interface Troop { name: string; /** what they do in the arena; {n} is the number of their grade */ does: string; /** per grade, in the unit of `does` */ step: number; ore: El }
export const TROOPS: Record<HeroClass, Troop> = {
  smith: { name: 'Hammer Guard', does: 'Blows on the front row land {n}% harder.', step: GUARD.smith * 100, ore: 'iron' },
  hacker: { name: 'Wire Adepts', does: 'Powers of the other squad fill {n}% slower.', step: GUARD.hacker * 100, ore: 'copper' },
  hunter: { name: 'Bolt Riders', does: 'A second shot follows {n}% of the time.', step: GUARD.hunter * 100, ore: 'thread' },
  oracle: { name: 'Star Acolytes', does: 'Blows on this Marshal that miss at the start: {n}.', step: GUARD.oracle, ore: 'crystal' },
  warden: { name: 'Gate Shields', does: 'Your front row takes {n}% less damage.', step: GUARD.warden * 100, ore: 'bone' },
  medic: { name: 'Lamp Bearers', does: 'Every 4 seconds the worst hurt Marshal gets {n}% health back.', step: GUARD.medic * 100, ore: 'ash' },
  scout: { name: 'Dusk Runners', does: 'This Marshal strikes {n}% faster.', step: GUARD.scout * 100, ore: 'thread' },
};
type Men = { guard?: number; guard59?: number; drill?: { ends: number; ms: number } };
/** v62: the level counts from the moment its training is over; nothing has to be collected. */
export const drilling = (h: Men) => { const j = h.drill; return j && Number.isFinite(j.ends) && j.ends > Date.now() ? j : null; };
const drilled = (h: Men) => !!h.drill && !drilling(h);
export const guardLevel = (h: Men) => Math.max(0, Math.min(60, Math.floor(Number(h.guard) || 0) + +drilled(h)));
/** Grades of what the soldiers do: from the first level, from the fifth and from the tenth. */
export const GRADES = [1, 5, 10];
export const grade = (h: Men) => GRADES.filter(l => guardLevel(h) >= l).length;
export const guardPower = (h: Men) => guardLevel(h) * GUARD_POWER;
export const doesText = (cls: HeroClass, g: number) => TROOPS[cls].does.replace('{n}', String(Math.round(TROOPS[cls].step * Math.max(1, g))));
/** How far the Hall of Oaths lets a barracks grow. */
export const guardCap = () => G.bl('hall') >= 10 ? guardMax() : Math.max(1, G.bl('hall')); // v101: a finished Hall opens the rest, the late use of dust; v109: ten levels, not five, since 24 runs a day still held 25k dust on day 60
export interface GuardCost { gold: number; dust: number; ore: [Rarity, number] | null }
/** v62: the barracks are where ore and dust go. Every number here is copied into art-src/balance/sim.mjs. */
const MEN_ORE: ([Rarity, number] | null)[] = [null, [0, 4], [0, 8], [1, 3], [1, 4], [1, 6], [2, 2], [2, 3], [2, 4], [2, 6]], MEN_MIN = [1, 5, 15, 30, 60, 90, 150, 210, 300, 420, 480, 540, 600, 660, 720, 780, 840, 900, 960, 1020];
export const guardCost = (next: number): GuardCost => ({ gold: 40 * Math.min(next, 15) ** 2, dust: 20 * next + 8 * next * next, ore: MEN_ORE[next - 1] ?? null });
export const guardMs = (next: number) => (MEN_MIN[next - 1] ?? Math.min(1440, 1020 + 60 * (next - 20))) * 60_000;
/** Ore of this rarity or a better one, the rule of every building in the game; the plainest is spent first. */
const ores = (el: El, r: Rarity) => ([0, 1, 2, 3] as Rarity[]).filter(x => x >= r).map(x => `${el}:${x}`);
export function guardCheck(h: CHero) {
  const next = guardLevel(h) + 1, cost = guardCost(next), S = G.S, have = cost.ore ? ores(TROOPS[h.cls].ore, cost.ore[0]).reduce((n, k) => n + (S.mats[k] ?? 0), 0) : 0;
  const why = drilling(h) ? 'busy' : next > guardMax() ? 'max' : next > guardCap() ? 'hall' : S.gold < cost.gold ? 'gold' : (S.dust ?? 0) < cost.dust ? 'dust' : cost.ore && have < cost.ore[1] ? 'ore' : '';
  return { next, cost, have, why: why as '' | 'busy' | 'max' | 'hall' | 'gold' | 'dust' | 'ore' };
}
/** Half of the gold and dust a barracks took: what is left of it when its Marshal burns. */
export const guardBack = (h: Men) => { let gold = 0, dust = 0; for (let l = 1; l <= guardLevel(h) + +!!drilling(h); l++) { const c = l <= (h.guard59 ?? 0) ? { gold: 60 * l * l, dust: 8 * l } : guardCost(l); gold += c.gold / 2; dust += c.dust / 2; } return { gold, dust }; };
/** Pays for the next level and starts its training. */
export function raiseGuard(h: CHero): boolean {
  const c = guardCheck(h), S = G.S; if (c.why || !isMarshal(h.id)) return false;
  S.gold -= c.cost.gold; S.dust = (S.dust ?? 0) - c.cost.dust; if (c.cost.ore) { let n = c.cost.ore[1]; for (const k of ores(TROOPS[h.cls].ore, c.cost.ore[0])) { const t = Math.min(n, S.mats[k] ?? 0); n -= t; if (t) S.mats[k] -= t; if (!S.mats[k]) delete S.mats[k]; } }
  h.guard = c.next - 1; const ms = guardMs(c.next); h.drill = { ends: Date.now() + ms, ms }; G.save(); return true;
}
// ---------- the ring ----------
/** v64 (owner 2026-12-25: "always five on five"): places without a Marshal are held by recruits of the base in every fight of squads. They
 *  have no number, no soldiers and 60% of a Marshal's power, and they take the roles the Marshals leave open: two tanks, a support, two damage dealers. */
const WANT: Role[] = ['tank', 'support', 'damage', 'tank', 'damage'];
const RECRUITS: Record<Role, [HeroClass, string][]> = { tank: [['warden', 'Hale'], ['smith', 'Brenn']], support: [['medic', 'Wynn']], damage: [['hunter', 'Corr'], ['scout', 'Tamsin']] };
/** The squad as it walks into the ring: five, whatever the base has. */
export function ring(): Entry[] { return stand().map(x => x.e); }
/** v99: two in the ring change places, Marshals or recruits. */
export function swapRing(a: number, b: number): boolean {
  const l = stand().map(x => x.key), S = save5(); if (a === b || !l[a] || !l[b]) return false; [l[a], l[b]] = [l[b], l[a]];
  const ids = five().map(h => h.id); S.five = l.filter(k => ids.includes(k)); S.ord5 = true; if (l.length > ids.length) S.row5 = l; else delete S.row5; G.save(); return true;
}
/** The heroes of the ring in their order; recruits have no id. */
function stand(): { e: Entry; key: string }[] {
  const m = five(), l = lined(m), keys = l.map(e => { const i = m.findIndex(h => h.hid === e.hid && h.name === e.name); return e.hid && i >= 0 ? m.splice(i, 1)[0].id : `r:${e.name}`; }), all = l.map((e, i) => ({ e, key: keys[i] })), want = save5().row5;
  return Array.isArray(want) && want.length === all.length && all.every(x => want.includes(x.key)) ? want.map(k => all.find(x => x.key === k)!) : all;
}
function lined(squad: CHero[]): Entry[] {
  const us: Entry[] = squad.map(h => ({ cls: h.cls, hid: h.hid, name: h.name, power: G.heroPower(h), guard: grade(h), mark: markOf(h.lvl) })); if (!us.length || us.length >= PLACES) return us;
  const spare = [...us.map(e => ROLE[e.cls])], power = Math.max(6, Math.round(us.reduce((a, e) => a + e.power, 0) / us.length * 0.6)), used: Record<Role, number> = { tank: 0, support: 0, damage: 0 }, all = [...us];
  for (const r of WANT) { const i = spare.indexOf(r); if (i >= 0) { spare.splice(i, 1); continue; } const m = RECRUITS[r][used[r]++]; if (m && all.length < PLACES) all.push({ cls: m[0], name: m[1], power, guard: 0 }); }
  if (save5().ord5) return all; // an order made by hand stays, and recruits stand behind it
  const front = all.filter(e => ROLE[e.cls] === 'tank').slice(0, 2); return [...front, ...all.filter(e => !front.includes(e))];
}
export const ringPower = () => ring().reduce((a, e) => a + e.power, 0);

// ---------- a save from before, or one pasted in ----------
for (const h of S.heroes) {
  if (!S.flags.men62 && h.guard) h.guard59 = Math.min(15, Math.floor(Number(h.guard)) || 0);
  // no training lasts longer than its level takes, whatever the clock of another device said
  if (h.drill) { const ms = guardMs(Math.min(60, (Math.floor(Number(h.guard)) || 0) + 1)); if (typeof h.drill !== 'object' || !Number.isFinite(h.drill.ends)) delete h.drill; else h.drill = { ends: Math.min(h.drill.ends, Date.now() + ms), ms }; }
}
S.flags.men62 = true;
