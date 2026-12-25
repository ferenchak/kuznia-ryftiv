// v55: the day's counters, raid pay, the arena's bookings, the Legendary switch and the fee of a refused burning.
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
const names = { state: '*', econ55: '*', forge35: '{ heart, heartOff }', duels: '*', arena55: '{ arenaState, bindArena, counts, fightResult }', ctx: '{ G }', econ: '{ setCtx }', exchange55: '{ exLeft }', muster: '{ muster }', season: '{ weekOf }', ledger: '{ unpaid }', prizes: '{ prizeTaken }' };
stub('__noFiles', () => ({}));
const js = (await build({ stdin: { contents: Object.entries(names).map(([f, w]) => `export ${w} from './${f}';`).join('\n'), resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', write: false, plugins: [{ name: 'none', setup(b) { b.onResolve({ filter: /^(virtual:|three|@solana|bs58)/ }, a => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'module.exports = new Proxy({}, { get: () => class {} })' })); } }], loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}', 'import.meta.glob': '__noFiles' }, logLevel: 'error' })).outputFiles[0].text;
const m = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`), { S } = m;
const day = n => m.localDay(new Date(new Date().setHours(12, 0, 0, 0)).getTime() + n * 864e5);

test('a day only moves forward, and one far ahead keeps its counts under today', () => {
  const o = { d: day(-1) }; assert.equal(m.sameDay(o, 'd'), false); assert.equal(m.newDay(o, 'd'), true); assert.equal(o.d, day(0)); assert.equal(m.newDay(o, 'd'), false);
  for (const n of [1, 2]) { const a = { d: day(n) }; assert.equal(m.newDay(a, 'd'), false); assert.equal(a.d, day(n)); }
  const far = { d: day(40) }; assert.equal(m.newDay(far, 'd'), false); assert.equal(far.d, day(0)); assert.equal(m.newDay(far, 'd', day(1)), true);
  assert.equal(m.newDay({}, 'd'), true);
});
test('a clock set back opens no new day for runs, stokes, the exchange, the Muster and the prizes of raids', () => {
  S.runsDay = { d: day(1), n: 7 }; assert.equal(m.runsToday(), 7); m.countRun(); assert.deepEqual(S.runsDay, { d: day(1), n: 8 });
  S.runsDay = { d: day(-1), n: 8 }; assert.equal(m.runsToday(), 0); m.countRun(); assert.deepEqual(S.runsDay, { d: day(0), n: 1 });
  S.stokeDay = { d: day(1), n: 5 }; assert.equal(m.stokesLeft(), 0); S.stokeDay = { d: day(90), n: 5 }; assert.equal(m.stokesLeft(), 0); assert.equal(S.stokeDay.d, day(0));
  m.setCtx({ S: () => S, dayKey: m.dayKey, save() {}, holdState: () => ({ depth: 1 }), bl: () => 10 });
  S.exch = { day: day(0), spent: 0, d: day(1), n: 20 }; assert.equal(m.exLeft(), 0); S.exch.d = day(-1); assert.ok(m.exLeft() > 0);
  S.flags['sealed-rust'] = day(1); assert.equal(m.prizeTaken('rust'), true); S.flags['sealed-rust'] = day(-1); assert.equal(m.prizeTaken('rust'), false);
  const w = m.weekOf(Date.now() + 7 * 864e5); S.muster = { week: w, seats: [{ h: 'a' }, null, null, null, null] }; assert.equal(m.muster().seats[0].h, 'a'); assert.equal(m.muster().week, w);
  S.muster.week = m.weekOf(Date.now() + 60 * 864e5); assert.equal(m.muster().seats[0].h, 'a'); assert.equal(m.muster().week, m.weekOf());
});
test('late raids: parts and chests follow the pay, three chests a day, a first win is never lost', () => {
  const many = (f, n = 20000) => { let a = 0; for (let i = 0; i < n; i++) a += f(); return a / n; };
  assert.equal(m.partOf(3, 1), 3); assert.ok(Math.abs(many(() => m.partOf(2, 0.25)) - 0.5) < 0.03);
  const again = pay => many(() => { delete S.raidChest; return +m.guardianChest('prism', pay); });
  S.flags['won-prism'] = true; assert.ok(Math.abs(again(1) - 0.25) < 0.02); assert.ok(Math.abs(again(0.25) - 0.0625) < 0.01);
  delete S.raidChest; for (const r of ['t1', 't2', 't3']) assert.equal(m.guardianChest(r, 0.25), true);
  assert.equal(m.guardianChest('t4', 1), false); assert.equal(m.raidChestsLeft(), 0); assert.ok(S.flags['owed-t4']);
  S.raidChest.d = day(-1); assert.equal(m.guardianChest('t4', 0.25), true); assert.ok(!S.flags['owed-t4']);
});
test('the Legendary switch lets go when its button is gone', () => {
  const c = { hearts: 0, glass: 500, glassCost: 60, mats: { 'iron:1': 9 } }, on = x => { m.heart.on = true; m.heartOff({ ...c, ...x }); return m.heart.on; };
  assert.equal(on({}), false); assert.equal(on({ mats: { 'iron:2': 0 } }), false); assert.equal(on({ mats: { 'iron:2': 1 } }), true); assert.equal(on({ mats: { 'iron:2': 1 }, glass: 10 }), false); assert.equal(on({ hearts: 1 }), true);
});
test('a fight is booked on the day it began, a friendly one costs nothing', () => {
  const said = []; Object.assign(m.G, { S, dayKey: m.dayKey, save() {}, toast: t => said.push(t), render() {} });
  const app = { querySelector: () => null, querySelectorAll: () => [] }, r = { hid: 'bor', m: 1 }, close = () => { m.duelEnds(); m.duelState().open = open; m.bindArena(app, {}); };
  let open; const d = m.duelState(), a = m.arenaState(); d.renown = 100; a.fights = 5;
  m.duelBegins(r, m.counts(), a); open = d.open; assert.equal(open.paid, false); close(); assert.equal(d.renown, 100); assert.equal(d.losses, 0); assert.equal(d.open, undefined);
  open = { hid: 'bor', m: 1, day: day(-1), paid: true, wins: 0 }; a.fights = 0; close(); assert.ok(d.renown < 100); assert.equal(d.losses, 1); assert.equal(a.fights, 0);
  open = { hid: 'bor', m: 1, day: day(0), paid: true, wins: 0 }; close(); assert.equal(a.fights, 1); assert.equal(d.losses, 2);
});
test('Minisol comes back for exactly the burnings the record refused', () => {
  const q = { gone: [[3, 1], [4, 2], [3, 5]], fee: [30, 100, 30] };
  assert.equal(m.unpaid(q, [[4, 2]]), 100); assert.equal(m.unpaid(q, q.gone), 160); assert.equal(m.unpaid(q, []), 0); assert.equal(m.unpaid(q, undefined), 0); assert.equal(m.unpaid({ gone: q.gone }, q.gone), 0);
});
