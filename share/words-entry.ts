// What the server's hero page takes from the game's source: the forty, the people, the night and the seal. Bundled by share/build.mjs.
import { HEROES, shortName } from '../src/data';
export { lifeOf, personOf } from '../src/people';
export { momentAt as momentOf } from '../shared/night.mjs';
export { sealSVG } from '../src/sealsvg';
export const heroOf = (id: string) => { const d = HEROES.find(h => h.id === id)!; return { name: d.name.split(' ')[0], short: shortName(d.name), line: d.line }; };
export { lookOf, lookText } from '../src/cast';
export { paint } from '../src/castpaint';
