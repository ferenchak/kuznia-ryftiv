// v59 (owner 2026-12-25): the squad. Five places for five Marshals and never a sixth. A Marshal is any hero of yours who stands in one of
// them; each has a barracks of their own with soldiers of their trade, who add a little power everywhere and do one thing in the arena.
// Order matters: places 1 and 2 stand in front and take the blows first.
// This file knows the rules and the save (S.five, S.off5, hero.guard); squad59.ts draws the screen, clash5.ts fights.
import { G, type CHero } from './ctx';
import { bOre, type El, type HeroClass, type Rarity } from './data';
import { GUARD, inRow, ROLE, type Entry } from './clash5';

export const PLACES = 5, GUARD_MAX = 10;
/** Power each level of a barracks adds to its Marshal. */
export const GUARD_POWER = 2;
const fit = (h: CHero) => !h.hire && !G.listed(h.id);
const save5 = () => G.S as typeof G.S & { five?: string[]; off5?: string[]; /** v60: the player chose the order by hand */ ord5?: boolean };

/** The Marshals in their order, one to five. A free place is taken by the strongest hero who was not sent off by hand. */
export function five(): CHero[] {
  const S = save5(), all = S.heroes.filter(fit), ids = new Set(all.map(h => h.id));
  const seen = new Set<string>(), now = (Array.isArray(S.five) ? S.five : []).filter(id => ids.has(id) && !seen.has(id) && !!seen.add(id)).slice(0, PLACES), off = [...new Set(Array.isArray(S.off5) ? S.off5 : [])].filter(id => ids.has(id) && !seen.has(id));
  const free = all.filter(h => !now.includes(h.id) && !off.includes(h.id));
  if (now.length < PLACES && free.length) now.push(...free.map(h => ({ id: h.id, p: G.heroPower(h) })).sort((a, b) => b.p - a.p).slice(0, PLACES - now.length).map(x => x.id));
  // the squad is never empty: when the last Marshal is gone, the strongest of those sent off comes back
  if (!now.length && off.length) { const id = all.reduce((a, b) => G.heroPower(b) > G.heroPower(a) ? b : a).id; now.push(id); off.splice(off.indexOf(id), 1); }
  let l = now.map(id => all.find(h => h.id === id)!); if (!S.ord5) l = byRole(l); // until the player orders them, they stand by role
  S.five = l.map(h => h.id); S.off5 = off; return l;
}
export const isMarshal = (id: string) => five().some(h => h.id === id);
/** Puts a hero into a place. Someone already in the squad changes places; anyone else takes over from who stood there. */
export function place(id: string, at: number): boolean {
  const l = five().map(h => h.id), h = G.S.heroes.find(x => x.id === id), S = save5(); if (!h || !fit(h) || at < 0 || at >= PLACES) return false;
  const was = l.indexOf(id); if (was === at) return false;
  if (was >= 0) { if (at >= l.length) return false; [l[was], l[at]] = [l[at], l[was]]; }
  else if (at < l.length) { S.off5!.push(l[at]); l[at] = id; } else l.push(id);
  S.off5 = S.off5!.filter(x => x !== id); S.five = l.slice(0, PLACES); S.ord5 = true; G.save(); return true;
}
/** v60: the best order by role: tanks in front (the strongest first), then whoever is left strongest; damage dealers and supports behind. */
const byRole = (squad: CHero[]) => { const l = squad.map(h => ({ h, p: G.heroPower(h) })).sort((a, b) => b.p - a.p), tanks = l.filter(x => ROLE[x.h.cls] === 'tank'), rest = l.filter(x => ROLE[x.h.cls] !== 'tank'), front = [...tanks.slice(0, 2), ...rest.slice(0, Math.max(0, 2 - tanks.length))]; return [...front, ...l.filter(x => !front.includes(x))].map(x => x.h); };
const inPlace = (l: CHero[]) => l.filter((h, i) => inRow(h.cls, i)).length;
/** Would a new order put more of them in their row? */
export const canArrange = () => inPlace(byRole(five())) > inPlace(five());
export function arrange(): boolean { if (!canArrange()) return false; delete save5().ord5; five(); G.save(); return true; }
/** Sends a Marshal off: the place stays free until someone is chosen. The last one stays. */
export function dismiss(id: string): boolean { const l = five(), S = save5(); if (l.length < 2 || !l.some(h => h.id === id)) return false; S.five = l.filter(h => h.id !== id).map(h => h.id); S.off5!.push(id); G.save(); return true; }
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
export const guardLevel = (h: { guard?: number }) => Math.max(0, Math.min(GUARD_MAX, Math.floor(Number(h.guard) || 0)));
/** Grades of what the soldiers do: from the first level, from the fifth and from the tenth. */
export const GRADES = [1, 5, 10];
export const grade = (h: { guard?: number }) => GRADES.filter(l => guardLevel(h) >= l).length;
export const guardPower = (h: { guard?: number }) => guardLevel(h) * GUARD_POWER;
export const doesText = (cls: HeroClass, g: number) => TROOPS[cls].does.replace('{n}', String(Math.round(TROOPS[cls].step * Math.max(1, g))));
/** How far the Hall of Oaths lets a barracks grow. */
export const guardCap = () => Math.min(GUARD_MAX, Math.max(1, G.bl('hall')));
export interface GuardCost { gold: number; dust: number; ore: [Rarity, number] | null }
export const guardCost = (next: number): GuardCost => ({ gold: 60 * next * next, dust: 8 * next, ore: next < 2 ? null : bOre(next) });
/** Ore of this rarity or a better one, the rule of every building in the game; the plainest is spent first. */
const ores = (el: El, r: Rarity) => ([0, 1, 2, 3] as Rarity[]).filter(x => x >= r).map(x => `${el}:${x}`);
export function guardCheck(h: CHero) {
  const next = guardLevel(h) + 1, cost = guardCost(next), S = G.S, have = cost.ore ? ores(TROOPS[h.cls].ore, cost.ore[0]).reduce((n, k) => n + (S.mats[k] ?? 0), 0) : 0;
  const why = next > GUARD_MAX ? 'max' : next > guardCap() ? 'hall' : S.gold < cost.gold ? 'gold' : (S.dust ?? 0) < cost.dust ? 'dust' : cost.ore && have < cost.ore[1] ? 'ore' : '';
  return { next, cost, have, why: why as '' | 'max' | 'hall' | 'gold' | 'dust' | 'ore' };
}
/** Half of the gold and dust a barracks took: what is left of it when its Marshal burns. */
export const guardBack = (h: { guard?: number }) => { let gold = 0, dust = 0; for (let l = 1; l <= guardLevel(h); l++) { const c = guardCost(l); gold += c.gold / 2; dust += c.dust / 2; } return { gold, dust }; };
/** Builds or raises the barracks of a Marshal. */
export function raiseGuard(h: CHero): boolean {
  const c = guardCheck(h), S = G.S; if (c.why || !isMarshal(h.id)) return false;
  S.gold -= c.cost.gold; S.dust = (S.dust ?? 0) - c.cost.dust; if (c.cost.ore) { let n = c.cost.ore[1]; for (const k of ores(TROOPS[h.cls].ore, c.cost.ore[0])) { const t = Math.min(n, S.mats[k] ?? 0); n -= t; if (t) S.mats[k] -= t; if (!S.mats[k]) delete S.mats[k]; } }
  h.guard = c.next; G.save(); return true;
}
/** The squad as it walks into the ring. */
export const entries = (): Entry[] => five().map(h => ({ cls: h.cls, hid: h.hid, name: h.name, power: G.heroPower(h), guard: grade(h) }));
