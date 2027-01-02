// v62: a key made of ten shards, a week that holds twelve, tired Marshals, bought rest, and the keys of an old save.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { build } from 'esbuild';

const src = join(import.meta.dirname, '../src'), kept = new Map(), any = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? [][Symbol.iterator] : any(), apply: () => any(), construct: () => any(), set: () => true });
const stub = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
stub('localStorage', { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) });
for (const k of ['document', 'matchMedia', 'Audio', 'Image', 'MutationObserver', 'IntersectionObserver', 'ResizeObserver', 'screen', 'history', 'sessionStorage']) stub(k, any());
stub('window', globalThis); stub('location', { hostname: 'localhost', search: '', hash: '', href: 'http://localhost/', pathname: '/' });
for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent', 'requestAnimationFrame', 'scrollTo']) stub(k, () => 0);
const names = { state: '*', keys62: '*', rest62: '*', five59: '{ five, place, guardCost, guardMs, guardBack, PLACE_AT }', data: '{ bGold, bDust, bOre }', econ55: '{ emberCost }', rooms: '{ NEED }', skills: '{ TIER_POW, RAISE_COST }', flames: '{ FIRE }', calling: '{ seatsFree, replaces, tooMany, nextSeat, chestsNow }', ctx: '{ G }' };
stub('__noFiles', () => ({}));
const js = (await build({ stdin: { contents: Object.entries(names).map(([f, w]) => `export ${w} from './${f}';`).join('\n'), resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', write: false, plugins: [{ name: 'none', setup(b) { b.onResolve({ filter: /^(virtual:|three|@solana|bs58)/ }, a => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'module.exports = new Proxy({}, { get: () => class {} })' })); } }], loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}', 'import.meta.glob': '__noFiles' }, logLevel: 'error' })).outputFiles[0].text;
const load = async (n, save) => { kept.clear(); if (save) kept.set('riftforge-state-v3', JSON.stringify(save)); return import(`data:text/javascript;base64,${Buffer.from(js + `\n//${n}`).toString('base64')}`); };
const m = await load(1), { S, G } = m;
const day = n => m.localDay(new Date(new Date().setHours(12, 0, 0, 0)).getTime() + n * 864e5);
Object.assign(G, { S, heroPower: h => h.base, listed: () => false, save() {}, bl: () => 10, level: () => 6, toast() {}, seeded: () => Math.random });
const hero = (id, base, more = {}) => ({ id, cls: 'smith', hid: 'bor', name: id, rarity: 0, base, ...more });
const empty = () => { S.shards = { n: 0, week: m.weekOf?.() ?? '', got: 0 }; S.bkeys = 0; S.dust = 0; S.talents = {}; };

test('ten shards make a key, twelve a week, five more wait, and the rest is dust', () => {
  empty(); let g = m.giveShards(9); assert.deepEqual([g.shards, g.keys, m.keysHeld(), m.shards()], [9, 0, 0, 9]);
  g = m.giveShards(1); assert.deepEqual([g.keys, m.keysHeld(), m.shards()], [1, 1, 0]);
  g = m.giveShards(10); assert.deepEqual([g.shards, g.wait, m.shardsWait(), m.shards()], [7, 5, 5, 2]); assert.equal(g.dust, 3 * m.SHARD_DUST); assert.equal(S.dust, 45); assert.equal(m.weekLeft(), 0);
});
test('the shards that waited come first in the new week and count in it', () => {
  empty(); m.giveShards(15); assert.deepEqual([m.shards(), m.shardsWait()], [2, 3]); S.shards.week = '2020-01-06'; assert.deepEqual([m.shards(), m.shardsWait(), m.weekLeft()], [5, 0, m.WEEK_SHARDS - 3]);
  empty(); S.bkeys = 2; S.shards.n = 8; S.shards.wait = 4; S.shards.week = '2020-01-06'; assert.deepEqual([m.shards(), m.shardsWait()], [9, 3], 'what has no room waits on'); m.spendKey(); assert.deepEqual([m.keysHeld(), m.shards(), m.shardsWait()], [2, 2, 0], 'a spent key makes room for them');
});
test('a base holds two keys and nine shards, and a spent key lets the waiting shards join', () => {
  empty(); S.bkeys = 2; S.shards.n = 9; const g = m.giveShards(1); assert.equal(g.shards, 0); assert.equal(g.dust, m.SHARD_DUST); assert.equal(m.weekLeft(), m.WEEK_SHARDS);
  S.shards.n = 14; m.spendKey(); assert.deepEqual([m.keysHeld(), m.shards()], [2, 4]);
});
test('keys of an old save become shards once, and nothing is lost', async () => {
  for (const [old, keys, n, dust] of [[3, 0, 3, 0], [25, 2, 5, 0], [142, 2, 9, 113 * 15]]) {
    const x = await load(`old${old}`, { ...JSON.parse(JSON.stringify(S)), bkeys: old, shards: undefined, dust: 0, flags: {} }); assert.deepEqual([x.keysHeld(), x.shards(), x.S.dust ?? 0], [keys, n, dust]); assert.ok(x.S.flags.k62);
  }
});
test('a Marshal pays full for one long run or two short ones, half for as much again, then a tenth; another is still fresh', () => {
  S.bld = { keep: 10 }; delete S.five; delete S.off5; S.heroes = [hero('a', 50), hero('b', 40)]; const [a, b] = S.heroes; const pays = Array.from({ length: 6 }, () => { const p = m.payOf(a); m.countRun(a); return p; });
  assert.deepEqual(pays, [1, 1, .5, .5, .1, .1]); assert.equal(m.payOf(b), 1); assert.equal(m.freshest().id, 'b'); assert.equal(m.squadFull(), 1); { const c = hero('c', 9); S.heroes.push(c); delete S.full62; const long = Array.from({ length: 3 }, () => { const p = m.payOf(c); m.countRun(c, true); return p; }); assert.ok(long[0] >= .5 && long[2] === .1); S.heroes.pop(); }
  a.tired.d = day(1); assert.equal(m.payOf(a), .1); a.tired.d = day(-1); assert.equal(m.payOf(a), 1); a.tired = 'junk'; assert.equal(m.payOf(a), 1); m.countRun(a); assert.equal(m.ran(a), 1);
});
test('someone outside the squad starts at half, a hired blade does not', () => {
  S.heroes = Array.from({ length: 7 }, (_, i) => hero(`h${i}`, 10 + i)); delete S.five; delete S.off5; m.five(); assert.equal(m.payOf(S.heroes[0]), .5); assert.equal(m.canRest(S.heroes[0]), false);
  S.heroes[0].hire = { until: Date.now() + 1e6 }; assert.equal(m.payOf(S.heroes[0]), 1);
});
test('rest costs dust, twice a day, the second one double, and only for the tired', () => {
  S.heroes = [hero('a', 50)]; delete S.five; delete S.off5; const [a] = S.heroes; delete S.rests; S.dust = 99; assert.equal(m.restCost(), 100); assert.equal(m.rest(a), false); m.countRun(a); assert.equal(m.rest(a), false); assert.equal(S.dust, 99);
  S.dust = 300; assert.equal(m.rest(a), true); assert.equal(S.dust, 200); assert.equal(m.payOf(a), 1); m.countRun(a); assert.equal(m.restCost(), 200); assert.equal(m.rest(a), true); m.countRun(a); S.dust = 1e6; assert.equal(m.rest(a), false); assert.equal(m.restsLeft(), 0);
});
test('a full squad may call from three places on, and one too many shuts the chest', () => {
  S.pool = [9, 9, 9, 9, 9]; S.hchest = 1; delete S.call; S.bld = { keep: 1 }; S.heroes = [hero('a', 1), hero('b', 1)]; assert.equal(m.seatsFree(), 0); assert.equal(m.replaces(), false); assert.equal(m.chestsNow(), 0); assert.equal(m.nextSeat(), 3);
  S.bld.keep = 3; assert.equal(m.seatsFree(), 1); S.heroes.push(hero('c', 1)); assert.equal(m.replaces(), true); assert.equal(m.chestsNow(), 1);
  S.heroes.push(hero('d', 1)); assert.equal(m.tooMany(), true); assert.equal(m.chestsNow(), 0); assert.equal(m.five().length, 3);
});
test('changing the squad brings no more full runs in a day, a rest does', () => {
  S.bld = { keep: 10 }; delete S.five; delete S.off5; delete S.rests; delete S.full62; S.heroes = Array.from({ length: 7 }, (_, i) => hero(`h${i}`, 90 - i, { old57: true })); S.dust = 1e6; const l = m.five();
  for (const h of l) { m.countRun(h); m.countRun(h); } assert.equal(m.squadFull(), 0); assert.ok(m.place('h5', 0)); assert.equal(m.payOf(S.heroes[5]), .5); assert.equal(m.squadFull(), 0);
  assert.equal(m.rest(l[1]), true); assert.equal(m.payOf(l[1]), 1); assert.equal(m.squadFull(), 1);
});
test('a prize won once stays outside the week, and a full week shuts the arena shop', () => {
  empty(); m.giveShards(12); assert.equal(m.shardFits(), false); const g = m.giveShards(3, true); assert.equal(g.shards, 3); assert.equal(g.dust, 0); assert.equal(m.shards(), 5); assert.equal(m.weekLeft(), 0);
});
test('barracks of an old save give back what they cost then, and no training lasts longer than its level', async () => {
  const x = await load('men', { ...JSON.parse(JSON.stringify(S)), flags: { k62: true }, heroes: [hero('a', 9, { guard: 4, drill: { ends: Date.now() + 1e12, ms: 1 } })] }), h = x.S.heroes[0];
  assert.equal(h.guard59, 4); assert.ok(h.drill.ends <= Date.now() + x.guardMs(5)); assert.equal(x.guardBack({ guard: 4, guard59: 4 }).dust, 4 * (1 + 2 + 3 + 4)); assert.ok(x.guardBack({ guard: 4 }).dust > 100);
});
test('the prices in the game are the prices in the simulation', async () => {
  const { readFileSync } = await import('node:fs'), sim = readFileSync(join(src, '../art-src/balance/sim.mjs'), 'utf8'), arr = (n, all = sim) => { const i = all.search(new RegExp(`\\b${n} = \\[`)), from = all.indexOf('[', i); let d = 0, j = from; do { d += all[j] === '[' ? 1 : all[j] === ']' ? -1 : 0; j++; } while (d); return JSON.parse(all.slice(from, j).replace(/(^|[^\d])\./g, '$10.')); };
  const men = arr('MEN_ORE'); for (let l = 1; l <= 10; l++) { const c = m.guardCost(l); assert.deepEqual([c.gold, c.dust, c.ore], [40 * l * l, 20 * l + 8 * l * l, men[l - 1]]); assert.equal(m.guardMs(l), arr('MEN_MIN')[l - 1] * 6e4); }
  const gold = arr('KEEP_GOLD'), ore = arr('KEEP_ORE'); for (let l = 6; l <= 10; l++) { assert.equal(m.bGold('keep', l), gold[l - 6]); assert.deepEqual(m.bOre(l, 'keep'), ore[l - 6]); assert.equal(m.bDust('keep', l), 60 * l); }
  const [o0, o1] = arr('EMBER_ORE'), ed = +sim.match(/EMBER_DUST = (\d+)/)[1]; for (const n of [0, 5, 20]) { const c = m.emberCost(n); assert.equal(c.ore, o0 + o1 * n); assert.ok(Math.abs(c.dust - c.gold / ed) <= 10); }
  assert.deepEqual(arr('NEED', sim.replace(/, \.\.\.\(V49 \? \[\] : \[(.*?)\]\)/, ', $1')), m.NEED); assert.deepEqual(arr('TIER_POW'), m.TIER_POW); assert.deepEqual(arr('FIRE'), m.FIRE); assert.deepEqual(m.RAISE_COST.map(r => [r.gold, r.dust]), arr('RAISE', sim.replace(/RAISE = OLD \?.*?: /, 'RAISE = ')));
  assert.equal(m.WEEK_SHARDS, +sim.match(/WEEK_SHARDS = (\d+)/)[1]); assert.equal(m.SHARD_DUST, +sim.match(/OVER_DUST = (\d+)/)[1]); assert.deepEqual(m.PLACE_AT, arr('SEATS', sim.replace('SEATS = V62 ? ', 'SEATS = ')));
});
