// v102: commanders with hours of their own, prizes of the week that wait in a letter, ready-made words, and strikes the server weighs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { CLAN_IDS, commanders, doneBy, habitOf, HABITS_FROM } from '../src/clan60.ts';

const root = join(import.meta.dirname, '..'), out = mkdtempSync(join(tmpdir(), 'rf-102-')); test.after(() => rmSync(out, { recursive: true, force: true }));
const pack = async (entry, name) => { const f = join(out, name); await build({ stdin: { contents: entry, resolveDir: root, loader: 'ts' }, outfile: f, bundle: true, format: 'esm', platform: 'neutral', loader: { '.css': 'empty' }, logLevel: 'error' }); return import(pathToFileURL(f).href); };
const H = await pack("export * from './src/clanhost'; export { WORDS102, WORDS_FOR } from './src/words102';", 'host.mjs');
const DAY = 864e5, MON = Date.UTC(2026, 11, 28), id = n => n.toString(16).padStart(16, '0'), five = p => ['kael', 'bor', 'nyx', 'wren', 'danka'].map((hid, i) => ({ hid, cls: ['warden', 'smith', 'oracle', 'hunter', 'hunter'][i], power: p, guard: 1 }));
const game = () => { const w = { t: MON + 0.4 * DAY, store: { clans: {}, at: {} } }; let s = 1; w.h = H.host(w.store, { now: () => w.t, random: () => (s = s * 16807 % 2147483647) / 2147483647, changed() {} }); w.ask = (op, g, b = {}) => w.h.ask(op, g, b); return w; };

test('a commander of the game has a day off and hours, and brings as much as before', () => {
  for (const c of CLAN_IDS) { const h = [0, 1, 2, 3, 4, 5, 6, 7].map(i => habitOf(c, i)); assert.equal(new Set(h.map(x => x.hour)).size, 3); assert.equal(new Set(h.map(x => x.rest)).size, 7, 'somebody rests on every day');
    let busy = 0, rest = 0, early = 0; for (let w = 0; w < 30; w++) { const week = new Date(MON + w * 7 * DAY).toISOString().slice(0, 10); for (const k of commanders(c, week)) { const at = habitOf(c, k.i); for (let d = 0; d < 4; d++) { const n = doneBy(c, week, k, d + 0.999).today; if (d === at.rest) rest += n; else busy += n / 3; if (at.hour === 2) early += doneBy(c, week, k, d + 0.66).today; } } }
    assert.equal(early, 0, 'who comes in the evening is not here in the morning'); assert.ok(rest < busy / 3); }
  const sum = from => { let a = 0; for (const c of CLAN_IDS) for (let w = 0; w < 40; w++) { const week = new Date(from + w * 7 * DAY).toISOString().slice(0, 10); for (const k of commanders(c, week)) a += doneBy(c, week, k, 7).inf; } return a; };
  const now = sum(MON), was = sum(MON - 60 * 7 * DAY); assert.ok(HABITS_FROM === '2026-12-28' && Math.abs(now / was - 1) < 0.05, `${now} against ${was}`);
});
test('the server believes a strike as far as its time allows', () => { const w = game(); w.ask('found', 'a', { kind: 'anvil', name: [0, 0], five: five(100) }); const m = () => Object.values(w.store.clans)[0].m.a;
  w.ask('begin', 'a', { id: id(1) }); w.t += 3000; w.ask('hit', 'a', { id: id(1), share: 2, fell: true }); assert.ok(m().dmg <= 0.51, 'three seconds are not a full strike');
  w.ask('begin', 'a', { id: id(2) }); w.t += 30e3; const v = w.ask('hit', 'a', { id: id(2), share: 1.2 }); assert.ok(Math.abs(m().dmg - 1.7) < 0.01); const me = v.list.find(x => x.who === v.me.who); assert.equal(me.hits, 2); assert.equal(me.gave, false); assert.ok(v.list.every(x => Number.isInteger(x.hits)));
});
test('the boss does not fall for a word: the blow has to bring what was missing', () => { const w = game(), code = w.ask('found', 'a', { kind: 'anvil', name: [0, 0], five: five(100) }).code, c = w.store.clans[code]; w.t = MON + 3.97 * DAY; const v = w.ask('view', 'a'); c.m.a.dmg += v.size * (1 - v.worn) - 1.5;
  w.ask('begin', 'a', { id: id(1) }); w.t += 30e3; assert.ok(w.ask('hit', 'a', { id: id(1), share: 0.2, fell: true }).worn < 1); w.ask('begin', 'a', { id: id(2) }); w.t += 30e3; assert.equal(w.ask('hit', 'a', { id: id(2), share: 1.35, fell: true }).worn, 1);
});
test('words come from the list only, not too often, and fade', () => { const w = game(), code = w.ask('found', 'a', { kind: 'lamp', name: [0, 0], five: five(100) }).code; w.ask('join', 'b', { code, name: [1, 1], five: five(80) });
  for (const n of [-1, 1.5, H.WORDS102.length, 'x', undefined, null, '<b>']) assert.throws(() => w.ask('say', 'a', { n }), e => e.code === 'bad', String(n));
  w.ask('say', 'a', { n: 2 }); assert.throws(() => w.ask('say', 'a', { n: 3 }), e => e.code === 'wait'); let v = w.ask('view', 'b'); assert.deepEqual(v.words.map(x => x.n), [2], 'one in ten seconds'); assert.equal(v.words[0].who, 'u1');
  w.t += 11e3; w.ask('say', 'a', { n: 3 }); w.ask('say', 'b', { n: 6 }); v = w.ask('view', 'b'); assert.deepEqual(v.words.map(x => x.n), [3, 6], 'only the last word of each');
  for (let i = 0; i < 18; i++) { w.t += 11e3; w.ask('say', 'a', { n: 0 }); } w.t += 11e3; assert.throws(() => w.ask('say', 'a', { n: 0 }), e => e.code === 'much'); w.t += H.WORDS_FOR; assert.deepEqual(w.ask('view', 'b').words, []);
  w.ask('say', 'a', { n: 0 }); w.ask('leave', 'a'); assert.deepEqual(w.ask('view', 'b').words, [], 'who leaves takes the word along');
});
test('last week’s prizes wait once, whatever the save says', async () => {
  const P = await pack("export * from './src/post102'; export { setCtx } from './src/econ';", 'post.mjs'); const S = {}; P.setCtx({ S: () => S });
  P.owe102('2026-12-21', 'anvil', [50, 25]); P.owe102('2026-12-21', 'anvil', [50, 75]); P.owe102('2026-12-28', 'lamp', []); assert.deepEqual(P.owed102(), [{ week: '2026-12-21', id: 'anvil', steps: [25, 50, 75] }]); assert.deepEqual(P.takeOwed().map(s => s.at), [25, 50, 75]); assert.deepEqual(P.takeOwed(), []);
  for (const bad of ['x', 5, [null, 1, { week: 1 }, { week: 'a', id: '__proto__', steps: [25] }, { week: 'a', id: 'anvil', steps: [26, 'x'] }]]) { S.post102 = bad; assert.deepEqual(P.owed102(), []); }
});
