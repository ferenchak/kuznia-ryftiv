// v111: the goal of the week, hearts, guests, the Bastion, and the squads of real bases in the arena.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { ENOUGH, openBoard } from '../board106.mjs';

const root = join(import.meta.dirname, '..'), out = mkdtempSync(join(tmpdir(), 'rf-111-')); test.after(() => rmSync(out, { recursive: true, force: true }));
const load = async f => { const file = join(out, `${f}.mjs`); await build({ entryPoints: [join(root, `src/${f}.ts`)], outfile: file, bundle: true, format: 'esm', platform: 'neutral', loader: { '.css': 'empty' }, logLevel: 'error' }); return import(pathToFileURL(file).href); };
const H = await load('clanhost'), R = await load('guild66'), C = await load('clan60');
const MON = Date.UTC(2026, 11, 21), DAY = 864e5, id = n => n.toString(16).padStart(16, '0'), five = p => ['kael', 'bor', 'nyx'].map((hid, i) => ({ hid, cls: ['warden', 'smith', 'oracle'][i], power: p, guard: 1 }));
const game = () => { const w = { t: MON + 0.4 * DAY, store: { clans: {}, at: {} } }; let s = 1; w.h = H.host(w.store, { now: () => w.t, random: () => (s = s * 16807 % 2147483647) / 2147483647, changed() {} }); w.ask = (op, g, b = {}) => w.h.ask(op, g, b); return w; };
const two = () => { const w = game(), code = w.ask('found', 'a', { kind: 'anvil', name: [0, 0], five: five(100) }).code; w.ask('join', 'b', { code, name: [1, 1], five: five(90) }); return w; };
const refuses = (f, code) => assert.throws(f, e => e.code === code);

test('only the chief sets the goal, on the first two days, and it cannot be paid twice', () => { const w = two(), c = Object.values(w.store.clans)[0]; w.t += 7 * DAY; let v = w.ask('view', 'a'); w.ask('view', 'b');
  const chief = v.chief === v.me.who ? 'a' : w.ask('view', 'b').chief === w.ask('view', 'b').me.who ? 'b' : ''; c.chief = chief ? c.chief : v.me.who; const boss = chief || 'a', other = boss === 'a' ? 'b' : 'a';
  refuses(() => w.ask('goal', other, { goal: 'gifts' }), 'chief'); refuses(() => w.ask('goal', boss, { goal: '__proto__' }), 'bad'); for (const g of C.GOAL_IDS) { v = w.ask('goal', boss, { goal: g }); assert.equal(v.goal.id, g); assert.ok(v.goal.of > v.goal.n); }
  w.t += 2 * DAY; refuses(() => w.ask('goal', boss, { goal: 'runs' }), 'late');
  const m = Object.values(c.m).find(x => `u${x.u}` === c.chief); w.t += DAY; c.goal = 'gifts'; m.wk = { ...m.wk, gifts: 9999 }; w.ask('gift', boss); w.ask('view', boss); const paid = w.ask('view', boss).me.won.filter(x => x.endsWith(`:${C.GOAL_AT}`)); assert.equal(paid.length, 1);
  assert.ok(!w.ask('view', other).me.won.some(x => x.endsWith(`:${C.GOAL_AT}`)), 'who did nothing for it is not paid'); });
test('a heart can be given to another and taken back, never to oneself', () => { const w = two(); w.ask('say', 'a', { n: 0 }); const see = g => w.ask('view', g).words.at(-1), x = see('b'); assert.equal(x.r ?? 0, 0);
  w.ask('heart', 'b', { who: x.who, t: x.t }); assert.equal(see('a').r, 1); assert.ok(see('b').my); w.ask('heart', 'a', { who: x.who, t: x.t }); assert.equal(see('a').r, 1); w.ask('heart', 'b', { who: x.who, t: x.t }); assert.equal(see('a').r ?? 0, 0); });
test('a base is shown only while its owner lets it, and only cleaned numbers leave the server', () => { const w = two(), who = w.ask('view', 'a').me.who; refuses(() => w.ask('visit', 'b', { who }), 'shut');
  w.ask('view', 'a', { base: { b: { keep: 4, forge: 1e9, evil: 3, __proto__: 5 }, floor: 7, heroes: 12, gold: 5 } }); const v = w.ask('visit', 'b', { who }); assert.equal(v.base.b.keep, 4); assert.ok(!('evil' in v.base.b)); assert.ok((v.base.b.forge ?? 0) < 100); assert.ok(!('gold' in v.base)); assert.ok(!JSON.stringify(v).includes('"a"'));
  assert.ok(w.ask('view', 'b').list.find(x => x.who === who).open); w.ask('view', 'a', { base: null }); refuses(() => w.ask('visit', 'b', { who }), 'shut'); });
test('the Bastion climbs floor by floor and stops at the fifth', () => { assert.deepEqual(R.bastionOf(0), { lv: 0, from: 0, to: R.BASTION[0] }); assert.equal(R.bastionOf(R.BASTION[0]).lv, 1); assert.equal(R.bastionOf(R.BASTION[0] - 1).lv, 0); const top = R.bastionOf(1e9); assert.equal(top.lv, 5); assert.equal(top.to, undefined); });
test('real squads: none while few play, near in power, never the asker, never a code', async () => {
  const ids = ['kael', 'bor', 'nyx', 'wren', 'danka'], T = MON, all = Array.from({ length: 30 }, (_, i) => [i.toString(16).padStart(4, '0') + 'ab'.repeat(6), { five: Object.fromEntries(ids.map((h, k) => [h, 40 + i * 4 + k])), at: T, first: T - 90 * DAY }]);
  const board = n => openBoard({ each: async f => all.slice(0, n).forEach(([g, x]) => f(g, x)), now: () => T }), power = i => 5 * (40 + i * 4) + 10;
  assert.deepEqual(await board(ENOUGH - 1).near(power(5), ''), []); assert.deepEqual(await board(30).near(NaN, ''), []);
  const l = await board(30).near(power(15), all[15][0]); assert.ok(l.length > 3 && l.length <= 12); for (const q of l) { assert.deepEqual(Object.keys(q).sort(), ['l', 'name']); assert.equal(q.l.length, 5); const s = q.l.reduce((a, x) => a + x[1], 0); assert.ok(Math.abs(Math.log(s / power(15))) < .25); assert.notEqual(s, power(15)); }
  assert.ok(!JSON.stringify(l).includes('abab')); });
