// the game's own hero, for the trial page: body, weapon and both hands on it are exactly the ones of a run
import { heroActor } from './hero3d'; import { heroUrl } from './herourl'; import { HEROES } from './data';
export const hero = (id: string, size: number) => { const d = HEROES.find(h => h.id === id)!; return heroActor('.' + heroUrl({ hid: d.id, cls: d.cls, rarity: 0 } as never), size, undefined, {}); };
