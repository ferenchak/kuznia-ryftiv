// v53: every number is one person (owner of this file: story-heroes). Which of the forty a number is stands in
// shared/places.mjs; here it gets a byname, a home, a mark, a vow and a memory. Nothing is stored and nothing is rolled:
// the same number gives the same person on every device and on the server. No page, no save, no pictures in this file.
import { hidOf, numbersOf, rng } from '../shared/places.mjs';
import { HEROES, shortName } from './data';
import { BYNAMES, HOMES, LOGS, MARKS, MEMORIES, PLATES, VOWS } from './peopletext';
import { THIRTY } from './thirty';
import { LAST } from './voicetext';
import type { Hero } from './state';

/** home, mark and vow are whole sentences without a subject ("Never locks a door from the inside."), the memory is what the hero says, without quotes. */
export interface Person { hid: string; /** "Bor" */ name: string; /** "the Left Hand" */ byname: string; home: string; mark: string; vow: string; memory: string }
const MACHINE = new Set(['tor', 'ostap', 'marta', 'myron']);
const nameOf = (hid: string) => shortName(HEROES.find(h => h.id === hid)?.name ?? hid);
interface Deal { by: number[]; home: number[]; mark: number[]; vow: number[]; mem: number[]; seat: Map<string, number> }
const deals = new Map<string, Deal>();
const shuffled = (n: number, seed: string) => { const a = Array.from({ length: n }, (_, i) => i), r = rng(seed); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** One character's own order of the lists. Going round lists whose lengths share no factor never deals the same hand twice. */
function dealOf(hid: string): Deal {
  let d = deals.get(hid); if (d) return d;
  const S = `riftforge/people/1/${hid}/`, m = MACHINE.has(hid), seat = new Map<string, number>();
  for (let t = 0; t < 4; t++) for (const n of numbersOf(hid, t)) seat.set(`${t}:${n}`, seat.size);
  d = { by: shuffled(BYNAMES.length, S + 'by'), home: shuffled(HOMES.length, S + 'home'), mark: shuffled((m ? PLATES : MARKS).length, S + 'mark'), vow: shuffled(VOWS.length, S + 'vow'), mem: shuffled((m ? LOGS : MEMORIES).length, S + 'mem'), seat };
  deals.set(hid, d); return d;
}
/** Who a number is. A number that does not exist gives an empty person called "Nobody". */
export function personOf(t: number, n: number): Person {
  const hid = hidOf(t, n); if (!hid) return { hid: '', name: 'Nobody', byname: '', home: '', mark: '', vow: '', memory: '' };
  if (t === 4) { const g = THIRTY[n - 1]; return { hid, name: nameOf(hid), byname: g.byname, home: g.home, mark: g.mark, vow: g.vow, memory: g.memory }; }
  const d = dealOf(hid), i = d.seat.get(`${t}:${n}`)!, m = MACHINE.has(hid), at = (o: number[]) => o[i % o.length], [town, clause] = HOMES[at(d.home)];
  return { hid, name: nameOf(hid), byname: BYNAMES[at(d.by)], home: `Settled in ${town}, ${clause}.`, mark: (m ? PLATES : MARKS)[at(d.mark)], vow: VOWS[at(d.vow)], memory: (m ? LOGS : MEMORIES)[at(d.mem)] };
}
/** "Bor, the Left Hand", "Bor Nine Nails". */
export const joinName = (name: string, byname: string) => byname ? `${name}${/^(the|of|from|with|who)\b/i.test(byname) ? ', ' : ' '}${byname}` : name;
/** The person behind a hero, or null for a Founder. A hero drawn before the numbers were settled may be another of the forty than its number says: null too. */
export function personFor(h: Pick<Hero, 'born' | 'hid'>): Person | null { const p = h.born ? personOf(h.born.t, h.born.n) : null; return p && p.hid && p.hid === h.hid ? p : null; }
/** What to call this hero in full. */
export const fullName = (h: Pick<Hero, 'born' | 'hid' | 'name'>) => { const p = personFor(h); return p ? joinName(p.name, p.byname) : shortName(h.name); };
/** Puts a full name into a sentence: "Bor, the Left Hand" takes its second comma when the sentence goes on. */
export const midway = (t: string, hole: string, name: string) => t.split(hole).reduce((a, x) => a + name + (name.includes(', ') && /^ [a-z\d]/.test(x) ? ',' : '') + x);
/** Heroes without a number. */
export const FOUNDER = { word: 'Founder', line: 'No number. A Founder lives now, and was never one of the ten thousand.' };

const seed = (h: Pick<Hero, 'born' | 'id'>) => h.born ? h.born.t * 7 + Math.floor(h.born.n * 7.3) : [...h.id].reduce((a, c) => a + c.charCodeAt(0), 0);
/** What a hero says before the fire, always the same for the same hero: words of its own trade, or what is left of that night. */
export const lastWords = (h: Hero) => { const p = personFor(h), l = [...(LAST[h.hid ?? ''] ?? ['Keep the fire.']), ...(p ? [p.memory] : [])]; return l[seed(h) % l.length]; };
