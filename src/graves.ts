// v53: the book of ash. Every hero used up from now on is written down: who it was, what it did, its last words and who
// carries its fire. Only the guild's own book; the world's count of numbers is ledger.ts.
import { S, type Hero } from './state';
import { HEROES, HERO_POOL, type Tier } from './data';
import { fullName, lastWords } from './people';

export interface Grave { hid: string; /** as it was called in full */ name: string; /** rarity when it burned */ t: Tier; b?: { t: Tier; n: number }; /** had a number before the world kept one record */ old?: true; at: number; /** whose fire it is now */ to: string; toName: string; /** last words */ w: string; rooms?: number; guards?: number; duels?: number; days?: number; /** v101: what it gave: fire, and the gold and dust that came back */ f?: number; g?: number; d?: number }
export const BOOK_MAX = 500;
type H = Pick<Hero, 'id' | 'hid' | 'name' | 'rarity' | 'born' | 'deed' | 'since'>;
const num = (x: unknown) => Number.isFinite(x) ? Math.max(0, Math.round(Number(x))) : 0;
/** Drawn before the world kept one record and not entered since (ledger.ts keeps that number as h.old). */
export const firstAge = (h: object) => !!(h as { old?: unknown }).old;
/** Called by toAsh for each hero, before anything of it is lost. */
export function bury(h: H, heir: H, gave?: { f: number; g: number; d: number }) {
  const d = h.deed ?? {}, now = Date.now(), g: Grave = { hid: h.hid ?? '', name: fullName(h), t: h.rarity, at: now, to: heir.id, toName: fullName(heir), w: lastWords(h as Hero) };
  if (h.born) g.b = { t: h.born.t, n: h.born.n }; else if (firstAge(h)) g.old = true; const days = Math.floor((now - (num(h.since) || now)) / 864e5);
  if (d.rooms) g.rooms = num(d.rooms); if (d.guards) g.guards = num(d.guards); if (d.duels) g.duels = num(d.duels); if (days > 0) g.days = days; if (gave) { g.f = num(gave.f); if (gave.g) g.g = num(gave.g); if (gave.d) g.d = num(gave.d); }
  S.graves = [...(S.graves ?? []), g].slice(-BOOK_MAX);
}
/** Whose fire this hero carries, as far as the book knows. */
export const carriedBy = (id: string) => (S.graves ?? []).filter(g => g.to === id);
/** Heroes burned before the book was opened (or pushed out of a full one). */
export const unnamed = () => Math.max(0, num(S.ash?.n) - (S.graves?.length ?? 0));

// a save pasted by hand may hold anything here
if (S.graves !== undefined) {
  const s = (x: unknown, n: number) => typeof x === 'string' ? x.slice(0, n) : '';
  S.graves = (Array.isArray(S.graves) ? S.graves : []).filter(g => g && typeof g === 'object' && HEROES.some(d => d.id === g.hid)).slice(-BOOK_MAX).map(g => {
    const t = (Number.isInteger(g.t) && g.t >= 0 && g.t <= 4 ? g.t : 0) as Tier, o: Grave = { hid: g.hid, name: s(g.name, 60) || 'A hero', t, at: num(g.at), to: s(g.to, 40), toName: s(g.toName, 60) || 'the base', w: s(g.w, 120) };
    if (g.b && HERO_POOL[g.b.t] && Number.isInteger(g.b.n) && g.b.n >= 1 && g.b.n <= HERO_POOL[g.b.t]) o.b = { t: g.b.t, n: g.b.n }; else if (g.old) o.old = true;
    for (const k of ['rooms', 'guards', 'duels', 'days', 'f', 'g', 'd'] as const) if (num(g[k])) o[k] = num(g[k]); return o;
  });
}
