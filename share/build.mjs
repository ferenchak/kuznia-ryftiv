// Part of `npm run build`: packs the story's words for the hero page into build/words.mjs and tries them, so a broken pack stops the build and not the page.
import { build } from 'esbuild';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const root = join(import.meta.dirname, '..'), out = join(root, 'build/words.mjs');
await build({ entryPoints: [join(root, 'share/words-entry.ts')], outfile: out, bundle: true, format: 'esm', platform: 'neutral', target: 'node20', loader: { '.css': 'empty' }, logLevel: 'warning' });
const w = await import(pathToFileURL(out).href), p = w.personOf(0, 1), m = w.momentOf(4, 30);
if (!p?.name || typeof m?.line !== 'string' || !w.sealSVG(0, 1).startsWith('<svg') || !w.heroOf('bor').line || typeof w.paint !== 'function' || !w.lookText(0, 1)) throw new Error('build/words.mjs does not answer');
// v61: the rules of shared clans for clans.mjs
const clans = join(root, 'build/clanhost.mjs');
await build({ entryPoints: [join(root, 'src/clanhost.ts')], outfile: clans, bundle: true, format: 'esm', platform: 'neutral', target: 'node20', loader: { '.css': 'empty' }, logLevel: 'warning' });
if (typeof (await import(pathToFileURL(clans).href)).host !== 'function') throw new Error('build/clanhost.mjs does not answer');
console.log('build/words.mjs: the words of the hero page are ready');
