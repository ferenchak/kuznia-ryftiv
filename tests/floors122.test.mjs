// The floors of a battle hall: every room of a run gets another one, a guardian the great seal.
import test from 'node:test'; import assert from 'node:assert/strict'; import { build } from 'esbuild';
const load = async f => { const r = await build({ entryPoints: [new URL('../' + f, import.meta.url).pathname], bundle: true, write: false, format: 'esm', logLevel: 'silent' }); return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64')); };
const { floorOf, FLOOR_KINDS } = await load('src/floors122.ts');
test('eight rooms in a row show eight floors, whatever the run', () => { for (let seed = 0; seed < 9; seed++) for (let from = 2; from < 20; from++) assert.equal(new Set(Array.from({ length: 8 }, (_, i) => floorOf(from + i, false, seed))).size, FLOOR_KINDS.length); });
test('a run opens on the seal, a guardian stands on the great one', () => { assert.equal(floorOf(1, false, 5), 'seal'); assert.equal(floorOf(20, true, 5), 'great'); });
const { coatAt, LAST_WORLD } = await load('src/worlds.ts');
test('each star has its own crystal, and past the last world they come round again', () => { assert.equal(new Set(Array.from({ length: LAST_WORLD }, (_, i) => coatAt(i + 1))).size, 6); assert.equal(coatAt(1), 0); assert.equal(coatAt(LAST_WORLD + 6), coatAt(6)); });
