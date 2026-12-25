// v65: the roads home. What counts, what is paid once, what a land costs and brings, and that the simulation uses the same prices.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';

const src = join(import.meta.dirname, '../src'), kept = new Map(), any = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? [][Symbol.iterator] : any(), apply: () => any(), construct: () => any(), set: () => true });
const stub = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
stub('localStorage', { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) });
for (const k of ['document', 'matchMedia', 'Audio', 'Image', 'MutationObserver', 'IntersectionObserver', 'ResizeObserver', 'screen', 'history', 'sessionStorage']) stub(k, any());
stub('window', globalThis); stub('location', { hostname: 'localhost', search: '', hash: '', href: 'http://localhost/', pathname: '/' });
for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent', 'requestAnimationFrame', 'scrollTo']) stub(k, () => 0);
const names = ['state', 'tales65', 'talewords65', 'marshals60', 'five59', 'econ', 'data'];
const js = (await build({ stdin: { contents: `${names.map(f => `export * from './${f}';`).join('\n')}\nexport { G } from './ctx';`, resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', write: false, define: { 'import.meta.env': '{}', 'import.meta.glob': '__noFiles' }, loader: { '.css': 'empty' }, logLevel: 'silent' })).outputFiles[0].text;
stub('__noFiles', () => ({}));
const load = async (n, save) => { kept.clear(); if (save) kept.set('riftforge-state-v3', JSON.stringify(save)); return import(`data:text/javascript;base64,${Buffer.from(js + `\n//${n}`).toString('base64')}`); };
const m = await load(1), { S, G } = m;
Object.assign(G, { S, heroPower: h => h.base, listed: () => false, save() {}, bl: () => 10, level: () => 6, toast() {}, seeded: () => Math.random });
m.setCtx({ S: () => S, level: () => 6, track() {} });
const hero = (id, hid = 'bor', more = {}) => ({ id, cls: 'smith', hid, name: id, rarity: 0, base: 20, ...more });
const fresh = (...hs) => { S.heroes = hs; delete S.five; delete S.off5; S.roads65 = {}; S.flags.landsOn = true; S.gold = 0; S.dust = 0; S.chests = 0; S.gearCh = 0; S.glass = 0; S.bld = { keep: 10 }; return hs; };

test('forty roads, one for every land', () => {
  assert.deepEqual(Object.keys(m.TALES).sort(), Object.keys(m.LANDS).sort()); assert.deepEqual(Object.keys(m.TALES).sort(), m.HEROES.map(h => h.id).sort());
  for (const [id, t] of Object.entries(m.TALES)) { assert.equal(t.deeds.length, 3, id); for (const [k, n, w] of t.deeds) { assert.ok(n >= 2 && w.length > 20 && w.length < 170, `${id} ${k}`); if (k === 'men') assert.ok(n <= 4); if (k === 'lvl') assert.ok(n <= 9); } }
});
test('only the thing that was asked counts, and only for a Marshal', () => {
  const [a] = fresh(hero('a')); assert.equal(m.count65(a, { guards: 5 }), false); assert.equal(m.doneOf(a), 0);
  assert.equal(m.count65(a, { halls: 12 }), false); assert.equal(m.count65(a, { halls: 30 }), true); assert.equal(m.doneOf(a), 20); assert.equal(m.count65(a, { halls: 9 }), false);
  const hs = fresh(...['wren', 'eos', 'tor', 'olena', 'hnat'].map(x => hero(x, x)), hero('z', 'lada', { base: 1, old57: true })); assert.equal(m.five().some(h => h.id === 'z'), false);
  m.count65(hs[5], { halls: 9 }); assert.equal(m.roadAt('lada').c, 0);
});
test('each step pays once, in its turn', () => {
  const [a] = fresh(hero('a')); assert.equal(m.claim65(a), null); m.count65(a, { halls: 20 }); assert.deepEqual(m.claim65(a), { gold: 340 }); assert.equal(S.gold, 340); assert.equal(m.claim65(a), null);
  a.guard = 2; assert.ok(m.deedReady(a)); m.claim65(a); assert.equal(S.dust, 90); m.count65(a, { guards: 3 }); m.claim65(a); assert.equal(S.gearCh, 1); assert.ok(m.landWaits('bor')); assert.equal(m.claim65(a), null);
  S.heroes = [hero('b')]; delete S.five; assert.ok(m.landWaits('bor'), 'another of the same name goes on');
});
test('a level that was reached before counts at once', () => { const [a] = fresh(hero('a', 'ivo', { lvl: 9 })); S.roads65.ivo = { s: 1, c: 0 }; assert.ok(m.deedReady(a)); });
test('a land asks for gold and Minisol together, and gives power and gold for good', () => {
  fresh(hero('a')); S.roads65.bor = { s: 3, c: 0 }; const c = m.joinCost(); S.gold = c.gold; S.glass = c.glass - 1; assert.equal(m.join65('bor'), false); assert.equal(S.gold, c.gold);
  S.glass = c.glass; assert.equal(m.join65('bor'), true); assert.deepEqual([S.gold, S.glass, m.landPower('bor'), m.landPower('wren')], [0, 0, m.LAND_POWER, 0]); assert.equal(m.landGold(), 1.01); assert.equal(m.join65('bor'), false);
  assert.ok(m.joinCost().gold > c.gold && m.joinCost().glass > c.glass);
});
test('a broken save keeps only what makes sense', async () => {
  const n = await load(2, { v: 3, heroes: [], items: [], roads65: { bor: { s: 99, c: -4 }, nobody: { s: 1, c: 1 }, wren: 'x', eos: { s: 1, c: 3 } } }); assert.deepEqual(n.S.roads65, { bor: { s: 4, c: 0 }, eos: { s: 1, c: 3 } });
});
test('the simulation has the prices of the game', () => {
  const sim = readFileSync(join(src, '../art-src/balance/sim.mjs'), 'utf8'), [, g0, g1, m0, m1, top] = sim.match(/JOIN = \{ gold: \[(\d+), (\d+)\], glass: \[(\d+), (\d+)\], top: (\d+)/).map(Number);
  for (const n of [0, 1, 5, 20]) assert.deepEqual(m.joinCost(n), { gold: g0 + g1 * n, glass: Math.min(top, m0 + m1 * n) });
});
