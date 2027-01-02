// v158: floors of fifty rooms, a save from the twenty, and the tale of every floor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const need = createRequire(import.meta.url), { build } = need('esbuild'), src = fileURLToPath(new URL('../src', import.meta.url));
const load = async (code, external) => import(`data:text/javascript;base64,${Buffer.from((await build({ stdin: { contents: code, resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', write: false, plugins: [{ name: 'none', setup(b) { b.onResolve({ filter: external }, a => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'module.exports = { S: {}, track() {}, save() {}, sheet() {}, closeBtn() {} }' })); } }] })).outputFiles[0].text).toString('base64')}`);
const m = await load(`export * from './rooms'; export { toFifty } from './move158'; export { guardDepth, WORLDS } from './worlds'; export { TALES } from './tales158';`, /^\.\/(grid|state|analytics)$/);
const { roomKind, floorRooms, toFifty, guardDepth, TALES, WORLDS } = m;

test('five stretches of ten: a guardian ends each, a cache holds a page in each', () => {
  assert.equal(floorRooms(), 50); assert.equal(floorRooms(true), 10); const at = k => Array.from({ length: 50 }, (_, i) => i + 1).filter(r => roomKind(r) === k);
  assert.deepEqual(at('mini'), [10, 20, 30, 40]); assert.deepEqual(at('boss'), [50]); assert.deepEqual(at('treasure'), [6, 16, 26, 36, 46]);
  assert.deepEqual([10, 20, 30, 40, 50].map(r => roomKind(r, false, true)), Array(5).fill('boss'));
});
test('one run meets all five of the star, the world\'s own in the last room, and at the first on a floor', () => {
  for (let d = 1; d <= 30; d++) { const s = Math.floor((d - 1) / 5), deep = [10, 20, 30, 40, 50].map(r => guardDepth(d, r, true)); assert.equal(new Set(deep).size, 5); assert.ok(deep.every(x => Math.floor((x - 1) / 5) === s)); assert.equal(deep[4], d);
    const run = [10, 20, 30, 40, 50].map(r => guardDepth(d, r)); assert.equal(run[0], d); assert.equal(run[4], d); assert.ok(run.slice(1, 4).every(x => x !== d && Math.floor((x - 1) / 5) === s)); }
});
test('a save from the twenty rooms keeps what it had, once', () => {
  const h = { rooms: { 1: 20, 2: 20, 3: 17, 4: 7 }, ms: ['1:5', '1:10', '1:15', '1:20', '3:5', '3:10'], r8: { 3: 2, 4: 3, 5: 1 } }; toFifty(h);
  assert.deepEqual(h.rooms, { 1: 50, 2: 50, 3: 42, 4: 17 }); assert.deepEqual(h.ms, ['1:5', '1:10', '1:20', '1:30', '1:40', '1:50', '3:5', '3:10', '3:20']); assert.deepEqual(h.r8, { 3: 1, 4: 2, 5: 1 });
  const was = JSON.stringify(h); toFifty(h); assert.equal(JSON.stringify(h), was); const nu = {}; toFifty(nu); assert.deepEqual(nu, { r158: true, ms: [] });
});
test('thirty tales of five pages, each short enough for a phone in a fight', () => {
  assert.equal(TALES.length, WORLDS.length); const all = TALES.flat(); assert.equal(new Set(all).size, 180);
  for (const [title, ...p] of TALES) { assert.equal(p.length, 5, title); for (const x of p) assert.ok(x.length <= 290 && !/[—·;]/.test(x), `${title}: ${x.length}`); }
});
