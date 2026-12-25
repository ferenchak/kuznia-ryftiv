// v65: the road of each hero back to their land. The rules, without pictures: lands65.ts shows them, talewords65.ts has the words.
//   Each of the forty comes from one piece of the broken Marches. While a hero is one of the five Marshals, three things they do are
//   counted, one after another. Each pays once. Then the land can be joined, for gold and Minisol: the hero gains power for good, and
//   every joined land brings a little more gold from runs. A road belongs to the person, not to the number: another hero of the same
//   name goes on from the same place, and nothing here is ever paid twice.
import { landInf } from './centre67';
import { LANDS } from './marshals60';
import { TALES, type Deed65, type Kind } from './talewords65';
import { five, guardLevel, isMarshal } from './five59';
import { G, type CHero } from './ctx';
import { S } from './state';
import { spendGlass } from './premium';

/** s: things done and paid, 4 is a joined land; c: how much of the present one is done. */
export interface Road65 { s: number; c: number }
export const LAND_POWER = 20, LAND_GOLD = 0.01, JOINED = 4;
type H = Pick<CHero, 'hid' | 'lvl' | 'guard' | 'drill'>;
const roads = () => (S.roads65 ??= {});
export const roadAt = (hid?: string): Road65 => (hid && S.roads65?.[hid]) || { s: 0, c: 0 };
export const hasRoad = (h?: { hid?: string; hire?: unknown }) => !!h && !h.hire && !!TALES[h.hid ?? ''];
export const joined = (hid?: string) => roadAt(hid).s >= JOINED;
export const landsJoined = () => Object.values(S.roads65 ?? {}).filter(r => r.s >= JOINED).length;
export const landPower = (hid?: string) => joined(hid) ? LAND_POWER : 0;
/** More gold from runs, for every land that is joined. */
export const landGold = () => 1 + LAND_GOLD * landsJoined();
/** The roads open once the first gear is forged: a new base has enough to look at. */
export const roadsOpen = () => !!S.flags.landsOn || ((S.items.length > 0 || (S.hold?.depth ?? 1) >= 2) && (S.flags.landsOn = true));

export const deedOf = (hid?: string): Deed65 | undefined => TALES[hid ?? '']?.deeds[roadAt(hid).s];
/** How much of the present thing is done. A level is read from the hero, everything else was counted. */
export function doneOf(h: H): number {
  const d = deedOf(h.hid); if (!d) return 0; const now = d[0] === 'lvl' ? h.lvl ?? 1 : d[0] === 'men' ? guardLevel(h) : roadAt(h.hid).c;
  return Math.min(d[1], now);
}
export const deedReady = (h: H) => { const d = deedOf(h.hid); return !!d && doneOf(h) >= d[1]; };
/** All three are done and the land waits to be joined. */
export const landWaits = (hid?: string) => roadAt(hid).s === JOINED - 1;

/** Counts what a Marshal did. Says true when this was the last bit that was missing. */
export function count65(h: CHero | undefined, got: Partial<Record<Kind, number>>): boolean {
  if (!h || !hasRoad(h) || !roadsOpen()) return false; const d = deedOf(h.hid); if (!d || !five().some(x => x.id === h.id)) return false;
  const n = Math.max(0, Math.floor(got[d[0]] ?? 0)); if (!n) return false; const r = (roads()[h.hid!] ??= { s: 0, c: 0 }), was = r.c;
  r.c = Math.min(d[1], r.c + n); return was < d[1] && r.c >= d[1];
}
export interface Pay65 { gold?: number; dust?: number; chest?: number }
export const payAt = (s: number): Pay65 => s === 0 ? { gold: 100 + 40 * G.level() } : s === 1 ? { dust: 30 + 10 * G.level() } : { chest: 1 };
/** Takes the pay and goes on to the next thing. null: not done yet. */
export function claim65(h: CHero): Pay65 | null {
  if (!hasRoad(h) || !isMarshal(h.id) || !deedReady(h)) return null; const r = (roads()[h.hid!] ??= { s: 0, c: 0 }), p = payAt(r.s);
  S.gold += p.gold ?? 0; S.dust = (S.dust ?? 0) + (p.dust ?? 0); if (p.chest) { S.chests += p.chest; S.gearCh = (S.gearCh ?? 0) + p.chest; }
  r.s++; r.c = 0; G.save(); return p;
}
/** Every land asks for a little more than the one before. */
export const joinCost = (n = landsJoined()) => ({ gold: 1000 + 250 * n, glass: Math.min(300, 60 + 30 * n) });
export const joinLack = () => { const c = joinCost(); return { gold: Math.max(0, c.gold - S.gold), glass: Math.max(0, c.glass - (S.glass ?? 0)) }; };
export function join65(hid: string): boolean {
  const c = joinCost(), l = joinLack(); if (!landWaits(hid) || l.gold || l.glass || !spendGlass(c.glass, 'land')) return false;
  S.gold -= c.gold; roads()[hid] = { s: JOINED, c: 0 }; landInf(); G.save(); return true;
}
/** Marshals with a reward to take, and those whose land can be paid for now. */
export const rewarded = () => roadsOpen() ? five().filter(h => hasRoad(h) && deedReady(h)) : [];
export const callers = () => { const l = joinLack(), can = !l.gold && !l.glass; return [...rewarded(), ...(can && roadsOpen() ? five().filter(h => hasRoad(h) && landWaits(h.hid)) : [])]; };

// a save from outside: only known heroes, whole steps
if (S.roads65 !== undefined) {
  const o = S.roads65 as unknown; const out: Record<string, Road65> = {};
  if (o && typeof o === 'object' && !Array.isArray(o)) for (const [k, v] of Object.entries(o as Record<string, Partial<Road65>>)) if (Object.hasOwn(LANDS, k) && v && Number.isFinite(v.s) && Number.isFinite(v.c)) out[k] = { s: Math.max(0, Math.min(JOINED, Math.floor(v.s!))), c: Math.max(0, Math.floor(v.c!)) };
  S.roads65 = out;
}
