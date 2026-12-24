// v53: every number is one person (owner of this file: story-heroes). For now a stand-in with the final shape.
import { hidOf } from '../shared/places.mjs';
import { HEROES } from './data';
import type { Hero } from './state';

export interface Person { hid: string; /** "Bor" */ name: string; /** "the Left Hand" */ byname: string; home: string; mark: string; vow: string; memory: string }
export function personOf(t: number, n: number): Person {
  const hid = hidOf(t, n) ?? 'bor', d = HEROES.find(h => h.id === hid)!;
  return { hid, name: d.name.split(' ')[0], byname: '', home: '', mark: '', vow: d.line, memory: '' };
}
/** What a hero says before the fire. */
export const lastWords = (_h: Hero) => 'Keep the fire.';
