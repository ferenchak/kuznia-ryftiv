// v100: the economy of gear. Rarity always means strength, a Legendary piece is always the best one, and the late sinks cost what the simulation says.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';

const src = join(import.meta.dirname, '../src'), text = f => readFileSync(join(src, f), 'utf8'), sim = readFileSync(join(src, '../art-src/balance/sim.mjs'), 'utf8');
const load = async f => import(`data:text/javascript;base64,${Buffer.from((await build({ entryPoints: [join(src, f)], bundle: true, format: 'esm', write: false })).outputFiles[0].text).toString('base64')}`);
const g = await load('gearpower.ts'), d = await load('data.ts'), step = await load('recipes100.ts');

test('the weakest piece of a rarity is stronger than the best of the one below', () => {
  const bases = d.RECIPES.map(r => r.base).concat(26);
  for (let r = 0; r < 3; r++) assert.ok(Math.min(...bases.map(b => g.madePower(b, r + 1, 0))) > Math.max(...bases.map(b => g.madePower(b, r, 100))), `rarity ${r + 1}`);
  for (const b of bases) for (let r = 0; r < 4; r++) { assert.ok(g.madePower(b, r, 90) > g.madePower(b, r, 40)); if (r < 3) assert.equal(g.rankOf(g.madePower(b, r, 80)), r); }
});
test('an old piece loses nothing, and three pieces always make a stronger one', () => {
  for (let r = 0; r < 4; r++) for (let p = 1; p < 180; p++) { const it = { rarity: r, power: p }; g.inBand(it); assert.ok(it.power >= p && it.rarity >= r && it.power >= g.BAND[it.rarity][0]); const again = { ...it }; assert.equal(g.inBand(again), false); assert.deepEqual(again, it);
    if (r < 3) { const m = g.mergedPower(it.power, it.rarity); if (it.rarity < 3) assert.ok(m > it.power && m >= g.BAND[Math.min(3, it.rarity + 1)][0]); } }
});
test('a Legendary piece stands above every Mythic one, and never gets weaker', () => {
  const items = [{ rarity: 3, power: 90 }, { rarity: 2, power: g.marketTop(30) }, { rarity: 1, power: 60 }]; g.lift(items); assert.equal(items[0].power, g.marketTop(30) + g.OVER); g.lift(items); assert.equal(items[0].power, g.marketTop(30) + g.OVER);
  items.splice(1, 1); g.lift(items); assert.equal(items[0].power, g.marketTop(30) + g.OVER); assert.ok(text('state.ts').includes('lift(S.items)'));
});
test('the Forge opens in steps, and a recipe somebody knows stays open', () => {
  const none = () => false; assert.deepEqual([0, 1, 2, 3, 4, 10].map(l => step.socketsOpen(l, none)), [2, 2, 3, 3, 4, 4]);
  const long = d.RECIPES.find(r => r.key.split('+').length === 4).key; assert.equal(step.socketsOpen(1, k => k === long), 4); assert.ok(sim.includes(`LEG_FORGE = ${step.LEGEND_AT}`));
  assert.ok(d.RECIPES.some(r => r.key.split('+').length === 2));
});
test('tempering costs the same here, in the simulation and on the server', async () => {
  const t = text('temper100.ts'), w = readFileSync(join(src, '../shared/worth.mjs'), 'utf8'); assert.ok(t.includes('HEAT_MAX = 10, HEAT_POW = 4') && t.includes('glass: 40 + 10 * next, gold: 400 * next'));
  assert.ok(sim.includes('HEAT = { max: 10, pow: 4, glass: n => 40 + 10 * n, gold: n => 400 * n }')); assert.ok(text('upgrades.ts').includes('+ 4 * (it.heat ?? 0)') && w.includes('+ 4 * int(it.heat, 10)') && w.includes('n => 400 * n'));
  for (const b of g.BAND) assert.ok(sim.includes(`[${b[0]}, ${b[1]}]`));
});
