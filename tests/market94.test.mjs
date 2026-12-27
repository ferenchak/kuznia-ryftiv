// v94: the Market's goods. What a trader lays out, what it costs, and that neither side of the counter makes gold out of nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { build } from 'esbuild';

const src = join(import.meta.dirname, '../src');
const stubs = { five59: 'export const five = () => globalThis.__m.five;', econ: 'export const cx = () => globalThis.__m.cx;', upgrades: 'export const itemPower = i => i.power + Math.max(i.plus ?? 0, Math.round(i.power * 0.08 * (i.plus ?? 0)));', ctx: 'export const G = globalThis.__m.G;' };
const S = { gold: 1e9, items: [], mats: {}, heroes: [] }, hero = (id, gear = {}) => ({ id, cls: 'smith', hid: 'bor', name: id, rarity: 0, base: 1, gear });
let depth = 1, n = 0, day = '2026-12-26';
const seeded = seed => { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 2 ** 32; }; };
globalThis.__m = { five: S.heroes, cx: { holdState: () => ({ depth }), oreHave: (el, r) => S.mats[`${el}:${r}`] ?? 0, addMat: (el, r, k) => { S.mats[`${el}:${r}`] = (S.mats[`${el}:${r}`] ?? 0) + k; } },
  G: { S, seeded, dayKey: () => day, save() {}, uidGen: () => `u${++n}`, itemValue: i => Math.round(i.power * (1 + i.rarity) * 2), gearHero: () => S.heroes[0], worn: id => S.heroes.some(h => Object.values(h.gear).includes(id)), listed: () => false } };
const js = (await build({ entryPoints: [join(src, 'shop94.ts')], bundle: true, format: 'esm', write: false, plugins: [{ name: 's', setup(b) { b.onResolve({ filter: /^\.\/(five59|econ|upgrades|ctx)$/ }, a => ({ path: a.path.slice(2), namespace: 's' })); b.onLoad({ filter: /.*/, namespace: 's' }, a => ({ contents: stubs[a.path] })); } }] })).outputFiles[0].text;
const m = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
const fresh = (power, d) => { depth = d; delete S.shop94; S.items.length = 0; S.heroes.length = 0; for (let i = 0; i < 5; i++) { const gear = {}; for (const s of m.SLOTS94) { const id = `w${i}${s}`; S.items.push({ id, slot: s, rarity: 1, power: power + i, name: 'x', props: [], quality: 50, icon: 0 }); gear[s] = id; } S.heroes.push(hero(`h${i}`, gear)); } };

test('every piece helps one of the five, or is the best the Market can carry', () => {
  for (const d of [1, 5, 12, 25]) for (const p of [0, 6, 15, 30, 60, 120]) for (let k = 1; k < 8; k++) {
    fresh(p, d); day = `2026-11-0${k}`; for (const g of m.goods()) {
      assert.ok(g.item.rarity <= (d >= 12 ? 2 : d >= 7 ? 1 : 0), `${g.item.rarity} on floor ${d}`); assert.ok(g.item.power <= Math.max(16 + 4 * d, 24), `${g.item.power} on floor ${d}`);
      if (g.item.slot !== 'tool' && p + 5 < 20 && p + 6 < (16 + 4 * d) * 0.8) assert.ok(m.bestUse(g.item), `${g.item.name} ${g.item.power} against ${p}`);
    }
  }
});
test('nothing bought can be sold back at a gain, and gold short buys nothing', () => {
  for (const d of [1, 12, 30]) for (const p of [5, 40, 90]) { fresh(p, d); for (const g of m.goods()) assert.ok(g.price > 1.1 * 0.95 * m0(g.item), `${g.price} for ${m0(g.item)}`); }
  fresh(10, 5); const g = m.goods()[0]; S.gold = g.price - 1; assert.equal(m.takeGood(g.id), null); S.gold = g.price; const it = m.takeGood(g.id); assert.equal(it.power, g.item.power); assert.equal(S.gold, 0); assert.equal(m.takeGood(g.id), null); assert.ok(!m.goods().some(x => x.id === g.id)); S.gold = 1e9;
});
const m0 = i => Math.round(i.power * (1 + i.rarity) * 2);
test('what lies on the stall holds still while you change clothes, and a damaged save lays out new goods', () => {
  fresh(10, 5); const a = JSON.stringify(m.goods()); S.items[0].power = 80; assert.equal(JSON.stringify(m.goods()), a);
  S.shop94 = { day, w: 'x', deals: 5 }; assert.equal(m.goods().length, 10); assert.equal(m.shop().ore.length, 3);
  for (const bad of [s => { s.deals = [null]; }, s => { delete s.deals[0].price; }, s => { s.gear[0].price = 1; }, s => { s.gear[0].item.power = 9999; }, s => { s.ore[0].n = 500; }, s => { s.ore[0].el = 'gold'; }]) { bad(m.shop()); assert.equal(m.goods().length, 10); assert.ok(m.goods().every(g => g.price > 1 && g.item.power < 200)); assert.ok(m.shop().ore.every(o => o.n <= 5)); }
});
test('ore arrives once, and a spare piece somebody needs is never called spare', () => {
  fresh(10, 12); const o = m.shop().ore[2]; assert.equal(o.r, 2); m.takeOre(o.id); assert.equal(S.mats[`${o.el}:2`], o.n); assert.equal(m.takeOre(o.id), null);
  S.items.push({ id: 'good', slot: 'weapon', rarity: 0, power: 50 }, { id: 'bad', slot: 'weapon', rarity: 0, power: 3 }); assert.deepEqual(m.spare(() => []).map(i => i.id), ['bad']); assert.deepEqual(m.spare(() => [1, 2]), []);
});
test('the simulation gives the leader the gear the Forge and the Market really give', async () => {
  const { readFileSync } = await import('node:fs'), sim = readFileSync(join(src, '../art-src/balance/sim.mjs'), 'utf8'), main = readFileSync(join(src, 'main.ts'), 'utf8'), num = k => +sim.match(new RegExp(`${k} = ([\\d.]+)`))[1];
  const { RECIPES } = await import(`data:text/javascript;base64,${Buffer.from((await build({ entryPoints: [join(src, 'data.ts')], bundle: true, format: 'esm', write: false })).outputFiles[0].text).toString('base64')}`);
  const best = m.SLOTS94.map(s => Math.max(...RECIPES.filter(r => r.slot === s).map(r => r.base))), mid = best.reduce((a, b) => a + b) / 4;
  assert.ok(Math.abs(num('FORGE_BASE') / mid - 1) < 0.1, `the best recipes have a base of ${mid}`); assert.ok(num('FORGE_Q') >= 70 && num('FORGE_Q') <= 90);
  assert.ok(main.includes('madePower(rec.base, rarity, quality)') && sim.includes('(.5 * (FORGE_BASE - 10) / 24 + FORGE_Q / 200)'));
  assert.ok(sim.includes('MARKET_CAP = d => 16 + 4 * d') && readFileSync(join(src, 'gearpower.ts'), 'utf8').includes('marketTop = (depth: number) => 16 + 4 * depth'));
});
test('v109: a wished piece comes when a stall can carry it, three at most, and says so once', () => {
  S.flags = {}; let plain = 0, asked = 0; const key = 'ether+iron+iron', has = () => m.goods().some(g => g.item.name === 'Rune Hammer');
  const keys = [...new Set(['ash+iron', 'crystal+iron', 'crystal+ether', key])]; for (let k = 0; k < 20; k++) { day = `2027-01-${10 + k}`; delete S.wish; fresh(14, 10); plain += +has(); S.wish = [key]; fresh(14, 10); asked += +has(); }
  assert.ok(asked > plain * 2 && asked >= 15, `${asked} of 20 with the wish, ${plain} without`);
  S.wish = []; assert.ok(keys.slice(0, 3).every(k => m.wish(k))); assert.equal(m.wish(key), false); assert.ok(m.wish(keys[0])); assert.deepEqual(m.wishes(), keys.slice(1, 3)); S.wish = 'broken'; assert.deepEqual(m.wishes(), []);
  S.wish = [key]; day = '2027-02-01'; for (let k = 1; !has() && k < 20; k++) { day = `2027-02-${10 + k}`; fresh(14, 10); } assert.ok(m.wishWaits()); m.wishSeen(); assert.equal(m.wishWaits(), false); delete S.wish; S.flags = {};
});
