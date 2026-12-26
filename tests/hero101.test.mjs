// v101: the hero's card: stones for every fifth level, the story opened by deeds, a figure for every skill, and what a burned hero gave.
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
const js = (await build({ stdin: { contents: `export * from './state'; export { G } from './ctx'; export { HEROES } from './data'; export { partHTML, stonesHTML, PART_AT } from './card101'; export { toAsh, FIRE } from './flames'; export { superEvery, figureOf, skillLadder } from './skillview'; export { SKILLS, openSkills } from './skills';`, resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', write: false, define: { 'import.meta.glob': '__noFiles', 'import.meta.env': '{}' }, loader: { '.css': 'empty' },
  plugins: [{ name: 'none', setup(b) { b.onResolve({ filter: /^(virtual:|three|@solana|bs58)/ }, a => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'module.exports = new Proxy({}, { get: () => class {} })' })); } }] })).outputFiles[0].text;
const load = async (n, save) => { kept.clear(); if (save) kept.set('riftforge-state-v3', JSON.stringify(save)); return import(`data:text/javascript;base64,${Buffer.from(js + `\n//${n}`).toString('base64')}`); };
const hero = (id, rarity, more = {}) => ({ id, cls: 'smith', hid: 'bor', name: id, rarity, base: 10, since: 1, ...more });

const ready = m => Object.assign(m.G, { S: m.S, svg: () => '', ICON: {}, img: () => '', bl: () => 5, onExped: () => false, lvlCost: () => ({ gold: 100, dust: 10 }), kit: () => ({}), save() {} });

test('one stone is lit for every fifth level, six at the most', async () => {
  const m = await load(1); ready(m); const lit = lvl => (m.stonesHTML(hero('a', 0, { lvl })).match(/class="on"/g) ?? []).length;
  assert.deepEqual([undefined, 1, 4, 5, 9, 10, 29, 30, 60].map(lit), [0, 0, 0, 1, 1, 2, 5, 6, 6]);
});
test('a part of the story opens at its deed and not before', async () => {
  const m = await load(2); ready(m); const part = deed => m.partHTML(hero('a', 0, { deed }), 'An old friend', 'guards', 'BODY'), n = m.PART_AT.guards;
  assert.ok(part(undefined).includes(`0 / ${n}`)); assert.ok(part({ guards: n - 1 }).includes('p1-bar')); assert.equal(part({ guards: n }), 'BODY'); assert.equal(m.partHTML(hero('a', 0), 'x', 'rooms', ''), '');
});
test('every skill of every class has a figure, and higher rarity never makes the superpower slower', async () => {
  const m = await load(3); ready(m);
  for (const [hid, cls] of m.HEROES.map(h => [h.id, h.cls])) {
    const html = m.skillLadder(hero('a', 4, { hid, cls })), tiles = html.match(/<li/g) ?? []; assert.equal(tiles.length, 6, hid); assert.ok(!html.includes('<b></b>'), hid); assert.ok(!html.includes('undefined') && !html.includes('NaN'), hid);
    let last = Infinity; for (let r = 0; r < 5; r++) { const t = m.superEvery(hero('a', r, { hid, cls })); assert.ok(t >= 3 && t <= last, `${hid} ${r}`); last = t; }
  }
});
test('the book keeps what each burned hero gave, and an old page still opens', async () => {
  const m = await load(4); ready(m); m.S.heroes = [hero('a', 0), hero('b', 2, { fire: 3 }), hero('c', 1)]; const [a, b, c] = m.S.heroes; m.S.graves = [];
  m.toAsh([b, c], a, h => ({ gold: h.rarity * 100, dust: h.rarity * 7 })); const [x, y] = m.S.graves;
  assert.deepEqual([x.f, x.g, x.d], [m.FIRE[2] + 3, 200, 14]); assert.deepEqual([y.f, y.g, y.d], [m.FIRE[1], 100, 7]);
});
