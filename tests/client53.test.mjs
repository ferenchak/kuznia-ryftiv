// The game's side of the record (src/ledger.ts, src/calling.ts, src/state.ts) against a real one, with lost answers, a new record and two tabs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { openLedger } from '../ledger.mjs';
import { hidOf } from '../shared/places.mjs';

const KEY = 'riftforge-state-v3', root = join(import.meta.dirname, '..'), out = mkdtempSync(join(tmpdir(), 'rf-c-')), file = join(out, 'game.mjs');
const box = new Map(), bus = new EventTarget(), every = globalThis.setInterval, real = globalThis.fetch, toasts = [];
globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => void box.set(k, String(v)), removeItem: k => void box.delete(k) };
globalThis.location = { search: '' }; globalThis.document = { hidden: true }; globalThis.setInterval = (...a) => every(...a).unref();
globalThis.addEventListener = bus.addEventListener.bind(bus); globalThis.removeEventListener = bus.removeEventListener.bind(bus); globalThis.dispatchEvent = e => bus.dispatchEvent(e);
const seeded = 'seeded: s => () => 0.5', none = { './gate106': 'export const firstWord = async () => false;', './ctx': `export const G = { ${seeded}, toast: x => globalThis.said(x), render() {} };`, './reveal53': 'export const strikeSeal = async () => 0;', './chronicle': 'export const note = () => {};', './analytics': 'export const track = () => {};' };
globalThis.said = x => toasts.push(x);
await build({ stdin: { contents: `export * as L from './src/ledger'; export * as C from './src/calling'; export * as T from './src/state';`, resolveDir: root }, bundle: true, format: 'esm', platform: 'browser', outfile: file, logLevel: 'error', define: { 'import.meta.env': '{}' },
  plugins: [{ name: 'none', setup(b) { b.onResolve({ filter: /^\.\/(ctx|reveal53|chronicle|analytics|gate106)$/ }, a => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, a => ({ contents: none[a.path], loader: 'js' })); } }] });
test.after(() => rmSync(out, { recursive: true, force: true }));
let nth = 0; const tab = () => import(`${pathToFileURL(file).href}?${nth++}`);
const settle = async (f, ms = 3000) => { for (const end = Date.now() + ms; Date.now() < end;) { if (f()) return; await new Promise(ok => setTimeout(ok, 15)); } assert.fail('it never happened'); };

/** A record on a port, and a fetch that can lose the answer to one kind of question after it was booked. */
const world = async t => {
  const dir = mkdtempSync(join(tmpdir(), 'rf-')), w = { l: openLedger({ dir, secrets: 200 }), lose: '' }, s = createServer((q, a) => w.l.handle(q, a)); await new Promise(ok => s.listen(0, '127.0.0.1', ok)); box.clear(); toasts.length = 0;
  globalThis.fetch = async (p, o) => { const r = await real(`http://127.0.0.1:${s.address().port}${p}`, o); if (w.lose && p.endsWith(w.lose)) { w.lose = ''; await r.arrayBuffer(); throw new TypeError('lost'); } return r; };
  w.fresh = () => { w.l.stop(); w.l = openLedger({ dir: join(dir, `n${nth}`), secrets: 200 }); };
  t.after(() => { globalThis.fetch = real; s.closeAllConnections(); s.close(); w.l.stop(); rmSync(dir, { recursive: true, force: true }); }); return w;
};
const begin = async () => { const g = await tab(); g.L.openRecord(); await settle(() => g.L.world()); await new Promise(ok => setTimeout(ok, 60)); return g; };

test('a lost claim answer: after a reload the same hero has the number, no second one appears', async t => {
  const w = await world(t); let g = await begin(); const two = g.T.S.heroes.filter(h => h.hid === 'bor'); two.push({ ...two[0], id: 'twin' }); g.T.S.heroes.push(two[1]); for (const h of two) h.old = { t: 0, n: 7 };
  w.lose = '/claim'; assert.equal((await g.L.claim(two[1])).code, 'offline'); w.lose = '/claim'; assert.equal((await g.L.claim(two[0])).code, 'offline'); const n = g.T.S.heroes.length, asked = { ...g.T.S.rec.claims };
  g = await begin(); await settle(() => g.T.S.heroes.every(h => !h.old || h.born)); assert.equal(g.T.S.heroes.length, n);
  for (const h of g.T.S.heroes.filter(h => h.hid === 'bor')) { const e = w.l.lines.map(q => JSON.parse(q)).find(q => q.nonce === asked[h.id]); assert.equal(h.born.n, e.n); assert.equal(hidOf(0, e.n), 'bor'); assert.ok(g.L.placeOf(h)); assert.match((await g.L.claim(h)).error, /no old number/); }
});
test('another record in its place, or a call it never knew: the paid chest opens again for free', async t => {
  const w = await world(t); let g = await begin(); g.T.S.hchest = 1; const a = await g.C.askHero(); assert.equal(a.paid, 'gift'); assert.equal(g.T.S.hchest, 0);
  w.fresh(); g = await begin(); assert.deepEqual(g.T.S.call, {}); const b = await g.C.askHero(); assert.equal(b.paid, ''); assert.equal(b.call.ns.length, 3); assert.ok(await g.C.takeIn(b.call));
  g.T.S.hchest = 1; assert.equal(g.C.seatsFree(), 0); assert.equal(await g.C.askHero(), null); assert.equal(g.T.S.hchest, 1); // Keep 1: the founder and one more; a full squad asks nobody
  g.T.S.bld = { keep: 3 }; await g.C.askHero(); g.T.S.call.c.id = '999'; const n = g.T.S.called, h = await g.C.takeIn(g.T.S.call.c); assert.ok(h?.born); assert.equal(g.T.S.called, n); assert.equal(g.T.S.call, undefined);
});
test('a lost call answer costs nothing and brings the same hero', async t => {
  const w = await world(t), g = await begin(); g.T.S.hchest = 1; w.lose = '/call'; assert.equal(await g.C.askHero(), null); assert.equal(g.T.S.hchest, 1); const c = await g.C.askHero(); assert.equal(g.T.S.hchest, 0); assert.equal(w.l.state.openCall.size, 1); assert.equal(String(w.l.state.calls.get(+c.call.id).ns), String(c.call.ns));
});
test('two tabs: the older one stops, the seal and its heroes stay, and it asks the record for nothing', async t => {
  const w = await world(t), a = await begin(); let told = 0; const f = () => told++; bus.addEventListener('rf-other-tab', f); t.after(() => bus.removeEventListener('rf-other-tab', f)); a.T.save();
  const b = await begin(); b.T.S.hchest = 1; const c = await b.C.askHero(); assert.ok(await b.C.takeIn(c.call)); const kept = box.get(KEY), seal = JSON.parse(kept).seal; assert.ok(seal);
  a.T.S.gold = 9; a.T.S.hchest = 1; a.T.save(); assert.equal(box.get(KEY), kept); assert.ok(a.T.tabAsleep()); assert.equal(told, 1); const n = w.l.lines.length; assert.equal(await a.C.askHero(), null); assert.equal(a.T.S.seal, undefined); assert.equal(w.l.lines.length, n);
  b.T.S.gold = 77; b.T.save(); assert.equal(JSON.parse(box.get(KEY)).gold, 77); assert.ok(!b.T.tabAsleep());
  // a tab of an older version knows no turns: its writing alone stops this one, and what it wrote stays
  const o = JSON.stringify({ ...JSON.parse(kept), gold: 5 }); box.set(KEY, o); bus.dispatchEvent(Object.assign(new Event('storage'), { key: KEY, newValue: o })); assert.ok(b.T.tabAsleep()); b.T.save(); assert.equal(box.get(KEY), o); assert.ok(told > 1);
  const d = await tab(); assert.deepEqual(d.T.S.seal, seal); d.T.save(); assert.ok(!d.T.tabAsleep()); // "Continue here" loads the page again
});
