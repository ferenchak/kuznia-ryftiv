// v83: one rule for burning: fire by rarity, five flames at fixed marks, and fire from before counted anew without a flame lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { build } from 'esbuild';

const src = join(import.meta.dirname, '../src'), any = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? [][Symbol.iterator] : any(), apply: () => any(), construct: () => any(), set: () => true });
const stub = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }), kept = new Map();
stub('localStorage', { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) });
for (const k of ['document', 'matchMedia', 'Audio', 'Image', 'MutationObserver', 'IntersectionObserver', 'ResizeObserver', 'screen', 'history', 'sessionStorage']) stub(k, any());
stub('window', globalThis); stub('location', { hostname: 'localhost', search: '', hash: '', href: 'http://localhost/', pathname: '/' });
for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent', 'requestAnimationFrame', 'scrollTo']) stub(k, () => 0); stub('__noFiles', () => ({}));
const js = (await build({ stdin: { contents: `export * from './state'; export { G } from './ctx'; export * from './flames'; export { refundOf } from './skillview'; export { tooMany } from './calling';`, resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', write: false, define: { 'import.meta.glob': '__noFiles', 'import.meta.env': '{}' }, loader: { '.css': 'empty' },
  plugins: [{ name: 'none', setup(b) { b.onResolve({ filter: /^(virtual:|three|@solana|bs58)/ }, a => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'module.exports = new Proxy({}, { get: () => class {} })' })); } }] })).outputFiles[0].text;
const load = async (n, save) => { kept.clear(); if (save) kept.set('riftforge-state-v3', JSON.stringify(save)); return import(`data:text/javascript;base64,${Buffer.from(js + `\n//${n}`).toString('base64')}`); };
const hero = (id, rarity, more = {}) => ({ id, cls: 'smith', hid: 'bor', name: id, rarity, base: 10, since: 1, ...more });

test('fire is 1, 2, 4, 8 and 16, with what was carried, and nothing else counts', async () => {
  const m = await load(1); m.S.talents = { fire: 10 }; assert.deepEqual([0, 1, 2, 3, 4].map(r => m.fireFrom(hero('x', r))), [1, 2, 4, 8, 16]); assert.equal(m.fireFrom(hero('x', 1, { fire: 5 })), 7);
  assert.deepEqual([0, 1, 2, 3, 5, 6, 9, 10, 15, 20, 40].map(f => m.flamesAt(f)), [0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 4]); assert.equal(m.flamesAt(20, true), 5);
  assert.equal(m.flamesOf(hero('x', 0, { fire: 10 })), 4); assert.ok(m.crownWaits(hero('x', 0, { fire: 20 }))); assert.ok(!m.crownWaits(hero('x', 0, { fire: 20, crown: true })));
});
test('fire from before never loses a flame, and never falls when there was more', async () => {
  const m = await load(2), old = f => [2, 6, 15, 35, 80].filter(n => f >= n).length; let last = 0;
  for (let f = 0; f <= 120; f++) { const now = m.fireNow(f); assert.ok(m.AT.filter(n => now >= n).length >= old(f), `${f}`); assert.ok(now >= last && Number.isInteger(now)); last = now; } assert.equal(last, 20);
});
test('a save is counted anew once, and the oath is gone from it', async () => {
  const s = { v: 3, heroes: [hero('a', 0, { fire: 35.4, keep: true }), hero('b', 4, { fire: 80, crown: true })], items: [], flags: { road53: true, s57: true } }, m = await load(3, s), [a, b] = m.S.heroes;
  assert.equal(m.flamesOf(a), 4); assert.equal(m.flamesOf(b), 5); assert.ok(!('keep' in a)); assert.ok(m.S.flags.fire83);
  const again = await load(4, JSON.parse(JSON.stringify(m.S))); assert.deepEqual(again.S.heroes.map(h => h.fire), [a.fire, b.fire]);
});
test('v84: a fifth flame lit when it asked for 16 fire stays lit', async () => {
  const m = await load(6, { v: 3, heroes: [hero('a', 0, { fire: 17, crown: true }), hero('b', 0, { fire: 17 })], items: [], flags: { road53: true, s57: true, e55: true, fire83: true } }), [a, b] = m.S.heroes; assert.equal(m.flamesOf(a), 5); assert.equal(m.flamesOf(b), 4); assert.equal(b.fire, 17);
});
test('Deep fire brings training back: half without it, all of it at ten', async () => {
  const m = await load(5); Object.assign(m.G, { S: m.S, lvlCost: () => ({ gold: 100, dust: 10 }) }); const h = hero('a', 0, { lvl: 3 }); m.S.talents = {}; assert.equal(m.refundOf([h]).gold, 100); m.S.talents = { fire: 10 }; assert.equal(m.refundOf([h]).gold, 200);
});
