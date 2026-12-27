// v82: the far side: when it opens, what an anchor asks, and that every mark is paid once.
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
const js = (await build({ stdin: { contents: `export { S } from './state'; export { setCtx } from './econ'; export { G } from './ctx'; export * from './far81'; export { needPower, NEED } from './rooms';`, resolveDir: src, loader: 'ts' }, bundle: true, format: 'esm', write: false, define: { 'import.meta.glob': '__noFiles', 'import.meta.env': '{}' }, loader: { '.css': 'empty' },
  plugins: [{ name: 'none', setup(b) { b.onResolve({ filter: /^(virtual:|three|@solana|bs58)/ }, a => ({ path: a.path, namespace: 'none' })); b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'module.exports = new Proxy({}, { get: () => class {} })' })); } }] })).outputFiles[0].text;
const m = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`), { S } = m;
Object.assign(m.G, { S, toast() {}, save() {} }); let hold; m.setCtx({ S: () => S, dayKey: () => '2027-02-01', save() {}, holdState: () => hold, bl: () => 10 });
const fresh = (gold = 1e6) => { hold = { depth: 30, rooms: { 30: 20 } }; Object.assign(S, { gold, dust: 0, laurels: 0, glass: 0, chests: 0, gearCh: 0, hchest: 0, keys: 0 }); delete S.far81; };

test('it opens with floor 30: the guardian, or three runs that came close', () => {
  fresh(); assert.ok(m.farOpen()); hold = { depth: 30, rooms: { 30: 17 }, r8: { 30: 2 } }; assert.ok(!m.farOpen()); hold.r8[30] = 3; assert.ok(m.farOpen()); hold = { depth: 29, rooms: { 29: 20 } }; assert.ok(!m.farOpen()); assert.ok(!m.dropAnchor(0));
});
test('an anchor asks gold once, and the next star five marks under the last', () => {
  fresh(m.ANCHOR[0] - 1); assert.equal(m.anchorState(0), 'gold'); assert.ok(!m.dropAnchor(0)); fresh(); assert.ok(m.dropAnchor(0)); assert.equal(S.gold, 1e6 - m.ANCHOR[0]); assert.ok(!m.dropAnchor(0)); assert.equal(m.anchorState(1), 'marks'); assert.equal(m.anchorState(2), 'far');
  for (let n = 1; n <= 5; n++) m.farWin(n, 10, false); assert.equal(m.anchorState(1), 'ready'); assert.ok(m.dropAnchor(1)); assert.ok(Math.abs(m.anchorGold() - 1.06) < 1e-9);
});
test('a mark is paid once, a guardian brings both, a closed world none', () => {
  fresh(); m.dropAnchor(0); assert.equal(m.farWin(6, 20, true), null); assert.equal(m.farWin(0, 20, true), null); assert.equal(m.farWin(1, 9, false), null);
  const a = m.farWin(1, 12, false); assert.equal(a.marks, 1); assert.equal(m.farWin(1, 15, false), null); const b = m.farWin(1, 20, true); assert.equal(b.laurels, m.farPay(1, 1).laurels); assert.equal(m.farWin(1, 20, true), null);
  const c = m.farWin(2, 20, true); assert.equal(c.dust, m.farPay(2, 0).dust + m.farPay(2, 1).dust); assert.equal(S.dust, a.dust + b.dust + c.dust); assert.equal(m.farNext(), 3);
});
test('a whole star pays its prize once, all sixty a Hero chest', () => {
  fresh(); for (let s = 0; s < 6; s++) { assert.ok(m.dropAnchor(s)); for (let n = 1; n <= 5; n++) { const w = m.farWin(s * 5 + n, 20, true); assert.equal(w.star, n === 5); assert.equal(w.all, s === 5 && n === 5); } }
  assert.equal(S.gearCh, 6); assert.equal(S.hchest, 1); assert.equal(m.farMarks(), 60);
});
test('a spoiled save becomes a plain one', () => { fresh(); S.far81 = { a: 99, m: ['x', -1, 7, null] }; assert.equal(m.anchors(), 12); assert.deepEqual([1, 2, 3, 4, 30].map(m.marksOf), [0, 0, 2, 0, 0]); });
test('every floor and every world asks for more than the one before; two laws each', () => {
  for (let i = 1; i < 30; i++) assert.ok(m.NEED[i] > m.NEED[i - 1], `floor ${i + 1}`); assert.ok(m.farAsk(1) > m.needPower(30)); for (let n = 1; n <= 30; n++) { if (n > 1) assert.ok(m.farAsk(n) > m.farAsk(n - 1)); const w = m.farWorld(n); assert.ok(w.starText && w.ownText && w.name); assert.ok(m.farFoes(n).tougher > 1); }
});
