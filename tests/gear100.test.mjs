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
test('v113: four ore of a rarity lean the draw and never decide it', () => {
  const kinds = step.KINDS, close = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} ${b}`);
  for (const x of step.shares([])) close(x, 0.25); const lean = step.shares(['iron', 'ash', 'iron', 'ash']); close(lean[0], 0.46); close(lean[1], 0.18);
  for (const e of Object.keys(d.ELEMENTS)) { const s = step.shares([e]); assert.equal(kinds[s.indexOf(Math.max(...s))], step.LEAN[e]); }
  for (const k of kinds) assert.equal(Object.values(step.LEAN).filter(x => x === k).length, 2);
  // every piece can come out of any set, and the dice land where the strip says
  const seen = {}, N = 200; for (let a = 0; a < N; a++) for (let b = 0; b < 30; b++) { const r = step.drawPiece(['iron', 'iron', 'ash', 'ash'], (a + .5) / N, (b + .5) / 30); seen[r.name] = (seen[r.name] ?? 0) + 1; }
  assert.equal(Object.keys(seen).length, d.RECIPES.length); const part = d.RECIPES.filter(r => r.slot === 'weapon').reduce((a, r) => a + seen[r.name], 0) / N / 30; close(part, 0.46);
  const scroll = d.RECIPES.filter(r => r.slot === 'weapon').at(-1); assert.equal(step.drawPiece(['iron', 'iron', 'iron', 'iron'], 0, 0, [scroll.key]).name, scroll.name);
});
test('v113: the hammer adds up to 20%, less where the prize is Legendary, and the simulation counts the same', () => {
  for (const r of [0, 1]) { assert.equal(step.hammer(r, 100), 0.2); assert.equal(step.chance(r, 0, false), 0.05); assert.equal(step.chance(r, 100, true), 0.3); assert.equal(step.hammer(r, 0), 0); }
  assert.equal(step.chance(2, 100, true), 0.08); assert.ok(sim.includes(`'${step.LUCK[2].map(x => String(x).replace('0.', '.')).join(',')}'`));
  assert.ok(sim.includes(`SET_AT = [${step.SET_AT.join(', ')}], PINCH = [${step.PINCH.join(', ')}]`)); assert.ok(sim.includes(`LEG_FORGE = ${step.LEGEND_AT}`));
});
test('tempering costs the same here, in the simulation and on the server', async () => {
  const t = text('temper100.ts'), w = readFileSync(join(src, '../shared/worth.mjs'), 'utf8'); assert.ok(t.includes('HEAT_MAX = 10, HEAT_POW = 4') && t.includes('glass: 40 + 10 * next, gold: 400 * next'));
  assert.ok(sim.includes('HEAT = { max: 10, pow: 4, glass: n => 40 + 10 * n, gold: n => 400 * n }')); assert.ok(text('upgrades.ts').includes('+ 4 * (it.heat ?? 0)') && w.includes('+ 4 * int(it.heat, 10)') && w.includes('n => 400 * n'));
  for (const b of g.BAND) assert.ok(sim.includes(`[${b[0]}, ${b[1]}]`));
});
